// Show: short full-screen graphics for the big moments (final scores, five-star commitments, signing day, trophies, the season card, coach levels).
// Nothing here changes the game. render() calls showNow(), which compares the save with G.sh_s ("already shown") and draws at most one graphic per step.
// Any tap, Escape, Enter or Space puts it away. G.sh_on = 0 turns all of it off. window.SH_OFF = 1 does the same for test scripts.
const SH = {
  up: null, // the graphic on screen now
  wait: () => !!document.getElementById("arc"), // a playable moment (arcade.js) has the screen
  MS: [1, 10, 25, 50, 75, 100, 125, 150, 200, 250, 300, 350, 400],
};

/* ---------- colors: every pair of schools has to read, whatever they wear ---------- */
const shDist = (a, b) => {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
    [x, y] = [p(a), p(b)];
  return Math.sqrt(2 * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + 3 * (x[2] - y[2]) ** 2);
};
// {bg, ink, ac: second color that can be read on bg, de: second color for shapes, dk: a quiet shade of bg for pattern, sn: the sunburst}
const shPal = (bg, c2) => {
  const ink = onT(bg),
    ac = cr(bg, c2) >= 3 ? c2 : ink === "#ffffff" ? (cr(bg, "#ffc72c") >= 3 ? "#ffc72c" : "#ffffff") : "#15171a";
  const de = cr(bg, c2) >= 1.55 ? c2 : ac;
  return { bg, ink, ac, oa: onT(ac), dk: lum(bg) < 0.02 ? mixC(bg, "#ffffff", 0.08) : mixC(bg, "#000000", ink === "#ffffff" ? 0.18 : 0.08), de, sn: gray(bg) || lum(bg) < 0.012 ? mixC(bg, de, 0.42) : mixC(bg, "#ffffff", ink === "#ffffff" ? 0.24 : 0.36) };
};
const shT = (i) => shPal(T[i].c1, T[i].c2);
// The other school's slab: its own color, or its second one, or plain light or dark when both sit too close to ours.
const shVs = (i, o) => {
  const a = T[i].c1,
    t = T[o],
    ok = (c) => shDist(a, c) > 115;
  const bg = ok(t.c1) ? t.c1 : ok(t.c2) ? t.c2 : lum(a) > 0.2 ? "#1b1f26" : "#eceff2";
  return shPal(bg, bg === t.c1 ? t.c2 : t.c1);
};
const shVar = (p, k = "") => `--b${k}:${p.bg};--i${k}:${p.ink};--a${k}:${p.ac};--oa${k}:${p.oa};--k${k}:${p.dk};--s${k}:${p.sn};--d${k}:${p.de};`;

/* ---------- drawings ---------- */
// A ball cap in the 100-wide box a portrait uses, so it can sit on a table or on his head.
const shCap = (t) => {
  const c = T[t].c1,
    c2 = cr(c, T[t].c2) > 1.6 ? T[t].c2 : onT(c),
    a = T[t].a;
  return `<path d="M29 27C27 10 36 1.500 50 1.500S73 10 71 27Q50 20 29 27Z" fill="${c}"/><path d="M29 27C27 10 36 1.500 50 1.500Q37 7 36.500 24.500Q32 25.500 29 27Z" fill="${mixC(c, "#000000", 0.28)}"/><path d="M50 1.500S73 10 71 27Q67.500 25.500 63.500 24.500Q63 7 50 1.500Z" fill="${mixC(c, "#ffffff", 0.16)}"/><path d="M47.500 1.800h5a2.500 1.300 0 0 0-5 0Z" fill="${c2}"/><path d="M28.500 27.500Q50 18.500 71.500 27.500Q75 31 74 34Q63 27.500 50 27.500T26 34Q25 31 28.500 27.500Z" fill="${c2}"/><path d="M26 34Q37 27.500 50 27.500T74 34Q62 30 50 30T26 34Z" fill="${mixC(c2, "#000000", 0.4)}"/><text x="50" y="18.500" text-anchor="middle" class="shx" font-size="${a.length > 4 ? 7 : a.length > 3 ? 8.5 : 10}" fill="${onT(c)}">${a}</text>`;
};
const SHSTAR = "M50 3 62.500 36.500 98 38 70 60 80 95 50 74.500 20 95 30 60 2 38 37.500 36.500Z";
const shStar = (c, d) =>
  `<svg viewBox="0 0 100 98" class="sh-star" style="--w:${d}s" aria-hidden="true"><path d="${SHSTAR}" fill="${c}"/><path d="M50 3V53L37.500 36.500ZM98 38 50 53 70 60ZM80 95 50 53V74.500ZM20 95 50 53 30 60ZM2 38 50 53 37.500 36.500Z" fill="#000" opacity=".16"/></svg>`;
const SHGD = ["#fff0b8", "#f5c33b", "#d29a1c", "#96650c"], // gold, light to dark
  SHSV = ["#ffffff", "#d3dae1", "#a2adb8", "#69747f"]; // silver
