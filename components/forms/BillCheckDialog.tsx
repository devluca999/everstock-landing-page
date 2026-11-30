"use client";

/**
 * "Upload a bill. We check it free." (eBRAiN tasks/luca 2026-11-25, "the free check on the landing
 * page: one bill in, a result out"; final wording is Luca's). One job, one input: a drop zone for
 * one supplier bill and one button, with a sample bill beside a sample result so the visitor sees
 * what comes back before committing. No request-access fields: email is asked for at the result.
 *
 * Wired to the app's web check (spec S115 §8) through the site's proxy (app/api/bill-check). The
 * staged progress shows only the stages the backend streams (lib/billCheck.ts), then the result:
 * money first, the findings with amount and line, the read-back to confirm, a dispute note per
 * finding, then the next step (the unlock, the pitch and the founding ask). Until the check is
 * switched on (the proxy's env unset, or the app's 503 not_open) it is "opening soon": nothing is
 * uploaded and only an email the visitor chooses to leave is saved (kind "bill-check"). Every
 * free-check button opens this, never the claim form (lib/cta.ts openBillCheck).
 */
import { useRef, useState } from "react";
import { HONEYPOT } from "@/lib/intake";
import { FOUNDING, plan, usd } from "@/lib/pricing.config";
import { BILL_CHECK_HASHES, billCheckOpen, knownLead, openBillCheck, openClaim, openDemo, rememberLead, site } from "@/lib/cta";
import {
  CheckError,
  MAX_MB,
  REPORT_REASONS,
  isFraudRisk,
  SAMPLE,
  STAGES,
  lineLabel,
  money,
  reportFinding,
  reviewSum,
  runCheck,
  saveContact,
  type BillCheckResult,
  type CheckResult,
  type Finding,
  type ReportReason,
  type StageKey,
} from "@/lib/billCheck";
import { attribution, post, useDialog } from "./useDialog";
import "./forms.css";

type Phase = "intro" | "soon" | "running" | "result" | "error";

const ACCEPT = "application/pdf,image/jpeg,image/png,image/heic,image/heif";
const OK_TYPE = /^(application\/pdf|image\/(jpeg|png|heic|heif))$/;
const OK_EXT = /\.(pdf|jpe?g|png|heic|heif)$/i;
const PRIVACY = "No account. Files never stored. Cross out bank details.";

const fmtSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

type Report = (r: { finding: string; reason: ReportReason; claim?: string; shouldBe?: string; note?: string }) => Promise<void>;

/**
 * "Report an issue" on one finding (S118 §8): a small link, a five-second menu of which claim is
 * wrong, and an optional "what should it have been?". Never asks the person to diagnose the model.
 */
