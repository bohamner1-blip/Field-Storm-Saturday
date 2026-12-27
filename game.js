// The game-day engine: play-by-play with decision points for the user's team.
/* ---------- weather, words and small helpers ---------- */
// cp completions, dp extra on deep balls, fu fumbles, fg kicks. Both teams play in the same weather.
const WX = {
  clear: { n: "Clear", cp: 0, dp: 0, fu: 0, fg: 0 },
  wind: { n: "Windy", cp: -0.01, dp: -0.07, fu: 0, fg: -0.09, e: "Deep balls and kicks drift" },
  rain: { n: "Rain", cp: -0.025, dp: -0.05, fu: 0.006, fg: -0.05, e: "Wet ball, more fumbles, fewer catches" },
  snow: { n: "Snow", cp: -0.035, dp: -0.08, fu: 0.006, fg: -0.08, e: "Slick ball, hard kicks, short passes" },
  cold: { n: "Bitter cold", cp: -0.01, dp: -0.02, fu: 0.002, fg: -0.04, e: "The ball feels like a brick" },
};
function forecast(st) {
  const c = ST[st] || ST.TX,
    w = G.w,
    r = R(),
    win = w >= 10 && c[0] > 38;
  const k = win
    ? r < 0.12
      ? "snow"
      : r < 0.26
        ? "cold"
        : r < 0.36
          ? "wind"
          : r < 0.42
            ? "rain"
            : "clear"
    : r < 0.1
      ? "rain"
      : r < 0.17
        ? "wind"
        : "clear";
  let to = 0,
    q = 0;
  if (R() < 0.24) {
    q = ri(2, 3);
    to = k === "clear" || k === "cold" || k === "wind" ? (win && R() < 0.6 ? "snow" : "rain") : "clear";
  }
  return { k, to, q };
}
const ys = (n) => (n === 1 ? "a yard" : n + " yards");
// Play-by-play lines. {r} runner, {q} passer, {w} receiver, {t} tackler or defender, {y} yards, {o}/{d} teams.
const PBP = {
  r0: [
    "{r} is met in the backfield by {t}. {L}",
    "{t} gets there before the handoff does. {L}",
    "{r} finds nothing but shoulder pads. {L}",
    "No hole for {r}, and {t} closes what there was. {L}",
    "{r} bounces it outside and runs into {t}. {L}",
    "{t} splits the double team and drops {r}. {L}",
    "{r} goes looking for a crease and does not find one. {L}",
  ],
  r1: [
    "{r} falls forward for {y}.",
    "{r} leans into the pile for {y}.",
    "{r} gets {y} the hard way.",
    "{t} wraps up {r} after {y}.",
    "Inside handoff, {r}, {y}.",
    "{r} takes what the line gives him, which is {y}.",
    "{r} squeezes out {y} before {t} arrives.",
    "Draw play to {r} for {y}.",
  ],
  r2: [
    "{r} finds a seam for {y}.",
    "{r} slips off tackle for {y}.",
    "{r} follows his guard for {y}.",
    "Counter to {r}, good for {y}.",
    "{r} is through the first wave for {y}.",
    "{t} misses, somebody else does not. {r} for {y}.",
    "Zone left, {r} cuts back for {y}.",
    "{r} drags {t} the last two. Call it {y}.",
  ],
  r3: [
    "{r} bursts up the middle for {y}.",
    "{r} gets the corner and {y}.",
    "Good push up front, and {r} turns it into {y}.",
    "{r} makes {t} miss and picks up {y}.",
    "{r} waits, then goes. {y}.",
    "Pitch to {r}, daylight, {y}.",
  ],
  r4: [
    "{r} breaks into the open. {t} finally hauls him down after {y}.",
    "There goes {r}. {y} before anyone from {d} gets a hand on him.",
    "{r} hits the crease at full speed for {y}.",
    "{r} runs through two tackles and out the other side, {y}.",
    "{r} takes a simple handoff {y}. The sideline is running with him.",
  ],
  rt: [
    "{r} dives over the pile. Touchdown {o}!",
    "{r} walks in untouched. Touchdown {o}!",
    "{r} lowers his shoulder at the goal line and wins. Touchdown {o}!",
    "{r} stretches the ball across from {g} out. Touchdown {o}!",
  ],
  rT: [
    "{r} is gone. {y}, touchdown {o}!",
    "{r} turns the corner and nobody has the angle. {y} for a touchdown {o}!",
    "One cut and {r} is running by himself. {y}, touchdown {o}!",
    "{r} outruns the whole secondary. {y}. Touchdown {o}!",
  ],
  p0: [
    "Screen to {w}, and {t} smells it out. {L}",
    "{q} dumps it to {w}, who has company. {L}",
    "{w} catches it standing still and {t} is already there. {L}",
  ],
  p1: [
    "{q} hits {w} on a quick out for {y}.",
    "{q} checks it down to {w} for {y}.",
    "Swing pass to {w}, {y}.",
    "{q} to {w} on the hitch, {y}.",
    "{w} takes the short one and falls forward for {y}.",
    "{q} throws under the coverage to {w} for {y}.",
  ],
  p2: [
    "{q} finds {w} over the middle for {y}.",
    "{q} steps up and hits {w} for {y}.",
    "{w} settles into the soft spot. {y} from {q}.",
    "{q} on the move, to {w}, for {y}.",
    "{w} gets a step on {t}, good for {y}.",
    "{q} fits it between two defenders to {w} for {y}.",
    "Crossing route, {w} from {q}, {y}.",
    "{w} goes up over {t} for {y}.",
  ],
  p3: [
    "{q} drops it over the top to {w} for {y}.",
    "{w} catches it short and does the rest himself. {y}.",
    "{w} is behind the defense, and {q} sees him. {y}.",
    "{q} launches it, {w} runs under it. {y}.",
    "Blown coverage. {w} is lonely for {y}.",
    "{w} shakes {t} at midstride and turns it into {y}.",
  ],
  pt: [
    "{q} to {w} in the corner. Touchdown {o}!",
    "{q} floats it over {t} to {w}. Touchdown {o}!",
    "{w} gets both feet down on the back line. Touchdown {o}!",
    "Fake to the back, {w} is alone in the flat. {y}, touchdown {o}!",
    "{q} buys time, buys more time, finds {w}. Touchdown {o}!",
  ],
  pT: [
    "{q} goes deep to {w}, and there is nobody back there. {y}, touchdown {o}!",
    "{w} splits the safeties and does not slow down. {y}, touchdown {o}!",
    "{w} catches it at midstride and {t} is chasing numbers. {y}. Touchdown {o}!",
    "{q} lets it go, {w} takes it {y}. Touchdown {o}!",
  ],
  fl: [
    "Flea flicker. {q} finds {w} for {y}.",
    "Handoff, pitch back, heave. {w} has it for {y}.",
    "The whole defense bites on the run. {q} to {w}, {y}.",
  ],
  n: [
    "{q} throws behind {w}. Incomplete.",
    "{w} has it, then does not. Dropped.",
    "{t} gets a hand in there. Incomplete to {w}.",
    "{q} throws it into the bench on purpose.",
    "{q} and {w} are not reading the same book. Incomplete.",
    "Broken up by {t}.",
    "{q} sails it over {w}.",
    "{q} skips it in front of {w}.",
    "{t} reads it all the way and bats it down.",
    "{q} is hit as he throws. It lands in no particular place.",
  ],
  nd: [
    "{q} goes deep for {w}. A step too long.",
    "{q} takes the shot to {w}. {t} is right there with him.",
    "Deep ball for {w}, and it hangs up there a while. Incomplete.",
    "{w} gets a hand on the long one. Only a hand.",
    "{q} airs it out for {w}, out of bounds.",
  ],
  s: [
    "{t} sacks {q} for a loss of {l}.",
    "{t} comes around the edge and sacks {q}. Loss of {l}.",
    "Nobody open, nowhere to go. {t} sacks {q}, minus {l}.",
    "{q} holds it one beat too long and {t} sacks him. Loss of {l}.",
    "{t} walks his man back into {q} and sacks him for {l}.",
    "A free rusher. {t} sacks {q} for a loss of {l}.",
  ],
  i: [
    "{q} is picked off by {t}.",
    "{q} stares it down and {t} takes it away.",
    "Tipped at the line and intercepted by {t}.",
    "{t} jumps the route and has it. {q} throws his hands up.",
    "{q} never saw {t}. Intercepted.",
  ],
  f: [
    "{r} loses the ball. {d} recovers.",
    "{t} gets a helmet on it and the ball is out. {d} falls on it.",
    "Fumble by {r}. There is a pile, and {d} comes out of it with the ball.",
    "{r} is still fighting for a yard when {t} rips it loose. {d} ball.",
  ],
  fg: [
    "{k} drills it from {n}. Field goal good.",
    "{k} from {n}. Good, with room to spare.",
    "{k} from {n}. It leans on the upright and stays in. Good.",
    "Snap, hold, and {k} puts it through from {n}. Good.",
    "{k} knocks home the {n}-yarder.",
  ],
  fm: [
    "{k} misses from {n}.",
    "{k} pushes it right from {n}. No good.",
    "{k} from {n}. Short.",
    "{k} hooks it from {n}. No good.",
    "{k} from {n}. It hits the upright and picks the wrong side.",
  ],
  u: [
    "Punt of {n} yards.",
    "A high one, {n} yards.",
    "{n}-yard punt, and the coverage is down there with it.",
    "The punt goes {n} yards and takes a friendly hop.",
    "{n} yards on the punt.",
  ],
  u2: ["A low, wobbly punt of {n} yards.", "Shanked. {n} yards."],
  co: [
    "The band plays the same eight bars again.",
    "A dog dressed in {d} colors gets the biggest cheer of the quarter.",
    "A manager drops an entire tray of water cups.",
    "The {o} line coach is drawing something furious on a whiteboard.",
    "Somebody in the front row has a sign with too many words on it.",
    "The mascots are having a disagreement by the pylon.",
    "The student section has started a chant that needs work.",
    "Two offensive linemen are sharing one bench fan.",
    "The {d} punter is practicing into a net and hits a photographer.",
    "The chain crew takes a moment to untangle the chain.",
    "A paper airplane lands at the 40. Decent distance.",
    "The {o} coordinator breaks a pencil and asks for another.",
    "The referee explains the call. The microphone is off.",
    "In section 112, a grandfather is keeping score by hand.",
    "The {d} kicker is eating a sandwich.",
    "Someone has started the wave. It dies in the corner by the visitors.",
  ],
  xp: ["Extra point is good.", "The kick is good.", "{k} adds the point."],
  xm: ["Extra point no good.", "The extra point drifts wide.", "Low snap, and the extra point is blocked."],
};
function pb(k, v = {}) {
  const L = G.live,
    a = PBP[k];
  L.lp = L.lp || {};
  let i = ri(0, a.length - 1);
  if (i === L.lp[k]) i = (i + 1) % a.length;
  L.lp[k] = i;
  const s = a[i]
    .replace(/\{(\w)\}/g, (m, c) => (v[c] != null ? v[c] : m))
    .replace(/\. a yard/g, ". A yard")
    .replace(/\b1 yards/g, "1 yard")
    .trim();
  return s[0].toUpperCase() + s.slice(1);
}

/* ---------- state ---------- */
// Everything added after the first release gets a default here, so a game saved mid-play by an older version still finishes.
function fixL(L) {
  if (L.ln != null) return L;
  const z = () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  Object.assign(L, {
    ln: 0,
    m: 0,
    to: [3, 3],
    fx: [],
    wx: { k: "clear", to: 0, q: 0 },
    qc: [0, 0],
    ps: {},
    xs: [z(), z()],
    dr: [],
    w: [],
    wq: [],
    dl: [],
    np: 0,
    oot: [],
    lp: {},
    back: [],
    lq: -9,
  });
  L.cd = [L.p, L.q, L.c, L.y, 0, 0];
  return L;
}
// The live game as it stands before kickoff: teams, weather, and the week's work to choose from.
function mkLive(g) {
  const us = g.h === G.u ? 0 : 1;
  const oc = [g.h, g.a].map((i) => G.co[G.t[i].oc]);
  G.live = {
    t: [g.h, g.a],
    u: us,
    s: [0, 0],
    q: 1,
    c: 900,
    p: ri(0, 1),
    y: 25,
    dn: 1,
    ds: 10,
    log: [],
    qs: [[0, 0]],
    pr: oc.map((c) => (c ? OSCH[c.sch].pass : 0.5)),
    ob: [0, 0],
    db: [0, 0],
    cov: [0, 0],
    bz: [0, 0],
    tp: 1,
    seen: {},
    st: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    nm: g.nm || "",
  };
  const L = fixL(G.live);
  L.f = L.p;
  L.pre = 1;
  homeUp(L, g);
  LU = null;
  RC = {};
  L.wx = weekWx(g);
  L.key = "base";
  L.keys = keysFor();
  return L;
}
// The week's weather is settled once, so the odds on campus and at the stadium describe the same day.
function weekWx(g) {
  const w = G.y * 100 + G.w;
  if (!G.fcw || G.fcw[0] !== w) G.fcw = [w, forecast(T[g.h].st)];
  return { ...G.fcw[1] };
}
function startGame() {
  const g = myGame(),
    L = mkLive(g);
  G.t[G.u].r.forEach((x) => delete x.sat);
  LU = null;
  RC = {};
  // The rest of the day's games are decided now and shown as their clocks run.
  const wk = G.s[G.w] || [];
  wk.forEach((x) => {
    if (!x.d && x !== g) quick(x);
  });
  const c = my().c;
  L.oot = wk
    .map((x, i) => [x, i])
    .filter(([x]) => x !== g)
    .map(([x, i]) => [
      i,
      Math.min(G.t[x.h].rk, G.t[x.a].rk) - (G.t[x.h].c === c || G.t[x.a].c === c ? 14 : 0) - (x.k === "p" ? 99 : 0),
    ])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 8)
    .map(([i]) => [i, pick([-2700, -1500, -300, 0, 0, 600])]);
  RC = {};
  LU = null;
}
// Playing at home is worth HF points of team strength on each side of the ball, a little more in a stadium you built up.
const HF = 1.1;
function homeUp(S, g) {
  if (g.n) return;
  const b = HF + (g.h === G.u ? G.f.st * 0.05 : 0);
  S.ob[0] += b;
  S.db[0] += b;
}
// The game plan and the week's work, laid on a live game or on a stand-in for one (see preGap).
function applyPlan(S, us, F) {
  const p = G.plan;
  S.pr[us] = cl(S.pr[us] + PRP[p.o], 0.22, 0.78);
  S.cov[us] = COVP[p.d];
  S.bz[us] = p.d === 3 ? 1 : 0;
  S.tp = [1.18, 1, 0.84][p.t];
  if (p.o === 0) S.fx.push([us, "ry", -3]);
  if (p.pr === 0) {
    S.ob[us] += 1.2;
    S.db[us] += 1.2;
  }
  if (p.pr === 3) S.db[us] += 2.2;
  if (typeof CAMP !== "undefined") F = F.concat(CAMP.fx(us)); // CAMP: what the week and the pregame earned
  F.forEach((f) => S.fx.push([...f]));
}
const COVP = [-3.5, 0, 3.5, 0],
  PRP = [-0.13, 0, 0.13];
function kickoff() {
  const L = G.live,
    us = L.u,
    p = G.plan;
  L.pre = 0;
  delete L.od;
  const k = (L.keys || []).find((k) => k.k === L.key);
  applyPlan(L, us, k ? k.f : []);
  delete L.keys;
  L.kn = k ? k.n : "";
  if (typeof CAMP !== "undefined") CAMP.kick(L); // CAMP
  const g = myGame(),
    h = T[L.t[0]],
    w = WX[L.wx.k];
  say(`${h.n} ${g && g.n ? "meets" : "hosts"} ${T[L.t[1]].n}. ${w.n}${w.e ? ". " + w.e : " skies"}.`, "q");
  say(`${T[L.t[L.p]].n} takes the opening kickoff at its own 25.`);
  newDrive();
  L.w.push(wpNow());
  L.lw = 0;
}
const say = (t, k, p, e) => {
  const L = G.live,
    x = { t, k: k || "", q: L.q, c: Math.max(0, Math.round(L.c)), p: p == null ? L.p : p };
  if (e) x.e = e;
  L.log.push(x);
  L.ln = (L.ln || 0) + 1;
};
function lineup() {
  if (LU) return LU;
  RC = {};
  return (LU = G.live.t.map((t) =>
    PA.map((p) =>
      depth(t, p)
        .filter((x) => avail(x) && !x.sat)
        .concat(depth(t, p).filter((x) => !avail(x) || x.sat))
        .slice(0, START[p] * 2 + 1),
    ),
  ).map((q, i) => ((G.live.mop || [])[i] ? benchIn(q) : q)));
}
/* ---------- the bench ---------- */
// With the game decided the starters sit. L.mop[i] is how many rating points side i gives up while they do.
const benchIn = (q) =>
  q.map((a, p) => {
    if (p === 9) return a;
    const n = START[p],
      b = a.slice(n).filter((x) => avail(x) && !x.sat);
    return b.concat(a.filter((x) => !b.includes(x)));
  });
function mopV(i) {
  const q = lineup()[i],
    d = (p) => {
      const n = START[p],
        b = q[p].slice(n, n * 2);
      return b.length ? avg(q[p].slice(0, n).map((x) => x.o)) - avg(b.map((x) => x.o)) : 8;
    };
  const o = d(0) * 0.3 + d(1) * 0.12 + d(2) * 0.18 + d(3) * 0.1 + d(4) * 0.3,
    f = d(5) * 0.38 + d(6) * 0.24 + d(7) * 0.2 + d(8) * 0.18;
  return cl((o + f) / 2, 3, 11);
}
// Is this one decided for side i, ahead or behind?
function decided(i) {
  const L = G.live,
    m = Math.abs(L.s[0] - L.s[1]),
    up = L.s[i] > L.s[1 - i];
  if (L.ot || L.q < 3) return false;
  return L.q === 3 ? m >= (up ? 24 : 35) : m >= (up ? (L.c < 420 ? 17 : 21) : L.c < 600 ? 24 : 31);
}
function setMop(i, on) {
  const L = G.live;
  L.mop = L.mop || [0, 0];
  if (!!L.mop[i] === !!on) return;
  if (!on) L.mop[i] = 0;
  else {
    LU = null;
    const z = L.mop[i];
    L.mop[i] = 0;
    L.mop[i] = z || mopV(i);
  }
  LU = null;
  say(on ? `${T[L.t[i]].n} empties the bench.` : `${T[L.t[i]].n} sends the starters back in.`, "o", i);
}
// Checked at the start of every drive. Your own bench is your call (see askBench) unless the staff has the game.
function mopUp() {
  const L = G.live;
  for (const i of [0, 1]) {
    if ((L.mop || [])[i] && Math.abs(L.s[0] - L.s[1]) < 14) setMop(i, 0);
    else if (decided(i) && L.gb !== "keep" && (i !== L.u || !can("bench", 1))) setMop(i, 1);
    else if (decided(i) && i !== L.u) setMop(i, 1);
  }
}

const yl = (y) => (y === 50 ? "midfield" : y < 50 ? `own ${y}` : `the ${100 - y}`),
  ordn = (n) => ["", "1st", "2nd", "3rd", "4th"][n];
const clk = (c) => {
  c = Math.max(0, Math.round(c));
  return Math.floor(c / 60) + ":" + String(c % 60).padStart(2, "0");
};
// Past 50 yards the leg runs out fast: an average kicker is about 71% from 50, 50% from 55, 7% from 64.
const fgP = (y, k, wx) =>
  cl(
    1.03 -
      Math.pow(Math.max(0, 117 - y - 18) / 44, 2.1) * 0.62 -
      Math.max(0, 67 - y) * 0.02 +
      (k - 72) * 0.006 +
      (wx == null ? (G.live && G.live.wx ? WX[G.live.wx.k].fg + mod(G.live.p, "fg") : 0) : wx) * Math.min(1, Math.max(0, 117 - y - 18) / 22), // STORY: fg
    0.01,
    0.985,
  );