// The national trophy, made up for this game: a gold stadium held up by five columns, with the champion's flags on the rim.
const shCup = (t) => {
  const c = T[t].c1,
    c2 = cr(c, T[t].c2) > 1.5 ? T[t].c2 : onT(c),
    [a, b, d, e] = SHGD,
    X = (k, r) => 120 + Math.sin(((k - 5) / 10) * Math.PI) * r;
  const side = [...Array(10)]
      .map(
        (_, k) =>
          `<path d="M${X(k, 104).toFixed(1)} ${(66 + Math.cos(((k - 5) / 10) * Math.PI) * 25).toFixed(1)}L${X(k + 1, 104).toFixed(1)} ${(66 + Math.cos(((k - 4) / 10) * Math.PI) * 25).toFixed(1)}L${X(k + 1, 46).toFixed(1)} ${(140 + Math.cos(((k - 4) / 10) * Math.PI) * 12).toFixed(1)}L${X(k, 46).toFixed(1)} ${(140 + Math.cos(((k - 5) / 10) * Math.PI) * 12).toFixed(1)}Z" fill="${[d, b, a, b, b, d, d, e, d, e][k]}"/>`,
      )
      .join(""),
    arch = [1, 2, 3, 4, 5, 6, 7, 8]
      .map((k) => {
        const x = (X(k, 84) + X(k + 1, 84)) / 2,
          y = 94 + Math.cos(((k - 4.5) / 10) * Math.PI) * 18;
        return `<path d="M${(x - 4).toFixed(1)} ${(y + 13).toFixed(1)}v-11a4 4.500 0 0 1 8 0v11Z" fill="${e}" opacity=".85"/>`;
      })
      .join(""),
    flag = [
      [28, 50, 1],
      [66, 36, 0],
      [120, 30, 1],
      [174, 36, 0],
      [212, 50, 1],
    ]
      .map(([x, y, k]) => `<path d="M${x} ${y + 8}V${y - 28}" stroke="${e}" stroke-width="2.500"/><path d="M${x} ${y - 28}l22 6.500-22 7.500Z" fill="${k ? c : c2}" stroke="#fff" stroke-width="1"/>`)
      .join("");
  return `<svg viewBox="0 0 240 300" class="sh-cup" aria-hidden="true">${flag}<ellipse cx="120" cy="64" rx="106" ry="29" fill="${b}"/><ellipse cx="120" cy="63" rx="98" ry="25" fill="${e}"/><ellipse cx="120" cy="66" rx="88" ry="21" fill="${d}"/><ellipse cx="120" cy="69" rx="76" ry="17" fill="${b}"/><ellipse cx="120" cy="72" rx="63" ry="13" fill="${e}"/><ellipse cx="120" cy="74" rx="54" ry="10.500" fill="#2f8a45"/><path d="M92 65.500v17M106 64v20M120 63.500v21M134 64v20M148 65.500v17" stroke="#e8f5ea" stroke-width="1.300"/>${side}${arch}<path d="M14 66a106 29 0 0 0 212 0v6a106 29 0 0 1-212 0Z" fill="${a}"/><ellipse cx="120" cy="146" rx="50" ry="11" fill="${d}"/><path d="M74 148h9l13 74h-9ZM98 153h9l3 70h-9ZM116 154h9v70h-9ZM134 153h9l-4 70h-9ZM158 148h9l-14 74h-9Z" fill="${b}"/><path d="M74 148h4l13 74h-4ZM98 153h4l3 70h-4ZM116 154h4v70h-4ZM134 153h4l-4 70h-4ZM158 148h4l-14 74h-4Z" fill="${a}"/><path d="M72 220h96l5 10H67Z" fill="${a}"/><path d="M67 230h106v8H67Z" fill="${d}"/><path d="M56 238h128l5 9H51Z" fill="#3b2a20"/><path d="M51 247h138v25H51Z" fill="#241812"/><path d="M42 272h156l6 9H36Z" fill="#3b2a20"/><path d="M36 281h168v17H36Z" fill="#17100c"/><path d="M78 251h84v17H78Z" fill="${b}"/><text x="120" y="264" text-anchor="middle" class="shx" font-size="13" fill="#2a1c05">${G.y}</text></svg>`;
};
// The conference trophy: a steel pennant on a wooden block, league letters cut in.
const shPen = (ab, t) => {
  const [a, b, d, e] = SHSV,
    c = T[t].c1;
  return `<svg viewBox="0 0 240 260" class="sh-cup" aria-hidden="true"><path d="M50 14h11v190H50Z" fill="${d}"/><path d="M50 14h5v190h-5Z" fill="${a}"/><path d="M55.500 0 65 10 55.500 20 46 10Z" fill="${SHGD[1]}"/><path d="M55.500 0 65 10H46Z" fill="${SHGD[0]}"/><path d="M61 30 226 84 61 138Z" fill="${b}"/><path d="M61 30 226 84H61Z" fill="${a}"/><path d="M61 30 226 84 61 138V126L190 84 61 42Z" fill="${d}"/><path d="M61 126 190 84l36 0L61 138Z" fill="${e}"/><path d="M61 42h12v84H61Z" fill="${c}"/><text x="${ab.length > 4 ? 78 : 82}" y="${ab.length > 6 ? 90 : 95}" class="shx" font-size="${Math.min(34, 180 / ab.length)}" fill="#232a32">${ab}</text><path d="M30 204h180l8 12H22Z" fill="#7c5236"/><path d="M22 216h196v30H22Z" fill="#553420"/><path d="M14 246h212v12H14Z" fill="#33200f"/><path d="M84 221h72v20H84Z" fill="${SHGD[1]}"/><text x="120" y="236" text-anchor="middle" class="shx" font-size="15" fill="#2a1c05">${G.y}</text></svg>`;
};
// Bowl win: an actual bowl.
const shBowl = () => {
  const [a, b, d, e] = SHSV;
  return `<svg viewBox="0 0 200 170" class="sh-cup" aria-hidden="true"><path d="M30 44C-6 40 2 92 46 92M170 44c36-4 28 48-16 48" fill="none" stroke="${d}" stroke-width="9"/><path d="M22 36h156c0 62-30 88-78 88S22 98 22 36Z" fill="${b}"/><path d="M22 36h40c0 50 12 78 38 88C52 124 22 98 22 36Z" fill="${a}"/><path d="M138 36h40c0 62-30 88-78 88 26-10 38-38 38-88Z" fill="${d}"/><ellipse cx="100" cy="36" rx="78" ry="15" fill="${e}"/><ellipse cx="100" cy="34" rx="78" ry="13" fill="${a}"/><ellipse cx="100" cy="36" rx="68" ry="9.500" fill="${e}"/><path d="M88 122h24l6 18H82Z" fill="${d}"/><path d="M62 140h76v10H62Z" fill="${b}"/><path d="M52 150h96v18H52Z" fill="#33200f"/></svg>`;
};
// The ten rivalry prizes from the matchup page, in the same order as TRO in ui.js.
const SHRV = [
  `<path d="M38 22a12 12 0 0 1 24 0" fill="none" stroke="#2b3038" stroke-width="4"/><path d="M34 24h32l6 9H28Z" fill="#59626d"/><path d="M32 33h36v40H32Z" fill="#ffd65c"/><path d="M50 40c9 11 10 17 7 24H43c-3-7-2-13 7-24Z" fill="#e2701d"/><path d="M32 33h5v40h-5ZM63 33h5v40h-5ZM26 73h48v13H26Z" fill="#39414b"/>`,
  `<path d="M26 40C26 8 74 8 74 40" fill="none" stroke="#737d88" stroke-width="4"/><path d="M18 40h64c6 26-8 44-32 44S12 66 18 40Z" fill="#363d46"/><path d="M18 40h16c-4 24 4 40 16 44C26 84 12 66 18 40Z" fill="#59626d"/><path d="M14 35h72v8H14Z" fill="#737d88"/><path d="M30 82l-5 11h7l6-9M70 82l5 11h-7l-6-9" fill="#232830"/>`,
  `<path d="M44 8h12v12H44Z" fill="#8a5a12"/><path d="M50 16c22 0 20 34 32 52H18c12-18 10-52 32-52Z" fill="#f0b93a"/><path d="M50 16c-22 0-20 34-32 52h18c2-22 2-44 14-52Z" fill="#ffe08c"/><path d="M14 68h72v9H14Z" fill="#b87d17"/><circle cx="50" cy="83" r="8" fill="#7b5410"/>`,
  `<path d="M12 18h11v72H12ZM77 18h11v72H77Z" fill="#8c4a2c"/><path d="M9 12h17v8H9ZM74 12h17v8H74Z" fill="#c9764c"/><path d="M23 34 77 60v9L23 43ZM23 60 77 34v9L23 69Z" fill="#fff"/><path d="M23 28h54v7H23ZM23 72h54v7H23Z" fill="#e9502f"/>`,
  `<path d="M10 74 20 40 44 24 74 30 91 58 84 80 30 86Z" fill="#8b95a0"/><path d="M20 40 44 24 74 30 52 46Z" fill="#c8d0d8"/><path d="M10 74 20 40 52 46 40 70 30 86Z" fill="#a9b3bd"/><path d="M52 46 74 30 91 58 62 66Z" fill="#747e89"/><path d="M4 86h92v7H4Z" fill="#3f86b8"/>`,
  `<path d="M6 30 58 62M22 18 56 58" stroke="#94623a" stroke-width="6" stroke-linecap="round"/><path d="M50 50h34v8H56Z" fill="#94623a"/><path d="M44 58 88 78 52 88Q40 76 44 58Z" fill="#d9793f"/><path d="M44 58 88 78 58 74Z" fill="#f5a771"/><circle cx="84" cy="54" r="9" fill="none" stroke="#5b6570" stroke-width="5"/>`,
  `<path d="M30 12h30v38c12 6 28 8 30 24H30Z" fill="#a8703f"/><path d="M30 12h13v62H30Z" fill="#c98f5a"/><path d="M28 74h64v11H28Z" fill="#5d3718"/><path d="M27 10h36v9H27Z" fill="#7d4e26"/><path d="M47 28h13M47 37h13M49 46h12" stroke="#5d3718" stroke-width="3"/>`,
  `<circle cx="50" cy="50" r="37" fill="none" stroke="#8a5a33" stroke-width="9" stroke-dasharray="188 45"/><path d="M50 50V14M50 50 81 32M50 50l31 18M50 50v36M50 50 19 68M50 50 19 32" stroke="#b67c4b" stroke-width="6"/><circle cx="50" cy="50" r="10" fill="#5d3718"/><circle cx="50" cy="50" r="4" fill="#d5dbe1"/>`,
  `<path d="M44 58h11v34H44Z" fill="#8a5a33"/><path d="M14 58V38a18 18 0 0 1 18-18h42a14 18 0 0 1 14 18v20Z" fill="#7d8894"/><path d="M14 58V38a18 18 0 0 1 36 0v20Z" fill="#b9c3cc"/><path d="M20 58V39a12 12 0 0 1 24 0v19Z" fill="#454e58"/><path d="M66 40V12h16v10H71v18Z" fill="#e23b2e"/>`,
  `<path d="M34 8h32v7H34Z" fill="#6b4323"/><path d="M46 14h8v40h-8Z" fill="#94623a"/><path d="M28 50h44v22Q68 88 50 95 32 88 28 72Z" fill="#c3ccd4"/><path d="M28 50h22v45Q32 88 28 72Z" fill="#eef2f5"/><path d="M28 50h44v6H28Z" fill="#808b96"/>`,
];
const shRiv = (o) => `<svg viewBox="0 0 100 100" class="sh-cup" aria-hidden="true">${SHRV[(G.u + o) % 10]}</svg>`;
const shPhoto = (html, x = "") => `<div class="sh-ph ${x}"><i></i><span>${html}</span></div>`;
const shBack = (t, k = "") => `<div class="sh-bg ${k}" aria-hidden="true">${/rays/.test(k) ? '<i class="sh-rays"></i>' : ""}<b>${T[t].a}</b></div>`;
// The first half of a stat line, and the second only when it scored.
const shStat = (l) => l.split("; ").filter((x, i) => !i || / TD/.test(x)).join("; ");
const shBtn = (x = "Continue", a = "", y = "") =>
  `<div class="sh-go"><button data-a="shx|${a}" id="shb">${x}</button>${y ? `<button class="sh-2" data-a="shx">${y}</button>` : ""}</div>`;
