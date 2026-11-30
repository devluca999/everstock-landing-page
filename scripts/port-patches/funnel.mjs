// The bill-check funnel (2026-11-24, eBRAiN tasks/luca "Rework the landing page to suit the funnel",
// strategy strategies/bill-check-funnel-gtm). The free bill check becomes the way in:
//   - the hero's primary button reads Luca's line, "Send us the bills. We check them." (plural:
//     the check needs two bills from the same supplier), with "Free. No account." under it;
//   - the Shopify / Etsy audience line goes (the platform logos stay: they are integrations);
//   - a "How the check works" section and a privacy block follow the hero;
//   - pricing gets the free entry row before stockbot and the founding close after the cards;
//     /pricing's stockbot strip leads with the free check and closes on founding pricing.
// Every free-check button goes through the host's openBillCheck (lib/cta.ts): BILL_CHECK_URL once
// the check runs (eBRAiN tasks/jordi task 30), the claim form until then, and the note under the
// buttons says "Opening soon" until then.
// Copy rules: operator language, third person, no dashes, no exclamation marks, no emoji. Claims
// stay inside the strategy's ladder: price changes against the buyer's own bills, duplicates, and
// with a packing slip, items billed beyond what arrived. Never the cross-supplier comparison until
// Jordi confirms its tests (it is the audit on feature/value-prop-audit-and-build).
// Loaded after claims.mjs for both pages, so anchors are the text the other patches leave.
// Carry these into the design (Claude Design "Everstock site"), then delete them.
import { stampedCta, textCta, outlineCta, ctaRow } from "./cta.mjs";

const MONO = "font-family:'Geist Mono',ui-monospace,monospace;";
const DISPLAY = "font-family:'General Sans','Space Grotesk',sans-serif;";
const EYEBROW = `margin:0;${MONO}font-size:11px;font-weight:500;letter-spacing:0.1em;text-transform:uppercase;color:rgb(var(--ink) / 0.64);`;
const NOTE = `margin:0;${MONO}font-size:12px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:rgb(var(--ink) / 0.64);`;

// The stockbot page (Luca, 2026-11-28: "See stockbot" in the top nav, and a way to learn more where
// stockbot is the thing being shown). {{ stockbotUrl }} is STOCKBOT_URL (lib/siteConfig.ts); while it
// is unset, {{ hasStockbot }} is false and none of these render (the subdomain's Dec 1 gate).
const SB_DESK =
  `<sc-if value="{{ hasStockbot }}" hint-placeholder-val="{{ true }}"><a href="{{ stockbotUrl }}" data-cta="nav-sb" style="font-size:14px;font-weight:500;color:rgb(var(--ink) / 0.72);" style-hover="color:rgb(var(--ink));">See stockbot</a></sc-if>`;
const SB_MENU = (extra = "") =>
  `<sc-if value="{{ hasStockbot }}" hint-placeholder-val="{{ true }}"><a href="{{ stockbotUrl }}" data-cta="nav-sb" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:500;border-bottom:1px solid rgb(var(--ink) / 0.08);${extra}">See stockbot</a></sc-if>`;
const SB_MORE = (style = "", label = "Learn more about stockbot →") =>
  `<sc-if value="{{ hasStockbot }}" hint-placeholder-val="{{ true }}"><a href="{{ stockbotUrl }}" data-cta="sb-more" style="display:inline-flex;align-items:center;justify-self:start;min-height:44px;font-size:15px;font-weight:600;color:rgb(var(--ink));text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;text-decoration-color:rgb(var(--ink) / 0.35);white-space:nowrap;${style}" style-hover="text-decoration-color:rgb(var(--ink));">${label}</a></sc-if>`;

export const LINE = "Send us the bills. We check them.";
// The web entry (Luca, 2026-11-25, eBRAiN tasks/luca "the free check on the landing page: one bill
// in, a result out"): one bill, and the action on the web is an upload. LINE ("Send us the bills.
// We check them.") stays for the text channel only. Final wording is Luca's.
export const ENTRY = "Upload a bill. We check it free.";
export const ENTRY_BTN = "Upload a bill";
// the new buttons' stamp keys (bc: the section, prf: the free row, pfc: the founding close)
export const STAMP_KEYS = ["bc", "prf", "pfc", "clm"];

const STEPS = [
  ["Upload one bill", "A photo or PDF of one supplier bill. A bill you have already paid works."],
  ["stockbot reads it back", "It lists the supplier, items, quantities and prices it read, so you see exactly what it took from the page."],
  ["You see what it found", "Money first, then each line it flagged: totals that do not add up, charges that appear twice, fees the bill contradicts. Each comes with a note ready to send the supplier. Add last month's bill and it checks for price drift; add the packing slip and it checks what arrived."],
];
const PRIVACY = [
  ["Start with a paid bill", "A bill you have already paid is enough."],
  ["Cross out bank details", "The check only needs the supplier, items, quantities and prices."],
  // S103 §5.2 (convex/channels/freeCheck.ts): files are never stored; the figures read off them stay
  // with the sender's number for a week so the next bill is checked against this one, then go
  // unless the person signs up; never used for anyone else (checked with the product session)
  ["Files never stored", "Everstock reads your files and never keeps them. The figures it read stay with your number for a week so your next bill is checked against this one, then they are deleted unless you sign up."],
  ["Never used for anyone else", "Nothing you send is used to check anyone else's bills."],
  ["Only what was read", "The result shows exactly what stockbot read from the page, and nothing else."],
  ["No logins", "No accounting or bank logins. Bills only."],
];

const step = ([t, d], i) =>
  `<li style="display:grid;grid-template-columns:44px 1fr;gap:4px 14px;padding:18px 0;border-bottom:1px solid rgb(var(--ink) / 0.12);">` +
  `<span aria-hidden="true" style="grid-row:span 2;${MONO}font-size:13px;font-weight:500;letter-spacing:0.06em;color:rgb(var(--ink) / 0.64);padding-top:3px;">0${i + 1}</span>` +
  `<span style="${DISPLAY}font-size:clamp(18px,1.5vw,21px);font-weight:600;line-height:1.25;letter-spacing:-0.015em;color:rgb(var(--ink));">${t}</span>` +
  `<span style="font-size:15.5px;line-height:1.55;color:rgb(var(--ink) / 0.72);text-wrap:pretty;">${d}</span></li>`;

