// Drawn pieces: helmets, player portraits, the campus map and the field.
const lum = (h) => {
  const n = parseInt(h.slice(1), 16),
    f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
  return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const cr = (a, b) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const on = (c) => (cr(c, "#ffffff") >= 3.6 ? "#ffffff" : "#15171a");
const helm = (i, s = 34) => {
  const t = T[i],
    tx = cr(t.c1, t.c2) > 2.6 ? t.c2 : on(t.c1),
    fm = cr(t.c1, t.c2) > 1.6 ? t.c2 : "#c9ced3",
    l = t.a.length;
  return `<svg class="helm" width="${s}" height="${Math.round(s * 0.86)}" viewBox="0 0 66 56" aria-hidden="true"><path d="M7 35C4 15 19 3 36 4c15 1 23 11 23 24v5l-17 1-3 9c-1 4-4 6-8 6H17C10 49 8 43 7 35Z" fill="${t.c1}" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><path d="M36 4c15 1 23 11 23 24v5l-17 1C50 24 46 11 30 4.500Z" fill="#fff" opacity=".13"/><path d="M11 18C18 6 34 2 50 11" fill="none" stroke="${fm}" stroke-width="3.500"/><path d="M42 34h20v10c0 4-2 6-6 6H38M40 42h22M52 34v16" fill="none" stroke="${fm}" stroke-width="3" stroke-linejoin="round"/><text x="25" y="${l > 4 ? 35 : 36}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="${l > 3 ? 13.5 : 17}" fill="${tx}">${t.a}</text></svg>`;
};
const r1 = (n) => Math.round(n * 10) / 10;
/* ---------- where each school sits ---------- */
// Region: b backdrop layers, t trees, g ground, x skyline marker, a default Old Main styles.
const REGN = {
  fl: { b: "sea", t: "PPO", x: "lh", a: "modern mission" },
  hi: { b: "sea crater", t: "PPU", x: "lh", a: "modern" },
  ds: { b: "mesa", t: "CJCP", g: "sand", x: "ob", a: "adobe mission" },
  nm: { b: "mesa", t: "JEJ", g: "sand", x: "ob", a: "adobe" },
  nv: { b: "mesa", t: "PJP", g: "sand", x: "wt", a: "modern" },
  sc: { b: "sea", t: "PUP", x: "lh", a: "mission" },
  hd: { b: "peaks", t: "JEJ", g: "sand", x: "ob", a: "georg" },
  rk: { b: "peaks", t: "EAE", x: "ob", a: "stone georg" },
  nw: { b: "ridge volc fir", t: "EEM", x: "wt", a: "gothic georg" },
  pal: { b: "swell", t: "EM", x: "el", a: "brickt" },
  pl: { b: "wheat", t: "MM", x: "el", a: "stone georg" },
  tx: { b: "wheat", t: "OM", x: "wt", a: "mission georg" },
  hc: { b: "scrub", t: "OOJ", x: "wt", a: "tower" },
  lk: { b: "lake", t: "MAE", x: "lh", a: "georg dome brickt" },
  ap: { b: "ridge", t: "MEM", x: "wt", a: "georg gothic brickt" },
  so: { b: "pine", t: "ONM", x: "wt", a: "georg dome brickt georg" },
  la: { b: "bayou", t: "OYO", x: "wt", a: "mission georg" },
  ht: { b: "farm", t: "M", x: "si", a: "georg brickt gothic" },
  ne: { b: "ridge", t: "MAE", x: "wt", a: "georg gothic" },
  co: { b: "sea pine", t: "NOP", x: "lh", a: "georg" },
  ca: { b: "gold", t: "UPO", g: "gold", x: "ob", a: "mission" },
  bay: { b: "gold", t: "UOU", x: "wt", a: "mission" },
};
const STR = {
  AL: "so",
  AZ: "ds",
  AR: "so",
  CA: "ca",
  CO: "rk",
  CT: "ne",
  DE: "co",
  FL: "fl",
  GA: "so",
  HI: "hi",
  ID: "rk",
  IL: "ht",
  IN: "ht",
  IA: "pl",
  KS: "pl",
  KY: "ap",
  LA: "la",
  MD: "co",
  MA: "ne",
  MI: "lk",
  MN: "lk",
  MS: "so",
  MO: "ht",
  NE: "pl",
  NV: "ds",
  NJ: "ne",
  NM: "nm",
  NY: "ne",
  NC: "so",
  ND: "pl",
  OH: "ht",
  OK: "pl",
  OR: "nw",
  PA: "ap",
  SC: "so",
  TN: "ap",
  TX: "tx",
  UT: "rk",
  VA: "ap",
  WA: "nw",
  WV: "ap",
  WI: "lk",
  WY: "rk",
};
// Schools that do not look like the rest of their state: region, plus extra layers after a +.
const SPOT = {};
`fl:FLA+pine fl:FSU+pine fl:UCF+pine fl:MIA+city fl:FIU+city nv:UNLV+city hd:NEV hd:UTEP hd:NMSU ds:ASU+city pal:WSU hc:TEX+city hc:TXST hc:UTSA+city co:HOU+city la:RICE+city tx:SMU+city tx:TTU co:CCU co:ECU co:ODU co:USA lk:BUFF lk:SYR ap:ARMY ap:APP ap:WAKE so:GT+city so:GAST+city so:CLT+city so:UAB+city ap:PITT+city ne:TEM+city ap:LOU+city so:MEM+city la:TUL+city lk:MINN+city ne:BC+city ht:CIN+city lk:NU+city sc:SDSU+city ca:UCLA+city ca:USC+city bay:CAL+city bay:STAN bay:SJSU+city ne:RUTG+city lk:TOL ap:CLEM`
  .split(" ")
  .forEach((x) => {
    const [r, s] = x.split(":"),
      [a, ...l] = s.split("+");
    SPOT[a] = [r, l];
  });
const season = () =>
  !G ? "fall" : G.ph === "off" ? (G.os < 3 ? "winter" : "spring") : G.w >= 14 ? "winter" : G.w >= 10 ? "late" : "fall";

/* ---------- campus scenes ---------- */
// Five regions, each modelled and rendered for this game (day and night, wide and tall) and stored in scenes/.
// The renders leave school-colored surfaces white. Two masks per scene say which is which and CSS paints them live.
// Only the scene on screen is fetched: the unused time of day never gets a background image.
const SCN = {
  fl: "bayou",
  hi: "bayou",
  la: "bayou",
  hc: "bayou",
  tx: "bayou",
  ds: "west",
  nm: "west",
  nv: "west",
  sc: "west",
  hd: "west",
  ca: "west",
  bay: "west",
  rk: "mtn",
  nw: "mtn",
  pal: "mtn",
  pl: "lake",
  lk: "lake",
  ht: "lake",
  ne: "lake",
  ap: "pine",
  so: "pine",
  co: "pine",
};
const alt = (t) => (t.c2 === "#FFFFFF" ? "#e9edf0" : t.c2);
// dark school colors get a little light in them, the way dyed cloth does, so a navy crowd is not a black hole
const cloth = (c) => `color-mix(in srgb,${c} ${lum(c) < 0.02 ? 80 : lum(c) < 0.06 ? 88 : 96}%,#fff)`;
const tier = (v) => (v > 7 ? "b" : v > 4 ? "" : "s");
const PLACES = [
  ["pr", "program", "Old Main", "Budget and athletic director"],
  ["le", "league", "Press Hall", "Polls, standings, realignment"],
  ["sf", "staff", "Coaches Office", "Coordinators and your tree"],
  ["ro", "roster", "Football Center", "Roster and depth chart"],
  ["re", "recruiting", "Visitor Center", "High school recruiting"],
  ["po", "portal", "Transfer Station", "Portal and NIL"],
  ["st", "game", "", "Game day"],
];
// Where each building stands in the render, in percent: left, top, right, bottom. Printed by the scene script.
const SPOTS = {
  w: {
    pr: [35, 38, 50, 70],
    le: [18.5, 51, 28, 66],
    sf: [52, 37, 60.5, 48],
    ro: [11, 69, 28, 87],
    re: [38, 68, 45.8, 84],
    po: [31.5, 87, 44, 100],
    st: [57, 50, 98.7, 97.9],
  },
  t: {
    pr: [34.7, 30, 66.3, 48.7],
    le: [11.2, 40, 31.4, 49.8],
    sf: [68.2, 41, 89.2, 49.8],
    ro: [6.9, 50.5, 38, 60.7],
    re: [69, 51, 83.4, 60],
    po: [15, 31, 37, 38.5],
    st: [6, 68, 94, 99],
  },
};
const PATCH = { w: [50.635, 36.813, 49.365, 63.187], t: [0, 46.97, 100, 53.03] };
const banners = () =>
  G && G.hist
    ? G.hist
        .filter((h) => h.t === G.u && /^National champ/.test(h.note || ""))
        .map((h) => h.y)
        .sort()
    : [];
const layer = (f, k, b = "") =>
  `<i class="sim" style="--d:url(scenes/${f}0${b}.webp);--n:url(scenes/${f}1${b}.webp)"></i><i class="sti" style="--m:url(scenes/${f}_${b}a.webp);background:var(--a)"></i><i class="sti" style="--m:url(scenes/${f}_${b}b.webp);background:var(--b)"></i>`;
function campus(ti, k, lv, labels = true) {
  const t = T[ti],
    F = typeof lv === "object" ? lv : { st: lv || 5 },
    g = k === "t" ? "t" : "w",
    s = SPOT[t.a] ? SPOT[t.a][0] : STR[t.st] || "ne",
    f = `${SCN[s]}_${g}`,
    v = tier(F.st),
    p = PATCH[g],
    sea = labels ? season() : "fall",
    cold = /lake|mtn/.test(f);
  const gm = labels && G && G.s && G.ph === "season" ? myGame() : null,
    home = !!gm && !gm.d && !gm.n && gm.h === G.u,
    ban = labels ? banners() : [],
    L = { ro: F.tr, le: F.ac, re: F.rc, po: F.lk, sf: F.md, st: F.st };
  let h = layer(f);
  if (v) h += `<div class="spt" style="left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%">${layer(f, g, v)}</div>`;
  if (labels)
    h += PLACES.map(([id, go, nm, d]) => {
      const [x, y, X, Y] = SPOTS[g][id],
        n = id === "st" ? (t.sd.length > 25 ? "Stadium" : t.sd) : nm;
      return `<button class="bld b-${id}" data-a="go|${go}" aria-label="${n}: ${d}${L[id] ? `. Level ${L[id]}` : ""}" style="left:${x}%;top:${y}%;width:${r1(X - x)}%;height:${r1(Y - y)}%"><span>${n}${L[id] && (g === "w" || id === "st") ? `<em>${L[id]}</em>` : ""}${id === "st" && home ? "<b>Game day</b>" : ""}${id === "st" && ban.length ? `<b>Champions ${ban.length > 3 ? ban.length + " times" : ban.map((y) => `’${String(y).slice(-2)}`).join(" ")}</b>` : ""}</span></button>`;
    }).join("");
  return `<div class="cmp cmp-${g}${sea === "winter" && cold ? " cold" : ""}" role="group" aria-label="${t.n} campus" style="--a:${cloth(t.c1)};--b:${cloth(alt(t))};--sc:${t.c1}"><div class="cin">${h}</div></div>`;
}

/* ---------- the field ---------- */
// One rendered stadium seen from the press box. Yard positions go through the same camera the render used.
const FCAM = (() => {
  const p = Math.atan2(62, 119),
    c = Math.cos(p),
    s = Math.sin(p);
  return (x, y, z = 0) => {
    const d = (y + 95) * c + (62 - z) * s,
      q = (z - 62) * c + (y + 95) * s;
    return [1100 + (2310 * (x - 50)) / d, 532 - (2310 * q) / d, 2310 / d];
  };
})();
const quad = (a, b, c, d) =>
  "M" +
  [
    [a, b],
    [c, b],
    [c, d],
    [a, d],
  ]
    .map(([x, y]) => FCAM(x, y).slice(0, 2).map(r1).join(" "))
    .join("L") +
  "Z";
// lettering laid on the turf: the text's own x and y axes follow the field at that point
const paint = (t, x, y, h, rot, at, w = 1) => {
  const [ox, oy] = FCAM(x, y),
    [ux, uy] = FCAM(x + Math.cos(rot), y + Math.sin(rot)),
    [vx, vy] = FCAM(x + Math.sin(rot), y - Math.cos(rot)),
    k = h / 100,
    j = k * w;
  return `<text transform="matrix(${[(ux - ox) * j, (uy - oy) * j, (vx - ox) * k, (vy - oy) * k].map((v) => v.toFixed(4)).join(" ")} ${r1(ox)} ${r1(oy)})" text-anchor="middle" y="36" font-size="100" ${at}>${t}</text>`;
};
// [yards behind the ball, yards across, pose]. Poses: 0 down lineman, 1 ready, 2 split out, 3 quarterback, 4 runner.
const FORM = {
  base: [
    [
      [1.2, -9.9, 0],
      [1.2, -5, 0],
      [1.2, 0, 0],
      [1.2, 5, 0],
      [1.2, 9.9, 0],
      [1.2, 14.9, 0],
      [3, 0, 3],
      [8, 3, 1],
      [1.2, -20, 2],
      [1.2, 22, 2],
      [2.5, -15, 1],
    ],
    [
      [1.3, -8, 0],
      [1.3, -2.6, 0],
      [1.3, 2.6, 0],
      [1.3, 8, 0],
      [5, -11, 1],
      [5, 0, 1],
      [5, 11, 1],
      [5, -20, 1],
      [5, 22, 1],
      [12, -9, 1],
      [12, 10, 1],
    ],
  ],
  gun: [
    [
      [1.2, -9.9, 0],
      [1.2, -5, 0],
      [1.2, 0, 0],
      [1.2, 5, 0],
      [1.2, 9.9, 0],
      [6.5, 0, 3],
      [6.5, 5, 1],
      [1.2, -21, 2],
      [1.2, 23, 2],
      [2.4, -15.5, 2],
      [2.4, 17, 2],
    ],
    [
      [1.3, -9, 0],
      [1.3, -3, 0],
      [1.3, 3, 0],
      [1.3, 9, 0],
      [5.5, -5, 1],
      [5.5, 5, 1],
      [6, -21, 1],
      [6, 23, 1],
      [6, -15, 1],
      [6, 17, 1],
      [14, 1, 1],
    ],
  ],
  jam: [
    [
      [1.2, -9.9, 0],
      [1.2, -5, 0],
      [1.2, 0, 0],
      [1.2, 5, 0],
      [1.2, 9.9, 0],
      [1.2, 14.9, 0],
      [1.2, -14.9, 0],
      [2.8, 0, 3],
      [6, 0, 1],
      [9, 0, 1],
      [1.2, 22, 2],
    ],
    [
      [1.3, -12.5, 0],
      [1.3, -7.3, 0],
      [1.3, -2.4, 0],
      [1.3, 2.4, 0],
      [1.3, 7.3, 0],
      [1.3, 12.5, 0],
      [4.5, -9, 1],
      [4.5, 0, 1],
      [4.5, 9, 1],
      [3.5, 22, 1],
      [8.5, 2.6, 1],
    ],
  ],
};
function field(L) {
  const g = typeof myGame === "function" && G && G.s ? myGame() : null,
    neu = !!(g && g.n && g.h === L.t[0]),
    goal = L.ds >= 100 - L.y,
    by = L.p === 0 ? L.y : 100 - L.y,
    dir = L.p === 0 ? 1 : -1,
    fd = goal ? (dir > 0 ? 100 : 0) : by + dir * L.ds,
    h = T[L.t[0]],
    a = T[L.t[1]],
    o = T[L.t[L.p]],
    down = L.over ? "" : L.k2 ? "Two-point try" : `${ordn(Math.min(4, L.dn))} & ${goal ? "goal" : L.ds}`,
    foc = L.over ? 1100 : FCAM(cl(by + dir * (lay() === "t" ? 3 : 7), 0, 100), 24)[0];
  const ez = (t, x, rot) =>
    paint(t.n.toUpperCase(), x, 26.67, t.n.length > 14 ? 4.2 : t.n.length > 10 ? 5 : 5.8, rot, `class="tfz" fill="${on(h.c1)}"`);
  let s =
      (neu
        ? ""
        : paint(
            h.a,
            50,
            26.67,
            h.a.length > 3 ? 10 : 12,
            0,
            `class="tfz" fill="${h.c1}" stroke="#f1efe6" stroke-width="6" paint-order="stroke"`,
            0.56,
          )) +
      ez(h, -5, Math.PI / 2) +
      ez(neu ? a : h, 105, -Math.PI / 2),
    pl = "";
  if (!L.over) {
    s += `<path d="${quad(Math.min(by, fd), 0, Math.max(by, fd), 53.33)}" fill="#fff" opacity=".07"/><path d="${quad(by - 0.13, 0, by + 0.13, 53.33)}" fill="#1b4fc4" opacity=".85"/><path d="${quad(fd - 0.15, 0, fd + 0.15, 53.33)}" fill="#f5cf2e" opacity=".94"/>`;
    s += paint(
      down,
      cl(by - dir * (lay() === "t" ? 6.5 : 9), 7, 93),
      4.3,
      lay() === "t" ? 4.6 : 5.4,
      0,
      'class="tfd" fill="#fff"',
      0.62,
    );
    const fm = FORM[L.ds <= 2 || L.y >= 97 ? "jam" : (L.dn >= 3 && L.ds >= 6) || (L.dn === 2 && L.ds >= 9) ? "gun" : "base"],
      P = [];
    fm[0].forEach(([y, x, k]) => P.push([by - dir * y, 26.67 + x, k, 0]));
    fm[1].forEach(([y, x, k]) => P.push([by + dir * y, 26.67 + x, k, 1]));
    P.sort((p, q) => q[1] - p[1]);
    let sh = "";
    // Home wears its color, the road team wears white with its own helmet.
    P.forEach(([x, y, k, d]) => {
      const t = L.t[d ? 1 - L.p : L.p],
        hm = t === L.t[0],
        [X, Y, sc] = FCAM(cl(x, -9, 109), y),
        z = 2.6 * 1.42 * sc;
      sh += `<ellipse cx="${r1(X + z * 0.1)}" cy="${r1(Y + 1)}" rx="${r1(z * 0.27)}" ry="${r1(z * 0.085)}"/>`;
      pl += `<i class="fpl" style="left:${((X - z / 2) / 22).toFixed(2)}%;top:${((Y - z * 0.839) / 8).toFixed(2)}%;width:${(z / 22).toFixed(2)}%;--p:${k * 25}%;--j:${hm ? cloth(T[t].c1) : "#f3f2ee"};--h:${cloth(lum(T[t].c1) > 0.7 ? T[t].c2 : T[t].c1)}${(d ? -dir : dir) < 0 ? ";scale:-1 1" : ""}"></i>`;
    });
    const [bx, b2] = FCAM(by, 26.2);
    s += `<g fill="#04120a" opacity=".42">${sh}</g><ellipse cx="${r1(bx)}" cy="${r1(b2 - 2)}" rx="7" ry="4.200" fill="#6b3517" stroke="#2a1408"/>`;
  }
  const l = L.log && L.log[L.log.length - 1];
  let cf = "";
  if (L.over || (l && l.k === "s")) {
    const c = T[L.t[L.over ? (L.s[0] >= L.s[1] ? 0 : 1) : l.p]];
    for (let i = 0; i < 60; i++)
      cf += `<path d="M${r1(foc - 800 + hsh(i, 81) * 1600)} ${r1(20 + hsh(i, 82) * 560)}l${r1(hsh(i, 83) * 12 - 6)} ${r1(5 + hsh(i, 84) * 7)}" stroke="${i % 2 ? c.c1 : alt(c)}" stroke-width="5"/>`;
  }
  return `<div class="field fv" role="img" aria-label="${L.over ? "Final" : `Ball at ${yl(L.y)}, ${o.n} possession, ${down}`}" style="--a:${cloth(h.c1)};--b:${cloth(alt(h))};--c:${cloth(a.c1)}"><div class="ffin" style="--f:${(foc / 2200).toFixed(4)}"><i class="sim" style="--d:url(scenes/field0.webp);--n:url(scenes/field1.webp)"></i>${["a", "b", "c"].map((m) => `<i class="sti" style="--m:url(scenes/field_${m}.webp);background:var(--${m})"></i>`).join("")}<svg viewBox="0 0 2200 800" aria-hidden="true">${s}</svg>${pl}${cf ? `<svg viewBox="0 0 2200 800" aria-hidden="true">${cf}</svg>` : ""}</div>${L.over ? "" : `<div class="fbar" aria-hidden="true" style="--h:${h.c1};--v:${a.c1}"><i style="left:${by}%"></i></div>`}</div>`;
}

/* ---------- the conference map ---------- */
// Every school's town, longitude west then latitude north.
const LOC = {};
`ALA 87.5 33.2 ARK 94.2 36.1 AUB 85.5 32.6 FLA 82.3 29.6 UGA 83.4 33.9 UK 84.5 38 LSU 91.2 30.4 MSST 88.8 33.5 MIZ 92.3 38.9 OU 97.4 35.2 MISS 89.5 34.4 SC 81 34 TENN 83.9 36 TEX 97.7 30.3 TAMU 96.3 30.6 VAN 86.8 36.1 ILL 88.2 40.1 IND 86.5 39.2 IOWA 91.5 41.7 MD 76.9 39 MICH 83.7 42.3 MSU 84.5 42.7 MINN 93.2 45 NEB 96.7 40.8 NU 87.7 42.1 OSU 83 40 ORE 123.1 44.1 PSU 77.9 40.8 PUR 86.9 40.4 RUTG 74.4 40.5 UCLA 118.4 34.1 USC 118.1 33.9 WASH 122.3 47.7 WIS 89.4 43.1 BC 71.2 42.3 CAL 122.3 37.9 CLEM 82.8 34.7 DUKE 78.9 36 FSU 84.3 30.4 GT 84.4 33.8 LOU 85.8 38.2 MIA 80.3 25.7 UNC 79.1 35.9 NCST 78.7 35.8 PITT 80 40.4 SMU 96.8 32.8 STAN 122.2 37.4 SYR 76.1 43 UVA 78.5 38 VT 80.4 37.2 WAKE 80.3 36.1 ARIZ 110.9 32.2 ASU 111.9 33.4 BAY 97.1 31.5 BYU 111.6 40.3 CIN 84.5 39.1 COLO 105.3 40 HOU 95.3 29.7 ISU 93.6 42 KU 95.2 39 KSU 96.6 39.2 OKST 97.1 36.1 TCU 97.4 32.7 TTU 101.9 33.6 UCF 81.2 28.6 UTAH 111.8 40.8 WVU 80 39.6 BSU 116.2 43.6 CSU 105.1 40.6 FRES 119.7 36.8 ORST 123.3 44.6 SDSU 117.1 32.8 TXST 97.9 29.9 USU 111.8 41.7 WSU 117.2 46.7 ARMY 74 41.4 CLT 80.7 35.3 ECU 77.4 35.6 FAU 80.1 26.4 MEM 89.9 35.1 NAVY 76.5 39 UNT 97.2 33.2 RICE 95.4 29.7 USF 82.4 28.1 TEM 75.2 40 TUL 90.1 29.9 TLSA 95.9 36.2 UAB 86.8 33.5 UTSA 98.6 29.6 AFA 104.9 39 HAW 119.5 26.4 NEV 119.8 39.5 UNM 106.6 35.1 NDSU 96.8 46.9 NIU 88.8 41.9 SJSU 121.9 37.3 UNLV 115.1 36.1 UTEP 106.5 31.8 WYO 105.6 41.3 APP 81.7 36.2 ARST 90.7 35.8 CCU 79 33.8 GASO 81.8 32.4 GAST 84.4 33.7 JMU 78.9 38.4 ULL 92 30.2 LT 92.6 32.5 MRSH 82.4 38.4 ODU 76.3 36.9 USA 88.2 30.7 USM 89.3 31.3 TROY 86 31.8 ULM 92.1 32.5 AKR 81.5 41.1 BALL 85.4 40.2 BGSU 83.6 41.4 BUFF 78.8 43 CMU 84.8 43.6 EMU 83.6 42.2 KENT 81.3 41.1 M-OH 84.7 39.5 OHIO 82.1 39.3 SAC 121.4 38.6 TOL 83.6 41.7 MASS 72.5 42.4 WMU 85.6 42.3 DEL 75.7 39.7 FIU 80.4 25.8 JVST 85.8 33.8 KENN 84.6 34 LIB 79.2 37.4 MTSU 86.4 35.8 MOST 93.3 37.2 NMSU 106.7 32.3 SHSU 95.5 30.7 WKU 86.5 37 ND 86.2 41.7 CONN 72.3 41.8`
  .split(" ")
  .forEach((v, i, x) => {
    if (i % 3 === 0) LOC[v] = [-x[i + 1], +x[i + 2]];
  });
// The lower 48, walked clockwise from Cape Flattery.
const USA =
  `124.7 48.4 123.1 48.2 122.8 49 116 49 110 49 104 49 97.2 49 95.2 49 95.2 49.4 94.6 48.7 92.9 48.6 91.4 48.1 89.6 48 91 47.2 92 46.7 90.8 46.9 89 46.9 88.4 47.4 87.8 47.5 88.4 46.9 87.4 46.5 86 46.7 84.9 46.5 84.4 46.5 83.6 46 84.7 45.9 86.5 45.9 87.3 45.4 88 44.6 87.2 45.2 87.6 44 87.9 43 87.6 41.8 86.9 41.7 86.3 42.3 86.500 43.6 86.2 44.7 85.5 45 84.8 45.7 83.500 45.3 83.300 44.3 83.900 43.7 82.9 44 82.5 43 83.1 42.1 83.4 41.7 82.5 41.4 81.2 41.8 79.8 42.3 78.9 42.9 79 43.3 77.5 43.3 76.3 43.5 76.2 44.1 74.9 45 71.500 45 70.900 45.300 70.300 46 70 46.7 69.2 47.4 68.300 47.3 67.8 47 67.8 45.7 67 44.9 68.5 44.3 70 43.8 70.700 43 70.900 42.4 70.500 41.8 70 42 70 41.600 71.200 41.5 72.900 41.2 73.700 40.9 72 41 73.900 40.5 74.1 39.7 74.9 38.95 75.5 39.5 75.1 38.5 75.9 37.2 76 38.3 76.4 39.2 76.4 38 76.3 37 75.9 36.5 75.6 35.3 76.600 34.7 77.900 33.9 79.1 33.3 80.5 32.4 81.300 31.4 81.400 30.4 80.600 28.4 80.050 26.8 80.200 25.7 81 25.1 81.800 26.1 82.700 27.6 82.700 28.9 83.900 30 85.200 29.7 86.400 30.4 88 30.3 89.500 30.3 89.300 29.300 90.200 29.100 91.500 29.500 93.800 29.700 95 29.2 96.6 28.4 97.300 27.500 97.200 25.9 99.1 26.4 99.6 27.6 100.7 29 101.500 29.8 102.700 29.7 103.200 29 104.500 29.6 105 30.7 106.500 31.8 108.200 31.8 108.200 31.3 111.100 31.3 114.800 32.500 117.1 32.5 118 33.700 118.500 34 120.600 34.6 121.900 36.6 122.500 37.7 123.700 38.900 124.400 40.400 124.100 41.900 124.500 42.8 124.100 44 123.900 46.2 124.100 46.9 124.700 48.4`
    .split(" ")
    .map(Number);
// Albers equal area, scaled so the country fills 1000 x 620.
const ALB = (() => {
  const R = Math.PI / 180,
    a = 29.5 * R,
    b = 45.5 * R,
    n = (Math.sin(a) + Math.sin(b)) / 2,
    C = Math.cos(a) ** 2 + 2 * n * Math.sin(a),
    r = (f) => Math.sqrt(C - 2 * n * Math.sin(f * R)) / n,
    r0 = r(37.5);
  return (lo, la) => {
    const t = n * (lo + 96) * R,
      q = r(la);
    return [505 + 1235 * q * Math.sin(t), 300 - 1235 * (r0 - q * Math.cos(t))];
  };
})();
const CFC = [
  "#c08a22",
  "#1f4f94",
  "#5a2f86",
  "#a12631",
  "#cf6426",
  "#2c7d78",
  "#4c7a37",
  "#b8902e",
  "#3a5a7c",
  "#8a3a62",
  "#7d7f86",
];
let MAPC = {};
// Paper territories: each point belongs to the nearest member school, with torn, pale edges. Drawn once per lineup.
function mapArt(set) {
  const key = set.join() + G.t.map((t) => t.c).join("");
  if (MAPC[set]?.key === key) return MAPC[set].url;
  const W = 800,
    H = 496,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return "";
  x.filter = "blur(5px)";
  x.fillStyle = "#fff";
  x.beginPath();
  for (let i = 0; i < USA.length; i += 2) x.lineTo(...ALB(-USA[i], USA[i + 1]).map((v) => v * 0.8));
  x.fill();
  x.filter = "none";
  const im = x.getImageData(0, 0, W, H),
    D = im.data,
    S = [];
  G.t.forEach((t, i) => {
    if (set.includes(t.c) && T[i].a !== "HAW") {
      const [a, b] = ALB(...LOC[T[i].a]).map((v) => v * 0.8);
      S.push([a, b, set.indexOf(t.c)]);
    }
  });
  const N = 128,
    la = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) la[i] = hsh(i, 77);
  const ns = (u, v) => {
    const a = Math.floor(u),
      b = Math.floor(v),
      f = u - a,
      g = v - b,
      s = f * f * (3 - 2 * f),
      t = g * g * (3 - 2 * g),
      k = (p, q) => la[((b + q) & 127) * 128 + ((a + p) & 127)];
    return (k(0, 0) * (1 - s) + k(1, 0) * s) * (1 - t) + (k(0, 1) * (1 - s) + k(1, 1) * s) * t;
  };
  const rgb = set.map((i) => [1, 3, 5].map((k) => parseInt(CFC[i].slice(k, k + 2), 16))),
    B = 16,
    cand = [];
  for (let j = 0; j < H / B; j++)
    for (let i = 0; i < W / B; i++) {
      const cx = i * B + B / 2,
        cy = j * B + B / 2,
        d = S.map((s) => [Math.hypot(s[0] - cx, s[1] - cy), s]).sort((p, q) => p[0] - q[0]),
        lim = [];
      if (d.length) {
        const o = d.find((e) => e[1][2] !== d[0][1][2]),
          m = (o ? o[0] : d[0][0]) + 60;
        for (const e of d) {
          if (e[0] > m) break;
          lim.push(e[1]);
        }
      }
      cand.push(lim);
    }
  for (let y = 0, k = 0; y < H; y++)
    for (let X = 0; X < W; X++, k += 4) {
      const al = D[k + 3] / 255;
      if (!al) continue;
      const n1 = ns(X / 9, y / 9),
        n2 = ns(X / 3.1 + 40, y / 3.1),
        big = ns(X / 60 + 9, y / 60 + 5),
        tear = (n1 - 0.5) * 0.3 + (n2 - 0.5) * 0.22,
        edge = al + tear * 0.8;
      if (edge < 0.42) {
        D[k + 3] = 0;
        continue;
      }
      const wx = X + (ns(X / 26 + 3, y / 26) - 0.5) * 26 + (n1 - 0.5) * 7,
        wy = y + (ns(X / 26, y / 26 + 50) - 0.5) * 26 + (n2 - 0.5) * 5;
      let b1 = 1e9,
        w1 = 0,
        b2 = 1e9,
        s1 = 0,
        s2 = 0;
      const cd = cand[Math.min(H / B - 1, (y / B) | 0) * (W / B) + ((X / B) | 0)];
      for (const s of cd) {
        const d = (s[0] - wx) ** 2 + (s[1] - wy) ** 2;
        if (d < b1) {
          if (s1 && s[2] !== w1) {
            b2 = b1;
            s2 = s1;
          }
          b1 = d;
          w1 = s[2];
          s1 = s;
        } else if (d < b2 && s[2] !== w1) {
          b2 = d;
          s2 = s;
        }
      }
      const gap = s2 ? (b2 - b1) / (2 * Math.max(14, Math.hypot(s1[0] - s2[0], s1[1] - s2[1]))) : 99,
        q = rgb[w1] || [120, 120, 120],
        fib = ns(X / 1.3, y / 16),
        scr = ns((X + y) / 44, (X - y) / 2.2);
      let v = 0.66 + big * 0.5 + (n2 - 0.5) * 0.16 + (fib - 0.5) * 0.14;
      if (scr > 0.84) v += 0.13;
      if (scr < 0.1) v -= 0.12;
      // torn paper: a dark seam, a pale fibre edge on one side, then the printed color
      const g2 = gap + (n2 - 0.5) * 3;
      let r = q[0] * v,
        g = q[1] * v,
        b = q[2] * v;
      if (g2 < 1.3) {
        r = 12;
        g = 14;
        b = 19;
      } else if (g2 < 3 + n1 * 2.4 || edge < 0.6 + n2 * 0.1) {
        const p = 186 + n2 * 50;
        r = p;
        g = p * 0.94;
        b = p * 0.84;
      } else if (g2 < 9) {
        const s = 0.72 + (0.28 * Math.max(0, g2 - 3)) / 6;
        r *= s;
        g *= s;
        b *= s;
      }
      D[k] = r;
      D[k + 1] = g;
      D[k + 2] = b;
      D[k + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  const o = document.createElement("canvas");
  o.width = W;
  o.height = H;
  const z = o.getContext("2d");
  z.shadowColor = "#000c";
  z.shadowBlur = 16;
  z.shadowOffsetY = 7;
  z.drawImage(c, 0, 0);
  MAPC[set] = { key, url: o.toDataURL("image/webp", 0.86) };
  return MAPC[set].url;
}
function confMap() {
  const mode = U.cmap || 0;
  const L = G.cf
      .map((c, i) => i)
      .filter((i) => i !== INDY() && mem(i).length)
      .sort((a, b) => cval(b) - cval(a)),
    set = (mode ? L.slice(5) : L.slice(0, 5)).sort((a, b) => a - b);
  if (!set.length) return "";
  const ph = lay() === "t",
    w = Math.min(innerWidth - (ph ? 32 : 40), 1200),
    k = w / 1000,
    taken = [],
    boxes = [];
  const hit = (x, y, a, b) => boxes.some((q) => x < q[0] + q[2] && q[0] < x + a && y < q[1] + q[3] && q[1] < y + b);
  let dots = "",
    tx = "",
    lb = "";
  G.t.forEach((t, i) => {
    if (set.includes(t.c)) {
      const [a, b] = ALB(...LOC[T[i].a]);
      if (!ph || i === G.u) boxes.push([a * k - 6, b * k - 6, 12, 12]);
    }
  });
  set.forEach((i) => {
    const P = mem(i)
        .filter((t) => T[t].a !== "HAW")
        .map((t) => ALB(...LOC[T[t].a])),
      n = G.cf[i].n,
      s = ph ? 16 : 26,
      W = n.length * s * 0.52 + 8;
    let best = null;
    P.forEach((a) => {
      const c = P.reduce((q, b) => q + Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / 14000), 0);
      [
        [0, 0],
        [0, -34],
        [0, 34],
        [50, 0],
        [-50, 0],
      ].forEach(([dx, dy]) => {
        const x = cl((a[0] + dx) * k, W / 2 + 4, w - W / 2 - 4),
          y = (a[1] + dy) * k;
        if (!hit(x - W / 2, y - s * 0.6, W, s * 1.2) && (!best || c - Math.abs(dy) / 90 > best[0]))
          best = [c - Math.abs(dy) / 90, x, y];
      });
    });
    if (!best) return;
    const [, x, y] = best;
    boxes.push([x - W / 2, y - s * 0.6, W, s * 1.2]);
    lb += `<b class="mcl" style="left:${r1((x / w) * 100)}%;top:${r1((y / (k * 620)) * 100)}%;font-size:${s}px">${n}</b>`;
  });
  G.t
    .map((t, i) => i)
    .filter((i) => set.includes(G.t[i].c))
    .sort((a, b) => (b === G.u) - (a === G.u) || G.t[b].p - G.t[a].p)
    .forEach((i) => {
      const [X, Y] = ALB(...LOC[T[i].a]),
        x = X * k,
        y = Y * k,
        me = i === G.u,
        mv = T[i].c !== G.t[i].c,
        s = me ? 16 : ph ? 6 : 10,
        a = T[i].a,
        W = a.length * 8.4 + 4;
      dots += `<i class="${me ? "me" : mv ? "mv" : ""}" style="left:${r1(X / 10)}%;top:${r1(Y / 6.2)}%;--s:${s}px;background:${T[i].c1};border-color:${alt(T[i])}"></i>`;
      if (ph && !me && !mv) return;
      for (const [dx, dy] of [
        [s / 2 + 2, -8],
        [-W - s / 2 - 2, -8],
        [-W / 2, s / 2],
        [-W / 2, -s / 2 - 16],
      ]) {
        if (x + dx < 0 || x + dx + W > w) continue;
        if (!hit(x + dx, y + dy, W, 16)) {
          boxes.push([x + dx, y + dy, W, 16]);
          tx += `<span class="${me ? "me" : mv ? "mv" : ""}" style="left:${r1(((x + dx) / w) * 100)}%;top:${r1(((y + dy) / (k * 620)) * 100)}%">${a}</span>`;
          break;
        }
      }
    });
  return `${seg("cmap", mode, ["Power leagues", "Everyone else"])}<div class="cmap"><img src="${mapArt(set)}" alt="Map of the United States showing which conference holds each part of the country" width="1000" height="620">${dots}${lb}${tx}</div><div class="cleg">${set.map((i) => `<span><i style="background:${CFC[i]}"></i>${G.cf[i].n} <em>${mem(i).length}</em></span>`).join("")}</div>`;
}

/* ---------- facility signs ---------- */
// Six flat pictures, 160 by 96, in school colors. Each gains parts as its level (0 to 10) goes up.
function facArt(k, v) {
  const t = T[G.u],
    a = t.c1,
    b = cr(t.c1, t.c2) > 1.5 ? t.c2 : "#f2b632",
    W = "#fff",
    D = "#15191f",
    R_ = (x, y, w, h, f, e = "") => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${f}" ${e}/>`,
    P_ = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`,
    n = (lo, hi) => Math.round(lo + ((hi - lo) * v) / 10),
    row = (c, f) => Array.from({ length: c }, (_, i) => f(i)).join("");
  let s = "";
  if (k === "st") {
    const tr = n(1, 5);
    s = row(tr, (i) => {
      const y = 70 - i * 11,
        x = 34 - i * 6;
      return P_(`M${x - 6} ${y - 9}H${166 - x}L${160 - x} ${y + 2}H${x}z`, i % 2 ? b : a) + P_(`M${x - 6} ${y - 9}H${166 - x}v-2H${x - 6}z`, W);
    });
    if (v > 4)
      s += [14, 146].map((x) => R_(x - 1.5, 14, 3, 60, D) + R_(x - 9, 6, 18, 11, W) + R_(x - 7, 8, 14, 3, "#ffd75a") + R_(x - 7, 12, 14, 3, "#ffd75a")).join("");
    if (v > 7) s += R_(52, 5, 56, 18, D) + R_(55, 8, 24, 12, a) + R_(81, 8, 24, 12, b);
    s += P_("M10 74H150L160 96H0z", "#1f8a45") + row(6, (i) => P_(`M${30 + i * 20} 74h2l${r1((i - 2.5) * 4)} 22h-2z`, W));
  } else if (k === "tr") {
    const p = n(1, 4);
    s = R_(0, 78, 160, 18, D) + R_(18, 24, 124, 54, W) + R_(18, 24, 124, 8, a) + R_(18, 32, 124, 3, b);
    s += R_(34, 54, 92, 5, D) + row(p, (i) => [46 - i * 7, 109 + i * 7].map((x) => R_(x, 56.5 - (22 - i * 3), 5, (22 - i * 3) * 2, i % 2 ? b : a, `stroke="${D}" stroke-width="1"`)).join(""));
    if (v > 6) s += P_("M60 24L80 8l20 16z", a) + R_(78.500, 2, 3, 10, D);
  } else if (k === "lk") {
    s = R_(0, 74, 160, 22, D) + R_(30, 52, 100, 22, a) + R_(38, 40, 84, 18, a) + R_(42, 52, 37, 12, b) + R_(81, 52, 37, 12, b) + R_(24, 46, 14, 30, a, `stroke="${W}" stroke-width="1.5"`) + R_(122, 46, 14, 30, a, `stroke="${W}" stroke-width="1.5"`);
    s += R_(80 - n(14, 32), 8, n(14, 32) * 2, 24, D) + R_(83 - n(14, 32), 11, n(14, 32) * 2 - 6, 18, "#1f8a45") + R_(79, 11, 2, 18, W);
    if (v > 3) s += R_(143, 30, 3, 46, W) + P_("M135 30l4-14h11l4 14z", "#ffd75a");
    if (v > 6) s += R_(6, 34, 14, 40, W) + row(3, (i) => R_(8, 37 + i * 12, 10, 8, i % 2 ? a : b));
  } else if (k === "ac") {
    const c = n(3, 7),
      w = 116 / c;
    s = R_(0, 82, 160, 14, D) + P_("M14 34L80 6l66 28z", a) + P_("M52 30L80 18l28 12z", b) + R_(16, 34, 128, 6, W) + R_(16, 40, 128, 36, a) + row(c, (i) => R_(22 + i * w + w / 2 - 5, 40, 10, 36, W)) + R_(12, 76, 136, 6, W);
    if (v > 6) s += R_(78.500, 0, 3, 9, D) + P_("M81 0h16l-4 4 4 4H81z", b);
  } else if (k === "rc") {
    const p = n(2, 8);
    s = R_(12, 8, 136, 62, W) + R_(12, 8, 136, 9, a) + P_("M26 30l22-6 26 4 28-5 30 6 2 16-12 14-20-2-10 6-22-8-30-2-12-10z", "#c9d3da");
    s += row(p, (i) => {
      const x = 34 + hsh(i, 5) * 92,
        y = 32 + hsh(i, 6) * 22;
      return P_(`M${r1(x)} ${r1(y)}l-4.500-7a5 5 0 1 1 9 0z`, i % 2 ? "#d8412f" : a, `stroke="${W}" stroke-width=".8"`);
    });
    s += R_(0, 78, 160, 18, D) + R_(100, 66, 34, 12, a) + P_("M96 60q21-9 42 0v6h-9v-4h-24v4h-9z", b) + R_(24, 64, 46, 14, b) + R_(28, 60, 38, 4, W);
  } else {
    s = R_(0, 80, 160, 16, D) + R_(24, 30, 112, 50, W) + R_(24, 30, 112, 7, a) + R_(68, 58, 24, 22, D) + R_(79, 58, 2, 22, W);
    s += row(n(1, 3), (i) => [30, 98].map((x) => R_(x + i * 12, 44, 8, 10, "#7cc5e8") + (v > 5 ? R_(x + i * 12, 60, 8, 10, "#7cc5e8") : "")).join(""));
    s += R_(58, 6, 44, 34, a, `stroke="${W}" stroke-width="2"`) + P_("M62 24h9l4-9 7 17 5-11 2 3h9", "none", `stroke="${onA(a)}" stroke-width="3"`);
  }
  return `<svg viewBox="0 0 160 96" aria-hidden="true">${s}</svg>`;
}
const onA = (c) => (cr(c, "#ffffff") >= 3 ? "#ffffff" : "#15171a");