const shFact = (n, t, k = "") => `<div class="${k}"><b>${n}</b><span>${t}</span></div>`;
const shMv = (a, b) => {
  const f = (r) => (r <= 25 ? "No. " + r : "#" + r);
  return a === b
    ? shFact(f(b), "Likely the same in the next poll")
    : shFact(
        `${f(b)}<svg viewBox="0 0 20 20" class="${b < a ? "u" : "d"}" aria-hidden="true"><path d="M10 2 19 12H14V18H6V12H1Z" fill="currentColor"/></svg>`,
        `Likely next poll, ${b < a ? "up" : "down"} from ${f(a)}`,
      );
};

/* ---------- what happened ---------- */
// Where this result should put you when the week's poll comes out. Every other game is already decided, so this is the real sum, read only.
const shRank = () => {
  if (G.w >= 18) return win(myGame()) === G.u ? 1 : my().rk;
  const keep = RC,
    back = [];
  let k = my().rk;
  // Players in their last week out are healthy again by the time the poll is taken. Set aside here, put back below.
  G.t.forEach((t) =>
    t.r.forEach((p) => {
      for (const x of ["inj", "sus"])
        if (p[x] === 1) {
          back.push([p, x]);
          p[x] = 0;
        }
    }),
  );
  try {
    RC = {};
    const s = G.t.map((t, i) => rate(i).v * 0.95 + t.res * 0.42 + (G.w < 4 ? t.p * 0.06 : 0));
    k = 1 + s.filter((v) => v > s[G.u]).length;
  } catch (e) {
    console.warn("show", e);
  }
  back.forEach(([p, x]) => (p[x] = 1));
  RC = keep;
  return k;
};
// One number from the box score, the one furthest from an ordinary Saturday.
const shKey = (g, won) => {
  const L = G.live && G.live.over && G.live.t[0] === g.h && G.live.st ? fixL(G.live) : null,
    c = [];
  const us = g.h === G.u ? g.hs : g.as,
    th = g.h === G.u ? g.as : g.hs;
  if (L) {
    const u = L.u,
      o = 1 - u,
      s = L.st,
      x = L.xs,
      W = gdWin(),
      add = (z, n, t) => n != null && c.push([z, n, t]);
    if (won) {
      add((s[o][3] - s[u][3]) * 0.9, s[o][3], s[o][3] === 1 ? "takeaway" : `takeaways, ${s[u][3] ? "and only " + s[u][3] + " given back" : "none given back"}`);
      add((s[u][0] - 150) / 45, s[u][0], "yards on the ground");
      add((s[u][1] - 230) / 60, s[u][1], "yards through the air");
      add(x[o][3] - 2.4, x[o][3], "sacks of their quarterback");
      add(((250 - s[o][0] - s[o][1]) / 40) * 1.1, s[o][0] + s[o][1], "total yards allowed");
      if (W) add((42 - W.lo) / 9, W.lo + "%", "your win chance at its lowest");
      add(0.1, s[u][0] + s[u][1], "yards of offense");
    } else {
      add((s[u][3] - s[o][3]) * 0.9, s[u][3], s[u][3] === 1 ? "giveaway" : `giveaways, ${s[o][3] ? s[o][3] + " taken back" : "none taken back"}`);
      add((s[o][0] - 150) / 45, s[o][0], "rushing yards allowed");
      add((s[o][1] - 230) / 60, s[o][1], "passing yards allowed");
      add(x[u][3] - 2.4, x[u][3], "sacks allowed");
      add((290 - s[u][0] - s[u][1]) / 40, s[u][0] + s[u][1], "yards of offense");
      if (x[u][4] > 7) add((0.34 - x[u][5] / x[u][4]) * 9, `${x[u][5]} of ${x[u][4]}`, "on third down");
      if (W) add((W.hi - 78) / 8, W.hi + "%", "your win chance at its best");
      add(0.1, s[o][0] + s[o][1], "yards allowed");
    }
    c.sort((a, b) => b[0] - a[0]);
    return [c[0][1], c[0][2]];
  }
  return won ? [us - th, us - th === 1 ? "point was enough" : "points to spare"] : [th - us, th - us === 1 ? "point short" : "points short"];
};
const shOrd = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const shPick = (a) => a[(G.y * 7 + G.w * 3 + G.u) % a.length];
function shGame(g) {
  const o = g.h === G.u ? g.a : g.h,
    won = win(g) === G.u,
    L = G.live && G.live.over && G.live.t[0] === g.h ? fixL(G.live) : null,
    us = g.h === G.u ? g.hs : g.as,
    th = g.h === G.u ? g.as : g.hs,
    p0 = L && L.w.length ? L.w[0] : Math.round(winP(G.u, o, g.n ? 0 : g.h === G.u ? 1 : -1) * 100),
    ro = G.t[o].rk,
    rm = my().rk;
  return {
    k: "game",
    g,
    o,
    won,
    us,
    th,
    m: Math.abs(us - th),
    ot: !!g.ot,
    pg: (L && L.fin && L.fin.pg) || null,
    key: shKey(g, won),
    r0: rm,
    r1: shRank(),
    riv: isRiv(G.u, o),
    up: won && (p0 <= 34 || (ro <= 10 && rm > ro + 14)),
    dn: !won && p0 >= 72,
    ro,
  };
}

