/**
 * "Email me this result" (S115 §8.4): the email, and a US phone only with SMS consent, saved on the
 * check through the app, so it follows S103's keep/delete rules. Refused (409 no_result_yet) until
 * the check has a result. The landing also keeps its own bill-check row (/api/request-access).
 */
import { forwardedFor, proxyFail, readSession, upstreamError } from "../proxy";

export async function POST(req: Request) {
  const upload = (process.env.BILL_CHECK_API_URL || "").trim();
  const secret = (process.env.BILL_CHECK_API_SECRET || "").trim();
  if (!upload || !secret) return proxyFail("not_open", 503);
  const session = readSession(req);
  if (!session) return proxyFail("session_gone", 404, "Upload a bill first.");

  const b = (await req.json().catch(() => null)) as { email?: unknown; phone?: unknown; smsConsent?: unknown } | null;
  const email = typeof b?.email === "string" ? b.email.trim().slice(0, 254) : "";
  if (!email) return proxyFail("bad_contact", 400, "Add your email.");
  const phone = typeof b?.phone === "string" ? b.phone.trim().slice(0, 40) : "";
  const body = JSON.stringify({ email, ...(phone ? { phone, smsConsent: b?.smsConsent === true } : {}) });

  let up: Response;
  try {
    up = await fetch(upload.replace(/\/web-check\/upload\/?$/, "") + "/web-check/contact", {
      method: "POST",
      body,
      headers: { "content-type": "application/json", "x-everstock-secret": secret, "x-check-session": session, ...forwardedFor(req) },
      cache: "no-store",
    });
  } catch {
    return proxyFail("internal", 502);
  }
  if (!up.ok) return upstreamError(up);
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