// player stats for the season and for this game
function gst(p, k, v) {
  if (!p) return;
  stat(p, k, v);
  const L = G.live,
    a = (L.ps[p.i] = L.ps[p.i] || { t: G.t[L.t[0]].r.includes(p) ? 0 : 1 });
  a[k] = (a[k] || 0) + v;
}
// Timed effects: team i, key k, value v, until drive number dv ('h' first half only, 'H' second half only, nothing for good).
function fx(i, k, v, dv) {
  G.live.fx.push(dv == null ? [i, k, v] : [i, k, v, dv]);
}
const mod = (i, k) => {
  const L = G.live;
  let s = 0;
  for (const f of L.fx)
    if (f[0] === i && f[1] === k && (f[3] == null || (f[3] === "h" ? L.q < 3 : f[3] === "H" ? L.q > 2 : f[3] === "q3" ? L.q === 3 : f[3] === "q4" ? L.q > 3 : (L.dv || 0) <= f[3])))
      s += f[2];
  return s;
};
const mom = (i) => (i ? -1 : 1) * (G.live.m || 0),
  addMo = (i, v) => {
    const L = G.live;
    L.m = cl(L.m + (i ? -v : v), -100, 100);
  };

/* ---------- one snap, as pure numbers ---------- */
// The same dice decide real plays and produce the odds on the decision cards.
const CR = 1.6,
  CP = 1.15;
// How much a blitz gets home: their pass rush and linebackers against this line. 1 is an even fight.
const rushF = (D, O) => cl(1 + (D.u[5] * 0.6 + D.u[6] * 0.4 - O.u[4]) * 0.12, 0.1, 2.4);
// A mismatch stops paying in full once it is a big one: 10 points better counts as 9.5, 20 as 16.
const soft = (x) => 26 * Math.tanh(x / 26);
function ctx(o) {
  const L = G.live,
    d = 1 - o,
    Q = lineup(),
    A = rate(L.t[o]),
    B = rate(L.t[d]),
    u = L.u,
    w = WX[L.wx.k];
  const cd = o === u ? G.sk.day * 0.22 : -G.sk.day * 0.12,
    cb =
      (L.q >= 4
        ? cd + Math.min(1.5, [Q[o][0][0], Q[o][1][0], ...Q[o][2].slice(0, 3)].filter((p) => p && p.t === 2).length * 0.5)
        : 0) +
      mom(o) * 0.012 +
      arH("hotB", 0, o) - arH("hotB", 0, d); // ARC: players on fire
  const df = L.s[o] - L.s[d];
  let pr = L.pr[o] + mod(o, "pr"),
    tp = L.tp * (1 + mod(o, "tp"));
  // a big lead gets sat on, a big hole gets thrown out of
  const mp = L.mop || [0, 0];
  if (L.q > 1 && Math.abs(df) >= 17) {
    pr += df > 0 ? (df >= 24 ? -0.16 : -0.09) : 0.07;
    if (df > 0) tp *= 1.12;
  }
  if (L.q === 4) {
    if (df < -7 || (df < 0 && L.c < 180)) pr += 0.3;
    if (df > 7) pr -= 0.28;
    if (df < 0 && L.c < 240) tp *= 0.55;
    if (df > 0 && L.c < 240) tp *= 1.15;
  }
  if (L.hur === (L.dv || 0)) {
    pr += 0.28;
    if (!(L.q === 4 && df < 0 && L.c < 240)) tp *= 0.5;
  }
  const cov = L.cov[d] + mod(d, "cov");
  // up two scores, a team plays it safe and the clock does the rest: the bigger the lead, the plainer the calls
  // and in a shootout both defenses adjust: past 42 combined points the easy yards dry up for everybody
  const ez =
    (L.ot || df < 11 ? 0 : Math.min(14, (df - 7) * 0.5) * (L.q > 1 ? 1 : 0.5)) + cl((L.s[0] + L.s[1] - 42) * 0.45, 0, 13);
  if (ez) tp *= 1 + ez * 0.012;
  return {
    pr,
    tp,
    k: A.k,
    wx: w.fg,
    run: soft(A.run - ez + L.ob[o] + cb + mod(o, "ry") - mp[o] - (B.rd + L.db[d] + mod(d, "rd") - mp[d] - cov * CR)),
    D: soft(A.pas - ez + L.ob[o] + cb + mod(o, "px") - (L.qc[o] || 0) - mp[o] - (B.pd + L.db[d] + mod(d, "pd") - mp[d] + cov * CP)),
    bz: cl(L.bz[d] + mod(d, "bz"), 0, 1.5),
    pf: rushF(B, A),
    dp: 0.17 + mod(o, "deep"),
    sh: mod(o, "sh"),
    cp: w.cp,
    wd: w.dp,
    fu: 0.0095 + w.fu,
  };
}
// The played quality for the snap being run now, -0.5 to 0.5. It counts for one snap only.
const gq = () => {
  const L = G.live;
  return L.gq && L.np - L.gq[0] < 2 ? L.gq[1] : 0;
};
function roll(X, call, dn, ds, y, r) {
  let pr = X.pr;
  if (dn >= 3 && ds > 5) pr += 0.3;
  if (ds <= 2) pr -= 0.22;
  const pas = call ? call !== "run" : r() < pr,
    goal = 100 - y,
    // Inside the 25 there is less grass to cover, so drives stall and the kicker comes out. 0 at the 25, 1 at the goal line.
    rz = cl((25 - goal) / 25, 0, 1),
    ga = () => {
      let u = 0;
      for (let i = 0; i < 6; i++) u += r();
      return (u - 3) * 1.41;
    };
  if (!pas) {
    const f = X.run + (call === "run" && dn === 3 ? -1 : 0);
    let g = Math.round(4.1 + f * 0.062 - rz * 2.1 + ga() * 3.1);
    if (r() < 0.053 + f * 0.0014 + X.bz * 0.02) g += Math.round(6 - Math.log(1 - r()) * 13.5);
    g = cl(g, -6, goal);
    return { t: r() < X.fu ? "F" : "R", g };
  }
  const D = X.D,
    bz = X.bz,
    deep = call === "deep" || call === "flea" || (!call && r() < X.dp),
    short = call === "short" || (!call && !deep && r() < X.sh);
  if (r() < cl(0.062 - D * 0.0013 + bz * 0.03 * X.pf + (deep && goal > 24 ? 0.02 : 0) - (short ? 0.035 : 0), 0.012, 0.18))
    return { t: "S", g: -(4 + Math.floor(r() * 7)), deep };
  const cp = cl(0.688 + D * 0.0048 - rz * 0.2 - (deep ? 0.27 - X.wd + (goal < 25 ? 0.02 : 0) : 0) + (short ? 0.12 : 0) - bz * 0.03 * X.pf + X.cp, 0.12, 0.86);
  if (r() < cl(0.024 - D * 0.0005 + (deep ? (goal < 25 ? 0.016 : 0.028) : 0) + bz * 0.006, 0.006, 0.09))
    return { t: "I", g: deep ? 18 + Math.floor(r() * 19) : 3 + Math.floor(r() * 12), deep, six: r() < 0.1 };
  if (r() > cp) return { t: "N", g: 0, deep };
  let g = Math.round(
    deep
      ? 19 + r() * 17 + (r() < 0.22 ? 5 + r() * 24 : 0)
      : short
        ? 3 - Math.log(1 - r()) * 4.6
        : 3.9 - Math.log(1 - r()) * 6.7 + D * 0.05 + bz * 2.2,
  );
  if (!deep && r() < 0.04) g += Math.round(8 + r() * 24);
  return { t: "C", g: cl(g, -3, goal), deep, short };
}
const lcg = (s) => () => {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
};
// chance of each kind of result on one snap
function odds1(o, call, n = 1200) {
  const L = G.live,
    X = ctx(o),
    r = lcg(L.ln * 7919 + 31),
    z = { fd: 0, to: 0, bg: 0, sk: 0, td: 0, g: 0 };
  for (let i = 0; i < n; i++) {
    const x = roll(X, call, L.dn, L.ds, L.y, r);
    if (x.t === "F" || x.t === "I") z.to++;
    else {
      if (x.g >= L.ds) z.fd++;
      if (x.t === "S") z.sk++;
      if (x.g >= 15) z.bg++;
      if (L.y + x.g >= 100) z.td++;
      z.g += x.g;
    }
  }
  for (const k in z) z[k] /= n;
  return z;
}
// what a whole drive tends to become, with extra effects E laid on top
function oddsD(o, E = [], S = {}, n = 500) {
  const L = G.live,
    keep = L.fx,
    h0 = L.hur;
  L.fx = keep.concat(E);
  if (S.hur) L.hur = L.dv || 0;
  const X = ctx(o);
  L.fx = keep;
  L.hur = h0;
  const r = lcg(1234567),
    z = { sc: 0, td: 0, to: 0, t: 0, pts: 0 };
  for (let i = 0; i < n; i++) {
    let y = S.y || 25,
      dn = S.dn || 1,
      ds = S.ds || 10,
      t = 0,
      k = 0;
    for (; k++ < 40;) {
      const f = fgP(y, X.k, X.wx),
        end = S.c && t >= S.c - 25;
      if (end || dn === 4) {
        if (end || !(ds <= 2 && y > 48 && r() < 0.42)) {
          if (f > (end ? 0.3 : 0.42) && !(S.c && t > S.c) && r() < f) {
            z.sc++;
            z.pts += 3;
          }
          break;
        }
      }
      const x = roll(X, k === 1 && S.call ? S.call : null, dn, ds, y, r);
      t += x.t === "N" || x.t === "I" ? 6 : (24 + r() * 13) * X.tp;
      if (x.t === "F" || x.t === "I") {
        z.to++;
        break;
      }
      y += x.g;
      if (y <= 0) {
        z.pts -= 2;
        break;
      }
      if (y >= 100) {
        z.sc++;
        z.td++;
        z.pts += 7;
        break;
      }
      ds -= x.g;
      if (ds <= 0) {
        dn = 1;
        ds = Math.min(10, 100 - y);
      } else if (++dn > 4) break;
    }
    z.t += t;
  }
  for (const k in z) z[k] /= n;
  return z;
}
const pc = (x) => Math.round(x * 100) + "%";
// a win chance in a choice: never a sure thing either way, same as everywhere else
const wc = (x) => pc(cl(x, 0.01, 0.99));

/* ---------- win chance ---------- */
// One set of numbers for every win chance in the game: winP (engine.js), the campus, the pregame, kickoff and every snap.
// df: your lead, t: seconds left, b: 1 you have the ball, -1 they do, 0 nobody yet. Fitted to simulated games.
const EPV = (y, dn, ds) => -0.7 + y * 0.066 - (dn - 1) * 0.7 - Math.max(0, ds - 10) * 0.05;
// How much stronger side u is in the state S (a live game or a stand-in), in rating points, averaged over the time left.
function gapOf(S, u) {
  const o = 1 - u,
    live = !!S.c,
    left = live ? Math.max(60, (4 - S.q) * 900 + S.c) : 3600,
    h1 = live ? (S.q < 3 ? Math.max(0, left - 1800) : 0) : 1800,
    A = rate(S.t[u]),
    B = rate(S.t[o]);
  let g = (S.ob[u] + S.db[u] - S.ob[o] - S.db[o]) / 2 + G.sk.day * 0.1 + 0.4; // 0.4: good answers on the sideline are worth about 0.9, letting the staff call it nothing
  const w = (f) =>
      f[3] == null
        ? 1
        : f[3] === "h"
          ? h1 / left
          : f[3] === "H"
            ? (S.q > 2 ? 1 : 1800 / left)
            : f[3] === "q3"
              ? (S.q > 3 ? 0 : live && S.q === 3 ? Math.min(1, S.c / left) : 900 / left)
              : f[3] === "q4"
                ? (S.q > 3 ? 1 : Math.min(1, 900 / left))
                : cl(((f[3] - (S.dv || 0) + 1) * 165) / left, 0, 1),
    sh = { ry: (i) => 1 - S.pr[i], px: (i) => S.pr[i], rd: (i) => 1 - S.pr[1 - i], pd: (i) => S.pr[1 - i] },
    add = (i, k, v) => {
      if (sh[k]) g += ((i === u ? 1 : -1) * v * sh[k](i)) / 2;
    };
  S.fx.forEach((f) => add(f[0], f[1], f[2] * w(f)));
  [0, 1].forEach((i) => {
    add(i, "rd", -S.cov[i] * CR);
    add(i, "pd", S.cov[i] * CP);
    g += (i === u ? 1 : -1) * S.bz[i] * (rushF(rate(S.t[i]), rate(S.t[1 - i])) - 1) * 1.5;
  });
  const m = S.mop || [0, 0];
  return A.v - B.v + g - m[u] + m[o] - (S.t[u] === G.u && blz(S.t[o]) ? 90 : 0);
}
const gapN = () => gapOf(G.live, G.live.u);
// The same thing before kickoff: this week's game with the plan as it stands. Works with or without the pregame screen open.
function preGap() {
  const g = myGame(),
    u = g.h === G.u ? 0 : 1,
    L = G.live && G.live.pre ? G.live : null,
    S = {
      t: [g.h, g.a],
      q: 1,
      dv: 0,
      pr: [g.h, g.a].map((i) => {
        const c = G.co[G.t[i].oc];
        return c ? OSCH[c.sch].pass : 0.5;
      }),
      ob: [0, 0],
      db: [0, 0],
      cov: [0, 0],
      bz: [0, 0],
      fx: [],
    },
    k = L && (L.keys || []).find((k) => k.k === L.key);
  homeUp(S, g);
  applyPlan(S, u, k ? k.f : ["ry", "px", "rd", "pd"].map((q) => [u, q, 0.5]));
  return gapOf(S, u);
}
// Before the pregame screen opens: the same gap, with the plan the staff will have ready when it does.
let dayC = [];
function dayGap() {
  const g = myGame(),
    id = [G.y, G.w, G.u, G.plan.pr, G.sk.day, G.f.st, rate(g.h).v.toFixed(2), rate(g.a).v.toFixed(2)].join();
  if (dayC[0] === id) return dayC[1];
  const keep = [G.live, { ...G.plan }];
  let v;
  try {
    mkLive(g);
    usePlan();
    v = preGap();
  } finally {
    G.live = keep[0];
    G.plan = keep[1];
    LU = null;
    RC = {};
  }
  dayC = [id, v];
  return v;
}
// Your chance to win this week's game, 1 to 99, the same number on every screen. null in a week without one.
function myOdds() {
  const g = G.ph === "season" && myGame();
  if (!g) return null;
  if (G.live && !G.live.pre && G.live.t[0] === g.h) return wpNow();
  if (g.d) return win(g) === G.u ? 100 : 0;
  return Math.round(cl(wpAt(0, 3600, 0, 25, 1, 10, G.live && G.live.pre ? preGap() : dayGap()), 0.01, 0.99) * 100);
}
function wpAt(df, t, b, y, dn = 1, ds = 10, gp = gapN()) {
  const f = cl(t, 0, 3600) / 3600;
  if (t <= 0) return df > 0 ? 0.99 : df < 0 ? 0.01 : 0.5 + cl(gp * 0.012, -0.2, 0.2);
  const s = WPK.a * Math.sqrt(f) + WPK.b,
    e = 1.05 * b * EPV(y, dn, ds) * Math.min(1, 0.25 + t / 90) + (b * df > 0 ? b * (1 - Math.min(1, t / 240)) * 2.2 : 0);
  return 1 / (1 + Math.exp((-(df + e + gp * WPK.g * f) / s) * 1.7));
}
function wpNow() {
  const L = G.live,
    u = L.u,
    df = L.s[u] - L.s[1 - u];
  if (L.over) return df > 0 ? 100 : 0;
  const b = L.np ? (L.p === u ? 1 : -1) : 0;
  let w;
  if (L.ot) {
    const e = EPV(L.y, L.dn, L.ds) + 0.4;
    w = 1 / (1 + Math.exp(-(df + b * (L.oi ? e : e - 4.3) + gapN() * 0.05) / 2.9));
  } else {
    const t = (4 - L.q) * 900 + L.c;
    w = L.k2
      ? wpAt(df + b * 0.96, t - 3, -b, 25)
      : L.ko != null
        ? wpAt(df, t - 3, L.ko === u ? -1 : 1, 25)
        : wpAt(df, t, b, L.y, L.dn, L.ds);
  }
  return Math.round(cl(w, 0.01, 0.99) * 100);
}

/* ---------- drives, clock and score ---------- */
function newDrive() {
  const L = G.live;
  L.cd = [L.p, L.q, Math.round(L.c), L.y, 0, 0];
  mopUp();
}
function endDrive(res) {
  const L = G.live,
    c = L.cd;
  if (c && (c[4] || !/^(Half|End)$/.test(res))) {
    L.dr.push([c[0], c[1], c[2], c[3], c[4], c[5], res, Math.max(0, (L.q - c[1]) * 900 + c[2] - Math.round(L.c))]);
    if (L.dr.length > 40) L.dr.shift();
  }
  L.cd = null;
  if (L.log.length > 100) L.log.splice(0, L.log.length - 80);
}
function banner(h, k, s) {
  const L = G.live;
  L.bn = { h, k, s: s || "", n: L.ln, h2: L.q > 2 ? 1 : 0 };
}
function score(o, n) {
  const L = G.live;
  L.s[o] += n;
  L.qs[L.qs.length - 1][o] += n;
}
function p2(o) {
  const L = G.live;
  return cl(0.45 + (rate(L.t[o]).o - rate(L.t[1 - o]).d) * 0.008 + (o === L.u ? gq() * 0.5 : 0), 0.1, 0.9);
}
// ARC hook: arcade.js may move a number for a snap the player just played. Without it, or when skipped, v comes back untouched.
const arH = (k, v, ...a) => (typeof ARCADE === "undefined" ? v : ARCADE[k](v, ...a));
const xpP = () => 0.965 + WX[G.live.wx.k].fg * 0.3;
function pat(n) {
  const L = G.live,
    o = L.p;
  L.np++;
  if (n === 1) {
    if (R() < xpP() + (o === L.u ? gq() * 0.1 : 0)) {
      score(o, 1);
      say(pb("xp", { k: sn(lineup()[o][9][0].n) }));
    } else {
      say(pb("xm"), "t");
      addMo(1 - o, 6);
    }
  } else if (R() < arH("f", p2(o), o)) {
    score(o, 2);
    addMo(o, 8);
    say(pick(["Two-point try is good.", "They get in. Two points.", "Pushed across. The two-point try is good."]), "s");
  } else {
    addMo(1 - o, 8);
    say(pick(["Two-point try fails.", "Stopped short. No two.", "The two-point throw is knocked away."]), "t");
  }
  post(o);
}
function post(o) {
  const L = G.live;
  if (L.ot) return endOT();
  L.ko = o;
  L.p = o;
}
// Side i takes a kick all the way back.
function runBack(i, t) {
  const L = G.live;
  L.p = i;
  score(i, 6);
  addMo(i, 30);
  say(t, "s");
  banner("Kick return touchdown", "s", T[L.t[i]].n);
  L.k2 = 1;
  L.dr.push([i, L.q, Math.round(L.c), 1, 0, 99, "Return TD", 12]);
  L.cd = null;
}
const onsP = (s) => 0.17 + (s === G.live.u ? G.sk.day * 0.012 : 0),
  onsS = () => 0.34 + G.sk.day * 0.012;
