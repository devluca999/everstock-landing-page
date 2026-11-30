/**
 * The web bill check (eBRAiN tasks/luca 2026-11-25, "the free check on the landing page: one bill
 * in, a result out"), wired to the app's contract: spec S115 §8 (Everstock-Inc, branch
 * wave8-web-intake, docs/specs/v1/S115-web-bill-check.md). The browser only talks to the site's
 * own proxy (app/api/bill-check, which adds the shared secret, the visitor's IP and the check's
 * session cookie, and passes the app's NDJSON stream through untouched).
 *
 * Progress is the backend's own stage events, never a timer or an invented percentage: a stage
 * shows only when the backend says it happened (the process-is-the-product rule).
 */

export type StageKey = "read" | "lines" | "history" | "duplicates" | "writeup";

/** The scanning sequence's words, keyed by stage (S115 §3 lets the landing use its own). */
export const STAGES: { key: StageKey; label: string }[] = [
  { key: "read", label: "Reading your bill" },
  { key: "lines", label: "Finding the supplier and lines" },
  { key: "history", label: "Comparing against your history" },
  { key: "duplicates", label: "Checking duplicates and drift" },
  { key: "writeup", label: "Writing up what we found" },
];

export type LineStatus = "OK" | "OVERCHARGE" | "REVIEW";

/** S115 §5.1 */
export type Finding = {
  id: string;
  status: Exclude<LineStatus, "OK">;
  /** the bill line it came from; null for a bill-level finding */
  line: number | null;
  /** every bill line the finding names (one finding can name several, e.g. a charge printed twice) */
  lines?: number[];
  title: string;
  amount: number | null;
  why: string;
  /** the note to the supplier, ready to copy (§5.4); Everstock sends nothing */
  dispute: string;
  // "bank_details" (wave 13, name to confirm): the payment details differ from the supplier's
  // earlier bill. A fraud-risk REVIEW, never money found. Unknown future rungs render as plain findings.
  rung: "own_math" | "delivery" | "price_history" | "duplicates" | "order" | "tax" | "credits" | "bank_details" | (string & {}) | null;
};

/** A fraud-risk finding: shown first, on its own, never counted as money. */
export const isFraudRisk = (f: Finding) => f.rung === "bank_details";

export type BillLine = { n: number; description: string; qty: number | null; unitPrice: number | null; amount: number | null; status: LineStatus };

export type Next = {
  runsLeft: number;
  again: string | null;
  unlock: { kind: "second_bill" | "packing_slip" | "order"; words: string }[];
  pitch: string | null;
  conversion: {
    words: string;
    plan: { slug: string; monthly: number; currency: string } | null;
    founding: { slug: string; monthly: number; months: number; cap: number } | null;
    signUpUrl: string | null;
  };
  contact: { ask: string; smsConsentWords: string };
};

export type BillCheckResult = {
  kind: "bill_check";
  version: number;
  money: { found: number; currency: string | null; allClear: boolean; headline: string };
  findings: Finding[];
  supplier: string | null;
  billNo: string | null;
  billDate: string | null;
  total: number | null;
  currency: string | null;
  lines: BillLine[];
  readBack: { words: string; papers: unknown[] };
  unlock: string;
  next: Next;
  checked: { ran: string[]; couldnt: string[] };
  /** landing-only: true for the illustrative sample on the page */
  sample?: boolean;
};
/** §5.2 a slip or order kept for its bill; §5.3 a file that could not be read (nothing kept) */
export type HeldResult = {
  kind: "held";
  version: number;
  words: string;
  readBack: { words: string; papers: unknown[] };
  unlock: string;
  next: Next;
  /** the same file sent again in this check (S115 §4): no run spent, the first result attached */
  resent?: true;
  earlier?: CheckResult;
  /** the job that produced `earlier` (wave 13); reports on a resend point at it */
  earlierJob?: string;
};
export type RepairResult = { kind: "repair"; version: number; words: string; unlock: string; next: Next };
export type CheckResult = BillCheckResult | HeldResult | RepairResult;

