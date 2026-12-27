// Interface: every screen is a function returning HTML; clicks route through A via data-a="name|args".
const $ = (s) => document.querySelector(s);
const U = {
  v: "home",
  pos: -1,
  rt: "board",
  rp: -1,
  rs: 0,
  rn: 40,
  lg: "poll",
  cf: -1,
  tree: 0,
  pp: -1,
  pn: 10,
  pt: "all",
  spd: 0,
  run: 0,
  slot: 0,
  m: null,
  wz: null,
};
const sgn = (n) => (n > 0 ? "+" : "") + Math.round(n * 10) / 10,
  stars = (s) => `<span class="stars" role="img" aria-label="${s} star">${"★".repeat(s)}</span>`;
const card = (t, b, o = {}) =>
  `<section class="card ${o.c || ""}" style="${o.h ? `--h:${o.h};` : ""}${o.d ? "--ho:#1a1405" : o.h === "var(--c1)" ? "--ho:var(--on)" : ""}"><header><h2>${t}</h2>${o.r ? `<span>${o.r}</span>` : ""}</header>${o.raw ? b : `<div class="bd">${b}</div>`}</section>`;
const meter = (n, v, c) =>
  `<div class="mt"><span>${n}</span><div class="bar" style="--f:${c || (v < 35 ? "var(--lo)" : v < 50 ? "var(--mid)" : v < 75 ? "var(--bf)" : "var(--hi)")}"><i style="width:${cl(v, 0, 100)}%"></i></div><b>${Math.round(v)}</b></div>`;
const seg = (a, k, o) =>
  `<div class="seg">${o.map((x, i) => `<button data-a="${a}|${i}" aria-pressed="${k === i}">${x}</button>`).join("")}</div>`;
const tmb = (i, x) => `<button class="tm" data-a="team|${i}">${helm(i, 30)}<span>${x || T[i].n}</span></button>`;
// A school as a small painted label, a photo frame, and school colors made safe to read on the page (see the notes in style.css).
const onT = (c) => (cr(c, "#ffffff") >= 4.5 ? "#ffffff" : cr(c, "#15171a") >= 4.5 ? "#15171a" : "#000000");
const tag = (i, x) => `<span class="tag" style="--t:${T[i].c1};--o:${onT(T[i].c1)}">${x || T[i].a}</span>`;
const ph = (p, t, s = 50, a = "") => `<span class="ph" ${a}>${face(p, t, s)}</span>`;
const tc = (i) => `--t:${T[i].c1};--o:${onT(T[i].c1)}`,
  phc = (c, t, s = 64) => `<span class="ph" style="width:${s}px;height:${s}px">${coachFace(c, t, s)}</span>`;
// band: a full-width strip of school color inside a page. Everything inside turns to the field's text color.
const band = (b, c = "") => `<div class="fld onf ${c}"><div class="wrap">${b}</div></div>`,
  bigN = (n, l) => `<p class="hrs"><b>${n}</b><span>${l}</span></p>`,
  vit = (L) =>
    `<dl class="vit">${L.filter(Boolean)
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
      .join("")}</dl>`;
const mixC = (a, b, k) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const darker = (t, bg) => {
    if (cr(t.c1, bg) >= 4.6) return t.c1;
    if (cr(t.c2, bg) >= 4.6) return t.c2;
    let c = t.c1;
    for (let k = 0.1; k < 1 && cr(c, bg) < 4.6; k += 0.05) c = mixC(t.c1, "#000000", k);
    return c;
  },
  brighter = (t, bg) => (cr(t.c1, bg) >= 4.6 ? t.c1 : cr(t.c2, bg) >= 4.6 && !gray(t.c2) ? t.c2 : "#f3f1ec");
const gray = (c) => {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return Math.max(...v) - Math.min(...v) < 34;
};
let tt;
function toast(m) {
  if (!m) return;
  $("#toast").innerHTML = `<div class="toast${G && G.live && !G.live.over && U.v === "game" ? " up" : ""}">${m}</div>`;
  clearTimeout(tt);
  tt = setTimeout(() => ($("#toast").innerHTML = ""), 3200);
}

/* ---------- saving ---------- */
const LS = {
  g: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  s: (k, v) => {
    try {
      localStorage.setItem(k, v);
      return 1;
    } catch (e) {
      return 0;
    }
  },
  d: (k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};
const mts = () => {
  try {
    return JSON.parse(LS.g("cd_meta") || "{}");
  } catch (e) {
    return {};
  }
};
async function pack(o) {
  const j = JSON.stringify(o);
  if (!self.CompressionStream) return "j" + j;
  const b = new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return "z" + btoa(s);
}
async function unpack(s) {
  if (s[0] === "j") return JSON.parse(s.slice(1));
  const b = Uint8Array.from(atob(s.slice(1)), (c) => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
}
// Local writes and account uploads run separately, so a slow account can never block a local save.
let cloud = null,
  cloudM = {},
  cloudWait = !!(self.claude && self.claude.use),
  own = {},
  base = {},
  gen = [0, 0, 0],
  bad = {},
  sv,
  sp = null,
  again = 0,
  up = null,
  upNext = null,
  upAt = 0,
  upT;
const info = () => ({
  t: G.u,
  y: G.y,
  w: G.ph === "off" ? STG[G.os] : "Week " + G.w,
  r: rec(my()),
  n: me().n,
  ...(G.mine ? { cs: { n: G.mine.n, c1: G.mine.c1 } } : {}),
  at: Date.now(),
  sid: (G.sid = G.sid || Math.random().toString(36).slice(2)),
});
let dirty = 0;
function save(now) {
  dirty = 1;
  clearTimeout(sv);
  sv = setTimeout(doSave, now ? 0 : 700);
}
function doSave() {
  clearTimeout(sv);
  if (!G || G.tmp) return Promise.resolve();
  if (sp) {
    again = 1;
    return sp;
  }
  sp = (async () => {
    do {
      again = 0;
      if (!G) break;
      dirty = 0;
      const sl = U.slot,
        m = info();
      try {
        const s = await pack(G);
        const ok = LS.s("cd_" + sl, s);
        if (ok) {
          const a = mts();
          a[sl] = m;
          LS.s("cd_meta", JSON.stringify(a));
        }
        U.nosave = !ok && !cloud;
        upNext = { sl, s, m };
      } catch (e) {
        console.warn("save", e);
      }
    } while (again);
  })().finally(() => {
    sp = null;
    upload();
  });
  return sp;
}
// Leaving the page: write at once, uncompressed, because compression would finish too late.
function flush() {
  if (!G || G.tmp || U.ex || !(dirty || sp || (G.live && !G.live.over))) return;
  const a = mts(),
    m = info();
  if (LS.s("cd_" + U.slot, "j" + JSON.stringify(G))) {
    a[U.slot] = m;
    LS.s("cd_meta", JSON.stringify(a));
  }
  doSave();
}
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flush();
});
const slow = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);
// Every upload writes its chunks under a fresh name and switches the index last, so an interrupted upload leaves the old copy whole.
// Before writing it rereads the index: own[slot] is the version this device last read or wrote ('force' = the player chose to replace it).
// If another device has saved since, nothing is written and the player picks which copy to keep.
const chunk = (i, c, k) => `${cloud.root}/s${i}${c.ab || ""}_${k}`,
  ix = (i) => cloud.doc(`${cloud.root}/s${i}`);
const drop = async (i, c) => {
  for (let k = 0; k < (c.n || 0); k++) await slow(cloud.doc(chunk(i, c, k)).delete(), 15000);
};
function setCl(v) {
  if (U.cl !== v) {
    U.cl = v;
    if (G && U.v === "program" && !U.m) render();
    if (v === "conflict" && G) toast("This dynasty was also played somewhere else. See Program to choose which copy to keep.");
  }
}
function upload(force) {
  if (up || !cloud || !upNext) return up || Promise.resolve();
  const w = upAt + 20000 - Date.now();
  if (w > 0 && !force) {
    clearTimeout(upT);
    upT = setTimeout(() => upload(), w + 50);
    return Promise.resolve();
  }
  const job = upNext,
    { sl, s, m } = job,
    g = gen[sl],
    live = () => gen[sl] === g;
  upNext = null;
  upAt = Date.now();
  up = (async () => {
    const x = { ...m, n: Math.ceil(s.length / 150000), ab: "v" + Math.random().toString(36).slice(2, 8) };
    try {
      const d = await slow(ix(sl).get(), 15000),
        c = d.exists ? d.data() : null,
        o = own[sl];
      if (c && !(o === "force" || c.at === o || (o == null && (!c.sid || c.sid === m.sid) && c.at <= (base[sl] || 0)))) {
        cloudM[sl] = c;
        setCl("conflict");
        up = null;
        return;
      }
      for (let k = 0; k < x.n && live(); k++)
        await slow(cloud.doc(chunk(sl, x, k)).set({ at: m.at, d: s.slice(k * 150000, (k + 1) * 150000) }), 20000);
      if (live()) await slow(ix(sl).set(x), 20000);
      if (live()) {
        cloudM[sl] = x;
        own[sl] = m.at;
        setCl("ok");
        if (c) drop(sl, c).catch(() => {});
      } else {
        await slow(ix(sl).delete(), 15000);
        await drop(sl, x);
      }
    } catch (e) {
      if (live()) {
        setCl("late");
        upNext = upNext || job;
        console.warn("account save", e.message);
      }
      drop(sl, x).catch(() => {});
    }
    up = null;
    if (upNext) upload();
  })();
  return up;
}
async function connect() {
  try {
    const c = self.claude,
      [db, user] = await Promise.all([c.use("db"), c.use("user")]);
    const id = db && user && (await user.id());
    if (id) {
      const root = "data/users/" + id,
        M = {};
      for (let i = 0; i < 3; i++) {
        const s = await db.doc(`${root}/s${i}`).get();
        if (s.exists) M[i] = s.data();
      }
      cloudM = M;
      cloud = { doc: (p) => db.doc(p), root };
    }
  } catch (e) {
    console.warn("cloud", e);
  }
  cloudWait = false;
  if (!G) render();
  else save();
}
async function initCloud() {
  if (cloudWait)
    await slow(connect(), 12000).catch(() => {
      cloudWait = false;
      if (!G) render();
    });
}
async function fromCloud(i) {
  const d = await slow(ix(i).get(), 10000);
  if (!d.exists) throw new Error("gone");
  const c = d.data(),
    p = await Promise.all(Array.from({ length: c.n }, (_, k) => slow(cloud.doc(chunk(i, c, k)).get(), 15000)));
  if (p.some((q) => !q.exists || q.data().at !== c.at)) throw new Error("incomplete");
  cloudM[i] = c;
  return { s: p.map((q) => q.data().d).join(""), at: c.at };
}
async function load(i, old) {
  if (U.ld) return;
  if (cloudWait) return toast("Checking your account for saves. One moment.");
  const a = mts()[i],
    c = cloudM[i];
  let s = null,
    o = null;
  if (!old && c && (!a || c.at > a.at)) {
    U.ld = 1;
    toast("Loading.");
    try {
      const f = await fromCloud(i);
      s = f.s;
      o = f.at;
    } catch (e) {
      console.warn("load", e.message);
    }
    U.ld = 0;
    if (!s)
      return modal(
        "<h2>Could not reach your latest save</h2>",
        `<p>Your account holds a newer copy of this dynasty, and it did not load. Nothing has been changed.</p><div class="row"><button class="p" data-a="load|${i}">Try again</button>${LS.g("cd_" + i) ? `<button data-a="loadold|${i}">Open the older copy on this device</button>` : ""}</div>`,
      );
  } else {
    s = LS.g("cd_" + i);
    base[i] = a ? a.at : 0;
    if (!old && c && a && c.at <= a.at && (!c.sid || c.sid === a.sid)) o = c.at;
  }
  if (!s) return toast("That save could not be read.");
  let g;
  try {
    g = await unpack(s);
  } catch (e) {
    return toast("That save could not be read.");
  }
  G = g;
  G.rv = G.rv || {};
  G.cap = G.cap || [];
  RC = {};
  LU = null;
  U.slot = i;
  U.del = -1;
  U.cl = "";
  if (o == null) delete own[i];
  else own[i] = o;
  A.x();
  $("#toast").innerHTML = "";
  U.v = G.live && !G.live.over ? "game" : "home";
  render(1);
}

/* ---------- shell ---------- */
const NAV = [
  ["home", "Campus"],
  ["roster", "Roster"],
  ["recruiting", "Recruiting"],
  ["portal", "Portal"],
  ["staff", "Staff"],
  ["league", "League"],
  ["program", "Program"],
];
// The one gold button. Every screen and phase gets exactly one next step: t what is going on, b the button, a the action.
// Nothing here ever waits for an answer: whatever the player leaves alone, autoWeek() and autoStage() cover.
function next() {
  if (U.v === "game" && G.live) return gdGame();
  if (G.ph === "off") return gdOff();
  const g = myGame();
  if (g && !g.d) {
    const o = g.h === G.u ? g.a : g.h;
    return {
      t: `${g.nm || "Week " + G.w}: ${g.n || g.h === G.u ? "vs" : "at"} ${G.t[o].rk <= 25 ? "No. " + G.t[o].rk + " " : ""}${T[o].n}`,
      b: G.live && !G.live.over ? "Back to the game" : "Play the game",
      a: "play",
    };
  }
  return {
    t: g
      ? `Final: ${g.hs > g.as === (g.h === G.u) ? "won" : "lost"} ${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}. Week ${G.w} is done.`
      : G.w > 12 && G.w < 18 && banned(G.u)
        ? "Postseason ban. The building is very quiet."
        : G.w === 14
          ? "No title game for you. The bowl and playoff field comes next."
          : bye1()
            ? "First-round bye. You play in the quarterfinals next week."
            : G.w > 13
              ? "Your season is over. The playoff rolls on."
              : "Bye week. Your staff will recruit while you rest.",
    b: G.tmp ? "What now?" : G.w === 18 || seasonOut() ? "To the offseason" : "Next week",
    a: "adv",
  };
}
// no game this week, none coming: bowls and the playoff field are set in week 15
const seasonOut = () => {
  if (G.tmp || G.ph !== "season" || G.w < 15 || bye1()) return false;
  const g = myGame();
  return !g || (g.d && (!G.cfp || !G.cfp.includes(G.u) || (g.hs > g.as) !== (g.h === G.u)));
};
const bye1 = () => G.w === 15 && G.cfp && G.cfp.slice(0, 4).includes(G.u);
// School colors live on the root, because the derived ones (--field, --ac) are worked out there.
// The same color for dark mode: as strong as it can be with white text on it.
// Orange and gold cannot go dark without turning brown. At night those schools play on charcoal and keep their color for the trim.
const muddy = (c) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r > 150 && g > r * 0.3 && g < r * 0.92 && b < g * 0.75;
};
const fieldDk = (t) => {
  if (muddy(lum(t.c1) > 0.3 && lum(t.c2) < 0.12 ? t.c2 : t.c1)) return "#1b222c";
  const c = lum(t.c1) > 0.3 && lum(t.c2) < 0.12 ? t.c2 : t.c1;
  let f = mixC(c, "#0a0d12", 0.1);
  for (let k = 0.14; cr(f, "#ffffff") < 6.5 && k < 0.8; k += 0.04) f = mixC(c, "#0a0d12", k);
  return f;
};
function dress(t) {
  const de = document.documentElement.style;
  de.setProperty("--c1", t.c1);
  const c2 = cr(t.c1, t.c2) > 1.5 ? t.c2 : "#f2b632",
    ad = brighter(t, "#161c25");
  de.setProperty("--fd", lum(t.c1) > 0.3 && lum(t.c2) < 0.12 ? t.c2 : t.c1);
  de.setProperty("--on", onT(t.c1));
  de.setProperty("--sf", onT(t.c1) === "#ffffff" ? "#000" : "#fff");
  de.setProperty("--c2", c2);
  de.setProperty("--o2", onT(c2));
  de.setProperty("--h2", cr(t.c1, t.c2) >= 3 ? t.c2 : onT(t.c1));
  // signs: the active tab, the stripes. A shape can sit closer to the school color than text can.
  const s2 = cr(t.c1, t.c2) >= 2.4 ? t.c2 : onT(t.c1);
  de.setProperty("--s2", s2);
  de.setProperty("--os2", onT(s2));
  de.setProperty("--fk", fieldDk(t));
  // a red school's middling meter would read as a bad one, so it fills blue
  const red = (c) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    return r > 120 && r > 2.2 * g && r > 2.2 * b;
  };
  de.setProperty("--bl", red(t.c1) ? "#2478b5" : t.c1);
  de.setProperty("--bd", red(ad) ? "#5fb0de" : ad);
  de.setProperty("--acl", darker(t, "#e6e9ed"));
  de.setProperty("--acd", ad);
  de.setProperty("--oad", onT(ad));
  let f = t.c1;
  for (let k = 0.04; onT(t.c1) === "#ffffff" && cr(f, "#ffffff") < 6 && k < 0.5; k += 0.04) f = mixC(t.c1, "#000000", k);
  de.setProperty("--fl", f);
}
// the screen, then anything the rebuild has to say
function render(top) {
  draw(top);
  if (typeof rbTell === "function") rbTell();
}
function draw(top) {
  const y = scrollY,
    ae = document.activeElement,
    f = ae && ae.id,
    fa = ae && ae.dataset && ae.dataset.a,
    ls = $(".log") ? $(".log").scrollTop : 0;
  csSync(G ? G.mine : U.wz ? U.wz.cs : null);
  if (!G) {
    if (U.wz && U.wz.s > 0 && U.wz.t != null) dress(T[U.wz.t]);
    $("#app").innerHTML = U.wz ? wizard() : title();
    if (top) scrollTo(0, 0);
    return;
  }
  dress(T[G.u]);
  // a rank never breaks across two lines
  const nb = (h) => h.replace(/No\. (?=\d)/g, "No.\u00a0");
  const n = next(),
    bg = {
      home: (G.ev && !G.ev.done ? 1 : 0) + (G.wal && G.wal.o ? 1 : 0) + (G.ph === "season" && caseOpts().length ? 1 : 0),
      staff: G.ph === "off" && G.os > 1 ? (G.co[my().oc] ? 0 : 1) + (G.co[my().dc] ? 0 : 1) : 0,
    };
  const refocus = () => {
    const e =
      (f && document.getElementById(f)) ||
      (fa && [...document.querySelectorAll("#app [data-a]")].find((x) => x.dataset.a === fa));
    if (e) e.focus({ preventScroll: true });
  };
  if (U.v === "game" && G.live) {
    $("#app").innerHTML = nb(gameV() + gdBar());
    if (ls) $(".log").scrollTop = ls;
    if (top) scrollTo(0, 0);
    refocus();
    ARCADE.sync();
    if (typeof showNow === "function") showNow(); // SHOW hook 1: full-screen graphics (show.js)
    return;
  }
  $("#app").innerHTML =
    `${topBar(bg)}
 ${nb(VW[U.v]())}
 <div class="dock">${dockMenu(bg)}<div class="act"><div class="wrap"><p>${n.t}${gdLinks()}${U.nosave ? '<br><span class="m" style="color:#ffd2a8">This browser is blocking saves.</span>' : ""}</p><button class="${n.q ? "" : "gold"}" data-a="${n.a || "stage"}">${n.b}</button></div></div>${dockTabs(bg)}</div>`;
  const so = $(".step .on");
  if (so) so.parentElement.scrollLeft = so.offsetLeft - so.parentElement.offsetLeft - 50;
  scrollTo(0, top ? 0 : y);
  refocus();
  ARCADE.sync();
  if (typeof showNow === "function") showNow(); // SHOW hook 2
}
// One bar with the same tabs on every page. Phones get a slim strip on top and the tabs at the bottom, joined to the next step.
const NIC = {
  home: "M4 21V11l4-3V4l4-3 4 3v4l4 3v10h-6v-5h-4v5z",
  roster: "M8 2l4 2 4-2 6 4-3 6-2-1v11H7V11l-2 1-3-6z",
  recruiting: "M12 1l3.300 7 7.700.900-5.700 5.200 1.600 7.600L12 17.900l-6.900 3.800 1.600-7.600L1 8.900 8.700 8z",
  league: "M6 2h12v2h4v3c0 3-2 5-5 5.400A6 6 0 0 1 13.500 15v3H17v4H7v-4h3.500v-3A6 6 0 0 1 7 12.400C4 12 2 10 2 7V4h4zM4 6v1c0 1.500.700 2.700 2 3.200V6zm14 4.200c1.300-.500 2-1.700 2-3.200V6h-2z",
  more: "M3 4h18v4H3zM3 10h18v4H3zM3 16h18v4H3z",
};
const TAB5 = ["home", "roster", "recruiting", "league"];
const tabB = ([k, l], bg, ic) =>
  `<button data-a="go|${k}" ${U.v === k ? 'aria-current="page"' : ""}>${ic ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NIC[k]}"/></svg>` : ""}<span>${l}</span>${bg[k] ? `<i>${bg[k]}</i>` : ""}</button>`;
function topBar(bg) {
  const x = my(),
    ph_ = lay() === "t",
    w = G.ph === "off" ? "Offseason" : "Week " + G.w,
    rk = x.rk <= 25 ? "No. " + x.rk : "#" + x.rk,
    cash = `${G.cash < 0 ? "-" : ""}$${Math.abs(G.cash).toFixed(1)}M`;
  return `<header class="top"><div class="wrap">${helm(G.u, 38)}<div class="who"><h1>${T[G.u].n.length > { t: 9, m: 6, w: 99 }[lay()] ? T[G.u].a : T[G.u].n}</h1><p>${ph_ ? "" : G.y + ", "}${w}</p></div>${lay() === "t" ? "" : `<nav aria-label="Campus">${NAV.map((n) => tabB(n, bg)).join("")}</nav>`}<div class="nums"><div><b>${rec(x)}</b><span>Record</span></div><div><b>${rk}</b><span>Rank</span></div><div><b>${cash}</b><span>Cash</span></div></div></div></header>`;
}
const dockTabs = (bg) => {
  if (lay() !== "t") return "";
  const more = NAV.filter(([k]) => !TAB5.includes(k)),
    n = sum(more.map(([k]) => bg[k] || 0));
  return `<nav class="tabs" aria-label="Campus">${NAV.filter(([k]) => TAB5.includes(k))
    .map((x) => tabB(x, bg, 1))
    .join(
      "",
    )}<button data-a="navm" id="navm" aria-expanded="${!!U.nm}" ${more.some(([k]) => k === U.v) ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NIC.more}"/></svg><span>More</span>${n ? `<i>${n}</i>` : ""}</button></nav>`;
};
const dockMenu = (bg) =>
  lay() === "t" && U.nm
    ? `<div class="nmb" data-a="navm"></div><nav class="nmenu" aria-label="More pages">${NAV.filter(([k]) => !TAB5.includes(k))
        .map((x) => tabB(x, bg))
        .join("")}</nav>`
    : "";
const lay = () => (innerWidth < 620 ? "t" : innerWidth < 980 ? "m" : "w");

/* ---------- title and wizard ---------- */
function title() {
  const m = mts();
  const S = [0, 1, 2].map((i) => {
    const a = m[i],
      c = cloudM[i];
    return c && (!a || c.at > a.at) ? c : a;
  });
  const f = S.findIndex((x) => x),
    th = f >= 0 ? S[f].t : (U.th ?? (U.th = pick([TX.TENN, TX.MICH, TX.LSU, TX.UCLA, TX.CLEM, TX.WIS, TX.FLA, TX.WASH])));
  const none = !S.some((x) => x),
    slot = (s, i) =>
      s
        ? `<div class="ofc" style="${s.cs ? `--t:${s.cs.c1};--o:${onT(s.cs.c1)}` : tc(s.t)}"><h2>${s.cs ? s.cs.n.replace(/[<>&"]/g, "") : T[s.t].n}</h2><p>${s.n}<br>${s.y}, ${s.w}, ${s.r}</p><div class="row"><button class="p" data-a="load|${i}">Continue</button><button class="q" data-a="del|${i}">${U.del === i ? "Tap again to erase" : "Delete"}</button></div></div>`
        : `<div class="ofc e"><h2>Empty office</h2><p>${["The nameplate is blank and the phone already rings.", "Somebody left a whistle in the desk drawer.", "Good light. Bad carpet. Nobody has won here lately."][i]}</p><div class="row"><button class="${none && !i ? "p" : ""}" data-a="new|${i}">New dynasty</button></div></div>`;
  return `<div class="open"><div class="shot">${campus(th, lay(), 7, false)}</div><div class="wrap"><h1>Field Storm<br>Saturday</h1>${typeof satHome === "function" ? satHome() : ""}<div class="ofcs">${S.map(slot).join("")}</div><p class="fine">All 138 FBS schools and their 2026 conferences. School ratings are estimates made for this game, every player and coach is fictional, and no school is affiliated with it.</p></div></div>`;
}
// Easy, Medium or Hard. One tap in the wizard, and again on Old Main between seasons. What each one changes is in DF, engine.js.
const DFN = ["Easy", "Medium", "Hard"],
  DFX = [
    "Softer rivals, warmer recruits, a patient boss.",
    "A fair fight, on Saturdays and on the phone.",
    "Better rivals, colder recruits, less money, less patience.",
  ];