const promise = ([t, d]) =>
  `<li style="display:grid;gap:6px;align-content:start;padding:18px 0 0;border-top:1px solid rgb(var(--ink) / 0.12);">` +
  `<span style="font-size:16px;font-weight:600;line-height:1.3;color:rgb(var(--ink));">${t}</span>` +
  `<span style="font-size:15px;line-height:1.5;color:rgb(var(--ink) / 0.7);text-wrap:pretty;">${d}</span></li>`;

// The problem section and the bill check are one section (Luca, 2026-11-25: "consolidate those 2
// sections into 1"). The falling boxes stay; the three pain lines condense into a lead-in, and the
// free check is the focus: the headline, what it does, the button (it fades in once the stack has
// landed, the design's stkCta reveal). Under the stack, on the same grid, how the check works and
// the privacy promises. The stack rises to the headline (stkL2Ref), and on phones it sits below the
// button (stkCtaRef), as the design's layoutStakes already does.
const KEEP = (w) => `<span data-keep="true" style="color:#C46620;">${w}</span>`;
const REVEAL = (i) => `opacity:{{ so${i} }};transform:{{ st${i} }};transition:{{ stTr }};`;
const GRID_BG = "background-color:rgb(var(--bg));background-image:linear-gradient(rgb(var(--ink) / 0.045) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--ink) / 0.045) 1px,transparent 1px);background-size:84px 84px;";

// Hierarchy (Luca, 2026-11-25: "better information hierarchy"): the pain is a quiet, scannable
// list of three lines (an orange tick each, the keyword in orange); the check is the loudest thing
// in the section (eyebrow, the headline, four facts as chips, one sentence), then the button.
const PAIN = [
  `POs, supplier chasing and invoice reconciliation eat your ${KEEP("week")}.`,
  `You’re always ${KEEP("firefighting")}, never sure what’s coming.`,
  `Running out of stock shouldn’t be the ${KEEP("cost of growing")}.`,
];
const FACTS = ["$0", "One bill", "No account", "Files never stored"];
const painLi = (t) =>
  `<li style="display:grid;grid-template-columns:18px 1fr;align-items:baseline;font-size:clamp(16px,1.3vw,18.5px);line-height:1.45;color:rgb(var(--ink) / 0.78);text-wrap:pretty;"><span aria-hidden="true" style="width:8px;height:8px;border-radius:1px;background:#C46620;transform:translateY(-2px);"></span><span>${t}</span></li>`;
const fact = (t) =>
  `<li style="display:inline-flex;align-items:center;height:30px;padding:0 11px;border:1px solid rgb(var(--ink) / 0.24);border-radius:4px;background:rgb(var(--bg) / 0.72);${MONO}font-size:11.5px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:rgb(var(--ink) / 0.9);white-space:nowrap;">${t}</li>`;

const PROBLEM_TEXT = [
  `<div style="position:relative;z-index:40;padding:{{ stakesPad }};display:flex;flex-direction:column;justify-content:{{ stakesJustify }};gap:clamp(28px,5svh,48px);pointer-events:none;">`,
  `        <div data-stkline="0" style="display:grid;gap:14px;max-width:{{ stMax }};${REVEAL(0)}">`,
  `          <p style="${EYEBROW}color:#C46620;">Sound familiar?</p>`,
  `          <ul aria-label="The week you have now" style="list-style:none;margin:0;padding:0;display:grid;gap:8px;">${PAIN.map(painLi).join("")}</ul>`,
  `        </div>`,
  `        <div ref="{{ stkL2Ref }}" data-stkline="1" style="display:grid;gap:18px;max-width:{{ stMax }};padding-top:clamp(22px,3.5svh,36px);border-top:1px solid rgb(var(--ink) / 0.14);${REVEAL(1)}">`,
  `          <p style="${EYEBROW}">The free bill check</p>`,
  `          <h2 id="bc-h" style="margin:0;${DISPLAY}font-weight:600;font-size:clamp(36px,4.6vw,66px);line-height:1.0;letter-spacing:-0.035em;color:rgb(var(--ink));text-wrap:balance;">${ENTRY}</h2>`,
  `          <ul aria-label="What it costs" style="list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px;">${FACTS.map(fact).join("")}</ul>`,
  `          <p style="margin:0;max-width:44ch;font-size:clamp(16px,1.3vw,18px);line-height:1.5;color:rgb(var(--ink) / 0.76);text-wrap:pretty;">Upload one supplier bill, a photo or a PDF. stockbot reads every line and shows what it found, money first: totals that do not add up, charges that appear twice, fees the bill contradicts.</p>`,
  `        </div>`,
  `        <div ref="{{ stkCtaRef }}" style="display:grid;gap:12px;padding-bottom:36px;max-width:{{ stMax }};${REVEAL(1)}">`, // the buttons arrive with the headline (Luca, 2026-11-25), not after the stack lands
  `          ${ctaRow(stampedCta({ key: "bc", to: "check", label: ENTRY_BTN }), textCta({ to: "demo", label: "Book a demo" }))}`,
  `          <p style="${NOTE}">{{ billCheckNote }}</p>`,
  `          ${SB_MORE("pointer-events:auto;")}`,
  `        </div>`,
  `      </div>`,
].join("\n");

const HOW = [
  `<div id="bill-check" aria-labelledby="bc-how-h" style="position:relative;${GRID_BG}border-top:1px solid rgb(var(--ink) / 0.1);">`,
  `      <div style="padding:clamp(48px,7svh,80px) var(--edge) clamp(64px,9svh,104px);display:grid;gap:clamp(36px,5svh,56px);">`,
  `        <div style="display:grid;gap:14px;">`,
  `          <h3 id="bc-how-h" style="${EYEBROW}">How the check works</h3>`,
  `          <ol style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:0 clamp(24px,3vw,44px);">${STEPS.map(step).join("")}</ol>`,
  `          <p style="margin:0;max-width:72ch;font-size:14px;line-height:1.55;color:rgb(var(--ink) / 0.64);text-wrap:pretty;">What a first check cannot judge: a first order from a supplier, or a price rise the supplier made for every customer. Once orders run through Everstock, every later bill is checked against its order.</p>`,
  `        </div>`,
  `        <div id="privacy" aria-labelledby="bc-privacy-h" style="display:grid;gap:20px;padding:clamp(22px,3vw,34px);border:1px solid rgb(var(--ink) / 0.14);border-radius:12px;background:rgb(var(--bg) / 0.86);">`,
  `          <div style="display:grid;gap:8px;">`,
  `            <p style="${EYEBROW}">Privacy</p>`,
  `            <h3 id="bc-privacy-h" style="margin:0;${DISPLAY}font-weight:600;font-size:clamp(22px,2.2vw,30px);line-height:1.15;letter-spacing:-0.02em;color:rgb(var(--ink));">Your bills stay yours.</h3>`,
  `          </div>`,
  `          <ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px 28px;">${PRIVACY.map(promise).join("")}</ul>`,
  `        </div>`,
  `      </div>`,
  `    </div>`,
].join("\n");