/* ---------- the graphics ---------- */
const SHOW = {};
const shLine = (z) => {
  const n = T[z.o].n;
  if (z.won) {
    if (z.g.k === "b") return `The ${z.g.nm} is yours. So is a long flight with a trophy in the overhead bin.`;
    if (z.g.k === "p") return G.w === 17 ? "One game left. Everybody else is watching it." : "The season gets another week.";
    if (z.riv) return `The ${TRO[(G.u + z.o) % 10]} lives at ${T[G.u].n} for a year.`;
    if (z.up) return z.ro <= 25 ? `No. ${z.ro} ${n} did not see it coming. Neither did most of the country.` : `Nobody picked this one. Not even your mother.`;
    if (z.ot) return "Sixty minutes were not enough. Yours were better after that.";
    if (z.m <= 3) return "Closer than anybody needed. It counts the same.";
    if (z.m >= 28) return shPick(["The walk-ons got in. The band ran out of songs.", "Over by halftime. The parking lots emptied early.", "The backups got the fourth quarter and a story to tell."]);
    return shPick(["A good day's work.", "Handled. On to the next one.", "The bus ride home will be loud.", "Clean enough. The film will find something."]);
  }
  if (G.w === 18) return "Second in the whole country. It will be a while before that feels like anything.";
  if (z.g.k === "p") return "The season ends here. It was a good one until about dinnertime.";
  if (z.g.k === "cc") return "Second place in the league. The locker room was quiet.";
  if (z.g.k === "b") return "A long flight home, and then a long spring.";
  if (z.riv) return `${n} has the ${TRO[(G.u + z.o) % 10]} for a year. You will hear about it at the grocery store.`;
  if (z.dn) return "You were supposed to win this one. Everybody in the building knows it.";
  if (z.ot) return "Lost in overtime. It still goes down as a loss.";
  if (z.m <= 3) return "One play. Pick any of them.";
  if (z.m >= 28) return "There is not much to say. Watch the film once and burn it.";
  return shPick([`${n} was better today.`, "Not good enough. Practice is Monday.", "They earned it. You did not.", "A quiet bus. Everybody has seen the score."]);
};
SHOW.game = (z) => {
  const A = shT(G.u),
    B = shVs(G.u, z.o),
    big = z.won && (z.riv || z.up || z.g.k === "b" || z.g.k === "p"),
    ev = z.g.nm || (G.w === 14 ? "Championship weekend" : "Week " + G.w),
    head = !z.won ? "" : z.g.k === "b" ? "Bowl champions" : z.up ? "Upset" : z.g.k === "p" ? "Moving on" : z.riv ? "Rivalry win" : "";
  // arcade.js hands out a power-up for a win. If it offers wonName(), say so here, because this screen can skip the paper.
  const won = z.won && typeof ARCADE !== "undefined" && ARCADE.wonName ? ARCADE.wonName() : "";
  const row = (i, s, w) =>
    `<div class="sh-tm ${w ? "w" : "l"}"><h2 data-fit><small>${G.t[i].rk <= 25 ? G.t[i].rk : ""}</small>${T[i].n}</h2><b class="sh-n">${s}</b></div>`;
  const tro = z.won && z.g.k === "b" ? shBowl() : z.won && z.riv ? shRiv(z.o) : "";
  const facts = `<div class="sh-fx">${z.pg ? `<div class="sh-pg"><b>${z.pg.p.n}</b><span>${POSN[z.pg.p.p]}${z.pg.t === G.u ? "" : ", " + T[z.pg.t].n}. ${shStat(z.pg.l)}</span></div>` : ""}${shFact(z.key[0], z.key[1])}${shMv(z.r0, z.r1)}</div>`;
  return {
    c: `sh-res ${z.won ? "sh-won" : "sh-lost"} ${big ? "sh-hot" : ""} ${tro ? "sh-trr" : ""}`,
    s: shVar(z.won ? A : B) + shVar(z.won ? B : A, 2),
    l: `Final: ${T[G.u].n} ${z.us}, ${T[z.o].n} ${z.th}`,
    t: big ? [T[G.u].c1, T[G.u].c2, "#ffffff"] : null,
    h: `${shBack(z.won ? G.u : z.o, big ? "rays" : "")}<div class="sh-lo" aria-hidden="true"></div>
<div class="sh-in"><p class="sh-tag"><b>Final${z.ot ? ", overtime" : ""}</b> ${ev}</p>${head ? `<p class="sh-hd" data-fit>${head}</p>` : ""}
<div class="sh-sc">${z.won ? row(G.u, z.us, 1) + row(z.o, z.th, 0) : row(z.o, z.th, 1) + row(G.u, z.us, 0)}</div>
<div class="sh-side">${z.pg ? shPhoto(face(z.pg.p, z.pg.t, 400)) : ""}${tro ? `<div class="sh-tr">${tro}</div>` : ""}</div>
<p class="sh-ln">${shLine(z)}${won ? ` You also won a power-up: ${won}.` : ""}</p></div>${facts}${G.live && U.v === "game" ? shBtn("Back to campus", "done", "Read the paper") : shBtn()}`,
  };
};
SHOW.star = (z) => {
  const r = z.r,
    A = shT(G.u),
    o = lead(r)
      .map((x) => x[0])
      .filter((i) => i !== G.u)
      .slice(0, 2);
  while (o.length < 2) o.push((rivMap[G.u] || []).find((j) => !o.includes(j)) ?? (G.u + 3 + o.length) % T.length);
  return {
    c: "sh-k-star sh-sun",
    s: shVar(A),
    l: `${r.n}, five-star ${POSN[r.p].toLowerCase()}, commits to ${T[G.u].n}`,
    t: [T[G.u].c1, T[G.u].c2, "#ffc72c"],
    at: 1.35,
    h: `${shBack(G.u, "rays")}<div class="sh-in"><div class="sh-stars">${[0, 1, 2, 3, 4].map((k) => shStar(shDist(A.bg, "#ffc72c") > 190 ? "#ffc72c" : "#ffffff", 1.05 + k * 0.09)).join("")}</div>
${shPhoto(capFace(r, G.u, 400), "sh-cp")}
<div class="sh-nm"><p class="sh-tag"><b>Five-star ${POSN[r.p].toLowerCase()}</b></p><h2 data-fit>${r.n}</h2><p class="sh-ln">${r.tw}, ${r.h}. The No. ${r.rk} recruit in the country picks ${T[G.u].n}.${z.also.length ? ` So does five-star ${z.also.map((x) => x.n).join(" and ")}.` : ""}</p></div></div>${shBtn()}
<div class="sh-table" aria-hidden="true"><p>${sn(r.n)} is choosing</p><div>${[o[0], G.u, o[1]].map((t, k) => `<span class="${k === 1 ? "me" : ""}"><svg viewBox="20 -4 60 42">${shCap(t)}</svg><b>${T[t].n}</b></span>`).join("")}</div><i></i></div>`,
  };
};
SHOW.cls = () => {
  const L = [...(G.sgn || commits(G.u))].sort((a, b) => b.s - a.s || b.q - a.q),
    k = G.clsRk,
    A = shT(G.u),
    same = G.cls.filter((x) => G.t[x.t].c === my().c),
    ck = same.findIndex((x) => x.t === G.u) + 1,
    by = [5, 4, 3, 2, 1].map((s) => [s, L.filter((r) => r.s === s).length]).filter((x) => x[1]),
    top = L.slice(0, 3);
  const say = !L.length
    ? "Nobody signed. The fax machine was fine."
    : k <= 5
      ? "The kind of class other coaches complain about."
      : k <= 25
        ? "Good players, and enough of them."
        : k <= 60
          ? "Useful players. A few of them will surprise people."
          : "Not the class the boosters wanted. Development just became very important.";
  return {
    c: "sh-k-cls",
    s: shVar(A),
    l: `Signing Day: ${T[G.u].n} has the No. ${k} class`,
    t: k <= 25 ? [T[G.u].c1, T[G.u].c2, "#ffffff"] : null,
    h: `${shBack(G.u)}<div class="sh-lo" aria-hidden="true"></div><div class="sh-in"><p class="sh-tag"><b>Signing Day</b> Class of ${G.y + 1}</p>
<div class="sh-rk"><b class="sh-n"><small>No.</small>${k}</b><p>class in the country${ck && same.length > 1 ? `, ${shOrd(ck)} in your league` : ""}</p></div>
<div class="sh-trio">${top.map((r, i) => `<figure style="--w:${0.35 + i * 0.12}s">${shPhoto(face(r, G.u, 300))}<figcaption><b>${sn(r.n)}</b>${r.s}-star ${POS[r.p]}</figcaption></figure>`).join("")}</div>
<div class="sh-by">${by.map(([s, n], i) => `<div style="--w:${0.6 + i * 0.1}s"><b>${s}-star</b><span aria-hidden="true">${"<i></i>".repeat(n)}</span><b>${n}</b></div>`).join("")}</div>
<p class="sh-ln">${say}</p></div>${shBtn()}`,
  };
};
// On a wide screen the star of the game and the coach stand beside the trophy.
const shWho = (z) => (z.pg ? shPhoto(face(z.pg.p, z.pg.t, 300), "sh-wide") : ""),
  shBoss = () => shPhoto(coachFace(me(), G.u, 300), "sh-wide");