function kick(s, on) {
  const L = G.live;
  L.p = s;
  L.np++;
  if (on) {
    if (R() < (on === 2 ? onsS() : onsP(s)) + (s === L.u ? gq() * 0.3 : 0)) {
      addMo(s, 22);
      say(pick(["Onside kick recovered by the kicking team.", "It takes one big hop and the kicking team falls on it."]), "g");
      banner("Onside kick recovered", "g");
      L.y = 48;
      L.dn = 1;
      L.ds = 10;
      L.dv = (L.dv || 0) + 1;
      newDrive();
      return;
    }
    addMo(1 - s, on === 2 ? 14 : 4);
    say("Onside kick, recovered by the receiving team.");
    turn(on === 2 ? 57 : 55);
    return;
  }
  tick(5);
  if (R() < arH("f", 0.012, 1 - s)) {
    const r = lineup()[1 - s][1][0];
    runBack(
      1 - s,
      pick([
        `${sn(r.n)} takes the kickoff all the way back.`,
        `${sn(r.n)} catches it at the goal line, finds a wall of blockers, and does not stop. Touchdown.`,
      ]),
    );
    return;
  }
  turn(arH("ret", R() < 0.7 ? 25 : ri(16, 42), 1)); // ARC
}
function turn(y) {
  const L = G.live;
  if (L.ot) return endOT();
  L.p = 1 - L.p;
  L.y = Math.round(cl(y, 1, 99));
  L.dn = 1;
  L.ds = Math.min(10, 100 - L.y);
  L.dv = (L.dv || 0) + 1;
  newDrive();
  if (R() < 0.1 && L.q < 4) say(pb("co", { o: T[L.t[L.p]].n, d: T[L.t[1 - L.p]].n }), "o");
}
function endOT() {
  const L = G.live;
  if (!L.oi) {
    L.oi = 1;
    L.p = 1 - L.p;
    setOT();
    return;
  }
  if (L.s[0] !== L.s[1]) return over();
  L.ot++;
  if (L.ot > 2) {
    const w = R() < winP(L.t[0], L.t[1], 1) ? 0 : 1;
    score(w, 2);
    say(`${T[L.t[w]].n} converts in the two-point shootout.`, "s", w);
    return over();
  }
  L.oi = 0;
  L.p = 1 - L.p;
  say(`Overtime number ${L.ot}.`, "q");
  setOT();
}
function setOT() {
  const L = G.live;
  L.y = 75;
  L.dn = 1;
  L.ds = 10;
  L.dv = (L.dv || 0) + 1;
  L.k2 = 0;
  L.ko = null;
  newDrive();
}
function tick(n) {
  const L = G.live;
  if (L.ot) return;
  L.xs[L.p][9] += Math.round(Math.min(n, Math.max(0, L.c)));
  L.c -= n;
  if (L.c <= 0) {
    L.late = 1;
  }
}
// A play that ends in bounds. Timeouts stop the clock when somebody needs it stopped.
function tickP(n, o) {
  const L = G.live,
    d = 1 - o,
    df = L.s[o] - L.s[d];
  if (L.ot) return;
  const nto = L.nto;
  L.nto = 0;
  const use = (i) => {
    L.to[i]--;
    n = ri(5, 8);
    say(`Timeout, ${T[L.t[i]].n}. ${L.to[i] ? L.to[i] + " left" : "That was the last one"}.`, "o", i);
  };
  if (nto && L.to[o] > 0) {
    use(o);
    return tick(Math.min(n, Math.max(1, L.c - 3)));
  }
  // fewer drives, so scores stay in the teens and twenties. Late in a half every second is real and nothing is added.
  if (n > 14 && L.c > ((L.q & 1) ? 0 : 180)) n += 5;
  if (n > 14 && L.c > 8) {
    if (L.q === 4 && df > 0 && df <= 8 && L.c <= 165 && L.to[d] > 0 && (d === L.u && L.tm != null ? L.tm === 1 : true)) use(d);
    else if (
      L.to[o] > 0 &&
      ((L.q === 4 && df < 0 && df >= -16 && L.c <= 100) ||
        (L.q === 2 && L.c <= 70 && (L.hur === (L.dv || 0) || (o !== L.u && L.y > 45))))
    )
      use(o);
  }
  tick(n);
}
function clockCheck() {
  const L = G.live;
  if (!L || L.over || L.dec || L.k2 || !L.late || L.ot) return;
  L.late = 0;
  if (L.q === 4) {
    if (L.s[0] === L.s[1]) {
      endDrive("End");
      L.q = 5;
      L.ot = 1;
      L.oi = 0;
      L.ko = null;
      L.qs.push([0, 0]);
      L.wq.push(L.w.length);
      say("Tied after four. Overtime.", "q");
      banner("Overtime", "q");
      L.p = ri(0, 1);
      setOT();
    } else over();
    return;
  }
  L.q++;
  L.c = 900;
  L.qs.push([0, 0]);
  L.wq.push(L.w.length);
  quarterUp();
  if (L.q === 3) {
    L.to = [3, 3];
    L.h1 = JSON.parse(JSON.stringify([L.st, L.xs]));
    endDrive("Half");
    L.bn = null;
    say(`Halftime. ${T[L.t[0]].n} ${L.s[0]}, ${T[L.t[1]].n} ${L.s[1]}.`, "q");
    L.p = L.f;
    turn(25);
    L.ko = null;
    L.hur = -1;
    aiHalf(1 - L.u);
    if (L.auto || !askLv()) aiHalf(L.u);
    else askHalf();
  } else say(`End of the ${ordn(L.q - 1)}.`, "q");
}
// Players who were told to sit for a while come back. b[2] marks a sore one, who can aggravate it.
function quarterUp() {
  const L = G.live;
  L.back = L.back.filter((b) => {
    if (b[1] > L.q) return true;
    const p = P(b[0]);
    if (p && p.sat) {
      delete p.sat;
      LU = null;
      if (b[2] && R() < 0.15) {
        p.inj = ri(3, 6);
        say(`${sn(p.n)} tries it in the fourth and pulls up. Out ${plural(p.inj - 1, "week")}.`, "b", L.u);
      } else say(`${sn(p.n)} is back on the field.`, "d", L.u);
    }
    return false;
  });
}

/* ---------- running a play ---------- */
// A great throw is worth about 25 points of matchup, an awful one costs as much. Works for your offense and your defense.
function withQ(X, o) {
  const L = G.live,
    q = gq() * (o === L.u ? 1 : -1);
  L.gq = null;
  if (q) {
    X.run += q * 40;
    X.D += q * 50;
  }
  return X;
}
function play(Q, o, d) {
  const L = G.live,
    call = L.call,
    qb = Q[o][0][0],
    y0 = L.y,
    dn0 = L.dn,
    ds0 = L.ds,
    X = withQ(ctx(o), o),
    x = arH("r", roll(X, call, L.dn, L.ds, L.y, R)), // ARC: a played snap brings its own result: who had it (who), who stopped him (tk), out of bounds (ob), the words (tx)
    dt = x.ob ? ri(5, 9) : ri(24, 37) * X.tp,
    t = T[L.t[o]].n,
    dd = T[L.t[d]].n,
    us = o === L.u;
  L.call = null;
  L.np++;
  const xs = L.xs[o];
  if (dn0 === 3) xs[4]++;
  L.d3 = dn0 === 3;
  if (L.cd) L.cd[4]++;
  L.m *= 0.985;
  const def = [...Q[d][5].slice(0, 4), ...Q[d][6].slice(0, 3), ...Q[d][7].slice(0, 2), ...Q[d][8].slice(0, 2)],
    yd = (g) => {
      if (L.cd) L.cd[5] += g;
    },
    star = us && L.key === "star";
  if (x.t === "R" || x.t === "F") {
    const mob = qb && qb.a === 1,
      car = x.who || wpick([Q[o][1][0], Q[o][1][1] || Q[o][1][0], qb], (p, i) => [0.52 + (star ? 0.14 : 0), 0.32, mob ? 0.22 : 0.05][i]),
      tk = x.tk || wpick(def, (p, i) => (i > 3 && i < 7 ? 4 : 1.6)),
      g = x.g;
    xs[0]++;
    L.st[o][0] += g;
    yd(g);
    gst(car, 5, 1);
    gst(car, 6, g);
    gst(tk, 11, 1);
    tickP(dt, o);
    if (x.t === "F") {
      const V = { k: "fum", tx: x.tx, y: y0, g, id: car.i, r: sn(car.n), tk: sn(tk.n) };
      if (us && !x.tx && L.to[o] > 0 && !L.seen.chl && !L.ot && can("chl") && y0 + g < 97 && y0 + g > 2 && R() < 0.3) {
        L.seen.chl = 1;
        const p = 0.25 + R() * 0.4;
        askC(
          "chl",
          `${sn(car.n)} lost it. Or was he down?`,
          `The officials say ${dd} ball at ${yl(cl(y0 + g, 1, 99))}. The booth has one angle, and his knee is close.`,
          [
            ["y", "Challenge it", `${pc(p)} to get the ball back. Lose and it costs a timeout`],
            ["n", "Let it go", "Keep all your timeouts, send out the defense"],
          ],
          { V, p, b: "y", pid: car.i, w: "p" },
        );
        return;
      }
      fumLost(o, V);
      return;
    }
    const V = { r: sn(car.n), t: sn(tk.n), y: ys(g), g: ys(g), L: g < 0 ? `Loss of ${-g}.` : "No gain.", o: t, d: dd },
      go = y0 + g >= 100;
    gain(g, o, x.tx || pb(go ? (g > 9 ? "rT" : "rt") : g <= 0 ? "r0" : g < 4 ? "r1" : g < 9 ? "r2" : g < 18 ? "r3" : "r4", V), car, 7);
    return;
  }
  xs[1]++;
  if (x.t === "S") {
    const l = -x.g,
      s = x.tk || wpick(def, (p, i) => (i < 4 ? (p.a === 1 ? p.o - 50 : 12) : i < 7 ? 14 + X.bz * 18 : 3 + X.bz * 8));
    gst(s, 12, 1);
    gst(s, 11, 1);
    xs[3]++;
    xs[1]--;
    L.qc[o] += 0.35;
    addMo(d, 8);
    tickP(dt, o);
    L.st[o][1] -= l;
    yd(-l);
    if (L.y - l <= 0) {
      score(d, 2);
      addMo(d, 20);
      say(`Safety. ${sn(s.n)} buries ${sn(qb.n)} in the end zone.`, "s", d, "sk");
      banner("Safety", "s", dd);
      if (L.ot) return over();
      endDrive("Safety");
      turn(35);
      return;
    }
    L.y -= l;
    L.dn++;
    L.ds += l;
    say(x.tx || pb("s", { t: sn(s.n), q: sn(qb.n), l }), "b", null, "sk");
    if (L.dn > 4) return downs();
    return hurt(qb, o);
  }
  gst(qb, 1, 1);
  const tg = x.who ? seenBy(x.who) : target(Q[o], x, star, mod(d, "dbl")),
    cv = x.tk || wpick(def, (p, i) => (i > 6 ? 5 : i > 3 ? 2 : 0.2));
  if (x.t === "I") {
    const s = x.tk || wpick(def, (p, i) => (i > 6 ? p.o - 50 : i > 3 ? 9 : 1));
    gst(qb, 4, 1);
    gst(s, 13, 1);
    tick(8);
    L.st[o][3]++;
    L.qc[o] += 2.2;
    addMo(d, 24);
    if (us) L.ints = (L.ints || 0) + 1;
    if (x.six) {
      score(d, 6);
      addMo(d, 14);
      say(`Intercepted by ${sn(s.n)}, and he takes it all the way back.`, "s", d, "six");
      banner("Interception, touchdown", "s", dd);
      if (L.ot) return over();
      endDrive("INT TD");
      L.p = d;
      L.k2 = 1;
      return;
    }
    say(x.tx || pb("i", { q: sn(qb.n), t: sn(s.n) }), "t", null, "int");
    banner("Interception", "t", dd + " ball");
    endDrive("INT");
    turn(L.y + x.g >= 100 ? 20 : cl(100 - L.y - x.g, 3, 97));
    return;
  }
  if (x.t === "N") {
    tick(6);
    L.dn++;
    L.qc[o] += 0.12;
    say(x.tx || pb(x.deep ? "nd" : "n", { q: sn(qb.n), w: sn(tg.n), t: sn(cv.n) }));
    if (L.dn > 4) downs();
    return;
  }
  const g = x.g;
  tickP(dt, o);
  xs[2]++;
  L.st[o][1] += g;
  yd(g);
  L.qc[o] = Math.max(-2, L.qc[o] - (g > 14 ? 0.8 : 0.18));
  gst(qb, 0, 1);
  gst(qb, 2, g);
  gst(tg, 8, 1);
  gst(tg, 9, g);
  gst(cv, 11, 1);
  const go = y0 + g >= 100,
    V = { q: sn(qb.n), w: sn(tg.n), t: sn(cv.n), y: ys(g), L: g < 0 ? `Loss of ${-g}.` : "No gain.", o: t, d: dd },
    dv = L.dv;
  gain(
    g,
    o,
    x.tx
      ? x.tx
      : go
      ? pb(g > 19 ? "pT" : "pt", V)
      : call === "flea" && g > 0
        ? pb("fl", V)
        : pb(g <= 0 ? "p0" : g < 7 ? "p1" : g < 18 ? "p2" : "p3", V),
    tg,
    10,
    qb,
  );
  if (
    !us &&
    !x.tx &&
    !go &&
    g >= 14 &&
    !L.dec &&
    !L.over &&
    !L.ot &&
    askLv() === 2 &&
    L.to[d] > 0 &&
    !L.seen.chl &&
    L.dv === dv &&
    can("chl") &&
    R() < 0.11
  ) {
    L.seen.chl = 1;
    const p = 0.2 + R() * 0.45;
    askC(
      "chl",
      `Did ${sn(tg.n)} have control?`,
      `Ruled a catch for ${g} at ${yl(L.y)}. Your analyst upstairs is shouting two different things.`,
      [
        ["y", "Challenge the catch", `${pc(p)} it comes back. Lose and it costs a timeout`],
        ["n", "Save the timeout", `You have ${L.to[d]} for this half`],
      ],
      { V: { k: "cat", y: y0, dn: dn0, ds: ds0, g, qb: qb.i, tg: tg.i }, p, b: p > 0.4 ? "y" : "n", w: "p" },
    );
  }
}
// ARC: the man a played snap was thrown to counts as a target like any other.
function seenBy(p) {
  const L = G.live,
    a = (L.ps[p.i] = L.ps[p.i] || { t: G.t[L.t[0]].r.includes(p) ? 0 : 1 });
  a.tg = (a.tg || 0) + 1;
  return p;
}
// Who the ball goes to. Better players get open more, but every look he gets draws another defender,
// so a star has eight catches on a good day and not sixteen. Slots: four receivers, two tight ends, two backs.
function target(q, x, star, dbl) {
  const L = G.live,
    [w, t, b] = [q[2], q[3], q[1]],
    C = [w[0], w[1], w[2], w[3], t[0], t[1], b[0], b[1]],
    S = x.deep ? [1.35, 1.15, 0.85, 0.35, 0.45, 0.05, 0.05, 0] : [1.15, 1, 0.85, 0.32, 0.72, 0.18, 0.55, 0.22];
  if (star) S[0] += 0.3;
  S[0] -= dbl;
  const n = C.map((p) => (p ? (L.ps[p.i] || {}).tg || 0 : 0)),
    all = sum(n),
    p = wpick(C, (p, i) => (p ? (Math.max(4, p.o - 48) * Math.max(0.1, S[i])) / (1 + Math.max(0, n[i] - all * 0.14) * 0.1) : 0)) || w[0],
    a = (L.ps[p.i] = L.ps[p.i] || { t: G.t[L.t[0]].r.includes(p) ? 0 : 1 });
  a.tg = (a.tg || 0) + 1;
  return p;
}
function fumLost(o, V) {
  const L = G.live,
    d = 1 - o;
  L.st[o][3]++;
  if (o === L.u) L.fm = V.id; // STORY: who dropped it
  addMo(d, 24);
  say(V.tx || pb("f", { r: V.r, t: V.tk, d: T[L.t[d]].n }), "t", null, "fum");
  banner("Fumble", "t", T[L.t[d]].n + " ball");
  endDrive("Fumble");
  turn(cl(100 - V.y - V.g, 2, 98));
}
function downs() {
  const L = G.live;
  addMo(1 - L.p, 18);
  say(pick(["Turnover on downs.", "They come up short. Turnover on downs.", "That is four. Turnover on downs."]), "t");
  banner("Turnover on downs", "t", T[L.t[1 - L.p]].n + " ball");
  endDrive("Downs");
  turn(100 - L.y);
}
function gain(g, o, txt, who, k, qb) {
  const L = G.live;
  L.y += g;
  if (g >= 18) {
    L.xs[o][7]++;
    addMo(o, 9);
  }
  if (L.y <= 0) {
    score(1 - o, 2);
    addMo(1 - o, 20);
    say(txt + " Dropped in his own end zone. Safety.", "s", 1 - o);
    banner("Safety", "s", T[L.t[1 - o]].n);
    if (L.ot) return over();
    endDrive("Safety");
    turn(35);
    return;
  }
  if (L.y >= 100) {
    if (L.d3) L.xs[o][5]++;
    L.xs[o][6]++;
    gst(who, k, 1);
    if (qb) {
      gst(qb, 3, 1);
      L.qc[o] = Math.max(-2, L.qc[o] - 1);
    }
    score(o, 6);
    addMo(o, 20);
    say(txt, "s", null, "td");
    banner("Touchdown " + T[L.t[o]].n, "s", `${sn(who.n)}, ${ys(g)}`);
    endDrive("TD");
    if (L.ot && L.oi && L.s[o] > L.s[1 - o]) return post(o);
    L.k2 = 1;
    return;
  }
  L.ds -= g;
  if (L.ds <= 0) {
    if (L.d3) L.xs[o][5]++;
    L.xs[o][6]++;
    L.dn = 1;
    L.ds = Math.min(10, 100 - L.y);
    say(txt + " " + pick(["First down at ", "First down, ", "New set of downs at "]) + yl(L.y) + ".", g >= 18 ? "g" : "");
  } else {
    L.dn++;
    say(txt, g >= 18 ? "g" : "");
    if (L.dn > 4) return downs();
  }
  hurt(who, o);
}
function hurt(p, o) {
  const L = G.live;
  if (!p || R() > (p.t === 7 ? 0.02 : 0.008) * (o === L.u ? (1 - G.f.md * 0.04) * dl("inj") : 1)) return;
  if (o === L.u && !L.auto && askLv() && p.o > 66 && !L.dec && avail(p)) {
    const bk = lineup()[o][p.p].find((x) => x !== p && avail(x)),
      big = p.p === 0 || p.o >= rate(G.u).v + 2;
    if ((L.seen.k_inj || 0) < askLv() && !(L.mop || [])[o] && can("inj") && (askLv() === 2 || big)) {
      const v = bk ? `${sn(bk.n)} (${bk.o}) steps in` : "Nobody good behind him";
      askC(
        "inj",
        lineNew("inj", [
          `${p.n} is slow to get up`,
          `${p.n} is limping and pretending he is not`,
          `${p.n} has not left the bench since that hit`,
          `${p.n} says it is his good knee`,
          `${p.n} just walked into the wrong huddle, on one leg`,
        ]),
        `Your ${POS[p.p]} (${p.o}) says he can go. The trainer is not so sure.`,
        [
          ["sit", "Hold him out", `${v}. He is ready next week`],
          ...(L.q < 4 ? [["spot", "Rest him until the fourth", `${v} until then. 15% he aggravates it when he returns`]] : []),
          ["play", "Let him play", "60% he is fine and the sideline loves it. 40% he is out 5 to 10 weeks"],
        ],
        { id: p.i, pid: p.i, b: "sit", w: "x" },
      );
      return;
    }
    p.inj = 1;
    LU = null;
    say(`${sn(p.n)} is held out by the trainer. He should be fine next week.`, "b");
    return;
  }
  p.inj = ri(2, 5);
  LU = null;
  say(`${sn(p.n)} is helped off and will not return.`, "b");
}

