/**
 * The web bill check's server proxy (spec S115 §7.2 / §8.2, Everstock-Inc wave8-web-intake). The
 * browser never calls the app directly: it posts one bill here, and this calls the app's
 * `POST /web-check/upload` (BILL_CHECK_API_URL = the deployment's .convex.site base +
 * "/web-check/upload") with the shared secret (BILL_CHECK_API_SECRET, server only, never sent to
 * the browser), the visitor's IP and the check's session token (an httpOnly cookie, so an unlock
 * upload joins the same check and the caps hold). The NDJSON progress stream passes through
 * untouched, never buffered: the stages the visitor sees are the backend's own events.
 */
import { MAX_MB } from "@/lib/billCheck";
import { forwardedFor, proxyFail, readSession, sessionCookie, upstreamError } from "./proxy";

const MAX_BYTES = MAX_MB * 1024 * 1024;
const OK_TYPE = /^(application\/pdf|image\/(jpeg|png|heic|heif|webp))$/;

export async function POST(req: Request) {
  const api = (process.env.BILL_CHECK_API_URL || "").trim();
  const secret = (process.env.BILL_CHECK_API_SECRET || "").trim();
  if (!api || !secret) return proxyFail("not_open", 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return proxyFail("no_file", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return proxyFail("no_file", 400);
  if (file.size > MAX_BYTES) return proxyFail("file_too_large", 413);
  if (file.type && !OK_TYPE.test(file.type)) return proxyFail("file_type", 415);

  const out = new FormData();
  out.append("file", file, file.name);
  const session = readSession(req);
  let up: Response;
  try {
    up = await fetch(api, {
      method: "POST",
      body: out,
      headers: { "x-everstock-secret": secret, ...forwardedFor(req), ...(session ? { "x-check-session": session } : {}) },
      cache: "no-store",
    });
  } catch {
    return proxyFail("internal", 502);
  }

  const issued = up.headers.get("x-check-session");
  if (!up.ok || !up.body) return upstreamError(up, issued);

  const headers = new Headers({ "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
  if (issued) headers.append("set-cookie", sessionCookie(issued));
  return new Response(up.body, { status: 200, headers });
}
