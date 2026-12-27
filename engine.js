// Simulation engine: world generation, seasons, recruiting, portal, carousel, realignment.
let G = null,
  RC = {},
  LU = null;
const R = Math.random,
  ri = (a, b) => a + Math.floor(R() * (b - a + 1)),
  pick = (a) => a[Math.floor(R() * a.length)],
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  sum = (a) => a.reduce((x, y) => x + y, 0),
  avg = (a) => (a.length ? sum(a) / a.length : 0);
const gs = () => {
  let u = 0;
  for (let i = 0; i < 6; i++) u += R();
  return (u - 3) * 1.41;
};
const wpick = (a, w) => {
  let s = 0;
  const ws = a.map((x, i) => {
    const v = Math.max(0, w(x, i));
    s += v;
    return v;
  });
  let r = R() * s;
  for (let i = 0; i < a.length; i++) {
    r -= ws[i];
    if (r <= 0) return a[i];
  }
  return a[a.length - 1];
};
const shuf = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const hsh = (a, b) => {
  let x = Math.imul(a + 1, 2654435761) ^ Math.imul(b + 7, 1597334677);
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};
const stKeys = Object.keys(ST),
  name = () => pick(FN) + " " + pick(LN),
  sn = (n) => {
    const a = n.split(" ").filter(Boolean);
    if (a.length < 2) return n;
    return [...a[0]][0] + ". " + a.slice(1).join(" ");
  };
const money = (k) =>
  k < 0 ? "-" + money(-k) : k >= 1000 ? "$" + (k / 1000).toFixed(k >= 10000 ? 1 : 2) + "M" : "$" + Math.round(k) + "K";
const me = () => G.co[0],
  my = () => G.t[G.u],
  isMe = (i) => i === G.u;
const rec = (t) => t.w + "-" + t.l,
  cname = (i) => G.cf[i].n;
function news(t, k) {
  G.news.unshift({ y: G.y, w: G.ph === "off" ? "Offseason" : G.w, t, k: k || "" });
  if (G.news.length > 90) G.news.length = 90;
}

/* ---------- players ---------- */
const mv = (o, q, p) =>
  Math.round(15 * Math.exp((o * 0.8 + q * 0.2 - 60) * 0.142) * (p === 0 ? 1.9 : p === 9 ? 0.3 : p === 4 || p === 5 ? 1.15 : 1));
const nid = () => ++G.id;
function mkP(p, y, o, q, h, s) {
  return {
    i: nid(),
    n: name(),
    p,
    y,
    o: Math.round(cl(o, 38, 99)),
    q: Math.round(cl(Math.max(o, q), 40, 99)),
    a: ri(0, ARCH[p].length - 1),
    t: ri(0, 9),
    h: h || wpick(stKeys, (k) => ST[k][2]),
    s: s || cl(Math.round((q - 55) / 9), 1, 5),
    m: 70,
  };
}
const attrs = (p) => {
  const b = ABON[p.p][p.a];
  return b.map((v, k) => Math.round(cl(p.o + v + (hsh(p.i, k) - 0.5) * 9, 25, 99)));
};
const stat = (p, k, v) => {
  if (!p) return;
  if (!p.st) p.st = Array(14).fill(0);
  p.st[k] += v;
};
const need = (t) => {
  const c = Array(10).fill(0);
  G.t[t].r.forEach((p) => {
    if (p.y < 3 || p.red) c[p.p]++;
  });
  return WANT.map((w, i) => w - c[i]);
};
function genRoster(i) {
  const P = G.t[i].p,
    r = [];
  WANT.forEach((w, p) => {
    for (let k = 0; k < w; k++) {
      const y = wpick([0, 1, 2, 3], (y) => (k < START[p] ? [1, 3, 5, 6][y] : [6, 4, 3, 2][y]));
      const o = 56.5 + P * 0.3 + gs() * 3.6 - (k < START[p] ? 0 : 4 + 3 * (k - START[p]));
      const q = o + (3 - y) * 3.6 + Math.abs(gs()) * 3;
      const pl = mkP(p, y, o, q, R() < 0.55 ? T[i].st : 0);
      if (!ST[pl.h]) pl.h = "TX";
      r.push(pl);
    }
  });
  G.t[i].r = r;
  moods(i);
}
// How a player feels on day one: his makeup, where he sits on the depth chart, how long he has waited, home, and his own business.
const MOODT = [4, 3, 1, 8, -3, -9, 5, -2, 3, 0];
function moods(i) {
  const n = Array(10).fill(0);
  G.t[i].r
    .slice()
    .sort((a, b) => b.o - a.o)
    .forEach((p) => {
      const k = n[p.p]++,
        st = START[p.p],
        role = k < st ? 6 : p.y === 0 ? -1 : k < st * 2 ? -3 * p.y : -5 * p.y,
        home = p.t === 9 ? (p.h === T[i].st ? 7 : -9) : 0,
        room = k >= st && p.y < 2 && p.q > 82 ? 3 : 0;
      p.m = Math.round(cl(69 + MOODT[p.t] + role + home + room + gs() * 5, 34, 95));
    });
}
const fitP = (t, p) => {
  const x = G.t[t];
  if (p.p < 5) {
    const c = G.co[x.oc];
    return c && OSCH[c.sch].fit[p.p] === p.a;
  }
  if (p.p < 9) {
    const c = G.co[x.dc];
    return c && DSCH[c.sch].fit[p.p - 5] === p.a;
  }
  return false;
};
/* ---------- difficulty ---------- */
// Everything the level changes, in one place: [Easy, Medium, Hard], picked with dl(). G.rules.diff is 0, 1 or 2.
// The mini-games (arcade.js) read G.rules.diff themselves: speed, target size and how fast defenders close.
const DF = {
  ai: [0.8, 3.6, 5.7], // rating points every rival gets on Saturday
  rec: [1.5, 1.65, 1.8], // how hard rivals recruit, every week
  act: [0.63, 0.6, 0.51], // how far one of your contacts moves a recruit
  late: [0.1, 0.16, 0.22], // chance a week that a rival answers when you lead for a five star; four stars half of that
  hrs: [0.95, 0.9, 0.85], // how many of the week's hours the staff uses when you leave it alone
  port: [0, 3, 6], // how much better the other offers in the portal are
  ask: [0.9, 1, 1.12], // NIL asking prices: recruits, transfers and your own players
  out: [0.75, 1, 1.25], // your players looking around after the season
  co: [0.7, 1, 1.3], // your coordinators leaving
  ad: [0.7, 1, 1.25], // job security lost in a bad week or a season short of the goal
  goal: [-0.7, -0.4, 0], // wins the athletic director adds to what the schedule says
  inj: [0.75, 1, 1.25], // injuries on your team
  cash: [1.1, 1, 0.92], // money coming in
};
const dl = (k) => DF[k][G.rules.diff ?? 1];
// The same for everybody: how much mood shows on the field, and the most signees and transfers in a year.
const LIM = { mood: 40, cls: 16, port: 6 };
const eff = (t, p) => p.o + (fitP(t, p) ? 1.6 : 0) + (isMe(t) ? (p.m - 68) / LIM.mood + (p.hs && p.hs[0] === G.y * 20 + G.w ? p.hs[1] : 0) : 0) - (avail(p) ? 0 : 14); // STORY: hs, a good or bad week from the campus feed
const avail = (p) => !p.inj && !p.sus && !p.red && !p.sat;
function depth(t, pos) {
  return G.t[t].r
    .filter((p) => p.p === pos)
    .sort((a, b) => avail(b) - avail(a) || (b.x || 0) - (a.x || 0) || eff(t, b) - eff(t, a));
}
function rate(t) {
  if (RC[t]) return RC[t];
  const u = [];
  for (let p = 0; p < 10; p++) {
    const d = depth(t, p),
      n = START[p];
    let v = 0;
    for (let k = 0; k < n; k++) v += d[k] ? eff(t, d[k]) : 44;
    v /= n;
    const b = d[n] ? eff(t, d[n]) : v - 14;
    u.push(v * 0.88 + b * 0.12);
  }
  const x = G.t[t],
    hc = G.co[x.hc],
    oc = G.co[x.oc],
    dc = G.co[x.dc];
  const ff = isMe(t) ? famHit() : [0, 0],
    sd = (c, k) =>
      ((c ? c[k] : 50) - 65) / (isMe(t) && c && c.ctl ? 6.5 : 8) + ((hc ? hc[k] : 55) - 65) / (isMe(t) && c && c.ctl ? 22 : 11);
  const ob = sd(oc, "off") - ff[0],
    db = sd(dc, "def") - ff[1];
  const run = u[4] * 0.45 + u[1] * 0.33 + u[3] * 0.1 + u[0] * 0.12 + ob,
    pas = u[0] * 0.42 + u[2] * 0.27 + u[4] * 0.23 + u[3] * 0.08 + ob,
    rd = u[5] * 0.5 + u[6] * 0.35 + u[8] * 0.15 + db,
    pd = u[5] * 0.28 + u[7] * 0.34 + u[8] * 0.22 + u[6] * 0.16 + db;
  const x0 = t === G.u ? 0 : dl("ai");
  return (RC[t] = {
    u,
    run: run + x0,
    pas: pas + x0,
    rd: rd + x0,
    pd: pd + x0,
    k: u[9],
    o: run * 0.45 + pas * 0.55 + x0,
    d: rd * 0.45 + pd * 0.55 + x0,
    v: (run * 0.45 + pas * 0.55 + rd * 0.45 + pd * 0.55) / 2 + x0,
  });
}
const letter = (v) =>
  v >= 90
    ? "A+"
    : v >= 86
      ? "A"
      : v >= 82
        ? "A-"
        : v >= 78
          ? "B+"
          : v >= 74
            ? "B"
            : v >= 70
              ? "B-"
              : v >= 66
                ? "C+"
                : v >= 62
                  ? "C"
                  : v >= 57
                    ? "C-"
                    : v >= 50
                      ? "D"
                      : "F";

/* ---------- coaches ---------- */
function mkC(role, q, age) {
  const c = {
    i: G.cid++,
    n: name(),
    age: age || ri(role === "HC" ? 40 : 30, role === "HC" ? 63 : 56),
    role,
    t: -1,
    off: 0,
    def: 0,
    rec: 0,
    dev: 0,
    sch: 0,
    par: -1,
    w: 0,
    l: 0,
    ti: 0,
    yr: 0,
  };
  const g = () => Math.round(cl(q + gs() * 7, 38, 97));
  c.rec = g();
  c.dev = g();
  if (role === "OC") {
    c.off = g();
    c.def = 45;
    c.sch = ri(0, 5);
  } else if (role === "DC") {
    c.def = g();
    c.off = 45;
    c.sch = ri(0, 3);
  } else {
    const s = R() < 0.5;
    c.off = Math.round(cl(q + (s ? 5 : -9) + gs() * 5, 38, 97));
    c.def = Math.round(cl(q + (s ? -9 : 5) + gs() * 5, 38, 97));
    c.sch = 0;
  }
  G.co[c.i] = c;
  return c;
}
const cq = (p) => 50 + p * 0.36;
function setMe() {
  const s = G.sk,
    c = me();
  c.off = 60 + s.off * 3.4;
  c.def = 60 + s.def * 3.4;
  c.rec = 60 + s.rec * 3.6;
  c.dev = 60 + s.dev * 3.6;
}
function appoint(c, t, role) {
  const x = G.t[t];
  if (c.t >= 0) {
    const y = G.t[c.t];
    for (const k of ["hc", "oc", "dc"]) if (y[k] === c.i) y[k] = -1;
  }
  c.t = t;
  c.role = role;
  c.yr = 0;
  x[role.toLowerCase()] = c.i;
  if (c.br) c.hy = G.y + (G.ph === "off" ? 1 : 0);
}
const kids = (i) => Object.values(G.co).filter((c) => c.par === i);
function treeStats(i) {
  let n = 0,
    t = 0,
    hc = 0;
  const go = (j) =>
    kids(j).forEach((c) => {
      n++;
      t += c.ti;
      if (c.role === "HC" && c.t >= 0) hc++;
      go(c.i);
    });
  go(i);
  return { n, t, hc };
}

/* ---------- new game ---------- */
// A school you made stands in for a real one: same conference seat and schedule, its own name, colors and strength.
const T0 = T.map((t) => ({ ...t }));
let csAt = null;
function csSync(c) {
  c = c || null;
  if (csAt === c) return;
  if (csAt) Object.assign(T[csAt.i], T0[csAt.i]);
  if (c) {
    const { n, k, a, c1, c2, st, sd, p, ac } = c;
    Object.assign(T[c.i], { n, k, a, c1, c2, st, sd, p, ac });
    if (typeof LOC !== "undefined") LOC[a] = LOC[T0[c.i].a] && T0[c.i].st === st ? LOC[T0[c.i].a] : [-ST[st][1], ST[st][0]];
  }
  csAt = c;
}
function newGame(o) {
  csSync(o.cs);
  RC = {};
  G = {
    v: 1,
    y: 2026,
    w: 1,
    ph: "season",
    os: 0,
    id: 0,
    cid: 1,
    u: o.team,
    mine: o.cs || undefined,
    rules: o.rules,
    co: {},
    cf: CONFS.map((c) => ({ n: c.n, ab: c.ab, tier: c.tier, o: c.s.split("\n").length })),
    t: T.map((t) => ({
      c: t.c,
      p: t.p,
      w: 0,
      l: 0,
      cw: 0,
      cl: 0,
      res: 0,
      r: [],
      hc: -1,
      oc: -1,
      dc: -1,
      rk: 99,
      df: ri(0, Math.round(t.p / 14)),
      hr: rivMap,
    })),
    news: [],
    hist: [],
    moves: [],
    champs: [],
    m: { ad: 60, fans: 60, room: 68, integ: 88, boost: 58 },
    sk: { rec: 1, dev: 1, off: 1, def: 1, day: 1, ceo: 1 },
    xp: 0,
    pts: 2,
    later: [],
    seen: {},
    car: { w: 0, l: 0, ct: 0, nt: 0, po: 0, dr: 0, tm: [] },
    plan: { o: 1, d: 1, t: 1, pr: 0 },
    con: { y: 4, s: 0 },
    prom: [],
    cash: 0,
    lobby: -1,
  };
  G.t.forEach((t) => delete t.hr);
  for (const k in o.back) G.sk[k] += o.back[k] - 1;
  G.co[0] = { i: 0, n: o.coach, age: o.age || 38, role: "HC", t: -1, par: -1, w: 0, l: 0, ti: 0, yr: 0, sch: 0, me: 1, ...(o.look || {}) };
  setMe();
  const leg = [];
  G.t.forEach((t, i) => {
    genRoster(i);
    appoint(mkC("OC", cq(t.p)), i, "OC");
    appoint(mkC("DC", cq(t.p)), i, "DC");
    if (i !== G.u) {
      const c = mkC("HC", cq(t.p) + 2);
      c.yr = ri(0, 8);
      c.w = Math.round(c.yr * (3 + t.p / 14));
      c.l = Math.max(0, c.yr * 12 - c.w);
      appoint(c, i, "HC");
      c.yr = c.w ? Math.round((c.w + c.l) / 12) : 0;
      if (t.p >= 80) {
        c.age = ri(50, 66);
        c.ti = t.p >= 91 && R() < 0.4 ? 1 : 0;
        leg.push(c);
      }
    }
  });
  // seed coaching trees that already exist on day one
  Object.values(G.co).forEach((c) => {
    if (c.role === "HC" && c.i && !leg.includes(c) && R() < 0.62) c.par = pick(leg).i;
  });
  leg.forEach((c, k) => {
    if (k > 7 && R() < 0.45) c.par = leg[ri(0, 6)].i;
  });
  me().par = o.mentor != null && leg[o.mentor] ? leg[o.mentor].i : pick(leg).i;
  appoint(me(), G.u, "HC");
  G.con.s = salary(G.u);
  initProgram();
  G.car.tm.push({ t: G.u, y: G.y, w: 0, l: 0 });
  startSeason();
  news(`${me().n} introduced as head coach at ${T[G.u].n}.`, "you");
  return G;
}
const salary = (i) => +(G.t[i].p > 60 ? (0.05 * G.t[i].p * G.t[i].p) / 50 : G.t[i].p * 0.022).toFixed(1);
function initProgram() {
  const p = my().p,
    b = cl(Math.round(p / 12.5), 2, 8);
  G.f = {};
  FAC.forEach((f) => (G.f[f[0]] = cl(b + ri(-1, 1), 1, 9)));
  G.cash = Math.round(4 + p * 0.22);
  if (G.rules.nil) my().r.forEach((q) => (q.nil = Math.round(mv(q.o, q.q, q.p) * (0.7 + R() * 0.35))));
  G.m = { ad: 60, fans: cl(Math.round(45 + p * 0.25), 40, 75), room: 68, integ: 88, boost: 58 };
  if (G.rules.nil) {
    const k = (nilCap() * 0.8) / payroll();
    if (k < 1) my().r.forEach((q) => (q.nil = Math.round(q.nil * k)));
  }
}
const nilCap = () =>
  G.rules.nil
    ? Math.round(
        1.32 *
          Math.exp(my().p * 0.0305) *
          1000 *
          (0.75 + G.m.boost / 230) *
          (1 + G.sk.ceo * 0.025) *
          (G.capx || 1) *
          (dirIs("clean") ? 0.92 : 1) *
          (1 - pbNil()),
      )
    : 0;
const payroll = () => sum(my().r.map((p) => p.nil || 0));
const recNil = () =>
  sum(G.rec.filter((r) => r.nil && (r.c === -1 || r.c === G.u)).map((r) => r.nil)) +
  (G.port || []).reduce((s, x) => s + (x.of && x.to == null ? x.of : 0), 0);
const nilFree = () => nilCap() - payroll() - recNil();

/* ---------- schedule ---------- */
const mem = (c) => G.t.map((t, i) => i).filter((i) => G.t[i].c === c),
  INDY = () => G.cf.findIndex((c) => c.ab === "IND");