export type CheckEvent =
  | { type: "session"; session: string; expiresAt: number }
  | { type: "job"; job: string }
  | { type: "stage"; job: string; stage: StageKey; label?: string; at: number; detail?: unknown }
  | { type: "result"; job: string; result: CheckResult }
  | { type: "error"; job?: string; code: string; message: string };

/** A refusal before any read (S115 §8.6). `code` "not_open" means the check is not switched on. */
export class CheckError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

/**
 * A figure in the bill's currency. When the bill names none (currency null) the figure is bare:
 * the app says once that the bill doesn't name a currency, and the page never adds a $ it can't
 * back (S115 follow-up, 2026-11-25).
 */
export const money = (n: number, currency: string | null) => {
  const fig = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return !currency ? fig : currency === "USD" ? `$${fig}` : `${currency} ${fig}`;
};

/** Money worth a look: the REVIEW findings that carry a size. */
/** "Line 2." / "Lines 3 and 4." / "" for a bill-level finding. */
export const lineLabel = (f: Finding) => {
  const ls = f.lines && f.lines.length ? f.lines : f.line != null ? [f.line] : [];
  if (!ls.length) return "";
  if (ls.length === 1) return `Line ${ls[0]}. `;
  return `Lines ${ls.slice(0, -1).join(", ")} and ${ls[ls.length - 1]}. `;
};

export const reviewSum = (r: BillCheckResult) =>
  r.findings.filter((f) => f.status === "REVIEW" && f.amount != null && !isFraudRisk(f)).reduce((a, f) => a + (f.amount || 0), 0);

const SAMPLE_NEXT: Next = {
  runsLeft: 3,
  again: null,
  unlock: [
    { kind: "second_bill", words: "Add last month's bill from Northline and every price is checked against what you paid last time." },
    { kind: "packing_slip", words: "Add the packing slip and every line is checked against what arrived." },
  ],
  pitch: "With the order placed through Stockbot, every bill is checked against the agreed price too.",
  conversion: { words: "", plan: null, founding: null, signUpUrl: null },
  contact: { ask: "Where should Everstock send the full report?", smsConsentWords: "" },
};

/**
 * The sample shown before any upload (the task: "a sample bill beside a sample result"). Labelled
 * as a sample wherever it shows; the supplier and figures are illustrative. Its findings use only
 * what one bill can show on its own (S115 §4): the bill's own math and a line printed twice.
 */
export const SAMPLE: BillCheckResult = {
  kind: "bill_check",
  version: 1,
  sample: true,
  money: { found: 84, currency: "USD", allClear: false, headline: "We found $84.00." },
  findings: [
    {
      id: "f1",
      status: "OVERCHARGE",
      line: 2,
      title: "Line math doesn't add up",
      amount: 84,
      why: "12 rotors at $64.00 is $768.00. The line bills $852.00.",
      dispute: "Hello Northline Parts, About invoice INV-20931 dated Oct 14: line 2 bills 12 rotors at $64.00 as $852.00, and 12 × $64.00 is $768.00. Please send a corrected invoice or a credit for $84.00. Thank you.",
      rung: "own_math",
    },
    {
      id: "f2",
      status: "REVIEW",
      line: 4,
      title: "Freight printed twice",
      amount: 45,
      why: "Lines 3 and 4 both charge $45.00 freight, same item, quantity and price.",
      dispute: "Hello Northline Parts, About invoice INV-20931 dated Oct 14: freight of $45.00 is printed twice (lines 3 and 4). Please confirm whether both are right, or send a credit for $45.00. Thank you.",
      rung: "duplicates",
    },
  ],
  supplier: "Northline Parts",
  billNo: "INV-20931",
  billDate: "Oct 14",
  total: 1698,
  currency: "USD",
  lines: [
    { n: 1, description: "Brake pad set, ceramic", qty: 24, unitPrice: 31.5, amount: 756, status: "OK" },
    { n: 2, description: "Rotor 320mm", qty: 12, unitPrice: 64, amount: 852, status: "OVERCHARGE" },
    { n: 3, description: "Freight", qty: 1, unitPrice: 45, amount: 45, status: "OK" },
    { n: 4, description: "Freight", qty: 1, unitPrice: 45, amount: 45, status: "REVIEW" },
  ],
  readBack: { words: "Northline Parts, invoice INV-20931, Oct 14: 4 lines, total $1,698.00.", papers: [] },
  unlock: SAMPLE_NEXT.unlock[0].words,
  next: SAMPLE_NEXT,
  checked: { ran: ["the bill's own math", "lines printed twice"], couldnt: ["price drift: there is no earlier bill from Northline yet"] },
};

