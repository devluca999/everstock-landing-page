/** Shared by the bill check's proxy routes (S115 §7.2, §8.6). Server only. */
import { refusalWords } from "@/lib/billCheck";

export const SESSION_COOKIE = "es_bc";
/** The token is 43 URL-safe characters (S115 §8.1); allow some slack, nothing else. */
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

export const proxyFail = (code: string, status: number, message?: string) =>
  Response.json({ ok: false, code, error: refusalWords(code, message) }, { status, headers: { "cache-control": "no-store" } });

export function readSession(req: Request) {
  const v =
    (req.headers.get("cookie") || "")
      .split(/;\s*/)
      .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
      ?.slice(SESSION_COOKIE.length + 1) || "";
  return TOKEN.test(v) ? v : "";
}

/** httpOnly, 7 days (a check lives 7 days after its last upload), only on the check's routes. */
export const sessionCookie = (token: string) =>
  TOKEN.test(token) ? `${SESSION_COOKIE}=${token}; Path=/api/bill-check; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}` : "";

/** The visitor's address, first entry, for the app's per-address caps. */
export function forwardedFor(req: Request): Record<string, string> {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  return ip ? { "x-forwarded-for": ip } : {};
}

/** The app's JSON refusal ({ error: { code, message } }) in the site's words, status kept. */
export async function upstreamError(up: Response, issued?: string | null) {
  const j = (await up.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
  const code = j?.error?.code || (up.status === 503 ? "not_open" : "internal");
  const res = proxyFail(code, up.status >= 400 ? up.status : 502, j?.error?.message);
  const c = issued ? sessionCookie(issued) : "";
  if (c) res.headers.append("set-cookie", c);
  return res;
}