function ReportIssue({ f, report }: { f: Finding; report: Report }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [shouldBe, setShouldBe] = useState("");
  const [claim, setClaim] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent">("");
  // which part is wrong, only where the reason leaves it open (S118: `claim`, free text)
  const askClaim = reason === "wrong_amount" || reason === "other";
  const [err, setErr] = useState("");
  const reasons = REPORT_REASONS.filter((x) => !x.only || x.only === f.rung);
  if (state === "sent") return <p className="es-r-rep-done">Thanks. Reported, and it helps the check get this right.</p>;
  if (!open)
    return (
      <button type="button" className="es-r-rep-link" onClick={() => setOpen(true)}>
        Report an issue
      </button>
    );
  const send = async () => {
    if (!reason) return setErr("Pick what is wrong.");
    if (reason === "other" && !shouldBe.trim()) return setErr("Say in a few words what is wrong.");
    setState("sending");
    setErr("");
    try {
      await report({
        finding: f.id,
        reason,
        ...(askClaim && claim ? { claim } : {}),
        ...(reason === "other" ? { note: shouldBe.trim() } : shouldBe.trim() ? { shouldBe: shouldBe.trim() } : {}),
      });
      setState("sent");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "That didn't send. Please try again.");
      setState("");
    }
  };
  return (
    <div className="es-r-rep">
      <p className="es-r-rep-q">What&apos;s wrong with this one?</p>
      <div className="es-f-chips" role="radiogroup" aria-label="What's wrong with this finding?">
        {reasons.map((x) => (
          <button key={x.key} type="button" role="radio" aria-checked={reason === x.key} className="es-f-chip" onClick={() => setReason(x.key)}>
            {x.label}
          </button>
        ))}
      </div>
      {askClaim ? <p className="es-r-rep-q">Which part? (optional)</p> : null}
      {askClaim ? (
        <div className="es-f-chips" role="radiogroup" aria-label="Which part?">
          {["The price", "The quantity", "The total", "Another part"].map((c) => (
            <button key={c} type="button" role="radio" aria-checked={claim === c} className="es-f-chip" onClick={() => setClaim(claim === c ? "" : c)}>
              {c}
            </button>
          ))}
        </div>
      ) : null}
      {reason ? (
        <input
          className="es-r-rep-in"
          type="text"
          maxLength={300}
          value={shouldBe}
          onChange={(e) => setShouldBe(e.target.value)}
          placeholder={reason === "other" ? "What's wrong, in a few words" : "What should it have been? (optional)"}
          aria-label={reason === "other" ? "What's wrong" : "What should it have been"}
        />
      ) : null}
      {err ? (
        <p className="es-f-error" role="alert">
          {err}
        </p>
      ) : null}
      <div className="es-f-row">
        <button type="button" className="es-f-quiet" onClick={send} disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send report"}
        </button>
        <button type="button" className="es-f-files-x" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** The result, in S115 §5.1's order: money, findings, read-back; dispute notes per finding. */
function ResultView({ r, compact = false, report }: { r: BillCheckResult; compact?: boolean; report?: Report }) {
  const cur = r.money.currency || r.currency;
  const review = reviewSum(r);
  const [copied, setCopied] = useState("");
  const copy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => setCopied(id),
      () => setCopied(""),
    );
  };
  return (
    <div className={`es-r${compact ? " is-compact" : ""}`}>
      <div className="es-r-money">
        {r.money.found > 0 ? (
          <p className="es-r-big">
            We found <strong>{money(r.money.found, cur)}</strong>
          </p>
        ) : (
          <p className="es-r-big">{r.money.headline}</p>
        )}
        {r.money.found > 0 && review > 0 ? <p className="es-r-sub">plus {money(review, cur)} worth a look</p> : null}
        <p className="es-r-meta">{[r.supplier, r.billNo, r.billDate, r.total != null ? `total ${money(r.total, cur)}` : null].filter(Boolean).join(" · ")}</p>
      </div>
      {r.findings.length ? (
        <ul className="es-r-finds">
          {/* a fraud-risk finding (changed bank details) goes first, on its own, with no money */}
          {[...r.findings.filter(isFraudRisk), ...r.findings.filter((x) => !isFraudRisk(x))].map((f) => (
            <li key={f.id} className={isFraudRisk(f) ? "is-risk" : undefined} role={isFraudRisk(f) ? "alert" : undefined}>
              <div className="es-r-find-head">
                {/* a credit is money owed to the visitor, never called an overcharge (the app's words carry the detail) */}
                <span className={`es-r-tag is-${isFraudRisk(f) ? "risk" : f.rung === "credits" ? "credit" : f.status.toLowerCase()}`}>
                  {isFraudRisk(f) ? "CHECK BEFORE YOU PAY" : f.rung === "credits" ? "CREDIT OWED" : f.status}
                </span>
                <span className="es-r-find-title">{f.title}</span>
                <span className="es-r-find-amt">{f.amount != null && !isFraudRisk(f) ? money(f.amount, cur) : ""}</span>
              </div>
              <p className="es-r-find-why">
                {lineLabel(f)}
                {f.why}
              </p>
              {compact ? null : (
                <details className="es-r-dispute">
                  <summary>Note to the supplier</summary>
                  <p>{f.dispute}</p>
                  <button type="button" className="es-f-files-x" onClick={() => copy(f.id, f.dispute)}>
                    {copied === f.id ? "Copied" : "Copy note"}
                  </button>
                </details>
              )}
              {compact || !report ? null : <ReportIssue f={f} report={report} />}
            </li>
          ))}
        </ul>
      ) : null}
      <details className="es-r-read" open={!compact && r.findings.length === 0}>
        <summary>What we read. Confirm it.</summary>
        {compact ? null : <p className="es-r-find-why">{r.readBack.words}</p>}
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Item</th>
              <th scope="col">Qty</th>
              <th scope="col">Price</th>
              <th scope="col">Amount</th>
              <th scope="col">Check</th>
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.n}>
                <td>{l.n}</td>
                <td>{l.description}</td>
                <td>{l.qty ?? ""}</td>
                <td>{l.unitPrice == null ? "" : money(l.unitPrice, cur)}</td>
                <td>{l.amount == null ? "" : money(l.amount, cur)}</td>
                <td>
                  <span className={`es-r-tag is-${l.status.toLowerCase()}`}>{l.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {compact || !r.checked.couldnt.length ? null : <p className="es-r-find-why">Not checked yet: {r.checked.couldnt.join("; ")}.</p>}
      </details>
    </div>
  );
}