/* ---------- asking ---------- */
const lead_ = (L) => L.s[L.u] - L.s[1 - L.u],
  toS = (n) => plural(n, "timeout");
// p: b default choice, ev win chance by option, w when to grade it (p next play, d end of drive, x never), pid whose face to show
function askC(k, h, x, o, p) {
  const L = G.live;
  L.dec = { k, h, x, o, ...p };
  L.seen["k_" + k] = (L.seen["k_" + k] || 0) + 1;
  if (typeof sqMark !== "undefined") sqMark(k);
  L.lq = L.np;
}
// Every question the game can stop for goes through askC and lands in L.dec.k with one of these names:
//   4th  fourth down        rz   red zone snap       h2   two-minute drill     def  a stand on defense
//   two  one or two points  half halftime            play one big snap         eoh  last play of a half
//   mlk  finish with a lead ons  onside kick         ice  their game kick      bench pull the starters
//   chl  challenge          inj  a hurt starter      qb   a quarterback in trouble
//   wx   weather            rb   stacked box         pk   a hot receiver       mo   momentum
//   tmp  tempo              tod  late timeouts       hot  a hothead            k56  a very long kick
//   dod  fourth down, or lose                        and the ones in SIDE (stories.js)
// None of them comes twice in a game, but for 4th. The common ones also rest for a few weeks (rest).
// G.gp_ask is how often: 0 never, 1 big moments (4 to 7 a game, never under 3), 2 more. Missing means 1.
const askLv = () => (G.gp_ask == null ? 1 : G.gp_ask),
  MAXC = [0, 7, 12];
// Behind schedule: too few questions for this point of the game, so a smaller moment will do.
function behind() {
  const L = G.live,
    t = (L.q - 1) * 900 + 900 - Math.max(0, L.c),
    n = L.nd || 0;
  return !L.ot && n < (askLv() === 2 ? (t / 3600) * 9 : t < 450 ? 0 : t < 1250 ? 1 : t < 1900 ? 2 : t < 2700 ? 3 : 4);
}
// May this kind of question stop the game now? v is what the moment is worth in win chance (see lvg).
// The fewer stops left, the more a call has to matter. One is always held back for halftime.
function can(k, v = lvg()) {
  const L = G.live,
    a = askLv(),
    n = L.nd || 0;
  if (!a || L.auto) return false;
  // just play a Saturday: football first, questions after three snaps of it
  if (G.tmp && (L.ac || 0) < 3) return false;
  if (arH("own", 0, L.p) && /^(play|rz|def)$/.test(k)) return false; // ARC: you are playing that snap anyway
  // STORY: a kind of question comes once a game. Fourth down may come back once (see ask4).
  if ((L.seen["k_" + k] || 0) >= (k === "4th" ? 2 : 1)) return false;
  // decided, and you have had your three: leave the coach alone
  if (a === 1 && !L.ot && L.q > 2 && Math.abs(lead_(L)) >= 20 && (n > 2 || k !== "bench")) return false;
  const left = MAXC[a] - n - (L.q < 3 ? 1 : 0);
  if (left <= 0) return n < MAXC[a] + 1 && v >= 0.2;
  if (a === 1 && L.q < 3 && n >= 3) return false;
  if (behind()) return true;
  if (a === 1 && L.np - L.lq < 9 && v < 0.13) return false;
  return v >= [0.13, 0.09, 0.06, 0.05, 0.04][Math.min(left, 5) - 1];
}
// Weeks since this kind last came up: 1 when it has rested long enough. G.sq remembers.
const rest = (k, n) => typeof sqOk === "undefined" || sqOk(k, askLv() > 1 ? 1 : n);
// The extra ones are spaced out: one of each kind per game, some snaps apart.
function gate(k, p) {
  const L = G.live;
  if (!can(k) || L.ot || L.seen[k] || L.np - L.lq < 7 || !rest(k, 4)) return false;
  const t = (L.q - 1) * 900 + 900 - L.c;
  if ((L.nd || 0) > 1 + (t / 3600) * 7) return false;
  return R() < p;
}
// How much one touchdown-sized swing is worth right now.
function lvg() {
  const L = G.live;
  if (L.ot) return 1;
  const t = (4 - L.q) * 900 + Math.max(1, L.c),
    b = L.p === L.u ? 1 : -1,
    m = lead_(L),
    gp = gapN();
  return (wpAt(m + 3.5, t, b, 40, 1, 10, gp) - wpAt(m - 3.5, t, b, 40, 1, 10, gp)) / 2;
}
const drvTxt = (z) => `scores ${pc(z.sc)}, gives it away ${pc(z.to)}`;
function starOf(t, ps) {
  const Q = lineup()[t];
  return ps
    .flatMap((p) => Q[p].slice(0, START[p]))
    .filter(avail)
    .sort((a, b) => b.o - a.o)[0];
}
const where = (L) => `${L.s[L.u]}-${L.s[1 - L.u]}, ${L.ot ? "overtime" : clk(L.c) + " left in the " + ordn(L.q)}`;
const fakeP = () => cl(0.56 - G.live.ds * 0.022 + G.sk.day * 0.015, 0.2, 0.7);

// A line nobody has read yet this season. G.sdl remembers which ones were used.
function lineNew(k, L) {
  if (!G.sdl || G.sdl.y !== G.y) G.sdl = { y: G.y };
  let u = G.sdl[k] || [];
  if (u.length >= L.length) u = u.slice(-1);
  const i = pick(L.map((_, i) => i).filter((i) => !u.includes(i)));
  G.sdl[k] = [...u, i];
  return L[i];
}
const S4 = [
    "{qb} is looking at you and not at the punter.",
    "The punter has one shoe on the field.",
    "The chains came up short. So did everyone's patience.",
    "Your line has not walked off yet.",
    "The headset has gone quiet. They are waiting on you.",
    "Somebody in row four has already made this call.",
    "The play clock is not waiting.",
    "The line coach has two fingers up. Nobody knows why.",
    "Both units are half on the field, and they are glaring at each other.",
    "{qb} is holding up a sign that says GO. He made it himself, on the bench.",
    "The punter is warming up very slowly, and looking at you over his shoulder.",
    "An assistant hands you a chart. It is the parking chart.",
    "The kicker has started a conversation with you about his feelings.",
    "Their return man is drifting back. Their linebackers are not.",
    "Your tight end is telling the official that you are going for it. You have not said so.",
    "The band director has his stick up. Even he wants to know.",
    "The whole bench has taken one step forward.",
    "A man behind you says his grandmother would go for it. She is with him. She nods.",
  ],
  S4L = [
    "You may not get the ball back.",
    "There are not many of these left.",
    "Nobody in the building is sitting down.",
    "The bus is already running. You can hear it.",
    "{qb} has not put his helmet back on. He never took it off.",
    "This is the one they will ask you about.",
    "Somebody has started praying in the front row, and he is taking requests.",
    "The other coach has stopped chewing his gum.",
  ];
// Two special fourth downs: a very long kick the kicker wants, and the one where punting is losing.
function ask4x(f, ev, W, ops, go) {
  const L = G.live,
    u = L.u,
    n = 117 - L.y,
    k = lineup()[u][9][0],
    gl = L.ds >= 100 - L.y,
    df = lead_(L);
  if (W && L.q === 4 && L.c < 210 && df < 0 && (df < -3 || f < 0.12) && L.dn === 4 && can("dod", 0.3)) {
    const O = ["run", "short", "deep"].map((c) => [c, odds1(u, c)]),
      st = starOf(u, [2]),
      x = (a) => `${pc(a.fd)} to get it, ${pc(a.td)} to score on it`;
    askC(
      "dod",
      lineNew("dodh", [`4th and ${gl ? "goal" : L.ds}, and there is no fifth`, `4th and ${gl ? "goal" : L.ds}. Kick it away and you lose`, "One play to keep playing", "This is the whole season, on one snap"]),
      `${where(L)}. ${yl(L.y)[0].toUpperCase() + yl(L.y).slice(1)}. ${lineNew("dod", ["Going for it is not the question. How is the question.", "The punter has already sat down.", "You have one card left. Which one?", "Everyone knows you are going. Nobody knows where."])}`,
      [
        ["run", L.ds < 3 ? "Straight ahead" : "Draw it up the middle", x(O[0][1])],
        ["short", "Get it past the sticks", x(O[1][1])],
        ["deep", st ? `Throw it up for ${sn(st.n)}` : "Throw it up", x(O[2][1])],
      ],
      { b: O.sort((a, b) => b[1].fd - a[1].fd)[0][0], w: "p", arc: { run: L.ds < 3 ? "pile" : "run", short: "throw", deep: "jump" } },
    );
    return true;
  }
  if (W && ops.includes("fg") && n >= 50 && n <= 62 && f > 0.14 && k && rest("k56", 5) && can("k56", 0.2)) {
    const g = hsh(L.ln, L.np) < 0.5 ? 1 : -1,
      kn = sn(k.n),
      F = {
        mk: wpAt(df + 3, (4 - L.q) * 900 + L.c - 8, -1, 25, 1, 10),
        ms: wpAt(df, (4 - L.q) * 900 + L.c - 8, -1, Math.max(20, 107 - L.y), 1, 10),
      };
    fx(u, "fg", 0.13 * g, L.dv || 0);
    askC(
      "k56",
      lineNew("k56h", [`${kn} wants to kick it from ${n}`, `${n} yards, says ${kn}, is nothing`, `${kn} is already out there. It is ${n} yards`]),
      `${where(L)}. ${g > 0 ? lineNew("k56a", [`He hit four of five from here in warmups, at this end. The fifth is still going.`, `The flag on that goalpost is blowing out of the stadium, and he saw it before you did.`, `He is not talking. He has picked his spot and wiped his shoe. He was like this before his best one.`]) : lineNew("k56b", [`He missed all three from here in warmups. He says those did not count, because nobody was watching.`, `The flag on that goalpost is blowing straight at him. He says the flag is wrong.`, `He is telling you about one he made in high school. It gets two yards longer while you listen.`])}`,
      [
        ["fg", "Let him kick it", `The chart says ${pc(f)}. The chart was not at warmups. Make it: ${wc(F.mk)} to win. Miss: ${wc(F.ms)}`],
        ["go", gl ? "Go for the touchdown" : "Go for it", `${pc(go)}. Make it: ${wc(W.mk)} to win. Miss: ${wc(W.ms)}`],
        ...(ops.includes("pu") ? [["pu", "Punt it away", `Leaves you ${wc(W.pu)} to win. ${kn} will not look at you until Monday`]] : []),
      ],
      { b: ops.includes("pu") ? "pu" : "go", w: "p", pid: k.i, arc: { fg: "kick", go: L.ds <= 2 ? "pile" : "throw" } },
    );
    return true;
  }
  return false;
}
function ask4(f) {
  const L = G.live,
    u = L.u,
    diff = lead_(L),
    t = (4 - L.q) * 900 + L.c,
    ot = L.ot,
    lt = L.q >= 4 && L.c < 300 && diff < 0,
    gl = L.ds >= 100 - L.y,
    go = odds1(u, null).fd,
    ff = fakeP(),
    gp = gapN();
  const W = ot
    ? null
    : {
        mk: gl ? wpAt(diff + 6.96, t - 8, -1, 25, 1, 10, gp) : wpAt(diff, t - 25, 1, Math.min(97, L.y + L.ds + 3), 1, 10, gp),
        ms: wpAt(diff, t - 20, -1, 100 - L.y, 1, 10, gp),
        fk: wpAt(diff + 3, t - 8, -1, 25, 1, 10, gp),
        fm: wpAt(diff, t - 8, -1, Math.max(20, 107 - L.y), 1, 10, gp),
        pu: wpAt(diff, t - 9, -1, cl(100 - L.y - 41, 12, 90), 1, 10, gp),
      };
  const ev = {
    go: W ? go * W.mk + (1 - go) * W.ms : go,
    fg: W ? f * W.fk + (1 - f) * W.fm : f,
    pu: W ? W.pu : 0,
    fk: W ? ff * W.mk + (1 - ff) * W.ms : 0,
  };
  ev.ffg = ev.fk;
  const ops = ["go"],
    fgo = f > 0.12 && L.y >= 57 && !(ot && L.oi && diff < -3);
  if (fgo) ops.push("fg");
  if (!ot && L.y < 72) ops.push("pu");
  const s = ops.map((k) => ev[k]).sort((a, b) => b - a),
    gap = s[0] - (s[1] || 0),
    big = ot || lt || (W.mk - W.ms > 0.2 && gap < 0.035) || (L.q === 4 && Math.abs(diff) <= 8 && gap < 0.05);
  if ((L.y < 30 && !lt && !ot) || !can("4th", W ? W.mk - W.ms : 1)) return false;
  // before the fourth quarter a call that moves nothing is left to the staff: a better one will come
  if (W && L.q < 4 && s[0] - s[s.length - 1] < 0.0151) return false;
  // and nobody needs you once it is won
  if (W && s[s.length - 1] > 0.96) return false;
  // a real question: the choices are close, or nobody has asked you anything for a while
  if (!big && !((gap < 0.03 || (behind() && L.y > 44)) && (L.ds <= 6 || fgo))) return false;
  const sit4 = ops.join() + "|" + ops.slice().sort((a, b) => ev[b] - ev[a])[0];
  if (L.seen.k_4th && !ot && !lt && (L.q < 4 || L.f4 === sit4)) return false; // the same choice again is no choice
  if (ask4x(f, ev, W, ops, go)) return true;
  L.f4 = sit4;
  const wt = (a, b) => (W ? `. Make it: ${wc(a)} to win. Miss: ${wc(b)}` : ""),
    fake =
      !ot && !L.seen.fk && L.ds <= 8 && L.y > 35 && hsh(L.ln, L.y) < 0.55
        ? L.y < 72
          ? "fk"
          : f > 0.35 && L.y < 93
            ? "ffg"
            : 0
        : 0;
  const op = [["go", gl ? lineNew("4gl", ["Go for the touchdown", "Try to punch it in", "Leave them out there and score"]) : lineNew("4go", ["Go for it", "Keep the offense out there", "Go get it", "Wave the punter off"]), pc(go) + wt(W && W.mk, W && W.ms)]];
  if (fgo) op.push(["fg", lineNew("4fg", [`${117 - L.y}-yard field goal`, `Kick it from ${117 - L.y}`, `Take the three, from ${117 - L.y}`, `Send the kicker, ${117 - L.y} yards`]), pc(f) + wt(W && W.fk, W && W.fm)]);
  if (!ot && L.y < 72) op.push(["pu", lineNew("4pu", ["Punt it away", "Kick it back to them", "Punt, and trust the defense", "Send the punter"]), `Leaves you ${wc(W.pu)} to win. No surprises`]);
  if (fake === "fk") op.push(["fk", "Fake the punt", `${pc(ff)}. You can only try this once a game`]);
  if (fake === "ffg") op.push(["ffg", "Fake the field goal", `${pc(ff)}. The holder has been asking since August`]);
  const E = {};
  let h4 = "";
  op.forEach((q) => (E[q[0]] = Math.round((ot ? ev[q[0]] || 0 : cl(ev[q[0]] || 0, 0.01, 0.99)) * 100)));
  askC(
    "4th",
    (h4 = lineNew("4h", [
      `4th and ${gl ? "goal" : L.ds} at ${yl(L.y)}`,
      `4th and ${gl ? "goal" : L.ds}. Your turn, coach`,
      `${gl ? plural(100 - L.y, "yard") + " to score" : plural(L.ds, "yard") + " short"} at ${yl(L.y)}`,
      `Fourth down at ${yl(L.y)}, ${gl ? "and goal" : L.ds + " to go"}`,
    ])),
    `${where(L)}. ${/^4th.* at /.test(h4) ? "" : `4th and ${gl ? "goal" : L.ds} at ${yl(L.y)}. `}${lineNew(lt ? "4l" : "4th", lt ? S4L : S4).replace("{qb}", sn(lineup()[u][0][0].n))}`,
    op,
    { b: ops.slice().sort((a, b) => ev[b] - ev[a])[0], ev: E, w: "p" },
  );
  return true;
}