function mkSched() {
  const S = Array.from({ length: 19 }, () => []),
    busy = G.t.map(() => new Set()),
    cnt = G.t.map(() => 0),
    opp = G.t.map(() => new Set());
  const add = (w, a, b, k) => {
    if (R() < 0.5) [a, b] = [b, a];
    S[w].push({ h: a, a: b, k });
    busy[a].add(w);
    busy[b].add(w);
    cnt[a]++;
    cnt[b]++;
    opp[a].add(b);
    opp[b].add(a);
  };
  const prot = protPair();
  if (prot && (G.t[prot[0]].c !== G.t[prot[1]].c || G.t[prot[0]].c === INDY())) {
    add(1 + (G.y % 3), prot[0], prot[1], "n");
    const g = S[1 + (G.y % 3)][0];
    [g.h, g.a] = G.y % 2 ? prot : [prot[1], prot[0]];
    g.pt = 1;
  }
  G.cf.forEach((c, ci) => {
    if (ci === INDY()) return;
    const ms = shuf(mem(ci));
    if (ms.length < 2) return;
    const left = [],
      right = [],
      used = new Set();
    if (prot && ms.includes(prot[0]) && ms.includes(prot[1])) {
      used.add(prot[0]);
      used.add(prot[1]);
      left.push(prot[0]);
      right.push(prot[1]);
    }
    ms.forEach((i) => {
      if (used.has(i)) return;
      const r = (rivMap[i] || []).find((j) => ms.includes(j) && !used.has(j));
      if (r != null) {
        used.add(i);
        used.add(r);
        left.push(i);
        right.unshift(r);
      }
    });
    const rest = ms.filter((i) => !used.has(i));
    let arr = [...left, ...rest, ...right];
    if (arr.length % 2) {
      arr = [...left, ...rest.slice(0, Math.ceil(rest.length / 2)), ...rest.slice(Math.ceil(rest.length / 2)), ...right];
      const mid = Math.floor(arr.length / 2) + (rest.length ? 0 : 0);
      arr.splice(mid, 0, -1);
    }
    const n = arr.length,
      rounds = Math.min(n - 1, c.tier === 1 ? 9 : 8);
    const weeks = [13, ...shuf([4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, rounds - 1)];
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i],
          b = arr[n - 1 - i];
        if (a >= 0 && b >= 0) add(weeks[r], a, b, "c");
      }
      arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
    }
  });
  RIV2.forEach((s) => {
    const [a, b] = s.split("-").map((x) => TX[x]);
    if (a == null || b == null || opp[a].has(b) || rivOff(a, b)) return;
    const w = shuf([1, 2, 3]).find((w) => !busy[a].has(w) && !busy[b].has(w));
    if (w) add(w, a, b, "n");
  });
  [...RIV].forEach((s) => {
    const [a, b] = s.split("-").map((x) => TX[x]);
    if (a == null || b == null || opp[a].has(b) || rivOff(a, b)) return;
    const w = shuf([1, 2, 3]).find((w) => !busy[a].has(w) && !busy[b].has(w));
    if (w) add(w, a, b, "n");
  });
  const fill = (w) => {
    let f = shuf(G.t.map((t, i) => i).filter((i) => !busy[i].has(w) && cnt[i] < 12));
    while (f.length > 1) {
      const a = f.shift();
      let j = f.findIndex(
        (b) =>
          !opp[a].has(b) && (G.t[a].c !== G.t[b].c || G.t[a].c === INDY()) && (Math.abs(G.t[a].p - G.t[b].p) > 12 || R() < 0.25),
      );
      if (j < 0) j = f.findIndex((b) => !opp[a].has(b) && (G.t[a].c !== G.t[b].c || G.t[a].c === INDY()));
      if (j < 0) continue;
      const b = f.splice(j, 1)[0];
      add(w, a, b, "n");
    }
  };
  [1, 2, 3].forEach(fill);
  shuf([4, 5, 6, 7, 8, 9, 10, 11, 12]).forEach(fill);
  fill(13);
  // last pass: anyone short of 12 games takes any open opponent, your school first
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].forEach((w) => {
    const f = shuf(G.t.map((t, i) => i).filter((i) => !busy[i].has(w) && cnt[i] < 12)).sort(
      (a, b) => (b === G.u) - (a === G.u) || cnt[a] - cnt[b],
    );
    while (f.length > 1) {
      const a = f.shift(),
        j = f.findIndex((b) => !opp[a].has(b));
      if (j >= 0) add(w, a, f.splice(j, 1)[0], "n");
    }
  });
  // still short: your school takes over one side of somebody else's non-conference game
  for (let w = 1, u = G.u; w < 14 && cnt[u] < 12; w++) {
    if (busy[u].has(w)) continue;
    const g = S[w].find((g) => g.k === "n" && !g.pt && !opp[u].has(g.h) && !isRiv(g.h, g.a));
    if (!g) continue;
    const b = g.a;
    cnt[b]--;
    busy[b].delete(w);
    opp[b].delete(g.h);
    opp[g.h].delete(b);
    g.a = u;
    cnt[u]++;
    busy[u].add(w);
    opp[u].add(g.h);
    opp[g.h].add(u);
  }
  if (cnt[G.u] < 12)
    for (let w = 1, u = G.u; w < 14 && cnt[u] < 12; w++) {
      if (busy[u].has(w)) continue;
      for (const g of S[w]) {
        if (g.pt || g.k !== "n") continue;
        const s = !opp[u].has(g.h) ? ["h", "a"] : !opp[u].has(g.a) ? ["a", "h"] : 0;
        if (!s) continue;
        const o = g[s[0]],
          b = g[s[1]];
        cnt[b]--;
        busy[b].delete(w);
        opp[b].delete(o);
        opp[o].delete(b);
        g[s[1]] = u;
        cnt[u]++;
        busy[u].add(w);
        opp[u].add(o);
        opp[o].add(u);
        break;
      }
    }
  // the stronger team usually hosts a buy game
  [1, 2, 3].forEach((w) =>
    S[w].forEach((g) => {
      if (!g.pt && G.t[g.a].p - G.t[g.h].p > 18 && R() < 0.85) [g.h, g.a] = [g.a, g.h];
    }),
  );
  // share out home games: rivals trade sites every year, then flip games until everyone is near half
  const lk = new Set(),
    hm = G.t.map(() => 0),
    fl = (g) => {
      hm[g.h]--;
      hm[g.a]++;
      [g.h, g.a] = [g.a, g.h];
    };
  S.forEach((w) =>
    w.forEach((g) => {
      if (g.pt) lk.add(g);
      else if (isRiv(g.h, g.a)) {
        lk.add(g);
        const lo = Math.min(g.h, g.a),
          hi = Math.max(g.h, g.a);
        [g.h, g.a] = (G.y + lo + hi) % 2 ? [lo, hi] : [hi, lo];
      }
      hm[g.h]++;
    }),
  );
  for (let k = 0; k < 12; k++)
    shuf(S.flat()).forEach((g) => {
      const buy = g.k === "n" && G.t[g.h].p - G.t[g.a].p > 18,
        a = hm[g.h] - cnt[g.h] / 2,
        b = hm[g.a] - cnt[g.a] / 2;
      if (!lk.has(g) && a - b > (buy && b > -2 && a < 2 ? 9 : 1)) fl(g);
    });
  return S;
}
const isRiv = (a, b) =>
  (rivMap[a] || []).includes(b) ||
  !!(G && G.terms && G.terms.riv >= 0 && ((a === G.u && b === G.terms.riv) || (b === G.u && a === G.terms.riv)));
const myGame = (w) => (G.s[w || G.w] || []).find((g) => g.h === G.u || g.a === G.u);
function startSeason() {
  RC = {};
  G.t.forEach((t, i) =>
    ["oc", "dc"].forEach((k) => {
      if (!G.co[t[k]]) {
        const c = mkC(k.toUpperCase(), cq(t.p) - 7);
        appoint(c, i, c.role);
        if (isMe(i))
          news(`${c.n} promoted from the staff as interim ${k === "oc" ? "offensive" : "defensive"} coordinator.`, "you");
      }
    }),
  );
  G.ph = "season";
  G.w = 1;
  G.live = null;
  G.port = null;
  G.risk = null;
  G.offers = null;
  G.ev = null;
  G.t.forEach((t, i) => {
    Object.assign(t, { w: 0, l: 0, cw: 0, cl: 0, res: 0, tw: 0 });
    t.r.forEach((p) => {
      delete p.st;
      delete p.inj;
      delete p.sus;
      delete p.g;
      delete p.gp;
      delete p.sat;
    });
  });
  G.cap = [];
  G.bet = 0;
  fillRosters();
  G.s = mkSched();
  genRecruits();
  RC = {};
  rank();
  let e = 0;
  G.s.forEach((w) =>
    w.forEach((g) => {
      if (g.h === G.u || g.a === G.u) {
        const o = g.h === G.u ? g.a : g.h;
        e += winP(G.u, o, g.h === G.u ? 1 : -1);
      }
    }),
  );
  G.goal = Math.max(3, Math.round(e + dl("goal")));
  dirSeason();
  G.hrs = hours();
  G.pre = my().rk;
  autoCaptains();
  fillBoard();
  truckCase(1);
  newEvent();
}
function fillRosters() {
  G.t.forEach((t, i) => {
    const c = Array(10).fill(0);
    t.r.forEach((p) => c[p.p]++);
    WANT.forEach((w, p) => {
      const min = isMe(i) ? START[p] + 1 : Math.max(START[p], w - 1);
      while (c[p] < min) {
        const pl = mkP(p, ri(0, 1), 44 + t.p * 0.12 + gs() * 3, 56 + gs() * 5);
        pl.s = 1;
        pl.wo = 1;
        t.r.push(pl);
        c[p]++;
      }
    });
    const cap = isMe(i) ? 65 : 56;
    if (t.r.length > cap) {
      t.r.sort((a, b) => b.o + (b.q - b.o) * 0.4 - (a.o + (a.q - a.o) * 0.4));
      const kept = [],
        cc = Array(10).fill(0);
      t.r.forEach((p) => {
        if (kept.length < cap || cc[p.p] < START[p.p] + 1) {
          kept.push(p);
          cc[p.p]++;
        }
      });
      t.r = kept;
    }
  });
}
// The win chance curve. g: points per rating point, a and b: how wide the result spreads with the time left. Used here and by wpAt in game.js.
const WPK = { g: 2.05, a: 13.5, b: 1.8 };
const winP = (a, b, hf) => (a === G.u && blz(b)) ? 0.01 : (b === G.u && blz(a)) ? 0.99 : 1 / (1 + Math.exp((-(rate(a).v - rate(b).v + (hf || 0) * HF) * WPK.g * 1.7) / (WPK.a + WPK.b)));