SHOW.conf = (z) => {
  const c = G.cf[z.g ? (z.g.ci ?? my().c) : my().c],
    A = shT(G.u);
  return {
    c: "sh-k-tro1 sh-sun",
    s: shVar(A),
    l: `${T[G.u].n} wins the ${c.n}`,
    t: [T[G.u].c1, T[G.u].c2, "#dfe5ea"],
    h: `${shBack(G.u, "rays")}<div class="sh-in"><div class="sh-stg">${shWho(z)}<div class="sh-tro">${shPen(c.ab, G.u)}</div>${shBoss()}</div><div class="sh-tt"><p class="sh-tag"><b>${G.y}</b> ${z.us != null ? `${z.us}-${z.th} over ${T[z.o].n}${z.ot ? " in overtime" : ""}` : rec(my())}</p><h2 data-fit>${c.n} champions</h2><p class="sh-who" data-fit>${T[G.u].n} ${T[G.u].k}</p></div></div>${z.g ? `<div class="sh-fx">${z.pg ? `<div class="sh-pg"><b>${z.pg.p.n}</b><span>${POSN[z.pg.p.p]}. ${shStat(z.pg.l)}</span></div>` : ""}${shFact(z.key[0], z.key[1])}${shMv(z.r0, z.r1)}</div>` : ""}${G.live && U.v === "game" ? shBtn("Back to campus", "done", "Read the paper") : shBtn()}`,
  };
};
SHOW.natl = (z) => {
  const A = shT(G.u),
    n = G.car.nt + (G.nc === G.u && G.champs[0] && G.champs[0].y === G.y ? 0 : 1);
  return {
    c: "sh-k-tro1 sh-k-natl sh-sun",
    s: shVar(A),
    l: `${T[G.u].n} wins the national championship`,
    t: [T[G.u].c1, T[G.u].c2, "#f5c33b", "#ffffff"],
    h: `${shBack(G.u, "rays")}<div class="sh-in"><div class="sh-stg">${shWho(z)}<div class="sh-tro">${shCup(G.u)}</div>${shBoss()}</div><div class="sh-tt"><p class="sh-tag"><b>${rec(my())}</b> ${z.us}-${z.th} over ${T[z.o].n}${z.ot ? " in overtime" : ""}</p><h2 data-fit><span>National</span> <span>champions</span></h2><p class="sh-who" data-fit>${T[G.u].n} ${T[G.u].k}</p></div></div><div class="sh-fx">${z.pg ? `<div class="sh-pg"><b>${z.pg.p.n}</b><span>${POSN[z.pg.p.p]}. ${shStat(z.pg.l)}</span></div>` : ""}${shFact(z.key[0], z.key[1])}${shFact(shOrd(n), `national title for ${me().n}`)}</div>${G.live && U.v === "game" ? shBtn("Back to campus", "done", "Read the paper") : shBtn()}`,
  };
};
SHOW.bid = () => {
  const f = G.cfp,
    s = f.indexOf(G.u),
    A = shT(G.u),
    H = [
      [0, 7, 8],
      [3, 4, 11],
      [1, 6, 9],
      [2, 5, 10],
    ],
    // twelve lines down, four columns across: first round, quarterfinal, semifinal, final
    y = {},
    q = [];
  let k = 0;
  H.forEach(([b, a, c]) => {
    y[b] = 16 + k * 27;
    y[a] = 16 + (k + 1) * 27;
    y[c] = 16 + (k + 2) * 27;
    const m1 = (y[a] + y[c]) / 2,
      m2 = (y[b] + m1) / 2;
    q.push([b, a, c, m1, m2]);
    k += 3.35;
  });
  const row = (i) =>
    `<g class="${i === s ? "me" : ""}"><rect x="0" y="${y[i] - 12}" width="92" height="24" fill="${T[f[i]].c1}"/><text x="24" y="${y[i] + 5.5}" text-anchor="end" fill="${onT(T[f[i]].c1)}" class="shx" font-size="15">${i + 1}</text><text x="32" y="${y[i] + 5.5}" fill="${onT(T[f[i]].c1)}" class="shx" font-size="15">${T[f[i]].a}</text></g>`;
  const ln = q
      .map(([b, a, c, m1, m2]) => `M92 ${y[a]}H128V${y[c]}H92M128 ${m1}H180M92 ${y[b]}H180V${m1}M180 ${m2}H228`)
      .join(""),
    sf = [
      [0, 1],
      [2, 3],
    ].map(([a, b]) => [q[a][4], q[b][4], (q[a][4] + q[b][4]) / 2]);
  const ln2 = sf.map(([a, b, m]) => `M228 ${a}V${b}M228 ${m}H276`).join("") + `M276 ${sf[0][2]}V${sf[1][2]}M276 ${(sf[0][2] + sf[1][2]) / 2}H318`;
  const mi = q.findIndex((x) => x.slice(0, 3).includes(s)),
    me_ = q[mi],
    fm = (sf[0][2] + sf[1][2]) / 2,
    path = `M92 ${y[s]}${s < 4 ? `H180V${me_[4]}` : `H128V${me_[3]}H180V${me_[4]}`}H228V${sf[mi >> 1][2]}H276V${fm}H318`,
    op = s >= 4 ? f[15 - s] : null,
    c = my().c >= 0 && G.cf[my().c].ch === G.u;
  return {
    c: "sh-k-bid",
    s: shVar(A),
    l: `${T[G.u].n} is in the playoff as the No. ${s + 1} seed`,
    t: [T[G.u].c1, T[G.u].c2, "#ffffff"],
    h: `${shBack(G.u)}<div class="sh-lo" aria-hidden="true"></div><div class="sh-in"><div class="sh-tt"><p class="sh-tag"><b>Playoff</b> ${G.y}</p><h2 data-fit>${T[G.u].n} is in</h2><div class="sh-rk"><b class="sh-n"><small>No.</small>${s + 1}</b><p>seed</p></div><p class="sh-ln">${op != null ? `First round ${s < 8 ? "at home against" : "on the road at"} No. ${16 - s} ${T[op].n}.` : `First-round bye. You play the winner of ${T[f[7 - s]].n} and ${T[f[8 + s]].n}.`} ${c ? "The league trophy is already in the case." : `You are ${rec(my())}.`}</p></div><svg class="sh-br" viewBox="-2 0 326 ${y[q[3][2]] + 16}" role="img" aria-label="Playoff bracket"><path d="${ln}${ln2}" class="b"/><path d="${path}" class="p" pathLength="1"/>${f.map((_, i) => row(i)).join("")}</svg></div>${shBtn()}`,
  };
};
SHOW.year = () => {
  const h = G.hist[0],
    A = shT(G.u),
    gs_ = [];
  for (let w = 1; w <= 18; w++) for (const g of G.s[w] || []) if (g.d && (g.h === G.u || g.a === G.u)) gs_.push(g);
  const mx = Math.max(14, ...gs_.map((g) => Math.min(42, Math.abs(g.hs - g.as)))),
    best = [...my().r].filter((p) => p.st).sort((a, b) => hs(b) - hs(a))[0],
    aa = G.aw && best && (G.aw.h[0].i === best.i ? "Player of the Year" : G.aw.aa.some((a) => a.i === best.i) ? "All-American" : ""),
    nat = G.nc === G.u,
    ok = h.w >= h.goal,
    st = best ? shStat(lineOf(best.st)) : "";
  return {
    c: "sh-k-year",
    s: shVar(A),
    l: `${G.y} season: ${h.w}-${h.l}`,
    t: nat ? [T[G.u].c1, T[G.u].c2, "#f5c33b"] : null,
    h: `${shBack(G.u)}<div class="sh-lo" aria-hidden="true"></div><div class="sh-in"><p class="sh-tag"><b>${G.y}</b> The season</p><div class="sh-rec"><b class="sh-n">${h.w}-${h.l}</b><p>${h.note}</p></div>
<div class="sh-yr" role="img" aria-label="Margin of every game: ${gs_.map((g) => `${win(g) === G.u ? "won" : "lost"} by ${Math.abs(g.hs - g.as)}`).join(", ")}">${gs_
      .map((g, i) => {
        const w = win(g) === G.u,
          o = g.h === G.u ? g.a : g.h,
          v = Math.max(9, (Math.min(42, Math.abs(g.hs - g.as)) / mx) * 100);
        return `<div class="${w ? "w" : "l"}" style="--v:${v.toFixed(0)}%;--w:${(0.35 + i * 0.04).toFixed(2)}s"><i></i><span>${T[o].a}</span></div>`;
      })
      .join("")}</div>
${best ? `<div class="sh-mvp">${shPhoto(face(best, G.u, 300))}<p><b>${best.n}</b>${aa || "Player of the year"}, ${POS[best.p]}<br>${st}</p></div>` : ""}</div>
<div class="sh-fx">${shFact(`${h.rk <= 25 ? "No. " : "#"}${h.rk}`, `Final ranking, from ${G.pre <= 25 ? "No. " : "#"}${G.pre}`)}${ok ? shFact(plural(h.w, "win"), `The school asked for ${h.goal}`) : shFact(`${h.w} of ${h.goal}`, "wins the school asked for")}${shFact(`${G.car.w}-${G.car.l}`, "career record")}</div>${shBtn()}`,
  };
};
SHOW.lvl = (z) => {
  const A = shT(G.u),
    big = z.ms || z.lv;
  return {
    c: "sh-k-lvl",
    s: shVar(A),
    l: z.ms ? `${plural(z.ms, "career win")}` : `Coaching level ${z.lv}`,
    t: z.ms >= 50 ? [T[G.u].c1, T[G.u].c2, "#ffffff"] : null,
    h: `${shBack(G.u)}<div class="sh-lo" aria-hidden="true"></div><div class="sh-in">${shPhoto(coachFace(me(), G.u, 300))}<div class="sh-tt"><p class="sh-tag"><b>${me().n}</b> ${T[G.u].n}</p><div class="sh-lv"><b class="sh-n">${z.ms || !z.fr ? "" : `<s aria-hidden="true">${z.fr}</s>`}<span>${big}</span></b><p>${z.ms ? (z.ms === 1 ? "career win. The first one." : "career wins") : "Coaching level"}</p></div><p class="sh-ln">${[z.ms ? (z.ms === 1 ? "The game ball is on your desk." : `${plural(G.car.l, "loss").replace("losss", "losses")} to go with them, all of which you remember.`) : "", z.lv ? `${z.ms ? `Coaching level ${z.lv} too. ` : ""}${G.pts ? `${plural(G.pts, "skill point")} to use at the Coaches Office, whenever you like.` : "Your skill point is already spent."}` : ""].filter(Boolean).join(" ")}</p></div></div>${shBtn()}`,
  };
};