// Returns true when it stopped the game for a question.
function situations(o) {
  const L = G.live,
    u = L.u,
    Q = lineup(),
    me_ = lead_(L),
    on = T[L.t[1 - u]].n,
    op = 1 - u,
    dv = L.dv || 0,
    lv = askLv(),
    close = Math.abs(me_) <= 8;
  if (!lv) return false;
  if (askBench()) return true;
  if (typeof sideAsk !== "undefined" && sideAsk(1)) return true; // STORY: calls that only fit right now
  const slow = behind();
  const S = { y: L.y, ds: L.ds },
    dz = (i, E, s = S) => drvTxt(oddsD(i, E, s));
  if (o === u) {
    const qb = Q[u][0][0],
      bq = Q[u][0][1];
    if (L.q === 2 && L.dn < 4 && (L.dn === 1 || slow) && L.c <= 118 && L.c > 28 && L.y < 78 && !L.seen.h2 && rest("h2", 2) && can("h2")) {
      L.seen.h2 = 1;
      const C = { ...S, c: L.c };
      askC(
        "h2",
        lineNew("h2", [
          `${clk(L.c)} before the half. Go or go in?`,
          `${clk(L.c)} on the clock and ${plural(100 - L.y, "yard")} of grass`,
          `${clk(L.c)} left, and the band is lining up in your way`,
          `Do you want these last ${clk(L.c)}?`,
          `${clk(L.c)}. Greedy or careful?`,
        ]),
        `Ball at ${yl(L.y)}, ${toS(L.to[u])}. ${L.f === u ? "You get it back after the break." : `${on} gets it after the break.`}`,
        [
          ["hur", lineNew("h2a", ["Run the two-minute offense", "Hurry up and go get points", "No huddle, sideline throws"]), "Drive " + dz(u, [], { ...C, hur: 1 })],
          ["safe", lineNew("h2b", ["Draws and screens, see what happens", "One draw, then decide", "Hand it off and keep an eye open"]), "Drive " + dz(u, [[u, "pr", -0.25]], C)],
          ["knee", lineNew("h2c", ["Take a knee and regroup", "Kneel. Go inside", "Let it run out"]), "No points, no trouble, straight to halftime"],
        ],
        { b: "safe", w: "d" },
      );
      return true;
    }
    if (L.q === 4 && me_ > 0 && me_ <= 16 && L.dn === 1 && L.c < 440 && L.c > 100 && !L.seen.mlk && (lv === 2 || close || slow) && rest("mlk", 2) && can("mlk")) {
      L.seen.mlk = 1;
      const x = (E) => {
        const z = oddsD(u, E, S);
        return `Burns about ${clk(Math.min(L.c, z.t))}, ${drvTxt(z)}`;
      };
      askC(
        "mlk",
        lineNew("mlk", [
          `Up ${me_} with ${clk(L.c)} to go`,
          `You have the ball, the lead and ${clk(L.c)}`,
          `${clk(L.c)} to hide the ball from ${on}`,
          `A lead of ${me_}, and ${clk(L.c)} to be nervous in`,
        ]),
        `${on} has ${toS(L.to[op])}. ${lineNew("mlkx", ["How do you want to finish this?", "Their fans have started to leave. Not all of them.", "Your defense would love to sit down for a while.", "Somebody on your bench is already smiling. Make him stop."])}`,
        [
          [
            "milk",
            lineNew("mlka", ["Sit on it", "Run it and walk back slowly", "Grind the clock down"]),
            x([
              [u, "pr", -0.24],
              [u, "tp", 0.3],
            ]),
          ],
          ["bal", lineNew("mlkb", ["Run the offense", "Same plays as all day", "Call it like it is the second quarter"]), x([])],
          [
            "step",
            lineNew("mlkc", ["Throw to finish them", "Go score again", "Keep throwing"]),
            x([
              [u, "pr", 0.22],
              [u, "px", 2],
            ]),
          ],
        ],
        { b: "bal", w: "d" },
      );
      return true;
    }
    if (
      ((L.q === 4 && L.dn === 3 && L.ds >= 2 && ((close && L.c < 420) || slow)) || (L.q === 3 && slow && L.dn === 3)) &&
      !L.seen.t3 &&
      L.np - L.lq > 1 &&
      rest("play", 3) &&
      can("play")
    ) {
      L.seen.t3 = (L.seen.t3 || 0) + 1;
      const r = odds1(u, "run"),
        s = odds1(u, "short"),
        p = odds1(u, "deep"),
        x = (a) => `Converts ${pc(a.fd)}, turned over ${pc(a.to)}`,
        st = starOf(u, [2]);
      askC(
        "play",
        `3rd and ${L.ds >= 100 - L.y ? "goal" : L.ds}, ${L.q === 4 ? "fourth" : "third"} quarter`,
        `${where(L)}. ${lineNew("t3", ["Your coordinator has it narrowed to three and wants you to pick.", "The crowd has stopped eating.", "Their pass rushers are leaning so far forward that they are nearly lying down.", "Everybody up in the booth is talking at once, and none of it is English.", "Get this one and the defense gets to sit down."])}`,
        [
          ["run", lineNew("t3a", ["Run it", "Hand it off and trust them", "Draw play"]), x(r) + ". Clock keeps moving"],
          ["short", lineNew("t3b", ["Quick game", "Slant to the sticks", "Three steps and throw"]), x(s)],
          ["deep", `Take the shot to ${st ? sn(st.n) : "the post"}`, `${x(p)}. Big gain ${pc(p.bg)}`],
        ],
        { b: s.fd > r.fd ? "short" : "run", w: "p" },
      );
      return true;
    }
    // inside the 20: one snap, your call, once a half
    if (L.y >= 80 && L.y < 98 && L.dn < 3 && L.seen.rz !== (L.q < 3 ? 1 : 2) && !L.ot && !(L.mop || [])[u] && rest("rz", 3) && can("rz")) {
      L.seen.rz = L.q < 3 ? 1 : 2;
      const x = (k) => {
          const a = odds1(u, k),
            d = oddsD(u, [], { y: L.y, dn: L.dn, ds: L.ds, call: k }, 1500);
          return `Touchdown on this snap ${pc(a.td)}. The whole drive: touchdown ${pc(d.td)}, no points ${pc(1 - d.sc)}`;
        },
        st = starOf(u, [2, 3]);
      askC(
        "rz",
        lineNew("rzh", [`${100 - L.y} yards from the end zone`, `Knocking on the door at ${yl(L.y)}`, `You can smell the paint from ${yl(L.y)}`, `${100 - L.y} yards. Settle for three, or do not`, `${ordn(L.dn)} down, and the end zone is right there`]),
        `${where(L)}. ${ordn(L.dn)} and ${L.ds >= 100 - L.y ? "goal" : L.ds}. ${lineNew("rz", ["It gets crowded down here.", "Eleven of them, and not much grass.", "The student section behind the posts is waving things.", "Their safeties have nowhere left to back up to.", "The tight end is already pointing at somebody.", "Field goals have been lonely lately.", "Your line coach has taken his headset off.", "One missed tackle settles it.", "The band has stopped playing to watch."])}`,
        [
          ["run", lineNew("rza", ["Pound it", "Straight ahead", "Behind your biggest man", "Toss it outside"]), x("run")],
          ["short", lineNew("rzb", ["Quick throw", "Rub route underneath", "Tight end, in the flat", "Slant, right now"]), x("short")],
          ["deep", `End zone, to ${st ? sn(st.n) : "the corner"}`, x("deep")],
        ],
        { b: "short", w: "p" },
      );
      return true;
    }
    const qs = L.ps[qb.i] || {};
    if (!L.seen.qb && bq && avail(bq) && ((L.ints || 0) >= 2 || (L.qc[u] >= 4 && (qs[1] || 0) >= 9)) && (lv === 2 || L.q > 2) && can("qb")) {
      L.seen.qb = 1;
      const like = Math.round(qb.o - Math.max(0, L.qc[u]) / 0.42);
      askC(
        "qb",
        (L.ints || 0) >= 2
          ? lineNew("qbi", [`${qb.n} has ${L.ints} interceptions`, `${qb.n} has completed ${L.ints} to the wrong team`, `${L.ints} picks, and ${sn(qb.n)} will not take his helmet off`])
          : lineNew("qbg", [`${qb.n} is ${qs[0] || 0} for ${qs[1] || 0} and seeing ghosts`, `${qb.n} just threw to an official`, `${sn(qb.n)} is ${qs[0] || 0} for ${qs[1] || 0}, and he is counting too`]),
        `He is ${an(qb.o)} playing like ${an(like)}. ${bq.n}, rated ${bq.o}, is warming up and trying to look casual.`,
        [
          ["stay", "Stick with him", "50% he snaps out of it now. His mood goes up either way"],
          [
            "easy",
            "Shorten the menu",
            "Quick throws and fewer deep balls the rest of the way. Fewer sacks and picks, fewer big plays",
          ],
          ["sit", `Go to ${sn(bq.n)}`, `A fresh ${bq.o}. The starter will remember it`],
        ],
        { pid: qb.i, b: like < bq.o - 2 ? "sit" : "stay", w: "x" },
      );
      return true;
    }
    if (L.dn === 1 && L.wxn && !L.seen.wx && can("wx")) {
      L.seen.wx = 1;
      askC(
        "wx",
        L.wx.k === "snow" ? lineNew("wxs", ["It is snowing now, and it means it", "Somebody turned the snow on", "The yard lines are disappearing"]) : lineNew("wxr", ["Here comes the rain", "The sky just gave up", "It is raining sideways", "Your playbook is getting wet"]),
        `${WX[L.wx.k].e}. Both sidelines are digging for dry towels. ${sn(qb.n)} is blowing on his hands.`,
        [
          [
            "gnd",
            "Keep it on the ground",
            "Drive " +
              dz(u, [
                [u, "pr", -0.2],
                [u, "deep", -0.1],
              ]),
          ],
          ["same", "Stay with the plan", "Drive " + dz(u, [])],
          [
            "bomb",
            "Their corners are slipping too",
            "Drive " +
              dz(u, [
                [u, "deep", 0.14],
                [u, "pr", 0.1],
              ]),
          ],
        ],
        { b: "same", w: "d" },
      );
      return true;
    }
    const rb = Q[u][1][0],
      rs = L.ps[rb.i] || {};
    if (L.dn === 1 && (rs[6] || 0) >= 52 && rs[6] / rs[5] >= 4.4 && gate("rb", 0.5)) {
      L.seen.rb = 1;
      fx(op, "rd", 6);
      fx(op, "pd", -5);
      askC(
        "rb",
        lineNew("rbh", [`They have moved a safety down for ${sn(rb.n)}`, `${on} has had enough of ${sn(rb.n)}`, `Eight men are staring at ${sn(rb.n)}`]),
        `He has ${plural(rs[6], "yard")} on ${plural(rs[5], "carry")}, and ${on} would like that to stop. Their run defense is up 6, their pass defense down 5.`,
        [
          ["feed", "Give it to him anyway", "Drive " + dz(u, [[u, "pr", -0.2]])],
          [
            "pa",
            "Fake it to him and throw",
            "Drive " +
              dz(u, [
                [u, "pr", 0.12],
                [u, "deep", 0.1],
              ]),
          ],
          ["same", "Take what they show you", "Drive " + dz(u, [])],
        ],
        { pid: rb.i, b: "same", w: "d" },
      );
      return true;
    }
    if (L.dn === 1 && mom(u) <= -42 && L.to[u] > 0 && gate("mo", 0.7)) {
      L.seen.mo = 1;
      askC(
        "mo",
        u === 0 ? lineNew("moh", ["The place has gone quiet", "You can hear one man chewing", "Your own fans are looking at their phones"]) : lineNew("moa", ["You cannot hear your own headset", "The stands are shaking, and not for you", "They are doing the wave, at you"]),
        `${on} has the momentum. That is worth a little on every snap until something changes it.`,
        [
          ["tout", "Call timeout and settle them", "Wipes out most of the swing. Costs one of " + L.to[u]],
          [
            "long",
            "Grind out a long drive",
            "Slow, on the ground. Drive " +
              dz(u, [
                [u, "pr", -0.2],
                [u, "tp", 0.3],
              ]),
          ],
          [
            "let",
            "Let the captains handle it",
            `Keeps the timeout. ${pc(0.2 + leaders() * 0.12)} they turn it around themselves`,
          ],
        ],
        { b: "let", w: "d" },
      );
      return true;
    }
    if (L.dn === 1 && L.cd && L.cd[4] < 2 && (L.q === 2 || L.q === 3) && gate("tmp", 0.2)) {
      L.seen.tmp = 1;
      const E = [[u, "tp", 0.35]];
      askC(
        "tmp",
        lineNew("tmph", ["Their front has its hands on its hips", "Two of their linemen are asking for a sub", "Their nose tackle just sat down to tie a shoe with no laces"]),
        `${where(L)}. Going fast tires them out. It also puts your own defense back out there early.`,
        [
          [
            "fast",
            "Go no-huddle",
            `Drive ${dz(u, [
              [u, "ry", 3.5],
              [u, "px", 3.5],
              [u, "tp", -0.3],
            ])}. Your defense is 3 points worse on the next one`,
          ],
          ["norm", "Normal tempo", "Drive " + dz(u, [])],
          [
            "slow",
            "Slow it down",
            `Drive ${dz(u, E)}, uses about ${clk(oddsD(u, E, S).t)}. Your defense is 3 points better on the next one`,
          ],
        ],
        { b: "norm", w: "d" },
      );
      return true;
    }
  } else {
    if (
      L.q === 4 &&
      me_ < 0 &&
      me_ >= -8 &&
      L.c <= 170 &&
      L.c > 25 &&
      L.to[u] > 0 &&
      L.tm == null &&
      L.dn < 4 &&
      L.cd &&
      L.cd[4] > 0 &&
      rest("tod", 2) &&
      can("tod")
    ) {
      L.tm = 1;
      askC(
        "tod",
        lineNew("tod", [`They have the ball, the lead and ${clk(L.c)}`, `${clk(L.c)}, and it is their clock`, "They are about to run it out"]),
        `${where(L)}. ${on} at ${yl(L.y)}, ${ordn(L.dn)} and ${L.ds}. You have ${toS(L.to[u])}.`,
        [
          ["burn", "Use them now", "Each one saves about 25 seconds before you get it back"],
          [
            "hold",
            "Keep them for your drive",
            `Each saves about 10 seconds then. ${on} can run ${clk(Math.min(L.c, 33 * L.tp * (4 - L.dn)))} off first`,
          ],
        ],
        { b: "burn", w: "d" },
      );
      return true;
    }
    const h = L.q === 2 && L.dn < 4 && L.c <= 115 && L.c > 28 && L.y > 20 && L.y < 95 && !L.seen.h2 && slow;
    if (
      (h ||
        (L.q === 4 && close && L.c < 330 && L.dn === 1 && L.y > 38) ||
        (L.q > 2 && slow && L.dn === 1 && L.y > 45 && L.c < (L.q === 3 ? 300 : 600))) &&
      L.seen.def !== dv &&
      L.np - L.lq > 1 &&
      rest("def", 3) &&
      can("def")
    ) {
      if (h) L.seen.h2 = 1;
      L.seen.def = dv;
      const z = (E) => {
          const s = L.fx;
          L.fx = s.concat(E);
          const r = odds1(op, null);
          L.fx = s;
          return `Per snap: big play ${pc(r.bg)}, sack or takeaway ${pc(r.sk + r.to)}, ${r.g.toFixed(1)} yards`;
        },
        let_ = me_ <= 2 && me_ >= -1 && L.y >= 88 && L.c < 130 && L.to[u] < 2;
      askC(
        "def",
        h
          ? `${clk(L.c)} before the half, and they have the ball`
          : lineNew("defh", ["They are driving. Call the defense.", `${on} is moving. What do you want to show them?`, `${on} has found something it likes`, "Your defense is looking at the sideline. That is you.", "They need a stop, and you need an idea"]),
        `${on} at ${yl(L.y)}, ${clk(L.c)} left. You ${me_ < 0 ? "trail" : me_ > 0 ? "lead" : "are tied"}${me_ ? " by " + Math.abs(me_) : ""}. This holds for the drive.`,
        [
          ["bz", lineNew("defa", ["Bring pressure", "Send two extra men", "Make him hurry"]), z([[u, "bz", 1]])],
          ["cv", lineNew("defb", ["Drop eight", "Keep it all in front of you", "Fill the throwing lanes"]), z([[u, "cov", 4]])],
          ["st", lineNew("defc", ["Stack the box", "Bring a safety down", "Dare them to throw"]), z([[u, "cov", -4]])],
          ...(let_ ? [["let", "Let them score", "You get the ball back with time instead of watching a kick"]] : []),
        ],
        { b: "cv", w: "d" },
      );
      return true;
    }
    const wr = Q[op][2]
      .slice(0, 3)
      .map((p) => [p, (L.ps[p.i] || {})[9] || 0])
      .sort((a, b) => b[1] - a[1])[0];
    if (wr && wr[1] >= 60 && L.dn === 1 && gate("pk", 0.5)) {
      L.seen.pk = 1;
      const cb = Q[u][7][0];
      askC(
        "pk",
        lineNew("pkh", [`${sn(wr[0].n)} has ${wr[1]} yards already`, `Nobody can find ${sn(wr[0].n)}`, `${sn(wr[0].n)}, ${wr[1]} yards, and he is waving at you`]),
        `${sn(cb.n)} (${cb.o}) has been on him all day and has started looking at the clock. ${sn(wr[0].n)} is rated ${wr[0].o}.`,
        [
          [
            "dbl",
            "Double him",
            `Their drive ${dz(op, [
              [u, "pd", 6],
              [u, "rd", -6],
            ])}. Lasts all game, lighter against the run`,
          ],
          ["prs", "Rush the quarterback instead", `Their drive ${dz(op, [[u, "bz", 0.7]])}. Lasts all game`],
          ["tr", `Leave ${sn(cb.n)} on him`, `Their drive ${dz(op, [])}. His mood goes up 8`],
        ],
        { id: cb.i, pid: cb.i, b: "tr", w: "d" },
      );
      return true;
    }
  }
  if (L.q > 1 && L.dn < 3 && !L.seen.hot) {
    const h = Q[u].flatMap((x, p) => (p < 9 ? x.slice(0, START[p]) : [])).find((p) => p.t === 5 && avail(p));
    if (h && gate("hot", 0.03)) {
      L.seen.hot = 1;
      const bk = Q[u][h.p].find((x, i) => i >= START[h.p] && avail(x)),
        off = h.p < 5;
      askC(
        "hot",
        lineNew("hoth", [`${h.n} is nose to nose with their ${off ? "safety" : "left tackle"}`, `${h.n} has been talking since warmups`, `${h.n} has asked for their ${off ? "safety's" : "left tackle's"} home address`]),
        `Your ${POS[h.p]} (${h.o}) is a hothead, and the official has already said something once.`,
        [
          ["sit", "Sit him until the quarter ends", bk ? `${sn(bk.n)} (${bk.o}) goes in. No flag` : "No flag, thin depth"],
          [
            "talk",
            "Get in his ear",
            `${pc(calmP(h))} he settles down and your ${off ? "offense" : "defense"} is 1.5 points better. If not, 15 yards`,
          ],
          [
            "go",
            "Let him play angry",
            `50% your ${off ? "offense" : "defense"} is 3 points better all day. 50% it is 15 yards and he is ejected`,
          ],
        ],
        { id: h.i, pid: h.i, b: "sit", w: "x" },
      );
      return true;
    }
  }
  if (typeof sideAsk !== "undefined" && sideAsk()) return true; // STORY: the rest of them
  return false;
}
// The game is decided. Who finishes it? By default you are only asked if the game has been
// too quiet to give you three questions; otherwise the staff empties the bench. Resting protects the starters and gives the kids snaps; staying in pleases somebody.
const RES = 0.3; // chance each of two young backups learns something
function askBench() {
  const L = G.live,
    u = L.u,
    m = lead_(L);
  if (L.gb || L.ot || !decided(u) || (L.mop || [])[u] || !L.cd || L.cd[4] > 0 || !can("bench", 1)) return false;
  L.gb = 1;
  const t = (4 - L.q) * 900 + L.c,
    n = Math.round(t / 26 / 2),
    p1 = 0.008 * (1 - G.f.md * 0.04) * dl("inj"),
    hp = 1 - Math.pow(1 - p1 * 0.75, n),
    kid = benchKids();
  askC(
    "bench",
    m > 0 ? lineNew("bnu", [`Up ${m}. Who finishes this one?`, `Up ${m}. The backups are standing very close to you`, `It is over. Up ${m}. Now what?`]) : lineNew("bnd", [`Down ${-m}. Who finishes this one?`, `Down ${-m}. This one is not coming back`, `Down ${-m}, and the bus is warm`]),
    `${where(L)}. ${m > 0 ? lineNew("bnx", ["The walk-ons have found their helmets.", "A walk-on's whole family has moved down to row one.", "The third-string quarterback is stretching things that do not stretch."]) : lineNew("bny", ["Nobody on the bench is making eye contact.", "The kicker has already changed his shoes.", "Your captains have not sat down. They want to stay."])}`,
    [
      [
        "rest",
        "Empty the bench",
        `Your starters are done, and safe. ${kid.map((p) => sn(p.n)).join(" and ")} play, ${pc(RES)} each to improve a point`,
      ],
      [
        "keep",
        "Leave the starters in",
        `${m > 0 ? `Win by 28 and boosters +3, fans +2` : `Lose by 21 or less and the locker room gains 4`}. About ${pc(hp)} that one of them gets hurt`,
      ],
    ],
    { b: "rest", w: "x" },
  );
  return true;
}
const benchKids = () =>
  my()
    .r.filter((p) => p.y < 2 && p.p < 9 && !p.red && avail(p) && p.o < p.q && depth(G.u, p.p).indexOf(p) >= START[p.p])
    .sort((a, b) => b.q - a.q)
    .slice(0, 2);
// Paid out at the final whistle.
function benchPay() {
  const L = G.live,
    m = lead_(L);
  if (L.gb !== "keep") return;
  if (m >= 28) bump({ boost: 3, fans: 2 });
  if (m < 0 && m >= -21) bump({ room: 4 });
}
const calmP = (p) => cl(0.5 + G.sk.day * 0.04 + (p.m - 60) * 0.003, 0.3, 0.85);