const dfPick = (d) =>
  `<div class="dfs" role="group" aria-labelledby="dfh"><h2 id="dfh">How hard do you want it?</h2>${DFN.map((n, i) => `<button data-a="wr|diff|${i}" aria-pressed="${d === i}"><b>${n}</b><span>${DFX[i]}</span></button>`).join("")}</div>`;
function wizard() {
  const w = U.wz;
  if (w.s === 0)
    return `<main class="pick"><div class="wrap"><div class="row sp"><h1>Choose your school</h1><div class="row"><button data-a="mks">Create a school</button><button class="q" data-a="menu">Back</button></div></div><div class="pk"><div class="cfl" role="group" aria-label="Conference">${CONFS.map((c, i) => `<button data-a="wc|${i}" aria-pressed="${w.c === i}">${c.n}</button>`).join("")}</div><div class="cf wall">${T.map((t, i) => (t.c === w.c ? `<button data-a="wt|${i}" style="${tc(i)}">${helm(i, 64)}<span class="h">${t.n}</span><small>${t.p >= 90 ? "Powerhouse" : t.p >= 78 ? "Contender" : t.p >= 64 ? "Solid" : t.p >= 48 ? "Building" : "Long climb"}, prestige ${t.p}</small></button>` : "")).join("")}</div></div></div></main>${gdAct({ t: `Not sure? ${T[gdPick()].n} is a good first job.`, b: "Start there", a: "wt|" + gdPick() })}`;
  const t = T[w.t],
    c2 = cr(t.c1, t.c2) > 1.5 ? t.c2 : "#f2b632",
    ad = brighter(t, "#161c25"),
    row = (n, x, m) => `<span class="b">${n}</span>${x}${m ? `<p class="m">${m}</p>` : ""}`;
  return `<div class="gdj" style="--c1:${t.c1};--fd:${lum(t.c1) > 0.3 && lum(t.c2) < 0.12 ? t.c2 : t.c1};--on:${onT(t.c1)};--c2:${c2};--h2:${cr(t.c1, t.c2) >= 3 ? t.c2 : onT(t.c1)};--acl:${darker(t, "#e6e9ed")};--acd:${ad};--oad:${onT(ad)}"><div class="hub"><div class="side fld">${lockup(t)}${vit(
    [
      ["Conference", CONFS[t.c].n],
      ["Prestige", t.p + " of 100"],
    ],
  )}<div class="gdnm"><label for="cn">Your name, coach</label><input type="text" id="cn" class="sig br" maxlength="28" value="${w.n}" autocomplete="off"></div>${rbPick(w)}${dfPick(w.r.diff)}<p>Also set: ${gdSets()}.</p><div class="row"><button data-a="wo" aria-expanded="${!!w.o}" aria-controls="wset">${w.o ? "Hide settings" : "Change settings"}</button><button data-a="mkc">Edit your coach</button><button class="q" data-a="ws0">Another school</button></div></div><div class="map">${campus(w.t, lay(), cl(Math.round(t.p / 12.5), 2, 8), false)}</div></div>
 ${w.o ? `<main><div class="wrap"><div class="deal" id="wset"><section><h2>Your background</h2><div class="chs">${BACK.map(
   (b, i) =>
     `<button class="ch" data-a="wb|${i}" aria-pressed="${w.b === i}">${b[0]}<small>${b[1]} ${Object.entries(b[2])
       .map(([k, v]) => SKILL.find((s) => s[0] === k)[1] + " +" + v)
       .join(", ")}</small></button>`,
 ).join("")}</div></section>
 <section><h2>House rules</h2><div class="pl">${row("NIL money", seg("wr|nil", w.r.nil, ["Off", "On"]), w.r.nil ? "One budget, three sizes of offer. Your staff handles the rest." : "You win with relationships and fit.")}${row("Transfer portal", seg("wr|portal", w.r.portal, ["Closed", "Open"]), w.r.portal ? "Three rounds after every Signing Day." : "Who you sign is who you have.")}${row("Realignment", seg("wr|re", w.r.re, ["Frozen", "Realistic", "Chaos"]), ["Conferences stay as they are in 2026.", "A move or two most years.", "Nobody is safe in June."][w.r.re])}</div></section></div></div></main>` : ""}${gdAct({ t: `${t.n} wants you.`, b: "Take the job", a: "begin" })}</div>`;
}

/* ---------- campus home ---------- */
const VW = {};
VW.home = () =>
  G.ph === "off"
    ? `<main class="home off">${offV()}</main>`
    : `${hub()}<main class="home"><div class="wrap stk">${walHome()}${nemHome()}${rbHome()}${heardV() /* STORY */}${needsV()}${ARCADE.home()}${moreV()}</div></main>`;
const lockup = (t) => {
  const w = Math.max(...t.n.split(" ").map((x) => x.length)),
    z = Math.round(Math.min(96, 292 / (w * 0.485)));
  return `<div class="lock"><h1 style="--ls:${z}px">${t.n} <span class="br" style="font-size:${Math.round(Math.min(z * 0.62, 56, 226 / (t.k.length * 0.4)))}px">${t.k}</span></h1></div>`;
};
// The hub: the campus is the scene, the school is painted across the corner, and Saturday's game runs underneath.
function hub() {
  return `<div class="hub"><div class="side fld">${lockup(T[G.u])}</div><div class="map">${campus(G.u, lay(), G.f)}</div>${feature()}</div>`;
}
function feature() {
  const g = myGame();
  if (!g)
    return `<div class="vs" style="grid-template-columns:minmax(0,1fr)"><div class="sd" style="--t:${T[G.u].c1};--o:${onT(T[G.u].c1)}"><span><span class="h">${offWk()[0]}</span>${offWk()[1]}</span></div></div>`;
  const o = g.h === G.u ? g.a : g.h,
    wp = myOdds(),
    sd = (i, r, e, x) =>
      `<${e} class="sd ${r}" style="--t:${T[i].c1};--o:${onT(T[i].c1)}" ${x}>${helm(i, 118)}<span><span class="h">${T[i].n}</span>${G.t[i].rk <= 25 ? "No. " + G.t[i].rk + ", " : ""}${rec(G.t[i])}</span></${e}>`,
    mine = g.h === G.u ? g.hs : g.as,
    th = g.h === G.u ? g.as : g.hs;
  return `<div class="vs">${sd(G.u, "", "div", "")}<div class="c">${g.nm || (isRiv(G.u, o) ? "Rivalry week" : "Week " + G.w)}, ${g.n ? "neutral site" : g.h === G.u ? "at home" : "on the road"}<span class="big">${g.d ? `${mine}-${th}` : wp + "%"}</span>${g.d ? (mine > th ? "Final, a win" : "Final, a loss") : "to win"}</div>${sd(o, "r", "button", `data-a="team|${o}"`)}</div>`;
}
const offWk = () =>
  G.w <= 13
    ? ["Bye week", "No game Saturday. Rest, heal and recruit."]
    : G.w < 18 && banned(G.u)
      ? ["Postseason ban", "The building is very quiet."]
      : G.w === 14
        ? ["Championship Saturday", "You are not in a title game. Bowl and playoff bids go out next."]
        : bye1()
          ? ["First-round bye", "A top-four seed earned you the week off. Rest up."]
          : ["Season complete", "Watch the bracket, work the phones, and get ready for the offseason."];
function evCard() {
  if (!G.ev) return "";
  const e = EV.find((x) => x.id === G.ev.id);
  if (!e) return "";
  const real = P(G.ev.p),
    p = real || evP(),
    d = G.ev.done,
    who = /\{(p|l|pos)\}/.test(evV(e.t) + evV(e.x)) && real;
  return `<section class="card sit" id="sit"><header><h2>On your desk</h2>${G.ev.arc ? `<span>${evTale()}</span>` : ""}</header><div class="bd ${d ? "" : "dkw"}"><div class="dk ${who ? "" : "np"}">${who ? `<button class="ph" data-a="pl|${real.i}" aria-label="${real.n}">${face(real, G.u, 240)}</button>` : ""}<div><h3>${evText(e.t, p)}</h3><p>${d ? `<span class="b">${d.c}.</span> ${d.t}` : evText(e.x, p)}</p>${d && d.nx ? `<p class="m">${d.nx}</p>` : ""}</div></div>${
    d
      ? d.r
        ? d.r.length
          ? `<div><p class="b">What changed</p><ul class="chg">${d.r.map(([t, g, s]) => `<li class="${g > 0 ? "good" : g < 0 ? "bad" : ""}"><b>${t}</b>${s ? `<span>${s}</span>` : ""}</li>`).join("")}</ul></div>`
          : '<p class="m">Nothing you can measure.</p>'
        : `<div class="row">${d.d.map(([n, v]) => `<span class="pill ${v > 0 ? "good" : "bad"}">${n} ${sgn(v)}</span>`).join("")}</div>`
      : `<div class="chs">${e.ch
          .map((c, i) => {
            if (!evShow(e, i, p)) return ""; // STORY: an option only some people get
            const no = evCant(e, i, real),
              co = evCost(c);
            return `<button class="ch" data-a="ans|${i}" ${no ? "disabled" : ""}>${evText(c[0], p)}<small>${no ? no + " " : ""}${evText(c[1], p)}${co ? ` (${co})` : ""}</small></button>`;
          })
          .join("")}</div>`
  }</div></section>`;
}
function matchup() {
  const g = myGame();
  if (!g || g.d)
    return card(
      g ? "Game over" : offWk()[0],
      `<p>${g ? "The film is already on. Next week is one button away." : offWk()[1]}</p>${g && G.live && G.live.over && G.live.fin ? '<div><button data-a="gv">Read the front page</button></div>' : ""}`,
    );
  const o = g.h === G.u ? g.a : g.h,
    A = rate(G.u),
    B = rate(o),
    oc = G.co[G.t[o].hc],
    os = OSCH[G.co[G.t[o].oc]?.sch || 0].n,
    line = (n, a, b) =>
      `<b class="${a < b ? "lo" : ""}">${letter(a)}</b><span>${n}</span><b class="${b < a ? "lo" : ""}">${letter(b)}</b>`,
    row = (n, x, m) => `<span class="b">${n}</span>${x}${m ? `<p class="m">${m}</p>` : ""}`;
  return card(
    isRiv(G.u, o) ? "Rivalry game plan" : "Game plan",
    `<div class="gp"><div><div class="tape">${line("Our run, their run defense", A.run, B.rd)}${line("Our pass, their pass defense", A.pas, B.pd)}${line("Our run defense, their run", A.rd, B.run)}${line("Our pass defense, their pass", A.pd, B.pas)}</div><div class="row" style="flex-wrap:nowrap;margin-top:12px">${oc ? `<span class="ph" style="width:76px;height:76px">${coachFace(oc, o, 76)}</span>` : ""}<p>${oc ? `<span class="b">${oc.n}</span> runs ${/^RPO/.test(os) ? "an " + os : an(os)} offense and a ${DSCH[G.co[G.t[o].dc]?.sch || 0].n} defense.` : ""}</p></div>${exNote(
      o,
    )
      .map((t) => `<p class="note" style="margin-top:12px">${t}</p>`)
      .join("")}${isRiv(G.u, o) ? `<div class="stk" style="gap:10px;margin-top:12px">${rivBox(o)}</div>` : ""}</div>
 <div class="pl">${row("Practice", seg("plan|pr", G.plan.pr, ["Install", "Youth", "Recovery", "Film"]), ["Small boost on both sides Saturday.", "Freshmen and sophomores can improve midseason.", "Injured players heal twice as fast.", "Your defense knows what is coming."][G.plan.pr])}</div><p class="m" style="margin-top:12px">You set the offense, defense and tempo with the scouting report, right before kickoff.</p></div>`,
    { r: `Us and ${T[o].n}` },
  );
}
const TRO = [
  "Old Lantern",
  "Iron Kettle",
  "Brass Bell",
  "Painted Gate",
  "River Stone",
  "Copper Plow",
  "Wooden Boot",
  "Broken Wagon Wheel",
  "Lost Mailbox",
  "Silver Shovel",
];
const rivBox = (o) => {
  const v = (G.rv || {})[o] || { w: 0, l: 0, s: 0 };
  return `<p>The <span class="b">${TRO[(G.u + o) % TRO.length]}</span> is on the line. You are ${v.w}-${v.l} against ${T[o].n}${Math.abs(v.s) > 1 ? `, ${v.s > 0 ? "winners" : "losers"} of ${Math.abs(v.s)} straight` : ""}.</p><p class="b">A bet with their coach?</p>${seg("bet", G.bet || 0, ["No bet", "Friendly", "Bold"])}<p class="m">${["Keep it about football.", "A little pride either way.", "Big swing with fans and boosters, win or lose."][G.bet || 0]}</p>`;
};
const capCard = () =>
  card(
    "Captains",
    `<p>Your staff picked them. Leaders steady the locker room, and every captain got a lift.</p><div class="ls">${(G.cap || [])
      .map(P)
      .filter(Boolean)
      .map(
        (p) =>
          `<div class="li sfc">${ph(p, G.u, 56)}<span><span class="nm">${p.n}</span><br><span class="m">${POS[p.p]}, ${YR[p.y]}, ${p.o}. ${TRAIT[p.t]}</span></span>${G.ph === "season" && G.w < 4 ? `<button data-a="ncap|${p.i}" aria-label="Pick someone other than ${p.n}">Change</button>` : ""}</div>`,
      )
      .join("")}</div>`,
  );
const scores = () => {
  const w = G.w - 1,
    L = (G.s[w] || [])
      .filter((g) => g.d)
      .map((g) => ({ g, v: Math.min(rkAt(g, g.h) || 25 + G.t[g.h].rk, rkAt(g, g.a) || 25 + G.t[g.a].rk) + (g.k === "p" ? -99 : 0) }))
      .sort((a, b) => a.v - b.v)
      .slice(0, lay() === "w" ? 12 : 8);
  return w > 0 && L.length
    ? card(
        "Around the country",
        `<div class="tick">${L.map(
          ({ g }) =>
            `<div>${[g.a, g.h]
              .map((i) => {
                const s = i === g.h ? g.hs : g.as,
                  q = win(g) === i;
                return `<p class="${q ? "b" : "m"}"><span>${rkTx(g, i)}${T[i].n}</span><span>${s}</span></p>`;
              })
              .join("")}</div>`,
        ).join("")}</div>`,
        { h: "var(--teal)", r: "Week " + w },
      )
    : "";
};
const pulse = () =>
  card(
    "Program pulse",
    `${meter("Job security", G.m.ad)}${meter("Fans", G.m.fans)}${meter("Locker room", G.m.room)}${meter("Boosters", G.m.boost)}${meter("Integrity", G.m.integ)}<p>The athletic director expects <span class="b">${plural(G.goal, "win")}</span>. You have ${my().w}.</p>`,
    { h: "var(--leaf)" },
  );
const newsCard = (n) =>
  card(
    "The Campus Daily",
    `<div class="news">${G.news
      .slice(0, n)
      .map(
        (x) =>
          `<div class="${x.k}">${x.t}<small>${x.y}, ${typeof x.w === "number" ? "week " + x.w : x.w.toLowerCase()}</small></div>`,
      )
      .join("")}</div>`,
    { h: "var(--gold)", d: 1, raw: 1 },
  );

/* ---------- roster ---------- */
const fitTx = (p) => (fitP(G.u, p) ? '<span class="pill good">Scheme fit</span>' : "");
const injW = (p) => Math.max(1, p.inj - (G.ph === "season" && myGame() && myGame().d ? 1 : 0));
const plRow = (p, s) =>
  `<button class="li" data-a="pl|${p.i}">${ph(p, G.u)}<span><span class="nm">${p.n}</span> ${s ? '<span class="pill">Starter</span>' : ""} ${isCap(p) ? '<span class="pill" style="color:var(--ac)">Captain</span>' : ""}${p.prm ? '<span class="pill bad">Promised a start</span>' : ""}${p.inj ? `<span class="pill bad">Out ${injW(p)} wk</span>` : ""}${p.sus ? `<span class="pill bad">Suspended</span>` : ""}${p.red ? '<span class="pill">Redshirt</span>' : ""}${G.ph === "off" && p.g > 0 ? `<span class="pill good">+${p.g}</span>` : ""}<br><span class="m">${POS[p.p]}, ${p.rs ? "RS " : ""}${YR[p.y]}, ${ARCH[p.p][p.a]}</span></span><span class="rt"><span><b>${p.o}</b>Now</span><span><b>${p.q}</b>Ceiling</span><span class="hide"><b class="${p.m < 45 ? "bad" : ""}">${Math.round(p.m)}</b>Mood</span>${G.rules.nil ? `<span class="hide" style="min-width:56px"><b>${money(p.nil || 0)}</b>NIL</span>` : ""}</span></button>`;
// The depth chart: eleven photos where they line up, the next man under each, then the full list.
const spot = (i, k) => {
  const L = depth(G.u, i),
    p = L[k],
    n = L.filter((q, j) => j >= START[i])[k];
  return p
    ? `<button class="dp" data-a="pl|${p.i}">${ph(p, G.u, 110)}<b class="h">${p.o}</b><span class="nm">${sn(p.n).replace(/^\S+ /, '<span class="fi">$&</span>')}</span><small>${p.inj ? `<span class="bad b">Out ${injW(p)} wk</span>` : n ? `${sn(n.n)} ${n.o}` : "no backup"}</small></button>`
    : `<div class="dp e"><span class="ph"></span><span class="nm">Open</span><small>${POSN[i]}</small></div>`;
};
VW.roster = () => {
  const u = rate(G.u).u,
    r = my().r,
    d = U.dc ? 1 : 0,
    t = lay() === "t",
    R = d
      ? t
        ? [
            [
              [7, 0],
              [8, 0],
              [8, 1],
              [7, 1],
            ],
            [
              [6, 0],
              [6, 1],
              [6, 2],
            ],
            [
              [5, 0],
              [5, 1],
              [5, 2],
              [5, 3],
            ],
          ]
        : [
            [
              [8, 0],
              [8, 1],
            ],
            [
              [7, 0],
              [6, 0],
              [6, 1],
              [6, 2],
              [7, 1],
            ],
            [
              [5, 0],
              [5, 1],
              [5, 2],
              [5, 3],
            ],
          ]
      : t
        ? [
            [
              [2, 0],
              [2, 1],
              [2, 2],
            ],
            [
              [4, 0],
              [4, 1],
              [4, 2],
              [4, 3],
              [4, 4],
            ],
            [
              [3, 0],
              [0, 0],
              [1, 0],
              [9, 0],
            ],
          ]
        : [
            [
              [2, 0],
              [4, 0],
              [4, 1],
              [4, 2],
              [4, 3],
              [4, 4],
              [3, 0],
              [2, 1],
            ],
            [
              [2, 2],
              [0, 0],
              [1, 0],
              [9, 0],
            ],
          ];
  return `<main class="home">${band(`<div class="bar2 top0"><div class="chips"><button data-a="dc|0" aria-pressed="${!d}">Offense</button><button data-a="dc|1" aria-pressed="${!!d}">Defense</button></div><span>${r.length} on the roster, ${r.filter((p) => p.inj).length} hurt</span>${mkpBtn()}</div><div class="form">${R.map((w) => `<div>${w.map((x, j) => `<div class="sl">${!j || w[j - 1][0] !== x[0] ? `<span class="ps">${POSN[x[0]]}</span>` : '<span class="ps"></span>'}${spot(...x)}</div>`).join("")}</div>`).join("")}</div>`, "dep")}
 <div class="wrap stk" style="padding-top:26px"><div class="grd">${[-1, ...POS.map((p, i) => i)].map((i) => `<button data-a="pos|${i}" aria-pressed="${U.pos === i}"><span class="big">${i < 0 ? r.length : letter(u[i])}</span>${i < 0 ? "All" : POS[i]}</button>`).join("")}</div><div class="${U.pos < 0 ? "two" : ""}">${PA.filter(
   (i) => U.pos < 0 || U.pos === i,
 )
   .map((i) =>
     card(
       i === 8 ? "Safeties" : POSN[i] + (i === 4 || i === 5 || i === 9 ? "" : "s"),
       `<div class="ls">${depth(G.u, i)
         .map((p, k) => plRow(p, k < START[i]))
         .join("")}</div>`,
       { raw: 1, r: "Starts " + START[i] },
     ),
   )
   .join("")}</div></div></main>`;
};
const stl = (p) => {
  const s = p.st;
  if (!s) return "No stats yet this season.";
  const o = [];
  if (s[1]) o.push(`${s[0]}/${s[1]}, ${plural(s[2], "yard")}, ${s[3]} TD, ${s[4]} INT`);
  if (s[5]) o.push(`${plural(s[5], "carry")}, ${plural(s[6], "yard")}, ${s[7]} TD`);
  if (s[8]) o.push(`${plural(s[8], "catch")}, ${plural(s[9], "yard")}, ${s[10]} TD`);
  if (s[11] || s[12] || s[13]) o.push(`${plural(s[11], "tackle")}, ${plural(s[12], "sack")}, ${s[13]} INT`);
  return o.join(". ") || "No stats yet this season.";
};
let mf = null;
const modal = (h, b, t, ic, cls) => {
  if (!$("#modal").innerHTML) {
    const e = document.activeElement;
    mf = e && e.dataset ? e.dataset.a : null;
  }
  $("#app").inert = true;
  $("#toast").innerHTML = "";
  const c = t != null ? T[t].c1 : null,
    nm = (h.match(/<h2>(.*?)<\/h2>/) || [0, h])[1];
  $("#modal").innerHTML =
    `<div class="mod" data-a="x"><div class="${cls || ""}" role="dialog" aria-modal="true" aria-label="${nm.replace(/<[^>]+>/g, "")}" data-a="" style="${c ? `--mc:${c};--mk:${fieldDk(T[t])};--mo:${onT(c)};--sf:${onT(c) === "#ffffff" ? "#000" : "#fff"}` : ""}"><div class="mbar"><span class="h" aria-hidden="true">${nm}</span><button data-a="x" id="xb">Close</button></div><div class="hd">${ic || ""}<div>${h}</div></div><div class="bd">${b}</div></div></div>`;
  const sc = U.sc;
  if (sc) {
    const d = $(".mod>div");
    d.scrollTop = sc;
    U.sc = 0;
  } else $("#xb").focus({ preventScroll: true });
};
function playerM(id) {
  const p = P(id);
  if (!p) return;
  const a = attrs(p),
    k = depth(G.u, p.p).indexOf(p);
  modal(
    `<h2>${p.n}</h2><p>${POSN[p.p]}${isCap(p) ? ", captain" : ""}</p>${vit([["Class", (p.rs ? "Redshirt " : "") + (p.rs ? ["freshman", "sophomore", "junior", "senior"] : ["Freshman", "Sophomore", "Junior", "Senior"])[p.y]], ST[p.h] && ["Home", p.h], ["Plays like", ARCH[p.p][p.a]], ["Makeup", TRAIT[p.t]], ["Our scheme", fitP(G.u, p) ? "A fit" : "Not a natural fit"], ["Depth chart", k < START[p.p] ? "Starter" : "No. " + (k + 1)]])}`,
    `<div class="rng"><span><span class="big">${p.o}</span><b>Now</b></span><span><span class="big">${p.q}</span><b>Ceiling</b></span><span><span class="big ${p.m < 45 ? "bad" : ""}">${Math.round(p.m)}</span><b>Mood</b></span></div><p>${TRD[p.t]}.${p.inj ? ` <b class="bad">Hurt, out ${plural(injW(p), "week")}.</b>` : ""}</p>
 <section><h3>What he does well</h3><div class="at">${ATTR[p.p].map((n, i) => meter(n, a[i])).join("")}</div></section><section><h3>This season</h3><p>${stl(p)}</p></section>${G.rules.nil ? nilDeal(p) : ""}<div class="row"><button class="p" data-a="pin|${p.i}">${p.x ? "Unpin from the top" : depth(G.u, p.p).indexOf(p) < START[p.p] ? "Lock in as starter" : "Make him the starter"}</button><button data-a="talk|${p.i}">Office talk</button>${!isCap(p) && (G.cap || []).length < 3 && G.ph === "season" ? `<button data-a="cap|${p.i}">Name captain</button>` : ""}${p.y === 0 && !p.rs && G.ph === "season" ? `<button data-a="red|${p.i}">${p.red ? "Lift redshirt" : "Redshirt him"}</button>` : ""}<button class="q" data-a="cut|${p.i}">${U.cut === p.i ? "Tap again to cut" : "Cut"}</button></div>`,
    G.u,
    ph(p, G.u, 320),
    "dos",
  );
  U.m = ["pl", id];
}

