/**
 * The site's launch switches, read on the server (Vercel env, Production + Preview) and
 * handed to the client pages as window.__ES_SITE by app/layout.tsx. The pages are built
 * statically, so a change needs a redeploy.
 *
 *   LAUNCH_MODE        "prelaunch" (default) or "live". Live: "Claim your spot" becomes
 *                      self-serve sign-up at SIGNUP_URL with founding pricing applied while
 *                      seats remain.
 *   SIGNUP_URL         the app's sign-up page, e.g. https://app.tryeverstock.com/sign-up
 *   BOOKING_URL        the Cal.com event link, e.g. https://cal.com/everstock/demo. Unset:
 *                      "Book a demo" opens the short fallback form.
 *   FOUNDING_END_DATE  optional, YYYY-MM-DD: "Founding pricing ends <date> or at 100 seats".
 *   BILL_CHECK_API_URL the app's web bill-check endpoint (eBRAiN tasks/luca 2026-11-25 "one bill in, a
 *   BILL_CHECK_API_SECRET  result out"; S115, on the S103 backend) and the shared secret the server
 *                      proxy (app/api/bill-check) sends it. Both server only. Unset: the web check
 *                      shows "Opening soon" and a bill cannot be run yet.
 *   BILL_CHECK_REPORTS "1" shows "Report an issue" on each finding (S118 §8, proxied at
 *                      app/api/bill-check/report). Leave unset until the app's endpoint is deployed.
 *   SIGNIN_URL         the app's sign-in page (header "Sign in"). Default
 *                      https://app.tryeverstock.com/sign-in (Luca, 2026-11-25: shown before launch too).
 *   BILL_CHECK_URL     the text channel ("Send us the bills. We check them."), e.g. an sms: link to
 *                      stockbot (eBRAiN tasks/jordi task 30). Offered inside the web check as
 *                      "Prefer to text it?"; unset, that line is hidden.
 *   STOCKBOT_URL       the stockbot page (stockbot.tryeverstock.com, ported at /stockbot). Set, the landing
 *                      page links to it ("See stockbot" in the nav, "Learn more" where stockbot is the
 *                      subject). Unset, those links are hidden: the subdomain gets no traffic until the
 *                      free check works end to end (eBRAiN tasks/luca 2026-11-28, the Dec 1 gate).
 * The seat count itself is never configured: it comes from real claims (/api/founding-seats).
 */
export type SiteConfig = {
  launchMode: "prelaunch" | "live";
  signupUrl: string | null;
  bookingUrl: string | null;
  foundingEndDate: string | null;
  billCheckUrl: string | null;
  billCheckApi: string | null;
  signInUrl: string;
  /** "Report an issue" on each finding (S118): on once the app's /web-check/report is deployed */
  billCheckReports: boolean;
  /** the stockbot page; null hides the landing page's links to it */
  stockbotUrl: string | null;
};

export function siteConfig(): SiteConfig {
  const live = process.env.LAUNCH_MODE === "live" && !!process.env.SIGNUP_URL;
  const end = (process.env.FOUNDING_END_DATE || "").trim();
  return {
    launchMode: live ? "live" : "prelaunch",
    signupUrl: (process.env.SIGNUP_URL || "").trim() || null,
    bookingUrl: (process.env.BOOKING_URL || process.env.NEXT_PUBLIC_BOOKING_URL || "").trim() || null,
    foundingEndDate: /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : null,
    billCheckUrl: (process.env.BILL_CHECK_URL || "").trim() || null,
    // the browser only ever sees the site's own proxy (app/api/bill-check), never the app URL or secret
    billCheckApi: (process.env.BILL_CHECK_API_URL || "").trim() && (process.env.BILL_CHECK_API_SECRET || "").trim() ? "/api/bill-check" : null,
    signInUrl: (process.env.SIGNIN_URL || "").trim() || "https://app.tryeverstock.com/sign-in",
    billCheckReports: process.env.BILL_CHECK_REPORTS === "1",
    stockbotUrl: (process.env.STOCKBOT_URL || "").trim() || null,
  };
}

export const siteScript = (c: SiteConfig) => `window.__ES_SITE=${JSON.stringify(c).replace(/</g, "\\u003c")};`;