/* ---------- halftime ---------- */
const fireP = () => cl(0.42 + G.sk.day * 0.03 + (lead_(G.live) < 0 ? 0.12 : -0.1), 0.1, 0.9);
// What each adjustment does. It is stronger where the matchup favors it and where the first half showed it working (or, on defense, hurting).
// Running it more also shortens the game and keeps the ball safe; throwing it more means more points and more trouble.
// k scales it. A staff left alone (yours when you sim) installs a weaker one.
function halfE(i, k = 1) {
  const A = rate(G.live.t[i]),
    B = rate(G.live.t[1 - i]),
    x = cl((A.run - B.rd - A.pas + B.pd) * HT.x, -3, 3),
    y = cl((B.run - A.rd - B.pas + A.pd) * HT.x, -3, 3),
    a = halfNums(i),
    b = halfNums(1 - i),
    w = (n, v) => (n > 4 ? cl(v, -1.5, 1.5) * HT.h : 0),
    z = (a) => a.map(([q, v]) => [i, q, v * k]);
  return {
    run: z([
      ["pr", -0.17],
      ["ry", HT.run + x + w(a.ra, (a.rpc - a.er) / 1.3)],
      ["sh", 0.3],
      ["tp", HT.tp],
    ]),
    air: z([
      ["pr", 0.17],
      ["px", HT.air - x + w(a.pa, (a.ypa - a.ep) / 2)],
      ["deep", 0.1],
      ["tp", -0.08],
    ]),
    srd: z([
      ["rd", HT.srd + y + w(b.ra, (b.rpc - b.er) / 1.3)],
      ["pd", -3],
    ]),
    spd: z([
      ["pd", HT.spd - y + w(b.pa, (b.ypa - b.ep) / 2)],
      ["rd", -4],
    ]),
    // STORY: other ways to do the same four jobs
    two: z([
      ["pr", -0.1],
      ["ry", HT.run - 1.5 + x + w(a.ra, (a.rpc - a.er) / 1.3)],
      ["px", 2],
      ["deep", -0.05],
      ["sh", 0.25],
    ]),
    out: z([
      ["pr", -0.13],
      ["ry", HT.run + 1 + x + w(a.ra, (a.rpc - a.er) / 1.3)],
      ["sh", 0.3],
      ["tp", -0.04],
    ]),
    quick: z([
      ["pr", 0.14],
      ["px", HT.air - x + w(a.pa, (a.ypa - a.ep) / 2)],
      ["sh", 0.35],
      ["tp", -0.12],
    ]),
    shots: z([
      ["pr", 0.1],
      ["px", HT.air - 1 - x + w(a.pa, (a.ypa - a.ep) / 2)],
      ["deep", 0.2],
    ]),
    gaps: z([
      ["rd", HT.srd - 1 + y + w(b.ra, (b.rpc - b.er) / 1.3)],
      ["bz", 0.25],
      ["pd", -2],
    ]),
    press: z([
      ["bz", 0.6],
      ["pd", HT.spd - 2 - y + w(b.pa, (b.ypa - b.ep) / 2)],
      ["rd", -4],
    ]),
  };
}
const HT = { x: 0.3, h: 2, run: 6, air: 5, srd: 13, spd: 9, tp: 0.02 };
// Plays the second half n times as plain numbers, with extra effects E: points for each side, giveaways, and how often you win.
function simHalf(E = [], n = 260) {
  const L = G.live,
    u = L.u,
    keep = L.fx;
  L.fx = keep.concat(E);
  const X = [ctx(0), ctx(1)];
  L.fx = keep;
  const z = { me: 0, th: 0, to: 0, ta: 0, w: 0 },
    m = lead_(L);
  for (let i = 0; i < n; i++) {
    const s = [0, 0];
    let t = 1800,
      p = L.p,
      y = 25,
      k = 0;
    while (t > 0 && k++ < 40) {
      const r = lcg(i * 7919 + k * 104729 + 17),
        d = halfDrive(X[p], y, t, r);
      s[p] += d.p;
      if (d.x) z[p === u ? "to" : "ta"]++;
      t -= d.t;
      y = d.y;
      p = 1 - p;
    }
    z.me += s[u];
    z.th += s[1 - u];
    const f = m + s[u] - s[1 - u];
    z.w += f > 0 ? 1 : f < 0 ? 0 : 0.5;
  }
  for (const k in z) z[k] /= n;
  return z;
}
// One drive from y with tl seconds left. p points, t time used, x 1 for a giveaway, y where the other side starts.
function halfDrive(X, y, tl, r) {
  let dn = 1,
    ds = 10,
    t = 0;
  for (let k = 0; k < 40; k++) {
    const f = fgP(y, X.k, X.wx);
    if (t >= tl) return { p: 0, t, y: 25 };
    if (dn === 4 && !(ds <= 2 && y > 48 && r() < 0.42)) {
      if (f > 0.42) return r() < f ? { p: 3, t: t + 11, y: 27 } : { p: 0, t: t + 6, y: Math.max(20, 107 - y) };
      return { p: 0, t: t + 9, y: cl(100 - y - 40, 12, 90) };
    }
    const x = roll(X, null, dn, ds, y, r);
    t += x.t === "N" || x.t === "I" ? 6 : (24 + r() * 13) * 0.9 * X.tp;
    if (x.t === "F" || x.t === "I") return { p: x.six ? -7 : 0, t, x: 1, y: cl(100 - y - x.g, 3, 97) };
    y += x.g;
    if (y <= 0) return { p: -2, t, y: 35 };
    if (y >= 100) return { p: 7, t: t + 5, y: 27 };
    ds -= x.g;
    if (ds <= 0) {
      dn = 1;
      ds = Math.min(10, 100 - y);
    } else if (++dn > 4) return { p: 0, t, y: cl(100 - y, 1, 99) };
  }
  return { p: 0, t, y: 25 };
}
// The three choices with their numbers: keep it on the ground, throw it, or fix the defense where it is hurting more.
// Each has one thing it is best at: the run gives the ball away least, the pass scores most, the defense allows least.
// If the matchup has taken that away, the staff installs a stronger version until the choice is a real one again.
// STORY: the same job has more than one way to do it, and a halftime does not offer the same three as the last one.
const HJOB = { run: ["run", "two", "out"], air: ["air", "quick", "shots"], srd: ["srd", "gaps"], spd: ["spd", "press"] };
function halfOpts(n = 200) {
  const u = G.live.u,
    E = halfE(u),
    O = {},
    go = (k) => (O[k] = [k, simHalf(E[k], n), E[k]]),
    up = (k, q, v) => {
      E[k].push([u, q, v]);
      go(k);
    },
    one = (k) => (G.live.auto ? k : lineNew("hj" + k, HJOB[k])),
    r = one("run"),
    a = one("air"),
    me = (k) => Math.round(O[k][1].me),
    th = (k) => Math.round(O[k][1].th),
    to = (k) => Math.round(O[k][1].to * 10);
  [r, a, "srd", "spd"].forEach(go);
  const t = O.srd[1].th <= O.spd[1].th ? "srd" : "spd",
    d = one(t);
  go(d);
  // one fix can undo another, so go round until all three hold
  for (let i = 0; i < 20; i++) {
    if (me(a) <= Math.max(me(r), me(d))) up(a, "px", 1.5);
    else if (th(d) >= Math.min(th(r), th(a))) up(d, (t === "srd") === (i % 3 < 2) ? "rd" : "pd", 2);
    else if (to(r) >= Math.min(to(a), to(d))) up(r, i % 2 ? "sh" : "pr", i % 2 ? 0.3 : -0.12);
    else break;
  }
  return { now: simHalf([], n), o: [O[r], O[a], O[d]] };
}
// key: [the choice, what it costs, what you do, the job it does]
const HW2 = {
  run: ["Run it at them", "Safer and slower", "You erase half the call sheet. The run half stays.", "run"],
  two: ["Bring in a second tight end", "Heavier, shorter, safer", "You take off a receiver. He asks what he did.", "run"],
  out: ["Get the ball outside", "Tosses and sweeps, at a good pace", "You tell the guards to stretch. They are going to run.", "run"],
  air: ["Open up the passing game", "More points, more risk", "You tell the line to get ready to pass block.", "air"],
  quick: ["Three steps and throw", "Quick, short and often", "You take every slow play off the sheet. There were a lot of them.", "air"],
  shots: ["Take your shots deep", "Big plays, both kinds", "You tell the receivers to stretch, and your heart too.", "air"],
  srd: ["Load up against the run", "Lighter against the pass", "You bring an extra body down against the run.", "srd"],
  gaps: ["Shoot the gaps", "Stops runs early, or not at all", "You tell the front seven to stop reading and start going.", "srd"],
  spd: ["Take away the pass", "Lighter against the run", "You take away the middle and make them run it.", "spd"],
  press: ["Turn up the pressure", "Hurries him, opens up the run", "You add three blitzes, and name them after your aunts.", "spd"],
};
function askHalf() {
  const L = G.live,
    u = L.u,
    m = lead_(L),
    { now, o } = halfOpts(),
    f = (v) => v.toFixed(1),
    tx = (z) => `You score ${Math.round(z.me)}, they score ${Math.round(z.th)}. Giveaways ${f(z.to)}`,
    op = lineNew(m > 13 ? "hu" : m < -13 ? "hd" : "hc", {
      hu: ["Somebody is dancing. You let him have eleven seconds.", "Everybody is in a good mood, and that is exactly the problem.", "They are already talking about dinner.", "The equipment man has started packing. You tell him to unpack.", "A freshman is signing a towel."],
      hd: ["Nobody has touched the oranges.", "You can hear the ice machine. You have never heard the ice machine.", "The marker is dry. It has been that kind of day.", "A chair is lying on its side. Nobody will say which chair or why.", "Someone's mother got in. She has notes.", "The other team's music is coming through the wall, and it is good."],
      hc: ["The oranges are gone in ninety seconds. So is a banana, peel and all.", "Two coaches are drawing on the same whiteboard, and it is one drawing.", "Your line has taken every chair.", "The room smells like tape and grass and one bad decision.", "Someone is asleep. He has nine tackles. You let him sleep.", "The kicker has practiced his speech. Nobody has asked for a speech.", "Everyone has an idea. Yours is the only one that counts.", "The band is right above you. The ceiling is keeping time."],
    }[m > 13 ? "hu" : m < -13 ? "hd" : "hc"]);
  askC(
    "half",
    m > 0
      ? lineNew("hhu", [`Halftime, up ${m}`, `Up ${m}, with half of it left`, `${m} ahead, and twenty minutes to talk`, `Halftime. It is ${m}, and it is yours`, `Two quarters down, and you lead by ${m}`])
      : m < 0
        ? lineNew("hhd", [`Halftime, down ${-m}`, `Down ${-m}, with half of it left`, `${-m} behind, and one marker`, `Halftime. You owe them ${-m}`, `Two quarters down, and so are you, by ${-m}`])
        : lineNew("hht", ["Halftime, all square", "Tied, and everybody is thirsty", "Nobody is winning. Fix that", "Halftime, and nothing is settled"]),
    `${op} You get one adjustment. ${L.aiN || ""} Change nothing and the second half looks like this: you score ${Math.round(now.me)}, they score ${Math.round(now.th)}, giveaways ${f(now.to)}.`,
    o.map(([k, z]) => [k, HW2[k][0], `${HW2[k][1]}. ${tx(z)}`]),
    {
      b: o.slice().sort((a, b) => b[1].w - a[1].w)[0][0],
      E: Object.fromEntries(o.map(([k, z, E]) => [k, E])),
      f: findings(),
      w: "x",
    },
  );
}
// what the first half says, against what these two teams should be doing
function halfNums(i) {
  const L = G.live,
    s = L.st[i],
    x = L.xs[i],
    A = rate(L.t[i]),
    B = rate(L.t[1 - i]),
    n = x[1] + x[3];
  return {
    rpc: x[0] ? s[0] / x[0] : 0,
    ypa: n ? s[1] / n : 0,
    er: 4.6 + (A.run - B.rd) * 0.08,
    ep: 6.9 + (A.pas - B.pd) * 0.1,
    ra: x[0],
    pa: n,
  };
}
function halfPick(i) {
  const a = halfNums(i),
    b = halfNums(1 - i);
  return [
    ["run", (a.rpc - 4.6) / 1.6],
    ["air", (a.ypa - 6.9) / 2.2],
    ["srd", (b.rpc - 4.6) / 1.6],
    ["spd", (b.ypa - 6.9) / 2.2],
  ].sort((x, y) => y[1] - x[1])[0][0];
}
function aiHalf(i) {
  const L = G.live,
    k = halfPick(i),
    n = T[L.t[i]].n;
  halfE(i, i === L.u ? 0.9 : 1)[k].forEach((f) => fx(...f));
  if (i !== L.u)
    L.aiN = {
      run: `The word from upstairs is that ${n} plans to run it more.`,
      air: `The word from upstairs is that ${n} wants to throw it more.`,
      srd: `${n} is bringing an extra man down against your run.`,
      spd: `${n} is dropping deeper against your throws.`,
    }[k];
}
function findings() {
  const L = G.live,
    u = L.u,
    a = halfNums(u),
    b = halfNums(1 - u),
    x = L.xs[u],
    y = L.xs[1 - u],
    F = [];
  const add = (v, t) => F.push([v, t]);
  if (a.ra > 5)
    add((a.rpc - a.er) / 1.2, `Your run game: ${a.rpc.toFixed(1)} a carry, par for this matchup is ${a.er.toFixed(1)}`);
  if (a.pa > 5) add((a.ypa - a.ep) / 1.6, `Your passing: ${a.ypa.toFixed(1)} a throw, par ${a.ep.toFixed(1)}`);
  if (b.ra > 5) add((b.er - b.rpc) / 1.2, `Your run defense: ${b.rpc.toFixed(1)} a carry allowed, par ${b.er.toFixed(1)}`);
  if (b.pa > 5) add((b.ep - b.ypa) / 1.6, `Your pass defense: ${b.ypa.toFixed(1)} a throw allowed, par ${b.ep.toFixed(1)}`);
  if (x[4] > 3) add((x[5] / x[4] - 0.4) * 3, `Your third downs: ${x[5]} of ${x[4]}`);
  if (y[4] > 3) add((0.4 - y[5] / y[4]) * 3, `Their third downs: ${y[5]} of ${y[4]}`);
  const t = L.st[1 - u][3] - L.st[u][3];
  if (t) add(t * 0.9, `Turnovers: ${t > 0 ? "plus" : "minus"} ${Math.abs(t)}`);
  if (x[3] > 1) add(-x[3] * 0.4, `Sacked ${x[3]} times`);
  if (y[3] > 1) add(y[3] * 0.4, `${y[3]} sacks of your own`);
  F.sort((p, q) => q[0] - p[0]);
  return {
    w: F.filter((f) => f[0] > 0)
      .slice(0, 3)
      .map((f) => f[1]),
    l: F.filter((f) => f[0] <= 0)
      .reverse()
      .slice(0, 3)
      .map((f) => f[1]),
  };
}

/* ---------- the pregame plan ---------- */
function keysFor() {
  const L = G.live,
    u = L.u,
    o = 1 - u,
    Q = lineup(),
    B = rate(L.t[o]),
    K = [],
    unit = [
      [7, "pass"],
      [8, "pass"],
      [5, "run"],
      [6, "run"],
    ].sort((a, b) => B.u[a[0]] - B.u[b[0]])[0],
    wk = Q[o][unit[0]].slice(0, START[unit[0]]).sort((a, b) => a.o - b.o)[0],
    pn = POSN[unit[0]].toLowerCase().replace("defensive line", "defensive lineman");
  K.push(
    unit[1] === "pass"
      ? {
          k: "edge",
          n: `Throw at ${sn(wk.n)}`,
          x: `Their ${pn} is ${an(wk.o)}. Your pass game is +7, and your run game gets less practice, -6.`,
          f: [
            [u, "px", 7],
            [u, "ry", -6],
          ],
        }
      : {
          k: "edge",
          n: `Run right at ${sn(wk.n)}`,
          x: `Their ${pn} is ${an(wk.o)}. Your run game is +9, and your pass game gets less practice, -5.`,
          f: [
            [u, "ry", 9],
            [u, "px", -5],
          ],
        },
  );
  const s = starOf(u, [1, 2]);
  if (s)
    K.push({
      k: "star",
      n: `Get ${sn(s.n)} the ball`,
      x: `Your ${POS[s.p]} is ${an(s.o)}. Offense +3.5 until halftime, -2 after it, once they catch on.`,
      f: [
        [u, "ry", 3.5, "h"],
        [u, "px", 3.5, "h"],
        [u, "ry", -2, "H"],
        [u, "px", -2, "H"],
      ],
    });
  const e = starOf(o, [2, 3, 1]);
  if (e)
    K.push({
      k: "dbl",
      n: `Crowd ${sn(e.n)}`,
      x:
        e.p === 1
          ? `Their ${POS[e.p]} is ${an(e.o)}. Your run defense is +10, your pass defense -6.`
          : `Their ${POS[e.p]} is ${an(e.o)}. Two men on him all day. Your pass defense is +7, your run defense -7.`,
      f:
        e.p === 1
          ? [
              [u, "rd", 10],
              [u, "pd", -6],
            ]
          : [
              [u, "pd", 7],
              [u, "rd", -7],
              [u, "dbl", 0.7],
            ],
    });
  K.push({
    k: "script",
    n: "Script the opening",
    x: "Your offense is +6 on its first two or three drives and -1 the rest of the day.",
    f: [
      [u, "ry", 7, 5],
      [u, "px", 7, 5],
      [u, "ry", -1],
      [u, "px", -1],
    ],
  });
  K.push({
    k: "base",
    n: "Play our game",
    x: "No gimmicks. Offense and defense both +0.5.",
    f: [
      [u, "ry", 0.5],
      [u, "px", 0.5],
      [u, "rd", 0.5],
      [u, "pd", 0.5],
    ],
  });
  return K;
}
function setKey(k) {
  const L = G.live;
  if (L.pre && (L.keys || []).some((x) => x.k === k)) L.key = k;
}
// Drive odds with the plan as it stands, averaged over the day.
function planE() {
  const L = G.live,
    u = L.u,
    p = G.plan,
    k = (L.keys || []).find((k) => k.k === L.key),
    b = p.pr === 0 ? 1.2 : 0,
    d = b + (p.pr === 3 ? 2.2 : 0);
  return [
    ...(k ? k.f.map((f) => [f[0], f[1], f[2] * (f[3] == null ? 1 : f[3] === "h" || f[3] === "H" ? 0.5 : 0.27)]) : []),
    [u, "pr", cl(L.pr[u] + PRP[p.o], 0.22, 0.78) - L.pr[u]],
    [u, "cov", COVP[p.d]],
    [u, "bz", p.d === 3 ? 1 : 0],
    [u, "ry", b - (p.o === 0 ? 3 : 0)],
    [u, "px", b],
    [u, "rd", d],
    [u, "pd", d],
  ];
}
function planOdds() {
  const L = G.live,
    p = G.plan,
    key = [p.o, p.d, p.t, p.pr, L.key].join();
  if (L.od && L.od.key === key) return L.od;
  const E = planE(),
    m = oddsD(L.u, E, {}, 900),
    t = oddsD(1 - L.u, E, {}, 900);
  return (L.od = { key, m: [m.sc, m.to], t: [t.sc, t.to] });
}