/* ---------- when to show it ---------- */
// G.sh_s: u school, y year, g last game shown, c five-star ids shown, f flags for the year (b bid, c class, r recap), lv level, w career wins, t step it last showed on.
const shStep = () => {
  const g = G.ph === "season" ? myGame() : null;
  return [G.y, G.ph[0], G.ph === "off" ? G.os : G.w, g && g.d ? 1 : 0, G.sd ? Object.keys(G.sd.d).length : 0].join(".");
};
const shNew = () => {
  const g = G.ph === "season" ? myGame() : null;
  return {
    u: G.u,
    y: G.y,
    g: g && g.d ? G.y + "." + G.w : "",
    c: G.rec.filter((r) => r.s === 5 && r.c === G.u).map((r) => r.i),
    f: (G.ph === "off" ? "r" : "") + (G.ph === "off" && (G.os > 2 || (G.os === 2 && (!G.sd || G.sd.done))) ? "c" : "") + (G.w > 14 ? "b" : ""),
    lv: G.lv || 0,
    w: G.car.w,
    t: "",
  };
};
function shDue() {
  const S = G.sh_s,
    g = G.ph === "season" ? myGame() : null,
    L = [];
  if (g && g.d && S.g !== G.y + "." + G.w) {
    const z = shGame(g);
    if (z.won && g.k === "cc") z.k = "conf";
    if (z.won && G.w === 18) z.k = "natl";
    L.push([z, () => (S.g = G.y + "." + G.w)]);
  }
  if (G.ph === "season" && G.w === 15 && G.cfp && G.cfp.includes(G.u) && !S.f.includes("b") && !(g && g.d)) L.push([{ k: "bid" }, () => (S.f += "b")]);
  const five = G.rec.filter((r) => r.s === 5 && r.c === G.u && !S.c.includes(r.i)),
    see = () => (S.c = G.rec.filter((r) => r.s === 5 && r.c === G.u).map((r) => r.i)),
    done = G.ph === "off" && G.os === 2 && (!G.sd || G.sd.done);
  if (done && !S.f.includes("c") && G.clsRk)
    L.push([
      { k: "cls" },
      () => {
        S.f += "c";
        see();
      },
    ]);
  else if (five.length) L.push([{ k: "star", r: five[0], also: five.slice(1) }, see]);
  if (G.ph === "off" && G.os === 0 && !S.f.includes("r") && G.hist[0] && G.hist[0].y === G.y) L.push([{ k: "year" }, () => (S.f += "r")]);
  if (U.v !== "game" && !(G.sd && !G.sd.done)) {
    const ms = [...SH.MS].reverse().find((n) => n > S.w && n <= G.car.w) || 0,
      // Every level at the start of a career, then every fifth. The news still reports the others.
      lv = [...Array(Math.max(0, (G.lv || 0) - S.lv))].map((_, k) => G.lv + 1 - k).find((n) => n <= 5 || n % 5 === 0) || 0;
    if (!ms && !lv) S.lv = G.lv || 0;
    else
      L.push([
        { k: "lvl", ms, lv, fr: Math.min(S.lv + 1, lv - 1) },
        () => {
          S.lv = G.lv || 0;
          S.w = G.car.w;
        },
      ]);
  }
  return L;
}
// The hook. Called at the end of render().
function showNow() {
  if (!G || !G.rec || !G.car) return;
  let S = G.sh_s;
  // A save from before this file, or a new job: whatever is already true counts as seen.
  if (!S || S.u !== G.u) S = G.sh_s = { ...shNew(), ...(S ? { t: S.t, f: S.f, g: S.g, lv: S.lv, w: S.w } : {}) };
  if (S.y !== G.y) Object.assign(S, { y: G.y, f: "", c: [] });
  if (SH.up) return;
  if (G.sh_on === 0 || self.SH_OFF) return void (G.sh_s = shNew());
  if ((U.v !== "home" && U.v !== "game") || U.wz || $("#modal").innerHTML || SH.wait()) return;
  const st = shStep();
  if (S.t === st) return;
  const L = shDue();
  if (!L.length) return;
  const [z, seen] = L[0];
  let d = null;
  try {
    d = SHOW[z.k](z);
  } catch (e) {
    console.warn("show", e);
  }
  seen();
  if (!d) return;
  S.t = st;
  shOpen(d);
  save();
}
function shOpen(d) {
  shClose(1);
  let e = $("#show");
  if (!e) {
    e = document.createElement("div");
    e.id = "show";
    document.body.append(e);
  }
  const f = document.activeElement;
  SH.f = f && f.dataset ? f.dataset.a : null;
  e.innerHTML = `<div class="sh ${d.c}" style="${d.s}" role="dialog" aria-modal="true" aria-label="${d.l}" data-a="shx">${d.h}<canvas aria-hidden="true"></canvas></div>`;
  $("#app").inert = true;
  $("#toast").innerHTML = "";
  SH.up = { at: performance.now(), t: d.t };
  shFit();
  $("#shb").focus({ preventScroll: true });
  if (d.t && !matchMedia("(prefers-reduced-motion:reduce)").matches) shPaper(d.t, d.at);
}
function shClose(now) {
  const e = $("#show");
  if (!SH.up || !e) return;
  SH.up = null;
  cancelAnimationFrame(SH.raf);
  $("#app").inert = !!$("#modal").innerHTML;
  const old = e.firstElementChild;
  // It lets go of the page at once and slides off by itself.
  if (now || !old || matchMedia("(prefers-reduced-motion:reduce)").matches) e.innerHTML = "";
  else {
    old.removeAttribute("data-a");
    old.removeAttribute("role");
    old.setAttribute("aria-hidden", "true");
    old.inert = true;
    old.classList.add("off");
    setTimeout(() => old.remove(), 260);
  }
  const b = SH.f && [...document.querySelectorAll("#app [data-a]")].find((x) => x.dataset.a === SH.f);
  if (b) b.focus({ preventScroll: true });
}
// Long school names get smaller type instead of a second line.
function shFit() {
  const e = $("#show .sh"),
    n = [...e.children].filter((x) => /sh-(in|fx|go)/.test(x.className));
  document.querySelectorAll("#show [data-fit]").forEach((e) => {
    e.style.fontSize = "";
    for (let k = 0, z = parseFloat(getComputedStyle(e).fontSize); k < 30 && z > 18 && e.scrollWidth > e.clientWidth + 1; k++) e.style.fontSize = (z *= 0.95) + "px";
  });
  // Only a window too short for the picture gets a scrollbar.
  e.classList.toggle("sh-tall", n.reduce((s, x) => s + x.offsetHeight + parseFloat(getComputedStyle(x).marginTop), 0) > innerHeight + 1);
}
// Paper in the school's colors: every piece is a formula of time, two throws from the bottom corners, gone in under three seconds.
function shPaper(cols, t0 = 0.35) {
  const c = $("#show canvas"),
    x = c.getContext("2d"),
    d = Math.min(2, devicePixelRatio || 1),
    W = innerWidth,
    H = innerHeight,
    n = W < 620 ? 90 : 150;
  c.width = W * d;
  c.height = H * d;
  x.scale(d, d);
  const P = [...Array(n)].map((_, i) => {
    const s = i % 2 ? 1 : -1,
      v = 0.65 + R() * 0.75;
    return { x: s < 0 ? -10 : W + 10, y: H * (0.72 + R() * 0.2), vx: -s * W * (0.25 + R() * 0.75) * v, vy: -H * (1 + R() * 1.1) * v, w: 6 + R() * 8, h: 9 + R() * 12, r: R() * 7, q: 3 + R() * 9, c: cols[i % cols.length], e: R() * 0.25 };
  });
  const draw = (SH.paper = (t) => {
    x.clearRect(0, 0, W, H);
    P.forEach((p) => {
      const u = t - t0 - p.e;
      if (u < 0) return;
      const k = 1.9,
        f = (1 - Math.exp(-k * u)) / k;
      x.save();
      x.translate(p.x + p.vx * f + Math.sin(u * 4 + p.r) * 12, p.y + p.vy * f + H * 0.42 * u * u);
      x.rotate(p.r + p.q * u * 0.5);
      x.scale(1, Math.cos(p.q * u));
      x.fillStyle = p.c;
      x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      x.restore();
    });
  });
  const go = (now) => {
    const t = (now - SH.up?.at) / 1000;
    if (!SH.up || !(t < 2.9 + t0)) return x.clearRect(0, 0, W, H);
    draw(t);
    SH.raf = requestAnimationFrame(go);
  };
  SH.raf = requestAnimationFrame(go);
}
Object.assign(A, {
  // any tap: put it away. a: the action the button stands in for, so the graphic costs no extra tap
  shx(a) {
    if (!SH.up) return;
    shClose();
    if (a && A[a]) A[a]();
  },
  shset(v) {
    G.sh_on = +v;
    render();
    save();
  },
});
const showOpt = () => `<span class="b">Full-screen graphics</span>${seg("shset", G.sh_on === 0 ? 0 : 1, ["Off", "On"])}`;
// The tap that ended the game may come twice. Swallow the second one instead of losing the graphic to it.
document.addEventListener(
  "click",
  (e) => {
    if (SH.up && e.detail > 1 && performance.now() - SH.up.at < 450) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    if (!SH.up) return;
    if (e.repeat && (e.key === "Enter" || e.key === " ")) return e.preventDefault();
    if (e.key === "Escape") {
      e.stopPropagation();
      shClose();
    } else if ((e.key === "Enter" || e.key === " ") && !(e.target.closest && e.target.closest("#show button"))) {
      e.preventDefault();
      shClose();
    }
  },
  true,
);
addEventListener("resize", () => SH.up && shFit());
