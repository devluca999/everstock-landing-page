/**
 * Every plan price and billing term on the site, in one place. The home page's pricing
 * section (cards, Monthly / Yearly toggle, billing FAQ), /pricing (scenes, compare table,
 * FAQ) and llms.txt read from here. Never type a price into a component or a patch:
 * yearly totals and per-month equivalents are computed below.
 *
 * Yearly billing is "pay for 10 months, get 12": yearly = monthly × YEARLY_MONTHS_PAID.
 * Per-month equivalents are rounded to the nearest dollar; billed totals are exact.
 */

export const YEARLY_MONTHS_PAID = 10;
export const FOUNDING_SEATS = 100;

export type Billing = "monthly" | "yearly";

export type Plan = {
  id: "stockbot" | "base" | "scale" | "enterprise";
  name: string;
  /** Monthly list price in dollars; null when the price is custom. */
  monthly: number | null;
  /** "From $2,500/mo" plans: the price is a floor, not a figure. */
  from?: boolean;
  /** Offered on yearly billing at monthly × YEARLY_MONTHS_PAID (stockbot, Base). */
  yearly: boolean;
  /** Per-seat add-on, monthly dollars (Base). */
  seatMonthly?: number;
  /** Seats the plan can hold. */
  maxSeats?: number;
  /** Monthly bill ceiling, seats included (Base: $499/mo, as the site said before 2026-11-03). */
  capMonthly?: number;
  trialDays?: number;
  /** Terms lines, by billing view. Contract plans say the same in both. */
  terms: Record<Billing, string>;
  /** A promise shown with the plan (Base's onboarding promise). */
  promise?: string;
  /** Who it's for, one line (the home page's tier rows). */
  line: string;
  cta: "claim" | "demo";
};

/**
 * Founding pricing (eBRAiN decisions/stockbot-pricing-99-2026-11-22): $50 a month for the first
 * 12 months, then stockbot's standard price. Monthly only, no trial, the first 100 customers.
 */
export const FOUNDING = {
  plan: "stockbot" as const,
  monthly: 50,
  months: 12,
  seats: FOUNDING_SEATS,
  yearly: false,
  trial: false,
};

export const BASE_ONBOARDING_DAYS = 90;
export const BASE_PROMISE_DAYS = 30;
/** DECIDE (brief): yearly billing is refundable within this many days. */
export const YEARLY_REFUND_DAYS = 30;

export const PLANS: Plan[] = [
  {
    id: "stockbot",
    name: "stockbot",
    monthly: 99,
    // monthly only for now (Luca, 2026-11-22): a $990 yearly price is not confirmed, so it is not offered
    yearly: false,
    trialDays: 14,
    terms: { monthly: "No commitment, cancel anytime. 14-day free trial.", yearly: "Billed monthly only. No commitment, cancel anytime. 14-day free trial." },
    line: "Text it your paperwork. It catches what you'd miss.",
    cta: "claim",
  },
  {
    id: "base",
    name: "Base",
    monthly: 199,
    yearly: true,
    seatMonthly: 75,
    capMonthly: 499,
    terms: {
      monthly: `${BASE_ONBOARDING_DAYS}-day onboarding commitment, billed monthly.`,
      yearly: `Paid yearly up front, refundable within ${YEARLY_REFUND_DAYS} days.`,
    },
    promise: `Core workflows live in ${BASE_PROMISE_DAYS} days, or cancel with no further charges.`,
    // claims pass (2026-11-22): the audit forbids saying Everstock reads supplier email on its own
    line: "Up to five people, your order history and your rules, in one place.",
    cta: "claim",
  },
  {
    id: "scale",
    name: "Scale",
    monthly: 999,
    yearly: false,
    maxSeats: 50,
    terms: { monthly: "Annual contract, billed quarterly or annually.", yearly: "Annual contract, billed quarterly or annually." },
    line: "Your team and your agent, working off the same page.",
    cta: "demo",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    // "Talk to us" until Luca sets the figure (2026-11-25; it was "From $2,500/mo")
    monthly: null,
    yearly: false,
    terms: {
      monthly: "Annual contract, billed quarterly or annually. Custom pricing.",
      yearly: "Annual contract, billed quarterly or annually. Custom pricing.",
    },
    line: "Multiple agents, your systems, your rules.",
    cta: "demo",
  },
];

export const plan = (id: Plan["id"]) => PLANS.find((p) => p.id === id)!;

/* ---------- arithmetic ---------- */