/* ---------- the loop ---------- */
function liveStep() {
  const L = G.live;
  if (!L || L.over || L.dec) return;
  fixL(L);
  if (L.pre) return kickoff();
  if (typeof SLG !== "undefined" && SLG.ask()) return; // SIDE: a mini game at a natural break
  const Q = lineup(),
    o = L.p,
    d = 1 - o,
    A = rate(L.t[o]),
    mine = o === L.u,
    asks = !L.auto && askLv() > 0,
    diff = L.s[o] - L.s[d],
    late = L.q >= 4,
    lvA = askLv();
  if (L.wx.to && L.q >= L.wx.q && !L.ot) {
    L.wx.k = L.wx.to;
    L.wx.to = 0;
    say(
      {
        rain: "It starts to rain, and then it really starts.",
        snow: "Snow. The yard lines will not last.",
        clear: "The sky clears.",
      }[L.wx.k],
      "q",
    );
    if (L.wx.k !== "clear") L.wxn = 1;
    return;
  }
  if (L.k2) {
    L.k2 = 0;
    if (
      mine &&
      asks &&
      !L.ot &&
      ((L.q === 4 && [-10, -8, -5, -2, -1, 1, 4, 5, 12].includes(diff)) ||
        (L.q === 3 && L.c < 500 && [-10, -5, -2, 5].includes(diff)))
    ) {
      const t = Math.max(1, (4 - L.q) * 900 + L.c - 3), // STORY: a touchdown on the last snap
        p = p2(o),
        w = (n) => wpAt(diff + n, t, -1, 25),
        k = xpP(),
        ek = Math.round(cl(k * w(1) + (1 - k) * w(0), 0.01, 0.99) * 100),
        ep = Math.round(cl(p * w(2) + (1 - p) * w(0), 0.01, 0.99) * 100);
      if (can("two", w(2) - w(0)) && (lvA === 2 || w(2) - w(0) > 0.05)) {
        askC(
          "two",
          lineNew("two", ["Touchdown. One or two?", "Six on the board. Now what?", "The kicker is halfway out there. Do you want him?", "One point is easy. Two is a conversation", "Your card says go for two. Your stomach has a card, too"]),
          `${T[G.u].n} ${L.s[L.u]}, ${T[L.t[1 - L.u]].n} ${L.s[1 - L.u]}. ${clk(L.c)} left in the ${ordn(L.q)}.`,
          [
            ["k", "Kick it", `${pc(k)}. Leaves you ${wc(w(1))} to win`],
            ["p", lineNew("twoa", ["Fade to the corner", "Slant from the slot", "Roll out and throw"]), `${pc(p)}. Make it: ${wc(w(2))} to win. Miss: ${wc(w(0))}`],
            ["r", lineNew("twob", ["Run it behind the guards", "Everybody push", "Pitch it wide"]), `${pc(p)}. Same math, less air`],
          ],
          { b: ek >= ep ? "k" : "p", ev: { k: ek, p: ep, r: ep }, w: "p" },
        );
        return;
      }
    }
    pat((diff === -2 && late) || (diff === -5 && late) ? 2 : 1);
    return;
  }
  if (L.ko != null) {
    const s = L.ko;
    L.ko = null;
    const df = L.s[s] - L.s[1 - s],
      nt = L.to[s],
      t = (4 - L.q) * 900 + L.c,
      us = s === L.u && can("ons"),
      su = us && !(L.q === 4 && L.c < 200 && df < 0);
    if (us && ((L.q === 4 && L.c < 200 && df < 0) || (L.q > 1 && L.q < 4 && df <= -7 && gate("sons", 0.35)))) {
      if (su) L.seen.sons = 1;
      const p = su ? onsS() : onsP(s),
        a = wpAt(df, t, 1, 48),
        b = wpAt(df, t, -1, su ? 57 : 55),
        c = wpAt(df, t - 5, -1, 25),
        y = su ? "y2" : "y",
        ev = p * a + (1 - p) * b;
      askC(
        "ons",
        su ? "Their front line is already jogging backward" : "Kickoff. Try the onside?",
        su
          ? `You are down ${-df}. Nobody expects an onside kick with ${clk(L.c)} left in the ${ordn(L.q)}.`
          : `Down ${-df} with ${clk(L.c)} left and ${toS(nt)}.`,
        [
          ["n", "Kick deep", `Leaves you ${wc(c)} to win. Trust the defense`],
          [y, su ? "Surprise onside" : "Onside kick", `${pc(p)}. Get it: ${wc(a)} to win. Miss: ${wc(b)}`],
        ],
        { b: ev > c ? y : "n", ev: { n: Math.round(cl(c, 0.01, 0.99) * 100), [y]: Math.round(cl(ev, 0.01, 0.99) * 100) }, w: "p" },
      );
      L.kos = s;
      return;
    }
    const on = (!asks || s !== L.u) && L.q === 4 && df < 0 && df >= -16 && L.c < 70 + (3 - nt) * 12 ? 1 : 0;
    // ARC: a kickoff coming to you may be yours to run back. The kick waits for the answer.
    if (!L.auto && !on && s !== L.u && arH("ask", 0, s, "ko")) {
      L.ko = s;
      return;
    }
    kick(s, on);
    return;
  }
  // time for one more play before the half or the end
  if (
    !L.ot &&
    (L.q === 2 || (L.q === 4 && diff <= 0 && diff >= -3)) &&
    L.c <= 32 &&
    L.dn < 4 &&
    !L.call &&
    L.seen.hk !== L.q &&
    fgP(L.y, A.k) > 0.3
  ) {
    L.seen.hk = L.q;
    const f = fgP(L.y, A.k);
    if (mine && can("eoh")) {
      const z = odds1(o, "deep"),
        n = L.to[o] > 0 && L.c >= 13 && L.y < 90,
        m = L.hkq === L.q;
      L.hkq = L.q;
      askC(
        "eoh",
        m ? `${clk(L.c)} left, one snap later` : lineNew("eoh", [`${clk(L.c)} left. Time for one play.`, `One snap. ${clk(L.c)} on the clock`, `${clk(L.c)}. The kicker is up. So is ${sn(Q[o][0][0].n)}`, `Last call of the ${L.q === 2 ? "half" : "game"}, ${clk(L.c)} left`]),
        `Ball at ${yl(L.y)}, ${ordn(L.q)} quarter. ${L.s[L.u]}-${L.s[1 - L.u]}.`,
        [
          ["fg", `${117 - L.y}-yard field goal`, pc(f)],
          ...(n
            ? [
                [
                  "near",
                  "Quick throw, timeout, then kick",
                  `Six yards closer adds about ${Math.max(1, Math.round((fgP(L.y + 6, A.k) - f) * 100))}%. Costs a timeout, and ${pc(odds1(o, "short").to)} it is picked off`,
                ],
              ]
            : []),
          ["go", "One shot at the end zone", `${pc(z.td)} to score. If it falls short, the clock may run out`],
        ],
        { b: "fg", w: "p" },
      );
      return;
    }
    if (!mine && L.q === 4 && !L.seen.ice && can("ice")) {
      L.seen.ice = 1;
      askC(
        "ice",
        `${sn(Q[o][9][0].n)} lines up from ${117 - L.y}`,
        `${clk(L.c)} left. It is ${L.s[L.u]}-${L.s[1 - L.u]}, and this kick is the game. ${lineNew("ice", ["He is very calm. You hate that.", "He is wiping his shoe, again.", "He just looked at you, and he should not have."])} He makes it ${pc(f)} of the time.`,
        [
          ...(L.to[L.u] > 0
            ? [["ice", "Call timeout and let him think", `Drops him to ${pc(f - 0.05)}. Costs a timeout you may want`]]
            : []),
          ["rush", "Send everybody", "8% to block it. 3% you hit the kicker and he tries again from closer"],
          ["stand", "Play it straight", `${pc(f)}. No penalties`],
        ],
        { b: "stand", w: "p" },
      );
      return;
    }
    L.dn = 4;
    L.d4 = "fg";
  }
  if (L.dn === 4) {
    const f = fgP(L.y, A.k);
    if (mine && asks && !L.d4 && !arH("own", 0, o) && ask4(f)) return; // ARC: own, the huddle has the punt and the kick on it
    let c = "pu";
    if (L.d4) {
      c = L.d4;
      L.d4 = null;
    } else {
      if (f > 0.42) c = "fg";
      if (L.ds <= 2 && L.y > 48 && R() < 0.42 && (!mine || !asks)) c = "go";
      if (late && diff < 0 && L.c < 260 && (diff < -3 || f < 0.4)) c = "go";
      if (late && diff < 0 && L.c > 260 && L.y < 40) c = "pu";
      if (L.ot && c === "pu") c = "go";
      if (L.ot && L.oi && diff < -3) c = "go";
    }
    if (!L.auto && arH("ask", 0, o, c)) return; // ARC
    if (c === "fg") {
      L.np++;
      const kk = Q[o][9][0],
        im = L.icm;
      L.icm = 0;
      let g = R() < arH("f", f, o) - (im === "ice" ? 0.05 : im === "rush" ? 0.08 : 0) + (o === L.u ? gq() : -gq()) * 0.6;
      tick(6);
      if (!g && im === "rush" && !L.arz && R() < 0.03 / (1.08 - f)) {
        say(`Flag. ${T[L.t[d]].n} ran into the kicker.`, "b", d);
        L.y = Math.min(97, L.y + 10);
        g = R() < fgP(L.y, A.k);
      }
      const n = 117 - L.y;
      if (g) {
        score(o, 3);
        addMo(o, 6);
        say(arH("kw", pb("fg", { k: sn(kk.n), n })), "s", null, "fg"); // ARC: kw, the words for a kick you saw
        banner("Field goal " + T[L.t[o]].n, "s", `${sn(kk.n)}, ${n} yards`);
        endDrive("FG");
        post(o);
      } else {
        addMo(d, 12);
        say(arH("kw", pb("fm", { k: sn(kk.n), n })), "t", null, "fm"); // ARC
        banner("No good", "t", `${n} yards`);
        endDrive("Missed FG");
        turn(Math.max(20, 100 - L.y + 7));
      }
      return;
    }
    if (c === "pu") {
      L.np++;
      const n = L.pn || ri(33, 52), // ARC: pn, a punt already in the air
        y = L.y + n;
      delete L.pn;
      tick(9);
      if (L.cd && L.cd[4] <= 3) addMo(d, 4);
      say(pb(n < 36 && y < 100 ? "u2" : "u", { n: Math.min(n, 100 - L.y) }), "", null, "pu");
      endDrive("Punt");
      const b = arH("ret", y < 100 && R() < 0.4 ? ri(2, 14) : 0); // ARC
      if (b >= 100) return runBack(d, `${sn(Q[d][1][0].n)} takes the punt all the way back.`);
      turn(y >= 100 ? 20 + b : Math.min(98, Math.max(3, 100 - y + b)));
      return;
    }
    if ((c === "fk" || c === "ffg") && !(L.arz && L.arz.t)) {
      L.np++;
      L.seen.fk = 1;
      const ok = R() < arH("f", fakeP(), o) + gq() * 0.5,
        w = c === "fk" ? "punt" : "field goal",
        h = c === "fk" ? "upback" : "holder";
      tick(8);
      if (ok) {
        const g = Math.min(L.ds + ri(1, 14), 100 - L.y);
        addMo(o, 18);
        if (L.cd) {
          L.cd[4]++;
          L.cd[5] += g;
        }
        L.st[o][0] += g;
        L.y += g;
        if (L.y >= 100) {
          score(o, 6);
          say(`Fake ${w}. The ${h} walks into the end zone. Touchdown ${T[L.t[o]].n}!`, "s", null, "td");
          banner("Touchdown on the fake", "s", T[L.t[o]].n);
          endDrive("TD");
          L.k2 = 1;
          return;
        }
        L.dn = 1;
        L.ds = Math.min(10, 100 - L.y);
        say(`Fake ${w}. The ${h} takes it ${ys(g)} for the first down.`, "g");
        banner(`Fake ${w}. First down`, "g");
      } else {
        say(`Fake ${w}, sniffed out.`, "t");
        downs();
      }
      return;
    }
  }
  if (asks && !L.call && !L.ot && L.arn !== L.np && situations(o)) return; // ARC: arn
  if (!L.auto && !L.call && L.dn < 4 && arH("ask", 0, o)) return; // ARC
  play(Q, o, d);
}
function stepAll() {
  liveStep();
  clockCheck();
  tally();
}
// After anything happens: win chance, the swing callout, and grading of recent calls.
function tally() {
  const L = G.live;
  if (!L || L.pre || !L.w || L.done) return;
  if (typeof sideTell !== "undefined") sideTell(); // STORY: how an earlier call turned out
  if (L.over) L.done = 1;
  arH("heat", 0); // ARC
  if ((L.np !== L.lw && !L.dec) || L.over) {
    const a = L.w[L.w.length - 1],
      b = wpNow();
    L.w.push(b);
    L.lw = L.np;
    if (a != null && Math.abs(b - a) >= 13 && !L.over) {
      const s = `Your win chance: ${a}% to ${b}%`;
      if (L.bn && L.ln - L.bn.n <= 2) L.bn.w = s;
      else L.bn = { h: b > a ? "Big swing your way" : "Big swing the wrong way", k: b > a ? "g" : "t", s, n: L.ln, h2: L.q > 2 ? 1 : 0 };
    }
  }
  const g = L.pg;
  if (g && (L.over || (g.w === "p" && L.np > g.n) || (g.w === "d" && ((L.dv || 0) !== g.dv || L.ko != null || L.k2)))) markIt();
}
function markIt() {
  const L = G.live,
    g = L.pg;
  L.pg = null;
  const e = g && L.dl[g.i];
  if (!e || g.w === "x") return;
  e.w1 = wpNow();
  const t = L.log.slice(-Math.min(L.log.length, Math.max(1, L.ln - g.ln))).filter((l) => !"doq".includes(l.k || "-"));
  e.r = ((g.w === "p" ? t[0] : t.filter((l) => l.k === "s" || l.k === "t").pop() || t[t.length - 1]) || {}).t || "";
}
function over() {
  const L = G.live,
    g = myGame();
  L.over = 1;
  endDrive("End");
  const bz = blz(L.t[1 - L.u]) ? blzPts(L.s[L.u] - L.s[1 - L.u]) : 0;
  if (bz) {
    score(1 - L.u, bz);
    say(pick(BLZ), "s");
    banner("The Blazer Rule", "t", "Nobody beats UAB. Not you, anyway.");
  }
  say(`Final: ${T[L.t[0]].n} ${L.s[0]}, ${T[L.t[1]].n} ${L.s[1]}.`, "q");
  g.hs = L.s[0];
  g.as = L.s[1];
  g.lv = 1;
  if (L.ot) g.ot = 1;
  L.m0 = { ...G.m };
  my().r.forEach((p) => delete p.sat);
  LU = null;
  RC = {};
  benchPay();
  lastWord();
  finish(g);
  L.dm = {};
  for (const k in G.m) L.dm[k] = Math.round(G.m[k] - L.m0[k]);
  delete L.m0;
}
const lineOf = (s) => {
  const a = [],
    pl = plural;
  if (s[1]) a.push(`${s[0] || 0} of ${s[1]}, ${pl(s[2] || 0, "yard")}${s[3] ? `, ${s[3]} TD` : ""}${s[4] ? `, ${s[4]} INT` : ""}`);
  if (s[5] && (!s[1] || s[6] > 20))
    a.push(`${pl(s[5], "carry")}, ${pl(s[6] || 0, "yard")}${s[7] ? `, ${s[7]} TD` : ""}`);
  if (s[8]) a.push(`${pl(s[8], "catch")}, ${pl(s[9] || 0, "yard")}${s[10] ? `, ${s[10]} TD` : ""}`);
  if (!a.length) a.push(pl(s[11] || 0, "tackle") + (s[12] ? ", " + pl(s[12], "sack") : "") + (s[13] ? `, ${s[13]} INT` : ""));
  return a.join("; ");
};
// Player of the game and each side's leaders, kept as text so the raw numbers can be dropped from the save.
function lastWord() {
  const L = G.live;
  if (!L.ps) return;
  const W = L.s[0] > L.s[1] ? 0 : 1,
    all = Object.entries(L.ps)
      .map(([i, s]) => ({ s, p: G.t[L.t[s.t]].r.find((p) => p.i === +i) }))
      .filter((x) => x.p),
    v = (s) =>
      (s[2] || 0) * 0.045 +
      (s[3] || 0) * 4.5 -
      (s[4] || 0) * 4 +
      (s[6] || 0) * 0.11 +
      (s[7] || 0) * 5.5 +
      (s[9] || 0) * 0.1 +
      (s[10] || 0) * 5 +
      (s[11] || 0) * 0.55 +
      (s[12] || 0) * 5 +
      (s[13] || 0) * 7 +
      (s.t === W ? 6 : 0);
  all.sort((a, b) => v(b.s) - v(a.s));
  const b = all[0],
    row = (t, k, f) => {
      const x = k
        ? all.filter((x) => x.s.t === t && x.s[k] > 0).sort((x, y) => y.s[k] - x.s[k])[0]
        : all.find((x) => x.s.t === t && x.p.p > 4);
      if (!x) return null;
      const s = {};
      f.forEach((k) => (s[k] = x.s[k]));
      return [sn(x.p.n), lineOf(s)];
    };
  L.fin = {
    pg: b ? { p: { i: b.p.i, n: b.p.n, p: b.p.p, o: b.p.o, y: b.p.y }, t: L.t[b.s.t], l: lineOf(b.s) } : null,
    ld: [0, 1].map((t) => [row(t, 2, [0, 1, 2, 3, 4]), row(t, 6, [5, 6, 7]), row(t, 9, [8, 9, 10]), row(t, 0, [11, 12, 13])]),
  };
  delete L.ps;
  delete L.lp;
  L.fx = [];
}

