// The stakes stack (02, the falling boxes after the hero): the last thing to fall is a traffic
// cone that lands on the topmost box (Luca, 2026-11-25), echoing the footer stack's cone. Drawn
// the same way as the boxes (dithered pixel sprite at 2x), dropped after every box, miss and paper
// has landed, with a small squash on landing; under reduced motion it is simply there.
// Carry into the design (Claude Design "Everstock site"), then delete this file's patches.

const CONE_METHODS = `
  // 2.5D like the boxes (Luca, 2026-11-25: "dimensionality ... depth and texture"): the same iso
  // projection as isoBox (u = (x - y) c, v = (x + y) s - z), a square base plate with a top face
  // and two side faces, and a true cone solved per pixel (its surface angle gives the shading, the
  // reflective bands follow the curve), lit from the left like the boxes, ordered-dither shaded,
  // with a specular streak, an occlusion ring where it meets the plate and a few scuffs near the base.
  coneSprite(sz, theme) {
    const B = this.B8, c = 0.866, s = 0.5;
    const A = Math.round(sz * 0.46), Bv = A * 0.577, Hs = Math.round(A * 2.7), kk = A / 1.2247, P = 1.0, T = 0.24;
    const halfW = Math.ceil(2 * P * c * kk), cw = halfW * 2 + 4, top = 2, baseY = top + Hs, plateBot = Math.ceil(baseY + (2 * P * s + T) * kk);
    const chh = plateBot + 3, cx = cw / 2;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(cw, chh), px = img.data;
    const OUT = theme === 'light' ? [42, 43, 48] : [11, 12, 15];
    const OR = [[104, 36, 10], [146, 54, 14], [190, 84, 26], [226, 118, 44], [246, 160, 84], [252, 196, 140]];
    const WH = [[132, 130, 124], [176, 173, 166], [214, 211, 204], [238, 236, 230], [252, 251, 248]];
    // the base is black rubber like the footer cone's (Luca, 2026-11-25), its lit edges a cool grey so
    // it still reads against the graphite page
    const PL = [[16, 16, 18], [28, 28, 32], [42, 42, 47], [60, 60, 66], [84, 84, 92]];
    const qz = (ramp, v, x, y) => { v = Math.max(0, Math.min(1, v)) * (ramp.length - 1); const b0 = Math.floor(v), f = v - b0 + (this.hash(x, y) - 0.5) * 0.1; return ramp[Math.min(ramp.length - 1, f > B[y & 7][x & 7] ? b0 + 1 : b0)]; };
    const put = (x, y, col) => { if (x < 0 || y < 0 || x >= cw || y >= chh) return; const i = (y * cw + x) * 4; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; };
    const eT = 0.9 / (c * kk);
    // the plate: top face at z = T (its centre is the cone's base), then the two side faces
    for (let py = 0; py < chh; py++) for (let qx = 0; qx < cw; qx++) {
      const dx = qx + 0.5 - cx, dy = py + 0.5 - baseY;
      const p = dx / (c * kk), q = dy / (s * kk), x = (p + q) / 2, y = (q - p) / 2;
      if (Math.abs(x) <= P && Math.abs(y) <= P) {
        const ed = Math.min(P - Math.abs(x), P - Math.abs(y));
        const rr = Math.hypot(x, y), sh = x > -0.1 && y < 0.35 ? 0.18 * Math.max(0, 1 - rr / P) : 0;
        // a black top face needs a lit rim to read on graphite: the edge is a light grey bevel
        put(qx, py, ed < eT ? [112, 112, 120] : ed < eT * 2.2 ? PL[4] : qz(PL, 0.62 - 0.3 * Math.max(0, 0.75 - rr) - sh - 0.12 * ((x + P) / (2 * P)), qx, py));
        continue;
      }
      { const X = dx / (c * kk) + P, z = T - (dy / kk - (X + P) * s);
        if (X >= -P && X <= P && z >= 0 && z <= T) { put(qx, py, z < 0.05 || Math.abs(X) > P - eT ? OUT : qz(PL, 0.62 - 0.2 * ((X + P) / (2 * P)), qx, py)); continue; } }
      { const Y = P - dx / (c * kk), z = T - (dy / kk - (P + Y) * s);
        if (Y >= -P && Y <= P && z >= 0 && z <= T) { put(qx, py, z < 0.05 || Math.abs(Y) > P - eT ? OUT : qz(PL, 0.3 - 0.15 * ((Y + P) / (2 * P)), qx, py)); continue; } }
    }
    // the cone: for each pixel solve the height t (0 apex .. 1 base) of the front surface point
    // under it, and its angle th around the axis (x = A t sin th, y = top + t Hs + Bv t cos th)
    const LIGHT = -1.0;
    for (let py = top; py < plateBot; py++) for (let qx = 0; qx < cw; qx++) {
      const dx = qx + 0.5 - cx, dy = py + 0.5 - top;
      if (dy <= 0) continue;
      const g = (t) => { const si = dx / (A * t); if (Math.abs(si) > 1) return -1e9; return t * (Hs + Bv * Math.sqrt(1 - si * si)) - dy; };
      let lo = Math.max(1e-3, Math.abs(dx) / A), hi = 1;
      if (g(hi) < 0 || g(lo) > 0) continue;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (g(m) >= 0) hi = m; else lo = m; }
      const t = hi, si = Math.max(-1, Math.min(1, dx / (A * t))), th = Math.asin(si), rpx = A * t;
      const edge = Math.abs(si) > 1 - 0.8 / Math.max(1.2, rpx) || t > 0.972 || dy < 0.8;
      if (edge) { put(qx, py, OUT); continue; }
      // a cone turns away from the light fast: strong falloff to a deep shadow side (like the boxes' right faces)
      let lit = 0.1 + 0.86 * Math.pow(Math.max(0, Math.cos(th - LIGHT)), 1.2) - 0.34 * Math.max(0, si);
      if (Math.abs(th - (LIGHT + 0.42)) < 0.16 && t > 0.08) lit += 0.22;
      if (t > 0.86) lit -= 0.22 * ((t - 0.86) / 0.1);
      const band = (t > 0.34 && t < 0.46) || (t > 0.6 && t < 0.7);
      if (!band && t > 0.72 && this.hash(qx * 3, py * 7) > 0.9) lit -= 0.25;
      put(qx, py, qz(band ? WH : OR, band ? 0.15 + lit * 0.95 : lit, qx, py));
    }
    ctx.putImageData(img, 0, 0);
    // anchor: the plate's ground centre, which lands on the centre of the box's top face
    return { cv, w: cw, h: chh, ax: cx, ay: Math.round(baseY + T * kk) };
  }
  stkCone(g, C, t) {
    if (t < C.t0) return;
    const sp = C.sp, cell = this.stkL.cell, s = t - C.t0;
    let y = C.y, sx = 1, sy = 1;
    if (s < C.dp) { const u = s / C.dp; y = C.y0 + (C.y - C.y0) * u * u; }
    else { const v = Math.min(1, (s - C.dp) / 0.24), k = Math.sin(v * Math.PI) * (1 - v); sy = 1 - 0.2 * k; sx = 1 + 0.12 * k; }
    g.save(); g.translate(Math.round(C.x), Math.round(y)); g.scale(sx, sy);
    g.drawImage(sp.cv, Math.round(-sp.ax * cell), Math.round(-sp.ay * cell), sp.w * cell, sp.h * cell); g.restore();
  }
  stkMiss(g, m, t) {`;