/** The sample bill (the paper side of "a sample bill beside a sample result"). */
function SampleBill() {
  return (
    <div className="es-r-bill" aria-label="Sample bill">
      <div className="es-r-bill-head">
        <strong>{SAMPLE.supplier}</strong>
        <span>
          {SAMPLE.billNo} · {SAMPLE.billDate}
        </span>
      </div>
      <ul>
        {SAMPLE.lines.map((l) => (
          <li key={l.n}>
            <span>
              {l.qty != null ? `${l.qty} × ` : ""}
              {l.description}
            </span>
            <span>{l.amount == null ? "" : money(l.amount, "USD")}</span>
          </li>
        ))}
      </ul>
      <div className="es-r-bill-total">
        <span>Total</span>
        <span>{money(SAMPLE.total || 0, "USD")}</span>
      </div>
      <p className="es-r-bill-terms">Terms: net 30.</p>
    </div>
  );
}

export default function BillCheckDialog() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stages, setStages] = useState<{ key: StageKey; label: string }[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [session, setSession] = useState("");
  const [job, setJob] = useState("");
  const jobOf = useRef(new Map<string, string>());
  const [lead, setLead] = useState<{ name?: string; email?: string }>({});
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState({ cta: "other", openedAt: 0 });
  const abort = useRef<AbortController | null>(null);
  // read when the form opens, not at render: the server has no window.__ES_SITE (a hydration mismatch)
  const [cfg, setCfg] = useState<{ api: string | null; textUrl: string | null; open: boolean }>({ api: null, textUrl: null, open: false });
  const { api, textUrl, open } = cfg;

  /** Back to the drop zone. The check's session cookie stays, so the next upload joins it. */
  const again = () => {
    abort.current?.abort();
    setPhase("intro");
    setFile(null);
    setStages([]);
    setError("");
  };

  const takeFile = (f: File, more = false) => {
    if (!(OK_TYPE.test(f.type) || OK_EXT.test(f.name))) return setError(`${f.name} is not a PDF or a photo.`);
    if (f.size > MAX_MB * 1024 * 1024) return setError(`${f.name} is over ${MAX_MB} MB.`);
    setError(more ? "One bill at a time. The first one is in." : "");
    setFile(f);
  };
  const take = (list: FileList | null) => {
    const f = list && list[0];
    if (f) takeFile(f, list.length > 1);
  };

  // a page can open the check with a bill already picked (the stockbot page's "Choose a bill")
  const { ref, close } = useDialog("es:billcheck", BILL_CHECK_HASHES, () => openBillCheck("link"), ({ cta, file: picked }) => {
    setMeta({ cta: cta || "other", openedAt: performance.now() });
    setCfg({ api: site().billCheckApi, textUrl: site().billCheckUrl, open: billCheckOpen() });
    setLead(knownLead());
    // opened again: a running check or its result stays, unless a new bill was picked
    if (phase === "running") {
      if (picked) setError(`${picked.name} wasn't added. Your first bill is still being checked.`);
    } else if (picked || phase !== "result") {
      again();
      if (picked) takeFile(picked);
    }
  });

  const check = async () => {
    if (!file) return setError("Add a bill first: a photo or a PDF.");
    setError("");
    if (!api) return setPhase("soon");
    setStages([]);
    setPhase("running");
    abort.current = new AbortController();
    let thisJob = "";
    try {
      const r = await runCheck(
        api,
        file,
        (ev) => {
          if (ev.type === "session") setSession(ev.session);
          if (ev.type === "job") thisJob = ev.job;
          if (ev.type === "stage") {
            const label = STAGES.find((s) => s.key === ev.stage)?.label || ev.label || ev.stage;
            setStages((s) => (s.some((x) => x.key === ev.stage) ? s : [...s, { key: ev.stage, label }]));
          }
        },
        abort.current.signal,
      );
      // reports point at the run that produced the findings: a resend points at the earlier run's
      // job, known when that run happened in this visit (else the report goes without a job)
      const key = (x: CheckResult | undefined) => (x && x.kind === "bill_check" ? `${x.supplier}|${x.billNo}|${x.billDate}|${x.total}` : "");
      if (r.kind === "bill_check") {
        jobOf.current.set(key(r), thisJob);
        setJob(thisJob);
      } else if (r.kind === "held" && r.resent) setJob(r.earlierJob || jobOf.current.get(key(r.earlier)) || "");
      else setJob(thisJob);
      setResult(r);
      setError("");
      setSaved(false);
      setPhase("result");
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      if (err instanceof CheckError && err.code === "not_open") return setPhase("soon");
      setError(err instanceof Error ? err.message : "The check could not run. Please try again.");
      setPhase("error");
    }
  };

  /** Email at the result step (S115 §8.4), or, before the check opens, to hear when it does. */
  const saveEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim();
    const consent = f.get("smsConsent") === "on";
    const bc = result && result.kind === "bill_check" ? result : null;
    setSaving(true);
    setError("");
    try {
      const sent = phase === "result" && !!api;
      if (sent && api) await saveContact(api, { email, ...(phone.trim() ? { phone: phone.trim(), smsConsent: consent } : {}) });
      const siteCopy = post("/api/request-access", {
        kind: "bill-check",
        name: lead.name || email.split("@")[0],
        email,
        phone: phone.trim(),
        smsConsent: consent,
        note: bc
          ? `Web check: ${[bc.supplier, bc.billNo].filter(Boolean).join(" ")}, ${bc.money.headline}`
          : result
            ? `Web check: ${result.kind}`
            : `Web check opening soon. Bill ready on their device${file ? `: ${file.name} (${fmtSize(file.size)})` : ""}`,
        [HONEYPOT]: String(f.get(HONEYPOT) || ""),
        page: location.pathname,
        cta: meta.cta,
        referrer: document.referrer,
        utm: attribution().utm,
        elapsed: performance.now() - meta.openedAt,
      });
      // at a result the app already has the contact, which is what the visitor asked for: the site's
      // own copy failing is ours to see, not theirs. Before the check opens it is the only save.
      if (sent) await siteCopy.catch((err) => console.error("bill check: the site's sign-up copy failed", err));
      else await siteCopy;
      rememberLead({ name: lead.name || "", email: email.toLowerCase() });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const next = (go: () => void) => {
    close();
    go();
  };

  const founding = (
    <p className="es-f-note">
      Founding customers get stockbot at {usd(FOUNDING.monthly)}/mo for their first {FOUNDING.months} months, then {usd(plan("stockbot").monthly!)}/mo. With an order behind
      every bill, each one is checked against the price you agreed, not just the price you paid last time.
    </p>
  );
  /** Sign-up carries the check (S115 §5.6) once the app gives a sign-up URL; else the claim form. */
  const signUp = (url: string | null) => (url && session ? `${url}${url.includes("?") ? "&" : "?"}check=${encodeURIComponent(session)}` : url);
  const asks = (url: string | null = null) => (
    <div className="es-f-row">
      {signUp(url) ? (
        <a className="es-f-primary es-f-a" href={signUp(url)!}>
          Start with stockbot
        </a>
      ) : (
        <button type="button" className="es-f-primary" onClick={() => next(() => openClaim("bill-check-result"))}>
          Claim your founding spot
        </button>
      )}
      <button type="button" className="es-f-link" onClick={() => next(() => openDemo("bill-check-result"))}>
        Book a demo
      </button>
    </div>
  );
  const emailForm = (label: string, button: string, smsWords = "") =>
    saved ? (
      <p className="es-f-note" aria-live="polite">
        Saved. Everstock writes to you there.
      </p>
    ) : (
      <form className="es-f-inline" onSubmit={saveEmail}>
        <label htmlFor="bc-email">{label}</label>
        <div>
          <input id="bc-email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" defaultValue={lead.email} />
          <button type="submit" className="es-f-primary" disabled={saving}>
            {saving ? "Saving…" : button}
          </button>
        </div>
        {smsWords ? (
          <>
            <input
              className="es-f-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Mobile, optional"
              aria-label="Mobile, optional"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {phone.trim() ? (
              <label className="es-f-check">
                <input type="checkbox" name="smsConsent" required />
                <span>{smsWords}</span>
              </label>
            ) : null}
          </>
        ) : null}
        <input className="es-f-hp" name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </form>
    );

  // the same file sent again in this check (S115 §4): no run spent; show the earlier result
  const resent = result && result.kind === "held" && result.resent ? result : null;
  const bc = result && result.kind === "bill_check" ? result : resent && resent.earlier && resent.earlier.kind === "bill_check" ? resent.earlier : null;
  const title =
    phase === "running"
      ? "Checking your bill"
      : phase === "result"
        ? resent
          ? "Already checked"
          : bc
            ? "Your bill, checked"
            : "One more thing"
        : phase === "soon"
          ? "The check opens soon"
          : "Upload a bill. We check it free.";

  return (
    <dialog ref={ref} className="es-f es-f-wide" aria-labelledby="bc-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="es-f-card">
        <div className="es-f-tape" aria-hidden="true">
          <span />
        </div>
        <div className="es-f-body">
          <div className="es-f-head">
            <div className="es-f-titles">
              <span className="es-f-label">Free bill check{open ? "" : " · Opening soon"}</span>
              <h3 id="bc-title">{title}</h3>
            </div>
            <button type="button" className="es-f-x" onClick={close} aria-label="Close">
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>

          {phase === "intro" || phase === "error" ? (
            <div className="es-bc-intro">
              <div className="es-bc-up">
                {result ? <p className="es-f-note">This joins the same check, so the new paper is checked against the last one.</p> : null}
                <div
                  className={`es-f-drop${drag ? " is-drag" : ""}${file ? " is-full" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    take(e.dataTransfer.files);
                  }}
                >
                  <input
                    id="bc-file"
                    type="file"
                    accept={ACCEPT}
                    className="es-f-file"
                    onChange={(e) => {
                      take(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  {file ? (
                    <ul className="es-f-files">
                      <li>
                        <span className="es-f-files-n">{result ? "Next" : "Bill"}</span>
                        <span className="es-f-files-name">{file.name}</span>
                        <span className="es-f-small">{fmtSize(file.size)}</span>
                        <button type="button" className="es-f-files-x" onClick={() => setFile(null)}>
                          Change
                        </button>
                      </li>
                    </ul>
                  ) : (
                    <label htmlFor="bc-file" className="es-f-drop-cta is-big">
                      <span className="es-f-drop-ico" aria-hidden="true">
                        +
                      </span>
                      <span>
                        <strong>{result ? "Drop the next paper" : "Drop one supplier bill"}</strong>
                        <span className="es-f-drop-sub">or choose a photo or PDF, up to {MAX_MB} MB</span>
                      </span>
                    </label>
                  )}
                </div>
                {error ? (
                  <p className="es-f-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="button" className="es-f-primary es-bc-go" onClick={check}>
                  Check my bill
                </button>
                <p className="es-f-small es-bc-privacy">{PRIVACY}</p>
                <p className="es-f-note es-bc-what">
                  Money first, then each line it flagged with a note ready for the supplier. A bill you have already paid works.
                </p>
                {textUrl ? (
                  <a className="es-f-link" href={textUrl}>
                    Prefer to text it? Send us the bills. We check them.
                  </a>
                ) : null}
              </div>
              <div className="es-bc-sample" aria-label="Sample: a bill and what comes back">
                <p className="es-f-gate-title">Sample · what comes back</p>
                <div className="es-bc-pair">
                  <SampleBill />
                  <ResultView r={SAMPLE} compact />
                </div>
              </div>
            </div>
          ) : null}

          {phase === "soon" ? (
            <div className="es-f-sent" aria-live="polite">
              <div className="es-f-done">
                <p>
                  The web check is not open yet, so nothing was uploaded: {file ? file.name : "your bill"} is still only on your device. Leave your email and Everstock tells you the
                  moment it opens.
                </p>
              </div>
              {emailForm("Email", "Tell me when it opens")}
              {error ? (
                <p className="es-f-error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="es-f-setup">
                <p className="es-f-setup-title">Don&apos;t want to wait?</p>
                {founding}
                {asks()}
              </div>
            </div>
          ) : null}

          {phase === "running" ? (
            <>
              <ol className="es-bc-stages" aria-live="polite">
                {stages.map((s, i) => (
                  <li key={s.key} className={i === stages.length - 1 ? "is-now" : "is-done"}>
                    {s.label}
                  </li>
                ))}
                {stages.length ? null : <li className="is-now">Sending your bill</li>}
              </ol>
              {error ? (
                <p className="es-f-error" role="alert">
                  {error}
                </p>
              ) : null}
            </>
          ) : null}

          {phase === "result" && result ? (
            <div className="es-f-sent">
              {resent ? <p className="es-f-note">{resent.words}</p> : null}
              {bc ? <ResultView r={bc} report={api && site().billCheckReports ? (r) => reportFinding(api, { ...r, ...(job ? { job } : {}) }) : undefined} /> : <p className="es-r-big es-r-words">{result.kind === "bill_check" ? "" : result.words}</p>}
              {bc ? emailForm(bc.next.contact.ask, "Send it", bc.next.contact.smsConsentWords) : null}
              {error ? (
                <p className="es-f-error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="es-f-setup">
                <p className="es-f-setup-title">{bc?.next.again || "Check more"}</p>
                <p className="es-f-note">{result.unlock}</p>
                {result.next.runsLeft > 0 ? (
                  <div className="es-f-row">
                    <button type="button" className="es-f-quiet" onClick={again}>
                      {bc?.next.unlock.length ? "Add the next paper" : "Upload another bill"}
                    </button>
                    <span className="es-f-small">
                      {result.next.runsLeft} free upload{result.next.runsLeft === 1 ? "" : "s"} left in this check
                    </span>
                  </div>
                ) : null}
                {result.next.pitch ? <p className="es-f-note">{result.next.pitch}</p> : null}
                {result.next.conversion.words ? <p className="es-f-note">{result.next.conversion.words}</p> : founding}
                {asks(result.next.conversion.signUpUrl)}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