/* ---------- answering ---------- */
function penalty(on) {
  const L = G.live;
  L.xs[on][8] += 15;
  if (L.p !== on) {
    L.y = Math.min(98, L.y + Math.min(15, Math.round((100 - L.y) / 2)));
    L.dn = 1;
    L.ds = Math.min(10, 100 - L.y);
  } else {
    const n = Math.min(15, Math.floor(L.y / 2));
    L.y -= n;
    L.ds += n;
  }
}
// k: the option taken. q: how well the player carried it out himself, 0 to 1, if there was something to play. No q, or 0.5, is an even
// result, so the odds printed on the cards hold for a coach who lets them play it.
function decide(k, q) {
  const L = G.live,
    D = L.dec;
  if (!D) return;
  fixL(L);
  if (D.k === "arc" && typeof ARCADE !== "undefined") return ARCADE.pass(); // ARC: a snap nobody played
  if (D.k === "sl") return typeof SLG !== "undefined" ? SLG.pass() : void (L.dec = null); // SIDE
  if (!L.auto && !D.o.some((o) => o[0] === k)) return;
  L.dec = null;
  if (q != null && isFinite(q)) L.gq = [L.np, cl(+q, 0, 1) - 0.5];
  const u = L.u,
    op = 1 - u,
    say2 = (t) => say(t, "d", u),
    dv = L.dv || 0,
    add = (...a) => a.forEach((f) => fx(u, ...f));
  L.nd = (L.nd || 0) + 1;
  if (!L.auto) {
    if (L.pg) markIt();
    const o = D.o.find((o) => o[0] === k);
    L.dl.push({
      h: D.h,
      c: o[1],
      q: L.q,
      t: Math.max(0, Math.round(L.c)),
      w0: wpNow(),
      dr: L.dr.length,
      wi: Math.max(0, L.w.length - 1),
      ...(D.ev ? { ev: [D.ev[k], Math.max(...Object.values(D.ev))] } : {}),
    });
    if (L.dl.length > 16) L.dl.shift();
    L.pg = { i: L.dl.length - 1, n: L.np, dv, ln: L.ln, w: D.w || "x" };
  }
  if (D.k === "4th") {
    L.d4 = k;
    if (k === "go") {
      L.d4 = null;
      say2(pick(["You keep the offense out there.", "You wave the punter back to the bench.", "You go for it."]));
      play(lineup(), L.p, 1 - L.p);
    }
  }
  if (D.sd != null && typeof sideGo !== "undefined") sideGo(D, k); // STORY
  if (D.k === "k56") {
    if (k !== "go") L.d4 = k;
    say2({ fg: "You wave him out there. He was already out there.", go: "You tell the kicker maybe later. He says there is no later.", pu: "You send in the punter. The kicker walks a slow circle around you." }[k]);
    if (k === "go") play(lineup(), L.p, 1 - L.p);
  }
  if (D.k === "dod") {
    L.call = k;
    say2(lineNew("dodd", ["Everybody up. Here it is.", "You say it once, and quietly.", "You call it, and hand the headset to somebody."]));
    play(lineup(), L.p, 1 - L.p);
  }
  if (D.k === "eoh") {
    if (k === "fg") {
      L.dn = 4;
      L.d4 = "fg";
    } else if (k === "near") {
      L.nto = 1;
      L.call = "short";
      L.hur = dv;
      L.seen.hk = 0;
    } else L.call = "deep";
  }
  if (D.k === "bench") {
    L.gb = k;
    if (k === "rest") {
      const up = benchKids().filter((p) => R() < RES);
      setMop(u, 1);
      up.forEach((p) => p.o++);
      if (up.length) say2(`${up.map((p) => sn(p.n)).join(" and ")} ${up.length > 1 ? "look" : "looks"} like they belong out there. Up a point.`.replace(/ they belong/, up.length > 1 ? " they belong" : " he belongs"));
    } else say2("The starters stay in. Nobody complains out loud.");
  }
  if (D.k === "ice") {
    L.dn = 4;
    L.d4 = "fg";
    if (k !== "stand") L.icm = k;
    if (k === "ice") {
      L.to[u]--;
      say2("You call timeout just before the snap.");
    }
  }
  if (D.k === "two") pat(k === "k" ? 1 : 2);
  if (D.k === "ons") kick(L.kos, k === "y" ? 1 : k === "y2" ? 2 : 0);
  if (D.k === "play" || D.k === "rz") {
    L.call = k;
  }
  if (D.k === "qb") {
    const qb = lineup()[u][0][0];
    if (k === "sit") {
      qb.sat = 1;
      qb.m = cl(qb.m - 18, 5, 99);
      LU = null;
      L.qc[u] = 0;
      say2(`${sn(qb.n)} heads to the bench. ${sn(lineup()[u][0][0].n)} takes over.`);
    } else if (k === "easy") {
      add(["deep", -0.11], ["sh", 0.45]);
      say2(`You cut the call sheet in half and hand it back to ${sn(qb.n)}.`);
    } else {
      qb.m = cl(qb.m + 6, 5, 99);
      const ok = R() < 0.5;
      if (ok) L.qc[u] = -1;
      say2(
        `You find ${sn(qb.n)} on the sideline and tell him it is still his team. ${ok ? "His shoulders come down about an inch." : "He nods at a spot over your shoulder."}`,
      );
    }
    L.ints = 0;
  }
  if (D.k === "def") {
    if (k === "let") {
      say2("You tell them to step aside.");
      tick(6);
      score(op, 6);
      say(`${T[L.t[op]].n} is let into the end zone, and looks suspicious about it.`, "s", op, "td");
      endDrive("TD");
      L.k2 = 1;
      L.p = op;
    } else {
      add(...{ bz: [["bz", 1, dv]], cv: [["cov", 4, dv]], st: [["cov", -4, dv]] }[k]);
      say2({ bz: "You dial up pressure.", cv: "You drop eight and dare them to be patient.", st: "You load the box." }[k]);
    }
  }
  if (D.k === "inj") {
    const p = P(D.id);
    if (p) {
      if (k === "sit") {
        p.inj = 1;
        p.m = cl(p.m + 4, 5, 99);
        LU = null;
        say2(`${sn(p.n)} is done for the day.`);
      } else if (k === "spot") {
        p.sat = 1;
        L.back.push([p.i, 4, 1]);
        LU = null;
        say2(`${sn(p.n)} gets a coat and a stationary bike until the fourth.`);
      } else if (R() < 0.4) {
        p.inj = ri(5, 10) + 1;
        p.m = cl(p.m - 8, 5, 99);
        LU = null;
        bump({ room: -4, integ: -2 });
        say2(`${sn(p.n)} goes back in and gets hurt worse. Out ${plural(p.inj - 1, "week")}.`);
      } else {
        L.ob[u] += 1;
        addMo(u, 12);
        say2(`${sn(p.n)} jogs back out and the sideline erupts.`);
      }
    }
  }
  if (D.k === "chl") {
    const V = D.V,
      ok = R() < D.p;
    if (k === "n") {
      if (V.k === "fum") fumLost(L.p, V);
    } else if (ok) {
      L.np++;
      addMo(u, 14);
      banner("Call overturned", "g", V.k === "fum" ? "He was down. You keep it." : "No catch.");
      if (V.k === "fum") {
        say("The replay shows a knee. The call is overturned.", "g", u);
        gain(V.g, u, `${V.r} keeps ${V.g > 0 ? ys(V.g) : "the ball"}.`, P(V.id), 7);
      } else {
        const A = G.t[L.t[op]].r,
          q = A.find((p) => p.i === V.qb),
          w = A.find((p) => p.i === V.tg);
        gst(q, 0, -1);
        gst(q, 2, -V.g);
        gst(w, 8, -1);
        gst(w, 9, -V.g);
        L.st[op][1] -= V.g;
        L.xs[op][2]--;
        if (L.cd) L.cd[5] -= V.g;
        L.y = V.y;
        L.dn = V.dn + 1;
        L.ds = V.ds;
        say("The replay shows it hit the ground. The call is overturned.", "g", u);
        if (L.dn > 4) downs();
      }
    } else {
      L.np++;
      L.to[u]--;
      say2(`The call stands. That costs a timeout, and you have ${L.to[u]} left.`);
      if (V.k === "fum") fumLost(L.p, V);
    }
  }
  if (D.k === "h2") {
    if (k === "hur") {
      L.hur = dv;
      say2("No huddle. Hurry.");
    } else if (k === "knee") {
      say2("You take a knee and take the talk indoors.");
      L.np++;
      tick(L.c);
    } else {
      add(["pr", -0.25, dv]);
      say2("You play it safe.");
    }
  }
  if (D.k === "mlk") {
    if (k === "milk") {
      add(["pr", -0.24], ["tp", 0.3]);
      say2("Run it, stay in bounds, take your time standing up.");
    } else if (k === "step") {
      add(["pr", 0.22], ["px", 2]);
      say2("You are not playing defense with the ball. Keep throwing.");
    } else say2("Same offense, same plan.");
  }
  if (D.k === "tod") {
    L.tm = k === "burn" ? 1 : 0;
    say2(k === "burn" ? "You start using timeouts." : "You keep your timeouts in your pocket.");
  }
  if (D.k === "wx") {
    if (k === "gnd") {
      add(["pr", -0.2], ["deep", -0.1]);
      say2("Two hands on the ball. Run it.");
    } else if (k === "bomb") {
      add(["deep", 0.14], ["pr", 0.1]);
      say2("You tell them to throw it over the weather.");
    } else say2("Same call sheet. It is laminated.");
  }
  if (D.k === "rb") {
    if (k === "feed") {
      add(["pr", -0.2]);
      say2("You keep giving him the ball.");
    } else if (k === "pa") {
      add(["pr", 0.12], ["deep", 0.1]);
      say2("Same look, but he does not have it this time.");
    } else say2("Your quarterback will take what is there.");
  }
  if (D.k === "pk") {
    const p = P(D.id);
    if (k === "dbl") {
      add(["pd", 6], ["rd", -6], ["dbl", 0.7]);
      say2("Two men on him from here on.");
    } else if (k === "prs") {
      add(["bz", 0.7]);
      say2("He cannot catch it if nobody throws it.");
    } else if (p) {
      p.m = cl(p.m + 8, 5, 99);
      say2(`${sn(p.n)} claps twice and goes back out.`);
    }
  }
  if (D.k === "mo") {
    if (k === "tout") {
      L.to[u]--;
      L.m *= 0.2;
      say2("Timeout. You talk about nothing for thirty seconds, slowly.");
    } else if (k === "long") {
      add(["pr", -0.2, dv], ["tp", 0.3, dv]);
      say2("Everybody breathe. Run it, and take your time.");
    } else if (R() < 0.2 + leaders() * 0.12) {
      L.m = 0;
      addMo(u, 15);
      say2("The captains get everybody in a circle. It works.");
    } else say2("The captains get everybody in a circle. They are still in it.");
  }
  if (D.k === "tmp") {
    if (k === "fast") {
      add(["ry", 3.5, dv], ["px", 3.5, dv], ["tp", -0.3, dv], ["rd", -3, dv + 1], ["pd", -3, dv + 1]);
      say2("No huddle.");
    } else if (k === "slow") {
      add(["tp", 0.35, dv], ["rd", 3, dv + 1], ["pd", 3, dv + 1]);
      say2("You let the play clock run down to two, every time.");
    } else say2("No reason to change.");
  }
  if (D.k === "hot") {
    const p = P(D.id),
      off = p && p.p < 5,
      b = (v) => add([off ? "ry" : "rd", v], [off ? "px" : "pd", v]);
    if (p) {
      const flag = (t) => {
        penalty(u);
        addMo(op, 10);
        say(t, "b", u);
      };
      if (k === "sit") {
        p.sat = 1;
        L.back.push([p.i, L.q + 1]);
        LU = null;
        p.m = cl(p.m - 5, 5, 99);
        say2(`${sn(p.n)} sits down and throws his gloves.`);
      } else if (k === "talk") {
        if (R() < calmP(p)) {
          b(1.5);
          say2(`${sn(p.n)} listens, more or less, and goes back to work.`);
        } else flag(`${sn(p.n)} finishes his sentence anyway. Fifteen yards.`);
      } else if (R() < 0.5) {
        b(3);
        say2(`${sn(p.n)} plays the next three snaps like they owe him money.`);
      } else {
        p.sat = 1;
        LU = null;
        bump({ room: -1 });
        flag(`${sn(p.n)} throws a punch. Fifteen yards, and he is ejected.`);
      }
    }
  }
  if (D.k === "half") {
    const s = G.sk.day * 0.12,
      E = (D.E || halfE(u))[k];
    if (E) {
      E.forEach((f) => fx(...f));
      L.hk = HW2[k][3];
      L.hn = HW2[k][0];
      say2(HW2[k][2]);
    }
    if (k === "off") {
      L.ob[u] += 2 + s;
      say2("New script for the second half on offense.");
    }
    if (k === "def") {
      L.db[u] += 2 + s;
      say2("The defense comes out with a new look.");
    }
    if (k === "fire") {
      const ok = R() < fireP();
      L.hk = "fire" + (ok ? 1 : 0);
      if (ok) {
        L.ob[u] += 2.5;
        L.db[u] += 2.5;
        addMo(u, 30);
        say2("The speech lands. They come out flying.");
      } else {
        L.ob[u] -= 1.5;
        L.db[u] -= 1.5;
        bump({ room: -2 });
        say2("The speech falls flat. They have heard it before.");
      }
    }
    if (k === "calm") {
      L.ob[u] += 0.8;
      L.db[u] += 0.8;
      say2("Same plan, better execution.");
    }
  }
  clockCheck();
  tally();
}
function simOut() {
  const L = G.live;
  fixL(L);
  L.auto = 1;
  if (L.pg) markIt();
  if (L.dec) {
    const D = L.dec,
      k =
        D.b ||
        {
          "4th": D.o.find((o) => o[0] === "fg" || o[0] === "pu")?.[0] || "go",
          half: "calm",
          eoh: "fg",
          inj: "sit",
          two: "k",
          ons: "n",
          qb: "stay",
          def: "cv",
          play: "short",
        }[D.k] ||
        D.o[0][0];
    decide(k);
  }
  let n = 0;
  while (!L.over && n++ < 900) stepAll();
}
// scores from the other games, as far along as this one is
function ootNow() {
  const L = G.live;
  if (!L.oot || !L.oot.length || L.pre) return [];
  const el = L.over ? 9e9 : L.ot ? 3700 : (L.q - 1) * 900 + 900 - Math.max(0, L.c);
  return L.oot
    .map(([i, st]) => {
      const g = (G.s[G.w] || [])[i];
      if (!g || !g.d) return null;
      const t = el - st,
        pts = (s, k) => {
          if (t >= 3600) return s;
          if (t <= 0) return 0;
          const u = [];
          let r = s;
          while (r > 0) {
            const n = (r >= 7 && (r - 7) % 3 === 0) || r >= 20 || r % 7 === 0 ? 7 : r >= 3 ? 3 : r;
            u.push(n);
            r -= n;
          }
          return u.reduce((a, n, j) => a + (hsh(i * 53 + k * 17 + j, G.y + G.w) * 3600 <= t ? n : 0), 0);
        };
      return {
        g,
        h: pts(g.hs, 1),
        a: pts(g.as, 2),
        s: t <= 0 ? "Later" : t >= 3600 ? "Final" + (g.ot ? ", OT" : "") : "Q" + Math.min(4, Math.floor(t / 900) + 1),
      };
    })
    .filter(Boolean);
}

/* ---------- for the page ---------- */
// Plain numbers for whoever draws the screen. All are safe on old saves and return null when there is nothing to show.
// gdWin: {now,start,lo,hi,pts:[0-100 per snap],q:[snap where each new quarter starts]}
function gdWin() {
  const L = fixL(G.live),
    w = L.w;
  return w.length ? { now: w[w.length - 1], start: w[0], lo: Math.min(...w), hi: Math.max(...w), pts: w, q: L.wq } : null;
}
// gdMom: {v:0-100, side:0 home or 1 away, t:team, even}
function gdMom() {
  const L = fixL(G.live),
    i = L.m >= 0 ? 0 : 1,
    v = Math.min(100, Math.abs(L.m));
  return { v, side: i, t: L.t[i], even: v < 12 };
}
const driveObj = (L, d) => ({
  t: L.t[d[0]],
  side: d[0],
  q: d[1],
  c: d[2],
  from: yl(d[3]),
  n: d[4],
  yds: d[5],
  res: d[6],
  sec: d[7],
});
// gdDrive: the drive in progress. gdDrives: finished ones, newest first. {t,side,q,c,from,n,yds,res,sec}
function gdDrive() {
  const L = fixL(G.live),
    c = L.cd;
  return L.pre || L.over || !c ? null : driveObj(L, [...c, "", Math.max(0, (L.q - c[1]) * 900 + c[2] - Math.round(L.c))]);
}
function gdDrives() {
  const L = fixL(G.live);
  return [...L.dr].reverse().map((d) => driveObj(L, d));
}
// gdStar: player of the game {p:for face(),t:team,l:stat line}
const gdStar = () => (G.live.fin || {}).pg || null;
// gdCalls: your calls {h:question,c:choice,q,t:clock,w0,w1:win chance before and after,r:result,ev:[yours,best]}. gdKey: the one that moved the game most, with d the swing.
const gdCalls = () => fixL(G.live).dl;
function gdKey() {
  const e = gdCalls()
    .filter((e) => e.w1 != null)
    .sort((a, b) => Math.abs(b.w1 - b.w0) - Math.abs(a.w1 - a.w0))[0];
  return e && Math.abs(e.w1 - e.w0) >= 3 ? { ...e, d: e.w1 - e.w0 } : null;
}
// gdBig: a callout for what just happened {h:headline,s:detail,w:swing,k:'s' score,'t' turnover,'g' good}. ootNow: other scores {g,h,a,s:status}
// It belongs to the play that just ended: halftime clears it, and showBn() in ui.js takes it down after a few seconds.
function gdBig() {
  const L = fixL(G.live);
  if (!L.bn || L.over || L.pre || L.ln - L.bn.n > 1 || (L.dec && L.dec.k === "half")) return null;
  return L.bn.h2 != null && L.bn.h2 !== (L.q > 2 ? 1 : 0) ? null : L.bn;
}

/* ---------- the recommended plan ---------- */
// Tries every offense, defense and practice idea against this opponent with the same dice as real drives,
// and keeps the pair with the best scoring margin. Fast tempo for the better team, slow for the other one.
const PLN = {
  o: ["Run heavy", "Balanced", "Air it out"],
  d: ["Stop the run", "Balanced", "Coverage", "Blitz"],
  t: ["Slow", "Normal", "Fast"],
};
const recM = new WeakMap();
let recK = null; // the last plan worked out: campus and the pregame screen share it
function recPlan() {
  const L = G.live,
    p = G.plan;
  if (!L || !L.pre) {
    const g = myGame();
    if (!g) return { off: 1, def: 1, tempo: 1, why: "No game this week." };
    const i = g.h === G.u ? g.a : g.h,
      A = rate(G.u),
      B = rate(i),
      e = A.pas - B.pd - (A.run - B.rd),
      f = B.pas - A.pd - (B.run - A.rd),
      m = A.v - B.v,
      pl = { off: e > 4 ? 2 : 1, def: f > 5 ? 2 : f < -5 ? 0 : 1, tempo: m < -2 ? 0 : 1 };
    return { ...pl, why: recWhy(pl, A, B, m, i) };
  }
  const key = [G.y, G.w, G.u, L.t[0], L.t[1], p.pr, G.sk.day, L.wx && L.wx.k, L.t.map((t) => rate(t).v.toFixed(2))].join();
  if (recM.has(L) && recM.get(L).id === key) return recM.get(L);
  if (recK && recK.id === key) return recK;
  const keep = [p.o, p.d, p.t, L.key],
    u = L.u;
  let b = null;
  for (const k of L.keys || [{ k: "base" }]) {
    L.key = k.k;
    p.t = 1;
    let bo = null,
      bd = null;
    p.d = 1;
    for (const o of [1, 0, 2]) {
      p.o = o;
      const z = oddsD(u, planE(), {}, 400);
      if (!bo || z.pts > bo.v + 0.02) bo = { o, v: z.pts, sc: z.sc };
    }
    p.o = bo.o;
    for (const d of [1, 0, 2, 3]) {
      p.d = d;
      const z = oddsD(1 - u, planE(), {}, 400);
      if (!bd || z.pts < bd.v - 0.02) bd = { d, v: z.pts, sc: z.sc };
    }
    const v = bo.v - bd.v;
    if (!b || v > b.v + 0.01) b = { v, off: bo.o, def: bd.d, key: k.k, kn: k.n, sc: bo.sc, st: bd.sc };
  }
  [p.o, p.d, p.t, L.key] = keep;
  const A = rate(G.u),
    i = L.t[1 - u],
    B = rate(i);
  b.tempo = b.v < -0.25 ? 0 : 1;
  b.why = recWhy(b, A, B, b.v, i);
  b.id = key;
  recM.set(L, b);
  recK = b;
  return b;
}
function recWhy(b, A, B, m, i) {
  const n = T[i].n,
    r = (x) => Math.round(x);
  const o =
      b.sc != null
        ? `${Math.round(b.sc * 100)}% of your drives should score with it, against ${Math.round(b.st * 100)}% of theirs.`
        : A.pas - B.pd > A.run - B.rd
          ? `Your passing game is ${r(A.pas)} against a ${r(B.pd)} pass defense.`
          : `Your run game is ${r(A.run)} against a ${r(B.rd)} run defense.`,
    d = [
      `${n} runs better than it throws, so crowd the line.`,
      "",
      `${n} throws better than it runs, so drop back.`,
      "Your rush can get home, so send it.",
    ][b.def],
    t = b.tempo === 2 ? "The drives favor you, so play more of them." : b.tempo === 0 ? "The drives favor them, so play fewer of them." : "";
  return [o, d || t].filter(Boolean).join(" ");
}
function usePlan(b = recPlan()) {
  G.plan.o = b.off;
  G.plan.d = b.def;
  G.plan.t = b.tempo;
  if (b.key) setKey(b.key);
}
const onPlan = (b) => G.plan.o === b.off && G.plan.d === b.def && G.plan.t === b.tempo && (!b.key || G.live.key === b.key);
