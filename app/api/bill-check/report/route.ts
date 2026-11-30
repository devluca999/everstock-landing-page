/**
 * "Report an issue" on one finding of the web check's result (spec S118 §8), proxied like
 * /contact: the app's `POST /web-check/report` behind the S115 gate (shared secret, visitor IP,
 * the check's session cookie). Body { finding, reason, claim?, shouldBe?, note?, job? }, at most
 * 4 KB; 201 a new report, 200 a correction; 400 bad_report, 404 session_gone / finding_gone,
 * 409 no_result_yet, 429 cap_reports.
 */
import { forwardedFor, proxyFail, readSession, upstreamError } from "../proxy";

const REASONS = new Set(["wrong_amount", "not_duplicate", "price_correct", "missing_context", "other"]);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const upload = (process.env.BILL_CHECK_API_URL || "").trim();
  const secret = (process.env.BILL_CHECK_API_SECRET || "").trim();
  if (!upload || !secret || process.env.BILL_CHECK_REPORTS !== "1") return proxyFail("not_open", 503);
  const session = readSession(req);
  if (!session) return proxyFail("session_gone", 404, "Upload a bill first.");

  const raw = await req.text();
  if (raw.length > 4096) return proxyFail("bad_report", 400, "That report is too long.");
  let b: Record<string, unknown> | null = null;
  try {
    b = JSON.parse(raw);
  } catch {
    b = null;
  }
  const finding = text(b?.finding, 40);
  const reason = text(b?.reason, 40);
  const note = text(b?.note, 1000);
  const claim = text(b?.claim, 300);
  const shouldBe = text(b?.shouldBe, 300);
  const job = text(b?.job, 80);
  if (!finding || !REASONS.has(reason)) return proxyFail("bad_report", 400, "Pick what is wrong with this finding.");
  if (reason === "other" && !note && !claim) return proxyFail("bad_report", 400, "Say in a few words what is wrong.");
  const body = JSON.stringify({ finding, reason, ...(claim ? { claim } : {}), ...(shouldBe ? { shouldBe } : {}), ...(note ? { note } : {}), ...(job ? { job } : {}) });

  let up: Response;
  try {
    up = await fetch(upload.replace(/\/web-check\/upload\/?$/, "") + "/web-check/report", {
      method: "POST",
      body,
      headers: { "content-type": "application/json", "x-everstock-secret": secret, "x-check-session": session, ...forwardedFor(req) },
      cache: "no-store",
    });
  } catch {
    return proxyFail("internal", 502);
  }
  if (!up.ok) return upstreamError(up);
  return Response.json({ ok: true, corrected: up.status === 200 }, { status: up.status, headers: { "cache-control": "no-store" } });
}