export const home = {
  logicPatches: [
    {
      why: "Stakes (Luca, 2026-11-25): a traffic cone falls last and lands on the topmost (front) box of the stack",
      find: "    this.stkL = { Wc, Hc, dpr, ground, regL, regR, cx, cell, boxes, misses, papers, G, END, theme,",
      replace:
        "    { const tf = scr(tl0.x + Wb / 2, tl0.y + Db / 2, zTop), t0 = END + 0.05, dp = 0.5;\n" +
        "      this.stkConeL = { t0, dp, x: tf[0], y: tf[1] + 2, y0: tf[1] - Hc * 0.7, sp: this.coneSprite(wide ? 26 : 18, theme) }; END = t0 + dp + 0.3; }\n" +
        "    this.stkL = { cone: this.stkConeL, Wc, Hc, dpr, ground, regL, regR, cx, cell, boxes, misses, papers, G, END, theme,",
    },
    {
      why: "Stakes: the cone is painted last, over the papers on top",
      find: "for (const p of L.papers) if (p.onTop) this.stkPaper2(g, p, t, light);",
      replace: "for (const p of L.papers) if (p.onTop) this.stkPaper2(g, p, t, light);\n    if (L.cone) this.stkCone(g, L.cone, t);",
    },
    {
      why: "Stakes: the cone's sprite and its drop",
      find: "  stkMiss(g, m, t) {",
      replace: CONE_METHODS.replace(/^\n/, ""),
    },
  ],
  templatePatches: [],
};
