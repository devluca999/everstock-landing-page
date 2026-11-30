"use client";

import { useSyncExternalStore } from "react";
import DcPage from "./DcPage";

// Client-only, like the other ported pages: the design's logic reads window/document while
// rendering. `fallback` is the server-rendered text (components/dc/SeoFallback.tsx).
const subscribe = () => () => {};

/** @param {{ fallback?: import("react").ReactNode }} props */
export default function StockbotClient({ fallback = null }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? <DcPage /> : fallback;
}
