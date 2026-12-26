// Player and coach pictures: drawn busts, built here in code. Nothing is a photo and nobody is real.
// face(p,t,s), coachFace(c,t,s) and capFace(p,t) at the bottom are the only calls the rest of the game needs.
let fsm = false; // drawing the small tile: head and collar only, no detail that would be lost at 52px

/* ---------- traits ---------- */
// One seed per person, from the player id (or the name for people without one), so a look never changes.
const fseed = (p) => {
  if (p.fs != null) return p.fs; // someone the player made keeps the look he picked
  if (p.i != null && p.role === undefined) return p.i;
  let h = 7;
  for (const c of String(p.n)) h = (h * 31 + c.charCodeAt(0)) % 9999991;
  return h;
};
// independent 0..1 draw number k for seed s
const fr = (s, k) => {
  let x = (Math.imul(s + 101, 0x9e3779b1) ^ Math.imul(k + 11, 0x85ebca77)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
const fpick = (v, a) => a[Math.min(a.length - 1, Math.floor(v * a.length))];
// weighted pick from {name: weight}
const fwt = (v, o) => {
  const k = Object.keys(o);
  let x = v * k.reduce((n, i) => n + o[i], 0);
  for (const i of k) if ((x -= o[i]) < 0) return i;
  return k[0];
};
const fmix = (a, b, t) => {
  const g = (c, i) => parseInt(c.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(g(a, i) + (g(b, i) - g(a, i)) * t).toString(16).padStart(2, "0")).join("");
};
// Size by position: [height in inches, weight, pad width, neck, how much a build can vary]
const FSIZE = [
  [75, 215, 77, 20, 5],
  [70, 208, 82, 26, 5],
  [73, 192, 70, 18, 5],
  [77, 248, 91, 24, 5],
  [77, 312, 116, 32, 8],
  [75, 288, 111, 34, 9],
  [73, 232, 93, 27, 5],
  [71, 186, 69, 18.5, 5],
  [72, 202, 78, 22, 5],
  [72, 190, 67, 17, 5],
];
// Fast archetypes run lean, power ones thick. Uses the archetype and the id, not the rating, so growth never redraws a man.
const pbuild = (p) => {
  const z = FSIZE[p.p] || FSIZE[6],
    s = fseed(p),
    a = ATTR[p.p] ? ATTR[p.p].indexOf("Speed") : -1,
    b = a >= 0 && ABON[p.p][p.a] ? -ABON[p.p][p.a][a] / 12 : [0, 0, 0, 0, [0.5, 0, -0.6], [0.7, -0.8], 0, 0, 0, 0][p.p][p.a] || 0,
    v = cl((fr(s, 1) + fr(s, 2) - 1) * 0.9 + b * 0.55, -1.2, 1.2);
  return {
    ht: Math.round(z[0] + (fr(s, 3) + fr(s, 4) - 1) * 3.2),
    wt: Math.round(z[1] * (1 + v * 0.07)),
    w: z[2] + v * z[4],
    nk: z[3] + v * 2,
    v,
    big: p.p === 4 || p.p === 5,
  };
};
// A number in the range his position wears; k is which try
const fnumTry = (p, j = 0) => {
  const R = [
      [1, 19],
      [1, 35],
      [1, 19, 80, 89],
      [80, 89, 40, 49],
      [60, 79, 50, 59],
      [90, 99, 50, 59],
      [40, 59, 1, 15],
      [1, 39],
      [1, 39],
      [30, 49, 90, 99],
    ][p.p] || [1, 99],
    s = fseed(p),
    k = R.length > 2 && fr(s, 6 + j * 700) > 0.76 ? 2 : 0;
  return R[k] + Math.floor(fr(s, 5 + j * 700) * (R[k + 1] - R[k] + 1));
};
// Jersey number. On your own team it is settled once and kept (p.fno), so no two of your players share one.
const pnum = (p) => {
  const r = typeof G !== "undefined" && G && G.t && G.t[G.u] ? G.t[G.u].r : [],
    me = p.i != null && r.find((x) => x.i === p.i);
  if (!me) return p.fno || fnumTry(p);
  const taken = {};
  r.forEach((x) => {
    if (x.fno && taken[x.fno]) x.fno = 0;
    if (x.fno) taken[x.fno] = 1;
  });
  r.forEach((x) => {
    for (let j = 0; !x.fno; j++) {
      const n = j < 60 ? fnumTry(x, j) : 1 + ((x.i + j * 7) % 99);
      if (!taken[n]) taken[(x.fno = n)] = 1;
    }
  });
  return me.fno;
};

/* ---------- drawing tools ---------- */
let fid = 0;
const f1 = (n) => Math.round(n * 10) / 10;
// closed or open smooth curve through points (Catmull-Rom), k = roundness
const fcurve = (P, closed, k = 0.17) => {
  const n = P.length,
    at = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      e = at(i + 2);
    d += `C${f1(b[0] + (c[0] - a[0]) * k)} ${f1(b[1] + (c[1] - a[1]) * k)} ${f1(c[0] - (e[0] - b[0]) * k)} ${f1(c[1] - (e[1] - b[1]) * k)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d + (closed ? "Z" : "");
};
const fhull = (P) => {
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (L) => {
    const h = [];
    for (const p of L) {
      while (h.length > 1) {
        const a = h[h.length - 2],
          b = h[h.length - 1];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...half(P), ...half([...P].reverse())];
};
// Block digits on a 10 by 16 grid, drawn as one stroke with cut corners
const FDIG = [
  "M2 0H8L10 2V14L8 16H2L0 14V2Z",
  "M2.500 3 5 1V14.300M2.800 16H7.200",
  "M0 3.500V2L2 0H8L10 2V6L0 13V16H8.500",
  "M0 2.500V2L2 0H8L10 2V6L8 8H5M8 8 10 10V14L8 16H2L0 14V13.500",
  "M8 14.300V0H7L0 9V11.500H8",
  "M8.500 0H0V7H8L10 9V14L8 16H2L0 14V13.500",
  "M10 2.500V2L8 0H2L0 2V14L2 16H8L10 14V9L8 7H1.500",
  "M1.700 0H10V3L5 14.500",
  "M2 0H8L10 2V6L8 8 10 10V14L8 16H2L0 14V10L2 8 0 6V2ZM3.500 8H6.500",
  "M8.500 9H2L0 7V2L2 0H8L10 2V14L8 16H2L0 14V13.500",
];
// number n centered on x, top at y, h tall
const fnum = (n, x, y, h, fill, edge, skew = 0) => {
  const D = String(n).split(""),
    k = h / 16,
    w = D.length * 10 + (D.length - 1) * 6.5,
    g = D.map((d, i) => `<path transform="translate(${i * 16.5} 0)" d="${FDIG[d]}"/>`).join("");
  return `<g transform="translate(${f1(x)} ${f1(y)}) skewY(${skew}) scale(${f1(k * 10) / 10} ${f1(k * 10) / 10}) translate(${-w / 2} 0)" fill="none" stroke-linejoin="miter" stroke-miterlimit="2.400" stroke-linecap="square"><g stroke="${edge}" stroke-width="5.800">${g}</g><g stroke="${fill}" stroke-width="3.400">${g}</g></g>`;
};

/* ---------- the head ---------- */
// A small 3D head: points are given on a front view and turned, so any pose keeps its proportions.
// Half width 31, eyes at y -2, chin at y 46.
const frig = (o) => {
  const ya = (o.yaw * Math.PI) / 180,
    pa = (o.pitch * Math.PI) / 180,
    ra = (o.roll * Math.PI) / 180,
    [cy, sy, cp, sp, cr2, sr] = [Math.cos(ya), Math.sin(ya), Math.cos(pa), Math.sin(pa), Math.cos(ra), Math.sin(ra)];
  const p3 = (x, y, z) => {
    x *= o.wide;
    const X = x * cy + z * sy,
      Z = z * cy - x * sy,
      Y = y * cp + Z * sp;
    // tilt around the neck
    const q = Y - 40;
    return [o.x + (X * cr2 - q * sr) * o.s, o.y + (X * sr + q * cr2 + 40) * o.s];
  };
  // height of the face surface under a front-view point
  const surf = (x, y) => {
    const w = y < 8 ? 32.5 : 32.5 - (y - 8) * 0.2,
      a = Math.max(0, 1 - (x / w) ** 2),
      b = y < -10 ? Math.max(0, 1 - ((y + 10) / 38) ** 2) : 1;
    return 30 * Math.sqrt(a * b);
  };
  const P = (x, y, dz = 0) => p3(x, y, surf(x, y) + dz);
  // front-view path text to turned path; m mirrors it
  const T2 = (d, m = 1, dz = 0, ox = 0, oy = 0, k = 1) =>
    d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, a, b) => {
      const q = P((+a * k + ox) * m, +b * k + oy, dz);
      return f1(q[0]) + " " + f1(q[1]);
    });
  return { p3, P, T2, surf, s: o.s, cy, sy };
};
const FSKIN = {
  b: ["#a96f47", "#96603b", "#855231", "#74452a", "#643a24", "#54301f", "#46281b"],
  w: ["#f3c9a8", "#ecbb95", "#e2ab82", "#d79b70"],
  s: ["#c08a5d", "#b17a4e", "#a26c42", "#905d37"],
};
const FHAIR = {
  b: {
    buzz: 8,
    waves: 7,
    curls: 9,
    twists: 11,
    dreads: 10,
    locs: 11,
    locsup: 7,
    rows: 9,
    braids: 7,
    afro: 6,
    flat: 4,
    hawk: 5,
    bald: 2,
    cap: 6,
  },
  w: { crew: 9, side: 8, crop: 9, mop: 9, flow: 9, buzz: 6, mullet: 7, tuft: 8, cap: 5 },
  s: { bun: 9, flow: 9, curls: 7, mop: 6, buzz: 5, crop: 5, wild: 8, cap: 4 },
};
// Draws a head from its traits. Returns back and front layers plus the outlines used for the cut-out edge.
const fhead = (o) => {
  const g = frig(o),
    { p3, P, T2 } = g,
    n = o.yaw > 0 ? -1 : 1, // model side nearer to us
    W = o.s, // stroke scale
    sk = o.skin,
    ink = fmix(sk, "#150910", 0.86),
    sh = fmix(sk, "#3a0f22", 0.3),
    sh2 = fmix(sk, "#2a0a18", 0.52),
    hi = fmix(sk, "#ffd9a8", o.fair ? 0.45 : 0.24),
    hc = o.hc,
    hh = fmix(hc, o.fair ? "#ffe2ae" : "#b98a78", o.fair ? 0.3 : 0.26),
    hd = lum(hc) > 0.25 ? fmix(hc, "#6a6264", 0.3) : fmix(hc, "#0c0508", 0.45),
    hk = fmix(hc, "#0a0407", 0.8),
    st = (c, w) => `stroke="${c}" stroke-width="${f1(w * W)}" stroke-linejoin="round" stroke-linecap="round"`,
    fills = [],
    lines = [],
    id = "f" + ++fid;
  const crown = (a, v = 0, vy = v) => {
    const r = (a * Math.PI) / 180,
      rx = Math.hypot(31 * o.wide * g.cy, 34 * g.sy) + v,
      c = [Math.cos(r) * rx, -Math.sin(r) * (33 + vy)],
      k = p3(0, -13, -4),
      q = (o.roll * Math.PI) / 180;
    return [k[0] + (c[0] * Math.cos(q) - c[1] * Math.sin(q)) * W, k[1] + (c[0] * Math.sin(q) + c[1] * Math.cos(q)) * W];
  };
  const arc = (a, b, v, vy, step = 15) => {
    const r = [],
      m = Math.max(1, Math.round(Math.abs(b - a) / step));
    for (let i = 0; i <= m; i++) r.push(crown(a + ((b - a) * i) / m, v, vy));
    return r;
  };
  /* skull and jaw */
  const low = [];
  for (const m of [-1, 1])
    low.push(
      p3(m * 30.5, -4, 8),
      p3(m * o.cheek, 9, 13),
      p3(m * (o.cheek + o.jaw) * 0.5 + m * 0.8, 19, 9),
      p3(m * o.jaw, 28, 4),
      p3(m * (o.jaw * 0.55 + o.chin * 0.5 + 1.5), 39 + o.long * 0.6, 14),
      p3(m * o.chin, 45 + o.long, 23),
      p3(m * o.chin * 0.45, 46.5 + o.long, 25),
    );
  const face = fcurve(fhull([...arc(0, 180, 0, 0, 12), ...low]), 1, 0.16);
  fills.push(face);
  const clip = `<clipPath id="${id}"><path d="${face}"/></clipPath>`;
  /* ears */
  const ear = (m) => {
    const e = (x, y, z) => p3(m * x, y, z),
      a = fcurve([e(29, -5, 1), e(33, -10, -4), e(37.500, -8, -8), e(37.500, 0, -8), e(35, 8, -5), e(32, 12, -2), e(29, 10, 1), e(28, 2, 2)], 1, 0.17);
    return [a, `<path d="${a}" fill="${m > 0 ? sh : sk}" ${st(ink, 2.4)}/><path d="${fcurve([e(32, -5, -2), e(35, -6, -6), e(34.500, 1, -5), e(32, 5, -1)], 0)}" fill="none" ${st(sh2, 2)}/>${o.stud && m === n ? `<circle cx="${f1(e(32.5, 11, -1)[0])}" cy="${f1(e(32.5, 11, -1)[1])}" r="${f1(2.1 * W)}" fill="#fff" ${st(ink, 1)}/>` : ""}`];
  };
  const near = ear(n),
    far = ear(-n),
    showFar = Math.abs(o.yaw) < 20;
  fills.push(near[0]);
  if (showFar) fills.push(far[0]);
  /* light comes from the left: one shade plane down the right side */
  const E = o.ex,
    old = o.old || 0;
  let f = `<path d="${face}" fill="${sk}"/>${clip}<g clip-path="url(#${id})">`;
  f += `<path d="${T2(`M16 -44Q23 -30 22 -18L25 -9Q22 -2 24 5Q21 13 ${o.lean ? 13 : 17} 19Q17 27 12 34Q8 39 7 50L60 60L60 -60Z`)}L260 260L260 0Z" fill="${sh}"/>`;
  // brow and socket shadow, cheek light
  for (const m of [-1, 1]) f += `<path d="${T2("M4 -9Q13 -13 22 -8L22 -2Q14 -8 5 1Z", m)}" fill="${m > 0 ? sh2 : sh}" opacity="${m > 0 ? 0.5 : 0.8}"/>`;
  f += `<path d="${T2("M-24 7Q-17 5 -10 9Q-13 16 -21 17Q-25 13 -24 7Z")}" fill="${hi}" opacity=".6"/><path d="${T2("M-19 -27Q-8 -31 4 -28Q3 -20 -4 -19Q-14 -18 -20 -20Z")}" fill="${hi}" opacity=".6"/>`;
  f += `<path d="${T2(`M-6 ${39 + o.long * 0.7}Q0 ${36 + o.long * 0.7} 6 ${39 + o.long * 0.7}Q3 ${43 + o.long} -2 ${43 + o.long}Z`, 1, 2)}" fill="${hi}" opacity=".45"/>`;
  /* beard sits under the features */
  const B = o.beard,
    by = 28;
  const L = o.long;
  if (B) {
    const bc = B === "stubble" ? hc : hd,
      jl = `L-28 60L28 60L31 0`,
      full = `M-31 0L-27 6Q-25 17 -17 20Q-11 21 -8.500 21Q0 18.500 8.500 21Q11 21 17 20Q25 17 27 6L31 0L40 0L40 70L-40 70L-40 0Z`,
      strap = `M-31 0L-28 8Q-26 24 -18 31Q-8 ${39 + L} 0 ${39 + L}Q8 ${39 + L} 18 31Q26 24 28 8L31 0L40 0L40 70L-40 70L-40 0Z`,
      chinp = `M-6.500 36Q0 34 6.500 36L9 ${42 + L}L7 ${52 + L}L-7 ${52 + L}L-9 ${42 + L}Z`,
      hole = `M-11 27Q0 23 11 27Q9 35 0 35.500Q-9 35 -11 27Z`,
      mous = "M-12 27Q-10 21.500 -2 21.500L0 22.500L2 21.500Q10 21.500 12 27Q8 24.800 0 25.200Q-8 24.800 -12 27Z",
      ring = `M-13 27Q-11 21 -2 21L0 22L2 21Q11 21 13 27L12 36Q9 ${46 + L} 0 ${48 + L}Q-9 ${46 + L} -12 36Z`;
    const al = B === "stubble" ? 0.26 : B === "short" ? 0.5 : o.fair ? 0.82 : 0.86;
    if (B === "stubble" || B === "full" || B === "short") f += `<path fill-rule="evenodd" d="${T2(full + hole, 1, 1)}" fill="${bc}" opacity="${al}"/>`;
    if (B === "strap") f += `<path d="${T2(strap, 1, 1)}" fill="${bc}" opacity="${al}"/>`;
    if (B === "strap" || B === "tuft") f += `<path d="${T2(chinp, 1, 2)}" fill="${bc}" opacity="${al}"/>`;
    if (B === "goatee") f += `<path fill-rule="evenodd" d="${T2(ring + hole, 1, 2)}" fill="${bc}" opacity="${al}"/>`;
    if (B === "mous" || B === "strap") f += `<path d="${T2(mous, 1, 3)}" fill="${bc}" opacity="${al * 0.9}"/>`;
  }
  if (old) {
    // creases that come with the job
    for (const m of [-1, 1])
      f += `<path d="${T2("M8 13Q14 17 14 25", m, 1)}${T2("M7 6Q13 9 19 5", m, 0)}${old > 1 ? T2("M22 -4L26 -7M22 -1L27 -1", m, 0) : ""}" fill="none" ${st(sh2, 1.5)} opacity=".8"/>`;
    f += `<path d="${T2(`M-12 -21Q0 -24 12 -21${old > 1 ? "M-10 -26Q0 -29 10 -26" : ""}`)}" fill="none" ${st(sh2, 1.4)} opacity=".6"/>`;
  }
  f += "</g>";
  /* eyes */
  const es = o.eye,
    ly = E.lid,
    tilt = o.tilt;
  for (const m of [-1, 1]) {
    const e = (d, dz = -1) => T2(d, m, dz, 13.6, -1, es),
      u = (y) => f1(y * (1 - 0.5 * ly)),
      q = (y) => f1(y * (1 - 0.35 * ly)),
      t = tilt;
    f += `<path d="${e(`M-7.500 ${1.5 + t}Q-4 ${u(-5)} 1.500 ${u(-5)}Q6 ${u(-4.5)} 8.500 ${-0.5 - t}Q4 ${q(4)} -1 ${q(4)}Q-5 ${q(3.6)} -7.500 ${1.5 + t}Z`)}" fill="${m > 0 ? "#dccfc6" : "#f6eee6"}"/>`;
    const ic = P((13.6 + (o.gaze + 0.4) * m * 0 + 0) * m + o.gaze * 2, -1 + (E.lid ? 0.5 : -0.2) * es, 0),
      ir = 3.5 * es * W;
    f += `<ellipse cx="${f1(ic[0])}" cy="${f1(ic[1])}" rx="${f1(ir * 0.95)}" ry="${f1(ir * (1 - 0.22 * ly))}" fill="${o.iris}"/><circle cx="${f1(ic[0])}" cy="${f1(ic[1])}" r="${f1(ir * 0.55)}" fill="#0d0709"/><circle cx="${f1(ic[0] - 1.2 * W)}" cy="${f1(ic[1] - 1.300 * W)}" r="${f1(0.95 * W)}" fill="#fff"/>`;
    f += `<path d="${e(`M-8.800 ${2.2 + t}Q-5 ${u(-6.4)} 1.500 ${u(-6.6)}Q7 ${u(-5.9)} 9.400 ${-0.9 - t}Q6 ${u(-3.9)} 1.500 ${u(-4.1)}Q-3.500 ${u(-4)} -7.200 ${1.9 + t}Z`, 0)}" fill="${ink}"/>`;
    if (!fsm) f += `<path d="${e(`M-4 ${q(4.4)}Q2 ${q(5.6)} 7 ${q(2)}`)}" fill="none" ${st(sh2, 1.2)}/>`;
    // brow
    const b = E.brow,
      w = o.bw,
      br = (d) => T2(d, m, 1.5, 13.6, -12.5 + (E.up || 0) + (m === n ? -(E.cock || 0) : 0), 1);
    f += `<path d="${br(`M-9.500 ${f1(b + 1)}Q-3 ${f1(-2 + b * 0.4)} 3 -3.200Q8 -3.500 12 ${f1(1.6 - b * 0.25)}Q7 ${f1(-3 + w * 0.8)} 3 ${f1(-3.2 + w)}Q-3 ${f1(-1.6 + b * 0.4 + w)} -9 ${f1(b + 1 + w)}Z`)}" fill="${o.brow}"/>${o.slit && m === n ? `<path d="${br("M5.500 -5L4 3")}" fill="none" ${st(sk, 1.6)}/>` : ""}`;
  }
  /* nose */
  const nw = o.nose,
    N = (x, y, z) => p3(x, y, 30 + z).map(f1).join(" ");
  f += `<path d="M${N(3, -9, -1)}L${N(2.500, 4, 5)}Q${N(3, 10, 10)} ${N(4, 13, 9)}L${N(nw + 0.5, 15, 0)}Q${N(nw + 0.5, 9, 0)} ${N(6, 6, 1)}Q${N(5, -2, 0)} ${N(3, -9, -1)}Z" fill="${o.fair ? sh : sh2}" opacity="${o.fair ? 0.9 : 0.55}"/>`;
  f += `<path d="M${N(-nw, 13, 0)}Q${N(-nw * 0.8, 18.500, 2)} ${N(-nw * 0.4, 17.500, 5)}Q${N(0, 21, 7)} ${N(nw * 0.4, 17.500, 5)}Q${N(nw * 0.8, 18.500, 2)} ${N(nw, 13, 0)}Q${N(nw * 0.5, 15.500, 7)} ${N(0, 16.500, 9)}Q${N(-nw * 0.5, 15.500, 7)} ${N(-nw, 13, 0)}Z" fill="${sh2}"/>`;
  f += `<path d="M${N(-nw * 0.68, 16.300, 3)}Q${N(-nw * 0.4, 15.200, 5)} ${N(-nw * 0.22, 17, 6)}M${N(nw * 0.68, 16.300, 3)}Q${N(nw * 0.4, 15.200, 5)} ${N(nw * 0.22, 17, 6)}" fill="none" ${st(ink, 1.7)}/><path d="M${N(-nw - 0.3, 11, 0)}Q${N(-nw - 1, 15, 0)} ${N(-nw * 0.8, 16.300, 2)}" fill="none" ${st(sh2, 1.4)}/>`;
  f += `<path d="M${N(-1.500, -4, 1)}L${N(-2, 8, 8)}" fill="none" ${st(hi, 2.4)} opacity=".75"/><path d="M${N(-2.500, 11.500, 9)}l.1 0" fill="none" ${st(hi, 3.6)}/>`;
  /* mouth */
  const mw = o.mouth * (E.mw || 1),
    lp = o.lip,
    c = E.corner,
    up = o.fair ? fmix(sk, "#7a3a30", 0.42) : fmix(sk, "#3a0f18", 0.42),
    lo = o.fair ? fmix(sk, "#b5625a", 0.3) : fmix(sk, "#b0564f", 0.34),
    M = (d, dz = 3) => T2(d, 1, dz, 0, by);
  if (E.open) {
    const op = E.open;
    f += `<path d="${M(`M${-mw} ${-c}Q-4 ${-3.4 * lp - 1} 0 ${-2.6 * lp - 1}Q4 ${-3.4 * lp - 1} ${mw} ${-c}Q${mw * 0.62} ${op + 3.2 * lp} 0 ${op + 3.4 * lp}Q${-mw * 0.62} ${op + 3.2 * lp} ${-mw} ${-c}Z`)}" fill="${lo}"/><path d="${M(`M${-mw} ${-c}Q-4 ${-3.4 * lp - 1} 0 ${-2.6 * lp - 1}Q4 ${-3.4 * lp - 1} ${mw} ${-c}Q0 ${1 + c * 0.4} ${-mw} ${-c}Z`)}" fill="${up}"/>`;
    f += `<path d="${M(`M${-mw + 1} ${-c + 0.3}Q0 ${-0.6 + c * 0.2} ${mw - 1} ${-c + 0.3}Q${mw * 0.6} ${op} 0 ${op + 0.4}Q${-mw * 0.6} ${op} ${-mw + 1} ${-c + 0.3}Z`)}" fill="#2a0d12" ${st(ink, 1)}/><path d="${M(`M${-mw + 2} ${-c + 0.8}Q0 ${-0.2 + c * 0.2} ${mw - 2} ${-c + 0.8}Q${mw * 0.55} ${op * (E.clench ? 0.9 : 0.62)} 0 ${op * (E.clench ? 0.95 : 0.66)}Q${-mw * 0.55} ${op * (E.clench ? 0.9 : 0.62)} ${-mw + 2} ${-c + 0.8}Z`)}" fill="${o.guard || "#fbf6ee"}"/>`;
    if (E.clench) f += `<path d="${M(`M${-mw + 3} ${op * 0.35}Q0 ${op * 0.5} ${mw - 3} ${op * 0.35}`)}" fill="none" ${st("#8d7a78", 1)}/>`;
  } else {
    const k = E.skew || 0,
      a = -c + k,
      b = -c - k;
    f += `<path d="${M(`M${-mw + 1} ${a + 0.4}Q0 ${1 + c * 0.5} ${mw - 1} ${b + 0.4}Q${mw * 0.5} ${5.2 * lp} 0 ${5.4 * lp}Q${-mw * 0.5} ${5.2 * lp} ${-mw + 1} ${a + 0.4}Z`)}" fill="${lo}"/><path d="${M(`M${-mw} ${a}Q-4 ${-3.8 * lp} -1.500 ${-3.8 * lp}L0 ${-3 * lp}L1.500 ${-3.8 * lp}Q4 ${-3.8 * lp} ${mw} ${b}Q0 ${1.6 + c * 0.5} ${-mw} ${a}Z`)}" fill="${up}"/><path d="${M(`M${-mw - 0.8} ${a - 0.3}Q${-mw * 0.4} ${0.9 + c * 0.3} 0 ${0.6 + c * 0.4}Q${mw * 0.4} ${0.9 + c * 0.3} ${mw + 0.8} ${b - 0.3}`)}" fill="none" ${st(ink, 1.9)}/>`;
    if (!fsm) f += `<path d="${M(`M${-mw * 0.35} ${2.9 * lp}Q0 ${3.6 * lp} ${mw * 0.2} ${3 * lp}`)}" fill="none" ${st(fmix(lo, "#ffe0c8", 0.35), 1.5)}/>`;
  }
  if (!fsm) f += `<path d="${M(`M${-mw * 0.5} ${5.6 * lp + 2.4 + (E.open ? E.open * 0.7 : 0)}Q0 ${5.6 * lp + 4.2 + (E.open ? E.open * 0.7 : 0)} ${mw * 0.6} ${5.6 * lp + 2.2 + (E.open ? E.open * 0.7 : 0)}`, 2)}" fill="none" ${st(sh2, 1.8)} opacity=".7"/>`;
  if (c > 1.5 || E.clench) f += `<path d="${T2("M9 13.500Q15.500 17 15.500 24", -1, 1)}${T2("M9 13.500Q15.500 17 15.500 24", 1, 1)}" fill="none" ${st(sh2, 1.5)} opacity=".75"/>`;
  if (E.brow > 1.8) f += `<path d="${T2("M-2.500 -14L-2 -9M2.500 -14L2 -9", 1, 1)}" fill="none" ${st(sh2, 1.4)}/>`;
  /* paint and tape */
  const K = o.black;
  if (K) {
    const d = { bar: "M5.500 7Q13 9.500 21 6L21 10.500Q13 13.500 5.500 11Z", smear: "M5.500 7Q13 9 22 5.500L21 13L18 11.500L16 20L13.500 13L10 16L9 12L5.500 12Z", tri: "M5.500 7Q13 9.500 21 6L14 19Z", war: "M5.500 7Q13 9.500 21 6L21 9.500Q18 11 16 11L15.500 25L12 25L12 11.500Q8 11.500 5.500 10.500Z" }[K];
    for (const m of [-1, 1]) f += `<path d="${T2(d, m, 0.5)}" fill="#14100f" opacity=".92"/>`;
  }
  if (o.strip) f += `<path d="M${N(-9, 5, -2)}Q${N(0, 0, 9)} ${N(9, 5, -2)}L${N(9, 9.500, -2)}Q${N(0, 5.500, 10)} ${N(-9, 9.500, -2)}Z" fill="#f4efe6" ${st(ink, 1)}/>`;
  if (o.glass) {
    const gl = (m) => {
      const d = o.glass === "round" ? "M-9 0Q-9 -8 0 -8Q9.500 -8 9.500 0Q9.500 8.500 0 8.500Q-9 8.500 -9 0Z" : "M-9 -6L9.500 -7L9.500 4Q8 7.500 2 7.500L-5 7.500Q-8.500 6 -9 -6Z";
      return `<path d="${T2(d, m, 3, 13.6, 0)}" fill="${o.shade ? "#12161b" : "#dff1ff"}" fill-opacity="${o.shade ? 0.95 : 0.22}" ${st("#17181c", o.glass === "round" ? 1.7 : 2.4)}/>${o.shade ? `<path d="${T2("M-6 -4L1 -4.500L-4 4Z", 1, 3.5, 13.6 * m, 0)}" fill="#7fa8c9" opacity=".7"/>` : ""}`;
    };
    f += `${gl(-1)}${gl(1)}<path d="${T2("M-4.600 -2.500Q0 -5 4.600 -2.500", 1, 4)}M${p3(n * 23, -3, 24).map(f1).join(" ")}L${p3(n * 32, -5, 2).map(f1).join(" ")}" fill="none" ${st("#17181c", 2.2)}/>`;
  }
  /* hair */
  const HR = fhair(o, { g, n, W, crown, arc, st, ink, hc, hh, hd, hk, sk, sh, fills, lines, id });
  const outline = `<path d="${face}" fill="none" ${st(ink, 2.6)}/>`;
  return {
    rim: HR.rim,
    back: HR.back + (showFar ? far[1] : ""),
    front: f + outline + HR.under + (HR.noear ? "" : near[1]) + HR.over,
    fills,
    lines,
    chin: p3(0, 46 + o.long, 22),
    nape: p3(0, 30, -14),
    ink,
    sh,
    sh2,
  };
};
// Hair. Returns {back, under, over}: behind the head, on it below the ear, and above the ear.
const fhair = (o, x) => {
  const { g, n, W, crown, arc, st, ink, hc, hh, hd, hk, sk, fills, lines } = x,
    { p3, T2 } = g,
    H = o.hair,
    r = (k) => fr(o.seed, 200 + k),
    L = n < 0, // near side is on the left
    an = (d) => (L ? 180 - d : d), // angle counted from the near side: 0 near ear, 90 top, 180 far
    pt = (q) => f1(q[0]) + " " + f1(q[1]);
  let back = "",
    under = "",
    over = "",
    hat = "",
    noear = false;
  const LINE = {
      edge: "M30 5L27.500 5L25.500 -9L24 -18L19.500 -26.500Q0 -30 -19.500 -26.500L-24 -18L-26 -9L-29 -3",
      soft: "M30 5L27.500 4Q27 -6 24.500 -12Q23 -21 17 -26Q4 -30.500 -10 -28Q-22 -25 -24 -14L-27 -8L-29 -3",
      high: "M30 5L27.500 4Q27 -6 25.500 -12L23 -26Q17 -33 8 -31Q0 -28 -8 -31Q-17 -33 -22 -26L-25 -13L-29 -3",
      low: "M30 5L27 5Q27 -8 24 -14Q21 -21 12 -23Q0 -25.500 -12 -23Q-21 -21 -24 -14L-27 -8L-29 -3",
    },
    front = LINE[o.line];
  const outer = (v, vy, a = 176, b = -24, step = 15) => arc(an(a), an(b), v, vy, step).map(pt).join("L");
  const smooth = (v, vy, a, b) => fcurve(arc(an(a), an(b), v, vy), 0).slice(1);
  const cap = (v, vy = v, line = front) => `${T2(line, n, 0.5)}L${smooth(v, vy, 178, -14)}Q${pt(p3(n * 33, 13, -20))} ${pt(p3(n * 27, 15, -8))}Z`;
  const put = (d, c, w = 2.4) => {
    fills.push(d);
    return `<path d="${d}" fill="${c}" ${st(ink, w)}/>`;
  };
  // round bumps along the crown, for curls
  const bumps = (a, b, v, vy, step) => {
    const P = arc(an(a), an(b), v, vy, step);
    let d = pt(P[0]);
    for (let i = 1; i < P.length; i++) {
      const q = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) * (0.54 + r(i) * 0.1);
      d += `A${f1(q)} ${f1(q)} 0 0 ${L ? 0 : 1} ${pt(P[i])}`;
    }
    return d;
  };
  // sharp tufts along the crown, for straight hair
  const jag = (a, b, v, vy, cnt, amp, lean) => {
    let d = pt(crown(an(a), v, vy));
    for (let i = 1; i <= cnt; i++) {
      const A = a + ((b - a) * i) / cnt,
        M = a + ((b - a) * (i - 0.5 + lean)) / cnt,
        h = amp * (0.6 + r(30 + i) * 0.8);
      d += `Q${pt(crown(an(M), v + h, vy + h))} ${pt(crown(an(A), v + (i % 2) * amp * 0.25, vy + (i % 2) * amp * 0.25))}`;
    }
    return d;
  };
  // one rope of hair through screen points
  const rope = (P, w, tip) => {
    const d = fcurve(P, 0);
    lines.push([d, w]);
    const e = P[P.length - 1],
      q = P[P.length - 2],
      m = [(e[0] * 2 + q[0]) / 3, (e[1] * 2 + q[1]) / 3];
    return [
      `<path d="${d}" fill="none" ${st(hk, w + 2.6)}/>`,
      `<path d="${d}" fill="none" ${st(hc, w)}/>${tip ? `<path d="M${pt(m)}L${pt(e)}" fill="none" ${st(tip, w)}/>` : ""}<path d="${d}" fill="none" stroke="${hh}" stroke-width="${f1(w * W * 0.62)}" stroke-dasharray="${f1(1.3 * W)} ${f1(3.4 * W)}" stroke-dashoffset="${f1(P[0][0] % 4)}" opacity=".7"/>`,
    ];
  };
  const ropes = (L2) => L2.map((q) => q[0] + q[1]).join("");
  const off = (q, dx, dy) => [q[0] + dx * W, q[1] + dy * W];
  const sides = (al = 0.62) => `<path d="${cap(0.8)}" fill="${fmix(sk, hd, al)}" ${st(ink, 2.2)}/>`;
  // where the longer top starts above a fade
  const topLine = "M25.500 -20L19.500 -26.500Q0 -30 -19.500 -26.500L-25 -20",
    curl = (cnt, a0, a1, v0, v1, w = 2) => {
      let d = "";
      for (let i = 0; i < cnt; i++) {
        const q = crown(an(a0 + ((i + r(60 + i) * 0.7) / cnt) * (a1 - a0)), v0 + r(80 + i) * (v1 - v0)),
          s = (2.2 + r(100 + i) * 1.4) * W;
        d += `M${f1(q[0] - s)} ${f1(q[1] + s * 0.4)}a${f1(s)} ${f1(s)} 0 1 1 ${f1(s * 1.6)} ${f1(s * 0.5)}`;
      }
      return `<path d="${d}" fill="none" ${st(hh, w)}/>`;
    };
  if (H === "buzz") {
    under = put(cap(1), fmix(hc, sk, 0.26), 2.3) + `<path d="M${pt(crown(an(60), -6))}Q${pt(crown(an(85), -2))} ${pt(crown(an(112), -6))}" fill="none" ${st(fmix(hh, sk, 0.4), 4)} opacity=".55"/>`;
  } else if (H === "waves") {
    let d = "";
    for (let i = 0; i < 3; i++) d += `M${arc(an(38 + i * 7), an(142 - i * 7), -2.5 - i * 4.6, -2.5 - i * 4.6, 13).map((q, j) => pt(off(q, 0, j % 2 ? -1.3 : 1.3))).join("L")}`;
    under = put(cap(1.6), hc) + `<path d="${d}" fill="none" ${st(hh, 1.5)}/>`;
  } else if (H === "bald") {
    under = `<path d="${cap(-1)}" fill="${hd}" opacity=".13"/><path d="M${pt(crown(118, -7))}Q${pt(crown(100, -3))} ${pt(crown(80, -7))}" fill="none" ${st(fmix(sk, "#ffe2bd", 0.5), 4.4)} opacity=".7"/>`;
  } else if (H === "curls") {
    const v = 7 + r(1) * 6;
    under = sides(0.55) + put(`${T2(topLine, n, 1)}L${bumps(168, 12, v, v, 17)}Z`, hc) + curl(9, 40, 140, -4, v - 3);
  } else if (H === "twists") {
    const v = 6 + r(1) * 5,
      R1 = [],
      w = 5.6 + r(2) * 1.4;
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 9 - row; i++) {
        const A = 160 - ((i + row * 0.5) * 142) / 8,
          b = crown(an(A), row ? -9 : -3),
          e = crown(an(A + (r(i + row * 9) - 0.5) * 9), row ? v - 5 : v);
        R1.push(rope([b, off([(b[0] + e[0]) / 2, (b[1] + e[1]) / 2], (r(i + 40) - 0.5) * 2, 0), e], w, o.tips));
      }
    const D = [];
    for (let i = 0; i < 6; i++) {
      const b = p3(n * (17 - i * 6.8), -31, 21),
        e = off(b, (r(i + 20) - 0.5) * 3 + n * -1, 7 + r(i + 30) * 3);
      D.push(rope([b, off(b, n, 4), e], w * 0.92, o.tips));
    }
    under = sides(0.55) + ropes(R1) + put(`${T2("M23 -25Q0 -34 -23 -25", n, 1)}L${smooth(-3, -3, 155, 25)}Z`, hc, 0) + ropes(D);
  } else if (H === "dreads" || H === "locs" || H === "wild") {
    const long = H === "locs" ? 62 + r(1) * 16 : 26 + r(1) * 10,
      w = (H === "wild" ? 4.8 : 6.2) + r(2) * 1.4,
      A = [],
      B = [],
      C = [];
    for (let i = 0; i < 9; i++) {
      const a = -18 + i * 27,
        s = crown(an(a), 0),
        dx = a < 90 ? (L ? -1 : 1) : L ? 1 : -1;
      A.push(rope([s, off(s, dx * 6, 16), off(s, dx * (4 + r(i) * 4), long * 0.66), off(s, dx * (2 + r(i + 9) * 5), long * (0.85 + r(i + 5) * 0.3) + (a > 40 && a < 140 ? 20 : 0))], w, o.tips));
    }
    back = ropes(A);
    // parted over the forehead, falling to both sides
    const part = r(3) < 0.5 ? 0 : 9;
    for (const [m, k] of [
      [1, H === "locs" ? 4 : 4],
      [-1, H === "locs" ? 3 : 4],
    ])
      for (let i = 0; i < k; i++) {
        const u = i / (k - 1),
          b = p3(n * (part + m * (3 + u * 12)), -44 + u * 4, 12 - u * 6),
          t = p3(n * m * (19 + u * 11), -26 + u * 9, 17 - u * 15),
          dn = H === "locs" ? long * (0.62 + u * 0.3) : 9 + u * 17 + r(i + 11) * 6,
          sx = (n * m < 0 ? -1 : 1) * (H === "locs" ? 4 : 3),
          e = off(t, sx * (0.6 + u), dn);
        if (H === "locs" && i === 0) continue;
        C.push(rope([b, off(t, 0, -4), off(t, sx * 0.9, dn * 0.5), e], w, o.tips));
      }
    under = put(cap(H === "wild" ? 5 : 3.5), hc);
    over = ropes(C);
    if (H !== "wild") noear = H === "locs";
  } else if (H === "locsup") {
    const T1 = [],
      c = crown(90 - g.sy * 40, 6);
    for (let i = 0; i < 9; i++) {
      const A = ((i - 4) * 24 * Math.PI) / 180,
        ln = 15 + r(i) * 7;
      T1.push(rope([off(c, 0, 8), off(c, Math.sin(A) * ln * 0.75, -Math.cos(A) * ln * 0.9), off(c, Math.sin(A) * ln * 1.6, -Math.cos(A) * ln * 0.9 + 9 * Math.abs(Math.sin(A)) + r(i + 9) * 4)], 5.6, o.tips));
    }
    back = ropes(T1);
    under = put(cap(3), hc) + rowsOf(6, 2.2, hk);
    under += `<path d="M${pt(off(c, -8, 5))}Q${pt(off(c, 0, 9))} ${pt(off(c, 8, 5))}" fill="none" ${st(ink, 6.4)}/><path d="M${pt(off(c, -8, 5))}Q${pt(off(c, 0, 9))} ${pt(off(c, 8, 5))}" fill="none" ${st(o.c2, 4)}/>`;
  } else if (H === "rows" || H === "braids") {
    if (H === "braids") {
      const A = [];
      for (let i = 0; i < 5; i++) {
        const m = [-1, 1, -0.7, 0.75, 1.15][i],
          s = p3(m * 27, 8, -18);
        A.push(rope([s, off(s, m * 5, 22), off(s, m * 6, 44 + r(i) * 16)], 6.4, o.tips));
      }
      back = ropes(A);
    }
    under = put(cap(1.8), hc) + rowsOf(7, 1.9, fmix(sk, hc, 0.25));
  } else if (H === "afro") {
    const v = 10 + r(1) * 10;
    back = put(`M${bumps(196, -16, v, v * 0.95, 14)}L${pt(p3(n * 26, 16, -10))}L${pt(p3(-n * 26, 12, -10))}Z`, hc, 2.6);
    under = `<path d="${T2(LINE.edge, n, 0.5)}L${smooth(v - 5, v - 5, 182, -14)}Z" fill="${hc}"/>` + curl(16, 10, 170, -3, v - 2, 1.9);
  } else if (H === "flat") {
    const h = 9 + r(1) * 9,
      a = crown(an(28), 1.5),
      b = crown(an(152), 1.5),
      top = Math.min(crown(90, h)[1], crown(90, 6)[1]);
    under = sides(0.55) + put(`${T2(topLine, n, 1)}L${pt(b)}Q${f1(b[0] - n * -3 * W)} ${f1(top + 9 * W)} ${f1(b[0] - n * 1 * W)} ${f1(top + 2 * W)}Q${f1((a[0] + b[0]) / 2)} ${f1(top - 3 * W)} ${f1(a[0] + n * 1 * W)} ${f1(top)}Q${f1(a[0] + n * 3 * W)} ${f1(top + 9 * W)} ${pt(a)}Z`, hc);
    under += `<path d="M${f1(a[0] - n * 5 * W)} ${f1(top + 6 * W)}Q${f1((a[0] + b[0]) / 2)} ${f1(top + 3 * W)} ${f1(b[0] + n * 6 * W)} ${f1(top + 8 * W)}" fill="none" ${st(hh, 3)}/>`;
  } else if (H === "hawk") {
    const v = 11 + r(1) * 6,
      c = 90 + (L ? -1 : 1) * 0;
    under = sides(0.4) + put(`${T2("M12 -28Q0 -30 -12 -28", n, 1)}L${bumps(c + 48, c - 46, v, v, 15)}Z`, hc) + curl(7, c - 30, c + 32, -4, v - 3);
  } else if (H === "cap") {
    // skullcap worn under the helmet
    const d = `${T2("M30.500 -8Q22 -20 0 -21.500Q-22 -20 -29.500 -9", n, 1)}L${smooth(2.6, 2.6, 176, -2)}Z`;
    back = o.capTail ? ropes([rope([p3(n * 27, 2, -20), off(p3(n * 27, 2, -20), n * 7, 14), off(p3(n * 27, 2, -20), n * 9, 34)], 6)]) : "";
    under = `<path d="${cap(0.6)}" fill="${fmix(sk, hd, 0.7)}" ${st(ink, 2)}/>` + put(d, o.c1) + `<path d="${T2("M30 -11Q22 -22.500 0 -24.500Q-22 -22.500 -29 -12", n, 1.4)}" fill="none" ${st(o.c2, 4)}/><path d="M${pt(crown(150, -4))}Q${pt(crown(125, -1))} ${pt(crown(98, -4))}" fill="none" ${st("#ffffff", 3.4)} opacity=".35"/>`;
  } else if (H === "bun") {
    const c = crown(90 - g.sy * 55, 7);
    back = put(`M${pt(off(c, -10, 6))}C${pt(off(c, -15, -6))} ${pt(off(c, -6, -14))} ${pt(off(c, 2, -12))}C${pt(off(c, 13, -11))} ${pt(off(c, 14, 1))} ${pt(off(c, 9, 7))}Z`, hc) + `<path d="M${pt(off(c, -6, -2))}Q${pt(off(c, 0, -10))} ${pt(off(c, 7, -4))}" fill="none" ${st(hh, 2)}/>`;
    under = put(cap(3.4), hc) + rowsOf(5, 1.8, hd) + `<path d="M${pt(crown(an(60), -2))}Q${pt(crown(an(84), 1))} ${pt(crown(an(106), -2))}" fill="none" ${st(hh, 2.6)} opacity=".8"/>`;
  } else if (H === "crew") {
    under = put(`${T2(front, n, 0.5)}L${jag(178, 40, 3.5, 4, 8, 3.5, 0)}L${smooth(2, 3, 40, -14)}L${pt(p3(n * 27, 15, -8))}Z`, hc) + `<path d="${jagl(6, 0.6)}" fill="none" ${st(hh, 2)}/>`;
  } else if (H === "side") {
    const f = "M30 5L27.500 4Q27 -6 24.500 -13L20 -25Q15 -27 11 -31Q-6 -22 -20 -24.500Q-24 -20 -25 -12L-29 -3";
    under = put(`${T2(f, n, 0.5)}L${smooth(5, 8, 178, 62)}Q${pt(crown(an(48), 4))} ${pt(crown(an(40), 2))}L${smooth(2, 2, 34, -14)}L${pt(p3(n * 27, 15, -8))}Z`, hc) + `<path d="${T2("M10 -33Q-4 -29 -17 -31M12 -37Q0 -36 -12 -39M14 -40Q8 -44 -2 -45", n, 3)}" fill="none" ${st(hh, 2.2)}/><path d="${T2("M12 -31Q15 -38 13 -44", n, 2)}" fill="none" ${st(hk, 1.6)}/>`;
  } else if (H === "crop") {
    const f = "M30 5L27.500 4Q27 -8 24 -16L20 -20L17 -18L13 -22.500L8 -18.500L4 -23L-2 -19L-7 -23.500L-12 -19.500L-16 -23L-21 -19L-25 -12L-29 -3";
    under = `<path d="${cap(1.6)}" fill="${fmix(hc, sk, 0.28)}" ${st(ink, 2.2)}/>` + put(`${T2(f.replace(/^.*?L20/, "M24 -17L20"), n, 1)}L${jag(166, 20, 5, 6, 8, 4, 0.1)}Z`, hc) + `<path d="${T2("M14 -26L10 -36M4 -27L1 -38M-6 -27L-8 -37M-16 -26L-16 -34", n, 3)}" fill="none" ${st(hh, 2)}/>`;
  } else if (H === "mop" || H === "tuft") {
    const v = H === "mop" ? 8 : 6,
      f = H === "mop" ? "M31 9Q27 8 27.500 -2Q23 -8 24 -17Q18 -10 13 -13Q12 -20 14 -23Q6 -13 -2 -15Q-1 -21 1 -24Q-8 -14 -16 -16Q-14 -21 -14 -24Q-21 -17 -25 -9Q-26 -4 -30 1" : "M30 5L27.500 4Q27 -8 24 -15Q21 -20 21 -23Q15 -19 9 -21Q11 -25 13 -27Q4 -22 -5 -23Q-3 -27 -1 -29Q-12 -23 -20 -22Q-24 -18 -25 -12L-29 -3";
    under = put(`${T2(f, n, 1.5)}L${jag(184, -20, v, v, 9, 6, 0.15)}L${pt(p3(n * 31, 16, -13))}Z`, hc) + `<path d="${T2("M17 -20Q14 -32 4 -38M4 -21Q2 -32 -6 -38M-10 -21Q-12 -30 -17 -34M23 -14Q24 -26 17 -33", n, 3)}" fill="none" ${st(hh, 2.2)}/><path d="${T2("M10 -21Q8 -28 3 -33M-4 -21Q-7 -28 -11 -32", n, 3)}" fill="none" ${st(hd, 1.8)}/>`;
  } else if (H === "flow" || H === "mullet") {
    const a = p3(n * 27, 2, -14),
      b = p3(-n * 25, 4, -14),
      ln = H === "flow" ? 27 + r(1) * 15 : 46,
      s = n * W;
    back = put(`M${pt(crown(an(170), 5))}Q${f1(b[0] - s * 10)} ${f1(b[1] + 14 * W)} ${f1(b[0] - s * 5)} ${f1(b[1] + ln * 0.8 * W)}Q${f1(b[0] - s * 12)} ${f1(b[1] + ln * W)} ${f1(b[0] + s * 4)} ${f1(b[1] + ln * 0.95 * W)}L${f1(a[0] - s * 6)} ${f1(a[1] + ln * 0.95 * W)}Q${f1(a[0] + s * 12)} ${f1(a[1] + ln * 1.06 * W)} ${f1(a[0] + s * 7)} ${f1(a[1] + ln * 0.75 * W)}Q${f1(a[0] + s * 13)} ${f1(a[1] + 12 * W)} ${pt(crown(an(8), 5))}Z`, hd);
    if (H === "flow") {
      const p = r(4) < 0.5 ? 0 : 7,
        f = `M32 14Q26 12 26.500 -2Q24 -14 ${p + 9} -26L${p} -33Q${p - 14} -26 -23 -12Q-25 -2 -27 10L-31 12`;
      under = put(`${T2(f, n, 1.5)}L${smooth(6, 7, 186, -22)}Z`, hc) + `<path d="${T2(`M${p + 4} -33Q22 -26 27.500 -8M${p + 3} -38Q22 -34 29 -14M${p - 4} -33Q-18 -28 -25 -12M${p - 3} -39Q-15 -36 -23 -25`, n, 2.5)}" fill="none" ${st(hh, 2)}/>`;
      noear = r(5) < 0.6;
      const e = p3(n * 29, 8, 0);
      over = noear ? put(`M${pt(crown(an(4), 4))}Q${f1(e[0] + 9 * s)} ${f1(e[1])} ${f1(e[0] + 7 * s)} ${f1(e[1] + 17 * W)}Q${f1(e[0] - 1 * s)} ${f1(e[1] + 13 * W)} ${f1(e[0] - 3 * s)} ${f1(e[1] + 2 * W)}Q${f1(e[0] - 3 * s)} ${f1(e[1] - 9 * W)} ${pt(crown(an(12), -3))}Z`, hc) : "";
    } else {
      under = put(`${T2(front, n, 0.5)}L${jag(178, 30, 4, 5, 8, 4, 0.1)}L${smooth(3, 3, 30, -26)}L${pt(p3(n * 31, 20, -13))}Z`, hc) + `<path d="${T2("M14 -30Q10 -38 2 -40M0 -31Q-5 -38 -11 -38M-14 -29Q-18 -33 -20 -32", n, 3)}" fill="none" ${st(hh, 2)}/>`;
    }
  } else if (H === "ring") {
    // older men: hair on the sides only
    under = put(`${T2("M30 6L27 5L25.500 -8Q25 -14 27 -18", n, 0.5)}L${smooth(1.5, 0, 34, -14)}L${pt(p3(n * 27, 15, -8))}Z`, hc) + put(`${T2("M-26 -4L-24.500 -14L-27 -18L-30 -8Z", n, 0.5)}`, hc, 2) + `<path d="M${pt(crown(118, -7))}Q${pt(crown(100, -3))} ${pt(crown(80, -7))}" fill="none" ${st(fmix(sk, "#ffe2bd", 0.5), 4.4)} opacity=".7"/>`;
  }
  if (o.band && H !== "cap") {
    const d = `${T2("M31 -13Q20 -21 0 -22Q-20 -21 -29 -14", n, 2.5)}L${pt(p3(-n * 30.5, -17, -2))}L${T2("M-29.500 -20Q-20 -29 0 -30Q20 -29 31 -20", n, 2.5).slice(1)}L${pt(crown(an(17), 1.5))}L${pt(crown(an(5), 1.5))}Z`;
    under += put(d, o.band) + `<path d="${T2("M14 -25Q0 -27.500 -14 -25", n, 3)}" fill="none" ${st("#fff", 1.8)} opacity=".5"/>`;
  }
  let rim = ""; // the white edge of a cap that drops on, so it moves with the cap
  const hatAt = fills.length;
  if (o.hat) {
    const c = o.c1;
    if (o.hat === "ball" || o.hat === "visor") {
      const dome = `${T2("M31 -14Q20 -21 0 -23Q-20 -21 -30 -14", n, 2)}L${smooth(o.hat === "visor" ? 3.5 : 4.5, o.hat === "visor" ? -9 : 5, 172, 4)}Z`;
      const bl = `M${pt(p3(-26, -18, 14))}Q${pt(p3(-22, -24, 30))} ${pt(p3(0, -25, 33))}Q${pt(p3(22, -24, 30))} ${pt(p3(26, -18, 14))}Q${pt(p3(27, -11, 52))} ${pt(p3(0, -8.5, 64))}Q${pt(p3(-27, -11, 52))} ${pt(p3(-26, -18, 14))}Z`;
      hat += put(dome, c);
      hat += o.hat === "ball" ? `<path d="M${pt(crown(90, 5))}L${pt(p3(0, -24, 32))}M${pt(crown(90, 5))}Q${pt(p3(-19, -36, 20))} ${pt(p3(-23, -22, 22))}M${pt(crown(90, 5))}Q${pt(p3(19, -36, 20))} ${pt(p3(23, -22, 22))}" fill="none" ${st("#000", 1.3)} opacity=".35"/>` : "";
      hat += `<path d="${T2("M-5 -31Q0 -36 5 -31L4 -26L-4 -26Z", 1, 6)}" fill="${o.c2}" ${st(ink, 1)}/>`;
      hat += put(bl, fmix(c, "#000000", 0.28)) + `<path d="M${pt(p3(-18, -17, 40))}Q${pt(p3(0, -14, 54))} ${pt(p3(18, -17, 40))}" fill="none" ${st("#fff", 1.6)} opacity=".35"/>`;
    }
  }
  if (o.drop) rim = `<g class="sh-onhd"><path d="${fills.splice(hatAt).join("")}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/></g>`;
  over += o.drop ? `<g class="sh-onhd">${hat}</g>` : hat;
  if (o.headset) {
    const a = p3(n * 33, 1, -3),
      m = p3(n * 6, 33, 34),
      k = p3(n * 27, 24, 14);
    over += `<path d="M${pt(p3(n * 33, -6, -3))}Q${pt(crown(an(32), 9))} ${pt(crown(an(62), 8))}Q${pt(crown(an(92), 8))} ${pt(crown(an(128), 7))}" fill="none" ${st(ink, 6.4)}/><path d="M${pt(p3(n * 33, -6, -3))}Q${pt(crown(an(32), 9))} ${pt(crown(an(62), 8))}Q${pt(crown(an(92), 8))} ${pt(crown(an(128), 7))}" fill="none" ${st("#3a4048", 3.4)}/>`;
    over += `<path d="M${pt(a)}Q${pt(k)} ${pt(m)}" fill="none" ${st(ink, 4.4)}/><path d="M${pt(a)}Q${pt(k)} ${pt(m)}" fill="none" ${st("#59616b", 1.8)}/><circle cx="${f1(m[0])}" cy="${f1(m[1])}" r="${f1(3.4 * W)}" fill="#20242a" ${st(ink, 1.4)}/>`;
    over += `<ellipse cx="${f1(a[0])}" cy="${f1(a[1])}" rx="${f1((6 + 5 * Math.abs(g.sy)) * W)}" ry="${f1(12 * W)}" fill="#262b31" ${st(ink, 2.4)}/><ellipse cx="${f1(a[0])}" cy="${f1(a[1])}" rx="${f1((3 + 3 * Math.abs(g.sy)) * W)}" ry="${f1(7 * W)}" fill="${o.c1}" ${st("#0d0f12", 1)}/>`;
    fills.push(`M${f1(a[0])} ${f1(a[1] - 12 * W)}h.1v${f1(24 * W)}Z`);
  }
  return { rim, back, under, over, noear };
  // partings running from the hairline over the top
  function rowsOf(cnt, w, c) {
    let d = "";
    for (let i = 0; i < cnt; i++) {
      const u = -22 + (44 * i) / (cnt - 1),
        a = p3(u, -27 + Math.abs(u) * 0.05, 26 - Math.abs(u) * 0.55),
        b = p3(u * 0.95, -40, 12 - Math.abs(u) * 0.2),
        e = p3(u * 0.7, -46.5 + Math.abs(u) * 0.12, -4);
      d += `M${pt(a)}Q${pt(b)} ${pt(e)}`;
    }
    return `<path d="${d}" fill="none" ${st(c, w)}/>`;
  }
  function jagl(cnt, h) {
    let d = "";
    for (let i = 0; i < cnt; i++) {
      const u = -15 + (30 * i) / (cnt - 1);
      d += `M${pt(p3(u, -31, 22))}L${pt(p3(u * 0.9 + 1, -39 - h, 14))}`;
    }
    return d;
  }
};
/* ---------- shoulders and shirts ---------- */
// Jersey over pads. b {w,nk,cx,turn,tilt} is the build and stance, k colors, n number, pose what the arms do.
const fjersey = (b, k, n, pose, look) => {
  const { w, nk, cx, turn, tilt } = b,
    ink = k.ink,
    wl = w * (1 - 0.13 * turn),
    wr = w * (1 + 0.13 * turn),
    yl = 139 - tilt,
    yr = 139 + tilt,
    X = (s, u) => f1(cx + s * u * (s < 0 ? wl : wr)),
    Y = (s, y) => f1((s < 0 ? yl : yr) + y),
    st = (c, sw) => `stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`,
    dk = fmix(k.c1, "#05060c", 0.36),
    lt = fmix(k.c1, "#ffffff", lum(k.c1) < 0.03 ? 0.2 : 0.16),
    bulk = w > 100 ? 1.4 : w > 86 ? 1.22 : w < 74 ? 1 : 1.12;
  let s = "";
  const fills = [];
  if (!fsm) {
  // upper arms
  const armw = 25 * bulk;
  for (const m of [-1, 1]) {
    const o1 = X(m, 1.0),
      d = `M${o1} ${Y(m, 28)}Q${f1(o1 + m * 4 * bulk)} ${Y(m, 52)} ${f1(o1 - m * 1)} 210L${f1(o1 - m * armw)} 210L${f1(o1 - m * armw)} ${Y(m, 28)}Z`;
    fills.push(d);
    s += `<path d="${d}" fill="${m > 0 ? k.sh : k.sk}" ${st(ink, 2.6)}/>`;
    if (look.sleeve === m || look.sleeve === 2) s += `<path d="${d}" fill="${look.sc}" ${st(ink, 2.6)}/>`;
    else s += `<path d="M${f1(o1 - m * armw * 0.5)} ${Y(m, 40)}Q${f1(o1 - m * armw * 0.25)} ${Y(m, 52)} ${f1(o1 - m * armw * 0.5)} ${Y(m, 66)}" fill="none" ${st(m > 0 ? k.sh2 : k.sh, 3)}/>`;
  }
  }
  // torso and pads as one shape
  const jd = `M${f1(cx - nk - 6)} ${f1(yl - 6)}Q${X(-1, 0.55)} ${Y(-1, -9)} ${X(-1, 0.8)} ${Y(-1, -3)}Q${X(-1, 1.04)} ${Y(-1, 4)} ${X(-1, 1.06)} ${Y(-1, 22)}L${X(-1, 1.05)} ${Y(-1, 37)}Q${X(-1, 0.9)} ${Y(-1, 43)} ${X(-1, 0.74)} ${Y(-1, 38)}L${X(-1, 0.7)} 210L${X(1, 0.7)} 210L${X(1, 0.74)} ${Y(1, 38)}Q${X(1, 0.9)} ${Y(1, 43)} ${X(1, 1.05)} ${Y(1, 37)}L${X(1, 1.06)} ${Y(1, 22)}Q${X(1, 1.04)} ${Y(1, 4)} ${X(1, 0.8)} ${Y(1, -3)}Q${X(1, 0.55)} ${Y(1, -9)} ${f1(cx + nk + 6)} ${f1(yr - 6)}Q${f1(cx + b.look * 3)} ${f1(yl + 26)} ${f1(cx - nk - 6)} ${f1(yl - 6)}Z`;
  fills.push(jd);
  const id = "f" + ++fid;
  s += `<clipPath id="${id}"><path d="${jd}"/></clipPath><path d="${jd}" fill="${k.c1}"/><g clip-path="url(#${id})">`;
  // shade on the right, light on the left cap
  s += `<path d="M${X(1, 0.42)} 120Q${X(1, 0.62)} 150 ${X(1, 0.4)} 210L220 210L220 110Z" fill="${dk}"/><path d="M${X(-1, 0.72)} ${Y(-1, 40)}Q${X(-1, 0.66)} ${Y(-1, 60)} ${X(-1, 0.62)} 210L${X(-1, 0.8)} 210Z" fill="${dk}"/><path d="M${X(-1, 0.98)} ${Y(-1, 6)}Q${X(-1, 0.72)} ${Y(-1, -4)} ${X(-1, 0.42)} ${Y(-1, -3)}Q${X(-1, 0.7)} ${Y(-1, 3)} ${X(-1, 0.88)} ${Y(-1, 18)}Z" fill="${lt}"/>`;
  // sleeve trim: three team cuts
  for (const m of fsm && k.cut !== 1 ? [] : [-1, 1]) {
    const band = (a, c, sw) => `<path d="M${X(m, 1.1)} ${Y(m, a)}Q${X(m, 0.92)} ${Y(m, a + 7)} ${X(m, 0.72)} ${Y(m, a + 2)}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
    if (k.cut === 0) s += band(27, k.c2, 8) + band(27, k.c1, 2.4);
    else if (k.cut === 1) s += `<path d="M${X(m, 0.36)} ${Y(m, -12)}Q${X(m, 0.62)} ${Y(m, 4)} ${X(m, 0.7)} ${Y(m, 42)}" fill="none" stroke="${k.c2}" stroke-width="5"/>`;
    else s += band(31, k.c2, 6.5);
  }
  s += `<path d="M${X(-1, 0.5)} ${Y(-1, -8)}Q${X(-1, 0.7)} ${Y(-1, 10)} ${X(-1, 0.73)} ${Y(-1, 40)}M${X(1, 0.5)} ${Y(1, -8)}Q${X(1, 0.7)} ${Y(1, 10)} ${X(1, 0.73)} ${Y(1, 40)}" fill="none" ${st("#000", 1.8)} opacity=".35"/>`;
  s += "</g>";
  if (!fsm) s += fnum(n, cx + b.look * 5 + turn * 4, f1((yl + yr) / 2 + (pose === "folded" ? 17 : 19)), pose === "folded" ? 25 : 32, k.nf, k.ne, f1(tilt * 0.9));
  s += `<path d="${jd}" fill="none" ${st(ink, 2.8)}/>`;
  // collar
  const v = `M${f1(cx - nk - 6)} ${f1(yl - 6)}Q${f1(cx + b.look * 3)} ${f1(yl + 26)} ${f1(cx + nk + 6)} ${f1(yr - 6)}`;
  s += `<path d="${v}" fill="none" ${st(ink, 8.4)}/><path d="${v}" fill="none" ${st(k.c2, 5)}/>`;
  if (fsm) return { s, fills };
  if (pose === "ball") {
    // tucked against the ribs on the outside, clear of the number
    const m = b.look < 0 ? -1 : 1,
      bx = cx + m * cl(w * 0.84, 62, 68),
      B = `M-27 0Q-13 -17 0 -17Q13 -17 27 0Q13 17 0 17Q-13 17 -27 0Z`;
    s += `<g transform="translate(${f1(bx)} 177) rotate(${m * -68})"><path d="${B}" fill="#8a4a24"/><path d="M-22 6Q0 14 22 6Q12 17 0 17Q-13 17 -22 6Z" fill="#5f2f16"/><path d="${B}" fill="none" ${st("#200f0a", 2.6)}/><path d="M-9 -6H10M-6 -9.500V-2.500M-1 -9.500V-2.500M4 -9.500V-2.500M8 -9.500V-2.500" fill="none" ${st("#fff", 2.2)}/><path d="M-19 -9Q-15 0 -19 9M19 -9Q15 0 19 9" fill="none" ${st("#fff", 2.6)}/></g>`;
    // forearm across the bottom, fingers over the point of the ball
    const X2 = (u) => f1(bx + m * u);
    s += `<path d="M${X2(34)} 172Q${X2(30)} 196 ${X2(8)} 214L${X2(-12)} 214Q${X2(-19)} 208 ${X2(-15)} 200Q${X2(-19)} 194 ${X2(-12)} 191Q${X2(-13)} 185 ${X2(-5)} 184Q${X2(-3)} 179 ${X2(4)} 181Q${X2(14)} 183 ${X2(18)} 172Z" fill="${look.glove || k.sk}" ${st(ink, 2.4)}/><path d="M${X2(-12)} 191L${X2(-3)} 194M${X2(-15)} 200L${X2(-5)} 202M${X2(-5)} 184L${X2(2)} 188" fill="none" ${st(ink, 1.6)}/>`;
  }
  if (pose === "folded") s += `<g transform="translate(0 21)">${ffold(b, k, ink, look)}</g>`;
  return { s, fills };
};
// Folded arms across the chest
const ffold = (b, k, ink, look) => {
  const { cx, w } = b,
    st = (c, sw) => `stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`,
    t = 6 + w * 0.13,
    L = cx - w * 0.92,
    R2 = cx + w * 0.92;
  const under = `M${f1(R2 + 3)} 162Q${f1(R2 + 8)} 188 ${f1(R2 - 6)} 196L${f1(cx - w * 0.3)} ${f1(178 + t)}L${f1(cx - w * 0.34)} ${f1(180 - t * 0.7)}L${f1(R2 - 24)} 176Z`,
    top = `M${f1(L - 3)} 160Q${f1(L - 9)} 190 ${f1(L + 8)} 199L${f1(cx + w * 0.42)} ${f1(182 + t * 0.6)}Q${f1(cx + w * 0.62)} ${f1(180)} ${f1(cx + w * 0.62)} 170Q${f1(cx + w * 0.55)} 165 ${f1(cx + w * 0.36)} ${f1(168)}L${f1(L + 24)} 174Z`;
  const lo = look.long || k.sk,
    lo2 = look.long ? fmix(look.long, "#05060c", 0.36) : k.sh;
  return `<path d="${under}" fill="${lo2}" ${st(ink, 2.6)}/><path d="${top}" fill="${lo}" ${st(ink, 2.6)}/><path d="M${f1(L + 8)} 195L${f1(cx + w * 0.36)} ${f1(181 + t * 0.5)}" fill="none" ${st(lo2, 5)}/><path d="M${f1(cx + w * 0.34)} 165Q${f1(cx + w * 0.4)} 160 ${f1(cx + w * 0.62)} 163Q${f1(cx + w * 0.62 + 5)} 166 ${f1(cx + w * 0.62 + 1)} 169Q${f1(cx + w * 0.62 + 7)} 172 ${f1(cx + w * 0.62 + 2)} 175Q${f1(cx + w * 0.62 + 7)} 178 ${f1(cx + w * 0.62 + 1)} 181Q${f1(cx + w * 0.62 + 3)} 186 ${f1(cx + w * 0.62 - 4)} 187Q${f1(cx + w * 0.42)} 190 ${f1(cx + w * 0.32)} 185Z" fill="${k.sk}" ${st(ink, 2.4)}/><path d="M${f1(cx + w * 0.62 + 1)} 169L${f1(cx + w * 0.62 - 9)} 168.500M${f1(cx + w * 0.62 + 2)} 175L${f1(cx + w * 0.62 - 10)} 175M${f1(cx + w * 0.62 + 1)} 181L${f1(cx + w * 0.62 - 9)} 181.500" fill="none" ${st(ink, 1.8)}/><path d="M${f1(cx + w * 0.36)} 187.500Q${f1(cx + w * 0.46)} 189 ${f1(cx + w * 0.6)} 186" fill="none" ${st(k.sh, 2.4)}/>`;
};
// Coach clothes: polo, quarter zip, jacket, hoodie, tee under a vest
const fpolo = (b, k, wear, pose) => {
  const { w, nk, cx, tilt } = b,
    ink = k.ink,
    yl = 143 - tilt,
    yr = 143 + tilt,
    c = wear === "white" ? "#f3f4f2" : wear === "alt" ? k.c2 : wear === "gray" ? "#8b929a" : k.c1,
    tr = wear === "white" || wear === "gray" ? k.c1 : k.c2 === c ? "#ffffff" : wear === "alt" ? k.c1 : k.c2,
    dk = fmix(c, "#0a0c14", 0.3),
    lt = fmix(c, "#ffffff", 0.2),
    st = (q, sw) => `stroke="${q}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`,
    cut = k.cutc,
    long = cut !== "polo",
    X = (s, u) => f1(cx + s * u * w),
    Y = (s, y) => f1((s < 0 ? yl : yr) + y),
    fills = [];
  let s = "";
  // sloped natural shoulders, no pads
  const jd = `M${f1(cx - nk - 2)} ${f1(yl - 13)}Q${X(-1, 0.6)} ${Y(-1, -3)} ${X(-1, 0.86)} ${Y(-1, 8)}Q${X(-1, 1.03)} ${Y(-1, 17)} ${X(-1, 1.08)} ${Y(-1, 44)}L${X(-1, 1.14)} 210L${X(1, 1.14)} 210L${X(1, 1.08)} ${Y(1, 44)}Q${X(1, 1.03)} ${Y(1, 17)} ${X(1, 0.86)} ${Y(1, 8)}Q${X(1, 0.6)} ${Y(1, -3)} ${f1(cx + nk + 2)} ${f1(yr - 13)}Z`;
  fills.push(jd);
  const id = "f" + ++fid;
  s += `<clipPath id="${id}"><path d="${jd}"/></clipPath><path d="${jd}" fill="${c}"/><g clip-path="url(#${id})"><path d="M${X(1, 0.4)} 110Q${X(1, 0.6)} 160 ${X(1, 0.36)} 210L230 210V100Z" fill="${dk}"/><path d="M${X(-1, 0.98)} ${Y(-1, 22)}Q${X(-1, 0.84)} ${Y(-1, 8)} ${X(-1, 0.45)} ${Y(-1, -1)}Q${X(-1, 0.66)} ${Y(-1, 10)} ${X(-1, 0.8)} ${Y(-1, 32)}Z" fill="${lt}"/>`;
  if (cut === "jacket") s += `<path d="M${X(-1, 0.48)} ${Y(-1, -12)}L${X(-1, 0.86)} ${Y(-1, 52)}L${X(-1, 1.3)} ${Y(-1, 60)}L${X(-1, 1.3)} ${Y(-1, -12)}ZM${X(1, 0.48)} ${Y(1, -12)}L${X(1, 0.86)} ${Y(1, 52)}L${X(1, 1.3)} ${Y(1, 60)}L${X(1, 1.3)} ${Y(1, -12)}Z" fill="${tr}"/><path d="M${X(1, 0.48)} ${Y(1, -12)}L${X(1, 0.86)} ${Y(1, 52)}L${X(1, 1.3)} ${Y(1, 60)}L${X(1, 1.3)} ${Y(1, -12)}Z" fill="#05060c" opacity=".28"/>`;
  s += `<path d="M${X(-1, 0.76)} ${Y(-1, 40)}Q${X(-1, 0.72)} ${Y(-1, 60)} ${X(-1, 0.76)} 210M${X(1, 0.76)} ${Y(1, 40)}Q${X(1, 0.72)} ${Y(1, 60)} ${X(1, 0.76)} 210" fill="none" ${st(fmix(c, "#0a0c14", 0.5), 2.6)}/></g><path d="${jd}" fill="none" ${st(ink, 2.8)}/>`;
  const m = f1(cx + b.look * 4),
    yb = f1((yl + yr) / 2);
  const a = [f1(cx - nk - 3), f1(yl - 15)],
    e = [f1(cx + nk + 3), f1(yr - 15)];
  if (cut === "polo") {
    s += `<path d="M${a}L${m} ${f1(+yb + 12)}L${e}L${f1(cx + nk - 3)} ${f1(yr - 24)}L${f1(cx - nk + 3)} ${f1(yl - 24)}Z" fill="${k.sk}"/><path d="M${a}Q${m} ${f1(+yb - 4)} ${e}L${f1(cx + nk - 3)} ${f1(yr - 30)}L${f1(cx - nk + 3)} ${f1(yl - 30)}Z" fill="${k.sh2}"/>`;
    s += `<path d="M${f1(+m - 5)} ${f1(+yb + 6)}L${f1(+m - 4)} ${f1(+yb + 38)}H${f1(+m + 5)}L${f1(+m + 5)} ${f1(+yb + 6)}Z" fill="${c}" ${st(ink, 1.8)}/><circle cx="${f1(+m + 0.5)}" cy="${f1(+yb + 21)}" r="1.700" fill="${tr}"/><circle cx="${f1(+m + 0.5)}" cy="${f1(+yb + 31)}" r="1.700" fill="${tr}"/>`;
    s += `<path d="M${a}L${f1(cx - nk - 11)} ${f1(yl - 4)}L${f1(cx - nk * 0.55 + b.look * 2)} ${f1(+yb + 19)}L${m} ${f1(+yb + 7)}Z" fill="${tr}" ${st(ink, 2.4)}/><path d="M${e}L${f1(cx + nk + 11)} ${f1(yr - 4)}L${f1(cx + nk * 0.55 + b.look * 2)} ${f1(+yb + 19)}L${m} ${f1(+yb + 7)}Z" fill="${fmix(tr, "#0a0c14", 0.2)}" ${st(ink, 2.4)}/>`;
  } else if (cut === "hood") {
    s += `<path d="M${f1(cx - nk - 14)} ${f1(yl - 8)}Q${f1(cx - nk - 12)} ${f1(yl - 26)} ${f1(cx - nk + 2)} ${f1(yl - 24)}Q${m} ${f1(+yb + 6)} ${f1(cx + nk - 2)} ${f1(yr - 24)}Q${f1(cx + nk + 12)} ${f1(yr - 26)} ${f1(cx + nk + 14)} ${f1(yr - 8)}Q${f1(cx + nk)} ${f1(+yb + 22)} ${m} ${f1(+yb + 24)}Q${f1(cx - nk)} ${f1(+yb + 22)} ${f1(cx - nk - 14)} ${f1(yl - 8)}Z" fill="${c}" ${st(ink, 2.6)}/><path d="M${f1(cx - nk + 2)} ${f1(yl - 24)}Q${m} ${f1(+yb + 6)} ${f1(cx + nk - 2)} ${f1(yr - 24)}Q${f1(cx + nk)} ${f1(+yb + 6)} ${m} ${f1(+yb + 13)}Q${f1(cx - nk)} ${f1(+yb + 6)} ${f1(cx - nk + 2)} ${f1(yl - 24)}Z" fill="${dk}" ${st(ink, 1.8)}/><path d="M${f1(+m - 8)} ${f1(+yb + 20)}L${f1(+m - 9)} ${f1(+yb + 44)}M${f1(+m + 8)} ${f1(+yb + 20)}L${f1(+m + 9)} ${f1(+yb + 40)}" fill="none" ${st(tr, 3)}/>`;
  } else {
    // standing zip collar
    s += `<path d="M${f1(cx - nk - 5)} ${f1(yl - 10)}L${f1(cx - nk - 1)} ${f1(yl - 28)}Q${m} ${f1(+yb - 6)} ${f1(cx + nk + 1)} ${f1(yr - 28)}L${f1(cx + nk + 5)} ${f1(yr - 10)}Q${m} ${f1(+yb + 12)} ${f1(cx - nk - 5)} ${f1(yl - 10)}Z" fill="${tr}" ${st(ink, 2.6)}/><path d="M${f1(cx - nk + 1)} ${f1(yl - 27)}Q${m} ${f1(+yb - 10)} ${f1(cx + nk - 1)} ${f1(yr - 27)}L${m} ${f1(+yb + 10)}Z" fill="${k.sh2}" ${st(ink, 1.8)}/><path d="M${f1(cx - nk + 1)} ${f1(yl - 27)}L${m} ${f1(+yb + 10)}L${f1(cx + nk - 1)} ${f1(yr - 27)}" fill="none" ${st(ink, 5.4)}/><path d="M${f1(cx - nk + 1)} ${f1(yl - 27)}L${m} ${f1(+yb + 10)}L${f1(cx + nk - 1)} ${f1(yr - 27)}" fill="none" ${st(tr, 2.6)}/><path d="M${m} ${f1(+yb + 9)}V${cut === "jacket" ? 210 : f1(+yb + 36)}" fill="none" ${st(ink, 4)}/><path d="M${m} ${f1(+yb + 9)}V${cut === "jacket" ? 210 : f1(+yb + 36)}" fill="none" ${st("#cfd4d9", 1.5)}/><path d="M${m} ${f1(+yb + (cut === "jacket" ? 20 : 34))}v6" fill="none" ${st("#cfd4d9", 3.4)}/>`;
  }
  if (cut !== "hood") s += `<path d="M${f1(cx + w * 0.42)} ${f1(+yb + 29)}h9l-1.500 6l-3 3l-3 -3Z" fill="${tr}" ${st(ink, 1.2)}/>`;
  if (pose === "folded") s += ffold({ ...b, w: w * 1.08 }, k, ink, long ? { long: cut === "jacket" ? tr : c } : {});
  return { s, fills };
};
/* ---------- drawn busts ---------- */
// Where a player comes from, kept from the first version of the game: mostly Black, some white, a few Samoan.
const POLY = /^(Tuiasosopo|Faleolo|Mahe|Tagovailoa|Fonoti|Leota|Tupou|Sopoaga|Afoa|Manu)$/;
const frace = (p) => {
  let i = p.fs != null ? p.fs : p.i;
  if (i == null) {
    i = 7;
    for (const c of String(p.n)) i = (i * 31 + c.charCodeAt(0)) % 99991;
  }
  const x = hsh(i, 31);
  return POLY.test(String(p.n).split(" ").pop()) || x < 0.05 ? "s" : x < 0.78 ? "b" : "w";
};
// a recruit with no school yet stands in front of plain sky blue
const fteam = (t) => (t != null && t >= 0 && T[t] ? T[t] : { c1: "#4a5563", c2: "#6db4dd" });
// a brighter relative of a school color, for backdrops
const FCOAL = "#3d4350"; // behind gold and black schools, with rays in their gold
const fvivid = (c) => {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
    a = Math.max(...v),
    b = Math.min(...v),
    d = a - b,
    l = (a + b) / 2;
  if (d < 0.08) return l < 0.5 ? "#4d79b8" : "#7fa6c9";
  let h = a === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : a === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4;
  if (l >= 0.42 && h >= 0.6 && h < 1.3) return FCOAL;
  const warm = l >= 0.42 && h < 0.6,
    S = warm ? 1 : Math.min(0.8, d / (1 - Math.abs(2 * l - 1)) + 0.05),
    L = l < 0.42 ? 0.5 : 0.61;
  // reds and oranges lift toward gold, so the jersey still stands clear
  if (warm) h = 0.74;
  const C = (1 - Math.abs(2 * L - 1)) * S,
    x = C * (1 - Math.abs((h % 2) - 1)),
    m = L - C / 2,
    q = [[C, x, 0], [x, C, 0], [0, C, x], [0, x, C], [x, 0, C], [C, 0, x]][Math.floor(h) % 6];
  return "#" + q.map((n) => Math.round((n + m) * 255).toString(16).padStart(2, "0")).join("");
};
// colors for one school: jersey, trim, number and a backdrop that never swallows the jersey
const fcolors = (t) => {
  const c = fteam(t),
    c1 = c.c1,
    c2 = cr(c.c1, c.c2) < 1.5 ? (lum(c.c1) > 0.3 ? "#1b1d22" : "#ffffff") : c.c2,
    nf = cr(c1, "#ffffff") >= 2.4 ? "#ffffff" : cr(c1, c2) >= 3 ? c2 : "#15171a",
    ne = nf === "#ffffff" ? (c2 === "#ffffff" || c2 === "#FFFFFF" ? fmix(c1, "#000000", 0.45) : c2) : nf === c2 ? "#ffffff" : c2;
  const v2 = [1, 3, 5].map((i) => parseInt(c.c2.slice(i, i + 2), 16)),
    // white, cream, silver and black make dull backdrops; a true color never does
    neutral = lum(c.c2) < 0.02 || Math.max(...v2) - Math.min(...v2) < 50,
    // a loud backdrop: the second color, or a lifted tint of the first when the second is white or black
    bg = neutral ? fvivid(c1) : c.c2;
  return { c1, c2, nf, ne, bg, cut: t != null && t >= 0 ? Math.floor(fr(t, 77) * 3) : 0 };
};
const fbackdrop = (k, v) => {
  const a = k.bg === FCOAL ? fmix(k.bg, k.c1, 0.5) : fmix(k.bg, "#ffffff", 0.34),
    b = fmix(k.bg, "#0a0c14", 0.24),
    L = [
      `<path d="M0 200L200 40V104L64 200ZM0 96L120 0H176L0 141Z" fill="${a}"/><path d="M96 200L200 118V200Z" fill="${b}"/>`,
      `<path d="M100 96L-20 40V-20H40ZM100 96L84 -20H150ZM100 96L220 10V72ZM100 96L220 120V190ZM100 96L-20 96V160Z" fill="${a}"/>`,
      `<path d="M200 200L0 40V104L136 200ZM200 96L80 0H24L200 141Z" fill="${a}"/><path d="M104 200L0 118V200Z" fill="${b}"/>`,
      `<circle cx="100" cy="88" r="84" fill="${a}"/><circle cx="100" cy="88" r="66" fill="${k.bg}"/>`,
    ][v];
  let dots = "";
  for (let r = 0; r < (fsm ? 0 : 5); r++) for (let i = 0; i < 9 - r; i++) dots += `M${f1((v % 2 ? 200 - i * 11 - (r % 2) * 5.5 : i * 11 + (r % 2) * 5.5) + (v % 2 ? -5 : 5))} ${6 + r * 10}h0`;
  return `<rect width="200" height="200" fill="${k.bg}"/>${L}` + (fsm ? "" : `<path d="${dots}" stroke="${b}" stroke-width="4.600" stroke-linecap="round" opacity=".5"/>`);
};
const fskinOf = (race, s) => fpick(fr(s, 10), FSKIN[race]);
const FMOOD = {
  calm: { lid: 0.42, brow: 0.4, corner: 0.4 },
  focus: { lid: 0.62, brow: 2.4, corner: -0.8, up: 1.4 },
  game: { lid: 0.56, brow: 3.4, corner: -1.6, up: 2.2, mw: 1.04 },
  smirk: { lid: 0.56, brow: 1, corner: 1.4, skew: 1.6, cock: 2.4 },
  smile: { lid: 0.5, brow: -0.6, corner: 3, mw: 1.1 },
  grin: { lid: 0.56, brow: -0.6, corner: 3.6, mw: 1.18, open: 5 },
  laugh: { lid: 0.62, brow: -1, corner: 4, mw: 1.22, open: 8, up: -1.5 },
  shout: { lid: 0.42, brow: 3.6, corner: -0.4, mw: 1.04, open: 8, clench: 1, up: 2.2 },
  proud: { lid: 0.6, brow: -0.4, corner: 0.6, up: -1.8 },
  brow: { lid: 0.44, brow: 0.8, corner: -0.4, cock: 3.4 },
};
// a recruit or a first-year player
const frosh = (p) => p.y === 0 || (p.y == null && p.s != null);
// stars get the sunburst behind them
const fstar = (p) => p.s === 5 || p.o >= 88;
// every trait of one player, each from its own draw
const ftraits = (p, t) => {
  const s = fseed(p),
    race = frace(p),
    r = (k) => fr(s, k),
    b = pbuild(p),
    skin = fskinOf(race, s),
    fair = race === "w",
    hair = fwt(r(11), FHAIR[race]),
    mood = fwt(r(12), { calm: 16, focus: 16, game: 13, smirk: 11, smile: 13, grin: 12, laugh: 5, shout: 5, proud: 8, brow: 7 }),
    side = r(13) < 0.5 ? -1 : 1,
    yaw = side * [6, 14, 21, 28, 34][Math.floor(r(14) * 5)],
    dark = fpick(r(15), ["#1d1412", "#241815", "#2c1c16", "#19120f"]),
    hc = race === "w" ? fpick(r(15), ["#2b1c14", "#4a2e1b", "#6b4426", "#8d5f33", "#c98f4c", "#e2b269", "#a4502a", "#3a2417", "#7a5230"]) : race === "s" ? fpick(r(15), ["#1d1412", "#241712", "#2f1d14", "#4b2d18"]) : r(16) < 0.045 && hair !== "flat" ? fpick(r(17), ["#b98a3e", "#8c4a22"]) : dark,
    tips = /twists|dreads|locs|locsup|wild/.test(hair) && race === "b" && r(18) < 0.38 ? fpick(r(19), ["#c58a35", "#a5622a", "#d9b169", "#8a4a26"]) : null,
    // a first-year man is nearly always clean; what he grows after that is his
    fresh = frosh(p),
    beard = fresh ? (r(51) < 0.16 || hair === "flow" ? fpick(r(52), ["stubble", "stubble", "mous"]) : "") : hair === "flow" ? fwt(r(20), { stubble: 8, goatee: 3, mous: 2 }) : race === "w" ? fwt(r(20), { "": 56, stubble: 22, short: 3, mous: 9, goatee: 8, strap: 1 }) : fwt(r(20), { "": 40, stubble: 14, goatee: 18, strap: 6, mous: 12, tuft: 9, short: 4 }),
    acc = fwt(r(21), { "": 52, bar: 16, smear: 9, tri: 4, war: 6, strip: 7, glass: 3 }),
    heavy = b.big ? 1 : b.v > 0.55 ? 0.5 : b.w < 74 ? -0.4 : 0,
    pose = fwt(r(22), { stand: 60, ball: p.p === 4 || p.p === 5 ? 3 : 22, folded: p.p === 4 || p.p === 5 ? 6 : 14 });
  return {
    s,
    race,
    skin,
    fair,
    hair,
    hc,
    tips,
    beard,
    mood,
    yaw,
    pitch: fpick(r(23), [-9, -4, 0, 4, 8]),
    roll: fpick(r(24), [-7, -3, 0, 3, 7]),
    wide: 0.99 + r(25) * 0.09 + heavy * 0.045,
    jaw: 24.5 + r(26) * 4 + heavy * 2.6,
    chin: 6.5 + r(27) * 6 + heavy * 1.4,
    cheek: 27.6 + r(28) * 2.4 + heavy * 0.6,
    long: r(29) * 5 - 1.5,
    lean: r(30) < 0.55 - heavy * 0.3,
    eye: 0.93 + r(31) * 0.22,
    tilt: r(32) * 2 - 0.4,
    bw: 2.6 + r(33) * 2,
    nose: (fair ? 6.6 : 7.8) + r(34) * 2.8,
    mouth: 9 + r(35) * 3,
    lip: fair ? 0.56 + r(36) * 0.24 : 0.92 + r(36) * 0.36,
    iris: fair ? fpick(r(37), ["#3f6f8f", "#4c6b45", "#5a3a22", "#3d271a", "#5f8aa6"]) : fpick(r(37), ["#2a1610", "#34190f", "#3f2415", "#241310"]),
    line: fwt(r(38), race === "b" ? { edge: 74, soft: 14, low: 8, high: 4 } : { soft: 60, low: 22, edge: 8, high: 10 }),
    slit: r(39) < 0.08,
    stud: r(40) < 0.24,
    band: r(41) < 0.15 && !/flat|hawk/.test(hair) ? fwt(r(42), { a: 4, b: 4, w: 2 }) : "",
    acc,
    guard: r(43) < 0.2 ? 1 : 0,
    pose,
    turn: side * (0.3 + r(44) * 0.7),
    tiltB: fpick(r(45), [-4, -2, 0, 2, 4]),
    bg: Math.floor(r(46) * 4),
    sleeve: fwt(r(47), { 0: 62, 1: 12, "-1": 12, 2: 14 }) * 1,
    sleevec: r(48) < 0.5 ? "#15171b" : "#f4f5f3",
    glove: r(49) < 0.5,
    capTail: r(50) < 0.35,
    b,
    no: pnum(p),
  };
};
// puts a head on a body, with a white cut-out edge around the whole figure
const fput = (H, B, k, neck, o, s, bg) => {
  const edge = [...B.fills, ...H.fills, neck.d].join("");
  const ln = H.lines.map(([d, w]) => `<path d="${d}" stroke-width="${f1(w * o.s + 10)}"/>`).join("");
  const view = fsm ? "27 4 146 146" : "0 0 200 200";
  return `<svg class="face" width="${s}" height="${s}" viewBox="${view}" aria-hidden="true">${bg}<g fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="${edge}"/>${ln ? `<g fill="none">${ln}</g>` : ""}</g>${H.rim}${H.back}${neck.s}${B.s}${H.front}</svg>`;
};
const fneck = (H, b, o, collarY, fl = 9) => {
  const { nk, cx } = b,
    c = H.chin,
    t = H.nape,
    tw = Math.min(nk, 27) * 0.92,
    d = `M${f1(t[0] - tw)} ${f1(t[1] - 14)}Q${f1(cx - nk)} ${f1(c[1] + 4)} ${f1(cx - nk - fl)} ${f1(collarY - 3)}Q${f1(cx)} ${f1(collarY + 34)} ${f1(cx + nk + fl)} ${f1(collarY - 3)}Q${f1(cx + nk)} ${f1(c[1] + 4)} ${f1(t[0] + tw)} ${f1(t[1] - 14)}Z`,
    id = "f" + ++fid;
  return {
    d,
    s: `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${o.skin}"/><g clip-path="url(#${id})"><path d="M${f1(t[0] - 60)} ${f1(t[1] - 40)}H${f1(t[0] + 70)}V${f1(collarY + 40)}H${f1(cx + nk * 0.55)}Q${f1(cx + nk * 0.5)} ${f1(c[1] + 12)} ${f1(c[0] + 6)} ${f1(c[1] + 11)}Q${f1(c[0] - 14)} ${f1(c[1] + 9)} ${f1(t[0] - nk - 8)} ${f1(t[1] - 2)}Z" fill="${H.sh2}"/><path d="M${f1(cx - nk * 0.75)} ${f1(collarY - 8)}L${f1(cx + b.look * 3 - 4)} ${f1(collarY + 10)}" fill="none" stroke="${H.sh}" stroke-width="3" stroke-linecap="round"/></g><path d="${d}" fill="none" stroke="${H.ink}" stroke-width="2.600"/>`,
  };
};
const drawnFace = (p, t, s, cap) => {
  const o = { ...ftraits(p, t), ...cap },
    k = fcolors(t),
    b = { w: o.b.w, nk: o.b.nk, cx: 100, turn: o.turn, tilt: o.tiltB, look: o.yaw / 34 },
    big = o.b.w > 100,
    hs = big ? 1.04 : 1.06;
  const H = fhead({
    ...o,
    seed: o.s,
    s: hs,
    x: 100 - o.yaw * 0.12,
    y: big ? 74 : 71,
    ex: FMOOD[o.mood],
    gaze: o.yaw > 0 ? -0.5 : 0.5,
    brow: o.fair ? fmix(o.hc, "#1a0e08", 0.35) : fmix(o.hc, "#0f0808", 0.4),
    black: /^(bar|smear|tri|war)$/.test(o.acc) ? o.acc : "",
    strip: o.acc === "strip",
    glass: o.acc === "glass" ? (o.eye > 1 ? "round" : "sq") : "",
    band: o.band ? { a: k.c1, b: k.c2, w: "#f6f6f4" }[o.band] : "",
    guard: o.guard ? k.c2 : null,
    c1: k.c1,
    c2: k.c2,
  });
  const nk = fneck(H, b, o, 136);
  const B = fjersey(b, { ...k, ink: H.ink, sk: o.skin, sh: H.sh, sh2: H.sh2 }, o.no, o.pose, { sleeve: o.sleeve, sc: o.sleevec, glove: o.glove ? k.c2 : null });
  let bg = fbackdrop(k, fstar(p) ? 1 : o.bg);
  // the cap flies in from above the frame, so the rays are the only part held inside it
  if (o.drop) bg = `<svg width="200" height="200" style="overflow:hidden">${bg}</svg>`;
  return fput(H, B, k, nk, { s: hs }, s, bg);
};
const drawnCoach = (c, t, s) => {
  const q = fseed(c),
    lk = c.lk || {},
    r = (k) => fr(q, k),
    k = fcolors(t),
    age = c.age || 45,
    race = lk.sk ? lk.sk[0] : POLY.test(String(c.n).split(" ").pop()) ? "s" : r(9) < 0.44 ? "b" : r(9) < 0.96 ? "w" : "s",
    fair = race === "w",
    skin = lk.sk ? FSKIN[race][lk.sk[1]] : fskinOf(race, q),
    side = r(13) < 0.5 ? -1 : 1,
    yaw = side * [8, 16, 24, 31][Math.floor(r(14) * 4)],
    grey = age < 42 ? 0 : cl((age - 41) / 22 + (r(16) - 0.5) * 0.5, 0, 1),
    base = fair ? fpick(r(15), ["#3a2417", "#5b3a22", "#7a5230", "#2b1c14", "#b08347", "#8a4526"]) : "#1f1613",
    hc = fmix(base, fair ? "#e6e1dc" : "#cbc8c6", grey > 0.75 ? 0.92 : grey > 0.45 ? 0.62 : grey > 0.2 ? 0.3 : 0),
    bald = r(17) < (age - 36) / 60,
    hair = lk.hair ? lk.hair : bald ? (fair ? "ring" : fpick(r(18), ["bald", "ring", "bald"])) : fair ? fwt(r(18), { side: 9, crew: 9, crop: age < 48 ? 6 : 1, buzz: 4, tuft: age < 45 ? 4 : 0 }) : race === "s" ? fwt(r(18), { buzz: 4, side: 5, crew: 5 }) : fwt(r(18), { buzz: 8, waves: 7, rows: age < 38 ? 1 : 0, bald: 4 }),
    hat = lk.hat != null ? lk.hat : fwt(r(19), { "": 46, ball: 34, visor: 20 }),
    fat = cl(r(20) * 1.3 - 0.35 + (age - 45) / 90, 0, 1),
    wd = 72 + fat * 22 + r(21) * 6,
    b = { w: wd, nk: 20 + fat * 9, cx: 100, turn: 0, tilt: fpick(r(22), [-3, 0, 3]), look: yaw / 34 },
    mood = fwt(r(12), { calm: 18, focus: 16, game: 10, smirk: 12, smile: 14, grin: 9, proud: 8, brow: 9, shout: 6 });
  const H = fhead({
    seed: q,
    s: 1.05,
    x: 100 - yaw * 0.12,
    y: 71,
    yaw,
    pitch: fpick(r(23), [-6, -2, 2, 6]),
    roll: fpick(r(24), [-5, -2, 0, 2, 5]),
    skin,
    fair,
    hair: hat && /side|crop|tuft|crew/.test(hair) ? "crew" : hair,
    hc,
    beard: lk.beard != null ? lk.beard : fwt(r(25), fair ? { "": 46, stubble: 18, full: 16, goatee: 12, mous: 12 } : { "": 26, goatee: 26, full: 20, mous: 16, stubble: 10 }),
    ex: FMOOD[mood],
    wide: 0.98 + fat * 0.09 + r(26) * 0.05,
    jaw: 24 + fat * 5.5 + r(27) * 3,
    chin: 8.5 + r(28) * 5 + fat * 2,
    cheek: 28 + fat * 2,
    long: r(29) * 4.5 - 1.5,
    lean: r(30) < 0.6 - fat * 0.6,
    eye: 0.8 + r(31) * 0.16,
    tilt: r(32) * 1.4 - 0.8,
    bw: 2.6 + r(33) * 2,
    nose: (fair ? 7.4 : 8.2) + r(34) * 3,
    mouth: 9.5 + r(35) * 2.6,
    lip: fair ? 0.5 + r(36) * 0.24 : 0.84 + r(36) * 0.3,
    iris: fair ? fpick(r(37), ["#3f6f8f", "#4c6b45", "#5a3a22", "#3d271a"]) : "#2a1610",
    line: fair ? fpick(r(38), ["soft", "high", "high"]) : fpick(r(38), ["soft", "edge", "high"]),
    old: age > 53 ? 2 : age > 41 ? 1 : 0,
    gaze: yaw > 0 ? -0.5 : 0.5,
    brow: fmix(fmix(hc, base, 0.55), "#120a08", 0.2),
    hat,
    glass: lk.glass != null ? lk.glass : r(40) < 0.3 ? (r(41) < 0.4 ? "round" : "sq") : "",
    shade: r(42) < 0.35,
    headset: r(43) < 0.4,
    c1: r(44) < 0.7 ? k.c1 : "#f3f4f2",
    c2: r(44) < 0.7 ? k.c2 : k.c1,
  });
  const nk = fneck(H, b, { skin }, 132, -1);
  const B = fpolo(b, { ...k, ink: H.ink, sk: skin, sh: H.sh, sh2: H.sh2, cutc: lk.top ? lk.top : fwt(r(45), { polo: 40, zip: 28, jacket: 16, hood: 12 }) }, fwt(r(46), { main: 60, white: 20, alt: 12, gray: 8 }), r(47) < 0.42 ? "folded" : "stand");
  return fput(H, B, k, nk, { s: 1.05 }, s, fbackdrop(k, Math.floor(r(48) * 4)));
};

/* ---------- the calls the rest of the game uses ---------- */
// Each picture is drawn once, kept as an image and reused. A tile still off the screen waits as an empty box
// in its backdrop color until it comes near, so a long roster opens as fast as a short one.
const FPIC = new Map(),
  FLATE = new Map(),
  FBOX = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const fdraw = (k, d) => {
  let u = FPIC.get(k);
  if (u) return u;
  fid = 0;
  fsm = d.sm;
  u = "data:image/svg+xml," + d.f(d.p, d.t, 240).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23");
  fsm = false;
  if (FPIC.size > 700) FPIC.delete(FPIC.keys().next().value);
  FPIC.set(k, u);
  return u;
};
const fshow = (e) => {
  const d = FLATE.get(e.dataset.fk);
  if (d) e.src = fdraw(e.dataset.fk, d);
  e.removeAttribute("data-fk");
};
const fpic = (f, p, t, s, k) => {
  const d = { f, p, t, sm: s < 72 };
  k = [k, String(p.n).replace(/[&"<]/g, ""), t == null || t < 0 ? "" : t + T[t].c1 + T[t].c2, d.sm ? 1 : 0].join("|");
  const now = FPIC.get(k) || (s >= 200 || typeof IntersectionObserver === "undefined" ? fdraw(k, d) : "");
  if (now) return `<img class="face" width="${s}" height="${s}" src="${now}" alt="" decoding="async">`;
  if (FLATE.size > 1500) FLATE.clear();
  FLATE.set(k, d);
  return `<img class="face" width="${s}" height="${s}" src="${FBOX}" alt="" decoding="async" style="background:${fcolors(t).bg}" data-fk="${k}">`;
};
if (typeof IntersectionObserver !== "undefined") {
  const io = new IntersectionObserver(
      (L) =>
        L.forEach((x) => {
          if (!x.isIntersecting) return;
          io.unobserve(x.target);
          fshow(x.target);
        }),
      { rootMargin: "500px 0px" },
    ),
    idle = self.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 6 }), 60));
  let busy = 0;
  // the rest of the page fills in while nothing else is going on
  const rest = (d) => {
    let e;
    while (d.timeRemaining() > 4 && (e = document.querySelector("img[data-fk]"))) {
      io.unobserve(e);
      fshow(e);
    }
    busy = document.querySelector("img[data-fk]") ? idle(rest) || 1 : 0;
  };
  new MutationObserver(() => {
    const L = document.querySelectorAll("img[data-fk]");
    if (!L.length) return;
    // what is on screen is drawn before the browser paints, so nothing flashes
    const h = innerHeight,
      on = [...L].map((e) => e.getBoundingClientRect()).map((r) => r.height && r.bottom > 0 && r.top < h);
    L.forEach((e, i) => (on[i] ? fshow(e) : io.observe(e)));
    if (!busy) busy = idle(rest) || 1;
  }).observe(document.documentElement, { childList: true, subtree: true });
}
const fkey = (p) => [fseed(p), p.p, p.a, pnum(p), frosh(p) ? 0 : 1, fstar(p) ? 1 : 0].join();
const face = (p, t, s = 44) => fpic(drawnFace, p, t, s, fkey(p));
const coachFace = (c, t, s = 64) => fpic(drawnCoach, c, t, s, "c" + fseed(c) + "," + c.age + (c.lk ? JSON.stringify(c.lk).replace(/"/g, "") : ""));
// The moment a recruit picks a school: him in its cap. The cap is its own group (.sh-onhd) so it can drop onto his head.
const capFace = (p, t, s = 400) => {
  const h = ftraits(p, t).hair;
  return drawnFace(p, t, s, { hat: "ball", drop: 1, band: "", roll: 0, pitch: 0, hair: /locs$|dreads|braids|flow|wild|mullet/.test(h) ? h : frace(p) === "b" ? "buzz" : "crew" });
};