/* ---------- recruiting ---------- */
const est = (r, k) => {
  const v = k === "o" ? r.o : r.q,
    n = r.sc || 0;
  if ((r.c === G.u && n) || n > 1) return v;
  const w = n ? 2 : k === "o" ? 4 : 5,
    c = v + Math.round((hsh(r.i, k === "o" ? 21 : 22) - 0.5) * w * 1.5);
  return `${Math.max(40, c - w)}-${Math.min(99, c + w)}`;
};
const race = (r, n = 3) => {
  const L = lead(r).slice(0, n);
  if (r.u && !L.some((x) => x[0] === G.u) && r.I[G.u] != null) L.splice(n - 1, 1, [G.u, r.I[G.u]]);
  return `<span class="int">${L.map(([t, v]) => `<div class="${t === G.u ? "us" : ""}">${tag(t)}<span class="bar" style="--f:${t === G.u ? "var(--ac)" : "var(--mut)"}"><i style="width:${cl(v, 3, 100)}%"></i></span><span>${Math.round(v)}</span></div>`).join("")}</span>`;
};
const gap = (r) => {
  const L = lead(r);
  if (!L.length) return "Nobody is in yet";
  if (L[0][0] === G.u) return `${tag(G.u)} leads${L[1] ? " by " + Math.max(1, Math.round(L[0][1] - L[1][1])) : ""}`;
  return `${tag(L[0][0])} leads${r.I[G.u] != null ? ` you by ${Math.max(1, Math.round(L[0][1] - r.I[G.u]))}` : ""}`;
};
VW.recruiting = () => {
  if (G.ph === "off")
    return `<main><div class="wrap stk">${G.os > 2 || (G.os === 2 && (!G.sd || G.sd.done)) ? classCard() : card("Signing Day is coming", "<p>Continue through the offseason to sign the class.</p>")}</div></main>`;
  const c = commits(G.u),
    B = G.rec.filter((r) => r.u && r.c === -1).sort((a, b) => (b.I[G.u] || 0) - (a.I[G.u] || 0)),
    n = need(G.u);
  c.forEach((r) => n[r.p]--);
  let L = U.rt === "board" ? B : U.rt === "com" ? c : G.rec.filter((r) => (U.rs ? r.s === U.rs : true) && (!U.op || r.c === -1));
  if (U.rp >= 0 && U.rt !== "board") L = L.filter((r) => r.p === U.rp);
  const tot = L.length,
    cap = U.rn;
  const all = U.rt === "all",
    tabs = `<div class="bar2"><div class="chips">${[
      ["board", `Board (${B.length})`],
      ["all", "Everyone"],
      ["com", `Commits (${c.length})`],
    ]
      .map(([k, l]) => `<button data-a="rt|${k}" aria-pressed="${U.rt === k}">${l}</button>`)
      .join(
        "",
      )}</div>${U.rt === "board" ? "" : `<div class="row"><select id="rp" data-c="rp" aria-label="Position"><option value="-1">All positions</option>${POS.map((p, i) => `<option value="${i}" ${U.rp === i ? "selected" : ""}>${POSN[i]}</option>`).join("")}</select>${all ? `<select id="rs" data-c="rs" aria-label="Stars"><option value="0">Any stars</option>${[5, 4, 3, 2].map((s) => `<option value="${s}" ${U.rs === s ? "selected" : ""}>${s} star</option>`).join("")}</select><button data-a="op" aria-pressed="${!!U.op}">Still open</button>` : ""}</div>`}</div>`;
  return recV(B, c, L, n, tabs, all, tot, cap);
};
const classCard = () =>
  card(
    `Your ${G.y + 1} class`,
    `<div class="cls">${(G.sgn || commits(G.u)).map((r) => `<div>${ph(r, G.u, 120)}<span class="nm">${r.n}</span><span>${stars(r.s)} ${POS[r.p]}</span><span class="m">${r.o} now, ${r.q} ceiling</span></div>`).join("") || "<p>Nobody signed. That is going to hurt.</p>"}</div>`,
    { r: `No. ${G.clsRk} in the country` },
  );

/* ---------- portal ---------- */
VW.portal = () => {
  if (!G.rules.portal)
    return `<main class="home">${band('<h1 class="hd1">The portal is closed</h1><p class="lede">Transfers are off in this world. The Transfer Station is a nice place to eat a sandwich. You can open it at Old Main under Rules.</p>')}</main>`;
  if (G.port) return `<main class="home">${portalV()}</main>`;
  return `<main class="home">${band(G.rules.nil ? `<h1 class="hd1">Transfer Station</h1><p class="lede">The portal opens for three rounds after Signing Day. Whatever is left in the budget is what you can spend here.</p>${nilBar()}` : '<h1 class="hd1">Transfer Station</h1><p class="lede">No collective in this world. Portal players move for playing time, winning and fit. The portal opens for three rounds after Signing Day.</p>')}<div class="wrap stk" style="padding-top:30px"><div class="g2">${pio("Arrivals", G.pin, "f")}${pio("Departures", G.pout, "to")}</div></div></main>`;
};
// Arrivals and departures read like the board at a train station.
const pio = (t, a, k) =>
  `<section class="fids"><h2>${t}<span>Last window</span></h2>${a && a.length ? a.map((x) => `<div class="fr"><span class="nm">${x.n}</span><span>${POS[x.p]}</span><span>${x[k] >= 0 ? tag(x[k]) : "No home yet"}</span><b>${x.o}</b></div>`).join("") : '<p class="none0">Nobody yet.</p>'}</section>`;
const chance = (x) =>
  x.to == null && G.port.filter((q) => q.to === G.u).length >= LIM.port
    ? 0
    : cl(Math.round(100 / (1 + Math.exp(-(pScore(x) - x.riv) / 2.8))), 1, 97);
const pval = (x) => {
  const n = WANT[x.p.p] - my().r.filter((p) => p.p === x.p.p).length,
    s = depth(G.u, x.p.p)[START[x.p.p] - 1];
  // a long shot goes below anyone you could really sign
  const c = x.to == null ? chance(x) : 50;
  return c * 0.35 - (c < 8 ? 60 : c < 20 ? 18 : 0) + cl(x.p.o - (s ? s.o : 50), -20, 12) * 2.2 + n * 5;
};
function portalV() {
  let L = G.port.filter((x) => x.f !== G.u || x.to == null);
  if (U.pp >= 0) L = L.filter((x) => x.p.p === U.pp);
  if (U.pt === "mine") L = L.filter((x) => x.on || x.of);
  else L = L.filter((x) => x.to == null);
  const so = U.ps || 0;
  L = L.map((x) => ({ x, v: so === 1 ? x.p.o : so === 2 ? chance(x) : pval(x) }))
    .sort((a, b) => b.v - a.v)
    .map((q) => q.x);
  return portV(L);
}

/* ---------- staff and tree ---------- */
const coRow = (c, x) =>
  `<div class="li" style="grid-template-columns:64px minmax(0,1fr)"><span class="ph" style="width:64px;height:64px">${coachFace(c, c.t >= 0 ? c.t : G.u, 64)}</span><span>${c.t >= 0 && c.t !== G.u ? tag(c.t) + " " : ""}<span class="nm">${c.n}</span>, ${c.age}<br><span class="m">${c.role === "OC" ? OSCH[c.sch].n : DSCH[c.sch].n}. ${c.role === "OC" ? "Offense" : "Defense"} ${c.role === "OC" ? c.off : c.def}, recruiting ${c.rec}, development ${c.dev}. $${coachSal(c)}M</span></span>${x || ""}</div>`;
VW.staff = () => {
  const oc = G.co[my().oc],
    dc = G.co[my().dc],
    m = me(),
    ts = treeStats(0),
    off = G.ph === "off" && G.os >= 1;
  let root = U.tree;
  if (root === 0) {
    let g = 0;
    while (G.co[root] && G.co[root].par >= 0 && G.co[G.co[root].par] && g++ < 4) root = G.co[root].par;
  }
  const boss = (c, r) =>
    `<div class="aide">${c ? phc(c, G.u, 150) : '<span class="ph" style="width:150px;height:150px"></span>'}<div><p class="ps">${r} coordinator</p>${c ? `<h3>${c.n}</h3><p>${(c.role === "OC" ? OSCH : DSCH)[c.sch].n}. Age ${c.age}, $${coachSal(c)}M a year.</p><p class="b">${c.role === "OC" ? "Offense" : "Defense"} ${c.role === "OC" ? c.off : c.def}, recruiting ${c.rec}, development ${c.dev}</p>` : "<h3>Open</h3><p>An interim takes over if you leave it open.</p>"}</div></div>`;
  const big = Object.values(G.co)
    .map((c) => [c, treeStats(c.i)])
    .filter((x) => x[1].n > 2 && x[0].i)
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 8);
  return `<main class="home">${band(`<div class="room"><div class="aide me">${phc(m, G.u, lay() === "t" ? 130 : 240)}<div><p class="ps">Head coach</p><h1>${m.n}</h1><p>Career ${G.car.w}-${G.car.l}. Level ${(G.lv || 0) + 1}, ${Math.round((G.xp / xpNeed()) * 100)}% of the way to the next.</p><button data-a="mkc">Edit your coach</button></div></div><div class="aides">${boss(oc, "Offensive")}${boss(dc, "Defensive")}</div></div>`)}
 <div class="wrap stk" style="padding-top:30px">${askCard() || moodCard(oc, dc)}${benchCard(off)}${
   off
     ? card(
         "Coordinator market",
         `<div class="ls two">${candidates()
           .map((c) =>
             coRow(
               c,
               `<button style="grid-column:2;justify-self:start" data-a="hire|${c.i}" ${G.cash < coachSal(c) ? "disabled" : ""}>Hire as ${c.role} for $${coachSal(c)}M</button>`,
             ),
           )
           .join("")}</div>`,
         { raw: 1, r: `Payroll $${staffCost().toFixed(1)}M a year` },
       )
     : ""
 }
 ${card("What you are good at", `<div class="sks">${SKILL.map(([k, n, d]) => `<div><span class="big">${G.sk[k]}</span><span class="b">${n}</span><p class="m">${d}</p>${G.pts ? `<button class="p" data-a="sk|${k}" ${G.sk[k] < 10 ? "" : "disabled"} aria-label="Raise ${n}">Raise</button>` : ""}</div>`).join("")}</div>`, { raw: 1, r: G.pts ? `${plural(G.pts, "point")} to spend` : "Earn points by winning and signing" })}
 ${card("Schemes", `<div class="g2 sch"><div><label for="os">Offense${oc && oc.ctl ? ", which belongs to " + oc.n : ""}</label><select id="os" data-c="os" ${oc && !oc.ctl ? "" : "disabled"}>${OSCH.map((s, i) => `<option value="${i}" ${oc && oc.sch === i ? "selected" : ""}>${s.n}</option>`).join("")}</select></div><div><label for="ds">Defense${dc && dc.ctl ? ", which belongs to " + dc.n : ""}</label><select id="ds" data-c="ds" ${dc && !dc.ctl ? "" : "disabled"}>${DSCH.map((s, i) => `<option value="${i}" ${dc && dc.sch === i ? "selected" : ""}>${s.n}</option>`).join("")}</select></div></div>`, { r: "A new scheme changes which players are fits" })}${taleCard()}</div>
 <section class="grove"><div class="wrap"><h2>${U.tree === 0 ? "Your coaching tree" : G.co[U.tree] ? G.co[U.tree].n + "'s tree" : "Coaching tree"}</h2><p>${U.tree === 0 ? (ts.n ? `${ts.n === 1 ? "One coach" : ts.n + " coaches"} came up under you. ${ts.hc} running a program right now${ts.t ? `, ${plural(ts.t, "national title")} between them` : ""}.` : "No branches yet. Win with good coordinators and other schools will hire them away.") : ""}</p></div>${treeArt(root)}<div class="wrap soil"><p class="b">Biggest trees in the country</p><div class="row"><button data-a="tr|0" class="${U.tree === 0 ? "p" : ""}">Mine</button>${big.map(([c, s]) => `<button data-a="tr|${c.i}" class="${U.tree === c.i ? "p" : ""}">${c.n} (${s.n})</button>`).join("")}</div></div></section></main>`;
};
// A coaching tree drawn as one: the mentor is the trunk, every hire is a limb, and the youngest branches hold the leaves.
function treeArt(root) {
  const seen = new Set(),
    N = [],
    sm = lay() === "t",
    kw = sm ? 112 : 134,
    rh = sm ? 158 : 176;
  let x = 0,
    md = 0;
  const walk = (i, d) => {
    if (seen.has(i) || d > 6 || !G.co[i]) return null;
    seen.add(i);
    md = Math.max(md, d);
    const n = { c: G.co[i], d, k: [] };
    for (const k of kids(i).sort((a, b) => (b.i === 0) - (a.i === 0) || b.w - a.w)) {
      const q = walk(k.i, d + 1);
      if (q) n.k.push(q);
    }
    n.k.sort((a, b) => hsh(a.c.i, 3) - hsh(b.c.i, 3));
    n.k.length ? 0 : (n.x = 0);
    N.push(n);
    return n;
  };
  const r = walk(root, 0);
  if (!r) return "";
  const lay2 = (n) => {
    if (!n.k.length) n.x = kw * (x++ + 0.5);
    else {
      n.k.forEach(lay2);
      n.x = (n.k[0].x + n.k[n.k.length - 1].x) / 2;
    }
  };
  lay2(r);
  const W0 = sm ? 360 : 900,
    W = Math.max(W0, x * kw + 60),
    off = (W - x * kw) / 2,
    H = (md + 1) * rh + (md ? 70 : 150),
    X = (n) => r1(n.x + off),
    Y = (n) => H - 96 - n.d * rh - (n.d ? hsh(n.c.i, 5) * 18 : 0);
  let bark = "",
    lf = ["", "", ""],
    hl = "";
  const blob = (cx, cy, q, sd, R) => {
    for (let j = 0; j < q; j++) {
      const a = hsh(j + sd * 7, 41) * 6.283,
        d = Math.sqrt(hsh(j + sd * 7, 42)) * R,
        z = 4 + hsh(j + sd * 7, 43) * 7,
        k = Math.sin(a) * d < -R * 0.15 ? 2 : hsh(j + sd, 44) < 0.5 ? 0 : 1;
      lf[k] +=
        `<ellipse cx="${r1(cx + Math.cos(a) * d * 1.35)}" cy="${r1(cy + Math.sin(a) * d * 0.8)}" rx="${r1(z * 1.25)}" ry="${r1(z * 0.8)}" transform="rotate(${Math.round(a * 40)} ${r1(cx + Math.cos(a) * d * 1.35)} ${r1(cy + Math.sin(a) * d * 0.8)})"/>`;
    }
  };
  const tips = N.filter((n) => !n.k.length).length,
    limb = (x0, y0, x1, y1, w, b) => {
      const m = (y0 + y1) / 2 + 18,
        p = `M${r1(x0)} ${r1(y0)}C${r1(x0)} ${r1(m)} ${r1(x1)} ${r1(m + 20)} ${r1(x1)} ${r1(y1)}`;
      bark += `<path d="${p}" stroke-width="${w}"/>`;
      hl += `<path d="${p}" stroke-width="${r1(w * 0.22)}" transform="translate(${r1(-w * 0.22)} 0)"/>`;
    };
  const rx = X(r),
    ry = Y(r);
  bark += `<path d="M${rx - 46} ${H}C${rx - 17} ${H - 14} ${rx - 17} ${H - 50} ${rx - 15} ${ry}H${rx + 15}C${rx + 17} ${H - 46} ${rx + 20} ${H - 12} ${rx + 52} ${H}Z" fill="currentColor" stroke="none"/>`;
  N.forEach((n) => n.k.forEach((k) => limb(X(n), Y(n) - 20, X(k), Y(k) + 30, Math.max(4, 17 - k.d * 3.2))));
  if (!r.k.length)
    [
      [-120, -120],
      [-50, -165],
      [40, -150],
      [115, -105],
    ].forEach(([a, b], j) => {
      limb(rx, ry, rx + a, ry + b, 7);
      blob(rx + a, ry + b, 60, j + 3, 54);
    });
  else
    N.forEach((n) =>
      blob(
        X(n),
        Y(n) - (n.k.length ? 10 : 26),
        n.k.length ? (n.d ? 24 : 0) : Math.max(40, Math.min(120, Math.round(1700 / tips))),
        n.c.i + 1,
        n.k.length ? 50 : 76,
      ),
    );
  return `<div class="scroll tsc"><div class="tr" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="lf0">${lf[1]}</g><g class="bark" fill="none" stroke="currentColor" stroke-linecap="round">${bark}</g><g class="bhl" fill="none" stroke-linecap="round">${hl}</g><g class="lf1">${lf[0]}</g><g class="lf2">${lf[2]}</g></svg>${N.map((n) => `<div class="nd ${n.c.i === 0 ? "me" : ""}" style="left:${X(n)}px;top:${r1(Y(n) - 52)}px;width:${kw - 10}px">${phc(n.c, n.c.t >= 0 ? n.c.t : -1, n.d ? 62 : 72)}<span><b>${n.c.n}</b>${n.c.t >= 0 ? `${n.c.role === "HC" ? "" : n.c.role + " "}${T[n.c.t].n}` : n.c.role}${n.c.w || n.c.l ? `, ${n.c.w}-${n.c.l}` : ""}${n.c.ti ? `<em>${plural(n.c.ti, "title")}</em>` : ""}</span></div>`).join("")}</div></div>`;
}

/* ---------- league ---------- */
VW.league = () => {
  const tabs = [
    ["poll", "Top 25"],
    ["stand", "Standings"],
    ["sched", "My schedule"],
    ["po", "Playoff"],
    ["conf", "Realignment"],
    ["stat", "Top player race"],
    ["hist", "History"],
  ];
  return `<main class="home">${band(`<div class="chips lgt">${tabs.map(([k, l]) => `<button data-a="lg|${k}" aria-pressed="${U.lg === k}">${l}</button>`).join("")}</div>`, "thin")}${LG[U.lg]()}</main>`;
};
const moved = (L, y) =>
  L.map(
    (m) =>
      `<div class="mvr">${helm(m.t, 46)}<span><span class="nm">${T[m.t].n}</span><br>Left the ${G.cf[m.f].n} for the ${G.cf[m.to].n}</span>${y ? `<span class="m">${m.y}</span>` : ""}</div>`,
  ).join("");
const LG = {
  poll: () => {
    const top = (i, c) => {
        const t = G.t[i];
        return `<button class="pt ${c}" data-a="team|${i}" style="${tc(i)}"><span class="rkn">${t.rk}</span><span><span class="h">${T[i].n}</span>${rec(t)}, ${G.cf[t.c].ab}</span>${helm(i, c ? 120 : 64)}</button>`;
      },
      mv = (t) => (G.w < 2 && G.ph !== "off" ? 0 : (t.pr || t.rk) - t.rk);
    return `<div class="polltop">${G.poll
      .slice(0, 5)
      .map((i, k) => top(i, k ? "" : "one"))
      .join("")}</div><div class="wrap two" style="padding-top:18px">${[G.poll.slice(5, 15), G.poll.slice(15)]
      .map(
        (L) =>
          `<table><thead><tr><th>Rank</th><th>School</th><th class="n">Record</th><th class="n">Move</th></tr></thead><tbody>${L.map(
            (i) => {
              const t = G.t[i],
                d = mv(t);
              return `<tr class="${i === G.u ? "me" : ""}"><td class="b">${t.rk}</td><td>${tmb(i)}</td><td class="n">${rec(t)}</td><td class="n ${d > 0 ? "good" : d < 0 ? "bad" : ""}">${d ? (d > 0 ? "up " : "down ") + Math.abs(d) : "same"}</td></tr>`;
            },
          ).join("")}</tbody></table>`,
      )
      .join("")}</div>`;
  },
  stand: () => {
    const c = U.cf < 0 ? my().c : U.cf,
      L = stand(c),
      nt = c === INDY();
    return `<div class="wrap pk" style="padding-top:26px"><div class="cfl" role="group" aria-label="Conference">${G.cf.map((x, i) => (mem(i).length ? `<button data-a="cf|${i}" aria-pressed="${c === i}">${x.n}</button>` : "")).join("")}</div><div><div class="hdr"><h1 class="hd1">${G.cf[c].n}</h1><p class="m">${nt ? "No conference title." : "Top two play for the title."}</p></div><table class="std"><thead><tr><th></th><th>School</th><th class="n">Conference</th><th class="n">Overall</th><th class="n">Rank</th></tr></thead><tbody>${L.map((i, k) => `<tr class="${i === G.u ? "me" : ""} ${k === 1 && !nt ? "cutl" : ""}"><td class="b">${k + 1}</td><td>${tmb(i)}</td><td class="n b">${G.t[i].cw}-${G.t[i].cl}</td><td class="n">${rec(G.t[i])}</td><td class="n">${G.t[i].rk}</td></tr>`).join("")}</tbody></table></div></div>`;
  },
  // The schedule is printed like the poster in the team store: one block of the other school's color per Saturday.
  sched: () =>
    `<div class="wrap" style="padding-top:26px"><h1 class="hd1">${G.y} schedule</h1><div class="psch">${G.s
      .map((w, k) => {
        const g = w.find((g) => g.h === G.u || g.a === G.u);
        if (!g) return k && k < 14 ? `<div class="sc bye"><small>Week ${k}</small><span class="h">Bye</span></div>` : "";
        const o = g.h === G.u ? g.a : g.h,
          mn = g.h === G.u ? g.hs : g.as,
          th = g.h === G.u ? g.as : g.hs;
        return `<button class="sc ${k === G.w && G.ph === "season" ? "now" : ""}" data-a="team|${o}" style="${tc(o)}"><small>${g.nm || "Week " + k}${isRiv(o, G.u) ? ", rivalry" : ""}</small><span class="h"><i>${g.n ? "vs" : g.h === G.u ? "vs" : "at"}</i> ${rkTx(g, o, "No. ")}${T[o].n}</span><b>${g.d ? `${mn > th ? "Won" : "Lost"} ${mn}-${th}` : g.k === "c" ? "Conference" : "&nbsp;"}</b></button>`;
      })
      .join("")}</div></div>`,
  po: () => {
    if (!G.s[15].length || !G.cfp || (G.w < 15 && G.ph !== "off")) {
      const by = (a, b) => G.t[a].rk - G.t[b].rk;
      const ch = G.cf
          .map((c, i) => i)
          .filter((i) => i !== INDY() && mem(i).length > 1)
          .map((i) => stand(i).filter((j) => !banned(j))[0])
          .filter((i) => i != null)
          .sort(by)
          .slice(0, 5),
        f = [...ch];
      G.poll.forEach((i) => {
        if (f.length < 12 && !f.includes(i) && !banned(i)) f.push(i);
      });
      f.sort(by);
      const sd = (i, k) =>
        `<button class="seed" data-a="team|${i}" style="${tc(i)}"><span class="rkn">${k + 1}</span><span><span class="h">${T[i].n}</span>${ch.includes(i) ? "Leads the " + G.cf[G.t[i].c].n : "At large"}, ${rec(G.t[i])}</span></button>`;
      return `<div class="wrap" style="padding-top:26px"><h1 class="hd1">If the season ended today</h1><p class="lede">The five best conference champions get in, then the highest-ranked teams.</p><h2 class="sub1">Resting in the first round</h2><div class="seeds">${f.slice(0, 4).map(sd).join("")}</div><h2 class="sub1">Playing to get there</h2><div class="seeds">${f
        .slice(4)
        .map((i, k) => sd(i, k + 4))
        .join("")}</div></div>`;
    }
    const gm = (g) =>
      `<div class="gm">${[g.h, g.a].map((i) => `<div class="${g.d && win(g) === i ? "b" : g.d ? "out" : ""}">${tag(i)}<span>${G.cfp.indexOf(i) >= 0 && g.k === "p" ? G.cfp.indexOf(i) + 1 + " " : ""}${T[i].n}</span><b>${g.d ? (i === g.h ? g.hs : g.as) : ""}</b></div>`).join("")}</div>`;
    const rd = (w, t, n) => {
      const L = G.s[w].filter((g) => g.k === "p").sort((a, b) => a.sl - b.sl);
      return `<div><p class="b">${t}</p>${(L.length ? L.map(gm) : Array.from({ length: n }, (_, i) =>
        w === 16 && G.cfp
          ? `<div class="gm tbd"><div>${tag(G.cfp[i])}<span>${i + 1} ${T[G.cfp[i]].n}</span></div><div>First-round winner</div></div>`
          : '<div class="gm tbd"><div>To be decided</div></div>')).join("")}</div>`;
    };
    const b = G.s[15].filter((g) => g.k === "b");
    return (
      band(
        `<h1 class="hd1">The playoff</h1><div class="scroll"><div class="bk">${rd(15, "First round", 4)}${rd(16, "Quarterfinals", 4)}${rd(17, "Semifinals", 2)}${rd(18, "Championship", 1)}</div></div>`,
      ) +
      (b.length
        ? `<div class="wrap" style="padding-top:28px">${card("Bowl games", `<div class="tick bw">${b.map((g) => `<div><p class="m">${g.nm}</p>${gm(g)}</div>`).join("")}</div>`)}</div>`
        : "")
    );
  },
  // confMap(layout) is the art director's map of the country. Until it exists the mosaics carry the page.
  conf: () =>
    `<div class="wrap stk" style="padding-top:26px">${typeof confMap === "function" ? `<div class="mapslot">${confMap(lay())}</div>` : ""}<div class="low"><div><h1 class="hd1">Who plays where</h1><p class="m" style="margin:4px 0 18px">A gold edge marks a school that was not in that conference in 2026.</p><div class="mos">${G.cf
      .map((c, ci) => [c, ci])
      .filter((x) => mem(x[1]).length)
      .sort((a, b) => cval(b[1]) - cval(a[1]))
      .map(
        ([c, ci]) =>
          `<section><h2>${c.n}<small>${mem(ci).length}</small></h2><div>${mem(ci)
            .sort((a, b) => G.t[b].p - G.t[a].p)
            .map(
              (i) =>
                `<button data-a="team|${i}" class="${T[i].c !== ci ? "nw" : ""}" style="${tc(i)}" aria-label="${T[i].n}" title="${T[i].n}">${T[i].a}</button>`,
            )
            .join("")}</div></section>`,
      )
      .join(
        "",
      )}</div></div>${card("Who moved", moved(G.moves.slice(0, 14), 1) || "<p>No moves yet. Realignment news breaks every offseason.</p>")}</div></div>`,
  stat: () => {
    let L;
    if (G.ph === "off" && G.aw) L = G.aw.h;
    else {
      const a = [];
      G.t.forEach((t, i) => {
        const b = (75 - Math.min(75, t.rk)) * 0.32 * Math.min(1, G.w / 12);
        t.r.forEach((p) => {
          if (p.st && p.p < 9) a.push({ n: p.n, p: p.p, y: p.y, t: i, i: p.i, st: p.st, v: hs(p) + b });
        });
      });
      L = a.sort((x, y) => y.v - x.v).slice(0, 10);
    }
    const row = (p, k) =>
        `<div class="li hr"><span class="rk">${k + 1}</span>${ph(p, p.t, 60)}<span><span class="nm">${p.n}</span> ${tag(p.t)}<br><span class="m">${POSN[p.p]}. ${stl(p)}</span></span></div>`,
      a = L[0];
    return a
      ? `<div class="fld onf hero1" style="--field:light-dark(${T[a.t].c1},${fieldDk(T[a.t])});--fon:light-dark(${onT(T[a.t].c1)},#fff)"><div class="wrap">${ph(a, a.t, 300)}<div><p class="ps">${G.ph === "off" ? `${G.y} Player of the Year` : "Player of the Year race, first place"}</p><h1>${a.n}</h1><p class="lede">${POSN[a.p]}, ${T[a.t].n}</p><p>${stl(a)}</p></div></div></div><div class="wrap stk" style="padding-top:28px"><div class="ls two">${L.slice(
          1,
        )
          .map((p, k) => row(p, k + 1))
          .join(
            "",
          )}</div>${G.ph === "off" && G.aw ? card("All-America team", `<div class="cls">${G.aw.aa.map((p) => `<div>${ph(p, p.t, 120)}<span class="nm">${p.n}</span><span>${tag(p.t)} ${POS[p.p]}</span></div>`).join("")}</div>`) : ""}</div>`
      : '<div class="wrap"><h1 class="hd1">Player of the Year race</h1><p class="lede">Play a week first.</p></div>';
  },
  hist: () => {
    const b = G.hist.filter((h) => /hampions/.test(h.note));
    return `${band(
      `<div class="warh">${bigN(`${G.car.w}-${G.car.l}`, "career record")}<div class="nums"><div><b>${G.car.nt}</b>national ${G.car.nt === 1 ? "title" : "titles"}</div><div><b>${G.car.ct}</b>conference ${G.car.ct === 1 ? "title" : "titles"}</div><div><b>${G.car.po}</b>${G.car.po === 1 ? "playoff" : "playoffs"}</div><div><b>${G.car.dr}</b>drafted</div></div></div>${
        b.length
          ? `<div class="bans">${b
              .slice(0, 12)
              .map(
                (h) =>
                  `<div style="${tc(h.t)}"><b>${h.y}</b>${/^National/.test(h.note) ? "National champions" : "Conference champions"}</div>`,
              )
              .join("")}</div>`
          : ""
      }`,
    )}<div class="wrap low" style="padding-top:28px">${card("Season by season", G.hist.length ? `<div class="scroll"><table><thead><tr><th>Year</th><th>School</th><th class="n">Record</th><th class="n">Rank</th></tr></thead><tbody>${G.hist.map((h) => `<tr><td>${h.y}</td><td>${tmb(h.t, `${T[h.t].n}<br><span class="m">${h.note}</span>`)}</td><td class="n b">${h.w}-${h.l}</td><td class="n">${h.rk}</td></tr>`).join("")}</tbody></table></div>` : "<p>Your first season is still being written.</p>")}${(G.tales || []).length ? card("Stories they still tell", talesV()) : "" /* STORY */}${card("National champions", G.champs.length ? G.champs.map((c) => `<div class="mvr">${helm(c.t, 46)}<span><span class="nm">${T[c.t].n}</span>, ${c.y}<br><span class="m">${c.s} over ${T[c.r].n}. Coach ${c.c}</span></span></div>`).join("") : "<p>Crowned after week 18.</p>")}</div>`;
  },
};
function teamM(i) {
  const t = G.t[i],
    r = rate(i),
    hc = G.co[t.hc],
    s = PA.slice(0, 9)
      .flatMap((p) => depth(i, p).slice(0, START[p]))
      .sort((a, b) => b.o - a.o)
      .slice(0, 6);
  modal(
    `<h2>${T[i].n} ${T[i].k}</h2><p>${G.cf[t.c].n}. ${rec(t)}, ranked ${t.rk}</p>`,
    `<div class="row"><span><span class="big">${letter(r.o)}</span> offense</span><span><span class="big">${letter(r.d)}</span> defense</span><span><span class="big">${Math.round(t.p)}</span> prestige</span></div>${hc ? `<div class="row" style="flex-wrap:nowrap"><span class="ph" style="width:76px;height:76px">${coachFace(hc, i, 76)}</span><p>Head coach <span class="b">${hc.n}</span>, ${hc.w}-${hc.l} career${G.co[hc.par] ? `, from the ${G.co[hc.par].n} tree` : ""}. ${T[i].sd}.</p></div>` : ""}${
      i === G.u
        ? ""
        : exNote(i)
            .map((t) => `<p class="note">${t}</p>`)
            .join("")
    }<p class="b">Best players</p><div class="ls">${s.map((p) => `<div class="li">${face(p, i)}<span><span class="nm">${p.n}</span><br><span class="m">${POS[p.p]}, ${YR[Math.min(3, p.y)]}</span></span><span class="rt"><span><b>${p.o}</b>Now</span></span></div>`).join("")}</div>${
      G.s && G.ph === "season"
        ? `<p class="m">${G.s
            .flatMap((w) => w.filter((g) => g.d && (g.h === i || g.a === i)))
            .map((g) => {
              const h = g.h === i;
              return `${(h ? g.hs > g.as : g.as > g.hs) ? "W" : "L"} ${h ? g.hs : g.as}-${h ? g.as : g.hs} ${rkTx(g, h ? g.a : g.h, "No. ")}${T[h ? g.a : g.h].a}`;
            })
            .join(", ")}</p>`
        : ""
    }`,
    i,
    helm(i, 64),
  );
  U.m = ["team", i];
}