// the free entry row above the stockbot card (home pricing, light tone)
const FREE_ROW =
  `<div aria-label="Free bill check" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 28px;padding:16px clamp(16px,2vw,24px);border:1px solid rgb(var(--ink) / 0.16);border-radius:8px;background:rgb(var(--bg));">` +
  `<div style="flex:1 1 320px;min-width:0;display:grid;gap:6px;">` +
  `<p style="margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;"><span style="${MONO}font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:rgb(var(--ink));">{{ prFreeName }}</span><span style="${MONO}font-variant-numeric:tabular-nums lining-nums;font-size:22px;font-weight:500;line-height:1;letter-spacing:-0.02em;color:rgb(var(--ink));">{{ prFreeAmount }}</span></p>` +
  `<p style="margin:0;max-width:62ch;font-size:15px;line-height:1.5;color:rgb(var(--ink) / 0.74);text-wrap:pretty;">{{ prFreeLine }}</p></div>` +
  `<div style="display:grid;gap:6px;justify-items:end;">${outlineCta({ key: "prf", to: "check", label: ENTRY_BTN })}<span style="${MONO}font-size:11px;letter-spacing:0.06em;color:rgb(var(--ink) / 0.64);">{{ billCheckNote }}</span></div></div>`;

// the founding close under the cards, before the billing FAQ (home pricing)
// centred (Luca, 2026-11-25: left-aligned, the centre and right of the row sat empty)
const CLOSE =
  `<div style="display:grid;gap:12px;justify-items:center;text-align:center;margin-top:clamp(12px,2svh,24px);padding:clamp(28px,4svh,44px) 0;border-top:1px solid rgb(var(--ink) / 0.14);border-bottom:1px solid rgb(var(--ink) / 0.14);">` +
  `<p style="${NOTE}">{{ seatsLine }}</p>` +
  `<h3 style="margin:0;max-width:24ch;${DISPLAY}font-weight:600;font-size:clamp(26px,2.8vw,40px);line-height:1.1;letter-spacing:-0.025em;color:rgb(var(--ink));text-wrap:balance;">{{ prCloseTitle }}</h3>` +
  `<p style="margin:0;max-width:52ch;font-size:16.5px;line-height:1.5;color:rgb(var(--ink) / 0.74);text-wrap:pretty;">{{ prCloseLine }}</p>` +
  `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:14px 26px;margin-top:8px;">${stampedCta({ key: "pfc", to: "early", label: "{{ ctaClaimLabel }}" })}${textCta({ to: "demo", label: "Book a demo" })}</div>` +
  `</div>`;

// The pricing header's right side (Luca, 2026-11-25: show the price where the header is empty,
// with the paper planes as the motif): the path as a short ladder, priced from
// lib/pricing.config.ts and following the Monthly / Yearly toggle, with a plane on a dotted trail.
const PLANE =
  `<svg aria-hidden="true" data-plane-still="true" viewBox="0 0 240 120" width="240" height="120" style="position:absolute;right:-6px;top:-62px;width:clamp(150px,16vw,240px);height:auto;overflow:visible;pointer-events:none;">` +
  `<path d="M6 112 C 60 112, 70 40, 130 52 S 200 92, 196 30" fill="none" stroke="rgb(var(--ink) / 0.4)" stroke-width="1.5" stroke-dasharray="1 7" stroke-linecap="round"/>` +
  `<g transform="translate(198 24) rotate(-28)"><path d="M0 0 L-30 -9 L-22 0 Z" fill="rgb(var(--bg))" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 0 L-30 9 L-22 0 Z" fill="rgb(var(--ink) / 0.12)" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linejoin="round"/><path d="M-22 0 L-26 6" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linecap="round"/></g>` +
  `</svg>`;
// Flying planes (Luca, 2026-11-25: planes flying in and out of the header's empty space). Each one
// crosses the whole header (dc-host.css: es-plane-x / -y / -fade), behind the ladder card, with a
// short dotted tail. Under reduced motion they are hidden and the still plane above shows instead.
const PLANE_SVG = (w, flip = false) =>
  `<svg viewBox="-104 -14 110 28" width="${w}" height="${Math.round((w * 28) / 110)}" style="display:block;overflow:visible;${flip ? "transform:scaleX(-1);" : ""}">` +
  `<path d="M-34 0 H-102" stroke="rgb(var(--ink) / 0.38)" stroke-width="1.5" stroke-dasharray="1 7" stroke-linecap="round" fill="none"/>` +
  `<path d="M0 0 L-30 -9 L-22 0 Z" fill="rgb(var(--bg))" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 0 L-30 9 L-22 0 Z" fill="rgb(var(--ink) / 0.12)" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linejoin="round"/><path d="M-22 0 L-26 6" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linecap="round"/>` +
  `</svg>`;
const flyer = ({ top, dur, delay, bob, w, rev = false }) =>
  `<div data-plane-x="true" style="position:absolute;left:0;top:${top};width:100%;height:0;animation:${rev ? "es-plane-x-rev" : "es-plane-x"} ${dur}s linear ${delay}s infinite,es-plane-fade ${dur}s linear ${delay}s infinite;">` +
  `<div style="display:inline-block;transform-origin:50% 50%;margin-top:-14px;animation:es-plane-y ${bob}s ease-in-out ${delay}s infinite;">${PLANE_SVG(w, rev)}</div></div>`;
const FLYERS =
  `<div aria-hidden="true" style="position:absolute;top:-64px;bottom:-24px;left:calc(-1 * clamp(20px,4vw,40px));right:calc(-1 * clamp(20px,4vw,40px));overflow:hidden;pointer-events:none;">` +
  flyer({ top: "78%", dur: 17, delay: -5, bob: 6.5, w: 128 }) +
  flyer({ top: "3%", dur: 23, delay: -15, bob: 8, w: 104, rev: true }) +
  flyer({ top: "96%", dur: 29, delay: -24, bob: 7.2, w: 88 }) +
  `</div>`;
