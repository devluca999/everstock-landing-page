import type { Metadata } from "next";
import StockbotClient from "@/components/stockbot/StockbotClient";
import "@/components/stockbot/generated/helmet.css";
import "@/components/stockbot/generated/pseudo.css";
import "@/components/dc/dc-host.css";
import SeoFallback, { type SeoSection } from "@/components/dc/SeoFallback";
import seo from "@/components/stockbot/generated/seo.json";

const TITLE = "stockbot · Send us the bills. We check them.";
const DESCRIPTION = "stockbot checks supplier bills for overcharges. Upload a bill. We check it free.";
const URL = "https://stockbot.tryeverstock.com/";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL },
  twitter: { title: TITLE, description: DESCRIPTION },
};

const DS = "/_ds/everstock-design-system-8b23c388-3b6f-45e0-b4a6-57749b70c168";

/* Site-side fix to the design (scripts/port-dc.mjs, page "stockbot"): the hero thread is a flex column
   that scrolls, and its messages kept the default flex-shrink, so a long thread squeezed them (the
   result card collapsed and hid the money) instead of scrolling. Carry into Claude Design, then delete. */
// The nav's box logo (a port patch) needs room on phones: the mark shrinks and "Text now" drops its icon
// and some padding; under 375px the box stands in for the wordmark (the link keeps its label).
const FIXES =
  "[data-sb-thread]>*{flex-shrink:0}" +
  '@media (max-width:639.98px){[data-sb-mark]{width:28px!important;height:25px!important}header [aria-label="stockbot home"]{gap:7px!important}header nav button{padding:0 15px!important}header nav button>svg{display:none!important}}' +
  '@media (max-width:374.98px){header [aria-label="stockbot home"]{font-size:0!important}}';

/* stockbot, ported from Claude Design ("Everstock site" → Stockbot.dc.html). The source of truth
   is mockup/stockbot/; regenerate components/stockbot/generated with `npm run port`. On the
   stockbot host this page is served at / (next.config.ts). The design system's stylesheets are
   the design's own <helmet> links; only this page loads them. */
export default function Stockbot() {
  return (
    <>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" precedence="default" />
      <link rel="stylesheet" href={`${DS}/tokens/color.css`} precedence="default" />
      <link rel="stylesheet" href={`${DS}/styles.css`} precedence="default" />
      <style href="stockbot-fixes" precedence="default">{FIXES}</style>
      <StockbotClient fallback={<SeoFallback sections={seo as SeoSection[]} />} />
    </>
  );
}
