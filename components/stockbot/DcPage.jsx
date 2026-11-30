"use client";

/**
 * stockbot (Claude Design "Stockbot.dc.html"), hosted by components/dc/host.jsx. Served at
 * /stockbot and, on stockbot.tryeverstock.com, at / (next.config.ts rewrite). The page's CSS
 * is imported by app/stockbot/page.tsx.
 *
 * Site-side wiring on top of the design's logic (eBRAiN tasks/luca 2026-11-28):
 * - A bill the visitor picks (the hero phone's "Choose a bill", the paperclip, "Upload a bill",
 *   "Or upload a bill") opens the real web bill check (components/forms/BillCheckDialog.tsx)
 *   with that file in it. The design's thread only plays the sample: nothing in it reads a bill.
 * - "Use a sample bill" plays the sample thread without asking for a phone number (no number
 *   is collected for a demo).
 * - "Text now" opens the same web check: there is no stockbot number to text yet (an open
 *   item in the task), and the design's own modal would say a text was sent when none is.
 * - "Sign in" goes to the app's sign-in (SIGNIN_URL).
 */
import * as dcrt from "./generated/dcrt";
import defineLogic from "./generated/logic";
import tree from "./generated/template.json";
import defaults from "./generated/props.json";
import { createDcPage } from "../dc/host";
import { openBillCheck, signInHref } from "@/lib/cta";

const extend = (DesignLogic) =>
  class Logic extends DesignLogic {
    renderVals() {
      return {
        ...super.renderVals(),
        pickFile: (e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = "";
          if (f) openBillCheck("stockbot-upload", undefined, f);
        },
        useSample: () => {
          // the design skips its number question when it already has one; the sample never needs it
          if (!this.state.phone) this.setState({ phone: "sample" });
          this.startWith("INV-4471.pdf", "Meridian Supply · sample");
        },
        openSignup: () => openBillCheck("stockbot-text-now"),
        openSignin: () => {
          window.location.href = signInHref();
        },
      };
    }
  };

export default createDcPage({ name: "stockbot", tree, defaults, dcrt, defineLogic, extend });