const rung = (name, price, note = "", strong = false) =>
  `<li style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:2px 16px;padding:${strong ? 12 : 8}px 0;border-bottom:1px solid rgb(var(--ink) / 0.12);">` +
  `<span style="${DISPLAY}font-size:${strong ? 18 : 16}px;font-weight:600;letter-spacing:-0.01em;color:rgb(var(--ink));">${name}</span>` +
  `<span data-price="true" style="${MONO}font-variant-numeric:tabular-nums lining-nums;font-size:${strong ? 22 : 16}px;font-weight:500;letter-spacing:-0.02em;color:rgb(var(--ink));white-space:nowrap;animation:{{ prAnim }};">${price}</span>` +
  (note ? `<span style="grid-column:1 / -1;font-size:13px;line-height:1.4;color:rgb(var(--ink) / 0.64);">${note}</span>` : "") + `</li>`;
const per = (id) => `<span style="font-size:12px;color:rgb(var(--ink) / 0.6);">{{ pr_${id}_pre }} </span>{{ pr_${id}_amount }}<span style="font-size:12px;color:rgb(var(--ink) / 0.6);">{{ pr_${id}_per }}</span>`;
const LADDER =
  `<div style="position:relative;flex:0 1 380px;min-width:min(100%,300px);margin-top:8px;">${PLANE}` +
  `<div style="position:relative;padding:18px clamp(18px,2vw,24px) 8px;border:1px solid rgb(var(--ink) / 0.16);border-radius:10px;background:rgb(var(--bg));">` +
  `<p style="${EYEBROW}">The path, priced</p>` +
  `<ol style="list-style:none;margin:6px 0 0;padding:0;">` +
  rung("Free bill check", "{{ prFreeAmount }}", "One bill, checked. No account.") +
  rung("stockbot", "{{ prFoundingAmount }}<span style=\"font-size:12px;color:rgb(var(--ink) / 0.6);\">/mo</span>", "Founding price for your first {{ prFoundingMonths }} months, then {{ pr_stockbot_amount }}/mo", true) +
  rung("Base", per("base")) +
  rung("Scale", per("scale")) +
  rung("Enterprise", per("enterprise")) +
  `</ol></div></div>`;

// Industries, widened (Luca via the product session, 2026-11-25): organised by what a business does
// with its stock. Above the "anything that ships in a box" tabs (kept), three paths: make it,
// resell it, use it to deliver a service. Each shows the same four steps (one product under all
// three) and an "also works for" line in the reader's own words, never trade names side by side.
// One "Focusing on first" line closes it (wording to confirm with Luca).
const STEPS4 = ["Bills checked", "Orders approved", "Deliveries matched", "Claims chased"];
const PATHS = [
  ["Make it", "Your hardware's supply chain, run by text. Parts, bills of materials and builds, bought against what you build.", "Auto, electronics, industrial, hardware", "Hardware founders moving into production, and workshops that build in small batches"],
  ["Resell it", "Buy it, stock it, sell it on, and see the margin on every item.", "Distribution, wholesale, online stores", "Shops that resell what they buy, online or off"],
  ["Use it to deliver a service", "Supplies used up on the job, reordered before they run out.", "Parts, consumables, equipment", "Service businesses that stock their own parts and supplies"],
];
const step4 = (t) =>
  `<li style="display:flex;align-items:center;gap:9px;font-size:14.5px;line-height:1.35;color:rgb(var(--ink) / 0.86);"><span aria-hidden="true" style="flex:none;width:16px;height:16px;border-radius:50%;border:1.5px solid #08745A;display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:6px;border-radius:50%;background:#08745A;"></span></span>${t}</li>`;
const path = ([t, d, kinds, also], i) =>
  `<li style="display:grid;gap:12px;align-content:start;padding:22px clamp(18px,2vw,26px) 20px;border:1px solid rgb(var(--ink) / 0.16);border-radius:10px;background:rgb(var(--bg));">` +
  `<span style="${MONO}font-size:12px;font-weight:500;letter-spacing:0.08em;color:rgb(var(--ink) / 0.56);">0${i + 1} · ${kinds}</span>` +
  `<span style="${DISPLAY}font-size:clamp(22px,2vw,28px);font-weight:600;line-height:1.12;letter-spacing:-0.02em;color:rgb(var(--ink));">${t}</span>` +
  `<span style="font-size:15.5px;line-height:1.5;color:rgb(var(--ink) / 0.74);text-wrap:pretty;">${d}</span>` +
  `<ul aria-label="${t}: what Everstock does" style="list-style:none;margin:4px 0 0;padding:12px 0 0;border-top:1px solid rgb(var(--ink) / 0.12);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;">${STEPS4.map(step4).join("")}</ul>` +
  `<p style="margin:2px 0 0;padding-top:10px;border-top:1px dashed rgb(var(--ink) / 0.2);font-size:13.5px;line-height:1.45;color:rgb(var(--ink) / 0.66);"><span style="${MONO}font-size:10.5px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:rgb(var(--ink) / 0.8);margin-right:8px;">Also works for</span>${also}</p></li>`;
// Its own dark section since 2026-11-29 (Luca: with the workflows section gone, tones alternate
// capabilities (light) → who it's for (dark) → the "ships in a box" tabs (light) → claims (dark)).
const INDUSTRIES_WIDE =
  `<section id="who-its-for" data-tone="dark" data-screen-label="04 Who it's for" aria-labelledby="who-h" style="position:relative;${GRID_BG}color:rgb(var(--ink));border-top:1px solid rgb(var(--ink) / 0.08);">` +
  `<div style="padding:clamp(88px,12svh,128px) var(--edge);display:grid;gap:clamp(22px,3.2svh,32px);">` +
  `<div style="display:grid;gap:12px;max-width:780px;">` +
  `<p style="${EYEBROW}">Products or services</p>` +
  `<h2 id="who-h" style="margin:0;${DISPLAY}font-weight:600;font-size:clamp(30px,3.6vw,50px);line-height:1.05;letter-spacing:-0.03em;color:rgb(var(--ink));text-wrap:balance;">Make it, resell it, or use it on the job. One product runs under all three.</h2>` +
  `<p style="margin:0;max-width:60ch;font-size:clamp(16px,1.3vw,18px);line-height:1.5;color:rgb(var(--ink) / 0.72);text-wrap:pretty;">If your business buys, stocks or uses up physical goods, Everstock handles the paperwork around them. stockbot proposes, and you approve every order.</p>` +
  `</div>` +
  `<ul aria-label="What you do with your stock" style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;">${PATHS.map(path).join("")}</ul>` +
  `<p style="margin:0;font-size:15.5px;line-height:1.5;color:rgb(var(--ink) / 0.8);"><span style="${MONO}font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:rgb(var(--ink));margin-right:10px;">Focusing on first</span>Teams of 1 to 20 that buy from the same suppliers every week.</p>` +
  `</div></section>`;