export const yearlyTotal = (monthly: number) => monthly * YEARLY_MONTHS_PAID;
export const perMonthOfYearly = (monthly: number) => Math.round(yearlyTotal(monthly) / 12);
export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** What a plan card shows for a billing view. */
export function priceFor(p: Plan, billing: Billing) {
  if (p.monthly === null) return { amount: "Talk to us", per: "", pre: "", billed: "", seat: "" };
  const yearly = billing === "yearly" && p.yearly;
  const amount = usd(yearly ? perMonthOfYearly(p.monthly) : p.monthly);
  const billed = yearly ? `Billed ${usd(yearlyTotal(p.monthly))} yearly` : "";
  let seat = "";
  if (p.seatMonthly) {
    // the seat price is shown as is in both views (Luca, 2026-11-03: "showing $75 per seat is
    // enough"; yearly seat maths only gives the customer more numbers to think about)
    seat = `+ ${usd(p.seatMonthly)} per seat`;
    if (p.capMonthly && !yearly) seat += ` · capped at ${usd(p.capMonthly)}/mo`;
  } else if (p.maxSeats) seat = `Up to ${p.maxSeats} seats`;
  return { amount, per: "/mo", pre: p.from ? "From" : "", billed, seat };
}

export const termsFor = (p: Plan, billing: Billing) => p.terms[billing === "yearly" && p.yearly ? "yearly" : "monthly"];

/* ---------- the billing FAQ (home pricing section; /pricing reuses the cancel answer) ---------- */

export const BILLING_FAQ: { q: string; a: string }[] = [
  {
    q: "Can I cancel anytime?",
    a: `stockbot: yes, anytime. Base: after the ${BASE_ONBOARDING_DAYS}-day onboarding period, when it rolls to standard monthly billing. Scale and Enterprise: at the end of the annual contract.`,
  },
  {
    q: "What happens if I upgrade?",
    a: "Your upgrade takes effect immediately, with a one-time prorated credit for the time you haven't used.",
  },
  {
    q: "Is yearly billing refundable?",
    a: `Yes, within ${YEARLY_REFUND_DAYS} days of the charge. After that, yearly billing is non-refundable.`,
  },
  {
    q: `What is the ${BASE_ONBOARDING_DAYS}-day onboarding?`,
    a: `On Base, the first ${BASE_ONBOARDING_DAYS} days are the ramp: we load your documents and products and set up your core workflows with you. Core workflows are live within ${BASE_PROMISE_DAYS} days, or you can cancel with no further charges. After ${BASE_ONBOARDING_DAYS} days, Base rolls to standard monthly billing.`,
  },
];

/** The founding terms in one sentence (cards, /pricing, llms.txt, the claim form). */
export function foundingTerms() {
  const s = plan("stockbot");
  return `For the first ${FOUNDING.seats} customers: ${usd(FOUNDING.monthly)}/mo for your first ${FOUNDING.months} months, then ${usd(s.monthly!)}/mo. Billed monthly, no trial.`;
}

/**
 * The free entry row (eBRAiN strategies/bill-check-funnel-gtm, 2026-11-24): the bill check is
 * free, needs no account and takes one supplier bill (Luca, 2026-11-25). It is not a plan: it
 * has no price to bill, so it sits outside PLANS. Copy only what the check does today: price
 * changes against the buyer's own bills, duplicates, and with a packing slip, items billed
 * beyond what arrived. Never the cross-supplier comparison until Jordi confirms its tests.
 */
export const FREE_CHECK = {
  name: "Free bill check",
  amount: "$0",
  line: "Upload one supplier bill. stockbot reads every line and shows what it found, money first. No account, no card.",
};

/** The founding close at the end of the pricing section (home) and the stockbot strip (/pricing). */
export const FOUNDING_CLOSE = {
  title: "Then keep stockbot at founding pricing.",
  line: () => foundingTerms(),
};

/** The founding line for the stockbot card, by billing view. */
export function foundingLine(billing: Billing) {
  const s = plan("stockbot");
  return billing === "yearly"
    ? `stockbot is billed monthly only. Founding: ${usd(FOUNDING.monthly)}/mo for your first ${FOUNDING.months} months, then ${usd(s.monthly!)}/mo.`
    : `${foundingTerms()} Standard: ${usd(s.monthly!)}/mo, no commitment, cancel anytime. ${s.trialDays}-day free trial.`;
}

/* ---------- /pricing (the compare table, scenes and FAQ show the monthly figures) ---------- */

export function tierHeader(id: Plan["id"]) {
  const pr = priceFor(plan(id), "monthly");
  return { pre: pr.pre, p: pr.amount, per: pr.per };
}

export function sceneNote(id: Plan["id"]) {
  const p = plan(id);
  if (id === "enterprise") return "Built around your operation";
  return priceFor(p, "monthly").seat;
}

export function baseSeatsAnswer() {
  const b = plan("base");
  return `Base is ${usd(b.monthly!)}/mo plus ${usd(b.seatMonthly!)} for each seat, and your bill is capped at ${usd(b.capMonthly!)}/mo, so adding people past that point costs nothing extra. On yearly billing, Base is ${usd(yearlyTotal(b.monthly!))} a year.`;
}

export const seatsRow = () => `${usd(plan("base").seatMonthly!)} each, capped at ${usd(plan("base").capMonthly!)}/mo`;