/* ---------- quick sim ---------- */
function snap(x) {
  x = Math.max(0, Math.round(x));
  let best = 0,
    bd = 99;
  for (let f = 0; f < 5; f++)
    for (let t = 0; t < 11; t++) {
      const s = t * 7 + f * 3,
        d = Math.abs(s - x) + f * 0.35 + R() * 1.3;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
  return best;
}
// The Blazer Rule: the player's team never beats UAB. Everybody else can. Nobody knows why, and the NCAA has stopped asking.
const blz = (i) => T[i].a === "UAB" && i !== G.u,
  BLZ = [
    "As time expires, a small green dragon carries the ball in. The officials rule it an eligible receiver.",
    "The clock hits zero, then thinks about it, then puts six seconds back. UAB needs four of them.",
    "Birmingham forge smoke covers the field. When it clears, UAB has scored and nobody has film.",
    "The replay booth calls down. Then calls down again. UAB is awarded points for style.",
    "Your kneel-down is ruled a lateral. The Blazers' water boy returns it.",
    "The final whistle turns out to be a fan with a whistle. UAB plays on alone and scores.",
    "The scoreboard operator is from Birmingham. The appeal is denied before you file it.",
    "UAB's punter remembers he can fly.",
  ],
  // points UAB finds at the end when you are level or ahead
  blzPts = (d) => (d < 0 ? 0 : [3, 6, 7, 8, 9, 10, 13, 14].find((n) => n > d) || d + 1 + (R() < 0.5 ? 1 : 0));
function quick(g) {
  const A = rate(g.h),
    B = rate(g.a),
    hf = g.n ? 0 : HF,
    sc = (o, d) => snap(24.5 + 16.5 * Math.tanh((o - d) / 20) + gs() * 8.8); // matched to the played games
  let h = sc(A.o + hf, B.d),
    a = sc(B.o, A.d + hf);
  if (h === a) {
    if (R() < winP(g.h, g.a, g.n ? 0 : 1)) h += pick([3, 7]);
    else a += pick([3, 7]);
    g.ot = 1;
  }
  if (g.h === G.u && blz(g.a)) a += blzPts(h - a);
  if (g.a === G.u && blz(g.h)) h += blzPts(a - h);
  g.hs = h;
  g.as = a;
  qstats(g.h, h, B);
  qstats(g.a, a, A);
  finish(g);
}
function qstats(t, pts, D) {
  const s = (p) => depth(t, p),
    oc = G.co[G.t[t].oc],
    pr = oc ? OSCH[oc.sch].pass : 0.5,
    td = Math.floor(pts / 7);
  const [qb] = s(0),
    rb = s(1),
    wr = s(2),
    te = s(3);
  let pt = 0;
  for (let i = 0; i < td; i++) if (R() < pr - 0.02) pt++;
  const py = Math.max(60, Math.round(98 + pr * 190 + pts * 1.6 + gs() * 50)),
    att = Math.round(py / 7.9 + ri(1, 5));
  if (qb) {
    stat(qb, 1, att);
    stat(qb, 0, Math.round(att * cl(0.6 + (qb.o - 75) * 0.006, 0.42, 0.76)));
    stat(qb, 2, py);
    stat(qb, 3, pt);
    if (R() < 0.55) stat(qb, 4, ri(1, 2));
    if (qb.a === 1) {
      stat(qb, 5, 8);
      stat(qb, 6, ri(15, 85));
    }
  }
  const cs = [wr[0], wr[1], wr[2], te[0], rb[0]],
    w = [0.3, 0.24, 0.18, 0.15, 0.13];
  cs.forEach((p, i) => {
    const y = Math.round(py * w[i] * (0.6 + R() * 0.8));
    stat(p, 8, Math.max(1, Math.round(y / 12)));
    stat(p, 9, y);
  });
  for (let i = 0; i < pt; i++)
    stat(
      wpick(cs, (p, i) => w[i]),
      10,
      1,
    );
  const ry = Math.max(30, Math.round(60 + (1 - pr) * 170 + pts * 1.3 + gs() * 32));
  stat(rb[0], 5, Math.round((ry * 0.5) / 4.9));
  stat(rb[0], 6, Math.round(ry * 0.52));
  stat(rb[1], 5, 6);
  stat(rb[1], 6, Math.round(ry * 0.3));
  for (let i = 0; i < td - pt; i++) stat(R() < 0.6 ? rb[0] : rb[1], 7, 1);
  const df = [...s(5).slice(0, 4), ...s(6).slice(0, 3), ...s(7).slice(0, 2), ...s(8).slice(0, 2)];
  df.forEach((p, i) => stat(p, 11, ri(1, i > 3 && i < 7 ? 10 : 5)));
  for (let i = 0; i < ri(1, 3); i++)
    stat(
      wpick(df, (p, k) => (k < 4 ? (p.a === 1 ? p.o - 55 : 8) : k < 7 ? (p.o - 60) * 0.5 : 0)),
      12,
      1,
    );
  if (R() < 0.7)
    stat(
      wpick(df, (p, k) => (k > 6 ? p.o - 55 : k > 3 ? 4 : 0)),
      13,
      1,
    );
}
function finish(g) {
  g.d = 1;
  const rr = rkIn(g.h) * 26 + rkIn(g.a);
  if (rr) g.rr = rr;
  const H = G.t[g.h],
    A = G.t[g.a],
    hw = g.hs > g.as,
    W = hw ? H : A,
    L = hw ? A : H,
    wi = hw ? g.h : g.a,
    li = hw ? g.a : g.h,
    m = Math.abs(g.hs - g.as);
  W.w++;
  L.l++;
  if (g.k === "c") {
    W.cw++;
    L.cl++;
  }
  W.res += 5 + (rate(li).v - 60) * 0.34 + Math.min(m, 24) * 0.09 + (g.k === "p" ? 6 : 0);
  L.res -= 11.5 - (rate(wi).v - 60) * 0.32 + Math.min(m, 28) * 0.06 - (g.k === "cc" || g.k === "p" ? 6 : 0);
  [g.h, g.a].forEach((i) =>
    G.t[i].r.forEach((p) => {
      if (R() < (p.t === 7 ? 0.02 : 0.008) * (isMe(i) ? (1 - G.f.md * 0.045) * dl("inj") : 1) && !p.inj && !p.red) {
        const k = wpick([1, 2, 3, 5, 9], (w) => 6 / w);
        p.inj = k + 1;
        if (isMe(i)) news(`${p.n} (${POS[p.p]}) out ${plural(k, "week")} with an injury.`, "you");
      }
    }),
  );
  if (isRiv(g.h, g.a) && G.t[wi].rk > 15 && G.t[li].rk <= 12)
    news(`Rivalry stunner: ${T[wi].n} takes down No. ${G.t[li].rk} ${T[li].n}, ${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}.`);
  else if (G.t[li].rk <= 10 && G.t[wi].rk > 25)
    news(`Upset: unranked ${T[wi].n} beats No. ${G.t[li].rk} ${T[li].n}, ${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}.`);
  if (wi === G.u || li === G.u) userResult(g, wi === G.u, m, wi === G.u ? li : wi);
}
function userResult(g, won, m, o) {
  const e = winP(G.u, o, g.n ? 0 : g.h === G.u ? 1 : -1),
    big = isRiv(G.u, o),
    k = dl("ad");
  G.car[won ? "w" : "l"]++;
  const tm = G.car.tm[G.car.tm.length - 1];
  tm[won ? "w" : "l"]++;
  me()[won ? "w" : "l"]++;
  const fc = exMine(o)[0];
  if (fc) {
    const c = fc.c;
    c[won ? "vl" : "vw"] = (c[won ? "vl" : "vw"] || 0) + 1;
    news(
      won
        ? `${me().n} beats old assistant ${c.n}. They shake hands for a long time.`
        : `${c.n} beats the coach who trained him. He does not smile until the bus.`,
      "you",
    );
  }
  if (won) {
    bump({
      fans: big ? 4.2 : 1.2 + (1 - e) * 3,
      ad: 0.6 + (1 - e) * 1.8 + (big ? 1.8 : 0),
      room: 2,
      boost: big ? 2.4 : 0.6 + (1 - e) * 1.2,
    });
    G.xp += 30 + (1 - e) * 50 + (big ? 25 : 0);
  } else {
    bump({
      fans: -(big ? 7 : 2 + e * 6) * k,
      ad: -(0.2 + e * 4.6 + (big ? 2.5 : 0) + (m > 24 ? 1.5 : 0)) * k,
      room: -2 - e * 2,
      boost: -(big ? 4 : 1 + e * 3) * k,
    });
    G.xp += 10;
  }
  lvl();
  my().r.forEach((p) => {
    if (won) p.m = cl(p.m + 1, 5, 99);
    const d = depth(G.u, p.p).indexOf(p);
    if (d >= START[p.p] + 1 && p.y > 0 && !p.red) p.m = cl(p.m + calm(p, -1), 5, 99);
    else if (d < START[p.p] && avail(p)) p.gp = (p.gp || 0) + 1;
  });
  if (big) {
    G.rv = G.rv || {};
    const v = (G.rv[o] = G.rv[o] || { w: 0, l: 0, s: 0 });
    v[won ? "w" : "l"]++;
    v.s = won ? Math.max(1, v.s + 1) : Math.min(-1, v.s - 1);
    const b = G.bet || 0;
    if (b) {
      const n = [0, 2, 6][b];
      bump(won ? { fans: n, boost: n * 0.7 } : { fans: -n, boost: -n * 0.5 });
      news(
        won
          ? `${me().n} collects on the ${b === 2 ? "bold" : "friendly"} bet with ${T[o].n}'s coach.`
          : b === 2
            ? `${me().n} loses the bet and wears ${T[o].n} colors to Monday's press conference.`
            : `${me().n} mails a crate of local barbecue to ${T[o].n}.`,
        "you",
      );
    }
  }
  G.bet = 0;
}
const xpNeed = () => 230 + (G.lv || 0) * 55;
function lvl() {
  while (G.xp >= xpNeed()) {
    G.xp -= xpNeed();
    G.lv = (G.lv || 0) + 1;
    G.pts++;
    news(`Coaching level ${G.lv + 1}. You have a skill point to spend at the Coaches Office.`, "you");
  }
}
const leaders = () =>
  Math.min(
    4,
    my()
      .r.filter((p) => p.t === 0 && (isCap(p) || depth(G.u, p.p).indexOf(p) < START[p.p]))
      .reduce((s, p) => s + (isCap(p) ? 1.5 : 0.5), 0),
  );
const isCap = (p) => (G.cap || []).includes(p.i);
const calm = (p, v) => (v < 0 && p.t === 6 ? v / 2 : v);
function bump(o) {
  if (o.boost < 0) o = { ...o, boost: o.boost * (1 - G.sk.ceo * 0.045) };
  for (const k in o) if (G.m[k] != null) G.m[k] = cl(+(G.m[k] + o[k]).toFixed(1), 0, 100);
}
function rank() {
  G.t.forEach((t, i) => {
    t.sc = rate(i).v * 0.95 + t.res * 0.42 + (G.w < 4 ? t.p * 0.06 : 0);
  });
  const o = G.t.map((t, i) => i).sort((a, b) => G.t[b].sc - G.t[a].sc);
  o.forEach((i, k) => {
    G.t[i].pr = G.t[i].rk;
    G.t[i].rk = k + 1;
  });
  G.poll = o.slice(0, 25);
}
const stand = (c) =>
  mem(c).sort((a, b) => {
    const A = G.t[a],
      B = G.t[b],
      p = (x) => (x.cw + x.cl ? x.cw / (x.cw + x.cl) : 0.4);
    return p(B) - p(A) || B.cw - A.cw || A.rk - B.rk;
  });

/* ---------- week loop ---------- */
function advance() {
  const w = G.w;
  const g = myGame();
  if (g && !g.d) return "play";
  G.live = null;
  if (w < 4) autoCaptains();
  (G.s[w] || []).forEach((x) => {
    if (!x.d) quick(x);
  });
  G.t.forEach((t, i) =>
    t.r.forEach((p) => {
      if (p.inj) {
        p.inj--;
        if (isMe(i) && p.inj && (G.plan.pr === 2 || R() < G.f.md * 0.025)) p.inj--;
        if (!p.inj) delete p.inj;
      }
      if (p.sus) {
        p.sus--;
        if (!p.sus) delete p.sus;
      }
    }),
  );
  if (G.plan.pr === 1) {
    let c = 0;
    my().r.forEach((p) => {
      if (p.y < 2 && p.o < p.q && R() < 0.05) {
        p.o++;
        c++;
      }
    });
  }
  for (const k of ["fans", "room", "boost"]) {
    const tg = k === "room" ? 56 + G.f.lk * 1.4 + leaders() * 2 : 62;
    G.m[k] = +(G.m[k] + (tg - G.m[k]) * 0.035).toFixed(1);
  }
  RC = {};
  rank();
  recruitWeek();
  caseWeek();
  if (w === 3 && dirNeed()) signDir(dirFav(), 1, 1);
  if (w === 13) confChamps();
  if (w === 14) setBowls();
  if (w >= 15) nextRound(w);
  if (w === 18) {
    endSeason();
    return;
  }
  G.w++;
  G.hrs = hours();
  RC = {};
  newEvent();
}
function confChamps() {
  G.cf.forEach((c, ci) => {
    c.ch = -1;
    const s = stand(ci).filter((i) => !banned(i));
    if (ci === INDY() || !s.length) return;
    if (s.length < 6) {
      c.ch = s[0];
      return;
    }
    G.s[14].push({ h: s[0], a: s[1], k: "cc", n: 1, nm: c.n + " Championship", ci });
  });
  const g = G.s[14].find((g) => g.h === G.u || g.a === G.u);
  if (g) news(`${T[G.u].n} will play for the ${g.nm.replace(" Championship", "")} title.`, "you");
}
function crown(ci, t) {
  G.cf[ci].ch = t;
  const c = G.co[G.t[t].hc];
  if (c && c.br) c.ct = (c.ct || 0) + 1;
  news(`${T[t].n} wins the ${G.cf[ci].n}.`);
  if (t === G.u) {
    G.car.ct++;
    bump({ fans: 5, ad: 6, boost: 5 });
    G.xp += 150;
    lvl();
  }
}
function setBowls() {
  G.s[14].forEach((g) => {
    if (g.ci != null) crown(g.ci, g.hs > g.as ? g.h : g.a);
  });
  const byr = (a, b) => G.t[a].rk - G.t[b].rk;
  const ch = G.cf
    .map((c) => c.ch)
    .filter((i) => i >= 0)
    .sort(byr)
    .slice(0, 5);
  const f = [...ch];
  G.t
    .map((t, i) => i)
    .sort(byr)
    .forEach((i) => {
      if (f.length < 12 && !f.includes(i) && !banned(i)) f.push(i);
    });
  f.sort(byr);
  G.cfp = f;
  const P = (a, b, s) => G.s[15].push({ h: f[a], a: f[b], k: "p", nm: "CFP First Round", sl: s });
  P(7, 8, 0);
  P(6, 9, 1);
  P(5, 10, 2);
  P(4, 11, 3);
  const el = G.t
      .map((t, i) => i)
      .filter((i) => !f.includes(i) && G.t[i].w >= 6 && !banned(i))
      .sort(byr),
    b = [...BOWL];
  while (el.length > 1 && b.length) {
    const a = el.shift();
    let j = el.findIndex((x, k) => k < 5 && G.t[x].c !== G.t[a].c);
    if (j < 0) j = 0;
    G.s[15].push({ h: a, a: el.splice(j, 1)[0], k: "b", n: 1, nm: b.shift() });
  }
  f.forEach((i, k) => {
    if (i === G.u) {
      G.car.po++;
      news(`${T[i].n} is in the College Football Playoff as the No. ${k + 1} seed.`, "you");
      bump({ fans: 5, ad: 7, boost: 6 });
    }
  });
  news(`Playoff field set. Top seed: ${T[f[0]].n}.`);
}
const win = (g) => (g.hs > g.as ? g.h : g.a);
// Rankings as they stood at kickoff. finish() runs before rank(), so it keeps both teams' numbers on the game as one
// small integer (home * 26 + away, 0 for unranked). rkAt returns 1-25 or 0. Games from older saves have no record and show no rank.
const rkIn = (i) => (G.t[i].rk <= 25 ? G.t[i].rk : 0),
  rkAt = (g, i) => (!g.d ? rkIn(i) : !g.rr ? 0 : i === g.h ? Math.floor(g.rr / 26) : g.rr % 26),
  rkTx = (g, i, s = "") => (rkAt(g, i) ? s + rkAt(g, i) + " " : "");
function nextRound(w) {
  const f = G.cfp;
  if (w === 15) {
    const r = G.s[15].filter((g) => g.k === "p");
    [
      ["Arroyo Bowl", 0],
      ["Bayou Bowl", 1],
      ["Biscayne Bowl", 2],
      ["Lone Star Bowl", 3],
    ].forEach(([n, k]) =>
      G.s[16].push({ h: f[k], a: win(r.find((g) => g.sl === k)), k: "p", n: 1, nm: "CFP Quarterfinal, " + n, sl: k }),
    );
  }
  if (w === 16) {
    const r = G.s[16];
    const q = (k) => win(r.find((g) => g.sl === k));
    G.s[17].push(
      { h: q(0), a: q(3), k: "p", n: 1, nm: "CFP Semifinal, Piedmont Bowl", sl: 0 },
      { h: q(1), a: q(2), k: "p", n: 1, nm: "CFP Semifinal, Saguaro Bowl", sl: 1 },
    );
  }
  if (w === 17) G.s[18].push({ h: win(G.s[17][0]), a: win(G.s[17][1]), k: "p", n: 1, nm: "National Championship" });
  if (w === 18) {
    const g = G.s[18][0],
      c = win(g),
      l = c === g.h ? g.a : g.h;
    G.nc = c;
    G.champs.unshift({ y: G.y, t: c, r: l, s: Math.max(g.hs, g.as) + "-" + Math.min(g.hs, g.as), c: G.co[G.t[c].hc].n });
    G.co[G.t[c].hc].ti++;
    news(
      `${T[c].n} are national champions, ${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)} over ${T[l].n}.`,
      c === G.u ? "you" : "",
    );
    if (c === G.u) {
      G.car.nt++;
      bump({ fans: 15, ad: 21, boost: 15, room: 10 });
      G.xp += 400;
      lvl();
    }
  }
}

/* ---------- recruiting ---------- */
const distC = {};
const dist = (a, b) => distC[a + b] ?? (distC[a + b] = distOf(a, b));
const distOf = (a, b) => {
  const A = ST[a],
    B = ST[b];
  if (!A || !B) return 900;
  const r = Math.PI / 180,
    x = (B[1] - A[1]) * Math.cos(((A[0] + B[0]) / 2) * r),
    y = B[0] - A[0];
  return Math.hypot(x, y) * 69;
};
const hours = () => 42 + G.sk.rec * 4 + G.f.rc * 3 + (dirIs("hs") ? 6 : 0);
const PW = [0.06, 0.07, 0.13, 0.06, 0.17, 0.17, 0.12, 0.12, 0.08, 0.02],
  PA = [...Array(10).keys()];
function genRecruits() {
  G.rec = [];
  const need = 1640;
  for (let k = 0; k < need; k++) {
    const s = k < 32 ? 5 : k < 360 ? 4 : k < 1180 ? 3 : 2,
      p = wpick(PA, (i) => (s === 5 && i === 9 ? 0 : PW[i]));
    const [o, q] =
      s === 5
        ? [76 + gs() * 2.6, 94 + gs() * 2.5]
        : s === 4
          ? [70 + gs() * 2.6, 86.5 + gs() * 3.6]
          : s === 3
            ? [62.5 + gs() * 2.8, 77 + gs() * 4.5]
            : [56 + gs() * 2.8, 69.5 + gs() * 5];
    const r = mkP(p, 0, o, q, 0, s);
    delete r.m;
    const hs = ST[r.h][3].split(",");
    r.tw = pick(hs);
    const pool = PRI.map((x, i) => i).filter((i) => G.rules.nil || i !== 3);
    r.pr = [];
    while (r.pr.length < 3) {
      const x = wpick(pool, (i) =>
        i === 3 ? (r.t === 4 ? 5 : 1.7) : i === 2 ? (r.t === 9 ? 6 : 1) : i === 5 ? (r.t === 8 ? 6 : 0.8) : i === 0 ? 1.4 : 1,
      );
      if (!r.pr.includes(x)) r.pr.push(x);
    }
    r.c = -1;
    r.I = {};
    const tgt = s === 5 ? 93 : s === 4 ? 81 : s === 3 ? 60 : 39,
      sd = s === 5 ? 7 : s === 4 ? 11 : 13;
    const cand = G.t
      .map((t, i) => i)
      .map((i) => ({
        i,
        v: -Math.abs(G.t[i].p - tgt) / sd - Math.max(0, G.t[i].p - tgt - 12) / 8 - dist(r.h, T[i].st) / 900 + gs() * 0.75,
      }));
    cand.sort((a, b) => b.v - a.v);
    cand.slice(0, ri(4, 6)).forEach((c, j) => (r.I[c.i] = Math.round(18 + R() * 16 - j * 1.5 + pitchAll(c.i, r) * 0.12)));
    G.rec.push(r);
  }
  G.rec.sort((a, b) => b.s - a.s || b.q * 2 + b.o - (a.q * 2 + a.o));
  G.rec.forEach((r, i) => (r.rk = i + 1));
}
const ask = (r) =>
  Math.round((mv(r.o, r.q, r.p) * (0.55 + hsh(r.i, 3) * 0.5) * (r.t === 4 ? 1.35 : r.t === 3 ? 0.8 : 1) * dl("ask")) / 5) * 5 + 10;
function grade(t, k, r) {
  const x = G.t[t],
    u = isMe(t),
    hc = G.co[x.hc] || { rec: 60, dev: 60 };
  switch (k) {
    case 0: {
      const b = x.r.filter((p) => p.p === r.p && (p.y < 3 || p.red) && p.o >= r.o - 1).length;
      return cl(92 - 17 * Math.max(0, b - START[r.p] + 1), 18, 96);
    }
    case 1:
      return cl(x.p * 0.62 + (x.w + x.l ? x.w / (x.w + x.l) : 0.5) * 38, 10, 99);
    case 2: {
      const d = dist(r.h, T[t].st);
      return T[t].st === r.h ? 96 : cl(94 - d * 0.052, 12, 90);
    }
    case 3:
      return u
        ? r.nil || r.of > 1
          ? cl(((r.nil || r.of) / ask(r)) * 78, 10, 99)
          : 12
        : cl(x.p * 0.8 + hsh(r.i, t) * 26 - 6, 15, 96);
    case 4:
      return u ? cl(hc.dev * 0.62 + G.f.tr * 4.6, 20, 99) : cl(hc.dev * 0.68 + x.p * 0.3, 20, 97);
    case 5:
      return u ? cl(T[t].ac * 0.8 + G.f.ac * 2.3, 20, 99) : T[t].ac * 0.95;
    case 6:
      return u ? cl(18 + G.m.fans * 0.35 + G.f.lk * 4.8, 20, 99) : cl(30 + x.p * 0.55, 20, 92);
    case 7:
      return cl(x.p * 0.92 + (G.cf[x.c].tier === 1 ? 7 : -6), 10, 99);
    case 8:
      return cl(x.p * 0.72 + (x.df || 0) * 3.4, 10, 99);
    case 9:
      return u ? cl(hc.rec * 0.7 + G.m.integ * 0.28, 10, 99) : cl(hc.rec + 3, 20, 95);
  }
}
const pitchAll = (t, r) => grade(t, r.pr[0], r) * 0.5 + grade(t, r.pr[1], r) * 0.3 + grade(t, r.pr[2], r) * 0.2;
const commits = (t) => G.rec.filter((r) => r.c === t),
  returning = () => my().r.filter((p) => p.y < 3 || p.red).length,
  spots = () => Math.min(LIM.cls, 60 - returning()) - pbSp() - commits(G.u).length;
const lead = (r) =>
  Object.entries(r.I)
    .map(([t, v]) => [+t, v])
    .sort((a, b) => b[1] - a[1]);
const RCX = 2.2; // how far one contact moves a recruit, all kinds alike
const ACT = {
  dm: [2, "Text and DM"],
  call: [5, "Phone call"],
  home: [12, "Home visit"],
  off: [18, "Official visit"],
  scout: [4, "Scout film"],
};
function track(r) {
  r.u = 1;
  if (r.I[G.u] == null) r.I[G.u] = Math.round(4 + pitchAll(G.u, r) * 0.13);
}
// by: 1 when you do it yourself. The staff gets STF of the same result.
const STF = 0.95;
function act(r, k, topic, by = 1) {
  const [h] = ACT[k];
  if (G.hrs < h) return { e: `That takes ${h} hours. You have ${G.hrs} left this week.` };
  r.wk = r.wk || {};
  if (r.wk[k]) return { e: "Already done this week." };
  if (k === "off" && r.vis) return { e: "He already took his official visit." };
  if (r.c >= 0 && r.c !== G.u && k !== "scout" && R() < 0) return {};
  track(r);
  G.hrs -= h;
  r.wk[k] = 1;
  if (k !== "scout") delete r.nof;
  // the first real contact carries the scholarship offer
  if (k !== "scout" && r.c === -1) offer(r);
  const ask1 = k === "call" && topic == null && !knows(r).length;
  let learn = 0;
  if (k === "call" && topic == null) {
    topic = pitchOf(r);
    // half the call goes on finding out what he wants
    learn = !knows(r).includes(topic);
  }
  const f = (0.72 + G.sk.rec * 0.055) * (r.c >= 0 && r.c !== G.u ? 0.55 : 1) * dl("act") * (by || STF) * RCX;
  let g = 0,
    m = "";
  if (k === "scout") {
    r.sc = (r.sc || 0) + 1;
    return {
      m:
        r.sc === 1
          ? `Film graded. You now know his priorities and a tighter rating range.`
          : `Full report in: ${r.o} overall now, ${r.q} ceiling.`,
    };
  }
  if (k === "dm") {
    g = (1.5 + R() * 2) * f;
    m = "Good back-and-forth in the DMs.";
  }
  if (k === "call") {
    const q = grade(G.u, topic, r),
      i = r.pr.indexOf(topic),
      mu = i < 0 ? 0.35 : [1.75, 1.4, 1.15][i];
    g = (1 + (q / 100) * 6) * mu * f * (q < 40 ? 0.3 : 1) * (learn ? 0.5 : 1);
    m =
      i < 0
        ? `He listened, but ${PRI[topic].toLowerCase()} is not what he is choosing on.`
        : q < 40
          ? `He cares about ${PRI[topic].toLowerCase()}, and yours did not impress him.`
          : `${PRI[topic]} landed. That is ${["his top priority", "his second priority", "on his list"][i]}.`;
    if (ask1) m = `You asked what he is choosing on. ${PRI[topic]}, he said. ${q < 40 ? "Yours did not impress him." : "You had a good answer."}`;
    r.kn = r.kn || [];
    if (i >= 0 && !r.kn.includes(topic)) r.kn.push(topic);
  }
  if (k === "home") {
    g = (6 + pitchAll(G.u, r) * 0.16) * f;
    m = "You sat at the kitchen table for two hours. The family has a feel for you now.";
  }
  if (k === "off") {
    r.vis = 1;
    const gm = myGame(),
      home = gm && gm.h === G.u;
    g = (4 + pitchAll(G.u, r) * 0.19 + (home ? 3 + G.f.st * 0.5 : 0)) * f;
    m = home
      ? "He was on the sideline for a home game and the crowd did half the work."
      : "He toured campus on a quiet weekend. A home game would have hit harder.";
  }
  g = weekG(r, g);
  r.I[G.u] = Math.round((r.I[G.u] + g) * 10) / 10;
  return { m, g };
}
// The more he has already heard from you this week, the less the next contact is worth. r.wk.g is the week's effort so far.
// However much you pile on, one recruit moves at most 14 points in a week.
function weekG(r, g) {
  r.wk = r.wk || {};
  const c = 14,
    x = r.wk.g || 0,
    f = (v) => c * (1 - Math.exp(-v / c));
  r.wk.g = Math.round((x + g) * 10) / 10;
  return f(x + g) - f(x);
}
function offer(r) {
  track(r);
  if (r.of) return;
  r.of = 1;
  r.I[G.u] = Math.round((r.I[G.u] + weekG(r, 8)) * 10) / 10;
}
// some of your serious targets wait for Signing Day; at most five of them
const waits = (r) =>
  r.c === -1 &&
  r.u &&
  r.of &&
  r.s > 2 &&
  (r.i * 37) % 100 < 45 &&
  r.I[G.u] > 30 &&
  (() => {
    const b = lead(r)[0];
    return b && r.I[G.u] > b[1] - 20;
  })();
const holdout = (r) => waits(r) && (r.hd || (G.w > 4 && G.rec.filter((x) => x.hd && waits(x)).length < 5 && (r.hd = 1)));
// The best of the others on him: [school, interest].
const rivOn = (r) => lead(r).find((x) => x[0] !== G.u);
// Lead for a five star and somebody answers: his best rival closes most of the gap in one week. Sometimes a four star too.
function rivalLate(r) {
  if (r.s < 4 || !r.u || G.w < 5 || (r.lt && G.w - r.lt[1] < 4)) return;
  const o = rivOn(r);
  if (!o || r.I[G.u] < o[1] || R() > dl("late") * (r.s === 5 ? 1 : 0.5)) return;
  const v = Math.round(Math.min(16, r.I[G.u] - o[1] + 2 + R() * 6));
  r.I[o[0]] = Math.round((o[1] + v) * 10) / 10;
  r.lt = [o[0], G.w, v];
  if (r.s === 5) news(`${T[o[0]].n} made a late push for five-star ${POS[r.p]} ${r.n}. Go and see him.`, "you");
}
// Keeps the gap to his best rival, week by week, so his card can say when you are slipping. r.gp: [gap, change this week]
function slipNote(r) {
  if (!r.u) return;
  const o = rivOn(r),
    g = Math.round((o ? o[1] : 0) - (r.I[G.u] || 0));
  r.gp = [g, r.gp ? g - r.gp[0] : 0, r.wkd || 0];
  delete r.wkd;
}
const SLW = ["playing time", "winning", "being close to home", "NIL money", "making players better", "academics", "campus life", "the national brand", "sending men to the pros", "trust in the coach"];
// Why he is slipping away, in one line, or nothing when he is not.
function whySlip(r) {
  if (r.c !== -1 || !r.u || !r.gp) return "";
  const o = rivOn(r);
  if (!o) return "";
  const [t, v] = o,
    nm = T[t].n,
    late = r.lt && r.lt[0] === t && G.w - r.lt[1] < 3;
  if (!late && (r.gp[1] < 2 || v < r.I[G.u] - 12)) return "";
  const lost = late ? `${nm} answered late and made up ${r.lt[2]} points.` : `${nm} gained ${r.gp[1]} on you last week.`,
    kn = knows(r),
    bad = kn.map((k) => [k, grade(t, k, r) - grade(G.u, k, r)]).sort((a, b) => b[1] - a[1])[0];
  if (bad && bad[0] === 3 && bad[1] > 8 && !r.nil) return `${lost} He wants NIL money and you have offered none.`;
  if (bad && bad[1] > 8) return `${lost} They beat you on ${SLW[bad[0]]}.`;
  if (!r.gp[2]) return `${lost} Nobody here talked to him last week.`;
  if (!kn.length) return `${lost} You still do not know what he wants. Ask him.`;
  return `${lost} They are working him harder than you are.`;
}
function recruitWeek() {
  const w = G.w,
    cc = G.t.map((t, i) => 0),
    nd = {};
  G.rec.forEach((r) => {
    if (r.c >= 0) cc[r.c]++;
  });
  const N = (i) =>
    nd[i] ||
    (nd[i] = (() => {
      const n = need(i);
      G.rec.forEach((r) => {
        if (r.c === i) n[r.p]--;
      });
      return n;
    })());
  const thr = Math.max(52, 97 - w * 2.7);
  G.rec.forEach((r) => {
    if (r.u && r.wk && (r.wk.g || 0) > 0) r.wkd = 1;
    r.wk = {};
    if (r.c >= 0) {
      if (r.c !== G.u) {
        if (r.u && r.of && spots() > 0 && r.I[G.u] > (r.I[r.c] || 0) + 8 && R() < 0.2) {
          news(`FLIP: ${r.s}-star ${POS[r.p]} ${r.n} leaves ${T[r.c].n}'s class for ${T[G.u].n}.`, "you");
          r.c = G.u;
          bump({ fans: 2 });
        }
        return;
      }
      if (R() < 0.012 * (G.m.integ < 50 ? 2 : 1) * (my().l > my().w ? 1.8 : 0.7) * (r.t === 3 ? 0.3 : 1)) {
        const o = lead(r).filter((x) => x[0] !== G.u)[0];
        if (o) {
          r.I[o[0]] = r.I[G.u] + 4;
          if (R() < 0.5) {
            r.c = o[0];
            r.nil = 0;
            news(`${r.n} (${r.s}-star ${POS[r.p]}) flips from ${T[G.u].n} to ${T[o[0]].n}.`, "you");
          }
        }
      }
      return;
    }
    for (const k in r.I) {
      const i = +k;
      if (i === G.u) {
        if (!r.u) r.I[i] += R() * 1.4;
        continue;
      }
      if (N(i)[r.p] < -1 || cc[i] >= 18) {
        r.I[i] -= 1;
        continue;
      }
      r.I[i] += (R() * 4.6 + 1) * (0.35 + pitchAll(i, r) / 115) * dl("rec");
    }
    rivalLate(r);
    slipNote(r);
    const L = lead(r);
    if (!L.length) return;
    if (holdout(r)) return;
    const [a, b] = L;
    if (a[1] >= thr && a[1] - (b ? b[1] : 0) >= (w > 10 ? 2 : 5) && R() < 0.45) {
      if (a[0] === G.u) {
        if (!r.of || spots() <= 0) return;
        r.c = G.u;
        news(`COMMIT: ${r.s}-star ${POS[r.p]} ${r.n} of ${r.tw}, ${r.h} picks ${T[G.u].n}.`, "you");
        G.xp += r.s * 8;
        lvl();
        bump({ fans: r.s > 3 ? 1.5 : 0.4 });
      } else {
        if (N(a[0])[r.p] < 0 && R() < 0.6) return;
        r.c = a[0];
        cc[a[0]]++;
        N(a[0])[r.p]--;
        if (r.s === 5) news(`Five-star ${POS[r.p]} ${r.n} commits to ${T[a[0]].n}.`);
        if (r.u) news(`${r.n} (${r.s}-star ${POS[r.p]}) on your board commits to ${T[a[0]].n}.`, "lost");
      }
    }
  });
}
function bestTopic(r) {
  let b = 0,
    bv = -1;
  (r.sc || r.kn ? r.pr : [0, 1, 4, 7]).forEach((k) => {
    const i = r.pr.indexOf(k),
      v = grade(G.u, k, r) * (r.sc ? [1.75, 1.4, 1.15][i] : 1);
    if (v > bv) {
      bv = v;
      b = k;
    }
  });
  return b;
}
// The staff spends the week's hours across the board: offers first, one campus visit at most, a little film, then calls and texts,
// and nobody gets more than two of those. Returns what it did, best targets first: [{r recruit, from, to interest, hrs, what}].
function staffWork() {
  // Never let the board run dry: a recruit who picked somebody else is replaced by one still within reach.
  const want = Math.min(14, Math.max(6, spots() + 3)) - G.rec.filter((r) => r.u && r.c === -1).length;
  if (want > 0) fillBoard(want);
  const at = (r) => Math.round(r.I[G.u] || 0),
    gapTo = (r) => {
      const o = lead(r).filter((x) => x[0] !== G.u)[0];
      return (o ? o[1] : 0) - (r.I[G.u] || 0);
    },
    // a man well in hand can wait a week
    v = (r) => r.s * 9 + r.q * 0.4 - Math.max(0, gapTo(r)) * 0.7 - (gapTo(r) < -12 ? 20 : 0),
    B = G.rec.filter((r) => r.u && r.c === -1).sort((a, b) => v(b) - v(a)),
    did = new Map(),
    log = (r, t, h, from) => {
      const x = did.get(r) || { r, from, hrs: 0, w: [] };
      x.hrs += h;
      x.w.push(t);
      did.set(r, x);
    },
    go = (r, k, t, x) => {
      if ((did.get(r) || { w: [] }).w.filter((q) => q !== "offer").length > 1) return;
      const from = at(r),
        z = act(r, k, x, 0);
      if (!z.e) log(r, t, ACT[k][0], from);
    };
  B.forEach((r) => {
    if (!r.of && spots() > -6) {
      const from = at(r);
      offer(r);
      log(r, "offer", 0, from);
    }
  });
  const gm = myGame(),
    home = gm && gm.h === G.u;
  if (home || G.w > 6) {
    const r = B.find((r) => !r.vis && r.I[G.u] > 22 && gapTo(r) < 34);
    if (r) go(r, "off", "campus visit");
  }
  let f = 0;
  B.slice(0, 6).forEach((r) => {
    if (!r.sc && f < 2 && G.hrs >= 4) {
      go(r, "scout", "film");
      f++;
    }
  });
  // the ones within reach come first, call and texts together; long shots get what is left
  const near = B.filter((r) => gapTo(r) < 26),
    far = B.filter((r) => !near.includes(r));
  [...near, ...far].forEach((r) => {
    if (G.hrs >= 5) go(r, "call", "call", bestTopic(r));
    if (G.hrs >= 2) go(r, "dm", "texts");
  });
  B.slice(0, 3).forEach((r) => {
    if (G.hrs >= 12) go(r, "home", "home visit");
  });
  return B.filter((r) => did.has(r)).map((r) => {
    const x = did.get(r);
    return { r, from: x.from, to: at(r), hrs: x.hrs, what: x.w.join(", ") };
  });
}
function fillBoard(max = 10) {
  const n = need(G.u);
  commits(G.u).forEach((r) => n[r.p]--);
  G.rec.forEach((r) => {
    if (r.u && r.c === -1) n[r.p] -= 0.5;
  });
  let c = 0;
  const L = G.rec
    .filter((r) => !r.u && r.c === -1)
    .map((r) => {
      const o = lead(r)[0];
      return {
        r,
        v:
          r.q * 0.55 +
          r.o * 0.35 +
          pitchAll(G.u, r) * 0.32 -
          // early on aim high; the closer Signing Day gets, the more a big lead elsewhere rules a man out
          (o ? o[1] : 0) * 0.25 -
          Math.max(0, (o ? o[1] : 0) - (r.I[G.u] || 0) - 6) * (0.4 + G.w * 0.07) -
          Math.max(0, (r.s === 5 ? 88 : r.s === 4 ? 74 : r.s === 3 ? 46 : 20) - my().p) * 0.9,
      };
    })
    .sort((a, b) => b.v - a.v);
  for (const { r } of L) {
    if (c >= max) break;
    if (n[r.p] > 0) {
      n[r.p] -= 0.5;
      track(r);
      c++;
    }
  }
  return c;
}
function signingDay() {
  const nd = G.t.map((t, i) => need(i));
  const cc = G.t.map(() => 0);
  G.rec.forEach((r) => {
    if (r.c >= 0) {
      nd[r.c][r.p]--;
      cc[r.c]++;
    }
  });
  const late = [];
  G.rec.forEach((r) => {
    if (r.c >= 0) return;
    const L = lead(r);
    for (const [i, v] of L) {
      if (i === G.u) {
        if ((r.of || G.moved) && spots() > 0 && v > 38) {
          r.c = i;
          late.push(r);
          break;
        }
        continue;
      }
      if (nd[i][r.p] > -1 && cc[i] < 20) {
        r.c = i;
        break;
      }
    }
    if (r.c < 0 && r.s > 1) {
      const o = shuf(G.t.map((t, i) => i))
        .filter((i) => !isMe(i) && nd[i][r.p] > 0)
        .sort((a, b) => Math.abs(G.t[a].p - (r.q - 45) * 1.7) - Math.abs(G.t[b].p - (r.q - 45) * 1.7))[0];
      if (o != null) r.c = o;
    }
    if (r.c >= 0) {
      nd[r.c][r.p]--;
      cc[r.c]++;
    }
  });
  G.cls = G.t
    .map((t, i) => {
      const c = commits(i)
        .map((r) => [0, 0, 4, 10, 24, 48][r.s] + (r.q - 70) * 0.35)
        .sort((a, b) => b - a);
      return { t: i, v: sum(c.slice(0, 10)), n: c.length };
    })
    .sort((a, b) => b.v - a.v);
  G.late = late.map((r) => r.i);
  const k = G.cls.findIndex((x) => x.t === G.u) + 1;
  G.clsRk = k;
  news(`Signing Day: ${T[G.u].n} finishes with the No. ${k} class.`, "you");
  bump({ fans: k <= 10 ? 6 : k <= 30 ? 2 : 0, boost: k <= 15 ? 4 : 0 });
  G.xp += Math.max(0, 120 - k * 2);
  lvl();
  dirAdd("sg", commits(G.u).length);
  dirAdd("cr", k);
}

/* Signing Day hats: undecided targets make their pick live */
function setHats() {
  const L = G.rec
    .filter((r) => {
      if (r.c !== -1 || !r.u || !r.of) return false;
      const b = lead(r).find((x) => x[0] !== G.u);
      return b && r.I[G.u] > b[1] - 22;
    })
    .sort((a, b) => b.s - a.s || b.q - a.q)
    .slice(0, Math.min(5, Math.max(0, spots())));
  G.sd = L.length ? { r: L.map((r) => r.i), d: {} } : null;
}
const hatP = (r, x = 0) => {
  const b = lead(r).find((q) => q[0] !== G.u);
  const g = (r.I[G.u] || 0) - (b ? b[1] : 20);
  return cl(1 / (1 + Math.exp(-(9 * Math.tanh(g / 28) - 3 + x) / 8.5)), 0.05, 0.9);
};
const HAT = { call: () => 3 + G.sk.rec * 0.7, prom: () => 9, nil: () => 10, sit: () => 0 };
function hat(id, k) {
  const S = G.sd,
    r = G.rec.find((x) => x.i === id);
  if (!S || S.d[id]) return;
  if (k === "nil") {
    const v = Math.round((ask(r) * 1.4) / 5) * 5;
    if (v - (r.nil || 0) > nilFree()) return "The collective cannot cover that.";
    r.nil = v;
  }
  const o = lead(r).find((q) => q[0] !== G.u),
    won = k !== "walk" && spots() > 0 && R() < hatP(r, HAT[k]());
  if (won) {
    r.c = G.u;
    if (k === "prom") r.prm = 1;
    news(`Signing Day: ${r.s}-star ${POS[r.p]} ${r.n} picks up the ${T[G.u].n} hat.`, "you");
    G.xp += r.s * 8;
    lvl();
    bump({ fans: r.s > 3 ? 2 : 0.5 });
  } else {
    r.nil = 0;
    r.c = o ? o[0] : -1;
  }
  S.d[id] = won ? 1 : 2;
  if (S.r.every((i) => S.d[i])) {
    S.done = 1;
    signingDay();
  }
}

/* ---------- offseason ---------- */
const STG = [
  "Season review",
  "Coaching carousel",
  "Signing Day",
  "Departures",
  "Transfer portal",
  "Realignment",
  "Spring practice",
];
const hs = (p) => {
  const s = p.st || Array(14).fill(0);
  return p.p === 0
    ? s[2] * 0.02 + s[3] * 1.7 - s[4] * 1.6 + s[6] * 0.03 + s[7] * 2.4
    : p.p === 1
      ? s[6] * 0.043 + s[7] * 1.7 + s[9] * 0.03
      : p.p < 4
        ? s[9] * 0.047 + s[10] * 2
        : s[12] * 3.6 + s[13] * 5 + s[11] * 0.17;
};
function endSeason() {
  G.ph = "off";
  G.os = 0;
  G.sgn = null;
  const x = my();
  [
    G.nc,
    ...G.t
      .map((t, i) => i)
      .filter((i) => i !== G.nc)
      .sort((a, b) => G.t[a].rk - G.t[b].rk),
  ].forEach((i, k) => {
    G.t[i].rk = k + 1;
    if (k < 25) G.poll[k] = i;
  });
  const all = [];
  G.t.forEach((t, i) => {
    const b = (75 - Math.min(75, t.rk)) * 0.32;
    t.r.forEach((p) => {
      if (p.st) all.push({ p, t: i, v: hs(p) + b + (p.o - 80) * 0.25 });
    });
  });
  all.sort((a, b) => b.v - a.v);
  const mini = (e) => ({ n: e.p.n, p: e.p.p, y: e.p.y, t: e.t, i: e.p.i, st: e.p.st });
  G.aw = {
    h: all.slice(0, 5).map(mini),
    d: mini(all.filter((e) => e.p.p > 4).sort((a, b) => hs(b.p) - hs(a.p))[0]),
    f: mini(all.filter((e) => e.p.y === 0)[0]),
  };
  news(`${G.aw.h[0].n} of ${T[G.aw.h[0].t].n} is the Player of the Year.`, G.aw.h[0].t === G.u ? "you" : "");
  if (G.aw.h[0].t === G.u) bump({ fans: 6, boost: 4 });
  G.aw.aa = PA.slice(0, 9)
    .flatMap((p) => all.filter((e) => e.p.p === p).slice(0, [1, 2, 2, 1, 5, 4, 3, 2, 2][p]))
    .map(mini);
  if (!G.aw.aa.some((a) => a.p === 4)) {
    const ol = [];
    G.t.forEach((t, i) =>
      t.r.forEach((p) => {
        if (p.p === 4) ol.push({ p, t: i, v: p.o });
      }),
    );
    G.aw.aa.push(
      ...ol
        .sort((a, b) => b.v - a.v)
        .slice(0, 5)
        .map(mini),
    );
  }
  G.t.forEach((t, i) => {
    const pf = 98 - (t.rk - 1) * 0.53;
    t.p = +cl(t.p + cl((pf - t.p) * 0.09, -2.4, 2.6) + (T[i].p - t.p) * 0.02, 15, 99.5).toFixed(1);
    const c = G.co[t.hc];
    if (c && !c.me) {
      c.w += t.w;
      c.l += t.l;
    }
    [t.hc, t.oc, t.dc].forEach((j) => {
      const c = G.co[j];
      if (c) {
        c.yr++;
        c.age++;
        if (isMe(i) && !c.me) staffYear(c);
        if (!c.me)
          ["off", "def", "rec", "dev"].forEach((k) => {
            if (c[k] > 50) c[k] = cl(c[k] + ri(-1, 2), 40, 97);
          });
      }
    });
  });
  const post = [14, 15, 16, 17, 18].flatMap((w) => G.s[w]).filter((g) => g.h === G.u || g.a === G.u);
  const ch = G.cf[x.c].ch === G.u,
    cfp = G.cfp.includes(G.u);
  const d = (x.w - G.goal) * (x.w < G.goal ? 5 : 3) + (x.w < G.goal ? 0 : 3) + (ch ? 3 : 0) + (cfp ? 3 : 0);
  bump({ ad: d * (d < 0 ? dl("ad") * (dirIs("clean") ? 0.7 : 1) : 1) });
  G.con.y--;
  const note =
    G.nc === G.u
      ? "National champions"
      : ch && cfp
        ? "Conference champions, playoff"
        : cfp
          ? "Playoff"
          : ch
            ? "Conference champions"
            : post.some((g) => g.k === "b")
              ? (win(post.find((g) => g.k === "b")) === G.u ? "Won " : "Lost ") + post.find((g) => g.k === "b").nm
              : banned(G.u)
                ? "Banned from the postseason"
                : "No postseason";
  G.hist.unshift({ y: G.y, t: G.u, w: x.w, l: x.l, rk: x.rk, c: G.cf[x.c].ab, note, goal: G.goal });
  G.fired = G.m.ad < 18 || (G.con.y <= 0 && G.m.ad < 36);
  if (!G.fired && G.m.ad > 66 && G.con.y <= 3) {
    G.con.y = 5;
    G.con.s = +Math.max(G.con.s * 1.2, salary(G.u) * 1.1).toFixed(1);
    news(`${T[G.u].n} extends ${me().n}: five years at $${G.con.s}M a season.`, "you");
  } else if (G.con.y <= 0) {
    G.con.y = 2;
  }
  G.cashIn = income();
  G.cash = +(G.cash + G.cashIn).toFixed(1);
  yearBooks();
  G.port = null;
  G.risk = null;
  G.dr = null;
}
const staffCost = () => [my().oc, my().dc].reduce((s, i) => s + (G.co[i] ? coachSal(G.co[i]) : 0), 0),
  coachSal = (c) =>
    +(Math.exp(((c.role === "DC" ? c.def : c.off) * 0.7 + c.rec * 0.3 - 55) * 0.072) * 0.32 * (1 + (c.rz || 0))).toFixed(1);
const income = () => +sum(incParts().map((x) => x[1])).toFixed(1);
function nextStage() {
  const s = G.os;
  if (s === 0) {
    carousel();
    G.os = 1;
    return;
  }
  if (s === 1) {
    if (G.fired) return "You need to take a new job first.";
    if (!G.moved) staffQuiet();
    closeCarousel();
    G.os = 2;
    setHats();
    if (!G.sd) signingDay();
    return;
  }
  if (s === 2) {
    if (G.sd && !G.sd.done) return "Recruits are still at the table.";
    G.sd = null;
    depart();
    G.os = 3;
    return;
  }
  if (s === 3) {
    if (G.rules.portal) {
      openPortal();
      G.os = 4;
      return;
    }
    addSignees();
    goRealign();
    return;
  }
  if (s === 4) {
    while (G.pround < 3) portalRound();
    endPortal();
    goRealign();
    return;
  }
  if (s === 5) {
    if (G.inv && !G.inv.done) return "The conference invitation needs an answer.";
    if (G.vote && !G.vote.done) return "Your league is waiting on your vote.";
    develop();
    G.os = 6;
    return;
  }
  if (s === 6) {
    G.y++;
    G.lobby = -1;
    walkOns();
    startSeason();
    return;
  }
}
// Short at a position when the season starts: a walk-on earns a jersey. One spare man behind the starters, no spare kicker.
function walkOns() {
  const L = [];
  START.forEach((n, p) => {
    let k = n + (p === 9 ? 0 : 1) - my().r.filter((x) => x.p === p).length;
    while (k-- > 0 && my().r.length < 60) {
      const w = mkP(p, ri(0, 2), 54 + gs() * 3, 62 + gs() * 5, null, 1);
      my().r.push(w);
      L.push(w);
    }
  });
  if (L.length) news(`${plural(L.length, "walk-on")} made the team: ${L.map((w) => `${w.n} (${POS[w.p]})`).join(", ")}.`, "you");
}
/* carousel */
function carousel() {
  const open = [];
  G.t.forEach((t, i) => {
    if (i === G.u) return;
    const c = G.co[t.hc];
    if (!c) return open.push(i);
    const ew = 2 + t.p / 12.5,
      d = ew - t.w;
    if (c.age > 69 && R() < 0.4) {
      news(`${c.n} retires after leading ${T[i].n}.`);
      c.t = -1;
      c.role = "Retired";
      t.hc = -1;
      open.push(i);
    } else if (d > 2.6 && c.yr > 1 && R() < 0.22 * (d - 1.6)) {
      news(`${T[i].n} fires head coach ${c.n} after going ${rec(t)}.`);
      c.t = -1;
      c.role = "Free agent";
      t.hc = -1;
      open.push(i);
    }
  });
  G.open = open;
  const x = my(),
    rep =
      x.p * 0.55 +
      G.m.ad * 0.16 +
      (x.w - G.goal) * 3.4 +
      G.car.nt * 7 +
      G.car.ct * 2.5 +
      (x.rk < 13 ? 10 : x.rk < 26 ? 5 : 0) +
      12;
  G.rep = rep;
  let o = open
    .filter((i) => G.t[i].p <= rep + R() * 8 && (G.fired ? G.t[i].p < x.p + 4 : G.t[i].p > x.p - 7))
    .sort((a, b) => G.t[b].p - G.t[a].p)
    .slice(0, 3);
  if (G.fired) {
    const more = G.t
      .map((t, i) => i)
      .filter((i) => i !== G.u && !open.includes(i) && G.t[i].p < x.p - 8)
      .sort((a, b) => G.t[b].p - G.t[a].p);
    while (o.length < 3 && more.length) o.push(more.splice(ri(0, Math.min(10, more.length - 1)), 1)[0]);
    for (const i of G.t
      .map((t, i) => i)
      .filter((i) => i !== G.u && !o.includes(i))
      .sort((a, b) => G.t[a].p - G.t[b].p)) {
      if (o.length >= 3) break;
      o.push(i);
    }
    news(`${T[G.u].n} fires ${me().n}.`, "you");
  }
  G.offers = o.map((i) => ({ t: i, s: +(salary(i) * (1 + R() * 0.25)).toFixed(1), y: ri(4, 6) }));
}
function takeJob(k) {
  const o = G.offers[k],
    old = G.u,
    x = G.t[o.t];
  const c = G.co[x.hc];
  if (c) {
    c.t = -1;
    c.role = "Free agent";
  }
  my().r.forEach((p) => {
    delete p.nil;
    delete p.x;
    delete p.red;
    delete p.prm;
  });
  G.rec.forEach((r) => {
    if (r.c === old && R() < 0.22) r.c = o.t;
    delete r.u;
    delete r.of;
    delete r.nil;
  });
  const uo = G.open.filter((i) => i !== o.t);
  G.t[old].hc = -1;
  G.u = o.t;
  me().t = -1;
  appoint(me(), o.t, "HC");
  G.open = [...uo, old];
  G.con = { y: o.y, s: o.s };
  initProgram();
  G.car.tm.push({ t: G.u, y: G.y + 1, w: 0, l: 0 });
  G.fired = false;
  G.offers = [];
  G.moved = 1;
  G.dir = null;
  G.terms = null;
  G.due = null;
  G.asst = null;
  if (G.cs && G.cs.st !== "done") {
    G.m.integ = 60;
    news(`The NCAA file on ${T[old].n} stays there. Your new compliance director has read it anyway.`, "you");
  }
  G.cs = null;
  G.prom = [];
  G.later = [];
  G.lobby = -1;
  G.rv = {};
  G.cap = [];
  RC = {};
  news(`${me().n} leaves ${T[old].n} for ${T[o.t].n}.`, "you");
}
function closeCarousel() {
  G.left = [];
  staffLeave();
  let q = [...G.open].sort((a, b) => G.t[b].p - G.t[a].p),
    n = 0;
  while (q.length && n++ < 160) {
    const i = q.shift(),
      p = G.t[i].p;
    if (G.t[i].hc >= 0) continue;
    const cd = [];
    Object.values(G.co).forEach((c) => {
      if (c.me || c.role === "Retired") return;
      const tp = c.t >= 0 ? G.t[c.t].p : 0;
      if (c.role === "HC" && c.t >= 0) {
        if (tp < p - 13 && G.t[c.t].w >= 8 && c.yr > 1) cd.push([c, (c.off + c.def + c.rec) / 3 + G.t[c.t].w * 2.2 + tp * 0.12]);
      } else if ((c.role === "OC" || c.role === "DC") && c.t >= 0 && c.t !== G.u) {
        if (tp >= p - 8 && c.age > 32)
          cd.push([
            c,
            (c.role === "OC" ? c.off : c.def) * 0.6 +
              c.rec * 0.3 +
              G.t[c.t].w * 1.5 +
              (p > 80 ? -22 : 0) +
              (c.hold === G.y ? -30 : 0) +
              (c.up === G.y ? 14 : 0),
          ]);
      } else if (c.role === "Free agent") cd.push([c, (c.off + c.def + c.rec) / 3 + 4]);
    });
    let c;
    if (cd.length) {
      cd.forEach((x) => (x[1] += gs() * 7));
      cd.sort((a, b) => b[1] - a[1]);
      c = cd[0][0];
    } else c = mkC("HC", cq(p));
    const from = c.t,
      was = c.role;
    if (was === "OC" || was === "DC") {
      const boss = G.co[G.t[from].hc];
      if (boss && c.par !== 0) c.par = boss.i;
      const o = c.off,
        d = c.def;
      if (was === "OC") c.def = Math.round(c.off * 0.78);
      else c.off = Math.round(c.def * 0.78);
    }
    if (p > 70 || was === "HC") news(`${T[i].n} hires ${c.n}${from >= 0 ? ` from ${T[from].n}` : ""}.`);
    appoint(c, i, "HC");
    if (was === "HC" && from >= 0) (q.push(from), q.sort((a, b) => G.t[b].p - G.t[a].p));
  }
  G.t.forEach((t, i) => {
    if (t.hc < 0) appoint(mkC("HC", cq(t.p)), i, "HC");
    if (i === G.u) return;
    ["oc", "dc"].forEach((k) => {
      if (t[k] >= 0 && R() < 0.07 && G.co[t[k]].age > 62) {
        G.co[t[k]].role = "Retired";
        G.co[t[k]].t = -1;
        t[k] = -1;
      }
      if (t[k] < 0) appoint(mkC(k.toUpperCase(), cq(t.p)), i, k.toUpperCase());
    });
  });
  const keep = new Set();
  Object.values(G.co).forEach((c) => {
    let p = c.par;
    if (c.t >= 0 || c.me)
      while (p >= 0 && G.co[p] && !keep.has(p)) {
        keep.add(p);
        p = G.co[p].par;
      }
  });
  Object.values(G.co).forEach((c) => {
    if (
      c.t < 0 &&
      !keep.has(c.i) &&
      !c.me &&
      !c.as &&
      (c.role === "Retired" || c.role === "OC" || c.role === "DC" || R() < 0.4) &&
      !(c.par === 0)
    )
      delete G.co[c.i];
  });
  G.cand = null;
  RC = {};
}
function candidates() {
  if (!G.cand) {
    const p = my().p;
    const L = [];
    ["OC", "DC"].forEach((r) => {
      const xs = Object.values(G.co)
        .filter((c) => c.role === r && c.t >= 0 && c.t !== G.u && G.t[c.t].p < p - 4)
        .sort((a, b) => (r === "OC" ? b.off - a.off : b.def - a.def))
        .slice(0, 14);
      shuf(xs)
        .slice(0, 3)
        .forEach((c) => L.push(c.i));
      for (let k = 0; k < 2; k++) {
        const c = mkC(r, cq(p) + ri(-6, 5));
        L.push(c.i);
      }
    });
    G.cand = L;
  }
  return G.cand.map((i) => G.co[i]).filter((c) => c && c.t !== G.u);
}
function hire(id) {
  const c = G.co[id],
    r = c.role,
    k = r.toLowerCase(),
    s = coachSal(c);
  if (G.cash < s) return "Not enough department cash for that salary.";
  const o = G.co[my()[k]];
  if (o) {
    o.t = -1;
    delete G.co[o.i];
    if (kids(o.i).length) G.co[o.i] = o;
    my()[k] = -1;
  }
  const from = c.t;
  G.cash = +(G.cash - s).toFixed(1);
  appoint(c, G.u, r);
  if (from >= 0) appoint(mkC(r, cq(G.t[from].p)), from, r);
  RC = {};
  news(`${T[G.u].n} hires ${c.n} as ${r === "OC" ? "offensive" : "defensive"} coordinator.`, "you");
}
/* departures */
function depart() {
  const pool = [],
    broke = new Set(
      my()
        .r.filter((p) => p.prm && (p.gp || 0) < 5 && !p.inj && !p.sus && depth(G.u, p.p).indexOf(p) >= START[p.p])
        .map((p) => p.i),
    );
  G.t.forEach((t, i) => {
    t.df = 0;
    t.r.forEach((p) => {
      if ((p.y === 3 && !p.red && p.o >= 79) || (p.y === 2 && p.o >= 86 && R() < (p.t === 3 ? 0.35 : 0.68)))
        pool.push({ p, t: i, v: p.o + gs() * 2 + (p.p === 0 ? 3 : p.p === 9 ? -14 : 0) });
    });
  });
  pool.sort((a, b) => b.v - a.v);
  const dr = pool.slice(0, 224),
    ids = new Set(dr.map((d) => d.p.i));
  G.dr = [];
  dr.forEach((d, k) => {
    G.t[d.t].df++;
    if (d.t === G.u || k < 10) G.dr.push({ n: d.p.n, p: d.p.p, t: d.t, k: k + 1, rd: Math.floor(k / 32) + 1 });
  });
  G.car.dr += my().df;
  dirAdd("dr", my().df);
  G.gone = [];
  G.t.forEach((t, i) => {
    t.r = t.r.filter((p) => {
      if (ids.has(p.i) || (p.y === 3 && !p.red)) {
        if (isMe(i)) G.gone.push({ n: p.n, p: p.p, o: p.o, i: p.i });
        return false;
      }
      return true;
    });
    t.r.forEach((p) => {
      if (p.red) {
        p.red = 0;
        delete p.red;
        p.rs = 1;
      } else p.y++;
      delete p.inj;
      delete p.sus;
    });
  });
  RC = {};
  if (my().df) news(`${plural(my().df, T[G.u].n + " player")} drafted.`, "you");
  if (!G.rules.portal)
    my().r.forEach((p) => {
      if (broke.has(p.i)) p.m = cl(p.m - 25, 5, 99);
      delete p.prm;
    });
  G.risk = [];
  if (G.rules.portal)
    my().r.forEach((p) => {
      const d = depth(G.u, p.p).indexOf(p),
        bench = d >= START[p.p];
      let k = 0.03,
        why = "";
      if (bench && p.y >= 1 && p.o > 64 + my().p * 0.12) {
        k += 0.2;
        why = "He thinks he should be starting somewhere.";
      }
      if (p.m < 50) {
        k += 0.25;
        why = why || "He has not been happy here for a while.";
      }
      if (G.rules.nil && mv(p.o, p.q, p.p) > (p.nil || 0) * 1.7 + 60) {
        k += 0.24;
        why = why || "Another collective is telling him he is underpaid.";
      }
      if (G.moved && p.o > 70) {
        k += 0.05;
        why = why || "He signed to play for the last staff.";
      }
      if (my().p < 60 && p.o > 79) {
        k += 0.2;
        why = why || "Bigger programs have been in his ear.";
      }
      if (broke.has(p.i)) {
        k = 1;
        why = "You promised him a starting job and it did not happen.";
      }
      delete p.prm;
      k *= (p.t === 3 ? 0.25 : p.t === 4 ? 1.35 : 1) * (broke.has(p.i) ? 1 : dl("out"));
      k *= G.m.room > 75 ? 0.75 : G.m.room < 45 ? 1.35 : 1;
      if (R() < k)
        G.risk.push({
          i: p.i,
          why: why || (p.t === 9 ? "He wants to be closer to home." : "He is curious what else is out there."),
          a: Math.round((mv(p.o, p.q, p.p) * (1 + R() * 0.25) * dl("ask")) / 5) * 5,
        });
    });
  G.moved = 0;
  G.risk = G.risk.sort((a, b) => P(b.i).o - P(a.i).o).slice(0, 11);
  if (G.rules.portal) keepStaff();
}
const P = (id) => my().r.find((p) => p.i === id);
function retain(k, how) {
  const x = G.risk[k],
    p = P(x.i);
  if (x.r) return;
  if (how === "pay") {
    const d = x.a - (p.nil || 0);
    if (d > nilFree()) return "Your collective does not have that much left.";
    p.nil = Math.max(p.nil || 0, x.a);
    p.m = cl(p.m + 15, 0, 99);
    x.r = "stay";
    x.t = `Signed for ${money(x.a)}. He stays.`;
  }
  if (how === "prom") {
    if (R() < 0.86) {
      p.prm = 1;
      p.x = 1;
      p.m = 80;
      x.r = "stay";
      x.t = "He is back, and he expects to start. Break that and he is gone.";
    } else {
      x.r = "go";
      x.t = "He has heard that one before. He is in the portal.";
    }
  }
  if (how === "sell") {
    const c = 0.24 + G.sk.rec * 0.03 + G.m.room * 0.0035 + (p.t === 3 ? 0.25 : 0) - (G.rules.nil && p.t === 4 ? 0.2 : 0);
    if (R() < c) {
      p.m = cl(p.m + 10, 0, 99);
      x.r = "stay";
      x.t = "An hour in your office and he pulled his name back.";
    } else {
      x.r = "go";
      x.t = "He was polite about it. He is in the portal.";
    }
  }
  if (how === "go") {
    x.r = "go";
    x.t = "You shook hands. He is in the portal.";
  }
}
/* portal */
function addSignees() {
  const y = {};
  G.rec.forEach((r) => {
    if (r.c < 0) return;
    const p = { i: r.i, n: r.n, p: r.p, y: 0, o: r.o, q: r.q, a: r.a, t: r.t, h: r.h, s: r.s, m: Math.round(cl(75 + MOODT[r.t] * 0.6 + (r.t === 9 ? (r.h === T[r.c].st ? 5 : -7) : 0) + gs() * 4, 55, 92)) };
    if (r.c === G.u && r.nil) p.nil = r.nil;
    if (r.c === G.u && r.prm) {
      p.prm = 1;
      p.x = 1;
    }
    G.t[r.c].r.push(p);
  });
  G.sgn = commits(G.u).map((r) => ({ i: r.i, n: r.n, p: r.p, s: r.s, o: r.o, q: r.q }));
  G.rec = [];
  RC = {};
}
function openPortal() {
  const E = [];
  keepRest();
  (G.risk || []).forEach((x) => {
    if (x.r !== "stay") {
      const p = P(x.i);
      if (p) {
        my().r = my().r.filter((q) => q !== p);
        E.push({ p, f: G.u });
      }
    }
  });
  addSignees();
  G.t.forEach((t, i) => {
    if (isMe(i)) return;
    const nw = G.co[t.hc] && G.co[t.hc].yr === 0;
    const out = [];
    PA.forEach((ps) =>
      depth(i, ps).forEach((p, d) => {
        if (p.y === 0) return;
        let k =
          0.025 +
          (d >= START[ps] ? 0.13 + (p.o > 60 + t.p * 0.2 ? 0.1 : 0) : 0) +
          (t.p < 62 && p.o > 76 ? 0.22 : 0) +
          (nw ? 0.07 : 0);
        if (R() < k) out.push(p);
      }),
    );
    out.slice(0, 9).forEach((p) => E.push({ p, f: i }));
    const s = new Set(out.slice(0, 9));
    t.r = t.r.filter((p) => !s.has(p));
  });
  G.port = E.map(({ p, f }) => {
    delete p.x;
    delete p.prm;
    const pool = PRI.map((x, i) => i).filter((i) => i !== 3 || G.rules.nil);
    const pr = [];
    while (pr.length < 3) {
      const x = wpick(pool, (i) => (i === 0 ? 4 : i === 3 ? 3 : i === 1 ? 2 : i === 2 && p.t === 9 ? 6 : 1));
      if (!pr.includes(x)) pr.push(x);
    }
    return { p, f, pr, a: Math.round((mv(p.o, p.q, p.p) * (0.9 + R() * 0.35) * dl("ask")) / 5) * 5, u: 0, riv: 0 };
  }).sort((a, b) => b.p.o - a.p.o);
  G.port.forEach((x) => rivals(x));
  G.pround = 0;
  G.phr = 50 + G.sk.rec * 4;
  RC = {};
  news(`The portal is open: ${plural(G.port.length, "player")} available.`);
}
const pp = (x) => ({ p: x.p.p, o: x.p.o, h: x.p.h, pr: x.pr, i: x.p.i, q: x.p.q, t: x.p.t, of: x.of, nil: x.of });
function gradeP(k, x) {
  return k === 3 && G.rules.nil ? (x.of ? cl((x.of / x.a) * 80, 8, 120) : 10) : grade(G.u, k, pp(x));
}
const pScore = (x) =>
  gradeP(x.pr[0], x) * 0.5 +
  gradeP(x.pr[1], x) * 0.3 +
  gradeP(x.pr[2], x) * 0.2 +
  x.u -
  Math.max(0, (x.p.o - 60) * 2.1 - my().p) * 0.55 -
  (x.f === G.u ? 22 : 0) +
  // money helps with everybody, and more with the ones who came for it
  (G.rules.nil && !x.pr.includes(3) ? [-4, 0, 3, 6][nilLvl(x.of, x.a)] : 0);
function rivals(x) {
  const tg = cl((x.p.o - 57) * 3.1, 25, 97);
  let b = -1,
    bv = -99;
  for (let k = 0; k < 9; k++) {
    const i = ri(0, G.t.length - 1);
    if (i === G.u || i === x.f || G.t[i].r.length > 54) continue;
    const v = 78 - Math.abs(G.t[i].p - tg) * 0.7 + need(i)[x.p.p] * 4 + gs() * 6;
    if (v > bv) {
      bv = v;
      b = i;
    }
  }
  x.rt = b;
  x.riv = Math.round(cl(bv + dl("port"), 30, 94));
}
function pAct(x, k, topic) {
  const h = { talk: 9, visit: 16 }[k];
  if (G.phr < h) return { e: `That takes ${h} hours. You have ${G.phr} left this round.` };
  x.wk = x.wk || {};
  if (x.wk[k]) return { e: "Already done this round." };
  G.phr -= h;
  x.wk[k] = 1;
  x.on = 1;
  delete x.nof;
  const f = 0.75 + G.sk.rec * 0.05;
  if (k === "talk") {
    const i = x.pr.indexOf(topic),
      g = (i < 0 ? 1.5 : [9, 7, 5][i]) * (gradeP(topic, x) / 75) * f;
    x.u += g;
    x.kn = 1;
    return {
      m: i < 0 ? "He heard you out. That is not what he is leaving for." : "That is exactly what he wanted to hear about.",
      g,
    };
  }
  const g = (6 + R() * 5) * f;
  x.u += g;
  return { m: "He spent a day on campus with your staff and your players.", g };
}
function portalRound() {
  const res = [];
  G.pround++;
  G.port.forEach((x) => {
    if (x.to != null) return;
    const chance = [0, 0.38, 0.6, 1][G.pround];
    if (!x.on && R() > chance) return;
    if (x.on && G.pround < 3 && R() > chance + 0.05) return;
    const mine = x.on ? pScore(x) + gs() * 5 : -99;
    if (
      mine > x.riv &&
      my().r.length < 62 - pbSp() &&
      G.port.filter((q) => q.to === G.u).length < LIM.port &&
      (!x.of || nilFree() >= 0)
    ) {
      x.to = G.u;
      const p = x.p;
      p.m = 78;
      p.nil = x.of || 0;
      p.y = Math.min(3, p.y);
      my().r.push(p);
      res.push(x);
      news(`Portal win: ${p.n}, ${POS[p.p]} from ${T[x.f].n}, transfers to ${T[G.u].n}.`, "you");
      bump({ fans: p.o > 84 ? 2 : 0.5 });
      G.xp += 15;
    } else if (x.rt >= 0) {
      x.to = x.rt;
      G.t[x.rt].r.push(x.p);
      if (x.on) news(`${x.p.n} (${POS[x.p.p]}) picks ${T[x.rt].n} out of the portal.`, "lost");
    } else {
      x.to = x.f === G.u ? -1 : x.f;
      if (x.f !== G.u) G.t[x.f].r.push(x.p);
    }
  });
  G.port.forEach((x) => {
    x.wk = {};
    if (x.to == null && R() < 0.5) rivals(x);
  });
  lvl();
  G.phr = 50 + G.sk.rec * 4;
  RC = {};
}
function endPortal() {
  dirAdd("pt", G.port.filter((x) => x.to === G.u).length);
  G.pin = G.port.filter((x) => x.to === G.u).map((x) => ({ n: x.p.n, p: x.p.p, o: x.p.o, f: x.f }));
  G.pout = G.port.filter((x) => x.f === G.u).map((x) => ({ n: x.p.n, p: x.p.p, o: x.p.o, to: x.to }));
  G.port = null;
}
/* realignment */
const cval = (ci) => {
  const m = mem(ci);
  return m.length ? avg(m.map((i) => G.t[i].p)) + (G.cf[ci].tier === 1 ? 8 : G.cf[ci].tier === 2 ? 2 : 0) : 0;
};
const tval = (i) =>
  G.t[i].p + T[i].ac * 0.08 + (T[i].st === "TX" || T[i].st === "FL" || T[i].st === "CA" ? 5 : 0) + (T[i].a === "ND" ? 6 : 0);
function move(i, to, why) {
  const f = G.t[i].c;
  if (f === to || (to !== INDY() && mem(to).length >= 20)) return;
  G.t[i].c = to;
  G.mv.push({ t: i, f, to, y: G.y });
  G.moves.unshift({ t: i, f, to, y: G.y + 1 });
}
function targets(ci, n) {
  const v = cval(ci),
    ind = INDY(),
    ms = mem(ci);
  return G.t
    .map((t, i) => i)
    .filter((i) => {
      const c = G.t[i].c;
      return (
        c !== ci &&
        i !== G.u &&
        !(G.vote && G.vote.o.includes(i)) &&
        !G.mv.some((m) => m.t === i) &&
        (c === ind || mem(c).length > 8 || R() < 0.06) &&
        (c === ind ? T[i].a !== "ND" || (G.cf[ci].tier === 1 && R() < 0.12) : cval(c) < v - 2.5 || G.lk === c)
      );
    })
    .map((i) => ({
      i,
      v:
        tval(i) +
        (ms.some((j) => T[j].st === T[i].st) ? 3 : 0) -
        Math.min(...ms.map((j) => dist(T[j].st, T[i].st))) / 130 +
        gs() * 6,
    }))
    .sort((a, b) => b.v - a.v)
    .slice(0, n)
    .map((x) => x.i);
}
function goRealign() {
  G.os = 5;
  G.mv = [];
  G.inv = null;
  G.vote = null;
  G.lk = null;
  const md = G.rules.re;
  if (!md) {
    return;
  }
  const ind = INDY();
  const L = G.cf
    .map((c, i) => i)
    .filter((i) => i !== ind && mem(i).length > 1)
    .sort((a, b) => cval(b) - cval(a));
  const waves = md === 2 ? ri(1, 3) : R() < 0.6 ? ri(1, 2) : 0;
  const uc = my().c,
    uv = tval(G.u);
  const lob = G.lobby;
  let grow = [];
  for (let k = 0; k < waves; k++) {
    const ci = wpick(L.slice(0, Math.max(3, L.length - 3)), (i) => (mem(i).length >= 20 ? 0 : cval(i) - 30));
    if (!grow.includes(ci) && mem(ci).length < 20) grow.push(ci);
  }
  // an invitation for the user's school
  const up = L.filter((i) => i !== uc && cval(i) > cval(uc) + 2.5 && mem(i).length < 20);
  let inv = -1;
  for (const i of up) {
    const gap = cval(i) - uv,
      ch =
        (md < 2 && G.cf[uc].tier === 1 && lob !== i ? 0.3 : 1) *
        cl(
          0.32 -
            gap * 0.03 +
            (lob === i ? 0.3 : 0) +
            (grow.includes(i) ? 0.12 : 0) +
            (my().w >= 9 ? 0.1 : 0) +
            (dirIs("up") ? 0.12 : 0),
          0,
          0.8,
        );
    if (R() < ch * (md === 2 ? 1.3 : 0.75)) {
      inv = i;
      break;
    }
  }
  if (inv >= 0) {
    G.inv = { c: inv };
    openTerms();
  }
  grow.forEach((ci) => {
    const n = md === 2 ? ri(1, 3) : ri(1, 2),
      tg = targets(ci, n + 3);
    if (ci === uc && tg.length > 2 && inv < 0) {
      G.vote = { c: ci, o: tg.slice(0, 3), n: 1 };
    } else
      tg.slice(0, n).forEach((i) => {
        if (ci !== inv || mem(ci).length < 19) move(i, ci);
      });
  });
  if (!G.inv && !G.vote) settle();
}
function ansVote(k) {
  const v = G.vote;
  v.done = 1;
  const t = v.o[k];
  if (k < 0) {
    v.r = "You voted no. The league tabled expansion for a year.";
    if (R() < 0.4) {
      move(v.o[0], v.c);
      v.r = `You voted no and lost. ${T[v.o[0]].n} is in.`;
    }
  } else if (R() < 0.72) {
    move(t, v.c);
    v.r = `Your pick carried the room. ${T[t].n} is in.`;
    bump({ ad: 2 });
  } else {
    const o = v.o.filter((x) => x !== t)[0];
    move(o, v.c);
    v.r = `The commissioner went another way. ${T[o].n} is in.`;
  }
  if (!G.inv || G.inv.done) settle();
}
function settle() {
  const ind = INDY();
  G.cf.forEach((c, ci) => {
    if (ci === ind) return;
    let n = mem(ci).length,
      min = Math.min(c.o, c.tier === 1 ? 14 : 9),
      g = 0;
    while (n < min && n > 3 && g++ < 6) {
      const t = targets(ci, 1)[0] ?? spare(ci);
      if (t == null) break;
      move(t, ci);
      n = mem(ci).length;
    }
  });
  foldAndForm(ind);
  const by = {};
  G.mv.forEach((m) => (by[m.to] = by[m.to] || []).push(T[m.t].n));
  for (const k in by) news(`Realignment: ${by[k].join(", ")} to the ${G.cf[k].n}.`, "move");
  G.lk = null;
}
/* spring */
function develop() {
  G.gr = [];
  const sp = G.spr;
  G.t.forEach((t, i) => {
    const hc = G.co[t.hc],
      u = isMe(i);
    const d = u
      ? 0.2 + G.sk.dev * 0.016 + G.f.tr * 0.014 + (dirIs("pro") ? 0.02 : 0)
      : 0.2 + ((hc ? hc.dev : 60) - 55) * 0.0032 + t.p * 0.0006;
    t.r.forEach((p) => {
      const b = p.o;
      const g =
        (p.q - p.o) * d * (0.55 + R() * 0.95) * (p.t === 1 ? 1.25 : 1) +
        R() * 1.1 +
        (R() < 0.035 ? ri(3, 7) : 0) -
        (R() < 0.05 ? 2 : 0);
      p.o = Math.round(cl(p.o + g, 35, 99));
      if (p.o > p.q) p.q = p.o;
      p.g = p.o - b;
      if (u && p.g > 0) G.gr.push(p.i);
    });
  });
  RC = {};
  G.sprp = dirIs("pro") ? 4 : 3;
  dirAdd("im", my().r.filter((p) => p.g >= 4).length);
  dirSpring();
}
function springFocus(id) {
  if (!G.sprp) return "No spring reps left.";
  const p = P(id);
  if (p.sf) return "He already had extra reps this spring.";
  const g = ri(1, 3);
  p.o = cl(p.o + g, 0, 99);
  p.q = Math.max(p.q, p.o);
  p.g = (p.g || 0) + g;
  p.sf = G.y;
  G.sprp--;
  RC = {};
  return null;
}
const facCost = (k) => +(1.6 + G.f[k] * G.f[k] * 0.34).toFixed(1);
function upgrade(k) {
  const c = facCost(k);
  if (G.f[k] >= 10) return "Already the best in the country.";
  if (G.cash < c) return `That costs $${c}M. You have $${G.cash.toFixed(1)}M.`;
  G.cash = +(G.cash - c).toFixed(1);
  G.f[k]++;
  bump({ boost: 2, fans: 1 });
}

/* ================= program systems: money, plan, staff, terms, case file ================= */
const prkOf = (i) => G.t.filter((t) => t.p > G.t[i].p).length + 1,
  unit = () => +(0.8 + my().p * 0.035).toFixed(1),
  M1 = (v) => `$${(+v).toFixed(1)}M`;
// department money, line by line. income() is the sum of these.
const upkeep = () => +sum(FAC.map((f) => G.f[f[0]] * G.f[f[0]] * 0.035)).toFixed(1),
  confPay = (ci) => [0, 14, 5, 2][G.cf[ci].tier] * 0.75;
const myShare = () => (G.terms && G.terms.c === my().c && G.y < G.terms.un ? G.terms.sh : 1);
function incParts() {
  const L = [
    ["Tickets, media and merchandise", (my().p * 0.17 + G.f.st * 0.6) * dl("cash")],
    ["Boosters and fundraising", (G.m.boost * 0.05 + G.sk.ceo * 0.7) * dl("cash")],
    [
      `${G.cf[my().c].n} payout${myShare() < 1 ? `, at ${an(Math.round(myShare() * 100))}% share` : ""}`,
      confPay(my().c) * myShare(),
    ],
    ["Coordinator salaries", -staffCost()],
    ["Facility upkeep", -upkeep()],
  ];
  const d = G.dir && DIR[G.dir.k];
  if (d && d.inc) L.push(["Three-year plan: " + d.n.toLowerCase(), d.inc * unit()]);
  if (G.due && G.due.y > 0) L.push([`Exit fee, ${plural(G.due.y, "more year")}`, -G.due.v]);
  return L.map(([n, v]) => [n, +v.toFixed(1)]);
}
const saveCap = () => Math.round(25 + my().p * 0.3);
function yearBooks() {
  G.sweep = 0;
  if (G.due && --G.due.y < 1) G.due = null;
  const x = G.cash - saveCap();
  if (x > 0) {
    G.sweep = +(x * 0.5).toFixed(1);
    G.cash = +(G.cash - G.sweep).toFixed(1);
  }
  if (G.cash < 0) {
    bump({ ad: -6 });
    news(
      `${T[G.u].n} athletics finishes the year ${M1(-G.cash)} in the red. The athletic director has printed the spreadsheet.`,
      "you",
    );
  }
  for (const k of ["OC", "DC"]) {
    const c = asst(k);
    if (c.i == null) continue;
    c.age++;
    c.yr++;
    const q = k === "OC" ? "off" : "def";
    c[q] = Math.min(94, c[q] + ri(1, 3) + (G.sk.dev > 5 ? 1 : 0));
    c.rec = Math.min(94, c.rec + ri(0, 2));
    if (c.yr > 3 && R() < 0.3 && !G.fired) {
      news(`${c.n}, who waited ${plural(c.yr, "year")} for a coordinator job on your staff, takes one somewhere smaller.`, "you");
      delete G.co[c.i];
      delete G.asst[k];
    }
  }
  dirYear();
}

/* ---------- three-year plan ---------- */
const DIR = {
  win: {
    n: "Win now",
    x: "Boosters open their wallets and want the ring by Tuesday.",
    inc: 0.9,
    e: () => `+${M1(0.9 * unit())} a year. The yearly win goal goes up by 1.`,
  },
  hs: {
    n: "Build through high schools",
    x: "Sign teenagers, wait, and be right about them.",
    e: () => "+6 recruiting hours a week. The win goal drops by 1 in the first two seasons.",
  },
  pro: {
    n: "Develop pros",
    x: "Scouts at every practice, in matching quarter-zips.",
    inc: -0.4,
    e: () =>
      `Players grow faster and you get a 4th extra-reps slot each spring. The extra trainers cost ${M1(0.4 * unit())} a year.`,
  },
  clean: {
    n: "Run a clean program",
    x: "No surprises, no lawyers, no trucks with bows on them.",
    e: () =>
      `A season short of the goal costs 30% less job security. ${G.rules.nil ? "The collective shrinks 8%." : `Offended boosters cost you ${M1(0.4 * unit())} a year.`}`,
  },
  up: {
    n: "Move up a league",
    x: "Everything you do for three years is an audition.",
    inc: -0.3,
    e: () => `Better odds of an invitation every offseason. Consultants cost ${M1(0.3 * unit())} a year.`,
  },
};
Object.defineProperty(DIR.clean, "inc", { get: () => (G.rules.nil ? 0 : -0.4) });
const STK = [
  ["Cautious", 'Easier targets, smaller stakes. He writes down "cautious" and underlines it: job security -4.'],
  ["Fair", "Targets you should reach about half the time if the program is run well."],
  ["Bold", "Harder targets, more money today, and a longer fall."],
];
const stkCash = (s) => +(unit() * [0, 0.8, 2.2][s]).toFixed(1),
  RESAD = [
    [-11, -6, 4, 8],
    [-20, -10, 6, 14],
    [-30, -16, 8, 22],
  ],
  dirIs = (k) => !!(G.dir && G.dir.k === k);
const dirNeed = () => !G.dir && G.ph === "season" && G.w < 4;
const MST = ["e", "b", "r", "t", "f"],
  MSTX = {
    e: "Win six games in a season",
    b: "Win a bowl or playoff game",
    r: "Finish a season in the top 25",
    t: "Win the league or make the playoff",
    f: "Reach the national semifinals",
  };
// target: [type, needed, current, where it started]
const TG = {
  w: (n) => `Win ${plural(n, "game")} in three seasons`,
  ms: (n, t) => MSTX[t[3]],
  gm: (n) => `Meet the yearly win goal ${n === 3 ? "all three seasons" : n === 2 ? "twice" : "once"}`,
  sg: (n) => `Sign ${plural(n, "high school player")}`,
  cr: (n) => `Land one class in the top ${n}`,
  pt: (n) => `Take no more than ${plural(n, "transfer")}`,
  im: (n) => `Get ${plural(n, "jump")} of 4 or more in spring`,
  dr: (n) => `Put ${plural(n, "player")} in the draft`,
  tr: (n) => `Training center at level ${n}`,
  ac: (n) => `Academic center at level ${n}`,
  st: (n) => `Stadium at level ${n}`,
  in: (n, t) => `Finish ${n === 3 ? "every season" : n === 2 ? "two seasons" : "a season"} at ${t[3]} integrity or better`,
  lg: () => "Join a stronger conference",
  bw: (n) => `Win ${plural(n, "game")} in one season`,
};
const tVal = (t) => (["tr", "ac", "st"].includes(t[0]) ? G.f[t[0]] : t[2]),
  tLow = (t) => t[0] === "pt" || t[0] === "cr";
const tOk = (t) => (t[0] === "cr" ? t[2] <= t[1] : tLow(t) ? t[2] <= t[1] : tVal(t) >= t[1]),
  tText = (t) => TG[t[0]](t[1], t);
const above = () =>
  G.cf
    .map((c, i) => i)
    .filter((i) => i !== my().c && i !== INDY() && mem(i).length > 1 && mem(i).length < 20 && cval(i) > cval(my().c) + 2.5);
function dirTargets(k, s) {
  const g = G.goal,
    pk = prkOf(G.u),
    lv = (f, s) => {
      let n = G.f[f],
        b = Math.max(4, income() * 3) * [0.25, 0.5, 0.8][s],
        k = 0;
      while (n < 10 && (!k || (b -= 1.6 + n * n * 0.34) > 0)) {
        if (!k) b -= 1.6 + n * n * 0.34;
        k++;
        n++;
      }
      return n;
    };
  if (k === "win")
    return [
      ["w", Math.round(3 * g + [-1, 2, 6][s] + my().p / 22), 0],
      ["ms", 1, 0, MST[cl((pk <= 25 ? 3 : pk <= 75 ? 2 : 1) + s - 1, 0, 4)]],
      ["gm", [1, 2, 3][s], 0],
    ];
  if (k === "hs")
    return [
      ["sg", [31, 37, 42][s], 0],
      ["cr", Math.max([12, 6, 3][s], Math.round(pk * [0.85, 0.62, 0.42][s])), 138],
      G.rules.portal ? ["pt", [13, 9, 6][s], 0] : ["im", [70, 82, 92][s], 0],
    ];
  if (k === "pro") {
    const e = 3 * 0.3 * Math.exp(cl(rate(G.u).v - 62, 0, 32) * 0.125);
    return [
      ["dr", Math.max(1, Math.round(e * [0.8, 1.2, 1.7][s])), 0],
      ["im", [72, 84, 94][s], 0],
      ["tr", lv("tr", s), 0],
    ];
  }
  if (k === "clean")
    return [
      ["in", [2, 3, 3][s], 0, [75, 85, 90][s]],
      ["gm", [1, 2, 3][s], 0],
      ["ac", lv("ac", s), 0],
    ];
  return [
    ["lg", 1, 0],
    ["bw", cl(g + [1, 2, 4][s], 5, 13), 0],
    ["st", lv("st", s), 0],
  ];
}
const dirFav = () => {
  const L = dirOpts().map((d) => d.k);
  return G.m.integ < 55
    ? "clean"
    : L.includes("up") && my().p > 55
      ? "up"
      : prkOf(G.u) <= 25
        ? "win"
        : hsh(G.u, G.y) < 0.5
          ? "hs"
          : "pro";
};
const dirOpts = () =>
  Object.keys(DIR)
    .filter((k) => k !== "up" || (G.rules.re && G.cf[my().c].tier !== 1 && above().length))
    .map((k) => ({ k, ...DIR[k] }));
function signDir(k, s, auto) {
  if (G.dir || !DIR[k]) return;
  const fav = dirFav() === k;
  G.dir = { k, s, y: G.y, t: dirTargets(k, s) };
  G.dres = null;
  if (k === "win") G.goal++;
  if (k === "hs") G.goal = Math.max(3, G.goal - 1);
  const c = stkCash(s);
  G.cash = +(G.cash + c).toFixed(1);
  bump({ ad: [-4, 0, 3][s] + (auto ? -3 : fav ? 4 : 0) });
  RC = {};
  G.hrs = k === "hs" && !auto ? G.hrs + 6 : G.hrs;
  news(
    auto
      ? `Nobody from football came to the planning meeting, so the athletic director picked: ${DIR[k].n.toLowerCase()}.`
      : `${me().n} and the athletic director shake on three years: ${DIR[k].n.toLowerCase()}.`,
    "you",
  );
}
function dirAdd(t, v) {
  if (!G.dir) return;
  G.dir.t.forEach((x) => {
    if (x[0] !== t) return;
    x[2] = t === "cr" ? Math.min(x[2], v) : t === "bw" ? Math.max(x[2], v) : x[2] + v;
  });
}
function dirSeason() {
  if (G.dir && G.dir.k === "up" && !G.rules.re && !G.dir.t[0][2]) {
    news("With realignment frozen, the plan to move up a league is torn up. No hard feelings.", "you");
    G.dir = null;
  }
  if (!G.dir) return;
  if (G.dir.k === "win") G.goal++;
  if (G.dir.k === "hs" && G.y - G.dir.y < 2) G.goal = Math.max(3, G.goal - 1);
}
function dirYear() {
  if (!G.dir) return;
  const x = my(),
    post = [14, 15, 16, 17, 18].flatMap((w) => G.s[w]).filter((g) => g.d && (g.h === G.u || g.a === G.u)),
    ch = G.cf[x.c].ch === G.u,
    po = (G.cfp || []).includes(G.u);
  dirAdd("w", x.w);
  dirAdd("bw", x.w);
  if (x.w >= G.goal) dirAdd("gm", 1);
  G.dir.t.forEach((t) => {
    if (t[0] === "in" && G.m.integ >= t[3]) t[2]++;
    if (t[0] === "ms") {
      const k = t[3];
      if (
        k === "e"
          ? x.w > 5
          : k === "b"
            ? post.some((g) => (g.k === "b" || g.k === "p") && win(g) === G.u)
            : k === "r"
              ? x.rk <= 25
              : k === "t"
                ? ch || po
                : G.s[17].some((g) => g.h === G.u || g.a === G.u)
      )
        t[2] = 1;
    }
  });
}
// on pace after n seasons: true, false, or null when it is too early to say
const pace = (t, n) => {
  const k = t[0],
    v = tVal(t);
  if (tOk(t) && !tLow(t)) return true;
  if (k === "cr") return tOk(t) || (n < 2 ? null : false);
  if (k === "pt") return t[2] <= Math.ceil((t[1] * n) / 3);
  if (k === "in") return t[2] >= t[1] - 3 + n;
  if (["ms", "lg", "bw", "tr", "ac", "st"].includes(k)) return n < 3 ? null : false;
  return v >= Math.floor(((t[1] * n) / 3) * 0.9);
};
function dirSpring() {
  if (G.m.ad > 62) G.m.ad = +(62 + (G.m.ad - 62) * 0.6).toFixed(1);
  const D = G.dir;
  if (!D) return;
  const n = G.y - D.y + 1;
  if (n < 3) {
    const P = D.t.map((t) => pace(t, n)),
      off = P.filter((p) => p === false).length,
      on = P.filter((p) => p).length,
      a = off > 1 ? -6 : off ? -2 : on ? 3 : 0;
    D.pn = [n, a];
    bump({ ad: a });
    return;
  }
  const h = D.t.filter(tOk).length,
    ad = RESAD[D.s][h],
    cash = h === 3 ? +(unit() * [1, 1.6, 2.8][D.s]).toFixed(1) : h === 2 ? +(unit() * [0.4, 0.7, 1.1][D.s]).toFixed(1) : 0;
  bump({ ad });
  G.cash = +(G.cash + cash).toFixed(1);
  let con = "";
  if (h === 3) {
    G.con.y = 5;
    G.con.s = +(G.con.s * 1.25).toFixed(1);
    con = `New contract: five years at ${M1(G.con.s)}.`;
  } else if (h === 2) {
    if (G.con.y < 3) {
      G.con.y = 3;
      con = "Contract stretched to three years.";
    }
  } else if (!h || (h === 1 && D.s === 2)) {
    if (G.con.y > 1) {
      G.con.y = 1;
      con = "Your contract is cut to one season. Finish it under 36 job security and you are out.";
    }
  }
  G.dres = { k: D.k, s: D.s, y: G.y, t: D.t.map((t) => [t[0], t[1], tVal(t), t[3]]), n: h, ad, cash, con };
  G.dirh = [{ k: D.k, y: D.y, n: h, t: G.u }, ...(G.dirh || [])].slice(0, 8);
  G.dir = null;
  news(`Three years are up: ${me().n} hits ${h} of 3 targets on "${DIR[D.k].n.toLowerCase()}."`, "you");
}

/* ---------- coordinators with ambitions ---------- */
const AMB = ["Money", "Control", "A head job"],
  amb = (c) => Math.floor(hsh(c.i, 41) * 3),
  hap = (c) => (c.hp == null ? 58 : c.hp),
  sideQ = (c) => ((c.br ? c.br.r : c.role) === "DC" ? c.def : c.off),
  setHp = (c, v) => (c.hp = Math.round(cl(hap(c) + v, 0, 100)));
const sideN = (c) => (c.role === "DC" ? "defense" : "offense");
function asst(r) {
  G.asst = G.asst || {};
  let c = G.co[G.asst[r]];
  if (!c) {
    c = mkC(r, cq(my().p) - 9 + G.sk.dev * 0.7, ri(27, 33));
    const q = r === "OC" ? "off" : "def",
      b = G.co[my()[r.toLowerCase()]];
    if (b) c[q] = Math.max(40, Math.min(c[q], b[q] - 4));
    c.as = 1;
    c.yr = 0;
    c.rz = -0.3;
    G.asst[r] = c.i;
  }
  return c;
}
function promoteIn(r) {
  const c = asst(r),
    s = coachSal(c),
    k = r.toLowerCase();
  if (G.cash < s) return "Not enough department cash for that salary.";
  const o = G.co[my()[k]];
  if (o) {
    o.t = -1;
    delete G.co[o.i];
    if (kids(o.i).length) G.co[o.i] = o;
    my()[k] = -1;
  }
  G.cash = +(G.cash - s).toFixed(1);
  delete c.as;
  delete G.asst[r];
  c.par = 0;
  c.hp = 82;
  c.home = 1;
  appoint(c, G.u, r);
  bump({ room: 3 });
  RC = {};
  news(`${c.n} is promoted from the back of the film room to ${r === "OC" ? "offensive" : "defensive"} coordinator.`, "you");
  return null;
}
// what your calls-from-the-chair are worth on his side of the ball, with and without handing it over
const ctlDiff = (c) => {
  const k = c.role === "DC" ? "def" : "off",
    a = c[k] - 65,
    b = me()[k] - 65;
  return a / 6.5 + b / 22 - (a / 8 + b / 11);
};
function staffYear(c) {
  const a = amb(c),
    x = my();
  setHp(
    c,
    cl((x.w - G.goal) * 2, -10, 8) +
      (a === 0 ? ((c.rz || 0) > 0.2 ? 0 : -9) : a === 1 ? (c.ctl ? 0 : -9) : -7) +
      (c.home ? 3 : 0),
  );
}
const hcJobs = (c) =>
  (G.open || [])
    .filter((i) => i !== G.u && G.t[i].p <= Math.max(48, my().p + (c.pb === G.y ? 8 : 1)))
    .sort((a, b) => G.t[b].p - G.t[a].p);
const latJobs = (c) =>
  G.t.map((t, i) => i).filter((i) => i !== G.u && G.t[i].p >= Math.min(82, my().p + 3) && G.t[i].p < my().p + 30);
function leaveP(c) {
  const w = my().w,
    a = amb(c),
    h = hap(c),
    q = sideQ(c) - cq(my().p);
  if (G.moved || !c.yr) return { hj: 0, lat: 0 };
  let p = 0.03 + Math.max(0, w - 6) * 0.012 + q * 0.004 + (a === 2 ? 0.05 : 0) + (50 - h) * 0.0025 + (c.up === G.y ? 0.1 : 0);
  if (c.age < 31) p *= 0.5;
  if (w < 6) p *= 0.4;
  if (c.pb === G.y) p = Math.max(p, 0.06) + (w >= 8 ? 0.34 : 0.18) + Math.max(0, q) * 0.006;
  if (c.pj === G.y + 1) p *= 0.25;
  if (c.hold === G.y) p *= 0.4;
  if (!hcJobs(c).length) p = 0;
  let l = h < 45 && a !== 2 ? (45 - h) * 0.011 * (w > 5 ? 1 : 0.5) : 0;
  if (c.pj === G.y + 1) l *= 0.25;
  return { hj: cl(p * dl("co"), 0, 0.75), lat: cl(l * dl("co"), 0, 0.4) };
}
const raise = (c) => +((coachSal(c) / (1 + (c.rz || 0))) * 0.3).toFixed(1);
function staffAsk(c) {
  if (c.an && c.an.y === G.y) return [];
  const a = amb(c),
    L = [],
    r = Math.max(0.1, raise(c)),
    due = c.pj === G.y,
    df = ctlDiff(c),
    pc = (x) => Math.round(x * 100) + "%";
  const wr = due ? " Breaks last year's promise: contentment -35 more, integrity -5, locker room -3." : "",
    hp = (v) => ` Contentment ${v > 0 ? "+" : ""}${v}.`;
  L.push({
    k: "back",
    t: due ? "Keep your word and call for him" : "Call athletic directors for him today",
    s: `If he lands a head job you gain 150 XP and 2 integrity, and his understudy improves by 4. ${hcJobs({ pb: G.y }).length ? "With your call, the odds he goes are about " + pc(leaveP({ ...c, pb: G.y }).hj) + "." : "Nobody suitable is hiring this winter, so it only buys goodwill."}${hp(a === 2 ? 20 : 8)}`,
  });
  L.push({
    k: "pay",
    t: `Raise him by ${M1(r)}`,
    s: `Paid now and every year. ${a === 0 ? "This is the thing he wants." : "He will take it. It is not what he asked for."}${hp(a === 0 ? 26 : 9)}${wr}`,
    no: G.cash < r || (c.rz || 0) > 1,
  });
  if (!c.ctl)
    L.push({
      k: "ctl",
      t: `Hand him the whole ${sideN(c)}`,
      s: `He owns the scheme and your own ${sideN(c)} skill counts half. ${Math.abs(df) < 0.05 ? `With these two resumes the ${sideN(c)} rating comes out even.` : `Net effect on the ${sideN(c)} rating: ${df >= 0 ? "+" : ""}${df.toFixed(1)}.`} ${a === 1 ? "This is the thing he wants." : "Nice, but not what he asked for."}${hp(a === 1 ? 28 : 9)}${wr}`,
    });
  if (!due)
    L.push({
      k: "prom",
      t: "Promise to back him next winter",
      s: `He almost certainly stays this year. Next winter you make the calls or he remembers${a === 2 ? ". This is the thing he wants" : ""}.${hp(a === 2 ? 24 : 8)}`,
    });
  L.push({
    k: "wait",
    t: "Tell him not this year",
    s: `Free. He takes it ${a === 2 ? "badly" : "about as well as you would"}.${hp(a === 2 ? -13 : -9)}${wr}`,
  });
  return L;
}
function staffDo(id, k) {
  const c = G.co[id];
  if (!c || (c.an && c.an.y === G.y)) return;
  const a = amb(c),
    o = staffAsk(c).find((x) => x.k === k);
  if (!o || o.no) return "You cannot afford that.";
  let t = "";
  const broke = c.pj === G.y && k !== "back";
  if (k === "pay") {
    const r = Math.max(0.1, raise(c));
    G.cash = +(G.cash - r).toFixed(1);
    c.rz = +((c.rz || 0) + 0.3).toFixed(2);
    setHp(c, a === 0 ? 26 : 9);
    t =
      a === 0
        ? "He reads the number twice and calls his wife from your office."
        : "He says thank you, and means about two thirds of it.";
  }
  if (k === "ctl") {
    c.ctl = 1;
    setHp(c, a === 1 ? 28 : 9);
    t = a === 1 ? "He has a new call sheet laminated within the hour." : "He nods slowly. More work, same parking spot.";
  }
  if (k === "prom") {
    c.pj = G.y + 1;
    setHp(c, a === 2 ? 24 : 8);
    t = "You shake on it. He writes the date down where you can see.";
  }
  if (k === "back") {
    c.pb = G.y;
    delete c.pj;
    setHp(c, a === 2 ? 20 : 8);
    t = "You spend the afternoon telling strangers how good he is.";
  }
  if (k === "wait") {
    setHp(c, a === 2 ? -13 : -9);
    t = "He says he understands, which is what people say.";
  }
  if (broke) {
    delete c.pj;
    setHp(c, -35);
    bump({ integ: -5, room: -3 });
    const z = G.co[my()[c.role === "OC" ? "dc" : "oc"]];
    if (z) setHp(z, -10);
    t += " You promised him this winter. The whole staff knows it.";
  }
  c.an = { y: G.y, t };
  RC = {};
  return null;
}
function takeBack(id) {
  const c = G.co[id];
  if (!c || !c.ctl) return;
  delete c.ctl;
  setHp(c, -25);
  RC = {};
}
function staffQuiet() {
  ["oc", "dc"].forEach((k) => {
    const c = G.co[my()[k]];
    if (c && c.yr && !(c.an && c.an.y === G.y)) staffDo(c.i, "wait");
  });
}
function staffLeave() {
  if (G.moved) return;
  let gone = 0;
  ["oc", "dc"].forEach((k) => {
    const c = G.co[my()[k]];
    if (!c) return;
    const P = leaveP(c),
      r = R() * (gone ? 2 : 1),
      J = hcJobs(c),
      back = c.pb === G.y;
    const was = c.role;
    if (r < P.hj && J.length) {
      leaveTo(c, J[back ? 0 : Math.min(J.length - 1, ri(0, 2))], "HC", back ? "b" : hap(c) < 35 ? "x" : "j");
    } else if (r < P.hj + P.lat) {
      const L = latJobs(c);
      if (!L.length) return;
      leaveTo(c, pick(L), was, hap(c) < 25 ? "x" : "l");
    } else return;
    gone++;
    if (back) {
      const s = asst(was);
      s[was === "OC" ? "off" : "def"] = Math.min(94, s[was === "OC" ? "off" : "def"] + 4);
    }
  });
}
function leaveTo(c, i, role, h) {
  const was = c.role,
    x = G.t[i],
    pn = x[role.toLowerCase()],
    o = G.co[pn];
  if (o && o !== c) {
    o.t = -1;
    if (role === "HC") o.role = "Free agent";
  }
  c.br = { y: G.y, r: was, n: Math.max(1, c.yr), h, s: c.sch };
  c.par = 0;
  ["ctl", "rz", "pj", "hp", "pb", "an", "home", "hold", "up"].forEach((k) => delete c[k]);
  if (role === "HC") {
    if (was === "OC") c.def = Math.round(c.off * 0.78);
    else c.off = Math.round(c.def * 0.78);
    G.open = (G.open || []).filter((j) => j !== i);
    G.xp += h === "b" ? 150 : 120;
    lvl();
    if (h === "b") bump({ integ: 2 });
  }
  appoint(c, i, role);
  G.left.push({ n: c.n, r: was, t: i, h, hc: role === "HC" ? 1 : 0 });
  const w = was === "OC" ? "offensive" : "defensive";
  news(
    role === "HC"
      ? `${c.n}, your ${w} coordinator, is the new head coach at ${T[i].n}. Your tree grows.`
      : `${c.n}, your ${w} coordinator, takes the same job at ${T[i].n}.`,
    "you",
  );
  if (h === "x") {
    my()
      .r.filter((p) => (was === "OC" ? p.p < 5 : p.p > 4 && p.p < 9))
      .sort((a, b) => b.o - a.o)
      .slice(0, 4)
      .forEach((p) => (p.m = cl(p.m - 22, 5, 99)));
    news(`${c.n} calls four of his old starters on the way out of town. They were not in a good mood after.`, "you");
  }
}
// former assistants on another staff
const exMine = (o) => ["hc", "oc", "dc"].map((k) => ({ c: G.co[G.t[o][k]], k })).filter((x) => x.c && x.c.br);
function famHit() {
  if (!G.s || G.ph !== "season") return [0, 0];
  const g = myGame();
  if (!g) return [0, 0];
  const h = [0, 0];
  exMine(g.h === G.u ? g.a : g.h).forEach(({ c }) => {
    const d = c.br.r === "DC" ? 1 : 0,
      m = G.co[my()[d ? "dc" : "oc"]];
    if (m && m.sch === c.br.s && G.y - c.br.y < 5) h[d] = 1.6;
  });
  return h;
}
function exNote(o) {
  return exMine(o).map(({ c, k }) => {
    const d = c.br.r === "DC",
      m = G.co[my()[d ? "dc" : "oc"]],
      same = m && m.sch === c.br.s,
      vw = c.vw || 0,
      vl = c.vl || 0,
      sch = (d ? DSCH : OSCH)[c.br.s].n;
    return `${c.n} ran your ${d ? "defense" : "offense"} until ${c.br.y} and is now their ${k === "hc" ? "head coach" : k === "oc" ? "offensive coordinator" : "defensive coordinator"}. ${vw + vl ? `You are ${vl}-${vw} against him. ` : ""}${G.y - c.br.y > 4 ? "It has been long enough that he no longer knows your calls." : same ? `You still run the ${sch} he taught, and he knows the calls: -1.6 to your ${d ? "defense" : "offense"} this week.` : `You have dropped the ${sch} since he left, so his old notes are worthless.`}`;
  });
}
const HOW = {
  b: "You made the calls that got him hired",
  j: "Left for a head job",
  l: "Left for a coordinator job",
  x: "Left angry, with your starters in his phone",
};
function treeTale() {
  return Object.values(G.co)
    .filter((c) => c.br)
    .sort((a, b) => b.ti - a.ti || (b.role === "HC" && b.t >= 0) - (a.role === "HC" && a.t >= 0) || b.w - a.w)
    .slice(0, 12);
}

/* ---------- realignment with terms ---------- */
const SHR = [0.5, 0.65, 0.8, 1],
  feeOf = (ci, k) => +(Math.max(1, confPay(ci)) * [0.4, 1, 1.8][k]).toFixed(1),
  exitFee = () => (G.terms && G.terms.c === my().c ? G.terms.fee : feeOf(my().c, 0));
const lostRiv = (ci) => (rivMap[G.u] || []).filter((j) => G.t[j].c === my().c && G.t[j].c !== ci),
  lever = () => {
    const v = G.inv;
    return cl((tval(G.u) - cval(v.c)) * 0.35 + (my().w - 7) * 1.6 + (G.m.fans - 60) * 0.06 - (G.lobby === v.c ? 3 : 0), -8, 16);
  };
const chips = (o) => o.sh * 11 - o.fee * 8 + (o.riv >= 0 ? 7 : 0);
function rivPick(ci) {
  const u = G.u,
    L = [...(rivMap[u] || [])];
  mem(my().c)
    .filter((j) => j !== u && !L.includes(j))
    .sort((a, b) => dist(T[a].st, T[u].st) - dist(T[b].st, T[u].st))
    .slice(0, 2)
    .forEach((j) => L.push(j));
  return L.filter((j) => G.t[j].c !== ci).slice(0, 4);
}
function openTerms() {
  const v = G.inv,
    l = lever();
  v.o = { sh: l > 8 ? 2 : l > 0 ? 1 : 0, fee: l > 4 ? 1 : 2, riv: -1 };
  v.d = { ...v.o };
  v.sent = 0;
  v.x = "";
}
function invP() {
  const v = G.inv;
  return cl(1 / (1 + Math.exp((chips(v.d) - chips(v.o) - 7 - lever() * 0.5) / 5)), 0.03, 0.97);
}
const invSame = () => {
  const v = G.inv;
  return v.o.sh === v.d.sh && v.o.fee === v.d.fee && v.o.riv === v.d.riv;
};
function invTry() {
  const v = G.inv;
  if (!v || v.done || !v.o || v.sent > 1 || invSame()) return;
  const p = invP();
  v.sent++;
  if (R() < p) {
    v.o = { ...v.d };
    v.sent = 2;
    v.x = "The commissioner calls back in an hour. Those terms work.";
  } else if (p < 0.3 && R() < 0.35) {
    v.done = 1;
    v.y = 0;
    v.x = `The ${G.cf[v.c].n} pulled the invitation. The word used was "ambitious."`;
    news(`Talks between ${T[G.u].n} and the ${G.cf[v.c].n} collapse over terms.`, "you");
    bump({ boost: -6, fans: -2 });
    if (!G.vote || G.vote.done) settle();
  } else {
    v.d = { ...v.o };
    v.x =
      v.sent > 1
        ? "No again. This is the final offer."
        : "They said no and sent the first offer back. You can counter once more.";
  }
}
function ansInvite(yes) {
  const v = G.inv;
  if (!v || v.done) return;
  if (!v.o) openTerms();
  v.done = 1;
  v.y = yes;
  if (yes) {
    const f = my().c,
      fee = exitFee(),
      lost = lostRiv(v.c).filter((j) => j !== v.o.riv),
      up = cval(v.c) > cval(f);
    move(G.u, v.c);
    if (my().c !== v.c) {
      v.y = 0;
      v.x = "The league filled its last spot while you were deciding.";
      if (!G.vote || G.vote.done) settle();
      return;
    }
    const old = G.due ? G.due.v * G.due.y : 0;
    G.due = { v: +((fee + old) / 3).toFixed(1), y: 3 };
    G.terms = { c: v.c, sh: SHR[v.o.sh], un: G.y + 5, fee: feeOf(v.c, v.o.fee), riv: v.o.riv, lost };
    news(`${T[G.u].n} accepts an invitation to the ${G.cf[v.c].n}.`, "you");
    bump({ boost: 12, fans: 8 - 3 * lost.length, ad: 6 });
    my().p = cl(my().p + (up ? 2.5 : 0), 10, 99);
    if (up) dirAdd("lg", 1);
    G.lobby = -1;
  } else {
    news(`${T[G.u].n} turns down the ${G.cf[v.c].n}.`, "you");
    bump({ boost: -4, fans: 3 });
  }
  if (!G.vote || G.vote.done) settle();
}
const protPair = () => (G.terms && G.terms.riv >= 0 && G.terms.riv !== G.u ? [G.u, G.terms.riv] : null);
// a rivalry you left behind without protection only happens about one year in three
const rivOff = (a, b) => {
  const L = G.terms && G.terms.lost;
  if (!L || (a !== G.u && b !== G.u)) return false;
  const o = a === G.u ? b : a;
  return L.includes(o) && G.t[a].c !== G.t[b].c && hsh(G.y, o) > 0.35;
};
// a shrinking league that cannot poach gets a nearby school from a crowded peer
const spare = (ci) => {
  const ms = mem(ci);
  return G.t
    .map((t, i) => i)
    .filter((i) => {
      const c = G.t[i].c;
      return (
        i !== G.u &&
        c !== ci &&
        c !== INDY() &&
        G.cf[c].tier >= G.cf[ci].tier &&
        mem(c).length > 10 &&
        !G.mv.some((m) => m.t === i)
      );
    })
    .sort((a, b) => Math.min(...ms.map((j) => dist(T[j].st, T[a].st))) - Math.min(...ms.map((j) => dist(T[j].st, T[b].st))))[0];
};
const homeless = () => {
  if (G.terms && G.terms.c !== my().c) G.terms = { ...G.terms, c: my().c, sh: 1, un: 0, fee: feeOf(my().c, 0) };
};
function foldAndForm(ind) {
  const room = (i) => mem(i).length < 20;
  G.cf.forEach((c, ci) => {
    if (ci === ind) return;
    const m = mem(ci);
    if (m.length && m.length < 5) {
      const v0 = cval(ci);
      news(`The ${c.n} folds. Its remaining schools scatter.`, "move");
      m.forEach((i) => {
        const d = G.cf
          .map((x, j) => j)
          .filter((j) => j !== ind && j !== ci && mem(j).length > 4 && room(j))
          .sort((a, b) => Math.abs(cval(a) - v0) - Math.abs(cval(b) - v0))[0];
        if (d != null) move(i, d);
      });
    }
  });
  G.cf.forEach((c, ci) => {
    if (ci === ind || mem(ci).length) return;
    if (R() < 0.15) return;
    const tk = [],
      lf = {},
      ok = (i) => {
        const f = G.t[i].c;
        if (i === G.u || G.mv.some((m) => m.t === i) || (f !== ind && G.cf[f].tier < c.tier)) return false;
        const n = lf[f] == null ? mem(f).length : lf[f];
        return f === ind ? T[i].a !== "ND" : n > 8;
      };
    const add = (i) => {
      const f = G.t[i].c;
      lf[f] = (lf[f] == null ? mem(f).length : lf[f]) - 1;
      tk.push(i);
    };
    T.map((t, i) => i)
      .filter((i) => T[i].c === ci)
      .forEach((i) => {
        if (tk.length < 10 && ok(i)) add(i);
      });
    if (tk.length && tk.length < 8)
      T.map((t, i) => i)
        .filter((i) => !tk.includes(i))
        .sort((a, b) => dist(T[a].st, T[tk[0]].st) - dist(T[b].st, T[tk[0]].st))
        .forEach((i) => {
          if (tk.length < 8 && ok(i)) add(i);
        });
    if (tk.length > 7) {
      tk.forEach((i) => move(i, ci));
      news(
        `The ${c.n} is back. ${tk.length} schools sign a new charter, and somebody finds the old trophy in a storage unit.`,
        "move",
      );
    }
  });
  homeless();
}

/* ---------- the case file ---------- */
const PB = () => (G.pb && G.pb.t === G.u && G.pb.y >= G.y ? G.pb : null),
  pbSp = () => {
    const b = PB();
    return b && b.spy >= G.y ? b.sp : 0;
  },
  pbNil = () => {
    const b = PB();
    return b && b.nly >= G.y ? b.nil : 0;
  },
  banned = (i) => !!(G.pb && G.pb.t === i && (G.pb.ban || []).includes(G.y));
const SEV = ["", "Minor", "Major", "Repeat major"],
  EVW = (e) => (e < 35 ? "thin" : e < 60 ? "solid" : e < 80 ? "heavy" : "overwhelming");
const pen = (s) => ({
  sp: [0, 5, 10, 15][s],
  yrs: [0, 1, 2, 2][s],
  nil: [0, 0, 0.15, 0.3][s],
  ban: [0, 0, 1, 1][s],
  fine: +(unit() * [0.4, 1.3, 2.4, 3.6][s]).toFixed(1),
  ad: [-3, -9, -24, -36][s],
});
const penTx = (s) => {
  const p = pen(s);
  return [
    p.sp ? `${plural(p.sp, "fewer roster spot")} for ${p.yrs === 1 ? "one class" : p.yrs + " classes"}` : "",
    p.ban ? "a one-year postseason ban" : "",
    G.rules.nil && p.nil ? `the collective cut ${Math.round(p.nil * 100)}%` : "",
    `${an(M1(p.fine))} fine`,
    `job security ${p.ad}`,
  ]
    .filter(Boolean)
    .join(", ");
};
const winCase = () => {
    const c = G.cs;
    return cl(0.72 - c.ev * 0.0062 + (c.law ? 0.12 : 0), 0.07, 0.65);
  },
  banNow = () => G.w < 13;
function caseOpts() {
  const c = G.cs,
    u = unit(),
    o = [];
  if (!c) return [];
  const m = (v) => +(u * v).toFixed(1),
    add = (k, t, s, no) => o.push({ k, t, s, no });
  if (c.st === "warn" && !c.a) {
    const a = m(0.7),
      l = m(0.5);
    add(
      "audit",
      "Audit yourself first",
      `${M1(a)} and 12 recruiting hours. Integrity +8, weaker evidence, and about a 55% chance it ends here.`,
      G.cash < a || G.hrs < 12,
    );
    add(
      "law",
      "Hire the expensive lawyer",
      `${M1(l)}. About a 25% chance it ends here, and better odds if you end up fighting.`,
      G.cash < l,
    );
    add(
      "shred",
      "Ask everyone to lose their notes",
      "Much weaker evidence, and about a 40% chance it ends here. One time in three somebody kept a copy: a worse case and integrity -15.",
    );
    add("nap", "Do nothing and hope", "Free. About a 15% chance it ends here.");
  }
  if (c.st === "open" && !c.p) {
    const f = m(1);
    add("coop", "Cooperate", "Integrity +10, job security -3, boosters -6. About a 65% chance the charge drops one level.");
    add(
      "sspots",
      "Give up 5 roster spots yourself",
      "They come off this class no matter what. About a 60% chance the committee calls that enough, plus the fine.",
    );
    if (banNow() && !banned(G.u))
      add(
        "sban",
        "Sit out this postseason yourself",
        `No title game, bowl or playoff this year. Job security -4, fans -8. About ${an(my().w >= my().l ? 80 : 35)}% chance the committee calls that enough${my().w >= my().l ? "" : ". They can read standings too"}.`,
      );
    add(
      "fight",
      "Fight it",
      `${M1(f)} in lawyers. You beat it outright about ${Math.round(winCase() * 100)}% of the time. Lose and the charge goes up one level.`,
      G.cash < f,
    );
  }
  return o;
}
function caseAct(k) {
  const c = G.cs,
    o = caseOpts().find((x) => x.k === k);
  if (!o || o.no) return "That is not available right now.";
  const u = unit(),
    pay = (v) => (G.cash = +(G.cash - +(u * v).toFixed(1)).toFixed(1));
  c.n = 3;
  if (c.st === "warn") {
    c.a = k;
    if (k === "audit") {
      pay(0.7);
      G.hrs -= 12;
      bump({ integ: 8 });
      c.ev = Math.max(10, c.ev - 22);
      c.x = "Eleven binders, one very quiet weekend. You know what they would find now.";
    }
    if (k === "law") {
      pay(0.5);
      c.law = 1;
      c.ev = Math.max(10, c.ev - 6);
      c.x = "She bills in six-minute units and has already billed two for hello.";
    }
    if (k === "shred") {
      if (R() < 0.33) {
        c.up = 1;
        c.ev = Math.min(95, c.ev + 25);
        bump({ integ: -15 });
        c.x = "A graduate assistant kept copies. He says it was for his thesis.";
      } else {
        c.ev = Math.max(8, c.ev - 30);
        bump({ integ: -4 });
        c.x = "The recycling bin behind the football building is full. Nobody comments on it.";
      }
    }
    if (k === "nap") c.x = "You put the letter in a drawer with the takeout menus.";
  } else {
    c.p = k;
    if (k === "coop") {
      bump({ integ: 10, ad: -3, boost: -6 });
      c.x = "You hand over the phones, the calendars and the good conference room.";
    }
    if (k === "sspots") {
      setPb({ sp: 5, spy: G.y });
      c.x = "You give up five spots before anybody asks for ten.";
    }
    if (k === "sban") {
      bump({ ad: -4, fans: -8, room: -4 });
      setPb({ ban: [G.y] });
      c.w = my().w >= my().l ? 1 : 0;
      c.x = "You tell the seniors yourself, which is the only decent way to do it.";
    }
    if (k === "fight") {
      pay(1);
      c.n = 4;
      c.x = "Your lawyers have asked for a larger table.";
    }
  }
  return null;
}
function setPb(o) {
  const b = G.pb && G.pb.t === G.u && G.pb.y >= G.y ? G.pb : { t: G.u, sp: 0, spy: 0, nil: 0, nly: 0, ban: [] };
  G.pb = { ...b, ...o, ban: [...new Set([...(b.ban || []), ...(o.ban || [])])], y: Math.max(b.y || 0, o.y || G.y + 1) };
}
// the truck in the envelope story leads here, so the NCAA never runs two cases on you at once
function truckCase(w) {
  const L = G.later || [],
    i = L.findIndex((x) => x.id === "leak2" && x.w <= w + (G.y - x.y) * 20);
  if (i < 0) return;
  L.splice(i, 1);
  const c = G.cs;
  if (c && c.st !== "done") {
    c.ev = Math.min(95, c.ev + 15);
    c.x = "They have found the bill of sale for the truck. The evidence just got heavier.";
  } else if (G.csy !== G.y) {
    G.csy = G.y;
    G.cs = { st: "warn", n: 3, ev: 68, y: G.y, trk: 1 };
    news("Two men in plain suits spend the morning at a used car lot near campus.", "lost");
  }
}
function caseWeek() {
  truckCase(G.w + 1);
  const c = G.cs,
    g = G.m.integ;
  if (c && c.y0 === undefined && c.trk) {
    c.y0 = 1;
    return;
  }
  if (!c) {
    if (g < 50 && G.w <= 14 && G.csy !== G.y && R() < (50 - g) * 0.003 * (PB() ? 1.6 : 1)) {
      G.csy = G.y;
      G.cs = { st: "warn", n: 3, ev: Math.round(cl(28 + (50 - g) * 0.8 + gs() * 9, 20, 90)), y: G.y };
      news("A reporter asks your compliance office a very specific question. Somebody is talking to the NCAA.", "lost");
    }
    return;
  }
  if (--c.n > 0) return;
  if (c.st === "done") {
    G.cs = null;
    return;
  }
  if (c.st === "warn") {
    if (R() < { audit: 0.55, law: 0.25, shred: c.up ? 0 : 0.4, nap: 0.15 }[c.a || "nap"]) {
      c.st = "done";
      c.n = 2;
      c.r = "The questions stop. Nobody tells you why, and you do not ask.";
      news("The NCAA questions about your program go quiet.", "you");
      return;
    }
    c.st = "open";
    c.n = 3;
    c.sev = cl((g < 25 ? 2 : 1) + (PB() ? 1 : 0) + (c.up ? 1 : 0), 1, 3);
    bump({ ad: -3, fans: -3 });
    news(`The NCAA opens a formal inquiry into ${T[G.u].n} football.`, "lost");
    return;
  }
  if (!c.p) {
    c.p = "none";
    c.n = 2;
    c.x = "You never answered the letter. They noticed.";
    bump({ ad: -3 });
    return;
  }
  let s = c.sev,
    ok = 0,
    t = "";
  const p = c.p;
  if (p === "coop") {
    ok = R() < 0.65;
    s -= ok ? 1 : 0;
    t = ok
      ? "The committee credits your cooperation and drops the charge a level."
      : "The committee thanks you for your cooperation and gives you no credit for it.";
  }
  if (p === "sspots" || p === "sban") {
    ok = R() < (p === "sspots" ? 0.6 : c.w ? 0.8 : 0.35);
    t = ok ? "The committee accepts what you already gave up." : 'The committee calls your own penalty "a start."';
  }
  if (p === "fight") {
    ok = R() < winCase();
    if (!ok) s = Math.min(3, s + 1);
    t = ok
      ? "The case falls apart in front of everybody. Your lawyers frame the transcript."
      : "You lose, expensively and on the record.";
  }
  if (p === "none") t = "The ruling mentions the unanswered letter four times.";
  c.st = "done";
  c.n = 4;
  c.sev = s;
  if (p === "fight" && ok) {
    bump({ fans: 5, ad: 4, boost: 4 });
    c.r = t + " No penalties.";
    G.m.integ = Math.max(G.m.integ, 55);
    news(`${T[G.u].n} beats the NCAA case.`, "you");
    return;
  }
  const self = ok && (p === "sspots" || p === "sban"),
    q = pen(s),
    by = banNow() ? G.y : G.y + 1;
  G.cash = +(G.cash - q.fine).toFixed(1);
  bump({ ad: self ? Math.round(q.ad * 0.35) : q.ad, boost: -3 * s, fans: -2 * s });
  let l;
  if (self || !s) l = `${an(M1(q.fine))} fine, job security ${self ? Math.round(q.ad * 0.35) : q.ad}, and nothing more`;
  else {
    setPb({
      sp: Math.max(p === "sspots" ? 5 : 0, q.sp),
      spy: G.y + q.yrs - 1,
      nil: G.rules.nil ? q.nil : 0,
      nly: q.nil ? G.y + q.yrs - 1 : 0,
      ban: q.ban && p !== "sban" ? [by] : [],
      y: G.y + 3,
    });
    l = [
      `${plural(q.sp, "fewer roster spot")} through the ${G.y + q.yrs} class`,
      q.ban && p !== "sban" ? `a postseason ban in ${by}` : "",
      G.rules.nil && q.nil ? `the collective cut ${Math.round(q.nil * 100)}%` : "",
      `${an(M1(q.fine))} fine`,
      `job security ${q.ad}`,
    ]
      .filter(Boolean)
      .join(", ");
  }
  c.r = `${t} The ruling: ${l}.`;
  G.m.integ = Math.max(G.m.integ, 45);
  RC = {};
  news(`NCAA ruling on ${T[G.u].n}: ${l}.`, "lost");
}

/* ================= simpler choices: captains, NIL in three sizes, one pitch, one next step ================= */
// Captains name themselves: leaders first, then the best older players. Returns a line to show, or null.
const capScore = (p) => (p.t === 0) * 14 + (p.t === 2) * 7 - (p.t === 5) * 12 + p.o + p.y * 2,
  capList = () =>
    [...my().r].filter((p) => (p.y > 0 || p.rs) && !p.sus && !p.red).sort((a, b) => capScore(b) - capScore(a) || a.i - b.i),
  capRoom = (p) => (p.t === 0 ? 4 : p.t === 5 ? -1 : 2);
function setCap(p, on) {
  G.cap = (G.cap || []).filter((i) => i !== p.i);
  if (on) G.cap.push(p.i);
  p.m = cl(p.m + (on ? 8 : -8), 0, 99);
  bump({ room: capRoom(p) * (on ? 1 : -1) });
}
function autoCaptains() {
  G.cap = (G.cap || []).filter((i) => P(i));
  if (G.cap.length > 2) return null;
  capList()
    .filter((p) => !isCap(p))
    .slice(0, 3 - G.cap.length)
    .forEach((p) => setCap(p, 1));
  RC = {};
  return `Captains: ${G.cap.map((i) => P(i).n).join(", ")}.`;
}
// Swap one captain for the next man on the list, so tapping again keeps going down it.
function nextCap(i) {
  const p = P(i),
    L = capList().slice(0, 12),
    k = L.indexOf(p),
    q = [...L.slice(k + 1), ...L.slice(0, k + 1)].find((x) => !isCap(x));
  if (!p || !isCap(p) || !q || G.w > 3) return null;
  const at = G.cap.indexOf(i);
  setCap(p, 0);
  setCap(q, 1);
  G.cap = G.cap.filter((x) => x !== q.i);
  G.cap.splice(at, 0, q.i);
  RC = {};
  return q;
}
// NIL comes in three sizes. The dollars are worked out from the player; nobody has to look at an asking price.
const NLV = ["None", "Fair", "Strong", "All in"],
  NIG = [0, 1, 3, 5],
  nilAmt = (a, l) => (l ? Math.max(5, Math.round((a * [0, 0.7, 1, 1.3][l]) / 5) * 5) : 0),
  nilLvl = (v, a) => (!v ? 0 : v < a * 0.85 ? 1 : v < a * 1.15 ? 2 : 3),
  nilGain = (r, l) => NIG[l] * (r.pr.includes(3) ? 1.6 : 1);
function nilOffer(r, l) {
  const v = nilAmt(ask(r), l),
    was = nilLvl(r.nil, ask(r));
  if (v - (r.nil || 0) > nilFree()) return { e: "There is not enough NIL budget left." };
  // The slider also carries the scholarship offer. Sliding back to None before anything else happens takes both back.
  const free = !r.of,
    i0 = track(r) || r.I[G.u];
  if (l) offer(r);
  if (free && l) r.nof = Math.round((r.I[G.u] - i0) * 10) / 10;
  let g = nilGain(r, l) - nilGain(r, was);
  if (!l && r.nof != null) {
    g -= r.nof;
    r.of = 0;
    delete r.nof;
  }
  r.I[G.u] = Math.max(1, Math.round((r.I[G.u] + g) * 10) / 10);
  r.nil = v;
  if (l && r.pr.includes(3)) {
    r.kn = r.kn || [];
    if (!r.kn.includes(3)) r.kn.push(3);
  }
  return { m: !l ? "Offer withdrawn." : r.pr.includes(3) ? `${NLV[l]} offer made. Money matters to him.` : `${NLV[l]} offer made.`, g };
}
// What a coach would say on the phone: the best grade among the things he is known to want. Not knowing any, ask him.
const knows = (r) => r.pr.filter((x) => r.sc || (r.kn || []).includes(x));
function pitchOf(r) {
  const L = knows(r),
    v = (k) => grade(G.u, k, r) * [1.75, 1.4, 1.15][r.pr.indexOf(k)];
  if (L.length) L.sort((a, b) => v(b) - v(a));
  if (L.length === 3 || (L.length && grade(G.u, L[0], r) >= 50)) return L[0];
  return r.pr.find((x) => !L.includes(x));
}
// Try an action on a copy, so the button can say what it will do without repeating the arithmetic.
function tryAct(r, k, t) {
  const h = G.hrs,
    c = JSON.parse(JSON.stringify(r));
  G.hrs = 999;
  let z;
  try {
    z = act(c, k, t);
  } finally {
    G.hrs = h;
  }
  return z.e ? null : Math.round((c.I[G.u] - (r.I[G.u] == null ? track0(r) : r.I[G.u])) * 10) / 10;
}
const track0 = (r) => Math.round(4 + pitchAll(G.u, r) * 0.13);
// One kind of visit at a time: bring him to a home game if there is one, otherwise go and see his family.
function visitOf(r) {
  const g = myGame(),
    home = g && !g.d && g.h === G.u && !g.n,
    more = G.s.slice(G.w + 1, 14).some((w) => (w || []).some((x) => x.h === G.u && !x.n));
  return !r.vis && (home || !more) ? "off" : "home";
}
// The three things you can do with a recruit this week, and the one that buys the most interest an hour.
function doList(r) {
  const v = visitOf(r),
    wk = r.wk || {},
    t = pitchOf(r),
    L = [
      { k: "call", h: ACT.call[0], t, g: wk.call ? 0 : tryAct(r, "call"), done: wk.call },
      { k: v, h: ACT[v][0], g: wk[v] || wk.home || wk.off ? 0 : tryAct(r, v), done: wk.home || wk.off },
      { k: "scout", h: ACT.scout[0], g: 0, done: wk.scout || (r.sc || 0) > 1, full: (r.sc || 0) > 1 },
    ];
  const ok = L.filter((x) => !x.done && x.h <= G.hrs && x.g > 0).sort((a, b) => b.g / b.h - a.g / a.h)[0];
  const bad = !r.sc && knows(r).length && grade(G.u, pitchOf(r), r) < 45 && !L[2].done && L[2].h <= G.hrs;
  const b = bad ? L[2] : ok;
  if (b) b.best = 1;
  return L;
}

/* roster money looks after itself: the staff settles most men who might leave, and asks you about the stars */
const starRisk = (p) => {
  const L = [...my().r].sort((a, b) => b.o - a.o);
  return L.indexOf(p) < 9 || (depth(G.u, p.p).indexOf(p) < START[p.p] && p.q >= rate(G.u).v + 8);
};
function keepStaff() {
  const S = [];
  let pot = nilFree() * 0.4;
  (G.risk || []).forEach((x, k) => {
    const p = P(x.i);
    if (!p || x.r) return;
    if (S.length < 3 && starRisk(p)) {
      x.ask = 1;
      S.push(x);
      return;
    }
    const d = x.a - (p.nil || 0),
      use = depth(G.u, p.p).indexOf(p) < START[p.p] + 1;
    if (G.rules.nil && use && d <= pot) {
      pot -= Math.max(0, d);
      retain(k, "pay");
    } else retain(k, "sell");
  });
}
// Anyone still unanswered when the portal opens gets the staff's best try.
function keepRest() {
  (G.risk || []).forEach((x, k) => {
    if (!x.r && P(x.i)) retain(k, "sell");
  });
}

/* portal: money in three sizes, one pitch */
function portNil(x, l) {
  const v = nilAmt(x.a, l);
  if (v - (x.of || 0) > nilFree()) return { e: "There is not enough NIL budget left." };
  x.of = v;
  // money alone put you in the race, so taking it back takes you out again
  if (l && !x.on) x.nof = 1;
  x.on = !l && x.nof ? 0 : 1;
  if (!l) delete x.nof;
  return { m: l ? `${NLV[l]} offer made.` : "Offer withdrawn." };
}
const portPitch = (x) =>
  [0, 1, 2].map((i) => [x.pr[i], [9, 7, 5][i] * gradeP(x.pr[i], x)]).sort((a, b) => b[1] - a[1])[0][0];