/* ---------- program ---------- */
// A facility reads name first: a drawn sign that grows with the building, the level out of ten, what it does, and the next level's price.
const facCard = ([k, n, d]) => {
  const v = G.f[k],
    c = facCost(k),
    no = v > 9 || G.cash < c;
  return `<div class="fac f-${k}"><div class="fp1">${facArt(k, v)}</div><div class="ft1"><h2>${n}</h2><b class="big">${v}<small>/10</small></b><div class="lv10" role="img" aria-label="Level ${v} of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? "on" : ""}"></i>`).join("")}</div><p>${d}</p></div><button data-a="up|${k}" class="${no ? "" : "p"}" ${no ? "disabled" : ""}>${v > 9 ? "Finished" : `Build level ${v + 1}<span>$${c}M</span>`}</button></div>`;
};
VW.program = () => {
  const x = my(),
    L = G.cf.map((c, i) => i).filter((i) => i !== x.c && i !== INDY() && mem(i).length && cval(i) > cval(x.c));
  return `<main class="home">${band(`<div class="warh">${bigN(`${G.cash < 0 ? "-" : ""}$${Math.abs(G.cash).toFixed(1)}M`, "in the department account")}<p>Every level costs more to keep up than the last: <span class="b">${M1(upkeep())}</span> a year right now.</p></div><div class="facs">${FAC.map(facCard).join("")}</div>`)}
 <div class="wrap low" style="padding-top:32px"><div class="stk">${bgShelf()}${G.dir ? dirCard() : ""}${caseCard()}${pulse()}${card("Lobby a conference", G.rules.re ? `${L.length ? `<p>${T[G.u].n} is in the ${G.cf[x.c].n}. Lobbying makes an invitation more likely this offseason. Winning helps more.</p>` : ""}<div class="row">${L.map((i) => `<button data-a="lob|${i}" class="${G.lobby === i ? "p" : ""}" aria-pressed="${G.lobby === i}">${G.cf[i].n}</button>`).join("") || "<p>You are already in the strongest conference.</p>"}</div>${termsTx()}` : "<p>Realignment is frozen in this world.</p>")}</div><div class="stk">${bookCard()}<section class="papr"><p class="ps">Contract</p><h2>${me().n}</h2><p><span class="big">$${G.con.s}M</span> a year, ${plural(G.con.y, "year")} left.</p><p class="m">Below 18 job security at season's end, you are out. When a contract expires, the bar is 36. Each spring, 40% of anything above 62 wears off, because athletic directors have short memories.</p><p class="sig br">${me().n}</p></section>${card("House rules", `<div class="pl"><span class="b">Difficulty</span>${G.ph === "off" ? seg("rule|diff", G.rules.diff ?? 1, DFN) : `<span class="big">${DFN[G.rules.diff ?? 1]}</span>`}<p class="m">${DFX[G.rules.diff ?? 1]} ${G.ph === "off" ? "It covers everything, starting now." : "You can change it after the season."}</p><span class="b">NIL money</span>${seg("rule|nil", G.rules.nil, ["Off", "On"])}<span class="b">Portal</span>${seg("rule|portal", G.rules.portal, ["Closed", "Open"])}<span class="b">Staff help</span>${seg("gdhelp", G.gd_off ? 0 : 1, ["Off", "On"])}<p class="m">On: your staff covers whatever you skip. Off: what you skip stays undone.</p><span class="b">Realign</span>${seg("rule|re", G.rules.re, ["Frozen", "Realistic", "Chaos"])}${ARCADE.row()}${typeof showOpt === "function" ? showOpt() : ""}</div><div><button data-a="exit">Save and go to the main menu</button></div><p class="m">${!cloud ? "Saved in this browser." : U.cl === "conflict" ? 'Saved in this browser only. Your account holds a different copy, saved from another device. <button data-a="keep">Keep this copy</button> <button data-a="other">Use the other copy</button>' : U.cl === "late" ? "Saved in this browser. The account copy is behind and will retry." : "Saved to this browser and your account."}</p>`)}</div></div></main>`;
};

/* ---------- offseason ---------- */
function offV() {
  const s = G.os,
    b = [o0, o1, o2, o3, portalV, o5, o6][s]();
  return `${band(`<div class="step">${STG.map((n, i) => (!G.rules.portal && i === 4 ? "" : `<span class="${i === s ? "on" : i < s ? "dn" : ""}">${n}</span>`)).join("")}</div>`, "thin")}${b}<div class="tint" style="margin-top:36px"><div class="wrap low">${newsCard(6)}${pulse()}</div></div>`;
}
const pad = (b) => `<div class="wrap stk" style="padding-top:28px">${b}</div>`,
  award = (t, p) =>
    `<div>${ph(p, p.t, 120)}<span class="ps">${t}</span><span class="nm">${p.n}</span><span>${tag(p.t)} ${POS[p.p]}</span></div>`;
const o0 = () => {
  const h = G.hist[0],
    c = G.champs[0],
    a = G.aw,
    mine = a.aa.filter((p) => p.t === G.u);
  return (
    band(
      `<div class="yr"><p class="hrs"><b>${h.w}-${h.l}</b></p><div><h1>${h.note}</h1><p class="lede">Finished No. ${h.rk}, started No. ${G.pre}. The goal was ${plural(h.goal, "win")}. ${G.fired ? "The athletic director let you go. Other schools will call in the next step." : `${h.w >= h.goal + 2 ? "The athletic director is thrilled." : h.w >= h.goal ? "The athletic director is satisfied." : "The athletic director expected more."}`}</p><p>${G.fired ? "" : `Contract: ${plural(G.con.y, "year")} left at $${G.con.s}M. `}The department ${G.cashIn < 0 ? "lost" : "cleared"} ${M1(Math.abs(G.cashIn))} after bills.${G.sweep ? ` The university took ${M1(G.sweep)}: half of whatever you leave above ${M1(saveCap())} goes back to the provost.` : ""}</p></div></div>`,
    ) +
    `<div class="champ" style="${tc(c.t)}"><div class="wrap">${helm(c.t, 150)}<div><p class="ps">${G.y} national champions</p><h2>${T[c.t].n}</h2><p>${c.s} over ${T[c.r].n}. Coach ${c.c}.</p></div></div></div>` +
    pad(
      card(
        "The awards",
        `<div class="cls aw">${award("Player of the Year", a.h[0])}${award("Best defender", a.d)}${award("Best freshman", a.f)}${mine.map((p) => award("All-American", p)).join("")}</div>`,
      ),
    )
  );
};
const o1 = () =>
  pad(
    `<div><h1 class="hd1">${G.fired ? "You need a job" : G.offers.length ? "The phone is ringing" : "The phone is quiet"}</h1><p class="lede">${G.offers.length ? (G.fired ? "Three athletic directors still believe in you." : "These schools want to talk. Taking a job means leaving this roster behind.") : G.moved ? "You have your new office. Unpack." : "No calls this year. Stay the course."} ${plural(G.open.length, "job")} open around the country.</p></div>${askCard()}`,
  ) +
  (G.offers.length
    ? `<div class="offs">${G.offers
        .map((o, k) => {
          const t = T[o.t],
            g = G.t[o.t];
          return `<div style="${tc(o.t)}">${helm(o.t, 110)}<h2>${t.n}</h2>${vit([
            ["Pay", `$${o.s}M a year`],
            ["Length", plural(o.y, "year")],
            ["Conference", G.cf[g.c].n],
            ["Prestige", Math.round(g.p)],
            ["Last season", rec(g)],
          ])}<button class="p" data-a="job|${k}">${U.job === k ? "Tap again to accept" : "Take the job"}</button></div>`;
        })
        .join(
          "",
        )}</div>${G.fired ? "" : '<div class="wrap"><p class="m" style="padding-top:14px">Continue to stay where you are.</p></div>'}`
    : "");
// Signing Day: one recruit at a time under the light, three hats on the table. Whoever just chose stays on stage above the next one.
const hats = () => {
  const S = G.sd,
    q = S.r.map((i) => G.rec.find((r) => r.i === i)).filter(Boolean),
    left = q.filter((r) => !S.d[r.i]),
    done = q.filter((r) => S.d[r.i]),
    last = done.find((r) => r.i === U.hl),
    cur = left[0];
  const table = (r, d) => {
    const H = lead(r)
      .filter((x) => x[0] !== G.u)
      .slice(0, 2)
      .map((x) => x[0]);
    H.splice(1, 0, G.u);
    if (d === 2 && r.c >= 0 && !H.includes(r.c)) H[0] = r.c;
    return `<div class="hats">${H.map((t) => `<span class="${d ? (r.c === t ? "pk" : "np") : ""}">${helm(t, lay() === "t" ? 82 : 132)}<b>${T[t].n}</b></span>`).join("")}</div>`;
  };
  const say = (r, d) =>
      d === 1 ? `He is coming to ${T[G.u].n}` : r.c >= 0 ? `He picks ${T[r.c].n}` : "He is waiting for spring",
    res = (r) =>
      `<div class="li"><span class="ph">${face(r, S.d[r.i] === 1 ? G.u : r.c >= 0 ? r.c : null, 50)}</span><span><span class="nm">${r.n}</span> ${stars(r.s)}<br><span class="m">${POSN[r.p]}</span></span><span class="b ${S.d[r.i] === 1 ? "good" : "bad"}">${say(r, S.d[r.i])}</span></div>`;
  const pc = (r, k) => Math.round(hatP(r, HAT[k]()) * 100) + "%";
  return `<div class="stage">${last ? `<div class="wrap act1 ${S.d[last.i] === 1 ? "won" : ""}">${ph(last, S.d[last.i] === 1 ? G.u : last.c >= 0 ? last.c : null, 150)}<div><p class="ps">${last.n}</p><h1 class="${S.d[last.i] === 1 ? "br" : ""}">${say(last, S.d[last.i])}</h1></div></div>` : ""}${
    cur
      ? `<div class="spot"><p class="ps">${left.length === 1 ? "The last one tonight" : `${left.length} still to choose, live on television`}</p>${ph(cur, null, 240)}<h1>${cur.n}</h1><p>${stars(cur.s)} ${POSN[cur.p]}, ${cur.tw}, ${cur.h}</p></div>${table(cur, 0)}<div class="wrap"><p class="lede">You get one last move.</p>${((
          r,
        ) => {
          const v = Math.round((ask(r) * 1.4) / 5) * 5;
          return `<div class="mvs"><button data-a="hat|${r.i}|call">Call him<b>${pc(r, "call")}</b></button><button data-a="hat|${r.i}|prom">Promise a start<b>${pc(r, "prom")}</b></button>${G.rules.nil ? `<button data-a="hat|${r.i}|nil" ${v - (r.nil || 0) > nilFree() ? "disabled" : ""}>Go all in, ${money(v)}<b>${pc(r, "nil")}</b></button>` : ""}<button data-a="hat|${r.i}|sit">Trust the work<b>${pc(r, "sit")}</b></button><button class="q" data-a="hat|${r.i}|walk">Walk away</button></div>`;
        })(cur)}</div>`
      : ""
  }${done.length ? `<div class="wrap ls dn1">${done.map(res).join("")}</div>` : ""}</div>`;
};
const o2 = () =>
  G.sd && !G.sd.done
    ? hats()
    : `${G.sd ? hats() : ""}${pad(`${G.left && G.left.length ? card(G.left.some((l) => l.hc !== 0) ? "Your tree grew" : "A chair is empty", G.left.map((l) => `<div class="aide">${phc(l, l.t, 120)}<div><h3>${l.n}</h3><p>${l.hc === 0 ? "Took the same job at" : "Leaves to become head coach at"} ${T[l.t].n}. ${l.h ? HOW[l.h] + ". " : ""}You need a new ${l.r === "OC" ? "offensive" : "defensive"} coordinator, or promote from within.</p></div></div>`).join("") + `<div><button class="p" data-a="go|staff">Go to the Coaches Office</button></div>`) : ""}${classCard()}${card("Team recruiting rankings", `<div class="two">${[G.cls.slice(0, 8), G.cls.slice(8, 16)].map((L, q) => `<table class="nh"><tbody>${L.map((c, k) => `<tr class="${c.t === G.u ? "me" : ""}"><td class="b">${k + 1 + q * 8}</td><td>${tmb(c.t)}</td><td class="n">${c.n} signed</td></tr>`).join("")}</tbody></table>`).join("")}</div>`)}`)}`;
const o3 = () =>
  pad(
    `${
      G.risk.length
        ? keepV()
        : `<div><h1 class="hd1">The room is quiet</h1><p class="lede">${G.rules.portal ? "Nobody is threatening to leave. Enjoy it." : "With the portal closed, everyone with eligibility is back."}</p></div>`
    }<div class="low">${card(
      "Thank you, seniors",
      G.gone.length
        ? `<div class="cls sen">${G.gone
            .slice(0, 12)
            .map(
              (p) =>
                `<div>${ph(p.i == null ? { ...p, i: [...p.n].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 99991, 7) } : p, G.u, 110)}<span class="nm">${sn(p.n)}</span><span class="m">${POS[p.p]}, ${p.o}</span></div>`,
            )
            .join("")}</div>${
            G.gone.length > 12
              ? `<p>${G.gone
                  .slice(12)
                  .map((p) => `${p.n} (${POS[p.p]})`)
                  .join(", ")}</p>`
              : ""
          }${talesV((t) => t.y === G.y && G.gone.some((p) => p.i != null && p.i === t.p)) /* STORY */}`
        : "<p>Nobody left.</p>",
    )}${card("Draft", `<table class="nh"><tbody>${G.dr.map((d) => `<tr class="${d.t === G.u ? "me" : ""}"><td class="b">${d.k}</td><td>${tag(d.t)} ${d.n}, ${POS[d.p]}</td><td class="n">Round ${d.rd}</td></tr>`).join("")}</tbody></table>`, { r: plural(my().df, "pick") + " from here" })}</div>`,
  );
const o5 = () => {
  let h = "";
  if (G.inv) {
    const c = G.inv.c;
    h += band(
      `<div class="inv"><p class="ps">${G.inv.done ? "Invitation answered" : "An invitation"}</p><h1>${G.cf[c].n}</h1><p class="tgs">${mem(
        c,
      )
        .map((i) => tag(i))
        .join(
          " ",
        )}</p>${G.inv.done ? `<p class="lede">${G.inv.y ? `Welcome to the ${G.cf[c].n}.` : (G.inv.x && !G.inv.o ? "" : G.inv.x || "") || "You stayed put."}</p>${G.inv.y ? termsTx() : ""}` : `<p class="lede">The commissioner wants ${T[G.u].n}. More money and tougher Saturdays: average prestige there is ${Math.round(avg(mem(c).map((i) => G.t[i].p)))}, against ${Math.round(avg(mem(my().c).map((i) => G.t[i].p)))} in the ${G.cf[my().c].n}.</p><div class="stk" style="gap:12px;max-width:760px;margin:16px 0">${termsCard()}</div><div class="row"><button class="p" data-a="inv|1">${G.inv.o && !invSame() ? "Accept their offer, not yours" : "Accept the invitation"}</button><button data-a="inv|0">Stay in the ${G.cf[my().c].ab}</button></div>`}</div>`,
    );
  }
  if (G.vote)
    h +=
      pad(
        G.vote.done
          ? `<div><h1 class="hd1">The vote is in</h1><p class="lede">${G.vote.r}</p></div>`
          : `<div><h1 class="hd1">Your league is voting</h1><p class="lede">The ${G.cf[G.vote.c].n} wants to add a school. Who gets your support?</p></div>`,
      ) +
      (G.vote.done
        ? ""
        : `<div class="offs vt">${G.vote.o.map((i, k) => `<button data-a="vote|${k}" style="${tc(i)}">${helm(i, 120)}<span class="h">${T[i].n}</span><span>Prestige ${Math.round(G.t[i].p)}, now ${G.cf[G.t[i].c].n}</span></button>`).join("")}</div><div class="wrap" style="padding-top:14px"><button data-a="vote|-1">Vote against expansion</button></div>`);
  return (
    h +
    pad(
      `${typeof confMap === "function" ? `<div class="mapslot">${confMap(lay())}</div>` : ""}${G.mv.length ? `<div><h1 class="hd1">Who moved</h1></div><div class="two mvs2">${moved(G.mv)}</div>` : `<div><h1 class="hd1">${G.vote ? "Nobody else has moved yet" : G.rules.re ? "Quiet so far" : "Realignment is frozen"}</h1><p class="lede">${G.rules.re ? 'The commissioners say they are "happy with where they are."' : "Every conference stays as it is."}</p></div>`}`,
    )
  );
};
const o6 = () =>
  band(
    `<div class="warh">${bigN(G.sprp, `${G.sprp === 1 ? "player gets" : "players get"} extra reps this spring`)}<p>${plural(G.gr.length, "player")} improved over the winter. The number beside each man is what he gained.</p><div class="do"><button data-a="go|program">Spend on facilities</button><button data-a="go|staff">Review the staff</button></div></div>`,
  ) +
  pad(
    `${dresCard()}${G.dir ? dirCard() : ""}<div class="ls two">${my()
      .r.filter((p) => p.g > 0 || p.sf === G.y)
      .sort((a, b) => b.g - a.g)
      .slice(0, 18)
      .map(
        (p) =>
          `<div class="li sp6">${ph(p, G.u)}<span><span class="nm">${p.n}</span><br><span class="m">${POS[p.p]}, ${YR[p.y]}</span></span><span class="rt"><span class="gn"><b>+${p.g}</b></span><span><b>${p.o}</b>Now</span><span><b>${p.q}</b>Ceiling</span><button data-a="sf|${p.i}" ${G.sprp && p.sf !== G.y ? "" : "disabled"}>${p.sf === G.y ? "Done" : "Extra reps"}</button></span></div>`,
      )
      .join("")}</div>`,
  );