// Claims and warranty (Luca, 2026-11-25): its own section, written for where the product is going:
// claims for any supplier, registered, filed, chased and reconciled, with HVAC as the worked
// example. The approval rule holds here too: nothing is sent without the person's yes. Sits after
// Industries ("Claims chased" is one of the four steps there), before Setup.
const CLAIM_STEPS = [
  ["Register", "When a part goes in, Everstock logs the serial, the purchase and the install date, so the proof is ready before anything fails."],
  ["File", "It builds the packet each manufacturer or supplier asks for, checks it against their rules, and files it once you approve."],
  ["Chase", "It follows up until there is an answer, and when a claim is denied it drafts the appeal with the missing proof."],
  ["Reconcile", "It matches the credit or the replacement part to the claim, so nothing is left open on your books."],
];
const EXAMPLE_ROWS = [
  ["Registered", "Install, Mar 4", "done"],
  ["Filed", "Packet checked against the maker's rules", "done"],
  ["Chased", "Follow-up sent on day 10", "done"],
  ["Reconciled", "Credit matched to the replacement part", "now"],
];
const claimStep = ([t, d], i) =>
  `<li style="display:grid;grid-template-columns:40px 1fr;gap:4px 12px;padding:16px 0;border-bottom:1px solid rgb(var(--ink) / 0.12);">` +
  `<span aria-hidden="true" style="grid-row:span 2;${MONO}font-size:12px;font-weight:500;letter-spacing:0.06em;color:rgb(var(--ink) / 0.6);padding-top:4px;">0${i + 1}</span>` +
  `<span style="${DISPLAY}font-size:clamp(18px,1.5vw,21px);font-weight:600;line-height:1.25;letter-spacing:-0.015em;color:rgb(var(--ink));">${t}</span>` +
  `<span style="font-size:15px;line-height:1.55;color:rgb(var(--ink) / 0.72);text-wrap:pretty;">${d}</span></li>`;
const exRow = ([t, d, s]) =>
  `<li style="display:grid;grid-template-columns:18px minmax(0,1fr);gap:2px 12px;padding:10px 0;border-top:1px dashed rgba(26,27,31,0.24);">` +
  `<span aria-hidden="true" style="grid-row:span 2;width:12px;height:12px;margin-top:4px;border-radius:50%;${s === "now" ? "background:#08745A;box-shadow:0 0 0 3px rgba(8,116,90,0.18);" : "border:2px solid #08745A;"}"></span>` +
  `<span style="font-size:15px;font-weight:600;color:#1A1B1F;">${t}</span>` +
  `<span style="${MONO}font-size:11.5px;letter-spacing:0.02em;color:#4E4A43;">${d}</span></li>`;
const CLAIMS_SECTION =
  `<section id="claims" data-tone="dark" data-screen-label="05b Claims and warranty" aria-labelledby="claims-h" style="position:relative;${GRID_BG}color:rgb(var(--ink));border-top:1px solid rgb(var(--ink) / 0.08);">` +
  `<div style="padding:clamp(72px,10svh,112px) var(--edge);display:flex;flex-wrap:wrap;gap:40px clamp(32px,6vw,96px);">` +
  `<div style="flex:1.1 1 400px;min-width:0;display:grid;gap:18px;align-content:start;">` +
  `<p style="${EYEBROW}">Claims and warranty</p>` +
  `<h2 id="claims-h" style="margin:0;max-width:18ch;${DISPLAY}font-weight:600;font-size:clamp(32px,3.8vw,54px);line-height:1.04;letter-spacing:-0.03em;color:rgb(var(--ink));text-wrap:balance;">Warranty claims, filed and chased until the credit lands.</h2>` +
  `<p style="margin:0;max-width:50ch;font-size:clamp(16px,1.3vw,18px);line-height:1.5;color:rgb(var(--ink) / 0.74);text-wrap:pretty;">For any supplier or manufacturer. Everstock builds each claim from the paperwork you already have, and nothing is sent until you approve it.</p>` +
  `<ol style="list-style:none;margin:6px 0 0;padding:0;border-top:1px solid rgb(var(--ink) / 0.12);">${CLAIM_STEPS.map(claimStep).join("")}</ol>` +
  ctaRow(stampedCta({ key: "clm", to: "demo", label: "See claims in a demo" }), textCta({ to: "early", label: "{{ ctaClaimLabel }}" }), "margin-top:10px;") +
  `</div>` +
  `<div style="flex:0.9 1 340px;min-width:0;align-self:center;">` +
  `<figure aria-labelledby="claims-ex" style="margin:0;padding:22px clamp(18px,2vw,26px);border-radius:6px;background:#EEE8DD;color:#1A1B1F;box-shadow:0 24px 50px -28px rgba(0,0,0,0.65);transform:rotate(-0.6deg);">` +
  `<p style="margin:0;${MONO}font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#4E4A43;">Worked example · HVAC</p>` +
  `<p id="claims-ex" style="margin:10px 0 4px;${DISPLAY}font-size:clamp(19px,1.7vw,23px);font-weight:600;line-height:1.25;letter-spacing:-0.015em;">A compressor fails eight months after install.</p>` +
  `<p style="margin:0 0 12px;font-size:14.5px;line-height:1.55;color:#3f3b35;text-wrap:pretty;">The tech texts a photo of the data plate. Everstock finds the unit's registration and install date, builds the claim the manufacturer's way, and follows it to the credit.</p>` +
  `<ol style="list-style:none;margin:0;padding:0;">${EXAMPLE_ROWS.map(exRow).join("")}</ol>` +
  `<p style="margin:12px 0 0;${MONO}font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase;color:#6b655c;">Example</p>` +
  `</figure></div>` +
  `</div></section>`;

const AUDIENCE = {
  why: "Funnel: the Shopify / Etsy audience line goes (the strategy opens four doors, not one seller type); the logos under it stay, as what Everstock works with",
  find: ">Built for sellers on Shopify, Etsy, and wherever you sell next.</p>",
  replace: ">Works with the tools you already run.</p>",
};