/**
 * The biggest bill the check takes. Vercel Functions refuse a request body over 4.5 MB before
 * app/api/bill-check runs, so this stays under it with room for the form's own bytes.
 */
export const MAX_MB = 4;

/** Words for a refusal code (S115 §8.6). */
const REFUSAL: Record<string, string> = {
  no_file: "Add a bill: a photo or a PDF.",
  file_type: "That file is not a PDF or a photo of a bill.",
  file_too_large: `That file is over ${MAX_MB} MB.`,
  cap_check: "This check's free uploads are used. Sign up and Stockbot checks every bill like this.",
  cap_email: "The free checks for this email are used. Sign up and Stockbot checks every bill like this.",
  cap_ip: "The free checks from here are used for today. Try again tomorrow, or sign up.",
  cap_daily: "The free check is busy today. Try again tomorrow.",
  reader_busy: "The reader didn't answer. Nothing was counted. Please try again.",
  not_open: "The check opens soon.",
};
export const refusalWords = (code: string, fallback = "The check could not run. Please try again.") => REFUSAL[code] || fallback;

/** Runs one upload through the check, reporting each backend event as it arrives. */
export async function runCheck(api: string, file: File, onEvent: (e: CheckEvent) => void, signal?: AbortSignal): Promise<CheckResult> {
  const body = new FormData();
  body.append("file", file, file.name);
  const res = await fetch(api, { method: "POST", body, signal, credentials: "same-origin" });
  if (!res.ok || !res.body) {
    const j = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    // the host's own 413 (body too big) never reaches the proxy, so it has no code
    const code = j?.code || (res.status === 413 ? "file_too_large" : "internal");
    throw new CheckError((j?.code && j.error) || refusalWords(code), code);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let result: CheckResult | null = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const raw = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!raw) continue;
      const ev = JSON.parse(raw) as CheckEvent;
      if (ev.type === "error") throw new CheckError(refusalWords(ev.code, ev.message), ev.code);
      if (ev.type === "result") result = ev.result;
      onEvent(ev);
    }
    if (done) break;
  }
  if (!result) throw new CheckError("The check stopped before it finished. Please try again.", "internal");
  return result;
}

/**
 * "Report an issue" on one finding (S118 §8), through the proxy. The reasons ask which claim is
 * wrong, never what the model did. `other` needs a note.
 */
export type ReportReason = "wrong_amount" | "not_duplicate" | "price_correct" | "missing_context" | "other";
export const REPORT_REASONS: { key: ReportReason; label: string; only?: Finding["rung"] }[] = [
  { key: "wrong_amount", label: "The amount is wrong" },
  { key: "not_duplicate", label: "It isn't charged twice", only: "duplicates" },
  { key: "price_correct", label: "That price is right" },
  { key: "missing_context", label: "Something on the bill explains it" },
  { key: "other", label: "Something else" },
];
export async function reportFinding(api: string, r: { finding: string; reason: ReportReason; claim?: string; shouldBe?: string; note?: string; job?: string }) {
  const res = await fetch(`${api}/report`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(r), credentials: "same-origin" });
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    const code = j?.code || "internal";
    throw new CheckError(
      code === "cap_reports" ? "That's as many reports as one check takes. Thank you." : code === "finding_gone" || code === "session_gone" ? "This check has ended." : j?.error || "That didn't send. Please try again.",
      code,
    );
  }
}

/** "Email me this result" (S115 §8.4), through the proxy. */
export async function saveContact(api: string, c: { email: string; phone?: string; smsConsent?: boolean }) {
  const res = await fetch(`${api}/contact`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(c), credentials: "same-origin" });
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    throw new CheckError(j?.error || "That didn't save. Please try again.", j?.code || "internal");
  }
}