/* ---------- plan, coordinators, terms, case file ---------- */
const tgtRow = (t, n) => {
  const ok = tOk(t),
    v = tVal(t),
    lim = t[0] === "pt",
    cr = t[0] === "cr",
    one = ["ms", "lg"].includes(t[0]),
    dn = G.dir ? G.y - G.dir.y + (G.ph === "off" ? 1 : 0) : 0,
    p = n == null || dn < 1 ? null : pace(t, Math.min(3, dn));
  const show =
      n == null
        ? ""
        : one
          ? ok
            ? "Done"
            : "Not yet"
          : cr
            ? v > 137
              ? "No class yet"
              : "Best: No. " + v
            : lim
              ? `${v} of ${t[1]} used`
              : `${v} of ${t[1]}`,
    good = (ok && !lim) || (lim && ok && n > 2);
  return `<div class="tgt"><i class="${good ? "y" : p === false ? "n" : ""}" aria-hidden="true">${good ? "✓" : p === false ? "!" : ""}</i><span>${tText(t)}${p === false && !good ? ` <span class="bad b">${lim ? "over pace" : "behind"}</span>` : ""}</span><b>${show}</b>${n == null || one || cr ? "" : `<div class="bar" style="--f:${lim ? (ok ? "var(--ac)" : "var(--bad)") : ok ? "var(--good)" : "var(--ac)"}"><i style="width:${cl((v / Math.max(1, t[1])) * 100, 0, 100)}%"></i></div>`}</div>`;
};
const resTx = (s) => {
  const u = unit(),
    a = RESAD[s];
  return `<p class="m">Hit all 3: job security ${sgn(a[3])}, ${M1(u * [1, 1.6, 2.8][s])} and a new five-year contract. Hit 2: ${sgn(a[2])} and ${M1(u * [0.4, 0.7, 1.1][s])}. Hit 1: ${sgn(a[1])}${s === 2 ? " and a one-year contract" : ""}. Miss everything: ${sgn(a[0])} and a one-year contract.</p>`;
};
function dirAsk() {
  const L = dirOpts(),
    fav = dirFav(),
    k = L.some((d) => d.k === U.dk) ? U.dk : fav,
    s = U.ds ?? 1,
    d = L.find((x) => x.k === k);
  if (!U.gdd)
    return `<section class="card sit"><header><h2>The next three years</h2></header><div class="bd"><p>The athletic director wants a three-year plan. His pick: <span class="b">${d.n.toLowerCase()}</span>. ${d.x}</p><div class="row"><button data-a="sign">Shake on it</button><button class="q" data-a="gdd">See the other options</button></div><p class="m">Leave it and your staff signs his pick at the end of week 3.</p></div></section>`;
  return `<section class="card sit"><header><h2>The next three years</h2></header><div class="bd"><h3>${pick2(["The athletic director has a whiteboard", "Lunch in the athletic director's office", "Bring a direction, he says"], G.y)}</h3><p>He wants one direction and three things he can check. Meet them and you are safe for a while. Miss them and he will remember who picked them.</p><div class="dirs">${L.map((x) => `<button class="ch" data-a="dk|${x.k}" aria-pressed="${x.k === k}">${x.n}${x.k === fav ? ' <span class="pill">His favorite, job security +4</span>' : ""}<small>${x.x}</small></button>`).join("")}</div><p class="b">${d.n}</p><p>${d.e()}</p>${seg(
    "ds",
    s,
    STK.map((x) => x[0]),
  )}<p class="m">${STK[s][1]}${stkCash(s) ? ` You get ${M1(stkCash(s))} today.` : ""}${s === 2 ? " Job security +3 for nerve." : ""}</p><div>${dirTargets(
    k,
    s,
  )
    .map((t) => tgtRow(t))
    .join(
      "",
    )}</div>${resTx(s)}<div><button data-a="sign">Shake on it</button></div><p class="m">Leave it and your staff signs his pick at the end of week 3.</p></div></section>`;
}
const pick2 = (a, k) => a[k % a.length];
const dirCard = () => {
  const D = G.dir,
    n = Math.min(3, G.y - D.y + 1);
  return card(
    `The plan: ${DIR[D.k].n.toLowerCase()}`,
    `<p>${DIR[D.k].e()}</p><div>${D.t.map((t) => tgtRow(t, n)).join("")}</div>${resTx(D.s)}<p class="m">He checks progress every spring. On pace is worth +3 job security, one target behind -2, two or more -6.${D.pn && D.pn[0] === G.y - D.y + (G.ph === "off" ? 1 : 0) ? ` Last check: ${D.pn[1] ? sgn(D.pn[1]) : "no change"}.` : ""}</p>`,
    { r: `Season ${n} of 3, ${STK[D.s][0].toLowerCase()}` },
  );
};
const dresCard = () => {
  const r = G.dres;
  if (!r || r.y !== G.y) return "";
  return card(
    "Three years are up",
    `<p class="big">${r.n} of 3</p><p>${["He slides the whiteboard photo across the desk and says nothing.", "One. He holds up one finger, which you did not need.", 'Two of three. He calls it "a foundation," and he means it kindly.', "All three. He frames the whiteboard."][r.n]}</p><div>${r.t
      .map((t) => {
        const one = ["ms", "lg"].includes(t[0]),
          low = t[0] === "pt" || t[0] === "cr",
          ok = low ? t[2] <= t[1] : t[2] >= t[1];
        return `<div class="tgt"><i class="${ok ? "y" : "n"}" aria-hidden="true">${ok ? "✓" : "!"}</i><span>${TG[t[0]](t[1], t)}</span><b>${one ? (ok ? "Done" : "Missed") : t[2]}</b></div>`;
      })
      .join(
        "",
      )}</div><div class="row"><span class="pill ${r.ad > 0 ? "good" : "bad"}">Job security ${sgn(r.ad)}</span>${r.cash ? `<span class="pill good">Cash +${M1(r.cash)}</span>` : ""}</div>${r.con ? `<p class="b">${r.con}</p>` : ""}<p class="m">You agree on the next three years before week 4.</p>`,
    { r: DIR[r.k].n },
  );
};
/* staff */
const coMood = (c) => {
  if (!c) return "";
  const P = G.ph === "off" && G.os === 1 && !G.moved ? leaveP(c) : null,
    h = hap(c);
  return `<div class="sub2"><h3>${c.n}, ${sideN(c)}</h3><div class="row"><span class="pill">Wants: ${AMB[amb(c)].toLowerCase()}</span>${c.home ? '<span class="pill good">Promoted from within</span>' : ""}${c.ctl ? `<span class="pill">Runs the ${sideN(c)}</span>` : ""}${c.pj ? `<span class="pill">You promised to back him ${c.pj > G.y ? "next" : "this"} winter</span>` : ""}${(c.rz || 0) > 0 ? `<span class="pill">Paid ${Math.round(c.rz * 100)}% over his grade</span>` : ""}</div>${meter("Contentment", h)}${P ? `<p class="m">Odds this winter: head job ${Math.round(P.hj * 100)}%, same job elsewhere ${Math.round(P.lat * 100)}%.</p>` : ""}${c.ctl ? `<div><button data-a="take|${c.i}">${U.tk === c.i ? "Tap again: contentment -25" : "Take the call sheet back"}</button></div>` : ""}</div>`;
};
function askCard() {
  if (G.ph !== "off" || G.os !== 1 || G.moved || G.fired) return "";
  const L = [my().oc, my().dc].map((i) => G.co[i]).filter((c) => c && c.yr > 0);
  if (!L.length) return "";
  return card(
    "Your coordinators want a word",
    L.map((c) => {
      const o = staffAsk(c),
        a = amb(c),
        P = leaveP(c);
      return `<div class="sub2"><h3>${c.n}, ${c.role === "OC" ? "offense" : "defense"}</h3><p>${pick2(
        [
          [
            'His agent has "a few numbers to walk through."',
            "He has a printout of what the league pays. His row is highlighted.",
          ],
          ["He would like to stop asking permission.", "He has thoughts about who should be holding the call sheet."],
          ['He has a binder labeled "My Program." It has tabs.', "He asks what you wore to your first head coach interview."],
        ][a],
        c.i + G.y,
      )} ${c.pj === G.y ? '<span class="b">You promised to back him this winter.</span>' : ""}</p><div class="row"><span class="pill">Wants: ${AMB[a].toLowerCase()}</span><span class="pill">${c.role === "OC" ? c.off : c.def} rating</span><span class="pill ${P.hj > 0.3 ? "bad" : ""}">Leaves for a head job ${Math.round(P.hj * 100)}%</span><span class="pill ${P.lat > 0.15 ? "bad" : ""}">Same job elsewhere ${Math.round(P.lat * 100)}%</span></div>${meter("Contentment", hap(c))}${o.length ? `<div class="dirs">${o.map((x) => `<button class="ch" data-a="stf|${c.i}|${x.k}" ${x.no ? "disabled" : ""}>${x.t}<small>${x.s}</small></button>`).join("")}</div>` : `<p class="b">${c.an ? c.an.t : ""}</p>`}</div>`;
    }).join(""),
    { raw: 1, r: 'Optional. Skip it and your staff answers' },
  );
}
const moodCard = (a, b) =>
  card("How they feel about the job", [a, b].map(coMood).join("") || "<p>Both chairs are empty.</p>", { raw: 1 });
const benchCard = (off) => {
  const r = ["OC", "DC"]
    .map((k) => {
      const c = asst(k),
        q = k === "OC" ? c.off : c.def,
        s = coachSal(c),
        cur = G.co[my()[k.toLowerCase()]];
      return `<div class="li" style="grid-template-columns:minmax(0,1fr)"><span><span class="nm">${c.n}</span>, ${c.age}<br><span class="m">Understudy, ${k === "OC" ? "offense" : "defense"}. Rated ${q}${cur ? `, against ${sideQ(cur)} for ${cur.n}` : ""}. Recruiting ${c.rec}. ${M1(s)}, a hometown price.${c.yr ? ` ${plural(c.yr, "year")} waiting.` : ""}</span></span>${off ? `<div><button data-a="promo|${k}" ${G.cash < s ? "disabled" : ""}>${U.pm === k && cur ? `Tap again to replace ${cur.n}` : `Promote to ${k}`}</button></div>` : ""}</div>`;
    })
    .join("");
  return card(
    "Next man up",
    `<div class="ls">${r}</div><p class="m">Understudies improve every season and start out content. After a few years of waiting they start answering other phones.</p>`,
    { raw: 1 },
  );
};
const taleCard = () => {
  const L = treeTale();
  if (!L.length) return "";
  return card(
    "Where they are now",
    L.map((c) => {
      const vw = c.vw || 0,
        vl = c.vl || 0,
        hc = c.role === "HC" && c.t >= 0;
      return `<div class="sub2"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${c.t >= 0 ? helm(c.t, 48) : ""}<div><p><span class="b">${c.n}</span> <span class="m">ran your ${c.br.r === "OC" ? "offense" : "defense"} for ${plural(c.br.n, "season")}, until ${c.br.y}</span></p><p>${hc ? `Head coach at ${T[c.t].n}${c.hy ? ` since ${c.hy}` : ""}.` : c.t >= 0 ? `${c.role === "OC" ? "Offensive" : "Defensive"} coordinator at ${T[c.t].n}.` : c.role === "Retired" ? "Retired. Fishes." : "Out of work, and answering on the first ring."} ${HOW[c.br.h]}.</p><div class="row">${c.w + c.l ? `<span class="pill">${c.w}-${c.l} as head coach</span>` : ""}${c.ti ? `<span class="pill">${plural(c.ti, "national title")}</span>` : ""}${c.ct ? `<span class="pill">${plural(c.ct, "league title")}</span>` : ""}${vw + vl ? `<span class="pill ${vl >= vw ? "good" : "bad"}">You are ${vl}-${vw} against him</span>` : ""}</div></div></div></div>`;
    }).join(""),
    { raw: 1, r: plural(L.length, "former assistant") },
  );
};
/* money */
const bookCard = () => {
  const L = incParts(),
    t = income();
  return card(
    "The books",
    `<div class="bk2">${L.map(([n, v]) => `<span>${n}</span><b class="${v < 0 ? "bad" : ""}">${v < 0 ? "-" : "+"}${M1(Math.abs(v))}</b>`).join("")}<span class="t b">Left over next year</span><b class="t">${t < 0 ? "-" : ""}${M1(Math.abs(t))}</b></div><p class="m">The university takes half of anything left above ${M1(saveCap())} when the season ends. Finish in the red and it costs 6 job security.</p>`,
  );
};
const termsTx = () => {
  const m = G.terms && G.terms.c === my().c ? G.terms : null;
  return `<p class="m">${m && myShare() < 1 ? `You receive ${an(Math.round(m.sh * 100))}% share of the ${G.cf[m.c].n} payout until ${m.un}. ` : ""}Leaving the ${G.cf[my().c].ab} costs ${M1(exitFee())}, spread over three years.${m && m.riv >= 0 ? ` ${T[m.riv].n} is on your schedule every year, by contract.` : ""}${m && m.lost && m.lost.length ? ` Without a contract, you only see ${m.lost.map((i) => T[i].n).join(" and ")} about one year in three.` : ""}</p>`;
};
/* realignment terms */
function termsCard() {
  const v = G.inv;
  if (!v.o) return "";
  const o = v.o,
    d = v.d,
    L = rivPick(v.c),
    pay = confPay(v.c),
    old = confPay(my().c) * myShare(),
    lost = lostRiv(v.c),
    same = invSame(),
    open = v.sent < 2,
    k = open ? d : o;
  const now = exitFee();
  return `${v.x ? `<p class="note">${v.x}</p>` : ""}<p>${same || !open ? "On the table" : "Your counter"}: <span class="b">${M1(pay * SHR[k.sh])} a year</span>${k.sh === 3 ? ", a full share from day one" : ` for five years, then the full ${M1(pay)}`}. You make ${M1(old)} from the ${G.cf[my().c].ab} today. Leaving costs ${M1(now)} over three years.</p>
 ${
   open
     ? `<p class="b">Revenue share, first five years</p>${seg(
         "trm|sh",
         d.sh,
         SHR.map((x) => Math.round(x * 100) + "%"),
       )}<p class="b">Exit fee if you ever leave them</p>${seg(
         "trm|fee",
         d.fee,
         [0, 1, 2].map((i) => M1(feeOf(v.c, i))),
       )}${L.length ? `<p class="b">One protected rivalry, played every year</p><div class="chips"><button data-a="trm|riv|-1" aria-pressed="${d.riv < 0}">None</button>${L.map((i) => `<button data-a="trm|riv|${i}" aria-pressed="${d.riv === i}">${T[i].n}</button>`).join("")}</div>` : ""}`
     : ""
 }
 ${lost.length ? `<p class="m">You leave ${lost.map((i) => T[i].n).join(" and ")} behind. Any rival you do not protect costs 3 with the fans and only shows up about one year in three.</p>` : ""}
 ${open ? `<div><button data-a="ctr" ${same ? "disabled" : ""}>${same ? "Change a term to counter" : `Send the counter, ${Math.round(invP() * 100)}% they agree`}</button></div><p class="m">${v.sent ? "One counter left." : "You can counter twice."} They give on one thing if you give on another: a bigger exit fee buys a bigger share.${!same && invP() < 0.3 ? " This one is greedy enough that they may walk away." : ""}</p>` : ""}`;
}
/* the case file */
function caseCard() {
  const c = G.cs,
    b = PB();
  let h = "";
  if (c) {
    const O = G.ph === "season" ? caseOpts() : [],
      st = ["Questions", "Inquiry", "Ruling"],
      at = { warn: 0, open: 1, done: 2 }[c.st];
    h += `<section class="card sit"><header><h2>The case file</h2><span>${c.st === "done" ? "Closed" : G.ph === "off" ? "Paused until the season" : (c.st === "open" && c.p) || c.st === "warn" ? plural(c.n, "week") + " to go" : plural(c.n, "week") + " to answer"}</span></header><div class="bd"><div class="chst">${st.map((x, i) => `<span class="${i === at ? "on" : ""}">${x}</span>`).join("")}</div><h3>${c.st === "warn" ? "Somebody is asking about you" : c.st === "open" ? "The NCAA would like a word" : c.p ? "The ruling is in" : "It went away"}</h3>
 ${c.st === "warn" ? `<p>A compliance officer closes your door before she sits down. ${c.trk ? "Two men in plain suits have the bill of sale for that truck." : "Investigators have called two former players and a man who sells trucks."} Nothing is official yet, and right now is the cheapest this will ever be.</p>` : c.st === "open" ? `<p>The letter is four pages and uses the word "allegedly" once. The charge is <span class="b">${SEV[c.sev].toLowerCase()}</span>. If it sticks: ${penTx(c.sev)}.</p>` : `<p>${c.r}</p>`}
 ${c.st !== "done" ? `<div class="row"><span class="pill ${c.ev >= 60 ? "bad" : ""}">Evidence: ${EVW(c.ev)}</span><span class="pill">Integrity ${Math.round(G.m.integ)}</span>${PB() ? '<span class="pill bad">Already on probation</span>' : ""}</div>` : ""}${c.x && c.st !== "done" ? `<p class="note">${c.x}</p>` : ""}
 ${O.length ? `<div class="chs">${O.map((o) => `<button class="ch" data-a="case|${o.k}" ${o.no ? "disabled" : ""}>${o.t}<small>${o.s}</small></button>`).join("")}</div>` : c.st === "done" ? '<div><button data-a="casex">Close the file</button></div>' : '<p class="m">Nothing to do now but wait, which they are better at than you.</p>'}</div></section>`;
  }
  if (b && (!c || c.st === "done")) {
    const L = [
      pbSp() ? `${plural(pbSp(), "fewer roster spot")} through the ${b.spy + 1} class` : "",
      pbNil() ? `collective cut ${Math.round(b.nil * 100)}% through ${b.nly}` : "",
      (b.ban || [])
        .filter((y) => y >= G.y)
        .map((y) => `no postseason in ${y}`)
        .join(""),
    ].filter(Boolean);
    h += card(
      "On probation",
      `<p>${L.length ? ((x) => x[0].toUpperCase() + x.slice(1))(L.join(", ")) + ". " : ""}Probation runs through ${b.y}. Another case before then is judged one level worse.</p>`,
    );
  }
  return h;
}