/* ---------- home (v9) ---------- */
// Sign in (Luca, 2026-11-25, tasks/luca: "wire app.tryeverstock.com and add Sign in"): a quiet text
// link at the end of the desktop links, after a hairline, and a row in the phone menu. {{ signInUrl }}
// comes from lib/siteConfig.ts (SIGNIN_URL, default https://app.tryeverstock.com/sign-in).
const SIGN_IN_DESK =
  `<span aria-hidden="true" style="width:1px;height:18px;background:rgb(var(--ink) / 0.22);"></span>` +
  `<a href="{{ signInUrl }}" style="font-size:14px;font-weight:500;color:rgb(var(--ink) / 0.72);" style-hover="color:rgb(var(--ink));">Sign in</a>`;
const SIGN_IN_MENU = (extra = "") =>
  `<a href="{{ signInUrl }}" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:500;${extra}">Sign in</a>`;

export const home = {
  logicPatches: [
    {
      why: "Funnel: the new buttons' APPROVED stamps (the section, the free pricing row, the founding close) land on hover like the others",
      find: "...['sp','nav',",
      replace: "...[" + STAMP_KEYS.map((k) => `'${k}'`).join(",") + ",'sp','nav',",
    },
    {
      why: "Nav (Luca, 2026-11-25): once solid, a firmer hairline and a soft shadow set it apart from the dark sections under it",
      find: "navLine: solid ? 'rgb(var(--ink) / 0.12)' : 'rgb(var(--ink) / 0)',",
      replace: "navLine: solid ? 'rgb(var(--ink) / 0.2)' : 'rgb(var(--ink) / 0)', navShadow: solid ? '0 14px 30px -16px rgba(0,0,0,0.7)' : 'none',",
    },
    {
      why: "Footer (Luca, 2026-11-25): the crate stack sits close beside the headline (it was centred in the far column), and the rule under the CTAs comes up",
      find: "fArt: '2 / 2 / 3 / 3', fArtH: '0px', fArtMt: '24px', fRuleMt: 'clamp(104px,13svh,136px)',",
      replace: "fArt: '2 / 2 / 3 / 3', fArtH: '0px', fArtMt: '24px', fArtJc: 'flex-start', fRuleMt: 'clamp(56px,8svh,84px)',",
    },
    {
      why: "Footer: the phone layout keeps the stack centred under the CTAs",
      find: "fArt: '4 / 1 / 5 / 2', fArtH: 'auto', fArtMt: '56px',",
      replace: "fArt: '4 / 1 / 5 / 2', fArtH: 'auto', fArtMt: '56px', fArtJc: 'center',",
    },
    {
      why: "Marquee (2026-11-25): matches the Setup heading",
      find: "'Live in days',",
      replace: "'Simple setup',",
    },
  ],
  templatePatches: [
    {
      why: "Nav CTA (Luca, 2026-11-25): Claim your spot gets a clear keyboard focus ring (ink, off the button) next to its hover",
      find: /(data-cta="nav"[^>]*?)( style-active="transform:scale\(0\.985\);">)/g,
      count: 1,
      replace: (_m, head, tail) => `${head} style-focus="outline:2px solid rgb(var(--ink));outline-offset:3px;"${tail}`,
    },
    {
      why: "Nav (Luca, 2026-11-25): 'Get a Stock Plan' was not the right header CTA; it becomes 'Upload a bill' (the free check's upload; was 'Send paperwork' briefly), then Sign in (the app's sign-in page)",
      find: '<a href="#stock-plan" onClick="{{ goPF }}" style="font-size:14px;font-weight:500;color:rgb(var(--ink));text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;text-decoration-color:rgb(var(--ink) / 0.4);" style-hover="text-decoration-color:rgb(var(--ink));">Get a Stock Plan</a>',
      replace: `<a href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="navp" style="font-size:14px;font-weight:500;color:rgb(var(--ink));text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;text-decoration-color:rgb(var(--ink) / 0.4);" style-hover="text-decoration-color:rgb(var(--ink));">Upload a bill</a>${SB_DESK}${SIGN_IN_DESK}`,
    },
    {
      why: "Nav (Luca, 2026-11-25): the phone menu's 'Get a Stock Plan' becomes 'Upload a bill', then Sign in",
      find: '<a href="#stock-plan" onClick="{{ goPF }}" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:500;color:rgb(var(--ink));border-bottom:1px solid rgb(var(--ink) / 0.08);">Get a Stock Plan</a>',
      replace: `<a href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="navp" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:500;color:rgb(var(--ink));border-bottom:1px solid rgb(var(--ink) / 0.08);">Upload a bill</a>${SB_MENU("color:rgb(var(--ink));")}${SIGN_IN_MENU("color:rgb(var(--ink));")}`,
    },
    {
      why: "Funnel: the hero's primary button is the free bill check (it keeps data-cta 'hero' for its stamp; openBillCheck tags it bill-check-hero)",
      find: /href="#waitlist" onClick="\{\{ openFounding \}\}" data-cta="hero"([^>]*)>\{\{ ctaClaimLabel \}\}/g,
      count: 1,
      // the longer label wraps instead of running off a phone (min-height, not height; nowrap off)
      replace: (_m, rest) =>
        `href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="hero"${rest.replace("height:58px;padding:0 30px;", "min-height:58px;max-width:100%;box-sizing:border-box;padding:10px clamp(20px,5vw,30px);").replace("font-weight:600;white-space:nowrap;", "font-weight:600;line-height:1.25;text-align:left;")}>${ENTRY}`,
    },
    {
      why: "Funnel: under the hero's buttons, what the check costs (and 'Opening soon' until it runs) instead of the founding seat count, which moves to the pricing close",
      find: /(id="hero-cta"[\s\S]*?<\/div>\n *<p [^>]*>)\{\{ seatsLine \}\}/g,
      count: 1,
      replace: (_m, head) => `${head}{{ billCheckNote }}`,
    },
    AUDIENCE,
    {
      why: "Funnel: the problem section carries the bill check; its label says so",
      find: '<section ref="{{ stakesRef }}" id="problem" data-tone="dark" data-screen-label="02 Problem"',
      replace: '<section id="problem" data-tone="dark" data-screen-label="02 Problem + bill check" aria-labelledby="bc-h"',
    },
    {
      why: "Funnel: the boxes start when half of the stage (text + stack) is in view; observing the whole section, which now also holds how the check works, never reached half on a phone, so the stack never fell and the button never showed",
      find: /(<section id="problem"[^>]*>\n *<div )(style="position:relative;height:100%;overflow:hidden;)/g,
      count: 1,
      replace: (_m, head, style) => `${head}ref="{{ stakesRef }}" ${style}`,
    },
    {
      why: "Funnel: the three pain lines condense into a lead-in and the free check takes the focus, over the falling boxes (this replaces the section's proof chips and its Stock Plan button)",
      find: /<div style="position:relative;z-index:40;padding:\{\{ stakesPad \}\};[\s\S]*?\n( *)<\/div>\n( *)<\/div>\n( *)<\/section>/g,
      count: 1,
      replace: (_m, a, b, c) => `${PROBLEM_TEXT}\n${b}</div>\n${b}${HOW}\n${c}</section>`,
    },
    {
      why: "Funnel: the free entry row comes first in pricing, above the stockbot card",
      find: /(\n *)(<div style="display:flex;flex-wrap:wrap;align-items:center;gap:28px clamp\(28px,5vw,72px\);">\n *<article aria-label="stockbot")/g,
      count: 1,
      replace: (_m, ind, cards) => `${ind}${FREE_ROW}${ind}${cards}`,
    },
    {
      why: "stockbot page (Luca, 2026-11-28): the stockbot card links to the stockbot page under its headline (shown once STOCKBOT_URL is set)",
      find: /(<article aria-label="stockbot"[\s\S]*?<\/h3>)/g,
      count: 1,
      replace: (_m, head) => `${head}${SB_MORE()}`,
    },
    {
      why: "Pricing (2026-11-25): the stockbot card sits at the top of its row beside the plan list (centred, it left a tall empty gap above it)",
      find: '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:28px clamp(28px,5vw,72px);">',
      replace: '<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:28px clamp(28px,5vw,72px);">',
    },
    {
      why: "Pricing (2026-11-25): the header's empty right side holds the path, priced (follows the toggle), with a paper plane on a dotted trail",
      find: /<div style="display:grid;gap:12px;margin-bottom:clamp\(8px,1\.6svh,18px\);">(<h2 [^>]*>Land with stockbot\. Expand with Everstock\.<\/h2><p [^>]*>\{\{ prIntro \}\}<\/p><\/div>)/g,
      count: 1,
      replace: (_m, inner) =>
        `<div style="position:relative;display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:36px clamp(32px,5vw,80px);margin-bottom:clamp(8px,1.6svh,18px);">${FLYERS}` +
        `<div style="position:relative;flex:1 1 420px;min-width:0;display:grid;gap:12px;">${inner}${LADDER}</div>`,
    },
    {
      why: "CTAs (2026-11-25): 'Try it now' on the Example week strip opened the Stock Plan; trying it is the free check, so it says so and opens the check",
      find: /href="#price-file" onClick="\{\{ goPF \}\}" data-cta="cap"([^>]*)>Try it now/g,
      count: 1,
      replace: (_m, rest) => `href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="cap"${rest}>Try it on your bills`,
    },
    {
      why: "Workflows removed (Luca, 2026-11-29: 'The supply work that runs itself' is redundant now); its logic stays, unused",
      find: /\n  <section id="workflows"[\s\S]*?\n  <\/section>/g,
      count: 1,
      replace: "",
    },
    {
      why: "Links (2026-11-29): 'How it works' pointed at #workflows, which is gone; it goes to the capabilities section ('Everstock learns your operation')",
      find: /href="#workflows"/g,
      count: 3,
      replace: 'href="#capabilities"',
    },
    {
      why: "stockbot's picture (Luca, 2026-11-30): its contact photo on the home page (the stockbot tile in the 'learns your operation' diagram and the 'Approvals by text' phone), on the avatar's own graphite so no beige shows at the rounded corners, is the app's dither-box avatar, as on the stockbot page, not the v9 box. The v9 box stays only in the hidden #outcomes section",
      find: /background:#E8E4DA;([^">]*">)<img data-prbox="true" data-pr-(?:avatar="true"|scale="1\.15") data-keep="true" alt="" style="display:block;image-rendering:pixelated;">/g,
      count: 2,
      replace: (_m, rest) => `background:#16171B;${rest}<img data-sb-avatar="true" src="/brand/stockbot-avatar.png" alt="" style="display:block;width:100%;height:100%;">`,
    },
    {
      why: "stockbot page (Luca, 2026-11-29): the 'Approvals by text' phone card shows stockbot, so it links to the stockbot page under its steps (shown once STOCKBOT_URL is set)",
      find: /(<article data-cap="ap"[\s\S]*?<\/h3>\s*<p[\s\S]*?<\/p>)/g,
      count: 1,
      replace: (_m, head) => `${head}${SB_MORE("min-height:36px;color:#16171B;text-decoration-color:rgb(22 23 27 / 0.35);", "See stockbot →")}`,
    },
    {
      why: "Industries (Luca, 2026-11-25): before the kept tabs, three paths by what a business does with its stock (make, resell, use on the job), the same four steps under each, an 'also works for' line each, and the focus line. Its own dark section since 2026-11-29",
      find: /(<section id="industries"[^>]*>)/g,
      count: 1,
      replace: (m) => `${INDUSTRIES_WIDE}\n  ${m}`,
    },
    {
      why: "Claims and warranty (Luca, 2026-11-25): its own section after Industries, written for the end state (any supplier; register, file, chase, reconcile), HVAC as the worked example",
      find: /(<section id="industries"[\s\S]*?\n *<\/section>)/g,
      count: 1,
      replace: (m) => `${m}\n\n  ${CLAIMS_SECTION}`,
    },
    {
      why: "Field notes (Luca, 2026-11-25): the founders' blog at /blog, linked from the footer's Company column first (the top nav once there are 3+ posts)",
      find: /(<nav aria-label="Company"[^>]*><p [^>]*>Company<\/p>)/g,
      count: 1,
      replace: (m) => m + `<a href="/blog" style="display:inline-flex;align-items:center;min-height:40px;font-size:15px;font-weight:500;color:rgb(var(--ink) / 0.72);white-space:nowrap;" style-hover="color:rgb(var(--ink));">Field notes</a>`,
    },
    {
      why: "Setup (Luca, 2026-11-25): 'Up and running in days' becomes the catchier, simpler promise: setup straight out of the box",
      find: ">Up and running in days.<",
      replace: ">Simple setup, straight out of the box.<",
    },
    {
      why: "Nav (Luca, 2026-11-25): over the dark sections the solid nav was the same graphite as the page, so text seemed to slide into it; a firmer hairline and a soft shadow under it set it apart",
      find: "border-bottom:1px solid {{ navLine }};transition:{{ navTransition }};",
      replace: "border-bottom:1px solid {{ navLine }};box-shadow:{{ navShadow }};transition:{{ navTransition }};",
    },
    {
      why: "Nav (Luca, 2026-11-25): the nav sat at z-index 20 under the problem section's text layer (40) and the in-scene CTAs (30), so they painted over it while scrolling; 50 keeps it on top (the menu sheet at 80 and the dialogs stay above it)",
      find: "position:fixed;top:0;left:0;right:0;z-index:20;padding-top:env(safe-area-inset-top);",
      replace: "position:fixed;top:0;left:0;right:0;z-index:50;padding-top:env(safe-area-inset-top);",
    },
    {
      why: "Footer (Luca, 2026-11-25): the crate stack sits beside the headline instead of centred in the far column",
      find: 'align-self:center;height:{{ fArtH }};margin-top:{{ fArtMt }};display:flex;align-items:center;justify-content:center;',
      replace: 'align-self:center;height:{{ fArtH }};margin-top:{{ fArtMt }};display:flex;align-items:center;justify-content:{{ fArtJc }};',
    },
    {
      why: "Footer (2026-11-25): less air above the headline and around the link rows, so the whole footer fits a laptop screen under the nav at the bottom of the page",
      find: '<div style="padding:clamp(104px,14svh,152px) var(--edge) calc(28px + env(safe-area-inset-bottom));">',
      replace: '<div style="padding:clamp(72px,10svh,104px) var(--edge) calc(20px + env(safe-area-inset-bottom));">',
    },
    {
      why: "Footer (2026-11-25): tighter link block",
      find: 'padding-top:clamp(48px,7svh,72px);border-top:1px solid rgb(var(--ink) / 0.12);display:grid;grid-template-columns:{{ fLinkCols }};',
      replace: 'padding-top:clamp(28px,4svh,44px);border-top:1px solid rgb(var(--ink) / 0.12);display:grid;grid-template-columns:{{ fLinkCols }};',
    },
    {
      why: "Footer (2026-11-25): tighter © row",
      find: '<div style="margin-top:clamp(48px,7svh,72px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 32px;padding-top:20px;',
      replace: '<div style="margin-top:clamp(28px,4svh,44px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 32px;padding-top:16px;',
    },
    {
      why: "Funnel: the founding close ends the cards, before the billing FAQ (the founding seat line now lives here)",
      find: '<div style="display:grid;gap:4px;margin-top:clamp(20px,3svh,36px);max-width:860px;">',
      // the billing FAQ sits centred under the centred close (Luca, 2026-11-25: left-aligned it looked awkward)
      replace: `${CLOSE}<div style="display:grid;gap:4px;margin:clamp(20px,3svh,36px) auto 0;width:100%;max-width:760px;">`,
    },
    {
      why: "Pricing: the billing FAQ's label centres with the block",
      find: 'padding-bottom:6px;">Billing</span>',
      replace: 'padding-bottom:6px;text-align:center;">Billing</span>',
    },
  ],
};

/* ---------- /pricing ---------- */
export const pricing = {
  logicPatches: [],
  templatePatches: [
    {
      why: "Nav CTA (Luca, 2026-11-25): Claim your spot gets a clear keyboard focus ring (ink, off the button) next to its hover",
      find: /(data-cta="nav"[^>]*?)( style-active="transform:scale\(0\.985\);">)/g,
      count: 1,
      replace: (_m, head, tail) => `${head} style-focus="outline:2px solid rgb(var(--ink));outline-offset:3px;"${tail}`,
    },
    {
      why: "Sign in (Luca, 2026-11-25): the header links end with Sign in",
      find: 'text-decoration-color:rgb(var(--ink) / 0.4);text-underline-offset:6px;">Pricing</a>',
      replace: `text-decoration-color:rgb(var(--ink) / 0.4);text-underline-offset:6px;">Pricing</a><a href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="navp" style="font-size:14px;font-weight:500;color:rgb(var(--ink) / 0.72);" style-hover="color:rgb(var(--ink));">Upload a bill</a>${SB_DESK}${SIGN_IN_DESK}`,
    },
    {
      why: "Sign in (Luca, 2026-11-25): the phone menu ends with Sign in",
      find: 'aria-current="page" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:600;">Pricing</a>',
      replace: `aria-current="page" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:600;border-bottom:1px solid rgb(var(--ink) / 0.08);">Pricing</a><a href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="navp" style="display:flex;align-items:center;min-height:52px;font-size:17px;font-weight:500;border-bottom:1px solid rgb(var(--ink) / 0.08);">Upload a bill</a>${SB_MENU()}${SIGN_IN_MENU()}`,
    },
    AUDIENCE,
    {
      why: "Funnel: the stockbot strip leads with the free check (the founding price moves to the line under it)",
      find: /Not ready for a plan\? Start with stockbot at the founding price, <span [^>]*>\{\{ prFoundingMo \}\}<\/span>\./g,
      count: 1,
      replace: `Not ready for a plan? Start free. ${ENTRY}`,
    },
    {
      why: "Funnel: the strip's button is the free check (it keeps data-cta 'sb' for its stamp)",
      find: /href="#waitlist" onClick="\{\{ openFounding \}\}" data-cta="sb"([^>]*)>\{\{ ctaClaimLabel \}\}/g,
      count: 1,
      replace: (_m, rest) => `href="#bill-check-form" onClick="{{ openBillCheck }}" data-cta="sb"${rest}>${ENTRY_BTN}`,
    },
    {
      why: "Funnel: the founding close under the strip: what the check costs, then founding pricing and the claim link",
      find: /(<p [^>]*>)Bring your stockbot to Everstock\. Your history and setup come with you\.<\/p>/g,
      count: 1,
      replace: (_m, p) =>
        `${p}{{ billCheckNote }} Then: {{ prCloseLine }}</p>` +
        textCta({ to: "early", label: "{{ ctaClaimLabel }} →", style: "justify-self:start;font-size:15px;" }) +
        SB_MORE(),
    },
  ],
};