/* ---------- game day ---------- */
// Each piece draws one part of the broadcast from the gd helpers at the end of game.js.
const drvLine = (d) => `${plural(d.n, "play")}, ${plural(d.yds, "yard")}${d.sec > 0 ? ", " + clk(d.sec) : ""}`;
const fldOf = (t) =>
  `--field:light-dark(${T[t].c1},${muddy(T[t].c1) ? "#1b222c" : `color-mix(in srgb,${T[t].c1} 48%,#0a0d12)`});--fon:light-dark(${onT(T[t].c1)},#fff);--c1:${T[t].c1}`;
function gameV() {
  const L = fixL(G.live),
    D = L.dec,
    s = (i) => {
      const t = L.t[i];
      return `<div class="s" style="background:${T[t].c1};color:${onT(T[t].c1)}">${helm(t, 92)}<div><h2>${T[t].n}</h2><span>${G.t[t].rk <= 25 ? "No. " + G.t[t].rk + ", " : ""}${rec(G.t[t])}</span>${L.over || L.pre ? "" : `<span class="tos" role="img" aria-label="${plural(L.to[i], "timeout")} left">${[0, 1, 2].map((k) => `<i class="${k < L.to[i] ? "on" : ""}"></i>`).join("")}</span>`}</div><b>${L.pre ? "" : L.s[i]}</b></div>`;
    };
  const c = gdDrive(),
    wp = (gdWin() || { now: 50 }).now,
    bn = showBn(),
    m = gdMom();
  const strip =
    L.pre || L.over
      ? ""
      : `<div class="bc ${D ? "sm" : ""}"><p>${c && c.n ? `${T[c.t].n} drive: ${drvLine(c)}` : `${T[L.t[L.p]].n} ball`}. ${WX[L.wx.k].n}.</p><div class="mo"><span>Momentum</span><div class="mb" role="img" aria-label="Momentum ${m.even ? "is even" : "with " + T[m.t].n}"><i style="${m.side ? "left" : "right"}:50%;width:${m.v / 2}%;background:${T[m.t].c1}"></i></div><b>${m.even ? "Even" : T[m.t].a}</b></div><div class="mo"><span>Win chance</span><div class="mb wp"><i style="left:0;width:${wp}%"></i></div><b>${wp}%</b></div></div>`;
  return `<div class="game"><div class="sb">${s(0)}<div class="c"><b>${L.pre ? "Pregame" : L.over ? "Final" : L.ot ? "OT" + (L.ot > 1 ? L.ot : "") : clk(L.c)}</b><span>${L.over || L.ot || L.pre ? L.nm || "Week " + G.w : ordn(L.q) + " quarter"}</span>${L.over || L.pre ? "" : `<span class="dn">${L.k2 ? "After the touchdown" : L.ko != null ? "Kickoff" : `${ordn(Math.min(4, L.dn))} and ${L.ds >= 100 - L.y ? "goal" : L.ds}`}</span><span>${L.k2 || L.ko != null ? "" : `${T[L.t[L.p]].a} ball, ${L.y === 50 ? "midfield" : yl(L.y)}`}</span>`}</div>${s(1)}</div>${L.over ? "" : `<div class="fw ${L.pre ? "pre" : ""}">${field(L)}${bn ? `<div class="bn ${bn.k} ${bn.old ? "old" : ""}"><b>${bn.h}</b><span>${[bn.s, bn.w].filter(Boolean).join(". ")}</span></div>` : ""}</div>`}${strip}</div><main class="home">${L.pre ? preV() : L.over ? overCard() : `${D ? callCard() : paceV()}<div class="wrap low gdl"><div class="stk">${logCard()}${drvCard()}</div><div class="stk">${L.h1 && [0, 1].some((i) => L.xs[i][0] + L.xs[i][1] > L.h1[1][i][0] + L.h1[1][i][1]) ? sinceCard() : ""}${wpCard()}${boxCard()}${ootCard()}</div></div>`}${L.over ? "" : '<div class="wrap lv"><button class="q" data-a="exit">Save and leave the game</button></div>'}</main>`;
}
// A callout is up for a few seconds, however long the screen waits for an answer.
let bnK, bnT, bnH;
function showBn() {
  const b = gdBig();
  if (!b) return null;
  const k = [G.y, G.w, b.n, b.h].join("|"),
    ms = 1900;
  if (k !== bnK) {
    bnK = k;
    bnT = Date.now();
    clearTimeout(bnH);
    bnH = setTimeout(() => document.querySelectorAll(".bn").forEach((e) => e.remove()), ms);
  }
  const age = Date.now() - bnT;
  return age < ms ? { ...b, old: age > 300 } : null;
}
const stopSeg = () =>
  `<div class="stop"><span class="b" id="stopl">Stop me for</span>${seg("ask", askLv(), ["Nothing", "Big moments", "More calls"])}</div>${ARCADE.bar()}`;
function paceV() {
  const L = G.live;
  return `<section class="fld onf call pace"><div class="wrap">${sinceV(L)}<div class="row"><button class="p" data-a="skip">On to my next call</button><button data-a="run">${U.run ? "Pause" : "Watch it play out"}</button><button data-a="one">Next play</button>${U.run || U.spd ? `<button data-a="spd">Speed: ${["normal", "fast"][U.spd]}</button>` : ""}<button class="q" data-a="simo">Sim to the end</button></div>${stopSeg()}</div></section>`;
}
// What came of the last call, and what has happened since.
function sinceV(L) {
  const e = L.dl[L.dl.length - 1];
  if (!e) return "";
  const df = e.w1 != null ? e.w1 - e.w0 : null,
    ds = L.dr
      .slice(e.dr)
      .filter((d) => d[6])
      .slice(-4);
  if (L.pg && !ds.length && L.pg.w !== "x") return "";
  return `<div class="rc"><p><span class="b">You: ${e.c}.</span> ${e.r || ""}${df != null && e.w0 !== e.w1 ? ` <span class="b sw">${e.w0}% to ${e.w1}% to win</span>` : ""}</p>${ds.length ? `<details><summary>What happened since</summary><p class="m">${ds.map((d) => `${T[L.t[d[0]]].n} ${{ TD: "touchdown", FG: "field goal", Punt: "punt", INT: "interception", "INT TD": "interception returned for a touchdown", Fumble: "lost fumble", Downs: "stopped on downs", "Missed FG": "missed field goal", Safety: "gave up a safety", Half: "ran out the half", "Return TD": "ran the kick back for a touchdown" }[d[6]] || "drive over"}${d[4] ? ` (${plural(d[4], "play")}, ${plural(d[5], "yard")})` : ""}`).join(". ")}.</p></details>` : ""}</div>`;
}
// The call card is the star of game day: the question in headline type on the school's color, the man it concerns, and every choice with its odds.
function callCard() {
  const L = G.live,
    D = L.dec,
    p = D.pid != null && my().r.find((p) => p.i === D.pid),
    n = (L.nd || 0) + 1;
  return `<section class="fld onf call" id="call"><div class="wrap">${sinceV(L)}${sideTold(L) /* STORY */}<div class="ask ${p ? "" : "np"}">${p ? ph(p, G.u, 240) : ""}<div><p class="ps">${D.k === "half" ? "Halftime" : `Your call, coach. Number ${n} today`}</p><h1>${D.h}</h1><p class="lede">${D.x}</p></div></div>${
    D.f
      ? `<div class="wk">${[
          ["Working", D.f.w],
          ["Not working", D.f.l],
        ]
          .map(([t, a]) => `<div><h3>${t}</h3>${a.map((x) => `<p>${x}.</p>`).join("") || "<p>Nothing stands out.</p>"}</div>`)
          .join("")}</div>`
      : ""
  }<div class="opts">${D.o.map((o) => `<button data-a="dec|${o[0]}"><b>${o[1]}</b><span>${o[2]}</span></button>`).join("")}</div></div></section>`;
}
const logCard = () => {
  const L = G.live,
    lg = [...L.log].reverse().slice(0, 70);
  return card(
    "Play by play",
    `<div class="log">${lg
      .map((l, i) => {
        const n = l.k === "q" || !i || lg[i - 1].p !== l.p || lg[i - 1].k === "q";
        return `<div class="${l.k} ${n ? "dr" : ""}">${l.k === "q" || l.k === "o" || !n ? "<span></span>" : tag(L.t[l.p])}<small>${l.q > 4 ? "OT" : "Q" + l.q + " " + clk(l.c)}</small><span>${l.t}</span></div>`;
      })
      .join("")}</div>`,
    { raw: 1 },
  );
};
function drvCard() {
  const L = G.live;
  return L.dr.length
    ? card(
        "Drives",
        `<div class="dv">${gdDrives()
          .map(
            (d) =>
              `<div>${tag(d.t)}<span><span class="b">${d.q > 4 ? "OT" : "Q" + d.q + " " + clk(d.c)}</span> from ${d.from}<br><span class="m">${drvLine(d)}</span></span><span class="b ${/^(TD|FG|Return TD)$/.test(d.res) ? "good" : /Punt|Half|End/.test(d.res) ? "" : "bad"}">${d.res}</span></div>`,
          )
          .join("")}</div>`,
        { raw: 1 },
      )
    : "";
}
// Your chance to win after every snap. The dot marks the call that moved it most.
function wpCard(mark) {
  const L = G.live,
    W = gdWin();
  if (!W || W.pts.length < 3) return "";
  const w = W.pts,
    n = w.length - 1,
    X = (i) => +((i / n) * 600).toFixed(1),
    Y = (v) => +(148 - v * 1.44).toFixed(1),
    ln = w.map((v, i) => X(i) + " " + Y(v)).join("L"),
    { lo, hi } = W;
  return card(
    L.over ? "How it felt" : "Win chance",
    `<div class="wl"><svg viewBox="0 0 600 152" preserveAspectRatio="none" role="img" aria-label="Your win chance went from ${w[0]} percent to ${w[n]} percent, high ${hi}, low ${lo}"><path d="M0 76H600" class="mid"/>${L.wq
      .filter((i) => i > 0 && i < n)
      .map((i) => `<path d="M${X(i)} 0V152" class="qt"/>`)
      .join(
        "",
      )}<path d="M0 76L${ln}L600 76Z" class="ar"/><path d="M${ln}" class="li_"/></svg>${mark ? `<i style="left:${cl((mark.wi / n) * 100, 1, 99)}%;top:${Y(w[Math.min(n, mark.wi)]) / 1.52}%"></i>` : ""}</div><div class="row sp m"><span>Kickoff ${w[0]}%</span><span>High ${hi}%, low ${lo}%</span><span class="b">${L.over ? "Final" : "Now"} ${w[n]}%</span></div>`,
  );
}
function sinceCard() {
  const L = G.live,
    [S0, X0] = L.h1,
    u = L.u,
    S = L.st,
    X = L.xs,
    o = 1 - u,
    f = (a, b) => (b > 0 ? (a / b).toFixed(1) : "-"),
    hn = L.hn /* STORY */ || {
      run: "Lean on the ground game",
      air: "Open up the passing game",
      srd: "Load up against the run",
      spd: "Take away the pass",
      fire1: "The speech that landed",
      fire0: "The speech that did not",
    }[L.hk];
  const row = (k, t, a, b, g) =>
      `<tr class="${k.split(",").includes(L.hk) ? "me" : ""}"><td>${t}</td><td class="n">${a}</td><td class="n b">${b}</td></tr>`,
    A = (i, k) =>
      k
        ? [S0[i][1], X0[i][1] + X0[i][3], S[i][1] - S0[i][1], X[i][1] + X[i][3] - X0[i][1] - X0[i][3]]
        : [S0[i][0], X0[i][0], S[i][0] - S0[i][0], X[i][0] - X0[i][0]];
  const r = (k, t, i, p) => {
      const [a, b, c, d] = A(i, p);
      return row(k, t, f(a, b), f(c, d));
    },
    sh = (x, y) => (x + y > 0 ? Math.round((x / (x + y)) * 100) + "%" : "-"),
    ru = A(u, 0),
    pu = A(u, 1);
  return card(
    "Since halftime",
    `${hn ? `<p class="b">Your adjustment: ${hn}</p>` : ""}<table><thead><tr><th></th><th class="n">1st half</th><th class="n">Since</th></tr></thead><tbody>${r("run", "Your yards a carry", u, 0)}${row("run,air", "Your run share", sh(ru[1], pu[1]), sh(ru[3], pu[3]))}${r("air", "Your yards a throw", u, 1)}${r("srd", "Their yards a carry", o, 0)}${r("spd", "Their yards a throw", o, 1)}</tbody></table>`,
  );
}
function boxCard() {
  const L = G.live,
    st = L.st,
    x = L.xs,
    row = (n, a, b) => `<div><b>${a}</b><span>${n}</span><b>${b}</b></div>`;
  return card(
    "Box score",
    `<table class="nh qt"><tbody><tr class="m"><td></td>${L.qs.map((q, i) => `<td class="n">${i > 3 ? "OT" : i + 1}</td>`).join("")}<td class="n">Total</td></tr>${[0, 1].map((i) => `<tr><td class="b">${T[L.t[i]].n}</td>${L.qs.map((q) => `<td class="n">${q[i]}</td>`).join("")}<td class="n b">${L.s[i]}</td></tr>`).join("")}</tbody></table><div class="box"><div class="hd2"><b style="${tc(L.t[0])}">${T[L.t[0]].a}</b><span></span><b style="${tc(L.t[1])}">${T[L.t[1]].a}</b></div>${row("Rushing yards", st[0][0], st[1][0])}${row("Passing yards", st[0][1], st[1][1])}${row("Turnovers", st[0][3], st[1][3])}${row("First downs", x[0][6], x[1][6])}${row("Third downs", x[0][5] + "/" + x[0][4], x[1][5] + "/" + x[1][4])}${row("Sacks", x[1][3], x[0][3])}${row("Plays of 18 or more", x[0][7], x[1][7])}${row("Time of possession", clk(x[0][9]), clk(x[1][9]))}</div>`,
  );
}
function ootCard() {
  const L = ootNow();
  return L.length
    ? card(
        "Around the country",
        `<div class="tick oot">${L.map(
          ({ g, h, a, s }) =>
            `<div>${[
              [g.a, a],
              [g.h, h],
            ]
              .map(
                ([i, v]) =>
                  `<p class="${s !== "Later" && v === Math.max(h, a) ? "b" : "m"}"><span>${rkTx(g, i)}${T[i].n}</span><span>${s === "Later" ? "" : v}</span></p>`,
              )
              .join("")}<small>${s}</small></div>`,
        ).join("")}</div>`,
      )
    : "";
}

/* pregame: a scouting report on their colors, then the plan */
function preV() {
  const L = G.live,
    u = L.u,
    o = 1 - u,
    ot = L.t[o],
    A = rate(G.u),
    B = rate(ot),
    Q = lineup(),
    ps = PA.slice(0, 9)
      .flatMap((p) => Q[o][p].slice(0, START[p]))
      .filter(avail)
      .sort((a, b) => b.o - a.o),
    st = [];
  ps.forEach((p) => {
    if (st.length < 3 && !st.some((q) => q.p === p.p)) st.push(p);
  });
  const oc = G.co[G.t[ot].oc],
    dc = G.co[G.t[ot].dc],
    pr = Math.round(L.pr[o] * 100),
    U_ = [
      ["line", 4],
      ["quarterback", 0],
      ["backs", 1],
      ["receivers", 2],
      ["defensive front", 5],
      ["linebackers", 6],
      ["corners", 7],
      ["safeties", 8],
    ]
      .map(([n, k]) => [n, B.u[k] - A.v, B.u[k]])
      .sort((a, b) => a[1] - b[1]),
    wk = U_[0],
    best = U_[U_.length - 1],
    wx = WX[L.wx.k],
    z = planOdds(),
    p = G.plan,
    rf = rushF(A, B),
    rn =
      rf > 1.25
        ? "Your rush should win up front"
        : rf < 0.75
          ? "Their line should hold up against you"
          : "It is an even fight up front";
  const stl = (p) => {
    const s = p.st;
    if (!s) return "";
    return s[1] > 20
      ? `${s[2]} passing yards, ${s[3]} TD`
      : s[5] > 10
        ? `${s[6]} rushing yards, ${s[7]} TD`
        : s[8] > 3
          ? `${s[9]} receiving yards, ${s[10]} TD`
          : s[12]
            ? `${plural(s[12], "sack")}`
            : s[13]
              ? `${plural(s[13], "interception")}`
              : "";
  };
  const op = G.co[G.t[ot].hc],
    pl = (n, k, L_, m) => `<div><h3>${n}</h3>${seg("plan|" + k, p[k], L_)}<p class="m">${m}</p></div>`;
  const b = recPlan(),
    on = onPlan(b),
    g = myGame(),
    kn = (L.keys || []).find((x) => x.k === L.key),
    pw = (k) => PLN[k][p[k]],
    big = `<div class="sfpre"><div class="wrap"><div class="sfw"><p class="big">${myOdds()}%</p><p>to win ${g && g.n ? "against" : L.t[0] === G.u ? "at home against" : "on the road at"} ${T[ot].n}</p></div><section class="sfplan"><p class="ps">${on ? "Recommended plan" : "Your plan"}</p><h1>${pw("o")}. ${pw("d")}. ${pw("t")} tempo.</h1>${kn && kn.k !== "base" ? `<p class="b">This week: ${kn.n.replace(/^./, (x) => x.toLowerCase())}.</p>` : ""}<p>${on ? b.why : `Your staff would rather ${[PLN.o[b.off], PLN.d[b.def], PLN.t[b.tempo] + " tempo"].join(", ").toLowerCase()}.`}</p><div class="row sfl"><button class="q" data-a="sfp" aria-expanded="${!!U.sfp}">${U.sfp ? "Done changing" : "Change the plan"}</button>${on ? "" : `<button class="q" data-a="sfr">Use the recommended plan</button>`}<button class="q" data-a="simo">Sim the game</button></div></section></div></div>`,
    ed = !U.sfp
      ? ""
      : `<div class="wrap sfed"><div class="plan3">${pl("Offense", "o", PLN.o, ["More runs, and they will be ready for them: run game -3.", "Your coordinator calls it his way.", "More throws, more stopped clocks, more ways to be wrong."][p.o])}${pl("Defense", "d", PLN.d, ["Run defense +5.5, pass defense -4.", "No tilt either way.", "Pass defense +4, run defense -5.5.", `More sacks and rushed throws, bigger plays when they beat it. ${rn}.`][p.d])}${pl("Tempo", "t", PLN.t, ["Fewer drives for both teams, and more room for luck.", "A normal number of drives.", "More drives for both teams. The better team usually likes that."][p.t])}</div><div class="odr"><div><b>${pc(z.m[0])}</b><span>of your drives score. ${pc(z.m[1])} end in a giveaway.</span></div><div><b>${pc(z.t[0])}</b><span>of theirs score. ${pc(z.t[1])} end in a takeaway.</span></div></div><div><h2 class="hd2">What you worked on this week</h2><div class="chs keys">${(L.keys || []).map((k) => `<button class="ch" data-a="key|${k.k}" aria-pressed="${L.key === k.k}">${k.n}<small>${k.x}</small></button>`).join("")}</div></div>${stopSeg()}</div>`;
  return `${big}${ed}<div class="wrap sfm"><button class="sfrow" data-a="sfo|scout" aria-expanded="${U.sfo === "scout"}"><b>Scouting report</b><span>Softest spot: their ${wk[0]}, rated ${Math.round(wk[2])}</span></button></div>${U.sfo !== "scout" ? "" : scoutV()}`;
  function scoutV() {
  return `<section class="fld onf scout" style="${fldOf(ot)}"><div class="wrap"><div class="ask ${op ? "" : "np"}">${op ? phc(op, ot, 240) : ""}<div><p class="ps">Scouting report</p><h1>${T[ot].n}</h1><p class="lede">${op ? `${op.n}'s team runs` : "They run"} ${/^(A|RPO)/.test(OSCH[oc ? oc.sch : 0].n) ? "an" : "a"} ${OSCH[oc ? oc.sch : 0].n} offense and throws on about ${pr}% of snaps. ${pr >= 54 ? "They would rather throw." : pr <= 43 ? "They would rather run." : "They mix it."} The defense is a ${DSCH[dc ? dc.sch : 0].n}.</p></div></div>
 <div class="know">${st.map((p) => `<div>${ph(p, ot, 170)}<div><b class="big">${p.o}</b><h3>${p.n}</h3><p>${POSN[p.p]}, ${ARCH[p.p][p.a].toLowerCase()}<br>${stl(p) || ["Freshman", "Sophomore", "Junior", "Senior"][p.y]}</p></div></div>`).join("")}</div></div></section>
 <div class="wrap low prel"><section class="papr memo"><p class="ps">From the film room</p><dl><div><dt>Strength</dt><dd>Their ${best[0]}, rated ${Math.round(best[2])}.</dd></div><div><dt>Softest spot</dt><dd class="hl">Their ${wk[0]}, rated ${Math.round(wk[2])}.</dd></div><div><dt>Up front</dt><dd>Your pass rush against their line. ${rn}.</dd></div><div><dt>Weather</dt><dd>${wx.n}${wx.e ? ". " + wx.e.replace(/\.$/, "") : ""}.${L.wx.to ? " The radar says that may change by the second half." : ""}</dd></div></dl></section></div>`;
  }
}

/* the front sports page, the morning after */
function overCard() {
  const L = G.live,
    w = L.s[L.u] > L.s[1 - L.u],
    o = L.t[1 - L.u],
    m = Math.abs(L.s[0] - L.s[1]),
    F = L.fin,
    W = gdWin() || { lo: 50, hi: 50 },
    low = W.lo,
    hi = W.hi,
    kd = gdKey(),
    d = kd ? kd.d : 0;
  const hd = w
    ? isRiv(G.u, o)
      ? `Bragging rights over ${T[o].n} for a year`
      : low <= 12
        ? `You were at ${low}% and won anyway`
        : m <= 7
          ? `You held on against ${T[o].n}`
          : `${T[G.u].n} handles ${T[o].n}`
    : hi >= 88 && L.w.length > 20
      ? `You were at ${hi}% and it got away`
      : m <= 7
        ? `${T[o].n} gets away with one`
        : `${T[o].n} was better today`;
  const wi = L.s[0] > L.s[1] ? 0 : 1,
    wn = L.t[wi],
    ls = L.t[1 - wi],
    sc = `${L.s[wi]}-${L.s[1 - wi]}`,
    S = F && F.pg,
    home = L.nm || (myGame() || {}).n || wn === L.t[0] ? "" : " on the road",
    lead = `${T[wn].n} beat ${T[ls].n} ${sc}${L.ot ? " in overtime" : ""}${home}. ${S ? `${S.p.n} finished with ${S.l.replace(/; /g, " and ")}.` : ""} ${T[G.u].n} is ${rec(my())}.`;
  return `<section class="fld onf post" style="${fldOf(G.u)}"><div class="wrap"><p class="br">${w ? "Victory" : "Defeat"}</p><div class="aft">${Object.entries(
    L.dm || {},
  )
    .filter((x) => x[1])
    .map(([k, v]) => `<div><b>${sgn(v)}</b>${MN[k]}</div>`)
    .join("")}</div><button class="p" data-a="done">Back to campus</button>${ARCADE.post()}</div></section>${scPost()}
 <div class="wrap"><article class="paper"><header><span>Week ${G.w}, ${G.y}</span><p class="mast">The Campus Daily</p><span>Sports</span></header><h1>${dyHead(hd)}</h1>
 <div class="fp">${S ? `<figure>${ph(S.p, S.t, 420)}<figcaption><b>${S.p.n}</b>, ${POSN[S.p.p].toLowerCase()}, ${T[S.t].n}. Player of the game: ${S.l}.</figcaption></figure>` : ""}<div class="story"><p class="ld">${lead}</p>${kd ? `<h2>The call that mattered most</h2><p>${kd.q < 5 ? `${ordn(kd.q)} quarter, ${clk(kd.t)} left.` : "Overtime."} ${kd.h.replace(/([^.?!])$/, "$1.")} The answer was: ${kd.c.toLowerCase()}. ${kd.r || ""}</p><p class="b ${d > 0 ? "good" : "bad"}">${kd.w0}% to win before, ${kd.w1}% after.</p>${kd.ev ? `<p>${kd.ev[0] >= kd.ev[1] - 1 ? "By the numbers it was the right call, however it felt." : `By the numbers another choice was ${plural(kd.ev[1] - kd.ev[0], "point")} better.`}</p>` : ""}` : ""}${dyStory()}</div>${boxCard()}</div>
 ${dyBack()} <div class="fp2">${wpCard(kd)}${F ? card("Leaders", `<div class="g2 ldr">${F.ld.map((r, t) => `<div><h3>${T[L.t[t]].n}</h3>${r.map((x) => (x ? `<p><span class="b">${x[0]}</span>, ${x[1]}</p>` : "")).join("")}</div>`).join("")}</div>`) : ""}</div>
 ${
   L.dl.length
     ? card(
         "Second-guessing the coach",
         `<div class="dv sg">${L.dl
           .map((e) => {
             const d = e.w1 != null ? e.w1 - e.w0 : null;
             return `<div><b>${e.q > 4 ? "OT" : "Q" + e.q}</b><span>${e.h}<br><span class="m">${e.c}</span></span>${d == null ? '<span class="m">all day</span>' : `<b class="${d > 0 ? "good" : d < 0 ? "bad" : ""}">${d > 0 ? "+" : ""}${d}%</b>`}</div>`;
           })
           .join("")}</div>`,
         { raw: 1 },
       )
     : ""
 }</article></div><div class="wrap stk" style="padding-top:34px">${ootCard()}${logCard()}</div>`;
}
// Keep the question on screen after an answer jumps ahead to the next one.
function toCall() {
  const e = $("#call");
  if (e && (e.getBoundingClientRect().top < 0 || e.getBoundingClientRect().top > innerHeight * 0.75))
    e.scrollIntoView({ block: "start" });
}
let tm;
function loop() {
  clearTimeout(tm);
  if (!U.run || !G || !G.live || G.live.over || G.live.dec || U.v !== "game") {
    if (U.run && G && G.live && (G.live.over || G.live.dec)) {
      render();
      save();
    }
    return;
  }
  if (U.dn) {
    tm = setTimeout(loop, 80);
    return;
  }
  stepAll();
  render();
  tm = setTimeout(loop, U.spd ? 260 : 900);
}

/* ---------- simpler screens: campus list, recruiting, portal, NIL ---------- */
// What needs the coach now sits open. Anything else waiting is one line until it is tapped.
function needsV() {
  const N = [],
    c = caseCard();
  if (G.ev && evCard()) N.push(["ev", "", "", evCard()]);
  if (c)
    N.push([
      "case",
      G.cs && G.cs.st !== "done" ? "The case file" : "On probation",
      G.cs && caseOpts().length ? "Needs an answer" : "Nothing to do but wait",
      c,
    ]);
  if (dirNeed())
    N.push(["dir", "Your three-year plan", U.sfo === "dir" ? "" : "Shake on it with the athletic director by week 3", dirAsk()]);
  const act = N.findIndex((x) => x[0] !== "case" || (G.cs && caseOpts().length));
  return N.map(([k, t, s, h], i) =>
    i === act
      ? h
      : `<div>${sfRow(k, t, s)}${U.sfo === k ? `<div class="sfin">${h}</div>` : ""}</div>`,
  ).join("");
}
const sfRow = (k, t, s) =>
  `<button class="sfrow" data-a="sfo|${k}" aria-expanded="${U.sfo === k}"><b>${t}</b><span>${s}</span></button>`;
function moreV() {
  const g = myGame(),
    o = g && !g.d ? (g.h === G.u ? g.a : g.h) : -1,
    nw = G.news[0],
    sc = scores(),
    L = [
      o >= 0 && [
        "gp",
        isRiv(G.u, o) ? "Rivalry week" : "Practice",
        isRiv(G.u, o)
          ? `The ${TRO[(G.u + o) % TRO.length]} is on the line`
          : `${["Install", "Youth", "Recovery", "Film"][G.plan.pr]} this week`,
        matchup,
      ],
      ["pulse", "Program pulse", `Job security ${Math.round(G.m.ad)}, fans ${Math.round(G.m.fans)}`, pulse],
      (G.cap || []).filter(P).length && [
        "cap",
        "Captains",
        G.cap
          .map(P)
          .filter(Boolean)
          .map((p) => p.n.split(" ").pop())
          .join(", "),
        capCard,
      ],
      nw && ["news", "The Campus Daily", nw.t, () => newsCard(5)],
      sc && ["sc", "Scores", `Around the country, week ${G.w - 1}`, () => sc],
    ].filter(Boolean);
  return `<div class="sfmore">${L.map(([k, t, s, f]) => sfRow(k, t, s) + (U.sfo === k ? `<div class="sfin">${f()}</div>` : "")).join("")}${g && g.d && G.live && G.live.over && G.live.fin ? '<button class="sfrow" data-a="gv"><b>Front page</b><span>Read about Saturday</span></button>' : ""}</div>`;
}

/* NIL on screen: one bar, three sizes */
const nilBar = () => {
  if (!G.rules.nil) return "";
  const c = Math.max(1, nilCap()),
    f = nilFree();
  return `<div class="sfnil"><p><b>NIL budget</b><span>${f >= 0 ? `${money(f)} left` : "All spent. No new offers for now."}</span></p><div class="bar" role="img" aria-label="${Math.round(cl((f / c) * 100, 0, 100))} percent left"><i style="width:${cl((f / c) * 100, 0, 100)}%"></i></div></div>`;
};
// One slider with four stops. Letting go of it makes the offer.
const nilPick = (act, id, a, v, eff) => {
  const now = nilLvl(v, a);
  return `<section><h3>NIL offer <small>${now ? `${NLV[now]} offer on the table` : "Optional. Slide to offer."}</small></h3><div class="sfs"><input type="range" id="nilr" min="0" max="3" step="1" value="${now}" data-c="${act}" data-id="${id}" aria-label="NIL offer" aria-valuetext="${NLV[now]}"><div>${[0, 1, 2, 3]
    .map((l) => {
      const no = l !== now && nilAmt(a, l) - (v || 0) > nilFree();
      return `<span class="${now === l ? "on" : ""} ${no ? "no" : ""}"><b>${NLV[l]}</b>${l ? `${money(now === l ? v : nilAmt(a, l))}<small>${no ? "Over budget" : eff(l)}</small>` : "<small>No money</small>"}</span>`;
    })
    .join("")}</div></div>${nilBar()}</section>`;
};
const raiseBy = (p) => Math.max(5, Math.round((p.nil || 10) * 0.25));
const nilDeal = (p) =>
  `<section><h3>NIL deal</h3><div class="row sp"><p class="big">${money(p.nil || 0)}</p><button data-a="raise|${p.i}" ${p.m >= 99 || raiseBy(p) > nilFree() ? "disabled" : ""}>${p.m >= 99 ? "He could not be happier" : raiseBy(p) > nilFree() ? "No budget for a raise" : `Raise him ${money(raiseBy(p))}: mood +${Math.min(9, 99 - Math.round(p.m))}`}</button></div></section>`;

/* recruiting */
const DOT = {
  call: "Call",
  off: "Visit",
  home: "Visit",
  scout: "Scout",
};
// One line a recruit: who, how the race stands, and a button that takes the best next step.
const recRow = (r) => {
  const b = r.c === -1 ? doList(r).find((x) => x.best) : null;
  return `<div class="sfr"><button class="li" data-a="re|${r.i}">${ph(r, r.c >= 0 ? r.c : null, 56)}<span><span class="nm">${r.n}</span> ${stars(r.s)}<br><span class="m">${POS[r.p]}, ${r.c >= 0 ? "committed to " + tag(r.c) : gap(r)}</span></span></button>${b ? `<button class="go1" data-a="nx|${r.i}" aria-label="${DOT[b.k]} ${r.n}, ${b.h} hours">${DOT[b.k]}<small>${b.h} hours</small></button>` : r.c === -1 ? `<span class="dn0">${G.hrs < 5 ? "Out of hours" : "Done this week"}</span>` : ""}</div>`;
};
function recV(B, c, L, n, tabs, all, tot, cap) {
  const nd = PA.map((i) => [n[i], i])
      .filter((x) => x[0] > 0)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 5)
      .map((x) => (x[0] > 1 ? `${x[0]} ${POS[x[1]]}` : POS[x[1]]))
      .join(", "),
    list =
      U.rt === "board"
        ? B.length
          ? `<div class="sfb">${B.map(recRow).join("")}</div><div class="row sfl"><button class="q" data-a="fill">Add more recruits who fit</button></div>`
          : ""
        : U.rt === "com"
          ? `<div class="sfb">${c.map(recRow).join("") || "<p>Nobody has committed yet.</p>"}</div>`
          : `<div class="sfb">${L.slice(0, cap).map(recRow).join("") || "<p>Nobody matches.</p>"}</div>${tot > cap ? `<div class="row sfl"><button data-a="more">Show more (${tot - cap} left)</button></div>` : ""}`;
  return `<main><div class="war fld"><div class="wrap"><div class="sfh"><p class="hrs"><b>${G.hrs}</b><span>${G.hrs === 1 ? "hour" : "hours"} left this week</span></p><div><p><b>${plural(Math.max(0, spots()), "open spot")}.</b> ${c.length ? plural(c.length, "commit") + " so far." : "No commits yet."}</p><p>${nd ? `You need ${nd}.` : "Every position is covered."}</p></div>${B.length ? `<button class="p" data-a="work" ${G.hrs < 2 ? "disabled" : ""}>${G.hrs < 2 ? "This week is done" : "Let the staff use the hours"}</button>` : '<button class="p" data-a="fill">Find 10 recruits who fit</button>'}</div>${tabs}${list}${G.rules.nil && U.rt === "board" ? nilBar() : ""}</div></div></main>`;
}
const wantV = (L) =>
  L.every((x) => x[0] == null) ? '<p class="m">Nothing known yet. A call or a scouting trip will tell you.</p>' : `<div class="sfwn">${L.map(([k, g]) => (k == null ? '<span class="m">?</span>' : `<span><b class="${g < 45 ? "bad" : ""}">${letter(g)}</b>${PRI[k]}</span>`)).join("")}</div>`;
const doBtn = (a, n, h, x, g, best, no) =>
  `<button class="sfd ${best ? "best" : ""}" data-a="${a}" ${no ? "disabled" : ""}><span><b>${n}</b>${best ? '<span class="pill">Best next step</span>' : ""}<small>${x}</small></span><span class="rt1">${g || ""}<small>${no && no !== 1 ? no : h}</small></span></button>`;
function recruitM(id) {
  const r = G.rec.find((x) => x.i === id);
  if (!r) return;
  const mine = r.c === G.u,
    kn = knows(r),
    gm = myGame(),
    say = {
      call: (x) =>
        !r.of
          ? "Offers him the scholarship and asks what he is choosing on."
          : kn.includes(x.t)
            ? `You pitch ${PRI[x.t].toLowerCase().replace("nil", "NIL")}. Your grade there is ${letter(grade(G.u, x.t, r))}.`
            : "Finds out what else he is choosing on.",
      off: () =>
        gm && !gm.d && gm.h === G.u ? "Bring him to Saturday's home game. He only gets one of these." : "Bring him to campus. He only gets one of these.",
      home: () => "Sit down with his family at home.",
      scout: () => (r.sc ? "Shows his exact rating." : "Shows everything he wants and a tighter rating."),
    },
    L = mine ? [] : doList(r);
  modal(
    `<h2>${r.n}</h2><p>${stars(r.s)} ${POSN[r.p]}</p>${vit([
      ["National rank", "No. " + r.rk],
      ["Home", `${r.tw}, ${r.h}`],
      ["Plays like", ARCH[r.p][r.a]],
      r.sc && ["Makeup", TRAIT[r.t]],
      ["Our scheme", fitP(G.u, r) ? "A fit" : "Not a natural fit"],
    ])}`,
    `<div class="sftop"><div class="rng"><span><span class="big">${est(r, "o")}</span><b>Now</b></span><span><span class="big">${est(r, "q")}</span><b>Ceiling</b></span></div><p>${mine ? '<b class="good">He is committed to you.</b>' : r.c >= 0 ? `Committed to ${T[r.c].n}. You can still work on him, at half effect.` : `${gap(r)}. He commits when one school pulls clear.`}</p>${whySlip(r) ? `<p class="slip"><b>Slipping.</b> ${whySlip(r)}</p>` : ""}</div>
 <section><h3>What he wants <small>and how you grade</small></h3>${wantV([0, 1, 2].map((i) => (kn.includes(r.pr[i]) ? [r.pr[i], grade(G.u, r.pr[i], r)] : [null])))}</section>
 ${
   mine
     ? ""
     : `<section><h3>This week <small>${G.hrs} hours left</small></h3><div class="sfdo">${L.map((x) =>
         doBtn(
           x.k === "call" ? `call|${r.i}` : `act|${r.i}|${x.k}`,
           DOT[x.k],
           `${x.h} hours`,
           say[x.k](x),
           x.g ? `+${x.g < 1 ? "1" : Math.round(x.g)} interest` : "",
           x.best,
           x.full ? "Fully scouted" : x.done ? "Done this week" : x.h > G.hrs ? "Not enough hours" : "",
         ),
       ).join("")}</div></section>${G.rules.nil && r.c === -1 ? nilPick("nil", r.i, ask(r), r.nil, (l) => `+${Math.round(kn.includes(3) ? nilGain(r, l) : NIG[l])} interest`) : ""}`
 }<section><h3>The race</h3>${race(r, 4)}</section>${r.u && !mine ? `<div><button class="q" data-a="drop|${r.i}">Take him off my board</button></div>` : ""}`,
    r.c >= 0 ? r.c : G.u,
    ph(r, r.c >= 0 ? r.c : null, 320),
    "dos",
  );
  U.m = ["re", id];
}

/* portal */
function portV(L) {
  const got = G.port.filter((q) => q.to === G.u).length,
    nd = PA.map((i) => [WANT[i] - my().r.filter((p) => p.p === i).length, i])
      .filter((x) => x[0] > 0)
      .map((x) => (x[0] > 1 ? `${x[0]} ${POS[x[1]]}` : POS[x[1]]))
      .join(", ");
  return (
    band(
      `<div class="sfh"><p class="hrs"><b>${G.phr}</b><span>${G.phr === 1 ? "hour" : "hours"} in round ${Math.min(3, G.pround + 1)} of 3</span></p><div><p><b>${got} of ${LIM.port} transfers signed.</b>${got >= LIM.port ? " That is the most a school can take." : ""}</p><p>${nd ? `You need ${nd}.` : "Every position is covered. Shop for upgrades."}</p></div><div class="do"><button class="p" data-a="pauto" ${G.phr < 9 || G.pround > 2 ? "disabled" : ""}>Let the staff work it</button><button data-a="pround" ${G.pround > 2 ? "disabled" : ""}>${G.pround > 1 ? "Finish the final round" : "Finish round " + (G.pround + 1)}</button></div></div>${nilBar()}`,
    ) +
    `<div class="wrap" style="padding-top:22px"><div class="fids"><div class="bar2 top0"><div class="chips"><button data-a="pt|all" aria-pressed="${U.pt === "all"}">Best for us</button><button data-a="pt|mine" aria-pressed="${U.pt === "mine"}">My targets</button></div><select id="pp" data-c="pp" aria-label="Position"><option value="-1">All positions</option>${POS.map((p, i) => `<option value="${i}" ${U.pp === i ? "selected" : ""}>${POSN[i]}</option>`).join("")}</select></div><div class="fr fl fh"><span></span><span>Player</span><span>From</span><span>Now</span><span class="hw">Ceiling</span><span class="hw"></span><span>Chance</span></div>${
      L.slice(0, U.pn)
        .map(
          (x) =>
            `<button class="li fr fl" data-a="po|${x.p.i}">${ph(x.p, x.f)}<span><span class="nm">${x.p.n}</span><br><small>${POSN[x.p.p]}, ${YR[Math.min(3, x.p.y)]}${x.to == null && x.on ? ", offered" : ""}</small></span><span>${tag(x.f)}</span><b>${x.p.o}</b><span class="hw">${x.p.q}</span><span class="hw"></span><b class="ch0">${x.to === G.u ? "Signed" : x.to != null ? (x.to >= 0 ? tag(x.to) : "Gone") : chance(x) + "%"}</b></button>`,
        )
        .join("") || `<p class="none0">${U.pt === "mine" ? "You have not made an offer yet." : "Nobody matches. Try another position."}</p>`
    }${L.length > U.pn ? `<p style="padding:14px 0"><button data-a="pmore">Show more (${L.length - U.pn} left)</button></p>` : ""}</div></div>`
  );
}
// Chance after a move, tried on a copy. The visit has some luck in it, so it is averaged.
function tryPort(x, f, n = 1) {
  const h = G.phr;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const c = { ...x, wk: { ...(x.wk || {}) } };
    G.phr = 999;
    f(c);
    s += chance(c);
  }
  G.phr = h;
  return Math.round(s / n);
}
function portM(id) {
  const x = G.port && G.port.find((x) => x.p.i === id);
  if (!x) return;
  const p = x.p,
    k = x.wk || {},
    done = x.to != null,
    now = chance(x),
    t = portPitch(x),
    room = G.pround < 3,
    why = (d, h) => (d ? "Done this round" : G.phr < h ? "Not enough hours" : !room ? "Rounds are over" : ""),
    next = !x.on || (!k.talk && G.phr >= 9) ? "talk" : !k.visit && G.phr >= 16 ? "visit" : "";
  modal(
    `<h2>${p.n}</h2><p>${POSN[p.p]}, leaving ${T[x.f].n}</p>${vit([
      ["Class", ["Freshman", "Sophomore", "Junior", "Senior"][Math.min(3, p.y)]],
      ["Plays like", ARCH[p.p][p.a]],
      ["Makeup", TRAIT[p.t]],
      ["Our scheme", fitP(G.u, p) ? "A fit" : "Not a natural fit"],
    ])}`,
    `<div class="rng"><span><span class="big">${p.o}</span><b>Now</b></span><span><span class="big">${p.q}</span><b>Ceiling</b></span>${done ? "" : `<span><span class="big">${now}%</span><b>Chance</b></span>`}</div>${done ? `<p class="b">${x.to === G.u ? "He is yours." : x.to >= 0 ? "He signed with " + T[x.to].n + "." : "Off the market."}</p>` : ""}
 <section><h3>What he wants <small>and how you grade</small></h3>${wantV(x.pr.map((q) => [q, Math.min(99, gradeP(q, x))]))}</section>${
   done
     ? ""
     : `<section><h3>This round <small>${G.phr} hours left</small></h3><div class="sfdo">${doBtn(
         `pact|${p.i}|talk`,
         x.on ? "Pitch" : "Offer and pitch",
         "9 hours",
         `You sell ${PRI[t].toLowerCase().replace("nil", "NIL")}, where you grade ${letter(Math.min(99, gradeP(t, x)))}.`,
         k.talk ? "" : `${tryPort(x, (c) => pAct(c, "talk", t))}% chance`,
         next === "talk" && !why(k.talk, 9),
         why(k.talk, 9),
       )}${doBtn(
         `pact|${p.i}|visit`,
         "Visit",
         "16 hours",
         "A day on campus with your players.",
         k.visit ? "" : `${tryPort(x, (c) => pAct(c, "visit"), 40)}% chance`,
         next === "visit" && !why(k.visit, 16),
         why(k.visit, 16),
       )}${x.on ? "" : doBtn(`pon|${p.i}`, "Just offer", "Free", "Gives him a spot if nobody better calls.", `${now}% chance`, 0, "")}</div></section>${
         G.rules.nil ? nilPick("pnil", p.i, x.a, x.of, (l) => `${tryPort(x, (c) => (c.of = nilAmt(x.a, l)))}% chance`) : ""
       }`
 }`,
    x.f,
    ph(p, x.f, 320),
    "dos",
  );
  U.m = ["po", id];
}

/* keeping your own: the staff handles the rest of the room, you answer for the stars */
function keepV() {
  const R0 = G.risk.map((x, k) => ({ x, k, p: P(x.i) })).filter((q) => q.p),
    Q = R0.filter((q) => q.x.ask || !q.x.r),
    S = R0.filter((q) => !Q.includes(q)),
    nm = (L) => L.map((q) => `${q.p.n} (${POS[q.p.p]}, ${q.p.o})`).join(", "),
    st = S.filter((q) => q.x.r === "stay"),
    go = S.filter((q) => q.x.r !== "stay");
  return `<div><h1 class="hd1">${Q.length ? `${Q.length === 1 ? "One of your best wants" : "Your stars want"} an answer` : "Your staff handled it"}</h1><p class="lede">${Q.length ? "Say yes or let him walk. Skip it and your staff will try to talk him into staying." : "Nobody you count on is thinking of leaving."}</p></div>${G.rules.nil && Q.length ? nilBar() : ""}<div class="rsk">${Q.map(({ x, k, p }) => {
    const d = Math.max(0, x.a - (p.nil || 0)),
      pay = G.rules.nil && d <= nilFree();
    return `<div>${ph(p, G.u, 150)}<div><h3>${p.n}</h3><p class="m">${POSN[p.p]}, ${p.o} now, ${p.q} ceiling</p><p>${x.why}</p>${
      x.r
        ? `<p class="b ${x.r === "stay" ? "good" : "bad"}">${x.t}</p>`
        : `<div class="row">${pay ? `<button class="p" data-a="ret|${k}|pay">Yes, ${d ? money(d) + " more" : "same money"}</button>` : `<button class="p" data-a="ret|${k}|prom">Yes, promise him a start</button>`}<button data-a="ret|${k}|go">No, let him go</button></div>${pay ? "" : '<p class="m">He will probably take it. Break the promise and he leaves next year.</p>'}`
    }</div></div>`;
  }).join("")}</div>${S.length ? card("Your staff talked to the rest", `${st.length ? `<p><b class="good">Staying:</b> ${nm(st)}</p>` : ""}${go.length ? `<p><b class="bad">Leaving:</b> ${nm(go)}</p>` : ""}`) : ""}`;
}

/* ---------- actions ---------- */
const reR = (id) => G.rec.find((x) => x.i === id),
  poR = (id) => G.port.find((x) => x.p.i === id);
function re(m) {
  const d = $(".mod>div");
  U.sc = d ? d.scrollTop : 0;
  render();
  if (m) {
    const [k, i] = U.m;
    ({ pl: playerM, re: recruitM, po: portM, team: teamM })[k](i);
  }
  save();
}
const res = (z) => {
  toast(z.e || z.m + (z.g ? ` Interest +${z.g.toFixed(1)}.` : ""));
  re(1);
};
// What the staff did with the week: who, interest before and after, and how.
function workPanel(L, h) {
  modal(
    `<h2>Your staff's week</h2><p>${plural(h, "hour")} on ${plural(L.length, "recruit")}. ${G.hrs} left.</p>`,
    `<p class="m">Interest before and after. The more one recruit hears from you in a week, the less each contact adds. Time you spend yourself counts for about a sixth more.</p><div class="wkp">${L.map(
      (x) =>
        `<div><span><b>${x.r.n}</b><small>${POS[x.r.p]}, ${plural(x.r.s, "star")}. ${x.what[0].toUpperCase() + x.what.slice(1)}${x.hrs ? `, ${plural(x.hrs, "hour")}` : ""}</small></span><span class="n">${x.from} to <b>${x.to}</b></span><em class="${x.to > x.from ? "good" : ""}">${x.to > x.from ? "+" + (x.to - x.from) : "Film only"}</em></div>`,
    ).join("")}</div><div class="row"><button class="p" data-a="x">Good work</button></div>`,
  );
}
const A = {
  menu() {
    U.wz = null;
    render(1);
  },
  new(i) {
    U.del = -1;
    if (cloudWait) return toast("Checking your account for saves. One moment.");
    U.slot = +i;
    U.wz = { s: 0, c: 0, n: "Coach Taylor", b: 0, r: { nil: 1, portal: 1, re: 1, diff: 1 } };
    render(1);
  },
  load(i) {
    A.x();
    load(+i);
  },
  loadold(i) {
    A.x();
    load(+i, 1);
  },
  keep() {
    own[U.slot] = "force";
    U.cl = "";
    save(1);
    toast("Keeping this copy.");
    render();
  },
  other() {
    const i = U.slot;
    clearTimeout(sv);
    upNext = null;
    (async () => {
      try {
        const f = await fromCloud(i),
          g = await unpack(f.s);
        clearTimeout(sv);
        upNext = null;
        G = g;
        G.rv = G.rv || {};
        G.cap = G.cap || [];
        own[i] = f.at;
        RC = {};
        LU = null;
        U.cl = "";
        U.v = G.live && !G.live.over ? "game" : "home";
        render(1);
        save(1);
      } catch (e) {
        toast("Could not reach the other copy. Try again.");
      }
    })();
  },
  del(i) {
    i = +i;
    if (U.del !== i) {
      U.del = i;
      return render();
    }
    U.del = -1;
    LS.d("cd_" + i);
    const a = mts();
    delete a[i];
    LS.s("cd_meta", JSON.stringify(a));
    gen[i]++;
    delete own[i];
    delete base[i];
    if (upNext && upNext.sl === i) upNext = null;
    const c = cloudM[i];
    delete cloudM[i];
    if (cloud)
      (async () => {
        try {
          if (up) await up;
          if (cloudM[i]) return;
          await ix(i).delete();
          if (c) await drop(i, c);
        } catch (e) {}
      })();
    render();
  },
  wc(i) {
    U.wz.c = +i;
    render();
  },
  wt(i) {
    U.wz.t = +i;
    if (U.wz.cs && U.wz.cs.i !== +i) U.wz.cs = null;
    U.wz.s = 1;
    render(1);
  },
  ws0() {
    U.wz.s = 0;
    render(1);
  },
  wb(i) {
    U.wz.b = +i;
    render();
  },
  wr(k, v) {
    U.wz.r[k] = +v;
    render();
  },
  begin() {
    const w = U.wz;
    if (cloudM[U.slot] && !U.ow) {
      U.ow = 1;
      return toast("Your account already has a dynasty in this slot. Tap again to replace it.");
    }
    if (cloudM[U.slot]) own[U.slot] = "force";
    else delete own[U.slot];
    base[U.slot] = 0;
    U.ow = 0;
    U.cl = "";
    newGame({
      team: w.t,
      coach: w.n.replace(/[<>&"`]/g, "").trim() || "Coach Taylor",
      rules: w.r,
      back: BACK[w.b][2],
      mentor: ri(0, 7),
      cs: w.cs,
      look: w.look,
    });
    if (w.rb) rbStart(w.rb);
    U.wz = null;
    U.v = "home";
    U.rt = "board";
    G.big = 1;
    G.gd_tip = 1;
    render(1);
    save(1);
  },
  navm() {
    U.nm = !U.nm;
    render();
    const e = U.nm && $(".nmenu button");
    if (e) e.focus({ preventScroll: true });
  },
  go(v) {
    U.nm = 0;
    $("#toast").innerHTML = "";
    if (v === "game") {
      const g = myGame();
      if (G.ph === "season" && g && !g.d) return A.play();
      U.v = "league";
      U.lg = "sched";
    } else U.v = v;
    U.pos = v === "roster" ? U.pos : -1;
    render(1);
  },
  evgo() {
    U.v = "home";
    render();
    $("#sit") && $("#sit").scrollIntoView({ block: "start" });
  },
  ans(i) {
    answer(+i);
    render();
    save();
  },
  play() {
    if (!G.live || G.live.over) {
      gdPre();
      startGame();
      usePlan();
      U.sfp = 0;
      U.sfo = "";
    }
    U.v = "game";
    U.run = 0;
    render(1);
    save();
  },
  done() {
    U.v = "home";
    U.run = 0;
    render(1);
    save();
  },
  gv() {
    if (G.live) U.v = "game";
    render(1);
  },
  key(k) {
    setKey(k);
    render();
    save();
  },
  ask(k) {
    G.gp_ask = +k;
    render();
    save();
  },
  run() {
    U.run = !U.run;
    U.pc = "run";
    render();
    loop();
  },
  one() {
    U.run = 0;
    U.pc = "one";
    stepAll();
    render();
    if (G.live.over) save();
  },
  spd() {
    U.spd = 1 - U.spd;
    render();
  },
  skip() {
    U.run = 0;
    U.pc = "jump";
    let n = 0;
    const p = G.live.pre;
    while (!G.live.dec && !G.live.over && n++ < 900) stepAll();
    render(p || G.live.over);
    toCall();
    save();
  },
  simo() {
    U.run = 0;
    simOut();
    render(1);
    save();
  },
  dec(k) {
    if (!G.live.dec) return;
    if (ARCADE.hook(k)) return;
    decide(k);
    if (U.pc !== "one" && !U.run) return A.skip();
    render();
    save();
    if (U.run) tm = setTimeout(loop, U.spd ? 500 : 1100);
  },
  adv() {
    const g0 = myGame();
    if (!g0 || g0.d) gdKeep(autoWeek());
    const out = seasonOut();
    let r = advance();
    if (r) return A.play();
    // your year is over and nothing is left to decide: one tap plays out the bracket
    for (let i = 0; out && i < 5 && G.ph === "season" && seasonOut(); i++) {
      gdKeep(autoWeek());
      if (advance()) break;
    }
    G.live = null;
    U.v = "home";
    render(1);
    save();
  },
  stage() {
    $("#toast").innerHTML = "";
    gdKeep(autoStage());
    const e = nextStage();
    if (e) return toast(e);
    U.v = "home";
    U.job = null;
    U.pn = 10;
    render(1);
    save();
  },
  plan(k, v) {
    G.plan[k] = +v;
    if (k !== "pr") G.gd_pl = G.y;
    render();
    save();
  },
  pos(i) {
    U.pos = +i;
    U.v = "roster";
    render();
  },
  pl(i) {
    playerM(+i);
  },
  x() {
    U.m = null;
    U.cut = 0;
    $("#modal").innerHTML = "";
    $("#app").inert = false;
    if (mf) {
      const e = [...document.querySelectorAll("#app [data-a]")].find((x) => x.dataset.a === mf);
      if (e) e.focus({ preventScroll: true });
    }
    mf = null;
  },
  cap(i) {
    i = +i;
    if (isCap(P(i)) || (G.cap || []).length > 2) return;
    G.cap = [...(G.cap || []), i];
    const p = P(i);
    p.m = cl(p.m + 8, 0, 99);
    bump({ room: p.t === 0 ? 4 : p.t === 5 ? -1 : 2 });
    toast(`${p.n} wears the C.`);
    re(U.m);
  },
  bet(k) {
    G.bet = +k;
    render();
    save();
  },
  dc(k) {
    U.dc = +k;
    render();
  },
  hat(i, k) {
    U.hl = +i;
    const e = hat(+i, k);
    if (e) toast(e);
    render();
    save();
  },
  pin(i) {
    const p = P(+i),
      v = !p.x;
    my().r.forEach((q) => {
      if (q.p === p.p && START[p.p] === 1) delete q.x;
    });
    if (v) {
      p.x = 1;
      if (p.pk !== G.y) {
        p.pk = G.y;
        p.m = cl(p.m + 3, 0, 99);
      }
    } else delete p.x;
    RC = {};
    re(1);
  },
  red(i) {
    const p = P(+i);
    if (p.red) delete p.red;
    else if ((p.gp || 0) > 4) return toast("Too late. He has already played.");
    else p.red = 1;
    RC = {};
    re(1);
  },
  talk(i) {
    const p = P(+i);
    if (p.tk === G.y + "-" + G.w) return toast("You already talked this week.");
    const tw = G.y + "-" + G.w;
    if (!G.tkw || G.tkw[0] !== tw) G.tkw = [tw, 0];
    if (G.tkw[1] > 4) return toast("Five talks a week is all your calendar holds.");
    G.tkw[1]++;
    p.tk = G.y + "-" + G.w;
    const g = ri(2, 7) + (G.sk.rec > 4 ? 2 : 0);
    p.m = cl(p.m + g, 0, 99);
    toast(`${p.n} leaves your office a little lighter. Mood +${g}.`);
    re(1);
  },
  cut(i) {
    i = +i;
    if (U.cut !== i) {
      U.cut = i;
      return playerM(i);
    }
    const p = P(i);
    if (my().r.filter((q) => q.p === p.p).length <= START[p.p])
      return toast(`You need at least ${plural(START[p.p], "player")} at ${POSN[p.p].toLowerCase()}.`);
    my().r = my().r.filter((q) => q !== p);
    G.cap = (G.cap || []).filter((q) => q !== p.i);
    bump({ room: -2 });
    RC = {};
    A.x();
    render();
    save();
    toast(`${p.n} is off the roster.`);
  },
  raise(i) {
    const p = P(+i),
      d = raiseBy(p);
    if (p.m >= 99) return;
    if (d > nilFree()) return toast("There is not enough NIL budget left.");
    p.nil = (p.nil || 0) + d;
    p.m = cl(p.m + 9, 0, 99);
    toast("Raise signed. He is smiling.");
    re(1);
  },
  rt(k) {
    U.rt = k;
    U.rn = 40;
    render();
  },
  op() {
    U.op = !U.op;
    render();
  },
  more() {
    U.rn += 40;
    render();
  },
  re(i) {
    recruitM(+i);
  },
  fill() {
    const n = fillBoard();
    U.rt = "board";
    toast(n ? `Added ${plural(n, "recruit")} who fit your needs.` : "Your board already covers your needs.");
    render();
    save();
  },
  work() {
    const h = G.hrs,
      L = staffWork();
    if (!L.length) toast("Nothing left to do this week.");
    render();
    save();
    if (L.length) workPanel(L, h - G.hrs);
  },
  act(i, k) {
    res(act(reR(+i), k));
  },
  call(i, t) {
    res(act(reR(+i), "call", t == null ? null : +t));
  },
  off1(i) {
    offer(reR(+i));
    toast("Scholarship offered.");
    re(1);
  },
  // v is a size: 0 none, 1 Fair, 2 Strong, 3 All in
  nil(i, v) {
    res(nilOffer(reR(+i), +v));
  },
  // the best next step for a recruit, straight from the board
  nx(i) {
    const r = reR(+i),
      b = doList(r).find((x) => x.best);
    if (!b) return recruitM(+i);
    const z = act(r, b.k);
    toast(z.e || `${r.n}: ${z.m}${z.g ? ` Interest +${z.g.toFixed(1)}.` : ""}`);
    re();
  },
  sfo(k) {
    U.sfo = U.sfo === k ? "" : k;
    render();
  },
  sfp() {
    U.sfp = !U.sfp;
    render();
  },
  sfd() {
    U.sfd = !U.sfd;
    render();
  },
  sfr() {
    usePlan();
    render();
    save();
  },
  ncap(i) {
    const q = nextCap(+i);
    toast(q ? `${q.n} wears the C.` : "The captains are set for the year.");
    render();
    save();
    const e = q && document.querySelector(`[data-a="ncap|${q.i}"]`);
    if (e) e.focus({ preventScroll: true });
  },
  drop(i) {
    const r = reR(+i);
    delete r.u;
    if (r.of) {
      delete r.of;
      r.I[G.u] -= 8;
    }
    if (r.nil) nilOffer(r, 0);
    A.x();
    render();
    save();
  },
  po(i) {
    portM(+i);
  },
  pt(k) {
    U.pt = k;
    render();
  },
  pmore() {
    U.pn += 20;
    render();
  },
  pact(i, k, t) {
    const x = poR(+i);
    res(pAct(x, k, k === "talk" ? portPitch(x) : +t));
  },
  pon(i) {
    poR(+i).on = 1;
    toast("Offer made. He decides in a coming round.");
    re(1);
  },
  pnil(i, v) {
    res(portNil(poR(+i), +v));
  },
  pround() {
    const b = G.port.filter((x) => x.to === G.u).length;
    portalRound();
    const n = G.port.filter((x) => x.to === G.u).length - b;
    toast(n ? `${plural(n, "new transfer")} signed.` : "No signatures this round.");
    render();
    save();
  },
  pauto() {
    const v = rate(G.u).v;
    const L = G.port
      .filter((x) => x.to == null && x.f !== G.u)
      .map((x) => {
        const n = WANT[x.p.p] - my().r.filter((p) => p.p === x.p.p).length;
        const s = depth(G.u, x.p.p)[START[x.p.p] - 1];
        return { x, v: chance(x) * 0.35 + (x.p.o - (s ? s.o : 50)) * 2.2 + n * 5 };
      })
      .filter((q) => q.x.p.o > v - 9)
      .sort((a, b) => b.v - a.v);
    let c = 0;
    for (const { x } of L) {
      if (c >= 7) break;
      if (G.rules.nil && !x.of && x.a < nilFree() * 0.45) portNil(x, 2);
      const z = pAct(x, "talk", portPitch(x));
      if (z.e && !x.of) break;
      x.on = 1;
      c++;
    }
    toast(c ? `Your staff is working ${plural(c, "target")}.` : "No hours left this round.");
    U.pt = "mine";
    render();
    save();
  },
  sk(k) {
    if (!G.pts || G.sk[k] > 9) return;
    G.pts--;
    G.sk[k]++;
    setMe();
    RC = {};
    render();
    save();
  },
  hire(i) {
    const e = hire(+i);
    toast(e || "Hired. Your schemes just changed.");
    render();
    save();
  },
  tr(i) {
    U.tree = +i;
    render();
  },
  lg(k) {
    U.lg = k;
    render();
  },
  cf(i) {
    U.cf = +i;
    render();
  },
  cmap(i) {
    U.cmap = +i;
    render();
  },
  team(i) {
    teamM(+i);
  },
  up(k) {
    const e = upgrade(k);
    toast(e || "Construction starts Monday.");
    render();
    save();
  },
  lob(i) {
    G.lobby = G.lobby === +i ? -1 : +i;
    render();
    save();
  },
  rule(k, v) {
    v = +v;
    if (k === "diff" && G.ph !== "off") return toast("Difficulty can change after the season.");
    if (k === "portal" && G.ph === "off") return toast("The portal rule is locked until the new season starts.");
    if (k === "nil" && v && !G.rules.nil) my().r.forEach((q) => (q.nil = q.nil || Math.round(mv(q.o, q.q, q.p) * 0.8)));
    G.rules[k] = v;
    if (k === "nil" && !v)
      G.rec.forEach((r) => {
        r.nil = 0;
        r.pr = r.pr.map((p) => (p === 3 ? [0, 1, 4, 7].find((q) => !r.pr.includes(q)) : p));
      });
    if (k === "nil" && !v && G.port)
      G.port.forEach((x) => {
        x.of = 0;
        x.pr = x.pr.map((p) => (p === 3 ? [0, 1, 4, 7].find((q) => !x.pr.includes(q)) : p));
      });
    render();
    save();
  },
  async exit() {
    if (U.ex) return;
    U.ex = 1;
    toast("Saving.");
    $("#app").inert = true;
    await doSave();
    try {
      if (up) await slow(up, 8000);
      await slow(upload(1), 8000);
    } catch (e) {}
    await doSave();
    A.x();
    U.ex = 0;
    G = null;
    $("#toast").innerHTML = "";
    U.v = "home";
    render(1);
  },
  job(k) {
    k = +k;
    if (U.job !== k) {
      U.job = k;
      return render();
    }
    U.job = null;
    takeJob(k);
    render(1);
    save();
    toast(`Welcome to ${T[G.u].n}.`);
  },
  ret(k, h) {
    const e = retain(+k, h);
    if (e) toast(e);
    RC = {};
    render();
    save();
  },
  inv(y) {
    ansInvite(+y);
    render();
    save();
  },
  vote(k) {
    ansVote(+k);
    render();
    save();
  },
  sf(i) {
    const e = springFocus(+i);
    if (e) toast(e);
    render();
    save();
  },
};
Object.assign(A, {
  dk(k) {
    U.dk = k;
    render();
  },
  ds(i) {
    U.ds = +i;
    render();
  },
  sign() {
    const L = dirOpts(),
      k = U.dk || dirFav();
    if (!dirNeed() || !L.some((d) => d.k === k)) return;
    signDir(k, U.ds ?? 1);
    U.dk = null;
    U.ds = 1;
    toast("Three years. He shakes your hand like he is testing a door.");
    render(1);
    save();
  },
  stf(i, k) {
    const e = staffDo(+i, k);
    if (e) toast(e);
    render();
    save();
  },
  take(i) {
    i = +i;
    if (U.tk !== i) {
      U.tk = i;
      return render();
    }
    U.tk = 0;
    takeBack(i);
    toast("You take the call sheet back. He hands it over without looking up.");
    render();
    save();
  },
  promo(r) {
    if (U.pm !== r && G.co[my()[r.toLowerCase()]]) {
      U.pm = r;
      return render();
    }
    U.pm = 0;
    const e = promoteIn(r);
    toast(e || "Promoted. He asks if he can keep the smaller office.");
    render();
    save();
  },
  trm(k, v) {
    const n = G.inv;
    if (!n || n.done || n.sent > 1) return;
    n.d[k] = +v;
    render();
    save();
  },
  ctr() {
    invTry();
    render();
    save();
  },
  case(k) {
    const e = caseAct(k);
    if (e) toast(e);
    render();
    save();
  },
  casex() {
    if (G.cs && G.cs.st === "done") G.cs = null;
    render();
    save();
  },
});
/* ---------- guide: the gold button, and the staff that covers whatever the player skips ---------- */
// Saved fields: gd_tip first-week help, gd_rec the last recap, gd_l lines waiting for it, gd_pw weeks skill points have sat,
// gd_pl the year the player last set a game plan by hand, gd_off 1 when the player wants no help. All are safe when missing.
const gdAct = (n, x = "") =>
  `<div class="dock"><div class="act"><div class="wrap"><p>${n.t}${x}</p><button class="gold" data-a="${n.a}">${n.b}</button></div></div></div>`;
const gdLnk = (a, t) => `<button class="lk" data-a="${a}">${t}</button>`;
// Quiet text links under the next step. Always optional.
const gdLinks = () => {
  if (G.ph === "off" || U.v === "game") return "";
  const g = myGame(),
    L = [];
  if (G.ev && !G.ev.done) L.push(gdLnk("evgo", "Your desk (1)"));
  if (g && !g.d && !(G.live && !G.live.over)) L.push(gdLnk("gdsim", "Sim it"));
  return L.length ? `<span class="lks">${L.join("")}</span>` : "";
};
const gdBar = () => gdAct(gdGame());
const gdPick = () => U.gdp ?? (U.gdp = pick(T.map((t, i) => i).filter((i) => T[i].p >= 70 && T[i].p <= 84)));
const gdSets = () => {
  const r = U.wz.r;
  return `NIL ${r.nil ? "on" : "off"}, transfer portal ${r.portal ? "open" : "closed"}, ${["no realignment", "some realignment", "wild realignment"][r.re]}`;
};
// What the coordinator would do with the call on screen.
const gdOwn = (D) => (D.o.find((o) => o[0] === D.b) || D.o[0])[0];
function gdGame() {
  const L = G.live,
    D = L.dec,
    u = L.u;
  if (L.over)
    return {
      t: `Final: ${L.s[u] > L.s[1 - u] ? "won" : "lost"} ${Math.max(...L.s)}-${Math.min(...L.s)}.`,
      b: G.tmp ? "What now?" : G.w === 18 || seasonOut() ? "To the offseason" : "Next week",
      a: "adv",
    };
  if (L.pre) return { t: onPlan(recPlan()) ? "Your staff's plan is set." : "Your own plan is set.", b: "Play", a: "skip" };
  if (D)
    return {
      t: G.rules.diff > 1 ? "Your call, coach." : `Staff pick: ${D.o.find((o) => o[0] === gdOwn(D))[1]}`,
      b: G.rules.diff > 1 ? "Let the staff call it" : "Go with it",
      a: "gdcall",
    };
  return { t: U.run ? "Watching it live." : "Your staff has the ordinary downs.", b: "On to my next call", a: "skip" };
}
const gdJob = () => G.offers.map((o, k) => [k, G.t[o.t].p + o.s]).sort((a, b) => b[1] - a[1])[0][0];
const gdVote = () => G.vote.o.map((i, k) => [k, G.t[i].p]).sort((a, b) => b[1] - a[1])[0][0];
function gdOff() {
  const s = G.os,
    hl = s === 2 && G.sd && !G.sd.done ? G.sd.r.filter((i) => !G.sd.d[i]) : [];
  if (hl.length) {
    const r = reR(hl[0]);
    return { t: `${r ? r.n : "A recruit"} is at the table${hl.length > 1 ? `, ${hl.length - 1} more after him` : ", the last one"}.`, b: "Call him, hear his pick", a: "gdhat" };
  }
  if (s === 1 && G.fired) {
    const n = T[G.offers[gdJob()].t].n;
    return { t: `Best offer on the table: ${n}.`, b: "Take that job", a: "gdjob" };
  }
  if (s === 4 && G.pround < 3)
    return { t: "The transfer portal is open.", b: G.pround ? "Let staff finish it" : "Let staff work it", a: "gdport" };
  if (s === 5 && G.inv && !G.inv.done)
    return { t: `The ${G.cf[G.inv.c].ab} is asking. Staying is fine too.`, b: `Stay in the ${G.cf[my().c].ab}` };
  if (s === 5 && G.vote && !G.vote.done) return { t: "Your league is voting on a new member.", b: `Back ${T[G.vote.o[gdVote()]].n}` };
  if (s === 3) {
    const n = G.risk.filter((x) => !x.r && P(x.i)).length;
    if (n) return { t: `${plural(n, "player")} thinking about leaving.`, b: "Let staff handle it" };
  }
  if (s === 6) return { t: `Spring practice. ${G.y + 1} is next.`, b: `Start ${G.y + 1} season` };
  return {
    t: ["That was the season.", G.offers && G.offers.length ? "Calls came in. You can stay put." : "Coaches are changing jobs.", "The class is signed.", "Your roster is set for now.", "The portal is closed.", "Conferences are settled."][s],
    b: ["Continue", "Go to Signing Day", "See who is leaving", G.rules.portal ? "Open the portal" : "Continue", "Continue", "Start spring practice"][s],
  };
}
/* defaults */
// Before kickoff: captains and the recommended plan, for whatever has not been set by hand.
function gdPre() {
  const L = [];
  if (G.gd_off) return;
  if ((G.cap || []).length < 3 && G.w < 4) {
    const n = (G.cap || []).length;
    if (typeof autoCaptains === "function") autoCaptains();
    else gdCaps();
    const c = G.cap.slice(n).map(P).filter(Boolean);
    if (c.length) L.push(`Captains: ${c.map((p) => sn(p.n)).join(", ")}`);
  }
  if (G.gd_pl !== G.y && typeof recPlan === "function") {
    const r = recPlan();
    if (r) for (const [k, v] of [["o", r.off], ["d", r.def], ["t", r.tempo]]) if (typeof v === "number") G.plan[k] = v;
  }
  G.gd_l = [...(G.gd_l || []), ...L];
}
function gdCaps() {
  const v = (p) => (p.t === 0) * 14 + (p.t === 2) * 7 + p.o + p.y * 2;
  [...my().r]
    .filter((p) => p.y > 0 && !isCap(p))
    .sort((a, b) => v(b) - v(a))
    .slice(0, 3 - (G.cap || []).length)
    .forEach((p) => {
      G.cap = [...(G.cap || []), p.i];
      p.m = cl(p.m + 8, 0, 99);
      bump({ room: p.t === 0 ? 4 : p.t === 5 ? -1 : 2 });
    });
}
// Skipping must never be the best play. events.js names the safe choice (evSafe); without it, take the affordable
// choice that changes the least, win or lose.
function gdQuiet() {
  const e = EV.find((x) => x.id === G.ev.id),
    size = (o) => Object.values(o || {}).reduce((s, n) => s + (typeof n === "number" ? Math.abs(n) : 5), 0);
  return e.ch
    .map((c, i) => [i, evCant(e, i, P(G.ev.p)) ? 999 : size(c[2]) + (c[4] && c[4].r ? size(c[4].r[1]) + size(c[4].r[2]) : 0)])
    .sort((a, b) => a[1] - b[1])[0][0];
}
function gdDesk() {
  if (!G.ev || G.ev.done) return "";
  const e = EV.find((x) => x.id === G.ev.id);
  if (!e) return "";
  const t = evText(e.t, evP());
  answer(typeof evSafe === "function" ? evSafe() : gdQuiet());
  return `${t}: ${G.ev.done.c.replace(/[.]$/, "")}`;
}
function gdCase() {
  const L = G.ph === "season" ? caseOpts() : [];
  if (!L.length || G.cs.n > 1) return "";
  for (const k of ["audit", "law", "coop", "nap"]) {
    const o = L.find((x) => x.k === k && !x.no);
    if (o) {
      caseAct(k);
      return `NCAA questions: ${o.t.toLowerCase()}`;
    }
  }
  return "";
}
// Skill points go to the lowest skill, recruiting and development first, once they have waited a week.
function gdSkill() {
  if (!G.pts) return (G.gd_pw = 0), "";
  if (!G.gd_pw) return (G.gd_pw = 1), "";
  const g = {};
  while (G.pts > 0) {
    const k = ["rec", "dev", "off", "def", "day", "ceo"].sort((a, b) => G.sk[a] - G.sk[b])[0];
    if (G.sk[k] > 9) break;
    G.pts--;
    G.sk[k]++;
    g[k] = (g[k] || 0) + 1;
  }
  G.gd_pw = 0;
  setMe();
  RC = {};
  const n = Object.entries(g).map(([k, v]) => `${SKILL.find((s) => s[0] === k)[1].toLowerCase()} +${v}`);
  return n.length ? `Skill points: ${n.join(", ")}` : "";
}
// Runs before a week advances. Covers everything left undone and says what it did, in short lines.
function autoWeek() {
  const L = [],
    add = (x) => x && L.push(x);
  add(gdDesk());
  if (G.gd_off) return L;
  add(gdCase());
  if (G.w === 3 && dirNeed()) {
    const k = dirFav();
    signDir(k, 1);
    add(`Three-year plan: ${DIR[k].n.toLowerCase()}`);
  }
  add(gdSkill());
  if (G.rec && G.rec.length) {
    let f = 0;
    const open = () => G.rec.filter((r) => r.u && r.c === -1).length;
    if (open() < Math.min(12, Math.max(4, spots() + 4))) f = fillBoard();
    if (G.hrs > 1 && open()) {
      // The staff left alone gets through most of the hours. Doing it yourself, or telling them to, is worth more.
      G.hrs = Math.round(G.hrs * dl("hrs"));
      const r = staffWork(),
        n = Array.isArray(r) ? r.length : r;
      // said once a season, and again only when new names go up
      if (n && (f || G.w === 1)) add(`Recruiting: ${plural(n, "contact")}${f ? `, ${f} new names on the board` : ""}`);
    }
  }
  return L;
}
/* offseason defaults, one per stage */
function gdStaff() {
  const L = [];
  if (G.moved || G.fired) return L;
  for (const i of [my().oc, my().dc]) {
    const c = G.co[i],
      O = c && c.yr > 0 ? staffAsk(c) : [];
    if (!O.length) continue;
    const ok = (k) => O.some((o) => o.k === k && !o.no),
      a = amb(c),
      k =
        c.pj === G.y && ok("back")
          ? "back"
          : a === 0 && ok("pay") && G.cash > raise(c) * 4
            ? "pay"
            : a === 1 && ok("ctl") && ctlDiff(c) > -0.4
              ? "ctl"
              : ok("prom")
                ? "prom"
                : "wait";
    staffDo(i, k);
    L.push(
      `${sn(c.n)}: ${{ back: "you called around for him, as promised", pay: "raise approved", ctl: `runs the ${sideN(c)} now`, prom: "promised help with a head job next winter", wait: "told not this year" }[k]}`,
    );
  }
  return L;
}
function gdRisk() {
  let s = 0,
    n = 0;
  G.risk.forEach((x, k) => {
    const p = P(x.i);
    if (!p || x.r) return;
    n++;
    const d = depth(G.u, p.p).indexOf(p),
      st = d >= 0 && d < START[p.p];
    if (d > START[p.p] + 1 && p.q < rate(G.u).v) retain(k, "go");
    else if (G.rules.nil && x.a - (p.nil || 0) <= nilFree() * 0.35) retain(k, "pay");
    else retain(k, st ? "prom" : "sell");
    if (!x.r) retain(k, "sell");
    if (x.r === "stay") s++;
  });
  return n ? [`Talked to ${plural(n, "unhappy player")}: ${s} stayed`] : [];
}
function gdChairs() {
  const L = [];
  for (const r of ["OC", "DC"]) {
    if (G.co[my()[r.toLowerCase()]]) continue;
    const q = (c) => sideQ(c) + c.rec * 0.15,
      C = candidates()
        .filter((c) => c.role === r && coachSal(c) <= G.cash * 0.7)
        .sort((a, b) => q(b) - q(a))[0],
      a = asst(r);
    if (C && (q(C) > q(a) + 2 || coachSal(a) > G.cash)) {
      if (!hire(C.i)) L.push(`Hired ${C.n} to run the ${sideN(C)}`);
    } else if (!promoteIn(r)) L.push(`Promoted ${a.n} to run the ${sideN(a)}`);
  }
  return L;
}
// Only money the university would take half of anyway goes into buildings.
function gdBuild() {
  const n = {};
  for (let k = 0; k < 8; k++) {
    // what the three-year plan asks for comes first, then whatever is cheapest
    const due = (x) => ((G.dir && G.dir.t) || []).some((t) => t[0] === x[0] && G.f[x[0]] < t[1]),
      f = FAC.filter((x) => G.f[x[0]] < 10).sort((a, b) => due(b) - due(a) || facCost(a[0]) - facCost(b[0]))[0];
    if (!f || G.cash - facCost(f[0]) < saveCap() * 0.6 || upgrade(f[0])) break;
    n[f[1]] = (n[f[1]] || 0) + 1;
  }
  const t = Object.keys(n);
  return t.length ? [`Spent spare cash on ${t.map((x) => x.toLowerCase()).join(", ")}`] : [];
}
function autoStage() {
  const s = G.os,
    L = [];
  if (s === 5) {
    if (G.inv && !G.inv.done) {
      const n = G.cf[G.inv.c].n;
      ansInvite(0);
      L.push(`Turned down the ${n}`);
    }
    if (G.vote && !G.vote.done) {
      ansVote(gdVote());
      L.push(G.vote.r);
    }
  }
  if (G.gd_off) return L;
  if (s === 1) L.push(...gdStaff());
  if (s === 3) L.push(...gdRisk());
  if (s === 6) {
    const c = [];
    while (G.sprp > 0) {
      const p = my()
        .r.filter((x) => x.sf !== G.y)
        .sort((a, b) => (depth(G.u, b.p).indexOf(b) < START[b.p]) * 6 + b.o * 0.3 + b.q * 0.2 - ((depth(G.u, a.p).indexOf(a) < START[a.p]) * 6 + a.o * 0.3 + a.q * 0.2))[0];
      if (!p || springFocus(p.i)) break;
      c.push(sn(p.n));
    }
    if (c.length) L.push(`Extra spring reps: ${c.join(", ")}`);
    L.push(...gdChairs(), ...gdBuild());
  }
  return L;
}
/* the recap: one quiet strip, gone when dismissed or when the next one arrives */
function gdKeep(L) {
  L = [...(G.gd_l || []), ...L];
  delete G.gd_l;
  G.gd_tip = 0;
  if (L.length) G.gd_rec = L.slice(0, 5);
  else delete G.gd_rec;
}
const gdNote = () =>
  G.gd_tip
    ? `<aside class="gdn"><div class="wrap"><p><b>New here?</b> The button at the bottom is always your next step. Everything else is optional: what you skip, your staff handles.</p><button class="q" data-a="gdx">Got it</button></div></aside>`
    : G.gd_rec
      ? `<aside class="gdn"><div class="wrap"><div><b>Your staff handled</b><ul>${G.gd_rec.map((x) => `<li>${x}</li>`).join("")}</ul></div><button class="q" data-a="gdx">OK</button></div></aside>`
      : "";
const gdHome = VW.home;
VW.home = () => gdNote() + gdHome();
Object.assign(A, {
  gdx() {
    if (G.gd_tip) G.gd_tip = 0;
    else delete G.gd_rec;
    render();
    save();
  },
  gdd() {
    U.gdd = 1;
    render();
  },
  wo() {
    U.wz.o = !U.wz.o;
    render();
    if (U.wz.o) $("#wset").scrollIntoView({ block: "start" });
  },
  gdsim() {
    A.play();
    A.simo();
  },
  gdcall() {
    const D = G.live && G.live.dec;
    // the staff's pick is run by the staff: no mini game for a coach who asked for the quick way
    if (D) ARCADE.quiet(() => A.dec(gdOwn(D)));
  },
  gdhat() {
    const i = G.sd && G.sd.r.find((i) => !G.sd.d[i]);
    delete G.gd_rec;
    if (i != null) A.hat(i, "call");
  },
  gdjob() {
    U.job = gdJob();
    A.job(U.job);
  },
  gdport() {
    const n0 = G.port.filter((x) => x.to === G.u).length;
    while (G.pround < 3) {
      if (!G.gd_off) A.pauto();
      portalRound();
    }
    const L = G.port.filter((x) => x.to === G.u);
    U.pt = "all";
    gdKeep(
      L.length > n0
        ? [`Signed ${plural(L.length - n0, "transfer")}: ${L.map((x) => `${x.p.n} (${POS[x.p.p]}, ${x.p.o})`).join(", ")}`]
        : ["Worked the portal and signed nobody new"],
    );
    $("#toast").innerHTML = "";
    render(1);
    save();
  },
  gdhelp(v) {
    G.gd_off = +v ? 0 : 1;
    render();
    save();
  },
});

const ONCE = [
  "stage",
  "adv",
  "hire",
  "up",
  "pround",
  "job",
  "cut",
  "del",
  "hat",
  "exit",
  "begin",
  "sk",
  "ret",
  "inv",
  "vote",
  "sign",
  "stf",
  "promo",
  "ctr",
  "case",
  "dec",
  "skip",
  "simo",
  "play",
  "done",
  "ans",
  "evgo",
  "gdhat",
  "gdport",
  "gdjob",
  "gdcall",
];
for (const x of ["pointerup", "pointercancel"]) addEventListener(x, () => setTimeout(() => (U.dn = 0), 40), true);
addEventListener("pointerdown", () => (U.dn = 1), true);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled) return;
  const [k, ...a] = b.dataset.a.split("|");
  if (e.detail > 1 && ONCE.includes(k)) return;
  if (k && A[k]) A[k](...a);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("#modal").innerHTML) A.x();
    else if (U.nm) {
      A.navm();
      $("#navm") && $("#navm").focus({ preventScroll: true });
    }
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("g[data-a]")) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "cn") U.wz.n = e.target.value.replace(/[<>&"`]/g, "");
});
document.addEventListener("change", (e) => {
  const k = e.target.dataset.c,
    v = +e.target.value;
  if (!k) return;
  if (k === "nil" || k === "pnil") {
    A[k](e.target.dataset.id, v);
    const n = $("#nilr");
    return n && n.focus({ preventScroll: true });
  }
  if (k === "rp" || k === "rs" || k === "pp" || k === "ps") {
    U[k] = v;
    U.rn = 40;
    U.pn = 10;
  }
  if (k === "os") {
    if (!G.co[my().oc].ctl) G.co[my().oc].sch = v;
    RC = {};
    save();
  }
  if (k === "ds") {
    if (!G.co[my().dc].ctl) G.co[my().dc].sch = v;
    RC = {};
    save();
  }
  render();
});
let lw = lay();
addEventListener("resize", () => {
  if (lay() !== lw) {
    lw = lay();
    render();
  }
});
const hot = self.claude && self.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (G ? { slot: U.slot } : {}));
const boot = async (d) => {
  render();
  await initCloud();
  if (d && d.slot != null && !G && (mts()[d.slot] || cloudM[d.slot])) load(d.slot);
};
if (hot && hot.ready) hot.ready(boot);
else boot(hot && hot.data);
