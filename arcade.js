// Arcade layer: playable snaps, power-ups, weekly drills and the livelier game day.
// game.js and ui.js call in through a few lines marked ARC. Without this file the game plays exactly as before.
// Saved: G.ar_on (0 off), G.ar_m how much you play (0 big moments, 1 every offensive snap, 2 both sides, missing: not asked yet),
// G.ar_snd (1 on), G.ar_p powers held, G.ar_seen how-tos shown, G.ar_w weekly drill used, G.ar_v snaps seen lately,
// and in the live game L.ar (moment under way), L.ac count, L.al last play, L.ak last kind, L.ag great ones, L.aw win reward given,
// L.ks kinds shown this game, L.kv plays played, L.kw plays offered, L.kx sets offered, L.ars drive being simulated (-1 the rest),
// L.hot players on fire {id: power}, L.hu when a hot power was last used, L.arp good snaps by player,
// L.pn the punt in the air, L.ld half the crowd was used in, L.tk what the halftime talk did.
const ARCADE = (() => {
  /* ---------- rules: no page needed, so tests can run them in node ---------- */
  // A played snap hands game.js what happened (L.arz). A skipped one leaves the dice alone.
  const TUNE = { lv: 0.2, lr: 0.25, ll: 0.8, gw: 0.3, gh: 0.7, gu: 0.1, lw: 0.4, rs: 0.012, pb: 0.02, ps: 0.0095, ct: 0.25, sc: 1.4, bl: -0.42, up: [1, 0.28, -0.4],
    cl: 1.03, op: 2.5, tt: -0.5, od: 0.17, sd: 0.12, ud: [0.95, 0.3, -0.6], l8: 0.5, cs: 5, cc: 1.2, pt: 0.3, rc: 0.31, max: 5, bail: 0.3, ot: 3.2, yc: 0.84, yw: 0.25, ra: 0.05, rz: 2.6, dc: 4.2, dy: 0.28 };
  const PW = {
    freight: { n: "Freight Train", s: "Freight", x: "Runs through the next two men who hit him.", k: ["play", "ret", "pile"] },
    light: { n: "Lightning Feet", s: "Lightning", x: "Everybody else slows to half speed for three seconds.", k: ["play", "ret", "stop", "jump", "kick"] },
    hang: { n: "Hang Time", s: "Hang Time", x: "Leaves the ground and clears the next tackler.", k: ["play", "ret", "jump"] },
    ghost: { n: "Ghost", s: "Ghost", x: "The next man to grab him gets air.", k: ["play", "ret", "stop"] },
    laser: { n: "Laser Arm", s: "Laser", x: "The next throw is there almost as soon as it leaves.", k: ["play"] },
    magnet: { n: "Magnet Hands", s: "Magnet", x: "Anything close to him is caught.", k: ["play", "stop", "jump"] },
    quake: { n: "Earthquake", s: "Quake", x: "One stomp, and everybody near him goes down.", k: ["play", "ret", "stop"] },
    boots: { n: "Gravity Boots", s: "Boots", x: "Every cut costs him nothing for four seconds.", k: ["play", "ret", "stop", "pile"] },
    arms: { n: "Long Reach", s: "Reach", x: "A stiff arm that lands from three yards away.", k: ["play", "ret", "stop"] },
    icev: { n: "Ice Vision", s: "Ice", x: "The two nearest men freeze where they stand. On a kick, the wind shows its hand.", k: ["play", "ret", "stop", "kick"] },
    stop: { n: "Time Stop", s: "Time Stop", x: "Everybody else stops for a second and a half.", k: ["play", "ret", "stop"] },
    clones: { n: "Decoys", s: "Decoys", x: "Half of them chase a man who is not there.", k: ["play", "ret"] },
    meteor: { n: "Meteor", s: "Meteor", x: "Launches at the ball from across the field.", k: ["stop"] },
    wall: { n: "Iron Wall", s: "Iron Wall", x: "Your line holds nearly twice as long.", k: ["play", "pile"] },
  };
  // the six power-ups of older saves, and what they turned into
  const OLD = { ice: "light", trick: "clones", noise: "quake", eye: "icev", wind: "ghost" };
  const pkey = (k) => (PW[k] ? k : OLD[k]);
  const held = () => (G.ar_p = (G.ar_p || ["light"]).map(pkey).filter(Boolean).slice(0, 3));
  // Put a power in the bag for the next game. Returns its key, or null when the bag is full.
  function give(k) {
    const h = held();
    if (h.length > 2) return null;
    k = pkey(k) || pick(Object.keys(PW).filter((x) => !h.includes(x)));
    h.push(k);
    return k;
  }
  // For other files: every power with its name, picture and one line.
  const powers = () => Object.keys(PW).map((k) => ({ key: k, name: PW[k].n, text: PW[k].x, svg: icon(k, 48) }));
  const enabled = () => !!G && G.ar_on !== 0;
  const mode = () => (enabled() ? G.ar_m || 0 : 0);
  const simmed = (L) => L.ars === -1 || L.ars === (L.dv || 0);
  // One snap: what happened on the field, or the dice when nobody played it.
  function r(a) {
    const z = G.live.arz;
    return z && z.t ? z : a;
  }
  // The same for a kick, a try or a fake, which is one number: 2 always works, -1 never does.
  function f(p) {
    const z = G.live.arz;
    return !z ? p : z.ret ? (z.td ? 2 : -1) : z.ok != null ? (z.ok ? 2 : -1) : p;
  }
  // The words that go with a kick you saw.
  const kw = (v) => (G.live.arz && G.live.arz.kw) || v;
  // Kick returns: y is where it would have come out (kickoff) or the yards brought back (punt). 100 is all the way.
  let rv = 0;
  function ret(y, ko) {
    const z = G.live.arz;
    if (z && z.ret) return (rv = z.td ? 100 : ko ? z.y : z.g);
    return (rv = y);
  }

  /* players having a day: two of them a side at most */
  const DAY = {
    0: (s) => (s[2] >= 200 && s[3] >= 2) || s[3] >= 3 || s[6] >= 60,
    1: (s) => s[6] >= 85 || s[7] >= 2,
    2: (s) => s[9] >= 85 || s[10] >= 2,
    3: (s) => s[9] >= 60 || s[10] >= 2,
    5: (s) => s[12] >= 2 || s[11] >= 7,
    6: (s) => s[12] >= 2 || s[13] >= 1 || s[11] >= 9,
    7: (s) => s[13] >= 1 || s[11] >= 8,
    8: (s) => s[13] >= 1 || s[11] >= 8,
  };
  function heat() {
    const L = G.live;
    if (!enabled() || !L || !L.ps || L.over || L.np === L.hn) return;
    L.hn = L.np;
    for (const i in L.ps) {
      const s = L.ps[i];
      if ((L.hot || {})[i] || (!(s[2] > 150) && !(s[6] > 55) && !(s[9] > 55) && !(s[3] > 1) && !(s[7] > 1) && !(s[10] > 1) && !(s[12] > 1) && !(s[13] > 0) && !(s[11] > 6) && !((L.arp || {})[i] > 1))) continue;
      const p = G.t[L.t[s.t]].r.find((x) => x.i === +i);
      if (!p || !DAY[p.p] || !(DAY[p.p]({ ...[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ...s }) || (L.arp || {})[i] > 1)) continue;
      const h = (L.hot = L.hot || {});
      if (Object.values(h).filter((x) => x[1] === s.t).length > 1) continue;
      const a = p.p > 4 ? ["meteor", "light", "arms", "quake", "stop"] : p.p === 0 ? ["laser", "stop", "wall", "light"] : ["freight", "hang", "ghost", "boots", "clones", "stop"];
      h[i] = [a[p.i % a.length], s.t];
      say(
        [`${sn(p.n)} is on fire.`, `Nobody can do anything about ${sn(p.n)} right now.`, `${sn(p.n)} has stopped hearing the crowd.`, `Everything ${sn(p.n)} touches is working.`][(p.i + L.np) % 4],
        "g",
        s.t,
      );
    }
  }
  // worth about a point of rating to his side, no more
  const hotB = (v, i) => {
    const h = G.live.hot;
    return h && enabled() ? v + Object.values(h).filter((x) => x[1] === i).length * 0.8 : v;
  };
  const his_ = (i, side) => G.t[G.live.t[side]].r.find((x) => x.i === +i);
  const isHot = (p) => !!p && !!((G.live || {}).hot || {})[p.i];

  /* which snaps become moments */
  const KIND = ["throw", "run", "kick", "stop", "ret", "jump", "pile"];
  const used = (k) => (G.live.ks || []).includes(k);
  // Whatever word a decision uses, find the mini game that fits it.
  function kindOf(k, mine = true) {
    k = String(k || "").toLowerCase();
    if (KIND.includes(k)) return k;
    if (/return/.test(k)) return "ret";
    if (/kick|field goal|\bfg\b/.test(k)) return "kick";
    if (/stop|def|tackle|sack|blitz|pressure|cover|stack|drop eight/.test(k)) return "stop";
    if (/pile|push|trench|sneak/.test(k)) return "pile";
    if (/jump|hail/.test(k)) return "jump";
    if (/run|rush|guard|dive|ground|carry/.test(k)) return "run";
    if (/throw|pass|deep|short|shot|fade|corner|slant|flea|air|quick game/.test(k)) return "throw";
    return mine ? "throw" : "stop";
  }
  // The mini game for option k of the decision on screen, or null when that choice is not a snap.
  function kindFor(D, k) {
    const L = G.live,
      o = D.o.find((y) => y[0] === k);
    if (!o) return null;
    if (D.arc) return typeof D.arc === "string" ? kindOf(D.arc, L.p === L.u) : D.arc[k] ? kindOf(D.arc[k], L.p === L.u) : null;
    const t = {
      play: { run: "run", short: "short", deep: "jump", flea: "flea" },
      rz: { run: "run", short: "short", deep: "jump" },
      "4th": { go: "snap", fg: "kick", fk: "fake", ffg: "fake" },
      eoh: { fg: "kick", near: "short", go: "jump" },
      two: { p: "throw", r: "run" },
      def: { bz: "stop", cv: "stop", st: "stop" },
    }[D.k];
    if (t) return t[k] || null;
    if (D.w !== "p" || L.k2 || L.ko != null || /^(n|k|stand|ice|rush|y|y2)$/.test(k)) return null;
    const w = `${k} ${o[1]}`.toLowerCase();
    if (/field goal/.test(w)) return "kick";
    if (/\b(run|sneak|dive|keep it on the ground)\b/.test(w)) return "run";
    if (/\b(throw|pass|deep|short|shot|fade|slant|flea)\b/.test(w)) return "throw";
    return null;
  }
  // The three plays on the table. want narrows them to what the coach already chose.
  function sheet(want, two) {
    const L = G.live,
      Q = lineup()[L.u],
      g = two ? 3 : 100 - L.y,
      c = { dn: two ? 3 : L.dn, ds: two ? 3 : L.ds, g, L, qb: Q[0][0], rb: Q[1][0], wr: Q[2][0], te: Q[3][0] },
      n = (a, k) => (a || []).filter((x) => x === k).length,
      late_ = G.ar_v || [],
      ok = {
        run: (b) => b.f === "run",
        throw: (b) => b.f === "pass",
        short: (b, k) => b.f === "pass" && !/verts|hail|flea|dpass/.test(k),
        jump: (b, k) => /fade|hail|verts|flea|dpass|seam|wheel/.test(k),
        flea: (b, k) => k === "flea",
        fake: (b, k) => k === "fake",
        pile: (b, k) => k === "sneak",
      }[want],
      a = Object.keys(BOOK)
        .filter((k) => k !== "open" && (!ok || ok(BOOK[k], k)))
        .map((k) => {
          const b = BOOK[k];
          let fit = b.fit(c);
          if (k === "fake" && want !== "fake" && c.dn !== 4) fit = 0;
          if (want === "fake" || want === "flea" || want === "pile") fit = Math.max(fit, 1);
          if (b.once && n(L.kv, k)) fit = 0;
          if (fit <= 0) return null;
          return [k, n(L.kv, k) * 1.6 + n(L.kw, k) * 0.7 + (late_.includes(k) ? 0.25 : 0) - fit * (0.55 + hsh(L.np * 31 + L.s[0], k.length * 7 + k.charCodeAt(0) + k.charCodeAt(1)) * 0.9), fit];
        })
        .filter(Boolean)
        .sort((x, y) => x[1] - y[1]);
    if (!a.length) return [want === "run" ? "zone" : "slants"];
    const one = a[0],
      two_ = a.find((x) => x !== one && (ok || BOOK[x[0]].f !== BOOK[one[0]].f)) || a.find((x) => x !== one),
      rest = a.filter((x) => x !== one && x !== two_);
    let s = [one, two_, rest[0]].filter(Boolean);
    // never the same three twice
    for (let i = 1; i < rest.length && (L.kx || []).includes(s.map((x) => x[0]).sort().join()); i++) s = [one, two_, rest[i]];
    // the one that fits best goes first and wears the gold
    s.sort((x, y) => y[2] - x[2]);
    return s.map((x) => x[0]);
  }
  // Which kind of stop, given what they have called.
  function stopFor(oc, want) {
    const L = G.live,
      run = oc === "run",
      c = { g: 100 - L.y, ds: L.ds },
      n = (k) => (L.kv || []).filter((x) => x === k || x.startsWith(k + ":")).length,
      late_ = G.ar_v || [],
      qb = lineup()[1 - L.u][0][0],
      a = Object.keys(DEF)
        .filter((k) => (run ? DEF[k].run : DEF[k].pass) && (!DEF[k].fit || DEF[k].fit(c)) && !(k === "strip" && c.g < 12) && (!want || want.includes(k)))
        .map((k) => [k, n(k) * 3 + (late_.includes(k) ? 0.6 : 0) + hsh(L.np * 17 + L.y, k.charCodeAt(0) * 3) * 1.1 + (k === "strip" ? 1.6 : 0) - (k === "wall" ? 1.4 : 0) - (k === "spy" && qb && qb.a === 1 ? 0.6 : 0)])
        .sort((x, y) => x[1] - y[1]);
    if (!a.length) return want ? stopFor(oc) : ["hit", "zone"];
    const k = a[0][0],
      v = DEF[k].v || [""],
      w = v.map((x) => [x, (L.kv || []).includes(k + ":" + x) ? 1 : 0, hsh(L.np, x.charCodeAt(0) || 1)]).sort((x, y) => x[1] - y[1] || x[2] - y[2])[0][0];
    return [k, w];
  }
  // Side i's snaps are all yours in this mode, so the coach's questions about a single one are not needed.
  const own = (v, i) => mode() > (i === G.live.u ? 0 : 1) && !simmed(G.live);
  const left = () => mode() > 0 || (G.live.ac || 0) < TUNE.max + (G.live.q > 3 ? 1 : 0);
  // Asked just before a snap (c is set on fourth down: fg, go or pu). Stops the game with a small decision when this one should be played.
  function ask(v, o, c) {
    const L = G.live;
    if (!enabled() || L.auto || L.dec || L.over || L.arn === L.np) return false;
    const mine = o === L.u,
      rt = !mine && (c === "ko" || c === "pu"),
      gl = L.ds >= 100 - L.y,
      lv0 = askLv();
    // the first snap you ever see: how much of this do you want to play?
    if (G.ar_m == null && lv0 && typeof A !== "undefined" && !rt) {
      L.dec = { k: "arc", m: "how", h: "How much do you want to play?", x: "You can change this any time under the game buttons.", o: [["go", "Pick", ""], ["let", "Big moments", ""]], b: "let", w: "p" };
      return true;
    }
    const all = mode(),
      every = !rt && (all > 1 || (all && mine)) && !simmed(L);
    let k = null,
      w = 0;
    if (every) {
      if (!mine && (c === "pu" || c === "ko")) return false;
      k = mine ? (c === "ko" ? null : "snap") : c === "fg" ? "block" : "stop";
      if (!k) return false;
    } else {
      if (all && !rt && L.ars != null && simmed(L)) return false;
      if (!left()) return false;
      // One budget with the coach's questions (game.js): a moment takes the place of a question, it is never one more.
      const nd = L.nd || 0;
      if (!lv0 || (L.am || 0) >= (lv0 > 1 ? 5 : 3) || nd >= (lv0 > 1 ? 10 : 6) - (L.q < 3 ? 1 : 0)) return false;
      if (L.np - L.lq < 8 && !(L.ot || L.q > 3)) return false;
      const ld = L.s[L.u] - L.s[1 - L.u],
        late = L.q >= 4 && Math.abs(ld) <= 8 && (L.ot || L.c < 420),
        red = L.y >= 80,
        stops = (L.ks || []).filter((x) => x === "stop" || x === "block").length;
      if (rt) {
        if (used("ret") || (L.mop || [])[L.u] || (c === "pu" && L.y > 55)) return false;
        k = "ret";
        w = 0.5 + hsh(L.np, 12) * 0.24;
      } else if (c === "pu") return false;
      else if (c === "fg") {
        const big = (L.q >= 4 && ld <= 0 && ld >= -3 && (L.ot || L.c < 180)) || (L.ot && L.q > 4);
        if (!mine) {
          if (used("block") || stops > 1) return false;
          k = "block";
          w = L.q >= 4 && Math.abs(ld) < 8 ? 0.95 : 0.42 + hsh(L.np, 13) * 0.2;
        } else {
          if (used("kick") && !big && lv0 < 2) return false;
          k = "kick";
          w = big ? 1.2 : L.q === 2 && L.c < 20 ? 0.85 : L.q >= 4 && Math.abs(ld) < 8 ? 0.8 : 0.5;
        }
      } else if (mine) {
        k = "snap";
        if (L.dn >= 3 || c === "go") w = 0.66 + (L.ds <= 1 ? 0.14 : 0) + (c === "go" ? 0.3 : 0);
        else if (L.y >= 90 && gl) w = 0.55;
        else if (L.dn === 1 && L.y < 60 && !used("snap") && hsh(L.np, 8) < 0.3) w = 0.5;
        else return false;
      } else {
        if (L.dn !== 3 || stops > (lv0 > 1 ? 2 : 1)) return false;
        k = "stop";
        w = 0.66;
      }
      w += (red ? 0.18 : 0) + (late ? 0.4 : 0) - (k === L.ak ? 0.12 : 0) - (L.q > 3 && Math.abs(ld) > 17 ? 0.4 : 0);
      // Spread them over the game: easy to earn when behind the pace, hard when ahead of it.
      const t = L.ot ? 1 : ((L.q - 1) * 900 + 900 - L.c) / 3600,
        n = L.am || 0,
        d = n - t * (lv0 > 1 ? 5 : 3),
        gap = L.np - (L.al || -9),
        lim = d < -0.6 ? 0.4 : d < 0.35 ? 0.62 : 0.92;
      if (w < lim || (gap < 9 && w < 1)) return false;
      L.am = (L.am || 0) + 1;
      L.lq = L.np;
      L.nd = nd + 1;
    }
    // What the other side has called is settled now, with the same dice the play would have used.
    let oc = null,
      st = null,
      picks = null;
    if (k === "stop") {
      const X = ctx(o),
        p = X.pr + (L.dn >= 3 && L.ds > 5 ? 0.3 : 0) - (L.ds <= 2 ? 0.22 : 0);
      oc = R() < p ? (R() < X.dp ? "deep" : R() < X.sh ? "short" : "pass") : "run";
      st = stopFor(oc);
    }
    if (k === "snap") {
      picks = sheet();
      L.kw = [...(L.kw || []), ...picks].slice(-45);
      L.kx = [...(L.kx || []), [...picks].sort().join()].slice(-40);
    }
    // the punt is already on its way down
    if (rt && c === "pu") L.pn = cl(ri(36, 50), 20, Math.max(20, 95 - L.y));
    L.dec = {
      k: "arc",
      m: k,
      c: c || 0,
      oc,
      ...(st ? { st } : {}),
      ...(picks ? { picks } : {}),
      ...(every ? { every: 1 } : {}),
      h: rt
        ? c === "ko"
          ? "Kickoff, coming to you"
          : `They punt from ${L.y < 50 ? "their own " + L.y : L.y === 50 ? "midfield" : "your " + (100 - L.y)}`
        : `${ordn(Math.min(4, L.dn))} and ${gl ? "goal" : L.ds} at ${mine ? yl(L.y) : L.y < 50 ? "their " + L.y : L.y === 50 ? "midfield" : "your " + (100 - L.y)}`,
      x: { ret: "Eleven men, one seam.", snap: "Pick one and go play it.", kick: `${117 - L.y} yards. The whole building is watching one foot.`, stop: `${T[L.t[o]].n} has the ball.`, block: `${117 - L.y} yards. Get a hand on it.` }[k],
      o: [
        ["go", "Play it", "A few seconds, one thumb"],
        ["let", "Let them play it", rt ? "The staff handles this kick" : "The staff handles this snap"],
      ],
      b: "let",
      w: "p",
    };
    return true;
  }
  function count(k, v) {
    const L = G.live;
    L.ac = (L.ac || 0) + 1;
    L.al = L.np;
    L.ak = k;
    L.arn = L.np;
    L.ks = [...(L.ks || []), k].slice(-60);
    if (v) {
      L.kv = [...(L.kv || []), v].slice(-90);
      G.ar_v = [...(G.ar_v || []).filter((x) => x !== v.split(":")[0]), v.split(":")[0]].slice(-9);
    }
  }
  // "Let them play it": the snap is simulated as if nobody had asked.
  function pass() {
    const L = G.live,
      D = L.dec;
    L.dec = null;
    delete L.ar;
    if (D.m === "how") {
      if (G.ar_m == null) G.ar_m = 0;
      return;
    }
    count(D.m);
    if (D.c && D.c !== "ko") L.d4 = D.c;
  }
  // The page was closed in the middle of a snap: nothing good comes of it, whatever kind it was.
  // An empty defense gives up nine yards, or the first down if that is more, or the score when it is their last chance.
  const free_ = (L) => (L.q >= 4 && !L.ot && L.c <= 12 && L.s[L.p] <= L.s[1 - L.p] ? 100 - L.y : Math.min(Math.max(9, L.ds), 100 - L.y));
  function broke(m) {
    const L = G.live;
    if (m === "ret") return { ret: 1, y: 18, g: 0, td: 0 };
    if (m === "kick") return { ok: 0 };
    if (L.dec && L.dec.k === "two") return { ok: m === "stop" || m === "block" ? 1 : 0 };
    if (m === "block") return { ok: 1 };
    // you walked off your own defense: they take what is there
    if (m === "stop") return { t: "R", g: free_(L), td: free_(L) >= 100 - L.y ? 1 : 0, tx: "Eleven men look to the sideline, and nobody is there. They run right through it." };
    return { t: "R", g: -Math.max(0, Math.min(6, L.y - 1)), tx: "The snap gets away from everybody and somebody falls on it." };
  }
  // Commit a played moment: choose, run the snap, and say what happened. ch is the option picked, call the kind of play it turned into,
  // z what happened on the field ({t, g, ...} like roll(), {ok} for a kick or a try, {ret, y, g, td} for a return). Without z the dice decide.
  function resolve(ch, q, call, z, v) {
    const L = G.live,
      D = L.dec,
      m = L.ar && L.ar.k,
      b = { s: [...L.s], np: L.np, ln: L.ln, o: L.p, y: L.y, ds: L.ds, st: JSON.stringify(L.st) };
    delete L.ar;
    rv = 0;
    L.arz = z || null;
    if (q >= 0.85) L.ag = (L.ag || 0) + 1;
    if (z && z.who && !z.ret && q >= 0.8) {
      const p = b.o === L.u ? z.who : z.tk;
      if (p) (L.arp = L.arp || {})[p.i] = (L.arp[p.i] || 0) + 1;
    }
    if (D.k === "arc") {
      L.dec = null;
      count(D.m, v);
      if (D.c && D.c !== "ko" && !(z && z.t)) L.d4 = D.c;
      if (z && z.t && L.dn === 4) L.d4 = "go";
      if (D.c !== "fg" && D.m !== "ret") L.call = D.oc || call || null;
    } else {
      count(m, v);
      decide(ch);
    }
    let n = 0;
    while (L.np === b.np && !L.dec && !L.over && n++ < 8) stepAll();
    delete L.arz;
    if (D.m === "ret") {
      // 100 by the dice, or the kickoff that the game itself takes back
      const td = L.s[L.u] - b.s[L.u] >= 6,
        ko = D.c === "ko",
        y = cl(ko ? rv : 100 - L.y, 1, 99),
        at_ = ko ? y : L.y,
        w = sn(lineup()[L.u][1][0].n),
        tx = td
          ? (L.log.slice(-4).find((l) => l.k === "s") || {}).t || ""
          : ko
            ? `${w} brings it out to ${at_ > 50 ? "their " + (100 - at_) : at_ === 50 ? "midfield" : "your " + at_}.`
            : rv > 0
              ? `${w} brings the punt back ${plural(rv, "yard")}.`
              : `${w} is swallowed right where he caught it.`;
      if (!td) say(tx, "", L.u);
      return { e: td ? "td" : "", td, ret: 1, ko, y: at_, g: rv, ps: false, pts: L.s.map((v, i) => v - b.s[i]), o: L.u, mine: true, tx, good: td || (ko ? at_ >= 30 : rv >= 8) };
    }
    const lg = L.log.slice(-Math.min(L.log.length, Math.max(1, L.ln - b.ln))),
      e = (lg.find((l) => l.e) || {}).e || "",
      st = JSON.parse(b.st),
      run = L.st[b.o][0] - st[b.o][0],
      ps = L.st[b.o][1] - st[b.o][1],
      pts = L.s.map((v, i) => v - b.s[i]),
      tx = (lg.find((l) => !"doq".includes(l.k || "-")) || lg[0] || {}).t || "";
    const td = pts[b.o] >= 6,
      r = {
        e: td ? "td" : e,
        td,
        g: run || ps,
        ps: z && z.t ? z.t === "C" : !run,
        pts,
        o: b.o,
        mine: b.o === L.u,
        fd: !td && (run || ps) >= b.ds && !/fum|int|six/.test(e),
        tx,
        two: D.k === "two" && pts[b.o] === 2,
        sf: pts[1 - b.o] === 2,
      };
    if (!r.e && !run && !ps && D.k !== "two" && (z ? z.t === "N" : !/run|pile|snap/.test(D.k === "arc" ? D.m : m))) r.e = "inc";
    r.good = r.mine
      ? td || r.fd || r.e === "fg" || pts[L.u] > 0 || (!r.e && r.g >= Math.max(4, b.ds * 0.45))
      : !(td || r.fd || r.e === "fg") && (["sk", "int", "fum", "inc", "fm", "six"].includes(r.e) || r.g < b.ds);
    return r;
  }

  /* ---------- drawing ---------- */
  const INK = "#0a0e14",
    TAU = Math.PI * 2;
  const mix = (a, b, k) => {
    const v = (h, i) => parseInt(h.slice(i, i + 2), 16);
    return (
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(v(a, i) * (1 - k) + v(b, i) * k)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  };
  const font = (px, w = 900) => `${w} extra-condensed ${px}px Archivo, "Arial Narrow", Impact, sans-serif`;
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  // Uniforms: home in its color, the road team in white with its own helmet and trim.
  function kit(i, home) {
    const t = T[i],
      c1 = t.c1,
      c2 = cr(t.c1, t.c2) > 1.5 ? t.c2 : lum(t.c1) > 0.4 ? "#15171a" : "#f2f0ea",
      lt = lum(c1) > 0.72,
      j = home ? (lum(c1) < 0.012 ? "#23262d" : c1) : lt ? "#ffffff" : "#f4f4f1",
      num = home ? (cr(j, c2) > 2.6 ? c2 : on(j)) : cr(c1, "#ffffff") > 2.6 ? c1 : cr(c2, "#ffffff") > 2.6 ? c2 : "#15171a",
      h = home || !lt ? (lum(c1) < 0.012 ? "#23262d" : c1) : c2;
    return {
      i,
      j,
      num,
      h,
      st: cr(h, c2) > 1.35 ? c2 : on(h),
      p: home ? (cr(j, "#e9e9e4") > 1.5 ? "#e9e9e4" : c2) : cr(c1, "#ffffff") > 1.7 ? c1 : c2,
      sock: home ? j : c1,
      trim: home ? c2 : c1,
    };
  }
  // Shadow, light and rim tones of one cloth, kept so a frame does not mix them again.
  const TONE = new Map();
  const tone = (col) => {
    let t = TONE.get(col);
    if (t) return t;
    const h = col.length === 4 ? "#" + [1, 2, 3].map((i) => col[i] + col[i]).join("") : col,
      v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
      mix = (to, a) => `rgb(${v.map((q, i) => Math.round(q + (to[i] - q) * a))})`,
      l = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255;
    t = { c: col, d: mix([14, 18, 46], l > 0.7 ? 0.3 : 0.4), l: mix([255, 244, 220], l < 0.15 ? 0.2 : 0.3) };
    if (TONE.size > 300) TONE.clear();
    TONE.set(col, t);
    return t;
  };
  // How heavy he is, 0 a receiver to 1 a lineman, read from the number when o.bd does not say.
  const build = (n) => (n >= 60 && n < 80) || n >= 90 ? 1 : n >= 50 && n < 60 ? 0.78 : n >= 40 && n < 50 ? 0.55 : n >= 20 && n < 40 ? 0.36 : 0.1;
  // Men who hold still (linemen, stances, men on the ground) are painted once per size step and stamped after that,
  // so a full line costs little more than one man. Everybody else is drawn fresh each frame.
  const STAMP = new Map(),
    SEEN = new Map();
  function man(c, X, Y, h, o) {
    const q = c.getTransform ? c.getTransform().a : 0;
    if (q && (Y - h * 1.3 > c.canvas.height / q || Math.abs(X - c.canvas.width / q / 2) > c.canvas.width / q / 2 + h)) return; // out of the picture
    if (!/^(set|block|stand|hold|down)$/.test(o.p) || o.lean || o.up || o.ns || o.ball || !q || h < 8 || h * q > 270) return draw1(c, X, Y, h, o);
    const k = o.k,
      b = Math.pow(1.13, Math.ceil(Math.log(h) / Math.log(1.13))),
      look = Math.round((o.look || 0) * 4) / 4,
      id = [k.j, k.num, k.h, k.st, k.p, k.sock, k.trim, o.n, o.sk, o.b, o.p, o.bd, o.d, look, o.gl, q, Math.round(b)].join();
    let v = STAMP.get(id);
    if (!v) {
      // the camera is running at him: a size that will not last is not worth keeping
      const t = (SEEN.get(id) || 0) + 1;
      if (SEEN.size > 400) SEEN.clear();
      SEEN.set(id, t);
      if (t < 8) return draw1(c, X, Y, h, o);
      v = document.createElement("canvas");
      v.width = Math.ceil(b * 1.7 * q);
      v.height = Math.ceil(b * 1.46 * q);
      const g = v.getContext("2d");
      g.scale(q, q);
      draw1(g, b * 0.85, b * 1.15, b, { ...o, look });
      if (STAMP.size > 110) STAMP.delete(STAMP.keys().next().value);
      STAMP.set(id, v);
    }
    c.drawImage(v, X - h * 0.85, Y - h * 1.15, h * 1.7, h * 1.46);
  }
  // One player, drawn in a 100-unit tall box with his feet at 0,0, about seven helmets tall, lit from the upper left.
  // o.k kit, o.b seen from behind, o.p pose, o.a run phase, o.bd build 0 to 1 (else from his number).
  function draw1(c, X, Y, h, o) {
    const s = h / 100,
      k = o.k,
      p = o.p || "run",
      B = o.bd == null ? build(o.n || 0) : o.bd,
      n = o.n || 0,
      v1 = ((n * 7 + 3) % 11) / 5 - 1, // small differences from man to man
      back = !!o.b,
      run = p === "run" || p === "carry" || p === "reach",
      sw = run ? Math.sin(o.a || 0) : 0,
      three = p === "set" && B > 0.9,
      fine = h > 62 && !o.ns,
      mid = h > 34 && !o.ns, // a ghost in his own trail is flat color only
      P = 16.8 + B * 6.2, // half the pads
      W = 8.8 + B * 5.4, // half the waist
      T = 1 + B * 0.32, // limb thickness
      ow = Math.max(2.3, 1.7 / s),
      sk = tone(o.sk || "#a56b43"),
      dim = (q) => (lum(q) < 0.012 ? "#262a33" : q), // black cloth still needs a lit side
      J = tone(k.j),
      PT = tone(dim(k.p)),
      SO = tone(dim(k.sock)),
      TR = tone(k.trim),
      HE = tone(k.h),
      GL = tone(dim(o.gl || k.trim)),
      SH = tone(o.b || n % 3 ? "#f2f2ee" : "#23272e");
    c.save();
    c.translate(X, Y);
    if (!o.ns) {
      c.fillStyle = "rgba(2,14,8,.4)";
      c.beginPath();
      const flat = p === "down" || p === "dive";
      c.ellipse(3 * s, 0.5 * s, (flat ? 42 : 17 + P * 0.5) * s, (flat ? 8 : 5.5) * s, 0, 0, TAU);
      c.fill();
    }
    c.translate(0, -(o.up || 0) * s);
    c.scale(s, s);
    let L = 1; // the side of him that is in shadow
    if (p === "down") {
      c.translate(0, -11);
      c.rotate((o.d || 1) * 1.42);
      c.translate(0, 46);
      L = o.d || 1;
    } else if (p === "dive") {
      c.translate(0, -26);
      c.rotate((o.d || 1) * 1.05);
      c.translate(0, 44);
      L = o.d || 1;
    } else if (o.lean) c.rotate(o.lean);
    if (run) c.translate(0, (Math.abs(sw) - 1) * 1.6);
    c.lineCap = c.lineJoin = "round";

    /* pens: every shape is inked first, a touch heavier on the shadow side, then filled in two or three flat tones */
    const seg = (a, b, r1, r2, bulge = 0) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.atan2(dy, dx),
        nx = -Math.sin(t),
        ny = Math.cos(t),
        q = (r1 + r2) / 2 + bulge,
        mx = a[0] + dx * 0.4,
        my = a[1] + dy * 0.4;
      c.moveTo(a[0] + nx * r1, a[1] + ny * r1);
      c.arc(a[0], a[1], r1, t + Math.PI / 2, t - Math.PI / 2);
      c.quadraticCurveTo(mx - nx * q, my - ny * q, b[0] - nx * r2, b[1] - ny * r2);
      c.arc(b[0], b[1], r2, t - Math.PI / 2, t + Math.PI / 2);
      c.quadraticCurveTo(mx + nx * q, my + ny * q, a[0] + nx * r1, a[1] + ny * r1);
    };
    const ink = () => {
      if (o.ns) return;
      c.save();
      c.translate(0.45 * L, 0.45);
      c.lineWidth = ow;
      c.strokeStyle = c.fillStyle = INK;
      c.stroke();
      c.fill();
      c.restore();
    };
    // a limb: [from, to, r1, r2, tone, bulge] parts sharing one outline
    const limb = (S_) => {
      if (o.ns) {
        for (const z of S_) {
          c.fillStyle = z[4].c;
          c.beginPath();
          seg(z[0], z[1], z[2], z[3], z[5]);
          c.fill();
        }
        return;
      }
      // the outline is the same shape a little fatter: a plain fill, far cheaper than a stroke
      const g = ow / 2,
        e = 0.45 * L;
      c.fillStyle = INK;
      c.beginPath();
      for (const z of S_) seg([z[0][0] + e, z[0][1] + 0.45], [z[1][0] + e, z[1][1] + 0.45], z[2] + g, z[3] + g, z[5]);
      c.fill();
      for (const z of S_) {
        c.fillStyle = z[4].d;
        c.beginPath();
        seg(z[0], z[1], z[2], z[3], z[5]);
        c.fill();
        // the lit plane, moved toward the light, leaves a crisp shadow down the far side
        const m = Math.min(z[2], z[3]) * 0.3 * L;
        c.fillStyle = z[4].c;
        c.beginPath();
        seg([z[0][0] - m, z[0][1] - 0.2], [z[1][0] - m, z[1][1] - 0.2], z[2] * 0.74, z[3] * 0.72, (z[5] || 0) * 0.8);
        c.fill();
        if (fine) {
          c.strokeStyle = z[4].l;
          c.lineWidth = 0.9;
          c.beginPath();
          c.moveTo(z[0][0] - z[2] * 0.72 * L, z[0][1] + (z[1][1] - z[0][1]) * 0.25);
          c.lineTo(z[1][0] - z[3] * 0.72 * L, z[0][1] + (z[1][1] - z[0][1]) * 0.8);
          c.stroke();
        }
      }
    };
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const stripe = (a, b, w, col) => {
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.lineWidth = w;
      c.lineCap = "butt";
      c.strokeStyle = col;
      c.stroke();
      c.lineCap = "round";
    };
    // a band around a limb at t, width along the limb g
    const band = (a, b, t, r, g, col) => {
      const q = lerp(a, b, t),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (-(b[1] - a[1]) / l) * r,
        ny = ((b[0] - a[0]) / l) * r;
      stripe([q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], g, col);
    };

    /* where everything is: hips, shoulders, helmet, then knees, feet, elbows and hands for each side */
    let hip = -49,
      sho = -80,
      hy = 0,
      hx = (o.look || 0) * 1.6,
      kn = [[-7.4, -27], [7.4, -27]],
      ft = [[-8.6, -4], [8.6, -4]],
      fm = ["flat", "flat"], // flat, sole (heel kicked up) or toe
      el = [[-P - 4, -62], [P + 4, -62]],
      ha = [[-P - 2, -47], [P + 2, -47]],
      over = [1, 1], // arm in front of the body
      thr = [1, 1]; // knee toward us swells
    if (run) {
      [-1, 1].forEach((d, i) => {
        const v = d < 0 ? sw : -sw,
          u = Math.max(0, (v + 0.35) / 1.35), // both feet leave the grass between strides
          e = Math.max(0, -v);
        if (back) {
          kn[i] = [d * (7 + u * 2.4), -27 - u * 6];
          ft[i] = [d * (6.4 - e * 2), -4 - u * 24 + e * 2];
          fm[i] = u > 0.35 ? "sole" : "flat";
        } else {
          kn[i] = [d * (7 + u * 2.6), -27 - u * 14];
          ft[i] = [d * (6.4 - e * 2), -4 - u * 19 - e * 3];
          fm[i] = u > 0.3 ? "toe" : "flat";
          thr[i] = 1 + u * 0.22;
        }
        // arms swing against the legs
        el[i] = [d * (P + 5 + e), -64 - v * 3];
        ha[i] = [d * (P + 2 - e * 5.5), -55 - e * 14 + u * 2];
        over[i] = back ? u > 0 : e > 0;
      });
      if (back) sho += 2;
    }
    if (p === "reach" || p === "cheer") {
      const wv = p === "cheer" ? Math.sin((o.a || 0) * 1.3) * 3 : 0;
      el = p === "cheer" ? [[-P - 8, -86], [P + 8, -86]] : [[-P - 1, -92], [P + 1, -92]];
      ha = p === "cheer" ? [[-P - 5 + wv, -103], [P + 5 - wv, -103]] : [[-9 + v1 * 2, -106 - v1], [9 + v1 * 2, -106 + v1]];
      over = [0, 0];
      if (p === "cheer") {
        ft = [[-10, -4], [10, -4]];
        kn = [[-9, -26], [9, -26]];
      }
    } else if (p === "carry") {
      el[1] = [P + 5, -64];
      ha[1] = back ? [P + 1.5, -51] : [P - 8, -58];
      over[1] = 1;
    } else if (p === "throw") {
      const v = o.v || 0;
      kn = [[-9, -26], [8, -25]];
      ft = [[-13, -4], [10, -5]];
      el = [[-P - 5, -64], v < 0.5 ? [P + 9, -80] : [P + 4, -91]];
      ha = [[-P + 4, -58], v < 0.5 ? [P + 5, -96] : [P - 5, -106]];
      over = [back ? 0 : 1, 0];
    } else if (p === "qb") {
      hip = -45;
      sho = -76;
      kn = [[-9, -25], [9, -25]];
      ft = [[-11, -4], [11, -4]];
      el = [[-P - 3, -62], [P + 6, -64]];
      ha = back ? [[-6, -70], [P + 1, -76]] : [[-1, -66], [8, -66]];
      over = back ? [0, 1] : [1, 1];
    } else if (p === "dive") {
      kn = [[-6, -26], [8, -27]];
      ft = [[-8, -5], [13, -9]];
      fm = ["sole", "sole"];
      el = [[-P + 1, -94], [P - 1, -94]];
      ha = [[-9, -112], [9, -110]];
      over = [0, 0];
    } else if (p === "down") {
      kn = [[-9, -27], [13, -30]];
      ft = [[-8, -5], [8, -13]];
      fm = ["sole", "sole"];
      el = [[-P - 9, -72], [P + 7, -66]];
      ha = [[-P - 14, -87], [P + 13, -78]];
      over = [0, 0];
    } else if (p === "block") {
      hip = -41;
      sho = -69;
      kn = [[-13, -23], [13 + v1, -23]];
      ft = [[-14 - v1 * 2, -4 - Math.max(0, v1) * 2], [14 + v1 * 2, -4 - Math.max(0, -v1) * 2]];
      el = back ? [[-P - 5, -58], [P + 5, -58]] : [[-P - 6, -56], [P + 6, -56]];
      ha = back ? [[-P + 1, -70 - v1 * 2], [P - 1, -70 + v1 * 2]] : [[-9, -61 - v1 * 2], [9, -61 + v1 * 2]];
      over = back ? [0, 0] : [1, 1];
    } else if (p === "kick") {
      const v = o.kv || 0;
      kn = [[-7, -26], [8 + v * 7, -26 - v * 17]];
      ft = [[-7, -4], [11 + v * 14, -13 - v * 46]];
      fm = ["flat", v < 0.4 ? "sole" : "toe"];
      el = [[-P - 9, -70], [P + 9, -78]];
      ha = [[-P - 19, -60], [P + 20, -89]];
      over = [0, 0];
    } else if (p === "hold") {
      // on one knee, hands out to the ball beside him
      hip = -24;
      sho = -52;
      kn = [[-10, -22], [9, -8]];
      ft = [[-13, -4], [17, -5]];
      el = [[-P - 5, -39], [6, -40]];
      ha = [[-P - 12, -27], [-P - 6, -22]];
      hx = -3;
    } else if (three) {
      // three-point stance: hips up, one hand in the grass
      hip = back ? -39 : -33;
      sho = back ? -55 : -49;
      kn = [[-13, -21], [13, -21]];
      ft = [[-13, -4], [15, -4]];
      el = [[-P - 2, -31], [P - 1, -26]];
      ha = [[-12, -22], [P - 5, -5]];
      over = back ? [0, 0] : [1, 1];
    } else if (p === "set") {
      // on his feet, bent at the knees; a receiver stands taller with one foot back
      const w = B < 0.3;
      hip = w ? -45 : -39;
      sho = w ? -73 : -64;
      kn = w ? [[-7, -25], [8, -27]] : [[-14, -23], [14, -23]];
      ft = w ? [[-7, -4], [9, -8]] : [[-15, -4], [16, -5]];
      el = w ? [[-P - 3, -59], [P + 3, -59]] : [[-P - 5, -50], [P + 5, -50]];
      ha = w ? [[-P + 1, -46], [P - 1, -46]] : [[-P + 5, -36], [P - 5, -36]];
      over = back ? [0, 0] : [1, 1];
    }
    hy = three ? (back ? sho - 7 : sho - 1) : sho - 11.6 + (p === "block" || (p === "set" && B >= 0.3) ? 2 : 0) + (run && back ? 1 : 0);

    /* legs */
    const socks = B > 0.6 || n % 4 === 1 ? 0.08 : 0.42; // where the sock starts below the knee
    const leg = (i) => {
      const d = i ? 1 : -1,
        H0 = [d * W * 0.52, hip],
        K = kn[i],
        F = ft[i],
        q = thr[i],
        cut = lerp(K, F, socks),
        bare = socks > 0.2 && Math.abs(F[1] - K[1]) > 9;
      limb([
        ...(bare ? [[K, cut, 3.9 * T, 4.4 * T, sk, 0.3], [cut, F, 4.4 * T, 2.7 * T, SO, 0.7 * T]] : [[K, F, 4.1 * T, 2.7 * T, SO, 1.7 * T]]),
        [H0, K, 6.4 * T, 4.6 * T * q, PT, 1.2 * T],
      ]);
      if (fine) band(K, F, bare ? socks + 0.06 : 0.5, 4.3 * T, 1.7, k.trim);
      if (mid) {
        // pant stripe down the outside, knee and thigh pads
        const o1 = [H0[0] + d * 4.4 * T, H0[1] + 1],
          o2 = [K[0] + d * 3 * T * q, K[1] - 2.4];
        stripe(o1, o2, 2.2, k.st === k.p ? k.trim : k.sock === k.p ? k.trim : k.sock);
        if (fine && !back) {
          c.strokeStyle = PT.d;
          c.lineWidth = 0.9;
          c.beginPath();
          const t = lerp(H0, K, 0.52);
          c.ellipse(t[0] - d * 0.6, t[1], 3 * T, 4.2 * T, 0, 0.2, 2.6);
          c.moveTo(K[0] - 2.6 * T, K[1] + 1.4 * T);
          c.quadraticCurveTo(K[0], K[1] + 3.4 * T, K[0] + 2.6 * T, K[1] + 1.4 * T);
          c.stroke();
        } else if (fine) {
          c.strokeStyle = PT.d;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(K[0] - 2.8 * T, K[1] - 1.4);
          c.quadraticCurveTo(K[0], K[1] + 0.6, K[0] + 2.8 * T, K[1] - 1.4);
          c.stroke();
        }
      }
      cleat(F, d, fm[i]);
    };
    const cleat = (F, d, m) => {
      const [x, y] = F;
      c.beginPath();
      if (m === "sole") c.ellipse(x, y + 0.6, 3.3 * T, 5.4, d * 0.12, 0, TAU);
      else if (m === "toe") {
        c.moveTo(x - 3 * T, y - 1);
        c.quadraticCurveTo(x - 3.6 * T, y + 7, x + d * 0.6, y + 7.4);
        c.quadraticCurveTo(x + 3.6 * T, y + 7, x + 3 * T, y - 1);
        c.closePath();
      } else {
        c.moveTo(x - d * 3 * T, y - 1.6);
        c.lineTo(x - d * 3.5 * T, y + 4);
        c.lineTo(x + d * (back ? 5 : 6.6) * T, y + 4);
        c.quadraticCurveTo(x + d * (back ? 5 : 6.4) * T, y + 0.8, x + d * 3 * T, y - 1.6);
        c.closePath();
      }
      ink();
      c.fillStyle = m === "sole" ? "#3a414c" : SH.c;
      c.fill();
      if (m === "sole") {
        if (fine) {
          c.fillStyle = "#c9ced6";
          for (const [a, b] of [[-1.3, -2.4], [1.3, -2.4], [-1.4, 0.6], [1.4, 0.6], [-1, 3.6], [1, 3.6]]) c.fillRect(x + a * T - 0.6, y + b - 0.1, 1.2, 1.2);
        }
      } else if (m === "flat") {
        c.fillStyle = "#1b2028";
        c.fillRect(Math.min(x - d * 3.5 * T, x + d * 5 * T), y + 2.8, 8.5 * T, 1.4);
        if (fine) stripe([x + d * 0.5, y - 0.6], [x + d * 2.6 * T, y + 2.2], 1.3, k.trim);
      } else {
        c.fillStyle = SH.d;
        c.beginPath();
        c.ellipse(x + 1.6 * L, y + 4, 1.4, 3, 0, 0, TAU);
        c.fill();
      }
    };
    /* arms: jersey sleeve with stripes to the middle of the biceps, bare arm, wrist tape, glove */
    const wear = n % 5, // 0 long sleeve on the right, 1 and 2 wrist tape, 3 elbow band, 4 bare
      arm = (i) => {
        const d = i ? 1 : -1,
          S0 = [d * (P - 3.2), sho + 4.6],
          E = el[i],
          H = ha[i],
          m = lerp(S0, E, 0.56),
          lo = wear === 0 && i ? tone(lum(k.j) > 0.5 ? k.trim : "#f2f2ee") : sk;
        limb([
          [E, H, 3.5 * T, 2.3 * T, lo, 1 * T],
          [S0, E, 4.6 * T, 3.4 * T, lo, 0.7 * T],
          [S0, m, 5.6 * T, 4.9 * T, J, 0.2],
        ]);
        if (mid) {
          band(S0, m, 1.18, 4.5 * T, 1.9, k.trim);
          if (fine) {
            band(S0, m, 0.74, 4.9 * T, 1.3, k.trim);
            if (wear === 1 || wear === 2) band(E, H, 0.72, 2.7 * T, 3, "#f4f4f0");
            if (wear === 3) band(E, H, 0.1, 3.5 * T, 2, k.trim);
          }
        }
        // glove
        const g = 3.1 * T,
          a = Math.atan2(H[1] - E[1], H[0] - E[0]);
        c.beginPath();
        c.ellipse(H[0], H[1], g * 1.22, g, a, 0, TAU);
        const open = p === "reach" || p === "dive" || (p === "block" && !back) || p === "cheer";
        if (open && mid) for (const f of [-0.75, -0.25, 0.25, 0.75]) seg(H, [H[0] + Math.cos(a + f) * g * 2, H[1] + Math.sin(a + f) * g * 2], 0.9, 0.85);
        ink();
        c.fillStyle = GL.c;
        c.fill();
        c.fillStyle = GL.d;
        c.beginPath();
        c.ellipse(H[0] + g * 0.4 * L, H[1] + g * 0.35, g * 0.7, g * 0.55, a, 0, TAU);
        c.fill();
      };
    /* helmet */
    const R = 7.9,
      helmet = () => {
        c.save();
        c.translate(hx, hy);
        c.scale(0.9, 0.9);
        c.translate(-hx, -hy);
        const look = o.look || 0,
          shell = () => {
            c.beginPath();
            c.moveTo(hx - R * 0.8, hy + 6.6);
            c.bezierCurveTo(hx - R * 1.28, hy + 1, hx - R * 1.12, hy - 9.2, hx, hy - 9.2);
            c.bezierCurveTo(hx + R * 1.12, hy - 9.2, hx + R * 1.28, hy + 1, hx + R * 0.8, hy + 6.6);
            c.quadraticCurveTo(hx, hy + 8.6, hx - R * 0.8, hy + 6.6);
            c.closePath();
          };
        shell();
        ink();
        shell();
        c.fillStyle = HE.c;
        c.fill();
        // shadow plane
        c.beginPath();
        c.moveTo(hx + 2.4 * L, hy - 8.8);
        c.bezierCurveTo(hx + R * 1.16 * L, hy - 8.4, hx + R * 1.24 * L, hy + 1, hx + R * 0.8 * L, hy + 6.6);
        c.quadraticCurveTo(hx + R * 0.4 * L, hy + 7.8, hx + 1 * L, hy + 7.7);
        c.bezierCurveTo(hx + 5.4 * L, hy + 3, hx + 5.6 * L, hy - 4, hx + 2.4 * L, hy - 8.8);
        c.fillStyle = HE.d;
        c.fill();
        // center stripe, bending with the shell
        const sx = hx + look * 2.6;
        c.beginPath();
        c.moveTo(hx + look, hy - 9);
        c.quadraticCurveTo(sx + look * 1.2, hy - 5, sx + look * 1.4, back ? hy + 7.4 : hy - 2.4);
        c.lineCap = "butt";
        c.lineWidth = 3;
        c.strokeStyle = k.st;
        c.stroke();
        c.lineCap = "round";
        if (mid) {
          c.fillStyle = "rgba(255,255,255,.72)";
          c.beginPath();
          c.ellipse(hx - 4 * L, hy - 5, 2.3, 1.2, -0.75 * L, 0, TAU);
          c.fill();
        }
        if (back) {
          if (mid) {
            c.strokeStyle = "rgba(0,0,0,.45)";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(hx - R * 0.72, hy + 4.4);
            c.quadraticCurveTo(hx, hy + 6.4, hx + R * 0.72, hy + 4.4);
            c.stroke();
          }
          c.restore();
          return;
        }
        // the open front, a face in shade, then the cage
        const x = hx + look * 2.4;
        c.beginPath();
        c.moveTo(x - 5.6, hy - 2.6);
        c.quadraticCurveTo(x, hy - 4.4, x + 5.6, hy - 2.6);
        c.quadraticCurveTo(x + 6.2, hy + 4, x + 3.6, hy + 8);
        c.quadraticCurveTo(x, hy + 9.8, x - 3.6, hy + 8);
        c.quadraticCurveTo(x - 6.2, hy + 4, x - 5.6, hy - 2.6);
        c.fillStyle = INK;
        c.fill();
        c.beginPath();
        c.moveTo(x - 4.6, hy - 1.6);
        c.quadraticCurveTo(x, hy - 3, x + 4.6, hy - 1.6);
        c.quadraticCurveTo(x + 5, hy + 4, x + 2.8, hy + 7.2);
        c.quadraticCurveTo(x, hy + 8.8, x - 2.8, hy + 7.2);
        c.quadraticCurveTo(x - 5, hy + 4, x - 4.6, hy - 1.6);
        c.fillStyle = sk.c;
        c.fill();
        c.beginPath();
        c.moveTo(x - 4.6, hy - 1.6);
        c.quadraticCurveTo(x, hy - 3, x + 4.6, hy - 1.6);
        c.quadraticCurveTo(x + 5, hy + 4, x + 2.8, hy + 7.2);
        c.quadraticCurveTo(x + 2.2, hy + 2, x + 1.4, hy + 0.6);
        c.lineTo(x - 4.7, hy + 0.4);
        c.closePath();
        c.fillStyle = sk.d;
        c.fill();
        if (fine) {
          const e = look * 0.6;
          c.fillStyle = "#f4efe8";
          c.fillRect(x - 3.6, hy - 0.2, 2.4, 1.3);
          c.fillRect(x + 1.2, hy - 0.2, 2.4, 1.3);
          c.fillStyle = INK;
          c.fillRect(x - 2.8 + e, hy - 0.3, 1.1, 1.5);
          c.fillRect(x + 1.8 + e, hy - 0.3, 1.1, 1.5);
          c.fillRect(x - 3.9, hy - 1.2, 3, 0.8);
          c.fillRect(x + 0.9, hy - 1.2, 3, 0.8);
        }
        const bar = () => {
          c.beginPath();
          c.moveTo(x - 6.4, hy + 2.4);
          c.quadraticCurveTo(x, hy + 4.6, x + 6.4, hy + 2.4);
          c.moveTo(x - 5.6, hy + 5.2);
          c.quadraticCurveTo(x, hy + 8.4, x + 5.6, hy + 5.2);
          if (fine) {
            c.moveTo(x - 4, hy + 8);
            c.quadraticCurveTo(x, hy + 11, x + 4, hy + 8);
            if (B > 0.6) {
              c.moveTo(x, hy - 3);
              c.lineTo(x, hy + 9);
            } else {
              c.moveTo(x - 1.8, hy + 3.4);
              c.lineTo(x - 1.6, hy + 9);
              c.moveTo(x + 1.8, hy + 3.4);
              c.lineTo(x + 1.6, hy + 9);
            }
          }
          c.stroke();
        };
        c.strokeStyle = INK;
        c.lineWidth = Math.max(1.9, 1.3 / s);
        bar();
        c.lineWidth = Math.max(1, 0.8 / s);
        c.strokeStyle = cr(k.st, o.sk || "#a56b43") > 1.8 ? k.st : "#e8ebee";
        bar();
        c.restore();
      };
    /* body: pads, chest and the taper to the belt, as one outline */
    const mY = (sho + hip) / 2,
      bl = W + B * 2.6, // a lineman carries it in front
      side = (d) => {
        // from the neck out over the pads and down to the belt
        c.quadraticCurveTo(d * 9, sho - 3, d * (P - 5), sho - 2.2);
        c.quadraticCurveTo(d * (P + 1), sho - 1.4, d * (P + 1), sho + 5);
        c.quadraticCurveTo(d * (P + 0.6), sho + 9, d * (P - 3), sho + 11);
        c.quadraticCurveTo(d * bl, mY + 3, d * W, hip);
      },
      torso = () => {
        c.beginPath();
        c.moveTo(-4.6, sho - 5);
        side(-1);
        c.lineTo(W, hip);
        c.quadraticCurveTo(bl, mY + 3, P - 3, sho + 11);
        c.quadraticCurveTo(P + 0.6, sho + 9, P + 1, sho + 5);
        c.quadraticCurveTo(P + 1, sho - 1.4, P - 5, sho - 2.2);
        c.quadraticCurveTo(9, sho - 3, 4.6, sho - 5);
        c.closePath();
      },
      seat = () => {
        c.beginPath();
        c.moveTo(-W, hip - 3);
        c.quadraticCurveTo(-W - 2.4 * T, hip + 3, -W - 0.6 * T, hip + 8);
        c.quadraticCurveTo(-W * 0.4, hip + 11 * T, 0, hip + 8.6);
        c.quadraticCurveTo(W * 0.4, hip + 11 * T, W + 0.6 * T, hip + 8);
        c.quadraticCurveTo(W + 2.4 * T, hip + 3, W, hip - 3);
        c.closePath();
      };
    const pants = () => {
      seat();
      if (back) ink();
      c.fillStyle = PT.c;
      c.fill();
      c.beginPath();
      c.moveTo(W * 0.5 * L, hip - 2);
      c.quadraticCurveTo(W * 0.9 * L, hip + 4, W * 0.34 * L, hip + 9);
      c.lineTo((W + 0.4) * L, hip + 8);
      c.quadraticCurveTo((W + 2.2 * T) * L, hip + 3, W * L, hip - 2);
      c.fillStyle = PT.d;
      c.fill();
      if (mid) {
        c.strokeStyle = back ? INK : PT.d;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(0, hip + (back ? 1 : 3));
        c.lineTo(0, hip + 8.4);
        c.stroke();
      }
    };
    const shirt = () => {
      // neck and traps
      if (!three) {
      c.beginPath();
      seg([hx * 0.6, hy + 4], [0, sho + 1], 4.6 * T, 6 * T);
      ink();
      c.fillStyle = sk.d;
      c.fill();
      }
      torso();
      ink();
      torso();
      c.fillStyle = J.c;
      c.fill();
      // shadow plane down the far side
      c.fillStyle = J.d;
      c.beginPath();
      c.moveTo((P - 3) * L, sho - 1.8);
      c.quadraticCurveTo((P + 1) * L, sho - 1, (P + 1) * L, sho + 5);
      c.quadraticCurveTo((P + 0.6) * L, sho + 9, (P - 3) * L, sho + 11);
      c.quadraticCurveTo(bl * L, mY + 3, W * L, hip);
      c.lineTo(W * 0.3 * L, hip);
      c.quadraticCurveTo(W * 0.95 * L, mY + 2, (P - 7) * L, sho + 9);
      c.quadraticCurveTo((P - 2) * L, sho + 5, (P - 3) * L, sho - 1.8);
      c.fill();
      // shade under the helmet
      c.beginPath();
      c.ellipse(hx + 1.2 * L, sho - 1.4, 8.4, 3, 0, 0, Math.PI);
      c.fill();
      if (mid) {
        c.strokeStyle = J.l;
        c.lineWidth = 1.7;
        c.beginPath();
        c.moveTo(-(P - 0.6) * L, sho + 3.6);
        c.quadraticCurveTo(-(P - 1) * L, sho - 0.4, -(P - 6) * L, sho - 0.7);
        c.stroke();
        // collar, belt
        c.strokeStyle = k.trim;
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(-5.8, sho - 3.6);
        c.quadraticCurveTo(0, sho + (back ? 0 : 5), 5.8, sho - 3.6);
        c.stroke();
        stripe([-W + 0.2, hip - 0.6], [W - 0.2, hip - 0.6], 2.4, k.trim === k.j ? INK : k.trim);
      }
      if (fine) {
        // cloth pulling in to the belt
        c.strokeStyle = J.d;
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-(P - 4.4) * L, sho + 11.5);
        c.quadraticCurveTo(-(P - 7) * L, sho + 14, -(P - 9) * L, sho + 14.4);
        c.moveTo(-(W - 1) * L, hip - 6);
        c.quadraticCurveTo(-(W - 4) * L, hip - 3.6, -(W - 6) * L, hip - 3.4);
        c.moveTo(-(W - 2.6) * L, hip - 10);
        c.quadraticCurveTo(-(W - 5) * L, hip - 7.6, -(W - 8) * L, hip - 7);
        c.stroke();
        if (!back) {
          // the buckle
          c.fillStyle = "#d9dde2";
          c.fillRect(-1.6, hip - 1.6, 3.2, 2);
        } else if (n % 5 === 2 && B < 0.6) {
          // towel at the back
          c.beginPath();
          c.moveTo(-3.6, hip - 0.4);
          c.lineTo(-4.8 - sw, hip + 11);
          c.lineTo(-0.2 - sw, hip + 11.6);
          c.lineTo(0.2, hip - 0.4);
          c.closePath();
          c.lineWidth = 1.4;
          c.strokeStyle = INK;
          c.stroke();
          c.fillStyle = "#f4f4f0";
          c.fill();
        }
      }
      if (mid && o.n != null && !three) {
        const z = 20 + B * 3;
        c.save();
        c.translate(0, sho + 20.5 + B);
        c.font = font(z);
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        if (cr(k.num, k.j) <= 6) {
          c.lineWidth = 1.8;
          c.strokeStyle = "rgba(0,0,0,.45)";
          c.strokeText(o.n, 0, 0);
        }
        c.fillStyle = k.num;
        c.fillText(o.n, 0, 0);
        c.restore();
      }
    };

    /* put him together from the far parts to the near ones */
    const first = back ? (ft[0][1] < ft[1][1] ? 1 : 0) : kn[0][1] < kn[1][1] ? 1 : 0;
    const legs = () => {
      seat();
      ink();
      leg(first);
      leg(1 - first);
      pants();
    };
    // the shoulders turn against the hips
    const tilt = run ? sw * 0.07 : p === "block" || p === "set" ? v1 * 0.05 : p === "throw" ? -0.09 : p === "kick" ? 0.1 : 0,
      sway = run ? sw * 0.05 : p === "block" ? v1 * 0.06 : p === "kick" ? 0.12 : p === "throw" ? 0.06 : 0,
      top = (f) => {
        c.save();
        c.transform(1, tilt, sway, 1, -sway * hip, 0);
        f();
        c.restore();
      };
    top(() => [0, 1].forEach((i) => over[i] || arm(i)));
    if (three && back) {
      // hips toward us, helmet beyond the shoulders
      helmet();
      shirt();
      legs();
    } else {
      legs();
      top(() => {
        shirt();
        helmet();
      });
    }
    const ball = () => {
      if (!o.ball || (p === "throw" && (o.v || 0) > 0.5)) return;
      const q = { carry: back ? [P + 2.4, -59] : [P - 6, -64], throw: [P + 4, -101], qb: back ? [P + 2, -82] : [4, -71], reach: [0, -112], cheer: [P + 6, -109] }[p] || [P, -56];
      pig(c, q[0], q[1], 5.6, p === "carry" ? 1.15 : p === "reach" ? 0.2 : -0.75);
    };
    top(() => {
      const under = (p === "carry" && !back) || p === "qb";
      if (under) ball();
      [0, 1].forEach((i) => over[i] && arm(i));
      if (!under) ball();
    });
    c.restore();
  }
  // the ball
  function pig(c, x, y, r, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    c.moveTo(-r * 1.35, 0);
    c.quadraticCurveTo(0, -r * 1.5, r * 1.35, 0);
    c.quadraticCurveTo(0, r * 1.5, -r * 1.35, 0);
    c.lineWidth = Math.max(2, r * 0.45);
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = "#a4521f";
    c.fill();
    c.fillStyle = "rgba(255,200,140,.45)";
    c.beginPath();
    c.ellipse(-r * 0.2, -r * 0.35, r * 0.7, r * 0.18, 0, 0, TAU);
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = Math.max(1, r * 0.16);
    c.beginPath();
    c.moveTo(-r * 0.45, 0);
    c.lineTo(r * 0.45, 0);
    for (let i = -1; i < 2; i++) {
      c.moveTo(i * r * 0.28, -r * 0.2);
      c.lineTo(i * r * 0.28, r * 0.2);
    }
    c.stroke();
    c.restore();
  }

  /* ---------- the stadium and the camera ---------- */
  // World: x across, z upfield, y up, all in yards. The camera sits behind the play and looks upfield.
  // On a snap the field is as wide as it is on every screen, and long kicks are filmed through a longer lens.
  function camera(S) {
    const W = S.W,
      H = S.H;
    S.hor = Math.round(H * (W < H ? 0.2 : 0.16));
    S.F = Math.min(W * 1.15, H * 0.92);
    S.wx = cl(W / 2 / (S.F / 20) / 9.2, 1, 2);
    S.ch = (12 * (H * (W < H ? 0.8 : 0.9) - S.hor)) / S.F;
    S.mh = 3.5;
    if (!S.wk && S.g) {
      S.wx = 1.25;
      if (S.kind === "kick") S.F *= cl(1 + (S.g - 6) / 42, 1, 1.9);
    }
    if (SC[S.kind] && SC[S.kind].fld) {
      // the real thing: a full field, seen from up high, wide enough for every receiver on the narrowest phone
      S.wx = HW / 11.6;
      S.hor = Math.round(H * (W < H ? 0.01 : 0.09));
      S.ch = S.ch_ || camAt(S, 18, 0.61, -6.4)[1];
    }
  }
  // How far back and how high to stand so that w yards either side of a spot fit, with that spot v of the way down the screen.
  const CAMV = [0, 0];
  function camAt(S, w, v, off = 0) {
    const D = Math.max((S.F * w) / (0.46 * S.W), w * (S.W < S.H ? 0 : 1.5));
    CAMV[0] = D;
    CAMV[1] = (v * S.H * (D + off)) / S.F;
    return CAMV;
  }
  // Men are drawn bigger than life when they are far away, or nobody could tell who is who on a phone.
  const manH = (S, k) => 54 * cl(S.W / 390, 0.9, 1.3) * Math.pow(k / 9.97, 0.6),
    // how round a circle on the grass looks from up here
    flatOf = (S, k) => cl((S.ch * k) / S.F, 0.34, 0.9);
  const at = (S, x, z, y = 0) => {
    const d = Math.max(1.2, z - S.cz),
      k = S.F / d;
    return [S.W / 2 + (x - (S.cx || 0)) * k, S.hor + (S.ch - y) * k, k];
  };
  // Stands, sky and lights are painted once per moment onto a hidden canvas, in two crowd frames.
  function bowl(S, fr) {
    const cv = document.createElement("canvas"),
      W = S.W,
      H = S.H,
      far = S.goal + 14;
    cv.width = W * S.dpr;
    cv.height = H * S.dpr;
    const c = cv.getContext("2d");
    c.scale(S.dpr, S.dpr);
    const sky = {
      day: ["#2f8fe0", "#9ed4f5", "#e9f6ff"],
      dusk: ["#3b2a78", "#e0607a", "#ffc46b"],
      night: ["#060b24", "#142a5e", "#2f4f93"],
    }[S.sky];
    const g = c.createLinearGradient(0, 0, 0, S.hor * 1.3);
    sky.forEach((v, i) => g.addColorStop(i / 2, v));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const [, wy] = at(S, 0, far),
      top = Math.max(S.H * 0.035, Math.min(S.hor * 0.42, wy - S.H * 0.1)),
      hm = T[S.home],
      aw = T[S.away],
      pal = [hm.c1, hm.c1, hm.c1, cr(hm.c1, hm.c2) > 1.4 ? hm.c2 : "#ffffff", "#f1ede4", aw.c1].map((v) =>
        lum(v) < 0.02 ? "#39404d" : v,
      ),
      skin = ["#f1c9a5", "#c68a5e", "#7d4b2c", "#e0ac82"];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const crowd = (path, x0, y0, x1, y1, sz, fx) => {
      c.save();
      c.beginPath();
      path();
      c.fillStyle = mix(hm.c1, "#0a0e18", 0.66);
      c.fill();
      c.clip();
      const rw = sz * 1.25;
      let r = 0;
      for (let y = y0; y < y1 + sz; y += rw, r++) {
        c.fillStyle = r % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.16)";
        c.fillRect(x0, y, x1 - x0, rw);
        for (let x = x0 + (r % 2) * sz * 0.6; x < x1; x += sz * 1.12) {
          const v = rnd(),
            w = rnd(),
            z = rnd();
          if (v > (S.wk ? 0.05 : 0.94)) continue;
          const up = (fr ? w : 1 - w) > 0.62 ? sz * 0.28 : 0,
            yy = y + sz * 0.5 - up + (fx ? fx(x) : 0);
          c.fillStyle = pal[Math.floor(w * 5.35)] || pal[0];
          c.fillRect(x - sz * 0.42, yy, sz * 0.84, sz * 0.95);
          c.fillStyle = skin[Math.floor(z * 4)];
          c.fillRect(x - sz * 0.22, yy - sz * 0.42, sz * 0.46, sz * 0.46);
          if (up && z > 0.45) {
            c.fillStyle = z > 0.8 ? "#fff" : pal[3];
            c.fillRect(x + sz * 0.3, yy - sz * 0.75, sz * 0.26, sz * 0.8);
          }
        }
      }
      c.restore();
    };
    // light towers stand behind the far end
    const lit = S.sky !== "day";
    [0.12, 0.88].forEach((v) => {
      const X = W * v,
        w = Math.max(34, S.H * 0.075);
      c.fillStyle = "#1a2130";
      c.fillRect(X - 3, top - 8, 6, S.hor);
      c.fillRect(X - w / 2, 4, w, w * 0.44);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = lit ? "#fffbe0" : "#dfe8ee";
        c.beginPath();
        c.arc(X - w * 0.37 + (i % 4) * w * 0.247, 4 + w * (i < 4 ? 0.12 : 0.32), w * 0.082, 0, TAU);
        c.fill();
      }
      if (lit) {
        const gl = c.createRadialGradient(X, 4 + w * 0.2, 2, X, 4 + w * 0.2, w * 1.9);
        gl.addColorStop(0, "rgba(255,247,205,.75)");
        gl.addColorStop(1, "rgba(255,247,205,0)");
        c.fillStyle = gl;
        c.fillRect(X - w * 2, 0, w * 4, w * 2.2);
      }
    });
    const sz = cl(S.F / (far - S.cz) / 2.1, 5.2, 11);
    crowd(() => c.rect(0, top, W, wy - top), 0, top, W, wy, sz);
    // side stands run down both edges where the screen is wide enough to see them. The full field has grass there instead
    const SL = 11.6 * S.wx;
    (SC[S.kind].fld ? [] : [-1, 1]).forEach((d) => {
      const p = (z, y) => at(S, d * (SL + 3), z, y),
        a = p(far, 0),
        b = p(S.cz + 5, 0),
        e = p(S.cz + 5, 13),
        q = [a[0], top];
      const xs = [a[0], b[0], e[0], q[0]],
        y1 = Math.min(H, Math.max(a[1], b[1]));
      if (d < 0 ? a[0] < 0 : a[0] > W) return;
      crowd(
        () => {
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
          c.lineTo(e[0], Math.min(e[1], top));
          c.lineTo(q[0], q[1]);
          c.closePath();
        },
        Math.max(0, Math.min(...xs)),
        0,
        Math.min(W, Math.max(...xs)),
        y1,
        sz * 1.6,
      );
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      const lo = p(far, 1.6),
        l2 = p(S.cz + 5, 1.6);
      c.lineTo(l2[0], l2[1]);
      c.lineTo(lo[0], lo[1]);
      c.closePath();
      c.fillStyle = mix(hm.c1, "#0a0e18", 0.25);
      c.fill();
      c.strokeStyle = cr(hm.c1, hm.c2) > 1.4 ? hm.c2 : "#fff";
      c.lineWidth = 2;
      c.stroke();
    });
    // aisles, and a little shade so words read over the crowd
    c.fillStyle = "rgba(10,14,24,.5)";
    for (let i = 1; i < 6; i++) c.fillRect((W * i) / 6 - sz * 0.35, top, sz * 0.7, wy - top);
    const sd = c.createLinearGradient(0, top, 0, wy);
    sd.addColorStop(0, "rgba(6,10,20,.62)");
    sd.addColorStop(0.55, "rgba(6,10,20,.2)");
    sd.addColorStop(1, "rgba(6,10,20,.05)");
    c.fillStyle = sd;
    c.fillRect(0, top, W, wy - top);
    // the wall below the far stand
    const wh = cl((S.F / (far - S.cz)) * 1.9, 9, 34);
    c.fillStyle = lum(hm.c1) < 0.02 ? "#2b303a" : hm.c1;
    c.fillRect(0, wy - wh, W, wh + 1);
    c.fillStyle = cr(hm.c1, hm.c2) > 1.4 ? hm.c2 : "#ffffff";
    c.fillRect(0, wy - wh, W, Math.max(2, wh * 0.12));
    c.font = font(wh * 0.78);
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillStyle = on(hm.c1);
    const wt = `${hm.n} ${hm.k}`.toUpperCase(),
      tw = c.measureText(wt).width + wh * 2.2;
    for (let q = -3; q < 4; q++) c.fillText(wt, W / 2 + q * tw, wy - wh * 0.42);
    S.wy = wy;
    return cv;
  }
  function turf(S, c) {
    const W = S.W,
      H = S.H,
      F = S.F,
      hw = S.wx * 11.6,
      Yz = (z) => at(S, 0, z)[1],
      near = S.cz + (F * S.ch) / (H - S.hor + 60),
      ez = S.goal + 10,
      own = S.goal - 100;
    const cold = S.wxk === "snow",
      G1 = cold ? "#d5e3e4" : S.sky === "night" ? "#1f8a43" : "#2f9e45",
      G2 = cold ? "#c6d8da" : S.sky === "night" ? "#1a7a3a" : "#278f3d";
    c.fillStyle = G2;
    c.fillRect(0, S.wy, W, H - S.wy);
    // the first five-yard mark in view, counted back from the goal line
    const k5 = Math.ceil((S.goal - near) / 5),
      st = S.goal - k5 * 5;
    const strip = (a, b, col, x0 = -99, x1 = 99) => {
      a = Math.max(a, near);
      if (b <= a) return;
      const p = at(S, x0, a),
        q = at(S, x1, a),
        r = at(S, x1, b),
        s = at(S, x0, b);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(r[0], r[1]);
      c.lineTo(s[0], s[1]);
      c.closePath();
      c.fill();
    };
    for (let z = Math.max(st, own), i = Math.round((S.goal - z) / 5); i > 0; z += 5, i--) if (i % 2) strip(z, Math.min(z + 5, S.goal), G1);
    // sideline apron
    strip(near, ez + 4, cold ? "#aebfc2" : "#1c6b33", hw, 99);
    strip(near, ez + 4, cold ? "#aebfc2" : "#1c6b33", -99, -hw);
    strip(ez, ez + 4, cold ? "#aebfc2" : "#1c6b33");
    // end zone
    const hc = lum(T[S.home].c1) < 0.02 ? "#23262d" : T[S.home].c1;
    strip(S.goal, ez, hc, -hw, hw);
    // the end zone at your back
    if (own > near) {
      strip(own - 10, own, hc, -hw, hw);
      strip(own - 16, own - 10, cold ? "#aebfc2" : "#1c6b33");
    }
    if (S.goal - S.cz < 125) {
      const [X, , k] = at(S, 0, S.goal + 5),
        dy = Yz(S.goal + 1.4) - Yz(S.goal + 8.6);
      c.save();
      c.translate(X, Yz(S.goal + 1.6));
      const tx = T[S.home].n.toUpperCase();
      c.font = font(100);
      const w = c.measureText(tx).width,
        sx = Math.min((k * hw * 1.7) / w, (dy / 78) * 3.4);
      c.scale(sx, dy / 78);
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillStyle = cr(T[S.home].c1, T[S.home].c2) > 2 ? T[S.home].c2 : on(T[S.home].c1);
      c.fillText(tx, 0, 0);
      c.restore();
    }
    const line = (z, w, col, x0 = -hw, x1 = hw) => strip(z - w / 2, z + w / 2, col, x0, x1);
    const wl = "rgba(255,255,255,.86)";
    for (let z = st; z <= S.goal + 0.01; z += 5) {
      if (z < near || z < own - 0.01) continue;
      line(z, z - S.cz > 40 ? 0.42 : 0.2, wl);
    }
    for (let z = Math.max(own + 1, S.goal - Math.floor(S.goal - near)); z < Math.min(S.goal, S.cz + 62); z++) {
      [-3.1 * S.wx, 3.1 * S.wx, -hw + 0.8, hw - 0.8].forEach((v) => line(z, 0.14, wl, v - 0.35, v + 0.35));
    }
    strip(near, ez, wl, -hw - 0.35, -hw);
    strip(near, ez, wl, hw, hw + 0.35);
    line(ez, 0.4, wl);
    line(S.goal, 0.4, "#fff");
    if (own > near) {
      line(own, 0.4, "#fff");
      line(own - 10, 0.4, wl);
    }
    // yard numbers, laid flat
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    for (let z = S.goal - Math.floor((S.goal - near) / 10) * 10; z < Math.min(S.goal - 4, S.cz + 105); z += 10) {
      const yd = Math.round(S.goal - z),
        v = yd > 50 ? 100 - yd : yd;
      if (v < 10) continue;
      [-1, 1].forEach((d) => {
        const [X, , k] = at(S, d * hw * 0.68, z),
          y0 = Yz(z - 1.15),
          y1 = Yz(z + 1.15);
        c.save();
        c.translate(X, y0);
        c.scale((k * 2.7) / 100, (y0 - y1) / 72);
        c.font = font(100);
        c.fillStyle = "rgba(255,255,255,.82)";
        c.fillText(String(v), 0, 0);
        c.restore();
      });
    }
    if (S.los != null) line(S.los, 0.26, "rgba(35,96,235,.95)");
    if (S.fd != null && S.fd < S.goal - 0.2) line(S.fd, 0.32, "#ffd21f");
  }
  function posts(S, c, z, w = 6.6) {
    const [X, Y, k] = at(S, 0, z),
      b = 3.4 * k,
      h = 11 * k,
      hw = (w / 2) * k,
      lw = Math.max(3, 0.32 * k);
    c.lineCap = "round";
    [
      [INK, lw + Math.max(3, lw * 0.5)],
      ["#ffd21f", lw],
    ].forEach(([col, v]) => {
      c.strokeStyle = col;
      c.lineWidth = v;
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X, Y - b);
      c.moveTo(X - hw, Y - b - h);
      c.lineTo(X - hw, Y - b);
      c.lineTo(X + hw, Y - b);
      c.lineTo(X + hw, Y - b - h);
      c.stroke();
    });
    return [X, Y - b, k, hw];
  }

  /* effects: sparks, dust, confetti, weather */
  const bit = (S, o) => S.fx.length < 260 && S.fx.push(o);
  function burst(S, X, Y, n, cols, v = 260) {
    if (S.calm) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        s = v * (0.35 + R() * 0.8);
      bit(S, {
        x: X,
        y: Y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - v * 0.35,
        l: 0.45 + R() * 0.4,
        t: 0,
        c: cols[i % cols.length],
        r: 2.5 + R() * 4.5,
        g: 620,
      });
    }
    S.hit = { x: X, y: Y, t: 0 };
  }
  function confetti(S, n, cols) {
    if (S.calm) return;
    for (let i = 0; i < n; i++)
      bit(S, {
        x: R() * S.W,
        y: -20 - R() * S.H * 0.5,
        vx: (R() - 0.5) * 90,
        vy: 170 + R() * 210,
        l: 3.2,
        t: 0,
        c: cols[i % cols.length],
        r: 5 + R() * 6,
        g: 20,
        f: 1,
        a: R() * 6,
      });
  }
  function drawFx(S, c, dt) {
    if (S.hit && (S.hit.t += dt) < 0.3) {
      // dust off the grass
      const k = S.hit.t / 0.3;
      c.globalAlpha = 0.5 * (1 - k);
      c.fillStyle = "#e6e0cc";
      c.beginPath();
      c.ellipse(S.hit.x, S.hit.y + 6, 16 + k * 46, 7 + k * 15, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    }
    S.fx = S.fx.filter((p) => (p.t += dt) < p.l && p.y < S.H + 30);
    S.fx.forEach((p) => {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.globalAlpha = p.f ? 1 : 1 - p.t / p.l;
      c.fillStyle = p.c;
      if (p.f) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.a + p.t * 3);
        c.fillRect(-p.r / 2, (-p.r / 2) * Math.cos(p.t * 7 + p.a), p.r, p.r * Math.cos(p.t * 7 + p.a) + 1);
        c.restore();
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, TAU);
        c.fill();
      }
    });
    c.globalAlpha = 1;
  }
  function weather(S, c) {
    if (S.wxk !== "rain" && S.wxk !== "snow") return;
    const n = S.wxk === "rain" ? 70 : 60,
      t = S.calm ? 1 : S.ct;
    c.strokeStyle = "rgba(210,228,245,.5)";
    c.fillStyle = "rgba(255,255,255,.85)";
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = hsh(i, 3),
        v = (hsh(i, 4) + t * (S.wxk === "rain" ? 1.5 : 0.16) * (0.7 + u * 0.6)) % 1,
        X = ((u * 1.2 + (S.wxk === "snow" ? Math.sin(t + i) * 0.02 : 0)) % 1) * S.W,
        Y = v * S.H;
      if (S.wxk === "rain") {
        c.moveTo(X, Y);
        c.lineTo(X - 4, Y + 16);
      } else c.fillRect(X, Y, 3 + (i % 3), 3 + (i % 3));
    }
    c.stroke();
  }
  // a ring on the ground: v 0..1 how much of it is filled
  function ring(S, c, x, z, r, v, col, lw = 5) {
    const [X, Y, k] = at(S, x, z);
    c.save();
    c.translate(X, Y);
    c.scale(1, 0.42);
    c.lineWidth = lw + 4;
    c.strokeStyle = "rgba(5,10,16,.55)";
    c.beginPath();
    c.arc(0, 0, r * k, 0, TAU);
    c.stroke();
    c.lineWidth = lw;
    c.strokeStyle = "rgba(255,255,255,.55)";
    c.beginPath();
    c.arc(0, 0, r * k, 0, TAU);
    c.stroke();
    c.strokeStyle = col;
    c.beginPath();
    c.arc(0, 0, r * k, -Math.PI / 2 - Math.PI * v, -Math.PI / 2 + Math.PI * v);
    c.stroke();
    c.restore();
  }
  // a big label with an outline
  function word(c, t, X, Y, px, col = "#fff", bg = INK) {
    c.font = font(px);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = Math.max(3, px * 0.2);
    c.strokeStyle = bg;
    c.strokeText(t, X, Y);
    c.fillStyle = col;
    c.fillText(t, X, Y);
  }
  function arrow(c, X, Y, s, dir, col) {
    c.save();
    c.translate(X, Y);
    c.scale(dir * s, s);
    c.beginPath();
    c.moveTo(-0.5, -0.8);
    c.lineTo(0.5, 0);
    c.lineTo(-0.5, 0.8);
    c.lineWidth = 0.62;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 0.34;
    c.strokeStyle = col;
    c.stroke();
    c.restore();
  }

  /* ---------- the moments on the field ---------- */
  // Each scene is {init, step, draw, tap, key}, and drag, up and keyup where a thumb or a key is held. step and the inputs never touch the canvas, so tests can play them blind.
  // A scene ends by setting S.q; the overlay then asks the game what happened and hands it back as S.out for the finish.
  // a number for this level, moved TUNE.up of the way to the next one on a field snap
  const lv = (S, a, b, c) => {
    const v = [a, b, c, 2 * c - b],
      d = S.diff;
    return S.g && !S.wk && !S.dist_ ? v[d] + TUNE[S.flip ? "ud" : "up"][d] * (v[d + 1] - v[d]) : v[d];
  };
  // jersey numbers that suit the position
  const NUM = [
    [1, 18],
    [20, 34],
    [80, 89],
    [80, 89],
    [60, 79],
    [90, 99],
    [40, 58],
    [2, 29],
    [20, 39],
    [30, 49],
  ];
  const nums = (p, i) => {
    const [a, b] = p ? NUM[p.p] || NUM[0] : [10, 49],
      v = hsh((p && p.i) || i, 41);
    return p && p.p === 2 && v < 0.5 ? 1 + Math.floor(v * 34) : a + Math.floor(v * (b - a + 1));
  };
  // everybody else on the field; the man with the ball gets the skin tone from his portrait (faces.js)
  const SK = ["#5b351f", "#7d4b2c", "#a56b43", "#4a2a19", "#e0ac82", "#6b3f26"];
  const skin = (p, i) => {
    if (p && typeof fskinOf === "function") return [].concat(fskinOf(frace(p), fseed(p)))[0];
    return SK[Math.floor(hsh((p && p.i) || i, 11) * 6)];
  };
  const SC = {};

  const arrow2 = (c, X, Y, s) => {
    c.beginPath();
    c.moveTo(X - s, Y - s);
    c.lineTo(X + s, Y - s);
    c.lineTo(X, Y + s * 0.35);
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = Math.max(4, s * 0.5);
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = "#ffd21f";
    c.fill();
  };

  /* ---------- the field: twenty-two men and one ball ---------- */
  // Everything is in yards from the real line of scrimmage: x across, z upfield for the side with the ball.
  // On defense the camera stands behind your men (S.flip). What happens here is the result (S.res): there are no dice behind it.
  const HW = 26.6,
    pt = (S, x, z, y = 0) => (S.flip ? at(S, -x, -z, y) : at(S, x, z, y)),
    hy = (a, b) => Math.sqrt(a * a + b * b);
  // top speed in yards a second for a man of rating p.o in a job whose average is b
  const fast = (p, b) => b + ((p ? p.o : 60) - 72) * 0.03;
  // Move m toward a spot at speed sp. Nobody turns on a dime: ac is how quickly he can change his mind.
  function runTo(m, x, z, sp, dt, ac = 34) {
    const dx = x - m.x,
      dz = z - m.z,
      D = hy(dx, dz) || 1,
      k = (Math.min(1, D / 0.7) * sp) / D,
      ax = dx * k - m.vx,
      az = dz * k - m.vz,
      A = hy(ax, az) || 1,
      q = Math.min(1, (ac * dt) / A);
    m.vx += ax * q;
    m.vz += az * q;
    m.x += m.vx * dt;
    m.z += m.vz * dt;
  }
  const gapTo = (a, b) => hy(a.x - b.x, a.z - b.z);
  // Set both teams for one snap.
  function lineUp(S) {
    const O = S.Q.o,
      D = S.Q.d,
      P = S.P,
      n = S.dirn,
      add = (s, ps, p, x, z, sp, o) => {
        const i = S.men.length,
          m = { s, ps, p, x, z, x0: x, z0: z, vx: 0, vz: 0, sp, st: "set", t: 0, i, n: nums(p, (S.seed % 97) + i), sk: skin(p, (S.seed % 89) + i), ...o };
        S.men.push(m);
        return m;
      },
      gun = P.f === "pass" || P.gun,
      deep = Math.min(12, S.g + 7.5),
      hard = S.flip ? 0 : lv(S, -0.45, 0, 0.4),
      w = 17;
    S.men = [];
    S.ol = [0, 1, 2, 3, 4].map((i) => add(0, 4, O[4][i], (i - 2) * 1.9, -0.8, 6));
    S.qb = add(0, 0, O[0][0], 0, gun ? -5 : -1.9, fast(O[0][0], O[0][0] && O[0][0].a === 1 ? 8 : 6.8));
    S.rb = add(0, 1, O[1][0], P.rbx != null ? P.rbx * n : gun ? -1.9 * n : 0, gun ? -5.3 : -6.6, 8.9 + ((O[1][0] ? O[1][0].o : 60) - 72) * TUNE.rs * 1.2);
    S.te = add(0, 3, O[3][0], n * 6, -0.8, fast(O[3][0], 7.8));
    S.wr = [add(0, 2, O[2][0], -w, -0.6, fast(O[2][0], 8.8)), add(0, 2, O[2][2] || O[2][1], w, -0.6, fast(O[2][2] || O[2][1], 8.8)), add(0, 2, O[2][1], -n * 10, -1.4, fast(O[2][1], 8.7))];
    S.dl = [0, 1, 2, 3].map((i) => add(1, 5, D[5][i], [-4.5, -1.5, 1.5, 4.5][i], 0.8, fast(D[5][i], 5.7) + hard * 0.6));
    S.lb = [0, 1, 2].map((i) => add(1, 6, D[6][i], [0, -6.2, 6.2][i], Math.min(4.9, deep - 1), fast(D[6][i], 7.1) + hard));
    S.cb = [0, 1].map((i) => add(1, 7, D[7][i], i ? w - 0.5 : -w + 0.5, Math.min(5, deep), fast(D[7][i], 8.3) + hard));
    S.sf = [0, 1].map((i) => add(1, 8, D[8][i], i ? 9.5 : -9.5, deep + 2 + i, fast(D[8][i], 8) + hard));
    S.df = [...S.dl, ...S.lb, ...S.cb, ...S.sf];
    S.of = [...S.ol, S.qb, S.rb, S.te, ...S.wr];
    // how late each of them believes his eyes
    S.df.forEach((d, i) => {
      d.rx = lv(S, 0.26, 0.2, 0.15) - cl(((d.p ? d.p.o : 60) - 72) * 0.002, -0.05, 0.05) + hsh(S.seed, 140 + i) * 0.05;
      d.rd = d.ps === 6 ? lv(S, 0.55, 0.42, 0.32) + hsh(S.seed, 150 + i) * 0.15 : d.ps === 5 ? 0 : 0.55 + hsh(S.seed, 150 + i) * 0.25;
    });
  }
  // b takes d out of the play for hold seconds, driving him by (x, z) yards a second.
  function lock(b, d, hold, px = 0, pz = 0) {
    b.on = d;
    d.by = b;
    d.st = "blk";
    b.st = "blk";
    d.hold = hold;
    d.px = px;
    d.pz = pz;
  }
  function shed(d) {
    if (d.by) {
      d.by.st = "done";
      d.by.on = null;
      d.by.t = 0;
    }
    d.by = null;
    if (d.st === "blk") d.st = "go";
  }
  const floor_ = (d, t = 1.1) => {
    shed(d);
    d.st = "down";
    d.t = t;
    d.vx *= 0.3;
    d.vz *= 0.3;
  };
  // Where the man with the ball was a moment ago, which is all a tackler ever sees.
  const HN = 48;
  function note(S) {
    const c = S.car,
      h = S.hs,
      i = (S.hi = (S.hi + 1) % HN) * 5;
    h[i] = S.t;
    h[i + 1] = c.x;
    h[i + 2] = c.z;
    h[i + 3] = c.vx;
    h[i + 4] = c.vz;
  }
  // seconds until a man running at sp can meet something dx, dz away that moves at vx, vz
  function meetT(dx, dz, vx, vz, sp) {
    const a = vx * vx + vz * vz - sp * sp,
      b = dx * vx + dz * vz,
      c = dx * dx + dz * dz,
      q = b * b - a * c;
    if (Math.abs(a) < 0.5) return b < -0.01 ? cl(-c / (2 * b), 0, 2.6) : 2.6;
    if (q < 0) return 2.6;
    const r = Math.sqrt(q),
      t = [(-b - r) / a, (-b + r) / a].filter((v) => v > 0);
    return t.length ? Math.min(2.6, ...t) : 2.6;
  }
  const EYE = [0, 0, 0, 0];
  function seen(S, lag) {
    const h = S.hs;
    let k = S.hi;
    for (let n = 0; n < HN - 1 && h[k * 5] > S.t - lag; n++) {
      const j = (k + HN - 1) % HN;
      if (!(h[j * 5] > 0) || h[j * 5] > h[k * 5]) break;
      k = j;
    }
    EYE[0] = h[k * 5 + 1];
    EYE[1] = h[k * 5 + 2];
    EYE[2] = h[k * 5 + 3];
    EYE[3] = h[k * 5 + 4];
    return EYE;
  }
  // One tackler after the ball: take the angle, turn red, gather himself for half a second, then go.
  // A juke while he is red sends him where the runner would have been.
  const TELL = 0.55;
  function hunt(S, d, dt) {
    const c = S.car;
    if (d.st === "lunge") {
      d.t -= dt;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      if (d.t <= 0) {
        d.st = "down";
        d.t = lv(S, 1.1, 0.9, 0.7);
        d.tl = null;
        S.beat++;
      }
      return;
    }
    const e = seen(S, d.rx),
      f = d.fool != null && S.cl ? S.cl[d.fool] : null,
      ex = f ? f.x : e[0],
      ez = f ? f.z : e[1],
      vx = f ? f.vx : e[2],
      vz = f ? f.vz : e[3],
      lag = d.rx * 0.9,
      T_ = meetT(ex - d.x, ez - d.z, vx, vz, d.sp),
      nz_ = ez + vz * lag,
      front = d.z > nz_ + 0.6,
      g = gapTo(c, d);
    // from behind he is only as fast as he is
    let sp = d.sp * (d.z < nz_ - 0.3 ? 1.03 : 1),
      ax = ex + vx * (T_ + lag),
      az = ez + vz * (T_ + lag);
    if (d.tl != null) {
      // red: short steps, eyes on the hips
      sp *= front ? 0.62 : 1;
      if (front) az = Math.max(c.z + 1, ez + vz * 0.3);
      ax = ex + vx * 0.3;
    } else if (front && d.ps === 8 && g > (d.last ? 9 : 12)) {
      // the last man keeps his depth and his angle
      if (d.last) {
        // nobody behind him: he slides across, stays in front of the ball and lets it come to him
        ax = ex + vx * 0.6;
        az = d.z;
        sp *= 0.9;
      } else {
        sp *= 0.62;
        ax = ex * 0.7 + vx * 0.5;
        az = Math.min(d.z, ez + g * 0.8);
      }
    }
    runTo(d, cl(ax, -HW, HW), az, sp, dt, 24);
    if (f) return;
    const close = Math.max(2.5, -((c.x - d.x) * (c.vx - d.vx) + (c.z - d.z) * (c.vz - d.vz)) / (g || 1)),
      tti = (g - 1) / close;
    d.tti = tti;
    if (d.shook && S.t - d.shook[1] > 0.9) d.shook = d.tl = null;
    if (d.tl == null) {
      if (tti < TELL + 0.12 && g < 8.5 && d.z > c.z - 2) d.tl = S.t;
      return;
    }
    d.warn = S.t;
    const red = S.t - d.tl;
    if (!d.shook && (tti > 1.2 || (d.z < c.z - 2.5 && g > 3.2))) {
      // the runner is gone, and so is the chance
      d.tl = null;
      return;
    }
    if (red < (S.flip ? 0.3 : TELL) || g > 3.4) return;
    const t = cl(g / 11, 0.1, 0.24),
      gx = d.shook ? d.shook[0] : c.x + c.vx * t,
      gz = d.shook ? Math.max(c.z + 0.4, d.z - 1.2) : c.z + c.vz * t,
      L_ = hy(gx - d.x, gz - d.z) || 1,
      v = cl(L_ / t, 5, 11);
    d.vx = ((gx - d.x) / L_) * v;
    d.vz = ((gz - d.z) / L_) * v;
    d.st = "lunge";
    d.t = t + 0.12;
    d.t0 = S.t;
  }
  // Two bodies meet. Returns true when the man with the ball is down.
  function meet(S, d, arm) {
    const c = S.car;
    if (c.air > 0) return false;
    if (S.me === c || S.flip) {
      if (c.fr > 0) {
        c.fr--;
        floor_(d, 2);
        S.beat++;
        jolt(S, d, 1);
        S.pop = c.fr ? "Freight Train" : "";
        return false;
      }
      if (c.gh > 0) {
        c.gh--;
        d.st = "down";
        d.t = 1.4;
        c.air = 0.25;
        S.beat++;
        sfx("cut");
        return false;
      }
      if (c.hg > 0) {
        c.hg--;
        c.air = c.airT = 0.62;
        d.st = "down";
        d.t = 1.3;
        S.beat++;
        sfx("cut");
        return false;
      }
    }
    const cost = arm ? 0.45 : 1;
    // strength left against the hit: a weak back wins some of them, a strong one most, nobody all of them
    if (c.pow >= cost * 1.3 || (c.pow > 0.04 && hsh(S.seed + d.i * 7, 230 + S.broke) < Math.pow(c.pow / (cost * 1.3), 1.4))) {
      c.pow = Math.max(0, c.pow - cost * 0.8);
      c.en = Math.min(c.en, arm ? 0.7 : 0.5);
      floor_(d, 1.4);
      if (S.me === c) S.pop = "Broke it";
      S.beat++;
      S.broke++;
      jolt(S, d, 0.6);
      return false;
    }
    jolt(S, d, 1);
    S.by = d;
    return true;
  }
  const jolt = (S, d, v) => {
    S.bump = v;
    S.bx = (S.car.x + d.x) / 2;
    S.bz = (S.car.z + d.z) / 2;
  };
  // The snap is over. res is what roll() in game.js would have handed back, only this time it happened.
  function whistle(S, res) {
    if (S.q != null) return;
    const y = 100 - S.g,
      g = res.td ? S.g : res.t === "S" ? cl(Math.round(res.z), -Math.max(1, Math.min(18, y)), -1) : res.t === "N" || res.t === "I" ? res.g || 0 : cl(Math.floor(res.z + 0.4), -y, S.g - 1),
      z = (S.res = { t: res.t, g, deep: !!res.deep, six: false, td: !!res.td, ob: !!res.ob, who: res.who, tk: res.tk, w: res.w, p: S.play, beat: S.beat });
    delete z.z;
    if (z.t === "N") z.g = 0;
    S.spot = res.td ? null : z.t === "N" || z.t === "I" ? null : g + 0.12;
    S.endz = res.z;
    S.end = z.td ? "td" : z.t;
    const o = z.td ? 1 : z.t === "I" || z.t === "F" ? 0 : z.t === "S" ? 0.05 : z.t === "N" ? 0.22 : g >= S.ds ? cl(0.8 + g * 0.006, 0, 0.97) : cl(0.3 + (g / Math.max(3, S.ds)) * 0.35, 0.1, 0.62);
    S.q = S.flip ? cl(1 - o + (z.t === "R" && g <= 2 ? 0.1 : 0), 0, 1) : o;
    S.call = z.t === "R" || z.t === "F" ? "run" : z.deep ? "deep" : "short";
    S.mph = Math.round(S.top * 2.55);
    // the hit, heavy when he is met behind the line or by you, then the whistle
    if (S.car && !z.td && !z.ob) sfx(z.t === "S" || z.t === "F" || g <= 0 || (S.flip && z.tk && S.me && z.tk === S.me.p) ? "big" : "hit");
    sfx("whistle");
  }
  // Give him the ball.
  function carry(S, m) {
    S.car = m;
    m.has = 1;
    m.st = "car";
    m.pow = m.pow == null ? cl(TUNE.pb + ((m.p ? m.p.o : 60) - 60) * TUNE.ps, 0.05, 1.3) + (m.ps === 0 ? -0.3 : m.ps === 2 ? -0.2 : 0) + (S.flip ? lv(S, -0.5, -0.25, 0.1) : lv(S, 0.35, 0, -0.1)) : m.pow;
    m.en = Math.max(m.en || 0, S.flip ? 0.7 : 0.82);
    // he is already running when he gets it
    if (!S.caught && !S.ret) {
      const x = (S.tx0 != null ? S.tx0 : S.lane ? S.lane.x : m.x) - m.x,
        z = Math.max(2, -0.4 - m.z),
        a = hy(x, z);
      m.vx = (x / a) * m.sp * m.en;
      m.vz = (z / a) * m.sp * m.en;
    }
    S.hs.fill(0);
    S.hi = 0;
    note(S);
    if (!S.flip) {
      S.me = m;
      S.sx = 0;
      S.org = null;
      if (S.stf == null) S.stf = lv(S, 1, 1, 0.6);
    }
  }
  function cutTo(S, d) {
    const c = S.car;
    if (S.q != null || !c || S.me !== c || S.ph !== "run" || c.air > 0 || S.cool > 0) return;
    if (!d) {
      // away from the nearest man in front
      let b = 9,
        s = c.vx >= 0 ? -1 : 1;
      for (const e of S.df)
        if (e.st !== "blk" && e.st !== "down" && gapTo(e, c) < b && e.z > c.z - 1) {
          b = gapTo(e, c);
          s = e.x > c.x ? -1 : 1;
        }
      d = s;
    }
    S.jd = d;
    S.jt = 0.2;
    S.cool = S.bootT > 0 ? 0.25 : 0.5;
    S.jh.push(d);
    if (S.jh.length > 6) S.jh.shift();
    S.cuts++;
    S.ctm = S.ct;
    // two good jukes in the legs, and each one comes back in its own time. After that it is only a hop.
    S.full = S.leg >= 1;
    if (S.full && !(S.bootT > 0)) S.leg--;
    c.en = Math.min(c.en, 0.8);
    // the nearest man who is red goes for where he was a moment ago. The next one still has a chance.
    let b = null,
      k = 9;
    for (const e of S.df)
      if (S.full && e.tl != null && !e.shook && e.st !== "blk" && e.st !== "down" && (e.x - c.x) * d < 1.1 && gapTo(e, c) < k) {
        k = gapTo(e, c);
        b = e;
      }
    if (b) {
      b.shook = [c.x + c.vx * 0.1, S.t];
      S.pop = "Shook him";
    }
    sfx("cut");
  }
  // One arm, for the nearest man in reach. It needs a moment before it is ready again.
  const ARM = 2.5,
    // and the reach of a hit on defense, which is the ring you see on the runner
    HIT = 3.4;
  function stiff(S) {
    const c = S.car;
    if (S.q != null || !c || S.me !== c || S.ph !== "run" || S.stf < 1) return false;
    let b = null,
      k = ARM;
    for (const d of S.df)
      if (d.st !== "down" && d.st !== "ice" && d.st !== "blk" && d.z > c.z - 1.4 && gapTo(d, c) < k) {
        k = gapTo(d, c);
        b = d;
      }
    if (!b) return false;
    S.stf = 0;
    S.armd = [b, S.ct];
    floor_(b, 1.7);
    b.vx = (b.x > c.x ? 1 : -1) * 6;
    b.vz = -2;
    b.tl = null;
    // it takes both his arm and his stride: the rest of them get a second to catch up
    c.en = Math.min(c.en, 0.5);
    S.beat++;
    S.cuts++;
    S.pop = "Stiff arm";
    jolt(S, b, 0.5);
    return true;
  }
  // A computer has one more key: a short burst that has to come back before it can be used again.
  function burst_(S) {
    if (S.q != null || !S.car || S.car !== S.me || (S.bu != null && S.bu < 1)) return;
    S.bu = 0;
    S.but = 0.55;
    S.pop = "Burst";
    sfx("cut");
  }
  // The man with the ball for one tick: thumb or the other team's brain steers, the legs do the rest.
  function stride(S, dt) {
    const c = S.car,
      me = S.me === c;
    if (!me && c.dance > S.t) {
      if (S.me.z < 0.4 && S.t > 0.4) {
        // you came for him, so he goes
        const e = c.dance - S.t;
        c.dance = 0;
        S.df.forEach((d) => (d.wake = Math.max(S.t, d.wake - e)));
      }
      runTo(c, c.x0 + Math.sin(S.t * 2.3 + S.seed) * 3.2, -5.4, 5, dt);
      return note(S);
    }
    if (!me) brain(S, c, dt);
    if (S.but > 0) S.but -= dt;
    else if (S.bu < 1) S.bu = Math.min(1, S.bu + dt / 5);
    const boost = (S.bootT > 0 && me ? 1.12 : 1) * (S.but > 0 && me ? 1.12 : 1),
      vl = 7.6 + (c.sp - 8.9) * 0.4;
    if (me && S.stf < 1) S.stf = Math.min(1, S.stf + dt / lv(S, 7, 9, 11));
    c.en = Math.min(1, c.en + dt * 0.45);
    S.run_ += dt;
    S.leg = Math.min(2, S.leg + dt / lv(S, 4, 5, 6));
    if (c.jt > 0) c.jt -= dt;
    // a man with a ball under his arm does not run like a man without one
    const top = c.sp * boost * c.en * (S.caught && !S.flip ? TUNE.yc : 1) * (1 - cl((S.run_ - 3) * 0.01, 0, 0.05)) * (S.caught || S.ret ? 1 : 1 - cl((c.z - 8) * 0.018, 0, 0.22));
    let wx = me ? (S.dir || S.sx || 0) * vl : cl((c.tx - c.x) * 6, -vl, vl),
      // behind the line a hard slide runs along it, past the line it costs next to nothing
      vz = top * (1 - (me && c.z < -0.8 ? 0.72 : 0.14) * Math.min(1, Math.abs(wx) / vl));
    const st_ = me ? S.dir || S.sx || 0 : 0;
    if (c.wide != null && c.z < -0.4 && (Math.abs(st_) < 0.12 || st_ * (c.wide - c.x) > 0)) {
      // he knows where the play goes: steer that way and he takes his best line, steer away and he is yours at once
      const dx = c.wide - c.x,
        dz = Math.max(0.6, -0.4 - c.z),
        a = hy(dx, dz * 1.15);
      wx = Math.abs(dx) < 0.25 ? dx * 4 : (dx / a) * top;
      vz = Math.abs(dx) < 0.25 ? top : ((dz * 1.15) / a) * top;
    } else if (c.z >= -0.4) c.wide = null;
    else if (me && S.lane && c.z < 1.5 && S.t < S.lane.t1) {
      // the lane has soft sides: he slides into it instead of past it
      const dx = c.x - S.lane.x;
      if (Math.abs(dx) < 1.5) wx *= dx * wx > 0 ? 0.3 : 0.7;
    }
    // flat out he goes where he is already going
    if (me && S.but > 0) wx *= 0.3;
    if (me && S.jt > 0) {
      S.jt -= dt;
      wx = S.jd * (S.full ? 10 : 6);
      // inside the lane he jukes to its edge, not into the backs of his own men
      if (S.lane && c.z > -2.5 && c.z < 2.5 && S.t < S.lane.t1 && Math.abs(c.x - S.lane.x) < 2.4 && (c.x - S.lane.x) * S.jd > 1.3) wx = 0;
      vz *= 0.85;
      c.vx = wx;
    } else if (!me && c.jt > 0) {
      wx = c.jd * 9.6;
      c.vx = wx;
    } else c.vx += cl(wx - c.vx, -70 * dt, 70 * dt);
    // his own linemen are in the way too
    if (c.z < 4 && c.z > -2)
      for (const b of S.ol)
        if (Math.abs(b.x - c.x) < 0.75 && b.z - c.z > -0.3 && b.z - c.z < 1.1) {
          vz *= 0.5;
          break;
        }
    c.vz += cl(vz - c.vz, -30 * dt, 30 * dt);
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    if (c.air > 0) c.air -= dt;
    const v = hy(c.vx * 0.6, c.vz);
    if (v > S.top) S.top = v;
    note(S);
  }
  // The other team's runner: finds the widest lane, and sometimes sees you coming.
  function brain(S, c, dt) {
    c.bt = (c.bt || 0) - dt;
    if (c.bt <= 0) {
      c.bt = 0.13;
      let best = -99,
        bx = c.x;
      for (let i = -4; i <= 4; i++) {
        const x = cl(c.x + i * 1.5, -HW + 1, HW - 1);
        let v = -Math.abs(i) * 0.16 - Math.abs(x) * 0.03;
        if (c.aim != null && c.z < 2) v -= Math.abs(x - c.aim) * 0.55;
        for (const d of S.df) {
          if (d.st === "down" || d.st === "ice") continue;
          const dz = d.z - c.z;
          if (dz < -0.5 || dz > 9) continue;
          const dx = Math.abs(d.x + (d === S.me ? d.vx * 0.2 : 0) - x),
            r = d.st === "blk" ? 1.3 : 3;
          if (dx < r) v -= (1 - dx / r) * (9 - dz) * (d.st === "blk" ? 0.24 : 0.34);
        }
        if (v > best) {
          best = v;
          bx = x;
        }
      }
      c.tx = bx;
    }
    // one juke of his own, made in front of you where you can see it. Never after your hit is on its way.
    const u = S.me;
    if (u && c.dod >= 1 && u.st === "me" && u.z > c.z && gapTo(u, c) < 4.4) {
      c.dod--;
      c.jd = u.x > c.x ? -1 : 1;
      c.jt = 0.2;
    }
  }
  // Blockers without a man yet go and find him.
  function lead_on(S, b, dt) {
    if (b.late > S.t) return runTo(b, b.x, b.z, 1, dt);
    if (b.path && b.path.length) {
      const q = b.path[0];
      runTo(b, q[0], q[1], b.ps === 4 ? 6.3 : b.sp, dt, 30);
      if (hy(q[0] - b.x, q[1] - b.z) < 0.8) b.path.shift();
      return;
    }
    let d = b.job;
    if (!d || d.st === "down" || d.by) {
      d = null;
      let k = b.ps === 4 ? 6 : 5;
      const c = S.car || S.rb;
      for (const e of S.df)
        if (!e.by && !e.open && e.st !== "down" && e !== S.free && e.z > c.z - 1 && gapTo(e, b) < k) {
          k = gapTo(e, b);
          d = e;
        }
      b.job = d;
    }
    const c = S.car || S.rb;
    if (!d) return runTo(b, b.x + (c.x - b.x) * 0.2, Math.max(b.z, c.z + 4), (b.ps === 4 ? 4.9 : 5.6) * 0.8, dt);
    // get between him and the ball
    const x = d.x + (c.x - d.x) * 0.22 + d.vx * 0.15,
      z = d.z + (c.z - d.z) * 0.22 + d.vz * 0.15;
    // a good line gets to the linebackers, a bad one is late for them
    runTo(b, x, z, (b.ps === 4 ? 5.4 : 6) * (1 + S.eo * TUNE.lv), dt, 24);
    if (gapTo(b, d) < 1.25 + S.eo * TUNE.lr && d.st !== "lunge" && d.st !== "ice" && d.z > c.z - 0.5 && d.had !== b) {
      // one block each: nobody holds on to the same man twice
      d.had = b;
      if (S.ret && S.lane && Math.abs(d.x - S.lane.x) < 6) d.gx = S.lane.x + (d.x > S.lane.x ? 1 : -1) * Math.max(3.4, Math.abs(d.x - S.lane.x));
      if (d === S.me) {
        if (d.gh > 0) {
          d.gh--;
          b.st = "done";
          return;
        }
        S.pop = "Blocked";
      }
      lock(b, d, (d === S.me ? 0.75 : b.ps === 2 ? 1.1 : 1.6) + S.eo * (S.flip ? 0.5 : TUNE.ll) + hsh(S.seed, 170 + b.i) * 0.8, (d.x > c.x ? 1 : -1) * 0.7, 0.6);
    }
  }
  // Everybody who does not have the ball, one tick.
  function crowdOn(S, dt) {
    const c = S.car,
      ph = S.ph;
    for (const m of S.men) {
      if (m === c) continue;
      if (m === S.me && S.flip && m.st !== "blk" && m.st !== "down") continue;
      if (m.st === "down" || m.st === "ice") {
        m.t -= dt;
        m.vx *= 0.9;
        m.vz *= 0.9;
        if (m.t <= 0) {
          m.st = !m.s ? "done" : ph !== "run" && m.rsh ? "rush" : "go";
          m.shook = m.tl = null;
        }
        continue;
      }
      if (m.s) {
        if (m.st === "blk") {
          const b = m.by;
          // nobody blocks a man for long once the ball is past him
          // and the corner keeps the edge: he throws his man off when the ball comes his way
          m.hold -= dt * (c && ph === "run" && (c.z > m.z + 1.6 || (m.ps === 7 && c.z > -1 && Math.abs(m.x - c.x) < 9)) ? 4 : 1);
          if (m.gx != null) {
            m.x += cl((m.gx - m.x) * 7, -5.5, 5.5) * dt;
            m.z += m.pz * dt;
          } else {
            m.x += m.px * dt;
            m.z += m.pz * dt;
          }
          m.px *= 1 - dt * 0.9;
          m.pz *= 1 - dt * 0.7;
          if (b) {
            b.x += (m.x - b.x) * Math.min(1, dt * 9) * 0.6;
            b.z += (m.z - 1.05 - b.z) * Math.min(1, dt * 9);
          }
          if (m.hold <= 0) {
            shed(m);
            if (ph !== "run" && m.rsh) m.st = "rush";
          }
          // an arm out as the ball goes by
          else if (c && ph === "run" && !m.reached && m !== S.me && gapTo(m, c) < 0.98 - S.eo * 0.35) {
            m.reached = 1;
            // a hand on the shoulder slows him down. Running straight into the man ends it.
            if (Math.abs(m.x - c.x) > 0.55 || m.z < c.z) {
              c.en = Math.min(c.en, 0.62);
              jolt(S, m, 0.2);
            } else if (meet(S, m, 1)) return down_(S, m);
          }
          continue;
        }
        if (m.st === "key") continue;
        if (c && ph === "run" && m.st !== "lunge") {
          if (S.t < m.wake) {
            m.x += (m.vx = m.fx || 0) * dt;
            m.z += (m.vz = m.fz || 0) * dt;
            continue;
          }
          m.st = "go";
        }
        if (m.st === "go" || m.st === "lunge") {
          if (c) hunt(S, m, dt);
          if (c && ph === "run" && m.st !== "down" && !m.shook && (m.st === "lunge" || (m.tl != null && S.t - m.tl > (S.flip ? 0.3 : TELL))) && gapTo(m, c) < 1.05 + (S.flip ? 0.08 : TUNE.rc)) {
            const side = Math.abs((m.x - c.x) * c.vz - (m.z - c.z) * c.vx) / (hy(c.vx, c.vz) || 1);
            if (meet(S, m, side > 0.8)) return down_(S, m);
          }
        } else if (S.P.cov) S.P.cov(S, m, dt);
        else cover(S, m, dt);
      } else if (m.st === "blk") {
        if (!m.on) m.st = "done";
      } else if (m.rt && ph !== "run") route(S, m, dt);
      else if (m === S.qb && c && ph === "run" && !S.ret && !S.ran) {
        // his work is done: he carries the fake away from the lane
        runTo(m, ((S.lane ? S.lane.x : 0) > 0 ? -1 : 1) * 9, -6.5, 5, dt);
      } else if (c && ph === "run") lead_on(S, m, dt);
      else if (m.path) lead_on(S, m, dt);
      else if (m !== S.qb) {
        m.vx *= 0.9;
        m.vz *= 0.9;
      }
    }
  }
  function down_(S, d) {
    const c = S.car,
      pass = S.caught;
    // a big hit in the middle of a cut can take the ball with it
    const loose = S.me === c && S.diff > 0 && S.jt > 0.08 && d.st === "lunge" && hy(d.vx - c.vx, d.vz - c.vz) > 16 && hsh(S.seed + d.i, Math.floor(S.t * 10)) < lv(S, 0, 0.12, 0.2);
    whistle(S, { t: c === S.qb && c.z < 0 && !S.ran ? "S" : loose && !pass ? "F" : pass ? "C" : "R", z: c.z + 0.1, who: c.p, tk: d.p, deep: S.far });
    c.st = "down";
    c.t = 9;
    d.dv = 1;
  }

  /* throwing it */
  const RT = {
    // each route is spots from where he lines up; s points to the middle of the field
    slant: (s) => [[0, 2.4], [s * 6, 7], [s * 15, 11]],
    go: () => [[0, 60]],
    fade: (s) => [[-s * 1.6, 8], [-s * 2, 60]],
    post: (s) => [[0, 11], [s * 8, 26], [s * 14, 60]],
    corner: (s) => [[0, 10], [-s * 7, 19], [-s * 10, 34]],
    out: (s) => [[0, 7], [-s * 4, 7.6], [-s * 5, 7.8]],
    dig: (s) => [[0, 9.5], [s * 11, 10], [s * 22, 10.5]],
    curl: (s) => [[0, 9], [s * 1.2, 7.2]],
    drag: (s) => [[s * 1, 1.6], [s * 14, 3.6], [s * 24, 6]],
    seam: (s) => [[s * 0.6, 60]],
    flat: (s) => [[-s * 6, 1.5], [-s * 12, 3.5]],
    wheel: (s) => [[-s * 8, 0.8], [-s * 13, 4], [-s * 14.5, 60]],
    chip: (s) => [[0, 1.4], [-s * 2, 2], [-s * 8, 8], [-s * 9, 60]],
    stay: () => [],
  };
  function goOut(S, m, k, wait = 0) {
    const s = m.x > 0 ? -1 : m.x < 0 ? 1 : S.dirn,
      cap = S.g + 7.5;
    m.rt = RT[k](s).map(([x, z]) => [cl(m.x + x, z < 12 ? -18 : -HW + 1, z < 12 ? 18 : HW - 1), Math.min(cap, (m.z < -3 ? -1 : m.z) + z)]);
    m.rk = k;
    m.wait = wait;
    m.st = "rt";
  }
  function route(S, m, dt) {
    if (m.wait > 0) return void (m.wait -= dt);
    const q = m.rt[0];
    if (S.ph === "air" && S.b.to === m) {
      const e = Math.max(0.06, S.b.t0 + S.b.T - S.t - 0.05);
      return runTo(m, S.b.px, S.b.pz, cl(hy(S.b.px - m.x, S.b.pz - m.z) / e, 1.5, m.sp * 1.4), dt, 60);
    }
    if (!q) return runTo(m, m.x + (S.ph === "pass" && m.z > 2 ? Math.sin(S.t * 1.7 + m.i) * 0.7 : 0), m.z, 2, dt);
    runTo(m, q[0], q[1], m.sp * (m.rt.length > 1 && hy(q[0] - m.x, q[1] - m.z) < 1.4 ? 0.8 : 1), dt, 30);
    if (hy(q[0] - m.x, q[1] - m.z) < 0.7) {
      m.rt.shift();
      m.brk = S.t;
    }
  }
  // how long before a defender knows where a thrown ball is going
  const BRK = (S) => (S.flip ? lv(S, 0.1, 0.18, 0.26) : lv(S, 0.34, 0.26, 0.17));
  // Coverage: men stay with their man a beat late, zones drift, and everybody turns when the ball is up.
  function cover(S, d, dt) {
    if (d.st === "rush") {
      const q = S.P === BOOK.fake ? (S.t < 1.7 ? S.rb : S.qb) : S.pa_ || S.qb,
        T_ = gapTo(d, q) / d.sp;
      // nobody holds the ball forever: past four and a half seconds they get there
      runTo(d, cl(q.x + q.vx * T_ * 0.5, -HW, HW), q.z, d.sp * (1.08 + cl(S.t - (S.pa_ ? S.can + 3 : 5.4), 0, 4) * 0.2), dt, 22);
      return;
    }
    if (S.ph === "air") {
      const b = S.b;
      if (S.t - b.t0 > d.rx + BRK(S)) {
        const X = hy(b.px - d.x, b.pz - d.z) || 1;
        // the last man never plays the ball he cannot reach: he gets over the top and makes the tackle
        if ((d.ps === 8 && !d.under) && b.v && b.pz > 12) return runTo(d, b.px * 0.96, Math.min(S.g + 6, b.pz + TUNE.ot), d.sp * 1.08, dt, 30);
        if (d.m === b.to || X < d.sp * (b.t0 + b.T - S.t) + 3) {
          // beaten men arrive a step late, and they know it
          const o = b.v === 2 ? 1.9 : b.v === 1 ? 0.9 : 0.35;
          return runTo(d, b.px + ((d.x - b.px) / X) * o, b.pz + ((d.z - b.pz) / X) * o, d.sp * (b.v ? 1.04 : 1.2), dt, 30);
        }
        // everybody else rallies: between the catch and the goal line, never past the ball
        if (S.t - b.t0 > d.rx + BRK(S) + TUNE.ra) return runTo(d, b.px * 0.86 + d.x * 0.14, Math.min(S.g + 6, Math.max(b.pz + TUNE.rz, d.z > b.pz + 9 ? d.z - 6 : 0)), d.sp, dt, 26);
      }
    }
    if (S.t < d.wake) {
      d.x += (d.vx = d.fx || 0) * dt;
      d.z += (d.vz = d.fz || 0) * dt;
      return;
    }
    const m = d.fool != null && S.cl ? S.cl[d.fool] : d.m;
    if (d.bite) {
      // sees a run and comes up to meet it
      const c = S.rb;
      if (S.t > d.rd) return runTo(d, c.x + (d.x0 > 0 ? 1 : d.x0 < 0 ? -1 : 0) * 1.2, d.ps === 8 ? 8.5 : Math.max(0.6, c.z + 1), d.sp * 0.8, dt, 22);
    }
    if (m) {
      const was = (d.beat_ || 0) + d.rx * 1.25;
      if (m.brk && S.t - m.brk < was) {
        d.x += d.vx * dt * 0.9;
        d.z += d.vz * dt * 0.9;
        return;
      }
      // on his hip, late by what his eyes and feet cost him
      const k = 1 - Math.exp(-dt / Math.max(0.05, d.rx * 0.75));
      d.ex = d.ex == null ? m.x : d.ex + (m.x + m.vx * 0.05 - d.ex) * k;
      d.ez = d.ez == null ? m.z : d.ez + (m.z + m.vz * 0.05 - d.ez) * k;
      const cush = d.ps === 7 ? lv(S, 3.4, 2.6, 2) : 2.2;
      if (d.z > d.ez + cush * 0.6 && m.z < 9) return runTo(d, d.ex + (m.x > 0 ? -0.7 : 0.7), Math.max(d.z0, d.ez + cush), d.sp * 0.72, dt, 20);
      return runTo(d, d.ex + (m.x > 0 ? -0.6 : 0.6), d.ez + 0.7, d.sp, dt, 24);
    }
    if ((d.ps === 8 && !d.under) || d.deep) {
      // the deepest threat in his part of the field
      let w = null;
      for (const r of S.rc) if ((d.mid ? Math.abs(r.x) < 9 : (r.x > 0) === (d.x0 > 0) && (!d.deep || Math.abs(r.x) > 6)) && r.z > (w ? w.z : 3)) w = r;
      const z = Math.min(S.g + 8, Math.max(d.z0, w ? w.z + TUNE.dc : 0)),
        x = w ? (d.deep ? w.x * 0.9 + d.x0 * 0.1 : d.x0 * 0.5 + w.x * 0.5) + (d.lean || 0) * 1.8 : d.x0 + (d.lean || 0) * 1.8;
      return runTo(d, x, z, d.sp * 0.95, dt, 20);
    }
    // a zone underneath: drop, then slide with whoever is near
    let x = d.x0 * 1.1,
      n = 6.5;
    for (const r of S.rc)
      if (Math.abs(r.x - x) < n && r.z > 1 && r.z < 13) {
        n = Math.abs(r.x - x);
        x = d.x0 * 1.1 * 0.5 + r.x * 0.5;
      }
    runTo(d, x, Math.min(S.g + 5, d.zz || 6.4), d.sp * 0.74, dt, 18);
  }
  // Where a throw to r would come down, and when. nx, nz: how far off his path you want it.
  const AIM = [0, 0, 0],
    fly = (D) => cl(0.42 + D * 0.03, 0.8, 1.6);
  function aimAt(S, r, nx = 0, nz = 0) {
    const f = S.pa_ || S.qb;
    let x = r.x,
      z = r.z,
      T_ = 0.8;
    for (let i = 0; i < 4; i++) {
      T_ = S.las ? 0.4 : fly(hy(x - f.x, z - f.z));
      // run his route forward
      let px = r.x,
        pz = r.z,
        left_ = T_ * r.sp * 0.97;
      for (let k = 0; k < r.rt.length && left_ > 0; k++) {
        const q = r.rt[k],
          D = hy(q[0] - px, q[1] - pz) || 0.01,
          u = Math.min(1, left_ / D);
        px += (q[0] - px) * u;
        pz += (q[1] - pz) * u;
        left_ -= D;
      }
      x = px;
      z = pz;
    }
    AIM[0] = cl(x + nx, -HW + 0.7, HW - 0.7);
    AIM[1] = Math.min(z + nz, S.g + 8.6);
    AIM[2] = T_;
    return AIM;
  }
  const arcUp = (D) => 1 + D * 0.14,
    high = (b, u) => 4 + (3.2 - 4) * u + 4 * b.up * u * (1 - u);
  // How open he will be when it gets there: yards between the spot and the nearest hand. Below zero, somebody is in the way.
  function room_(S, r, nx = 0, nz = 0) {
    if (!r.rt || r.wait > 0 || r.st === "down") return -1;
    const a = aimAt(S, r, nx, nz),
      x = a[0],
      z = a[1],
      T_ = a[2],
      f = S.pa_ || S.qb,
      D = hy(x - f.x, z - f.z),
      up = arcUp(D);
    if (z > S.g + 9 || Math.abs(x) > HW) return -1;
    // a long ball gives everybody time to get there
    const far = Math.max(0, z - 13) * TUNE.od + Math.max(0, 9 - z) * TUNE.sd;
    let v = 9;
    for (const d of S.df) {
      if (d.st === "blk" || d.st === "down" || d.st === "ice" || d.st === "rush") continue;
      const late_ = Math.min(T_, d.rx + BRK(S));
      let qx = d.x + d.vx * late_,
        qz = d.z + d.vz * late_;
      if (d.m === r) {
        // he stays with his man until he sees the ball, and a fresh break leaves him behind
        const b = r.brk ? cl(r.brk + (d.beat_ || 0) + d.rx * 1.25 - S.t, 0, late_) : 0;
        qx = d.x + (d.vx - r.vx) * b + (x - r.x) * (late_ / T_);
        qz = d.z + (d.vz - r.vz) * b + (z - r.z) * (late_ / T_);
        // still backing off: he lets him come
        if (d.z > r.z + 0.8) qz = Math.max(d.z, r.z + (z - r.z) * (late_ / T_));
      }
      const k = hy(qx - x, qz - z) - d.sp * (T_ - late_ * (d.m ? 1 : TUNE.l8)) * TUNE.cl;
      if (k - far < v) v = k - far;
      // a hand in the lane
      const u = cl(((d.x - f.x) * (x - f.x) + (d.z - f.z) * (z - f.z)) / (D * D), 0, 1);
      if (u > 0.15 && u < 0.86 && 4 - 0.8 * u + 4 * up * u * (1 - u) < 4.5 && hy(d.x - f.x - (x - f.x) * u, d.z - f.z - (z - f.z) * u) < 0.75) v = Math.min(v, -2);
    }
    return v;
  }
  // 2 he will be alone, 1 somebody will have a hand near it, 0 they will be all over it
  const klass = (v) => (v > TUNE.op ? 2 : v > TUNE.tt ? 1 : 0),
    // What the ring under him says. What it said a blink ago still counts: nobody has faster thumbs than that.
    says = (S, r) => Math.max(r.vd || 0, S.t - (r.vt || -9) < 0.32 ? r.vb || 0 : 0);
  function look_(S) {
    if (S.lk > S.t - 0.05 && S.lk <= S.t) return;
    S.lk = S.t;
    // the first throws of your life: one man's cover slips, so the green ring you are told to wait for always comes
    if (S.new_ && !S.flip && !S.gift && S.t > 0.9 && S.rc.length) {
      const z = S.t + 0.3;
      const a = S.rc.filter((r) => r.rt && !(r.wait > z) && r.z > -1).sort((x, y) => (y.vd || 0) - (x.vd || 0) || room_(S, y) - room_(S, x));
      if (a.length) {
        S.gift = a[0];
        S.df.forEach((d) => {
          if (d.m === S.gift || (d.st === "cov" && hy(d.x - S.gift.x, d.z - S.gift.z) < 6)) d.sp *= 0.62;
        });
      }
    }
    for (const r of S.rc) {
      const v = r === S.gift && S.t > 1.05 ? 2 : S.t < (S.can || 0.35) - 0.1 ? 0 : S.mag ? 2 : klass(room_(S, r) + (S.las ? 1.5 : 0));
      if (v < r.vd) {
        r.vb = r.vd;
        r.vt = S.t;
      }
      r.vd = v;
    }
  }
  function throwTo(S, r, nx = 0, nz = 0) {
    const f = S.pa_ || S.qb;
    if (S.ph !== "pass" || S.q != null || !r || !r.rt || r.wait > 0 || S.t < (S.can || 0.35)) return;
    const off = hy(nx, nz) > 0.3,
      v = S.P.one ? 2 : S.mag ? 2 : off || r.vd == null ? klass(room_(S, r, nx, nz) + (S.las ? 1.5 : 0)) : says(S, r),
      a = aimAt(S, r, nx, nz),
      D = hy(a[0] - f.x, a[1] - f.z);
    S.b = { fx: f.x + 0.4, fz: f.z, px: a[0], pz: a[1], t0: S.t, T: a[2], up: S.las ? 0.4 : arcUp(D), to: r, D, v, tq: 0 };
    S.far = S.b.pz > 15;
    S.ph = "air";
    S.aim = null;
    S.car = null;
    S.las_ = S.las;
    S.las = 0;
    f.has = 0;
    f.st = "threw";
    f.t0 = S.t;
    if (!S.flip) S.me = r;
    S.thr = f;
    S.hint = "";
    if (S.new_) {
      S.teach = "";
      S.hint = "Tap when the ring closes";
    }
    sfx("pass");
  }
  // The ball in the air, then in somebody's hands or on the grass.
  function inAir(S) {
    const b = S.b,
      u = cl((S.t - b.t0) / b.T, 0, 1),
      x = b.fx + (b.px - b.fx) * u,
      z = b.fz + (b.pz - b.fz) * u;
    if (u < 1) return;
    const r = b.to,
      m = S.me;
    let k = 99,
      n = null;
    for (const d of S.df) {
      if (d.st === "blk" || d.st === "down" || d.st === "ice" || d.st === "rush") continue;
      const g = hy(d.x - b.px, d.z - b.pz);
      if (g < k) {
        k = g;
        n = d;
      }
    }
    if (S.dump || Math.abs(b.px) > HW || !r) return dead(S, "N", null, b.px, b.pz, "Thrown out of bounds");
    const i = Math.floor(b.t0 * 50),
      h1 = hsh(S.seed + i, 301),
      h2 = hsh(S.seed + i, 302),
      hands = ((r.p ? r.p.o : 60) - 72) * 0.006;
    if (S.flip && m.st !== "blk" && m.st !== "down") {
      // yours to break up: be there, and go up in time
      const g = hy(m.x - b.px, m.z - b.pz) - (S.mag ? 1.6 : 0),
        e = S.leap == null ? 9 : S.t - S.leap;
      if (g < 2.1 && e < lv(S, 0.62, 0.52, 0.44)) return dead(S, e < lv(S, 0.24, 0.19, 0.15) ? "I" : "N", m, b.px, b.pz);
      if (g < 1.2 && h1 < 0.5) return dead(S, "N", m, b.px, b.pz);
    }
    const ok = S.mag && !S.flip ? 1 : b.v === 2 ? 1 : b.v === 1 ? [0.54, 0.7, 0.86][b.tq] + hands - cl((b.pz - 14) * 0.016, 0, TUNE.dy) : [0.08, 0.22, 0.4][b.tq] + hands;
    if (h1 > ok) return dead(S, !b.v && n && k < 5 && h2 < lv(S, 0.3, 0.42, 0.52) ? "I" : "N", n, b.px, b.pz);
    // caught
    S.caught = 1;
    S.cz_ = r.z;
    sfx("grab");
    if (b.tq) S.pop = b.tq > 1 ? "Perfect" : "Got it";
    if (b.pz >= S.g) {
      r.z = Math.max(r.z, S.g + 0.2);
      return score_(S, r);
    }
    S.ph = "run";
    r.en = b.tq > 1 ? 1 : b.tq ? 0.86 : 0.74;
    r.rt = null;
    r.aim = null;
    r.tx = r.x;
    r.dod = S.flip && hsh(S.seed, 46) < lv(S, 0, 0.5, 0.8) ? 1 : 0;
    carry(S, r);
    S.hint = S.flip ? "Bring him down" : "Go";
    S.cool = 0.12;
    S.df.forEach((d) => {
      d.fool = null;
      if (d.st !== "down" && d.st !== "blk") d.st = "go";
      // a clean catch in stride leaves the nearest man grabbing at air
      d.wake = S.t + (S.flip ? 0.08 : (b.tq > 1 && gapTo(d, r) < 4 ? TUNE.yw : b.tq ? 0.16 : 0.04));
      d.fx = d.vx * 0.7;
      d.fz = d.vz * 0.7;
    });
  }
  function dead(S, t, d, x, z, w) {
    S.bd = { x, z, t: S.ct, d };
    whistle(S, { t, z, g: t === "I" ? Math.round(cl(z, -(100 - S.g) + 1, S.g + 9)) : 0, tk: d && d.p, who: S.b.to.p, deep: S.far, w });
    if (t === "I" && d) {
      d.st = "car";
      d.has = 1;
      d.vx = d.vz = 0;
    }
    if (t === "N") jolt_(S, x, z);
  }
  const jolt_ = (S, x, z) => {
    S.bump = 0.4;
    S.bx = x;
    S.bz = z;
  };
  function score_(S, c) {
    whistle(S, { t: S.caught ? "C" : "R", td: 1, z: S.g, who: c.p, deep: S.far });
  }

  /* ---------- the call sheet ---------- */
  const edge_ = (a, b, d = 24) => cl((a - b) / d, -0.7, 0.8);
  // Man on man up front, moved apart until there is a lane three yards wide at hx. at_ is when the ball should get there.
  function upFront(S, hx, o = {}) {
    const at_ = o.at || 0.85,
      open = lv(S, 1.15, 0.95, 0.8) + S.eo * 0.25 + (S.wallT ? 1.2 : 0),
      wide = 2.7 + (o.w || 0),
      L_ = [0, 1, 2, 3].filter((i) => o.free !== i).sort((a, b) => S.dl[a].x - S.dl[b].x),
      l = L_.filter((i) => S.dl[i].x + (o.slide || 0) < hx).reverse(),
      r = L_.filter((i) => !l.includes(i)),
      own = [0, 1, 3, 4];
    [[l, -1], [r, 1]].forEach(([a, s]) =>
      a.forEach((i, j) => {
        const d = S.dl[i];
        let m = o.on ? o.on[i] : S.ol[own[i]];
        if (o.pull && o.pull.includes(own[i])) {
          m = S.ol[2];
          if (m.on) return;
        }
        // side by side with room to see each man, never one on top of the other
        const near = hx + s * (wide + j * 2.3);
        lock(m, d, at_ + open + 0.1 + j * 0.25 + hsh(S.seed, 160 + i) * 0.3, 0, 0.5 + S.eo * TUNE.gu);
        d.gx = Math.abs(d.x) > Math.abs(near) && j && Math.sign(d.x) === Math.sign(near) ? d.x : near;
      }),
    );
    S.hole = hx;
    S.lane = { x: hx, w: 1.5, z0: -3.6, z1: 6, t1: at_ + open };
    S.cb.forEach((d, i) => (S.wr[i].job = d));
    S.wr[2].job = S.lb[S.wr[2].x > 0 ? 2 : 1];
    if (!S.ol[2].on) S.ol[2].job = S.lb[0];
    if (!S.te.on) S.te.job = S.lb[S.te.x > 0 ? 2 : 1];
    // nobody can block them all: the safeties are his to beat, and most of the time a linebacker too
    S.sf.forEach((d) => (d.open = 1));
    S.df.forEach((d) => (d.wake = d.rd));
    if (hsh(S.seed, 162) < (o.loose != null ? o.loose : lv(S, 0.6, 0.95, 1))) {
      const d = S.lb.reduce((a, b) => (Math.abs(b.x - hx) < Math.abs(a.x - hx) ? b : a));
      d.open = 1;
      S.of.forEach((b) => b.job === d && (b.job = null));
    }
    // the safety on that side comes down to help
    const b = S.sf[hx > 0 || (!hx && S.dirn > 0) ? 1 : 0];
    b.wake = 0.3;
    S.sf.forEach((d) => (d.wake = Math.min(d.wake, 0.45)));
    if (S.g > 8) b.z = b.z0 = 9.5 + hsh(S.seed, 163) * 3;
    // so the other one plays the middle, alone and deep
    S.sf.forEach((d) => d !== b && ((d.x = d.x0 = Math.abs(hx) > 6 ? hx * 0.5 : Math.sign(d.x) * 3), (d.last = 1)));
  }
  const step_ = (S, a, fx, fz, t) =>
    a.forEach((d) => {
      d.fx = fx;
      d.fz = fz;
      d.wake = t + d.rd * 0.5 + (d.ps === 6 ? S.eo * TUNE.lw : 0);
    });
  // Protection: everybody up front finds somebody, for as long as the ratings say.
  function pocket(S, o = {}) {
    const T0 = (S.flip ? lv(S, 2.2, 2.5, 2.8) + S.eo * 0.6 : lv(S, 3.7, 3, 2.5) + S.eo * 0.8) * (S.wallT ? 1.8 : 1) + (o.t || 0),
      soft_ = Math.floor(hsh(S.seed, 201) * 4);
    [0, 1, 3, 4].forEach((b, i) => {
      lock(S.ol[b], S.dl[i], o.free === i ? 0.25 : T0 + (i === soft_ ? 0 : 0.5 + hsh(S.seed, 202 + i) * 1.1), (i - 1.5) * 0.35, -0.75);
      S.dl[i].rsh = 1;
    });
    const bz = o.blitz != null ? o.blitz : hsh(S.seed, 206) < lv(S, 0.06, 0.14, 0.26) + S.bz * 0.2 ? 1 + Math.floor(hsh(S.seed, 207) * 2) : 0;
    if (bz) {
      const d = S.lb[bz];
      d.rsh = 1;
      d.st = "rush";
      d.wake = 0;
      S.blz = d;
    }
    S.cb[0].m = S.wr[0];
    S.cb[1].m = S.wr[1];
    const slot = S.wr[2].x > 0 ? 2 : 1;
    if (S.lb[slot].st !== "rush") S.lb[slot].m = S.wr[2];
    if (S.lb[3 - slot].st !== "rush") S.lb[3 - slot].m = o.te ? S.te : null;
    // They do not sit in the same thing twice: man to man, three deep, or two deep with the corners squatting.
    const sh = hsh(S.seed, 215);
    const learn = !S.flip && !S.wk && S.kind === "play" && (G.ar_ps || 0) < 4;
    S.shell = learn || sh < 0.42 ? "man" : sh < 0.72 ? "three" : "two";
    if (S.shell !== "man") {
      const three = S.shell === "three";
      [...S.cb, ...S.lb].forEach((d) => d.st !== "rush" && (d.m = null));
      S.cb.forEach((d) => {
        if (three) d.deep = 1;
        else d.zz = 5.5;
      });
      S.lb.forEach((d) => {
        d.x0 = d.x0 * 1.45;
        d.zz = 6 + hsh(S.seed, 216 + d.i) * 2;
      });
      if (three) {
        const u = hsh(S.seed, 217) < 0.5 ? 0 : 1;
        S.sf[u].x0 = 0;
        S.sf[u].mid = 1;
        Object.assign(S.sf[1 - u], { under: 1, zz: 8.5, x0: S.sf[1 - u].x0 * 0.55 });
      }
    }
    S.rc = [...S.wr, S.te, S.rb].filter((m) => m.rt);
    const best = Math.floor(hsh(S.seed, 211) * S.rc.length);
    S.df.forEach((d) => {
      if (d.m) d.beat_ = cl(((d.m.p ? d.m.p.o : 60) - (d.p ? d.p.o : 60)) * 0.006, -0.1, 0.14) + (d.m === S.rc[best] ? (learn ? 1.1 : lv(S, 0.2, 0.14, 0.09)) : 0);
      if (d.st === "set") d.st = "cov";
      d.wake = d.ps === 8 ? 0.2 : 0.12;
    });
    S.rush = T0;
  }
  // somebody always has an eye on the back who slips out: the linebacker nearest to where he is going
  const spy_ = (S) => {
    const x = S.rb.rt[1][0],
      d = S.lb.filter((q) => q.st !== "rush" && !q.m).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || S.lb[0];
    if (d.st !== "rush") d.m = S.rb;
  };
  const near2 = (S) => {
    let k = 9;
    const q = S.pa_ || S.qb;
    for (const d of S.df) if (d.st === "rush") k = Math.min(k, gapTo(d, q));
    return k;
  };
  const wild = (L) => L.q === 2 || L.q === 4;
  // n name, x one line for the card, f run or pass, sc which engine, fit how well it suits the moment (0 never), a the chalk.
  // c in fit: {dn, ds, g yards to the goal, L, qb, rb, wr, te} for the side with the ball.
  const BOOK = {
    zone: {
      n: "Inside zone",
      x: "Everybody blocks the man in front. Find the crease.",
      f: "run",
      fit: (c) => (c.ds < 9 ? 1.1 : 0.45),
      a: ["M50 46 58 30 58 8"],
      how: "Slide into the gold lane. Flick sideways when a man turns red, tap to stiff-arm the one next to you.",
      pc: "A and D steer into the gold lane. Click to juke when a man turns red. S is a stiff arm, W a burst.",
      set(S) {
        upFront(S, [-3, 0, 3][Math.floor(hsh(S.seed, 1) * 3)]);
        S.hint = "Into the gold lane";
      },
    },
    sweep: {
      n: "Outside sweep",
      x: "Two guards out front. Beat them to the corner, then turn up.",
      f: "run",
      fit: (c) => (c.rb && c.rb.a === 1 ? 1.2 : 0.8) * (c.g < 4 ? 0.4 : 1),
      a: ["M50 46 80 44 88 26 88 6", "M40 32 72 34 78 20"],
      how: "He runs for the gold lane outside. Slide when he gets there, and flick past the first man who turns red.",
      pc: "He runs for the gold lane outside. Steer with A and D when he gets there, and click to juke the first man who turns red.",
      set(S) {
        const n = S.dirn;
        upFront(S, n * 8, { on: n > 0 ? [0, S.ol[2], S.ol[4], S.te] : [S.te, S.ol[0], S.ol[2], 0], free: n > 0 ? 0 : 3, at: 1.35, loose: 0 });
        // the near guard takes the first man outside, the far one leads through behind him
        S.ol[n > 0 ? 3 : 1].path = [[n * 5, -1.5]];
        S.ol[n > 0 ? 1 : 3].path = [[n * 5, -2.6], [n * 7.8, 0.4]];
        S.ol[n > 0 ? 3 : 1].job = S.lb[n > 0 ? 2 : 1];
        S.ol[n > 0 ? 1 : 3].job = S.lb[0];
        S.tx0 = n * 8;
        S.hint = "To the corner";
      },
    },
    counter: {
      n: "Counter",
      x: "One step the wrong way, then follow the guard back.",
      f: "run",
      fit: () => 0, // off the menu: too many long ones
      a: ["M50 46 40 42 66 28 68 6", "M34 32 60 34 66 20"],
      how: "The first step is a lie. Follow the guard into the gold lane, then flick when a man turns red.",
      pc: "The first step is a lie. Follow the guard into the gold lane, then click to juke when a man turns red.",
      set(S) {
        const n = S.dirn;
        upFront(S, n * 4.4, { pull: [n > 0 ? 1 : 3], free: n > 0 ? 0 : 3, at: 1.25, loose: 1 });
        const g = S.ol[n > 0 ? 1 : 3];
        g.path = [[n * 1.5, -2.4], [n * 4.8, 0.8]];
        g.job = S.lb[n > 0 ? 2 : 1];
        step_(S, S.lb, -n * 1.6, -0.2, 0.2);
        S.dl[n > 0 ? 0 : 3].wake = 0.9;
        S.auto = { x: -n * 2.4, t: 0.42 };
        S.tx0 = n * 4.4;
        S.hint = "Now come back";
      },
      ai: (S) => S.t > 0.42,
    },
    draw: {
      n: "Draw",
      x: "Show pass. Let the rush go by, then hand it off.",
      f: "run",
      gun: 1,
      fit: (c) => (c.ds > 4 && c.g > 6 ? 1.1 : 0),
      a: ["M50 46 50 6", "M50 38 50 50"],
      how: "Wait while the rush comes upfield. Tap to hand it off when they have gone by, then steer.",
      wait: 1,
      set(S) {
        [0, 1, 3, 4].forEach((b, i) => {
          lock(S.ol[b], S.dl[i], 0.55 + hsh(S.seed, 160 + i) * 0.5, [-2.5, -1.7, 1.7, 2.5][i] * (1 + S.eo * 0.5), -1.7 - S.eo * 0.5);
          S.dl[i].rsh = 1;
        });
        S.ol[2].job = S.lb[0];
        S.wr.forEach((m, i) => goOut(S, m, i ? "go" : "post"));
        goOut(S, S.te, "seam");
        S.rc = [...S.wr, S.te];
        S.cb.forEach((d, i) => (d.m = S.wr[i]));
        S.lb.forEach((d) => (d.zz = 5));
        S.sf.forEach((d) => (d.open = 1));
        S.df.forEach((d) => (d.st = d.st === "set" ? "cov" : d.st));
        S.dep = -6.4;
        S.hint = "Tap when they are close";
      },
      go(S) {
        hand(S, S.rb, 0.66);
        // they have run past him, and none of them can turn that fast
        S.dl.forEach((d) => (d.reached = 1));
        S.lane = { x: 0, w: 1.5, z0: -4, z1: 5, t0: S.t, t1: S.t + 1.4 };
        S.rb.wide = 0;
        S.lb.forEach((d) => (d.wake = S.t + d.rd * 0.1));
        S.sf.forEach((d) => (d.wake = S.t + 0.1));
        S.rb.x = S.qb.x - S.dirn * 1.1;
        S.rb.z = S.qb.z + 0.3;
        S.hint = "Straight ahead";
      },
      ai: (S) => near2(S) < 3.6,
    },
    sneak: { n: "Quarterback sneak", x: "Low man wins. Keep your feet on the beat.", f: "run", sc: "pile", fit: (c) => (c.ds <= 2 || c.g <= 2 ? 2.4 : 0), a: ["M50 40 50 22"], how: "Tap left, right, left, right, each time the ball lands on that foot.", pc: "Left arrow, right arrow, left, right, each time the ball lands on that foot." },
    option: {
      n: "Speed option",
      x: "Run at the end. Pitch it if he takes you, keep it if he does not.",
      f: "run",
      fit: (c) => (c.qb && c.qb.a === 1 ? 1.3 : 0.45),
      a: ["M50 38 70 36 74 8", "M50 46 86 42 90 14"],
      how: "The unblocked end picks one of you. If he comes at you, tap to pitch. If he runs to the back, keep it and turn up.",
      set(S) {
        const n = S.dirn;
        upFront(S, n * 6, { free: n > 0 ? 3 : 0, slide: -n * 0.4 });
        const d = (S.free = S.dl[n > 0 ? 3 : 0]);
        d.st = "key";
        d.x = d.x0 = n * 6.4;
        S.te.x = -n * 5.4;
        S.te.job = S.lb[n > 0 ? 1 : 2];
        S.wr[2].x = n * 6.6;
        S.wr[2].job = S.lb[n > 0 ? 2 : 1];
        S.takes = hsh(S.seed, 7) < 0.5 ? "qb" : "rb";
        S.tk_ = lv(S, 0.4, 0.46, 0.52) + hsh(S.seed, 8) * 0.14;
        S.qb.z = -3.2;
        S.rb.x = -n * 0.6;
        S.rb.z = -5.6;
        S.ran = 1;
        S.tx0 = n * 7;
        S.hint = "Tap to pitch if he comes";
      },
      who: "qb",
      tick(S, dt) {
        const n = S.dirn,
          d = S.free,
          q = S.qb;
        if (d.st === "key") {
          if (S.t < S.tk_) runTo(d, n * 6.8 + Math.sin(S.t * 9) * 0.3, 1.5, 4, dt);
          else if (S.takes === "qb") {
            d.st = "go";
            d.wake = 0;
          } else runTo(d, S.rb.x + n * 0.4, S.rb.z + 0.9, d.sp * 0.95, dt, 34);
          if (S.takes === "rb" && S.t > S.tk_ + 0.75 && S.pitch !== 2 && q.z > 2.2) {
            d.st = "go";
            d.wake = 0;
          }
          if (S.pitch === 2) {
            d.st = "go";
            d.wake = S.takes === "rb" ? 0 : S.t + 0.75;
          }
        }
        if (S.pitch !== 2) {
          S.rb.st = "tail";
          runTo(S.rb, cl(q.x + n * 4.4, -HW + 1, HW - 1), q.z - 1.5, 7.6, dt, 34);
        }
      },
      tap(S) {
        if (S.pitch || S.t < 0.35) return false;
        if (S.car !== S.qb || S.qb.z > 3) return false;
        S.pitch = 2;
        // thrown before he showed anything: he just runs to the back
        if (S.t < S.tk_) S.takes = "rb";
        S.toss = { a: S.qb, b: S.rb, t0: S.t, T: 0.26 };
        S.qb.has = 0;
        S.qb.st = "done";
        carry(S, S.rb);
        S.rb.en = 0.9;
        S.rb.aim = null;
        S.cool = 0.3;
        S.hint = "Turn it up";
        sfx("cut");
        return true;
      },
      ai: (S) => (S.takes === "qb" ? S.t > S.tk_ + 0.22 : false),
    },
    scram: {
      n: "Quarterback run",
      x: "Empty the middle, then let him take off.",
      f: "run",
      gun: 1,
      fit: (c) => (c.qb && c.qb.a === 1 ? 1.2 : 0.25) * (c.ds > 2 && c.ds < 12 ? 1 : 0.3),
      a: ["M50 40 44 46 34 30 32 6", "M14 28 14 4", "M86 28 86 4"],
      how: "Two men are coming free. Slide away from them, find grass and go. Flick when a man turns red.",
      pc: "Two men are coming free. Steer away from them with A and D, find grass and go. Click to juke when a man turns red.",
      who: "qb",
      set(S) {
        const f = Math.floor(hsh(S.seed, 3) * 2) ? [0, 2] : [1, 3];
        [0, 1, 3, 4].forEach((b, i) => lock(S.ol[b], S.dl[i], f.includes(i) ? 0.35 + S.eo * 0.2 : 2.6 + S.eo, (i - 1.5) * 1.6, -0.9));
        S.dl.forEach((d) => (d.wake = 0));
        S.lb.forEach((d) => {
          d.wake = 0.5 + d.rd * 0.5;
          d.fx = d.x0 * 0.12;
          d.fz = 1.6;
        });
        [...S.cb, ...S.sf].forEach((d) => {
          d.wake = 0.8 + d.rd * 0.5;
          d.fz = 3.6;
        });
        S.wr.forEach((m, i) => (m.path = [[m.x, 9 + i * 2]]));
        S.te.path = [[S.te.x * 1.3, 8]];
        S.rb.job = S.dl[f[0]];
        S.hint = "Find grass and go";
      },
    },
    statue: {
      n: "Statue of Liberty",
      x: "Pump it, hide it behind your back, and let the runner steal it.",
      f: "run",
      gun: 1,
      wait: 1,
      once: 1,
      rbx: -1.6,
      fit: () => 0, // off the menu until both controls get the same yards out of it
      a: ["M38 46 50 48 74 40 82 8", "M50 40 50 47"],
      how: "Hold the pose until the rush is on top of you, then tap to slip it to the runner. Too soon and nobody is fooled.",
      set(S) {
        BOOK.draw.set(S);
        S.dl.forEach((d) => (d.hold += 0.15));
        S.dep = -6.8;
        S.hint = "Hold. Tap when they are close";
      },
      tick(S, dt) {
        if (S.ph === "wait") runTo(S.rb, S.qb.x - S.dirn * 1.2, S.qb.z - 0.9, 4, dt);
      },
      go(S) {
        // the closer they were, the more they bought it
        const k = near2(S);
        hand(S, S.rb, k < 2.6 ? 0.5 : k < 4 ? 0.3 : 0.1);
        S.rb.x = S.qb.x + S.dirn * 0.6;
        S.rb.z = S.qb.z - 0.8;
        S.rb.wide = S.dirn * 7;
        S.dl.forEach((d) => (d.reached = 1));
        S.ol[2].job = S.lb[S.dirn > 0 ? 2 : 1];
        S.lane = { x: S.dirn * 7, w: 1.5, z0: -3, z1: 6, t0: S.t, t1: S.t + 1.8 };
        S.lb.forEach((d) => {
          d.fx = -S.dirn * 2.4;
          d.wake = S.t + (k < 2.6 ? 0.24 : 0.1);
        });
        S.hint = "Around the corner";
      },
      ai: (S) => near2(S) < 2,
    },
    endar: {
      n: "End around",
      x: "The receiver comes across at full speed and takes it.",
      f: "run",
      who: "wr2",
      fit: () => 0, // off the menu: too many long ones to be a fair call
      a: ["M14 30 30 40 60 42 86 30 88 6", "M50 46 38 32"],
      how: "He already has his speed. Outrun the edge, then set up your blockers.",
      set(S) {
        const n = S.dirn;
        upFront(S, n * 9, { free: n > 0 ? 3 : 0, at: 1.25, loose: 0.5 });
        const m = S.wr[2];
        // already in motion when the ball is snapped
        m.x = -n * 3;
        m.z = -4.4;
        m.vx = n * 6.4;
        m.en = 0.9;
        // with the ball under his arm he is no faster than the back
        m.sp = Math.min(m.sp, S.rb.sp);
        S.tx0 = n * 9;
        S.ball0 = 0.62;
        S.dl[n > 0 ? 3 : 0].fx = -n * 1.6;
        step_(S, S.lb, -n * 1.4, -0.3, 0.3);
        S.dl[n > 0 ? 3 : 0].wake = 1.55;
        S.dl[n > 0 ? 3 : 0].fz = -2;
        S.rb.path = [[-n * 1.4, -0.5]];
        S.hint = "Outrun the edge";
      },
    },
    fake: {
      n: "Fake kick",
      x: "Line up to kick it. Do not kick it.",
      f: "run",
      gun: 1,
      wait: 1,
      once: 1,
      who: "qb",
      fit: () => 0, // off the menu: gains too much. The 4th down choice can still call it
      a: ["M44 40 34 26 32 6", "M50 48 50 56"],
      how: "Let them rush the kicker. Tap to take off when the lane opens, then steer.",
      set(S) {
        const n = S.dirn;
        S.qb.x = n * 1.6;
        S.qb.z = -4;
        S.rb.x = -n * 1.4;
        S.rb.z = -8.4;
        S.dep = -4;
        S.pa_ = S.rb;
        S.ran = 1;
        [0, 1, 3, 4].forEach((b, i) => {
          lock(S.ol[b], S.dl[i], 0.4 + hsh(S.seed, 160 + i) * 0.3, [-1.5, -0.9, 0.9, 1.5][i], -1);
          S.dl[i].rsh = 1;
        });
        S.lb.forEach((d, i) => {
          d.z = 1.2;
          d.x = [0.6 * -n, -6.4, 6.4][i];
          d.st = "rush";
        });
        S.lb[0].st = "cov";
        S.lb[0].zz = 3;
        S.sf[0].z = S.sf[0].z0 = Math.min(S.g + 6, 8);
        S.sf[1].z = S.sf[1].z0 = Math.min(S.g + 7, 13);
        S.sf.forEach((d) => (d.x = d.x0 = d.x0 * 0.4));
        S.wr.forEach((m, i) => goOut(S, m, "go", i * 0.1));
        S.cb.forEach((d, i) => {
          d.m = S.wr[i];
          d.st = "cov";
          d.z = 1.6;
        });
        S.rc = S.wr;
        S.hint = "Wait. Tap when the lane opens";
      },
      go(S) {
        hand(S, S.qb, 0.18);
        S.lane = { x: S.qb.x, w: 1.5, z0: -3, z1: 6, t0: S.t, t1: S.t + 1.4 };
        S.hint = "Go";
      },
      ai: (S) => S.t > 1.1,
    },
    screen: {
      n: "Screen",
      x: "Let them all in, then dump it over their heads.",
      f: "pass",
      one: 1,
      fit: (c) => (c.ds > 5 && c.g > 9 ? 1.1 : 0.15),
      a: ["M50 46 78 42 82 10", "M42 32 70 26"],
      how: "Let the rush come right up to you. Tap to dump it to the back, then follow your linemen.",
      set(S) {
        const n = S.dirn;
        [0, 1, 3, 4].forEach((b, i) => {
          lock(S.ol[b], S.dl[i], 0.55 + hsh(S.seed, 160 + i) * 0.3, 0, -1.4);
          S.dl[i].rsh = 1;
        });
        S.wr.forEach((m, i) => goOut(S, m, i ? "go" : "post"));
        goOut(S, S.te, "seam");
        S.rb.x = n * 1.9;
        S.rb.rt = [[n * 2.2, -5.6], [n * 6.4, -3.6], [n * 7.4, -3]];
        S.rb.wait = 0.45;
        S.rb.st = "rt";
        S.rc = [...S.wr, S.te];
        S.cb.forEach((d, i) => (d.m = S.wr[i]));
        S.lb.forEach((d) => (d.zz = 6.5));
        const L_ = S.lb[n > 0 ? 2 : 1];
        L_.zz = 4;
        // two men downfield nobody can get to, and a linebacker who has seen this before
        [S.lb[0], ...S.sf].forEach((d) => (d.open = 1));
        S.lb[0].zz = 4;
        if (hsh(S.seed, 213) < lv(S, 0.1, 0.2, 0.32)) {
          // the end smells it and stays home
          const e = S.dl[n > 0 ? 3 : 0];
          shed(e);
          e.rsh = 0;
          e.st = "cov";
          e.m = S.rb;
          e.rx += 0.15;
        }
        S.sf[n > 0 ? 1 : 0].lean = n * 2;
        S.df.forEach((d) => (d.st = d.st === "set" ? "cov" : d.st));
        S.dep = -7.6;
        S.conv = (n > 0 ? [2, 3] : [2, 1]).map((i) => S.ol[i]);
        S.hint = "Let them come. Then tap";
      },
      tick(S) {
        const n = S.dirn;
        if (S.t > 0.75 && !S.cvd) {
          S.cvd = 1;
          S.conv.forEach((b, i) => {
            if (b.on) shed(b.on);
            b.st = "done";
            b.path = [[n * (4.4 + i * 2), 0.6 + (i === 1 ? 1.4 : 0)]];
            b.job = [S.dl[n > 0 ? 3 : 0], S.lb[n > 0 ? 2 : 1]][i];
          });
        }
      },
      ai: (S) => near2(S) < 2.4,
    },
    pa: {
      n: "Play action",
      x: "Fake the run, freeze the linebackers, throw behind them.",
      f: "pass",
      fit: (c) => (c.ds < 9 || c.dn < 3 ? 1.1 : 0.5) * (c.g > 9 ? 1 : 0.3),
      a: ["M14 30 14 14 60 10", "M86 30 86 16 66 4", "M50 46 56 32"],
      how: "He turns his back to sell the run. When he comes around, tap the man who is open.",
      set(S) {
        const n = S.dirn;
        goOut(S, S.wr[0], "dig");
        goOut(S, S.wr[1], "post");
        goOut(S, S.wr[2], "corner");
        goOut(S, S.te, "drag", 0.3);
        S.te.x = n * 5.4;
        pocket(S, { t: 0.75, blitz: 0 });
        S.lb.forEach((d) => {
          d.fz = -2.6;
          d.wake = 0.85 + d.rd * 0.5;
        });
        S.rb.path = [[-n * 0.4, -3.4], [n * 2.5, -0.6]];
        S.can = 0.9;
        S.turned = 0.8;
        S.dep = -6.8;
        S.hint = "Sell it";
      },
    },
    slants: {
      n: "Slants",
      x: "Three steps and out. Quick eyes, tight windows.",
      f: "pass",
      quick: 1,
      fit: (c) => (c.ds < 8 ? 1.25 : 0.6),
      a: ["M14 30 14 24 46 10", "M86 30 86 24 54 10", "M30 32 30 26 10 22"],
      how: "The ball has to come out early. Tap a receiver as he crosses in front of his man, and watch for a linebacker in the lane.",
      set(S) {
        goOut(S, S.wr[0], "slant");
        goOut(S, S.wr[1], "slant");
        goOut(S, S.wr[2], "flat");
        goOut(S, S.te, "curl");
        pocket(S, { t: -0.35 });
        S.dep = -4.6;
        S.hint = "Throw early";
      },
    },
    verts: {
      n: "Four verticals",
      x: "Everybody deep. The safeties cannot take all of them.",
      f: "pass",
      fit: (c) => (c.g > 22 ? (c.ds > 7 ? 1.3 : 0.5) : 0),
      a: ["M14 30 14 4", "M34 32 38 4", "M66 32 62 4", "M86 30 86 4"],
      how: "Watch the safeties. Throw to the man they leave, or drop it to your back if nobody is open.",
      set(S) {
        goOut(S, S.wr[0], "fade");
        goOut(S, S.wr[1], "fade");
        goOut(S, S.wr[2], "seam");
        goOut(S, S.te, "seam");
        // the back slips out late: the short answer when the long one is not there
        goOut(S, S.rb, "flat", 1.3);
        pocket(S, { t: 0.55, te: 1 });
        spy_(S);
        // one of them cheats, and it is not always the same one
        const k = hsh(S.seed, 11) < 0.5 ? 0 : 1;
        S.sf[k].lean = (k ? 1 : -1) * 1.9;
        S.sf[1 - k].lean = (k ? 1 : -1) * 0.5;
        S.dep = -7.6;
        S.hint = "Look deep";
      },
    },
    fade: { n: "Back-shoulder fade", x: "One on one, up top. Put it where only he can get it.", f: "pass", sc: "jump", fit: (c) => (c.g <= 24 ? 1.4 : 0.45), a: ["M86 30 86 12", "M50 40 84 14"], how: "Slide to stay under the ball. Let go to jump when the ring turns gold.", pc: "Hold left or right to stay under the ball. Press up to jump when the ring turns gold." },
    seam: {
      n: "Tight end seam",
      x: "Up the hash, behind the linebackers, in front of the safeties.",
      f: "pass",
      fit: (c) => (c.te && c.te.o > 70 ? 1.2 : 0.7) * (c.g > 12 ? 1 : 0),
      a: ["M66 32 64 6", "M14 30 14 18 50 18", "M86 30 86 8", "M34 32 70 28"],
      how: "Two men cross under the tight end. Nobody open? Your back is waiting short.",
      set(S) {
        goOut(S, S.te, "seam");
        S.te.sp += 0.35;
        // two men cross under him: whoever the linebackers leave is open
        goOut(S, S.wr[0], S.dirn > 0 ? "dig" : "go");
        goOut(S, S.wr[1], S.dirn > 0 ? "go" : "dig");
        goOut(S, S.wr[2], "drag");
        goOut(S, S.rb, "flat", 1.3);
        pocket(S, { te: 1, t: 0.3 });
        spy_(S);
        S.dep = -6.4;
        S.hint = "Middle, over the linebackers";
      },
    },
    flea: {
      n: "Flea flicker",
      x: "Hand it off, flip it back, throw it a long way.",
      f: "pass",
      once: 1,
      fit: (c) => (c.g > 28 && c.dn < 4 ? 0.6 : 0),
      a: ["M50 46 54 34 50 42", "M14 30 14 4", "M86 30 80 4"],
      how: "The longer the back runs at them, the harder they bite. Tap to flip it back before he is hit, then throw deep.",
      set(S) {
        const n = S.dirn;
        goOut(S, S.wr[0], "go", 0.35);
        goOut(S, S.wr[1], "post", 0.35);
        goOut(S, S.wr[2], "dig", 0.5);
        S.te.path = null;
        pocket(S, { t: 1.7, blitz: 0 });
        S.rc = S.wr;
        S.ph = "mesh";
        // one safety buys it, the other one has seen a movie
        [...S.lb, S.sf[hsh(S.seed, 214) < 0.5 ? 0 : 1]].forEach((d) => (d.bite = 1));
        S.rb.x = 0;
        S.rb.z = -6.6;
        S.rb.has = 1;
        S.dep = -6.2;
        S.hint = "Draw them in. Then tap";
      },
      tick(S, dt) {
        if (S.ph !== "mesh") return;
        const r = S.rb;
        r.st = "tail";
        runTo(r, S.dirn * 1.6, 2, S.t < 0.35 ? 3.4 : 4.6, dt);
        for (const d of S.df)
          if ((d.ps === 6 || d.ps === 5) && d.st !== "blk" && gapTo(d, r) < 0.95) {
            S.car = r;
            S.by = d;
            jolt(S, d, 1);
            whistle(S, { t: "R", z: r.z, who: r.p, tk: d.p });
            r.st = "down";
            return;
          }
      },
      tap(S) {
        if (S.ph !== "mesh" || S.t < 0.5) return S.ph === "mesh";
        S.ph = "pass";
        S.rb.has = 0;
        S.rb.st = "done";
        S.toss = { a: S.rb, b: S.qb, t0: S.t, T: 0.32 };
        S.can = S.t + 0.35;
        const k = cl((S.rb.z + 5) / 5, 0.1, 1);
        S.bit = k;
        S.df.forEach((d) => {
          if (!d.bite) return;
          d.bite = 0;
          d.fz = d.vz;
          d.fx = d.vx;
          d.wake = S.t + 0.15 + k * lv(S, 0.5, 0.36, 0.28);
        });
        S.hint = "Now throw it";
        S.pop = "Flea flicker";
        sfx("cut");
        return true;
      },
    },
    dpass: {
      n: "Double pass",
      x: "Sideways first. Then the receiver throws it.",
      f: "pass",
      once: 1,
      fit: (c) => (c.g > 24 && c.dn < 4 ? 0.55 : 0),
      a: ["M50 40 82 40", "M82 40 24 6", "M14 30 20 4"],
      how: "Tap to throw it back to the wideout. He catches it, everybody runs at him, and you tap the man they left.",
      one: 1,
      set(S) {
        const n = S.dirn,
          t = S.wr[n > 0 ? 1 : 0],
          o = S.wr[n > 0 ? 0 : 1];
        S.pas2 = t;
        goOut(S, o, "post", 0.55);
        goOut(S, S.te, "chip", 0.5);
        goOut(S, S.wr[2], "dig", 0.4);
        t.rt = [[t.x, -3.4]];
        t.st = "rt";
        pocket(S, { t: 1.6, blitz: 0 });
        S.rc = [o, S.te, S.wr[2]];
        S.dep = -3.8;
        S.hint = "Tap to throw it sideways";
      },
      to: (S) => S.pas2,
    },
    wheel: {
      n: "Wheel route",
      x: "The back slips out and turns it up the sideline.",
      f: "pass",
      fit: (c) => (c.g > 13 ? 0.95 : 0.2) * (c.rb && c.rb.a === 2 ? 1.4 : 1),
      a: ["M50 46 78 38 88 26 88 4", "M86 30 86 24 50 12", "M14 30 14 18 34 18"],
      how: "It takes a moment. Your receiver drags the corner inside, and the back runs up the space behind him.",
      set(S) {
        const n = S.dirn;
        S.rb.x = n * 1.9;
        goOut(S, S.rb, "wheel", 0.1);
        goOut(S, S.wr[n > 0 ? 1 : 0], "slant");
        goOut(S, S.wr[n > 0 ? 0 : 1], "dig");
        goOut(S, S.wr[2], "curl");
        pocket(S, { t: 0.45 });
        const b = S.lb[n > 0 ? 2 : 1];
        if (b.st !== "rush") b.m = S.rb;
        S.dep = -6;
        S.hint = "Let it develop";
      },
    },
    hail: { n: "Hail Mary", x: "Everybody to the end zone. Throw it up and pray.", f: "pass", sc: "jump", once: 1, fit: (c) => (c.g > 32 && c.g < 68 && wild(c.L) && c.L.c < 14 ? 6 : 0), a: ["M14 30 40 4", "M34 32 46 4", "M66 32 54 4", "M86 30 60 4"], how: "Slide to stay under the ball. Let go to jump when the ring turns gold.", pc: "Hold left or right to stay under the ball. Press up to jump when the ring turns gold." },
  };
  // Snaps you play on defense. run and pass say which of their calls it can answer.
  const DEF = {
    hit: { n: "Read and hit", x: "You are the closest man to the ball. Get there and put a shoulder in it.", run: 1, how: "Slide to run your man to the ball. Get him inside the ring on the runner, and tap when it turns gold.",
      pc: "WASD or the arrows run your man. Get inside the ring on the runner, and click when it turns gold.", v: ["zone", "sweep", "counter", "draw"] },
    blitz: { n: "Off the edge", x: "You are coming around the corner. The tackle knows it.", pass: 1, how: "Tap right at the snap for a jump on the ball. Slide around the tackle, and tap when the ring on the quarterback turns gold.",
      pc: "Click right at the snap for a jump on the ball. Run around the tackle, and click when the ring on the quarterback turns gold.", v: ["pa", "seam", "verts", "wheel"] },
    cover: { n: "On an island", x: "You and their best receiver. Nobody is coming to help.", pass: 1, how: "Slide to stay on his hip. When the ball is up, get to the ring on the grass and tap just as it closes.",
      pc: "Stay on his hip with WASD or the arrows. When the ball is up, get to the ring on the grass and click just as it closes.", v: ["seam", "wheel", "verts", "slants"] },
    spy: { n: "Spy the quarterback", x: "He can run. Do not let him see green grass.", run: 1, pass: 1, how: "Mirror him while he dances. When he takes off, cut off the lane and tap to hit him.", v: ["scram"] },
    strip: { n: "Get the ball out", x: "He is loose, and he is carrying it like a loaf of bread.", run: 1, pass: 1, how: "Run him down. The ball is in the marked arm: come from that side and tap when you reach him to punch it out.", v: ["open"] },
    wall: { n: "Goal-line stand", x: "Nobody moves. Nobody.", run: 1, sc: "pile", how: "Tap left, right, left, right on the beat to push them back.", pc: "Left arrow, right arrow, left, right, on the beat, to push them back.", fit: (c) => c.g <= 2 || c.ds <= 1 },
  };
  // the ball changes hands and part of the defense is a step late
  function hand(S, m, late_) {
    S.ph = "run";
    S.pa_ = null;
    S.qb.has = 0;
    if (m !== S.qb) S.qb.st = "done";
    S.df.forEach((d) => {
      d.bite = 0;
      if (d.ps === 5 || d.st === "rush") {
        // the rush is already past him, still running the wrong way
        d.fx = d.vx * 0.7;
        d.fz = d.vz * 0.8;
        d.wake = S.t + late_ + d.rd;
        if (d.st === "blk") d.hold += late_;
      } else {
        d.fx = d.vx * 0.5;
        d.fz = d.vz * 0.5;
        d.wake = S.t + late_ * 0.45 + d.rd * (d.ps === 8 ? 0.4 : 0.7);
      }
    });
    S.ol.forEach((b) => !b.on && (b.st = "done"));
    [...S.wr, S.te].forEach((r) => {
      r.rt = null;
      r.st = "done";
    });
    m.rt = m.path = null;
    m.en = 0.85;
    carry(S, m);
    m.aim = S.dirn * 1.5;
    S.cool = 0.15;
    sfx("tick");
  }

  /* ---------- superpowers on the field ---------- */
  const POOL = {
    run: ["freight", "light", "hang", "ghost", "quake", "boots", "arms", "icev", "stop", "clones"],
    pass: ["laser", "magnet", "wall", "light", "icev", "stop", "clones", "quake"],
    def: ["light", "stop", "arms", "magnet", "quake", "meteor", "icev", "ghost", "boots"],
  };
  // m has it now. Everything here is light, weight and time: the men stay men.
  function fire(S, k, m) {
    m = m || S.me;
    if (!m || S.q != null) return;
    S.fxk = k;
    S.fxt = S.ct;
    S.pows = (S.pows || 0) + 1;
    S.pop = PW[k].n;
    S.popk = "pw";
    sfx("power");
    const foe = S.flip ? S.of : S.df,
      near = (r) => foe.filter((d) => d.st !== "down" && gapTo(d, m) < r).sort((a, b) => gapTo(a, m) - gapTo(b, m));
    if (k === "freight") m.fr = 2;
    if (k === "hang") m.hg = 1;
    if (k === "ghost") m.gh = 1;
    if (k === "laser") S.las = 1;
    if (k === "magnet") S.mag = 1;
    if (k === "light") S.slowT = 3;
    if (k === "stop") S.stopT = 1.5;
    if (k === "boots") S.bootT = 4;
    if (k === "arms") {
      S.armT = 5;
      m.arm = S.flip ? 1 : 3;
    }
    if (k === "wall") {
      S.wallT = 1;
      S.dl.forEach((d) => {
        if (d.st === "blk") {
          d.hold += 1.7;
          d.pz = 1;
        } else if (d.st === "rush") floor_(d, 1.6);
      });
    }
    if (k === "quake") {
      S.qk = { x: m.x, z: m.z, t: S.ct };
      S.shake = 0.5;
      near(7.5).forEach((d) => (d === S.car ? ((d.en = 0.12), (d.quake = S.t + 0.6)) : d.s === m.s ? 0 : floor_(d, 1.5)));
    }
    if (k === "icev") {
      const a = near(12).filter((d) => S.flip || d.z > m.z - 1 || S.ph === "pass").sort((a, b) => (b.st === "rush") - (a.st === "rush") || gapTo(a, m) - gapTo(b, m));
      if (S.flip && S.car) a.unshift(S.car);
      a.slice(0, S.flip ? 1 : 2).forEach((d) => {
        if (d === S.car) d.quake = S.t + 1;
        else {
          shed(d);
          d.st = "ice";
          d.t = 2.4;
        }
        d.cold = S.ct;
      });
    }
    if (k === "clones") {
      S.cl = [-1, 1].map((s) => ({ x: m.x, z: m.z, vx: s * 3.4, vz: 5.6, s, ps: m.ps, p: m.p, n: m.n, sk: m.sk, t0: S.ct }));
      let i = 0;
      near(30).forEach((d, j) => {
        if (j % 2 === 0) d.fool = i++ % 2;
      });
      S.clT = 3.2;
    }
    if (k === "meteor") {
      const c = S.car || S.qb,
        t = 0.36;
      m.st = "lunge";
      m.t = t + 0.08;
      m.met = 1;
      m.vx = (c.x + c.vx * t - m.x) / t;
      m.vz = (c.z + c.vz * t - m.z) / t;
      const v = hy(m.vx, m.vz);
      if (v > 34) {
        m.vx *= 34 / v;
        m.vz *= 34 / v;
      }
    }
    if (S.flip && m.st === "blk" && /ghost|freight|quake/.test(k)) {
      shed(m);
      m.st = "me";
    }
  }
  // Lay them out where picking one up costs you something.
  function scatter(S) {
    S.pk = [];
    if (S.nopk) return;
    const pass = S.P && S.P.f === "pass" && !S.P.one,
      a = POOL[S.flip ? "def" : pass ? "pass" : "run"].filter((k) => !(S.nov || []).includes(k)),
      k = (i) => a[Math.floor(hsh(S.seed, 220 + i) * a.length)],
      h = S.hole || 0,
      // never where he runs by himself: on a counter that is the side away from the hole
      s = S.auto && h ? Math.sign(h) : h > 0.5 ? -1 : h < -0.5 ? 1 : hsh(S.seed, 224) < 0.5 ? -1 : 1,
      far = (i, z0, z1) => z0 + hsh(S.seed, 226 + i) * (z1 - z0),
      put = (x, z, kk) => z < S.g + 1 && z > -(100 - S.g) + 1 && S.pk.push({ x: cl(x, -HW + 1.4, HW - 1.4), z, k: kk });
    if (S.flip) {
      put(S.me.x + s * (3.4 + hsh(S.seed, 227) * 2), S.me.z + far(0, -1.6, 1), k(0));
      return;
    }
    if (S.ret) {
      put(s * (4 + hsh(S.seed, 227) * 5), far(0, 9, 16), k(0));
      put(-s * (3 + hsh(S.seed, 228) * 7), far(1, 26, 44), POOL.run[Math.floor(hsh(S.seed, 229) * 10)]);
      return;
    }
    if (pass) {
      put((hsh(S.seed, 225) < 0.5 ? -1 : 1) * (4.4 + hsh(S.seed, 227) * 1.4), -8 + hsh(S.seed, 228) * 2.5, k(0));
      return;
    }
    put(h + s * (4.6 + hsh(S.seed, 227) * 2.6), far(0, 3.4, 7), k(0));
    if (S.g > 24) put((S.auto ? s : -s) * (3 + hsh(S.seed, 228) * 7), far(1, 14, 24), POOL.run[Math.floor(hsh(S.seed, 229) * 10)]);
  }

  /* ---------- the engine behind every running, throwing and tackling snap ---------- */
  const sideX = (S, m) => pt(S, m.x, m.z)[0];
  const FIELD = {
    fld: 1,
    how: "Slide your thumb to steer. Flick to juke when a man turns red. Tap to stiff-arm.",
    pc: "A and D steer, W is a burst, S is a stiff arm. Click to juke when a man turns red.",
    init(S) {
      S.wx = HW / 11.6;
      Object.assign(S, { held: null, aim: null, aimL: 0, leg: IN.pc ? 1.5 : 2, run_: 0, tx0: null, jt: 0, jd: 0, jh: [], cool: 0, cuts: 0, beat: 0, broke: 0, top: 0, hs: S.hs || new Float32Array(HN * 5), hi: 0, car: null, me: null, b: null, bd: null, by: null, ph: null, auto: null, pitch: 0, toss: null, res: null, spot: null, caught: 0, ran: 0, far: 0, las: 0, mag: 0, slowT: 0, stopT: 0, bootT: 0, armT: 0, wallT: S.wallT || 0, cl: null, clT: 0, qk: null, fxk: null, fired: 0, free: null, pa_: null, thr: null, can: 0.35, turned: 0, ball0: 0.38, leap: null, cvd: 0, hole: 0, takes: null, dirn: hsh(S.seed, 5) < 0.5 ? -1 : 1, dep: -6.4, slip: 0, mv: [0, 0], chance: 0, gold: null, bq: null, lane: null, sx: 0, org: null, fol: 0, stf: null, bu: 1, but: 0, jx: 0, jz: 0, push: 0, swt: 0, gas: 0, hitc: null });
      S.eo = edge_(S.r.ol, S.r.dl) + (S.flip ? lv(S, -0.2, 0, 0.2) : 0);
      S.bz = 0;
      S.hs.fill(0);
      if (S.ret) RET.set(S);
      else if (S.flip) DSET[S.def](S);
      else {
        S.P = BOOK[S.play];
        S.goal = S.g;
        S.los = 0;
        S.fd = S.ds < S.g ? S.ds : null;
        lineUp(S);
        this.kick(S);
      }
      scatter(S);
      S.czt = null;
      this.look(S, 1);
    },
    // hand the ball to whoever starts with it and set the first phase
    kick(S) {
      const P = S.P;
      P.set(S);
      S.qb.has = 1;
      S.me = S.flip ? S.me : S.qb;
      if (S.ph) return;
      if (P.wait) S.ph = "wait";
      else if (P.f === "pass") S.ph = "pass";
      else {
        S.ph = "run";
        const m = P.who === "qb" ? S.qb : P.who === "wr2" ? S.wr[2] : S.rb;
        carry(S, m);
        if (m !== S.qb) m.has = 0;
        m.wide = S.tx0 != null ? S.tx0 : S.hole;
        if (S.flip) {
          m.aim = m.wide;
          m.tx = m.x;
          m.dod = hsh(S.seed, 45) < lv(S, 0, 0.45, 0.8) ? 1 : 0;
        }
      }
    },
    step(S, dt) {
      if (S.q != null) return this.after(S, dt);
      const P = S.P;
      for (const k of ["cool", "slowT", "stopT", "bootT", "armT", "clT"]) if (S[k] > 0) S[k] -= dt;
      if (S.clT <= 0 && S.cl) {
        S.cl = null;
        S.df.forEach((d) => (d.fool = null));
      }
      const f = (S.stopT > 0 ? 0 : 1) * (S.slowT > 0 ? 0.45 : 1),
        ph = S.ph;
      if (S.auto && S.car && S.car.wide != null) S.car.wide = S.t < S.auto.t ? S.auto.x : S.tx0;
      if (P.tick) P.tick(S, dt);
      if (S.q != null) return;
      if (S.flip && ph === "wait" && (P.ai(S) || gapTo(S.me, S.qb) < 6)) P.go(S);
      // held a beat too long: he hands it off anyway, only later than he should have
      if (!S.flip && ph === "wait" && near2(S) < 1.9) P.go(S);
      if (S.flip && P === BOOK.option && !S.pitch && P.ai(S)) P.tap(S);
      if (ph === "wait" || ph === "pass" || ph === "mesh") {
        const q = S.qb,
          h = S.pa_ && S.P !== BOOK.fake ? S.pa_ : null;
        if (!S.flip && ph === "pass" && !h && IN.pc && (S.mv[0] || S.mv[1])) {
          runTo(q, q.x + S.mv[0] * 3, Math.max(-12, q.z + S.mv[1] * 3), q.sp * 0.86, dt, 24);
          S.held = q.z;
        } else if (!S.flip && ph === "pass" && !h && S.slide) runTo(q, S.slide[0], cl(S.slide[1], -11, -1.4), q.sp * 0.86, dt, 24);
        else if (S.held != null && ph === "pass" && !h) runTo(q, q.x, S.held, 1, dt, 26);
        else runTo(q, q.x0 + (S.slip || 0), S.dep, 6.2, dt, 26);
        if (h) runTo(h, h.x, -3.2, 2, dt);
        const v = h || q;
        if (ph === "pass" && (Math.abs(v.x) > HW - 0.25 || S.t > 12)) {
          const d = S.df.reduce((a, b) => (gapTo(a, v) < gapTo(b, v) ? a : b));
          S.car = v;
          v.ob = 1;
          return whistle(S, { t: h ? "R" : "S", z: Math.min(v.z, -0.6), ob: 1, who: v.p, tk: d.p }), this.look(S);
        }
        for (const d of S.df)
          if ((d.st === "rush" || (d === S.me && S.flip && d.st !== "blk" && d.st !== "down")) && gapTo(d, v) < (d === S.me ? 1.15 : 0.88) && !(P === BOOK.fake && d.st === "rush" && S.t < 1.9)) {
            if (d.gh > 0 || (v.gh > 0 && !S.flip)) {
              v.gh = 0;
              floor_(d, 1.6);
              continue;
            }
            if (v.fr > 0) {
              v.fr--;
              floor_(d, 1.8);
              continue;
            }
            S.car = v;
            jolt(S, d, 1);
            S.by = d;
            v.st = "down";
            return whistle(S, { t: h || P === BOOK.fake ? "R" : "S", z: v.z, who: v.p, tk: d.p });
          }
        // you can always pull it down and go
        if (ph === "pass" && !S.flip && !h && q.z > -0.6 && S.t > 0.6) this.tuck(S);
        if (S.flip && ph === "pass") this.think(S);
      }
      if (ph === "air") {
        if (f < 1) S.b.t0 += dt * (1 - f);
        inAir(S);
        if (S.q != null) return this.look(S);
        if (P.one === 1 && P === BOOK.dpass && S.caught && !S.pa_) {
          // now he is the passer
          const m = S.pas2;
          S.caught = 0;
          S.pa_ = m;
          S.car = null;
          S.ph = "pass";
          m.st = "qb";
          m.pow = null;
          m.has = 1;
          S.can = S.t + 0.5;
          S.me = m;
          S.hint = "Everybody bit. Throw it";
          const n = S.dirn;
          S.df.forEach((d) => {
            d.wake = 0;
            if (d.m === m || d === S.lb[n > 0 ? 2 : 1]) {
              d.st = "rush";
              d.m = null;
            } else if (d.st === "go") d.st = d.rsh ? "rush" : "cov";
          });
          S.sf[n > 0 ? 1 : 0].lean = -n * 1;
          S.rc.forEach((r) => r.st !== "blk" && (r.st = "rt"));
        }
      }
      crowdOn(S, dt * f, S.flip ? dt * f : dt * (S.stopT > 0 ? 1 : f));
      if (S.q != null) return this.look(S);
      if (S.flip) this.mine(S, dt);
      if (S.q != null) return this.look(S);
      if (S.ph === "run") {
        stride(S, S.flip ? dt * f : dt);
        const c = S.car;
        if (S.armT > 0 && c.arm > 0 && !S.flip)
          for (const d of S.df)
            if (c.arm > 0 && d.st !== "down" && d.st !== "blk" && gapTo(d, c) < 2.9 && d.z > c.z - 1) {
              c.arm--;
              S.armd = [d, S.ct];
              floor_(d, 1.7);
              d.vx = (d.x > c.x ? 1 : -1) * 5;
              S.beat++;
              sfx("hit");
            }
        if (Math.abs(c.x) > HW - 0.25) return whistle(S, { t: S.caught ? "C" : c === S.qb && c.z < 0 && !S.ran ? "S" : "R", z: c.z - 0.3, ob: 1, who: c.p, deep: S.far }), (c.ob = 1), this.look(S);
        if (c.z >= S.g) return score_(S, c), this.look(S);
        if (S.t > 16) return down_(S, S.df[4]), this.look(S);
        if (S.t > S.ball0 && !c.has) {
          c.has = 1;
          S.qb.has = 0;
          if (c !== S.qb && S.qb.st === "set") S.qb.st = "done";
        }
      }
      // pickups
      const u = S.flip ? S.me : S.ph === "run" ? S.car : S.ph === "pass" || S.ph === "wait" ? S.pa_ || S.qb : null;
      if (u)
        for (const p of S.pk)
          if (!p.got && hy(p.x - u.x, p.z - u.z) < 1.2) {
            p.got = S.ct;
            S.grab = (S.grab || 0) + 1;
            fire(S, p.k, u);
          }
      if (S.cl)
        for (const c of S.cl) {
          c.x = cl(c.x + c.vx * dt, -HW + 1, HW - 1);
          c.z += c.vz * dt;
        }
      this.look(S);
    },
    tuck(S) {
      if (S.ph !== "pass" || S.pa_) return;
      const v = S.qb.vz;
      hand(S, S.qb, 0.12);
      S.qb.vz = v;
      S.qb.has = 1;
      S.df.forEach((d) => d.st !== "blk" && d.st !== "down" && (d.wake = S.t + d.rd * 0.6));
      S.hint = "Take off";
    },
    // the man you play on defense: your thumb, and a small pull toward the ball that lets go when you turn away
    mine(S, dt) {
      let m = S.me;
      const c = S.car,
        L_ = hy(S.jx, S.jz),
        k = onGrass(S, m, S.jx, S.jz, L_),
        on = Math.min(1, L_);
      if (c && S.ph === "run" && S.t - S.swt > 1 && m.st !== "lunge") {
        // somebody else is much closer: he is yours now
        let b = null,
          bd = gapTo(m, c) - (m.st === "blk" || m.st === "down" ? 1 : 4);
        for (const d of S.df)
          if (d !== m && d.st !== "blk" && d.st !== "down" && d.st !== "ice" && d.st !== "lunge" && d.z > c.z - 0.5 && gapTo(d, c) < bd) {
            bd = gapTo(d, c);
            b = d;
          }
        if (b) {
          if (m.st === "me") m.st = "go";
          m.wake = S.t;
          b.st = "me";
          b.tl = b.shook = b.job = null;
          S.me = m = b;
          S.swt = S.t;
          S.swf = S.ct;
        }
      }
      if (m.st === "down") return;
      if (m.st === "blk") {
        // pull away from him and he loses his grip
        const b = m.by;
        if (b && on > 0.35) S.push += dt * (((m.x - b.x) * k[0] + (m.z - b.z) * k[1]) / (L_ * (gapTo(m, b) || 1)) < -0.6 ? 0.4 : 1);
        if (S.push > lv(S, 0.2, 0.28, 0.36) || m.hold <= 0) {
          S.push = 0;
          if (b) b.late = S.t + 1.3;
          shed(m);
          m.st = "me";
          S.pop = "Shed him";
        }
        return;
      }
      if (m.st === "lunge") {
        m.t -= dt;
        if (c && !m.met && !m.dodge) {
          // he goes for the man, not for where the man was
          const t = Math.max(0.05, m.t - 0.04),
            x = c.x + c.vx * t - m.x,
            z = c.z + c.vz * t - m.z,
            v = Math.min(1, 15 / (hy(x, z) / t || 1)) / t;
          m.vx = x * v;
          m.vz = z * v;
        }
        m.x += m.vx * dt;
        m.z += m.vz * dt;
        if (m.t <= 0) {
          m.st = "down";
          m.t = lv(S, 0.3, 0.4, 0.4);
          m.met = 0;
          S.pop = "Missed";
        }
      } else {
        const q = S.ph === "air" && S.b ? { x: S.b.px, z: S.b.pz } : c || (S.def === "cover" ? S.tgt : S.qb),
          D = hy(q.x - m.x, q.z - m.z) || 1,
          u = Math.min(1.2, D / 9),
          px = (q.x + (q.vx || 0) * u - m.x) / D,
          pz = (q.z + (q.vz || 0) * u - m.z) / D,
          pull = !L_ ? 0.25 : k[0] * px + k[1] * pz >= 0 ? 0.25 * on : 0,
          sp = Math.max(m.sp * 1.06, c ? c.sp * (c.en || 1) * lv(S, 1.22, 1.17, 1.13) : 0) * (S.bootT > 0 ? 1.18 : 1) * (S.t < S.gas ? 1.15 : 1),
          w = IN.pc && L_ ? near8(k[0] / L_, k[1] / L_, px, pz) : [k[0] / (L_ || 1), k[1] / (L_ || 1)],
          x = w[0] * on + px * pull,
          z = w[1] * on + pz * pull,
          a = Math.max(1, hy(x, z));
        runTo(m, m.x + (x / a) * 4, m.z + (z / a) * 4, sp * Math.min(1, hy(x, z)), dt, 44);
        m.x = cl(m.x, -HW, HW);
      }
      if (S.ph !== "run" || !c) return;
      const far = S.armT > 0 && m.arm > 0 ? 2.8 : 0;
      if (far && gapTo(m, c) < far) {
        m.arm = 0;
        S.armd = [c, S.ct];
        c.pow = 0;
        if (meet(S, m, 0)) return down_(S, m);
      }
      const g = gapTo(m, c);
      if (m.st === "lunge" ? !m.dodge && g < 1.5 : g < 1) {
        if (m.st !== "lunge") {
          // hands on him without a hit: he drags you along until your weight brings him down
          c.en = Math.min(c.en, 0.55);
          m.grip = (m.grip || 0) + dt;
          if (m.grip > 0.45) down_(S, m);
          return;
        }
        if (m.met) c.pow = Math.min(c.pow, 0.9);
        if (S.def === "strip" && m.st === "lunge" && m.sd * S.arm > 0.7 * Math.abs(m.sz)) {
          jolt(S, m, 1);
          S.by = m;
          whistle(S, { t: "F", z: c.z, who: c.p, tk: m.p });
          c.st = "down";
          c.has = 0;
          m.dv = 1;
          return;
        }
        if (meet(S, m, 0)) down_(S, m);
      }
    },
    // their quarterback: looks, waits, throws it to the best thing he has, or eats it
    think(S) {
      if (S.t < S.can + 0.5 || S.t < (S.thk || 0)) return;
      S.thk = S.t + 0.1;
      const hot_ = near2(S) < 2.3 || gapTo(S.me, S.qb) < 2.6;
      let best = null,
        v = -9;
      for (const r of S.rc) {
        let k = room_(S, r) + r.z * 0.03;
        if (S.def === "cover") k = r === S.tgt ? k + (S.t > S.tt ? 9 : 0.5) : S.t > S.tt ? -9 : k - 1.4;
        if (k > v) {
          v = k;
          best = r;
        }
      }
      if (best && S.feel && hot_ && v > 0.1 && best.z > -1 && S.t > S.can) return throwTo(S, best);
      const want = lv(S, 2, 1.6, 1.35) - S.t * 0.12;
      if (best && best.z > 0.5 && (v > want || (S.t > (S.tt || 3.3) && v > 0.2) || (hot_ && v > 0.8))) return throwTo(S, best);
      if ((hot_ && S.t > 1.6) || S.t > (S.tt || 3.3) + 0.8) {
        if (gapTo(S.me, S.qb) < 1.7 || near2(S) < 1.2 || S.feel === 0) return;
        S.b = { fx: S.qb.x, fz: S.qb.z, px: HW + 2, pz: 4, t0: S.t, T: 0.6, up: 2, to: best || S.rc[0], D: 16 };
        S.ph = "air";
        S.qb.has = 0;
        S.qb.st = "threw";
        S.qb.t0 = S.t;
        S.thr = S.qb;
        S.dump = 1;
      }
    },
    after(S, dt) {
      const c = S.car,
        r = S.res;
      for (const m of S.men) {
        if (m === c) continue;
        m.vx *= 1 - dt * 3;
        m.vz *= 1 - dt * 3;
        if (m.st !== "down" && m.st !== "blk") {
          m.x += m.vx * dt;
          m.z += m.vz * dt;
        }
      }
      if (c && r) {
        if (r.td) {
          const u = Math.max(0, 1 - (S.ft || 0) * 0.75);
          c.x += c.vx * u * dt * 0.6;
          c.z = Math.min(S.g + 7, c.z + Math.max(3, c.vz) * u * dt);
        } else if (S.spot != null && r.t !== "S") {
          c.z += (S.spot - c.z) * Math.min(1, dt * 7);
          c.x += c.vx * dt * Math.max(0, 0.4 - (S.ft || 0));
        }
      }
      if (S.toss && S.ct - S.toss.t0 > 2) S.toss = null;
      this.look(S);
    },
    // behind the ball, and never in a hurry to leave it
    look(S, now) {
      if (!now && S.phase === "live") guide(S);
      const c = S.ph === "run" || S.q != null ? S.car : null,
        b = S.b;
      let x = 0,
        z,
        C;
      if (S.flip) {
        if (S.ph === "run" || (S.q != null && S.car)) {
          C = camAt(S, 11.5, 0.74);
          z = -Math.max(S.me.z, S.car.z + 1) - C[0];
          x = -(S.me.x * 0.6 + S.car.x * 0.4);
        } else {
          let far = 12;
          for (const m of S.rc || []) if (m.z > far) far = m.z;
          // close enough to see the tackle's hands when that is the fight, wide enough for every route when it is not
          C = S.def === "blitz" && S.ph === "pass" ? camAt(S, 12.5, 0.74) : camAt(S, 18.5, 0.82);
          if (S.def === "blitz" && S.ph === "pass") far = 6;
          // out on the island the picture leans his way, so he is never at the edge of it
          if (S.def === "cover") x = -S.me.x * 0.28;
          z = -Math.min(far, S.g + 9) - C[0];
        }
      } else if (c || S.ret) {
        const r = c || S.car;
        C = camAt(S, 11.5, 0.69);
        z = r.z - C[0];
        x = r.x * 0.85;
      } else {
        // it stands still from the snap until somebody has the ball: a moving picture cannot be aimed at
        C = camAt(S, 18, S.W < S.H ? 0.95 : 0.84, -6.4);
        z = -C[0];
        if (b && b.pz > 34) z += b.pz - 34;
      }
      if (now) {
        S.cz = z;
        S.cx = x;
        S.ch = S.ch_ = C[1];
        return;
      }
      const k = 1 - Math.exp(-(S.dt || 0.016) * (S.calm ? 9 : 5.5));
      S.cz += (z - S.cz) * k;
      S.cx += (x - S.cx) * k;
      S.ch = S.ch_ = S.ch + (C[1] - S.ch) * k;
    },
    /* hands */
    spot(S, X, Y) {
      const d = (S.F * S.ch) / Math.max(24, Y - S.hor),
        x = ((X - S.W / 2) * d) / S.F + S.cx,
        z = S.cz + d;
      return S.flip ? [-x, -z] : [x, z];
    },
    tap(S, X, Y) {
      S.td = [X, Y, S.ct];
      S.fl = [X, Y, S.ct];
      const P = S.P;
      if (S.flip) {
        // a second finger hits while the first one runs
        if (S.org && S.L && hy(X - S.L[0], Y - S.L[1]) > 90 && hy(S.jx, S.jz) > 0.2) S.duo = 1;
        else S.org = [X, Y];
        return this.act(S);
      }
      if (S.ph === "wait") return S.t > 0.35 && P.go(S);
      if (P.tap && P.tap(S)) return;
      if (S.ph === "air") return this.grab(S);
      if (S.ph === "pass") {
        if (P.one && !S.pa_) return throwTo(S, P === BOOK.screen ? S.rb : P.to(S));
        const r = this.who(S, X, Y);
        // press a man and he is yours: slide to lead him, let go to throw
        if (r) S.aim = { r, x0: X, y0: Y, nx: 0, nz: 0, off: 0, a: S.ct };
        else this.drag(S, X, Y);
        return;
      }
      if (S.ph !== "run") return;
      if (IN.pc) return cutTo(S, X > sideX(S, S.car) ? 1 : -1);
      if (S.org && S.L && Math.abs(X - S.L[0]) > 90 && Math.abs(S.sx) > 0.2) S.duo = 1;
      else S.org = [X, Y];
      if (stiff(S)) S.td = null;
    },
    // a tap while the ball is up. Early costs nothing, on time is worth a lot.
    grab(S) {
      const e = S.b.t0 + S.b.T - S.t;
      if (S.b.tq || S.b.early > 1) return;
      if (e < 0.2) S.b.tq = 2;
      else if (e < 0.42) S.b.tq = 1;
      else S.b.early = (S.b.early || 0) + 1;
      if (S.b.tq) S.b.tt = S.ct;
    },
    who(S, X, Y) {
      const q = S.pa_ || S.qb,
        qy = pt(S, q.x, q.z)[1];
      let b = null,
        bd = 1e9;
      for (const r of S.rc || []) {
        if (r.wait > 0 || !r.rt) continue;
        const [x, y, k] = pt(S, r.x, r.z),
          dx = Math.abs(x - X),
          dy = y - manH(S, k) * 0.5 - Y,
          // pressing below him counts, so the thumb never has to cover him
          d = dx + Math.abs(dy) * (dy < 0 ? 0.5 : 0.8);
        if (d < bd) {
          bd = d;
          b = r;
        }
      }
      return Y < qy - 18 || bd < 40 ? b : null;
    },
    drag(S, X, Y) {
      S.L = [X, Y];
      if (S.flip) {
        if (IN.pc) return;
        // a stick under the thumb, wherever the thumb went down
        const p = S.org || (S.org = [X, Y]),
          dx = X - p[0],
          dy = Y - p[1],
          L_ = hy(dx, dy),
          v = L_ < 8 ? 0 : Math.min(1, (L_ - 4) / 46) / L_;
        S.jx = -dx * v;
        S.jz = dy * v;
        if (L_ > 62) S.org = [X - (dx / L_) * 62, Y - (dy / L_) * 62];
        return;
      }
      if (S.ph === "pass") {
        const a = S.aim;
        if (a) {
          const dx = X - a.x0,
            dy = Y - a.y0,
            L_ = hy(dx, dy);
          a.off = L_ > 110 ? 1 : 0;
          const u = L_ < 12 ? 0 : Math.min(4, (L_ - 12) / 14) / L_;
          a.nx = dx * u;
          a.nz = -dy * u;
          return;
        }
        if (S.fl && S.ct - S.fl[2] < 0.2 && S.fl[1] - Y > 60) return this.tuck(S);
        const p = this.spot(S, X, Y);
        S.slide = [cl(p[0], -HW + 1, HW - 1), p[1]];
        return;
      }
      const c = S.car;
      if (!c || S.ph !== "run") return;
      if (IN.pc) return;
      const f = S.fl;
      if (!f || S.ct - f[2] > 0.09) S.fl = [X, Y, S.ct];
      else if (Math.abs(X - f[0]) > 42 && S.cool <= 0) {
        cutTo(S, X > f[0] ? 1 : -1);
        S.fl = [X, Y, S.ct];
        // the thumb may come back to rest without steering
        S.fol = S.ct + 0.25;
        S.td = null;
      }
      if (S.ct < S.fol || !S.org) S.org = [X, Y];
      const dx = X - S.org[0],
        a = Math.abs(dx);
      S.sx = a < 8 ? 0 : Math.sign(dx) * Math.min(1, (a - 4) / 56);
      if (a > 72) S.org[0] = X - Math.sign(dx) * 72;
    },
    up(S) {
      const a = S.aim;
      if (a) {
        S.aim = null;
        if (S.ph === "pass" && !a.off) throwTo(S, a.r, a.nx, a.nz);
        return;
      }
      if (S.duo) return void (S.duo = 0);
      if (IN.pc) return void (S.slide = null);
      if (S.flip) {
        S.jx = S.jz = 0;
        S.org = null;
        return;
      }
      if (S.td && S.ph === "run" && S.ct - S.td[2] < 0.22) stiff(S);
      S.slide = null;
      S.td = null;
      S.org = null;
      S.sx = 0;
    },
    // Space, or a tap, on defense
    act(S) {
      const m = S.me;
      if (S.def === "blitz" && S.t < 0.4) {
        if (!S.gas) {
          S.gas = S.t + 1;
          S.pop = "Great jump";
        }
        return;
      }
      if (S.t < 0.2 || m.st === "down" || m.st === "lunge") return;
      if (S.ph === "air") {
        if (S.leap == null) {
          S.leap = S.t;
          m.air = m.airT = 0.45;
          sfx("cut");
        }
        return;
      }
      const c = S.car || (S.def === "cover" ? null : S.pa_ || S.qb);
      if (!c || m.st === "blk" || S.ct - (S.hitc || -9) < 0.3) return;
      const g = gapTo(m, c);
      // still running there: nothing happens, nothing is lost
      if (g > HIT + 0.4) return;
      S.hitc = S.ct;
      const x = c.x + c.vx * 0.2 - m.x,
        z = c.z + c.vz * 0.2 - m.z,
        L_ = hy(x, z) || 1;
      m.vx = (x / L_) * 11;
      m.vz = (z / L_) * 11;
      m.sd = m.x - c.x;
      m.sz = m.z - c.z;
      m.st = "lunge";
      m.t = 0.27;
      m.dodge = g > HIT ? 1 : 0;
      sfx("cut");
    },
    key(S, k) {
      const x = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0,
        y = k === "ArrowUp" ? 1 : k === "ArrowDown" ? -1 : 0;
      if (!x && !y) return;
      if (x) S.mv[0] = x;
      if (y) S.mv[1] = y;
      if (S.flip) {
        // the screen is turned around, so left is right
        S.jx = -S.mv[0];
        S.jz = -S.mv[1];
        return;
      }
      if (x) S.dir = x;
      if (S.ph !== "run") return;
      if (y > 0) burst_(S);
      if (y < 0) stiff(S);
    },
    keyup(S, k) {
      if (/Left|Right/.test(k)) {
        if (S.mv[0] !== (/Left/.test(k) ? -1 : 1)) return;
        S.mv[0] = S.dir = 0;
      } else if (S.mv[1] === (/Up/.test(k) ? 1 : -1)) S.mv[1] = 0;
      if (S.flip) {
        S.jx = -S.mv[0];
        S.jz = -S.mv[1];
      }
    },
    bar: (S) => null,
    fin: (S) => (S.end === "td" ? 1.6 : S.end === "I" ? 1.2 : S.end === "N" ? 0.9 : 0.75),
    bot: (S, sk) => BOT(S, sk),
  };

  // The camera is low, so a yard downfield looks much shorter than a yard across. He runs the way you point on the screen.
  function onGrass(S, m, x, z, L_) {
    // around the edge he turns the corner by himself, so there the push stays as it is
    if (!L_ || (S.def === "blitz" && S.ph === "pass")) return [x, z];
    const p = at(S, m.x - 0.5, m.z),
      q = at(S, m.x + 0.5, m.z),
      u = at(S, m.x, m.z - 0.5),
      v = at(S, m.x, m.z + 0.5),
      zz = z / cl(Math.abs(v[1] - u[1]) / (Math.abs(q[0] - p[0]) || 1), 0.35, 1),
      l = hy(x, zz) / L_;
    return [x / l, zz / l];
  }
  // Keys only know eight directions. The true one is the one toward the meeting point, up to half a step to either side.
  function near8(x, z, px, pz) {
    const t = cl(Math.atan2(x * pz - z * px, x * px + z * pz), -9, 9);
    if (Math.abs(t) > 0.9) return [x, z];
    const a = cl(t, -0.39, 0.39),
      c = Math.cos(a),
      s = Math.sin(a);
    return [x * c - z * s, x * s + z * c];
  }

  const DSET = {
    base(S, play) {
      S.play = play;
      S.P = BOOK[play];
      S.goal = 100 - S.g;
      S.los = 0;
      S.fd = S.ds < S.g ? -S.ds : null;
      lineUp(S);
    },
    ready(S, m) {
      S.me = m;
      m.st = "me";
      m.m = null;
    },
    hit(S) {
      this.base(S, S.vr || "zone");
      S.me = S.lb[0];
      FIELD.kick(S);
      // the nearest man to where the play is going, and nobody has been told to block him first
      const h = S.lane ? S.lane.x : 0,
        m = S.lb.reduce((x, y) => (Math.abs(y.x - h) < Math.abs(x.x - h) ? y : x));
      this.ready(S, m);
      S.of.forEach((b) => b.job === m && (b.job = null));
      m.open = 0;
      // everybody else has his hands full for a while
      S.lb.forEach((d) => d !== m && (d.wake += 0.6));
      S.sf.forEach((d) => (d.wake = Math.max(d.wake, 1.2)));
      // he smells the sweep and cheats a step outside
      if (S.vr === "sweep") m.x = m.x0 = m.x + Math.sign(h) * (IN.pc ? 2.3 : 1.9);
      // on a draw the center has nothing else to do
      if (S.vr === "draw") S.ol[2].job = m;
      S.hint = "Get to the runner";
    },
    blitz(S) {
      this.base(S, S.vr || "pa");
      const i = S.dirn > 0 ? 3 : 0,
        m = S.dl[i];
      S.me = m;
      FIELD.kick(S);
      S.me = m;
      m.sp = Math.max(6.1, m.sp + 0.8);
      // around the corner: the tackle has to come and get you
      const T_ = m.by;
      shed(m);
      this.ready(S, m);
      m.x = m.x0 = S.dirn * 7;
      m.z = 0.6;
      if (T_) {
        T_.job = m;
        T_.path = [[S.dirn * 5.2, -2.6]];
      }
      S.tt = lv(S, 3.1, 2.7, 2.4);
      // some of them see you coming, some of them never do
      S.feel = hsh(S.seed, 37) < lv(S, 0.3, 0.45, 0.65) ? 1 : 0;
      S.can = 0.95;
      S.dl.forEach((d) => d !== m && (d.hold += 1.6));
      S.hint = "Around the tackle";
    },
    cover(S) {
      this.base(S, S.vr || "seam");
      const i = hsh(S.seed, 33) < 0.5 ? 0 : 1,
        m = S.cb[i],
        r = S.wr[i];
      S.me = m;
      S.P.set(S);
      S.qb.has = 1;
      S.ph = "pass";
      const a = ["post", "corner", "out", "dig", "curl", "slant", "fade"].filter((k) => S.g > 14 || !/post|corner/.test(k)),
        k = a[Math.floor(hsh(S.seed, 34) * a.length)];
      goOut(S, r, k);
      S.rk = k;
      S.tgt = r;
      this.ready(S, m);
      m.x = r.x * 0.94;
      m.z = Math.min(4.2, S.g + 4);
      m.sp += 0.35;
      S.dl.forEach((d) => (d.hold += 1.2));
      S.tt = { slant: 1.25, curl: 1.75, out: 1.7, dig: 2, post: 2.5, corner: 2.5, fade: 2.4 }[k] + hsh(S.seed, 35) * 0.3;
      S.can = 0.6;
      S.hint = "Stay on his hip";
    },
    spy(S) {
      this.base(S, "scram");
      S.me = S.lb[0];
      FIELD.kick(S);
      this.ready(S, S.lb[0]);
      S.lb[0].sp += 0.55;
      const q = S.qb;
      q.dance = 1.1 + hsh(S.seed, 36) * 1.4;
      q.pow = (q.pow || 0) + lv(S, 0, 0.2, 0.4);
      q.sp = Math.max(q.sp, 6.7);
      S.dl.forEach((d, i) => {
        d.hold = 3.4;
        d.px = [-1, -0.4, 0.4, 1][i];
        d.pz = -0.5;
      });
      S.lb.slice(1).forEach((d) => (d.wake = q.dance + 0.25));
      [...S.cb, ...S.sf].forEach((d) => (d.wake = q.dance + 0.2));
      S.sf.forEach((d) => (d.open = 1));
      S.ol[2].job = S.lb[0];
      S.ol[2].late = 0.4;
      S.hint = "Mirror him";
    },
    strip(S) {
      this.base(S, "zone");
      S.P = BOOK.open;
      const n = S.dirn,
        rec = S.call !== "run",
        c = rec ? S.wr[n > 0 ? 1 : 0] : S.rb,
        m = S.sf[n > 0 ? 1 : 0];
      const z = Math.min(rec ? 5 : 3.4, S.g * 0.35);
      S.ph = "run";
      S.ran = 1;
      S.caught = rec ? 1 : 0;
      c.x = n * 3.2;
      c.z = z;
      c.en = 0.86;
      c.tx = c.x;
      S.qb.st = "done";
      carry(S, c);
      c.pow = lv(S, 0.2, 0.4, 0.42);
      c.sp += lv(S, -0.4, -0.15, 0.05);
      c.dod = hsh(S.seed, 45) < lv(S, 0, 0.2, 0.7) ? 1 : 0;
      S.arm = hsh(S.seed, 38) < 0.5 ? -1 : 1;
      this.ready(S, m);
      m.x = -n * (2.6 + hsh(S.seed, 39) * 2.4);
      m.z = z + 3 + hsh(S.seed, 40) * 2.4;
      m.sp += 0.75;
      S.dl.forEach((d, i) => lock(S.ol[i > 1 ? i + 1 : i], d, 4, (i - 1.5) * 0.4, 0.2));
      S.lb.forEach((d, i) => {
        d.x = [n * -1, -6, 7][i];
        d.z = z - 2.4 - i;
        d.wake = 0.2;
        d.sp -= 0.5;
      });
      S.cb.forEach((d, i) => {
        d.wake = 1.4;
        S.wr[i].job = d;
        d.z = z + 5;
        S.wr[i].z = z + 3.6;
      });
      const o = S.sf[n > 0 ? 0 : 1];
      o.x = 0;
      o.z = Math.min(S.g + 4, z + 24);
      o.wake = 0.9;
      S.te.z = z + 2.5;
      S.te.x = c.x - n * 1;
      S.te.st = "done";
      S.te.job = o;
      S.df.forEach((d) => d.st === "set" && (d.st = "go"));
      S.hint = "Come from the side of the ball";
    },
  };
  BOOK.open = { n: "Open field", f: "run", set() {} };

  /* bringing a kick back */
  const RET = {
    set(S) {
      S.P = BOOK.open;
      S.goal = S.g;
      S.los = null;
      S.fd = null;
      lineUp(S);
      const r = S.rb,
        ko = S.ko;
      r.x = (hsh(S.seed, 41) - 0.5) * 8;
      r.z = 0;
      S.ph = "run";
      S.ran = 1;
      carry(S, r);
      r.en = 0.25;
      r.has = 1;
      S.air0 = 0.5;
      S.ball0 = 0;
      S.qb.has = 0;
      // coverage across the whole field: six in front, three behind them, two at the back, so there is no free run around the edge
      const z1 = ko ? 17 : 8.5,
        W1 = [-20, -12, -4.2, 4.2, 12, 20],
        h = (hsh(S.seed, 42) < 0.5 ? -1 : 1) * (hsh(S.seed, 43) < 0.4 ? 0 : 8);
      S.df.forEach((d, i) => {
        d.st = "go";
        d.rd = 0;
        d.wake = 0;
        d.sp = Math.max(d.sp, 6) + (i < 4 ? 0.9 : 0);
        if (i < 6) {
          d.x = W1[i] + (hsh(S.seed, 50 + i) - 0.5) * 2;
          d.z = z1 + (hsh(S.seed, 60 + i) - 0.5) * 3;
        } else if (i < 9) {
          d.x = [-13, 0, 13][i - 6] + (hsh(S.seed, 50 + i) - 0.5) * 4;
          d.z = z1 + (ko ? 13 : 9) + hsh(S.seed, 60 + i) * 4;
        } else {
          d.x = (i - 9.5) * 15;
          d.z = z1 + (ko ? 23 : 17) + (i - 9) * 5;
        }
      });
      // eight blockers, not enough for everybody, and a lane between the middle ones
      const f = lv(S, 0, 1, 2),
        gone = Math.floor(hsh(S.seed, 44) * 6);
      [...S.ol, S.qb, S.te, ...S.wr].forEach((b, i) => {
        const d = S.df[i];
        b.st = "done";
        b.sp = Math.max(b.sp, 6);
        b.job = i === gone ? null : i < 9 - f ? d : null;
        b.x = d ? d.x * 0.85 : 0;
        b.z = Math.max(4, (d ? d.z : 10) - (i < 6 ? 6 : 8));
        b.n = nums(null, i + 20);
      });
      S.hole = h;
      S.lane = { x: h, w: 1.8, z0: 3, z1: z1 + 4, t1: ko ? 3 : 2.2 };
      S.hint = "Follow the gold lane";
    },
  };

  /* A stand-in player for tests. sk 0 to 1: how late he sees things and how often he gets one wrong. He knows only what is on the screen. */
  function BOT(S, sk) {
    if (S.q != null) return;
    const B = S.bq || (S.bq = { q: [], lane: 0, late: 0.04 + (1 - sk) * 0.44, bad: (1 - sk) * 0.34 }),
      then = (f, k = 1) => B.q.push([S.t + B.late * k * (0.85 + R() * 0.3), f]);
    for (let i = 0; i < B.q.length; i++)
      if (S.t >= B.q[i][0]) {
        const f = B.q.splice(i--, 1)[0][1];
        f();
        if (S.q != null) return;
      }
    if (S.chg && !S.fired && (S.car === S.me || S.flip) && S.ph === "run" && S.t > 0.9 && R() < 0.02) power(S);
    if (S.flip) return BOTD(S, sk, B, then);
    if (S.ph === "wait" && !B.w && (S.P === BOOK.fake ? S.t > 0.9 : near2(S) < 3.4)) {
      B.w = 1;
      then(() => S.ph === "wait" && S.P.go(S));
    }
    if (S.ph === "mesh" && !B.w && (S.lb.some((d) => gapTo(d, S.rb) < 4) || S.rb.z > -2)) {
      B.w = 1;
      then(() => S.P.tap(S));
    }
    if (S.P === BOOK.option && !S.pitch && !B.w && S.t > S.tk_ + 0.1) {
      B.w = 1;
      if ((S.takes === "qb") !== R() < B.bad * 0.6) then(() => S.ph === "run" && S.P.tap(S));
    }
    if (S.ph === "pass") {
      if (S.P.one && !S.pa_) {
        if (!B.w && (S.P === BOOK.dpass ? S.t > 0.4 : near2(S) < 3.4)) {
          B.w = 1;
          then(() => throwTo(S, S.P === BOOK.screen ? S.rb : S.pas2));
        }
        return;
      }
      if (S.t < S.can || S.t < (B.pt || 0)) return;
      B.pt = S.t + 0.07;
      let b = null,
        v = near2(S) < 2.4 ? 0.7 : 1.15;
      for (const r of S.rc) {
        const k = room_(S, r);
        if (k > 1.1) r.gs = r.gs || S.t;
        else r.gs = 0;
        const w = k + Math.min(0.6, r.z * 0.025);
        if (k > (near2(S) < 2.4 ? 0.7 : 1.1) && r.z > 0 && w > v && (r.gs || near2(S) < 2.4)) {
          v = w;
          b = r;
        }
      }
      if (b && !B.th) {
        B.th = 1;
        if (R() < B.bad * 0.7) b = S.rc[Math.floor(R() * S.rc.length)];
        then(() => {
          B.th = 0;
          throwTo(S, b);
        });
      } else if (!b && near2(S) < 2.2 && !B.tk) {
        B.tk = 1;
        const go = R() < 0.5;
        then(() => S.ph === "pass" && (go ? FIELD.tuck(S) : ditch(S)), 0.6);
      }
      return;
    }
    if (S.ph !== "run" || S.car !== S.me) return;
    if (S.t > B.lane) {
      B.lane = S.t + 0.12;
      const c = S.car,
        me = { x: c.x, z: c.z, aim: S.t < 1.1 && S.hole && !c.wide ? S.hole : null, bt: 0, dod: 0, vx: c.vx },
        w = c.wide;
      brain({ ...S, me: null }, me, 0.01);
      if (w == null) then(() => S.ph === "run" && (S.sx = cl((me.tx - c.x) / 1.6, -1, 1)), 0.8);
    }
    for (const d of S.df)
      if (d.warn && S.t - d.warn < 0.05 && !(d.bs > S.t - 0.8) && d.st !== "blk" && d.st !== "down") {
        d.bs = S.t;
        if (R() < B.bad) continue;
        const c = S.car;
        let s = d.x > c.x ? -1 : 1;
        // not into the next man, not into the bench
        const at_ = (q) => S.df.reduce((a, e) => a + (e !== d && e.st !== "down" && Math.abs(e.x - (c.x + q * 2.6)) < 1.6 && e.z - c.z > -0.5 && e.z - c.z < 4.5 ? 1 : 0), 0) + (Math.abs(c.x + q * 2.6) > HW - 1 ? 3 : 0) + (S.jh.length > 1 && S.jh[S.jh.length - 1] === q && S.jh[S.jh.length - 2] === q ? 0.8 * sk : 0);
        if (at_(s) > at_(-s)) s = -s;
        if (R() < B.bad * 0.5) s = -s;
        then(() => S.ph === "run" && cutTo(S, s), 0.9);
      }
  }
  function BOTD(S, sk, B, then) {
    const m = S.me;
    if (S.t < B.lane) return;
    B.lane = S.t + 0.06;
    let x, z;
    const c = S.car;
    if (S.ph === "air") {
      x = S.b.px;
      z = S.b.pz;
      if (S.leap == null && !B.lp && S.b.t0 + S.b.T - S.t < 0.3 + B.late) {
        B.lp = 1;
        const w = Math.max(0, S.b.t0 + S.b.T - S.t - 0.2) / Math.max(0.05, B.late);
        then(() => S.ph === "air" && FIELD.act(S), Math.min(1.2, w) + (R() - 0.5) * (1 - sk));
      }
    } else if (c && S.ph === "run") {
      const D = gapTo(m, c),
        T_ = Math.min(1, D / 13);
      x = c.x + c.vx * T_ * (0.6 + sk * 0.4);
      z = c.z + c.vz * T_ * 1.1 + (S.def === "strip" ? 0 : 0.5);
      if (S.def === "strip" && m.z < c.z + 2.5) x += S.arm * 0.9;
      if (S.qb === c && c.dance > S.t) {
        x = c.x + c.vx * 0.2;
        z = 2.6;
      }
      if (D < 1.9 + (1 - sk) * 0.9 && !B.h && m.st === "me") {
        B.h = 1;
        then(() => {
          B.h = 0;
          if (S.ph === "run") FIELD.act(S);
        }, 0.55);
      }
    } else if (S.def === "cover") {
      x = S.tgt.x * 0.97;
      z = Math.max(S.tgt.z + (S.tgt.z < 6 ? 1.6 : 0.6), 3.8);
    } else if (S.def === "blitz") {
      x = S.qb.x;
      z = S.qb.z;
    } else {
      x = m.x;
      z = m.z;
    }
    then(() => {
      const a = hy(x - m.x, z - m.z);
      S.jx = a < 0.3 ? 0 : (x - m.x) / a;
      S.jz = a < 0.3 ? 0 : (z - m.z) / a;
    }, 0.9);
  }

  /* ---------- drawing a snap ---------- */
  const glows = new Map();
  // a soft round light, painted once per color
  function glow(c, X, Y, r, col, a = 1, flat = 1) {
    let g = glows.get(col);
    if (!g) {
      g = document.createElement("canvas");
      g.width = g.height = 64;
      const x = g.getContext("2d"),
        q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, col);
      q.addColorStop(0.45, col + "66");
      q.addColorStop(1, col + "00");
      x.fillStyle = q;
      x.fillRect(0, 0, 64, 64);
      glows.set(col, g);
    }
    c.globalAlpha = a;
    c.drawImage(g, X - r, Y - r * flat, r * 2, r * 2 * flat);
    c.globalAlpha = 1;
  }
  const decals = new Map();
  // the mark of a power, painted from its svg once
  function decal(k) {
    let d = decals.get(k);
    if (d) return d;
    d = document.createElement("canvas");
    d.width = d.height = 96;
    const c = d.getContext("2d"),
      i = ICON[k];
    c.scale(2, 2);
    c.fillStyle = "rgba(16,22,30,.82)";
    c.beginPath();
    c.arc(24, 24, 23, 0, TAU);
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = i[0];
    c.stroke();
    c.lineCap = c.lineJoin = "round";
    c.translate(5, 5);
    c.scale(0.79, 0.79);
    if (i[1]) {
      c.fillStyle = "#f3efe4";
      c.fill(new Path2D(i[1]));
    }
    if (i[2]) {
      c.lineWidth = 3;
      c.strokeStyle = i[0];
      c.stroke(new Path2D(i[2]));
    }
    decals.set(k, d);
    return d;
  }
  // grass and chalk thrown up by a hit
  function turfUp(S, x, z, n, v = 220) {
    const [X, Y] = pt(S, x, z, 0.4);
    if (Y > S.H + 60 || Y < 0) return;
    burst(S, X, Y, n, ["#d9dfcb", "#7f9464", "#f4f4ee", "#4d6a3a"], v);
  }
  function mark(S, c, x, z, r, col, lw, v = 1) {
    const [X, Y, k] = pt(S, x, z);
    if (Y > S.H + 40) return;
    c.save();
    c.translate(X, Y);
    c.scale(1, flatOf(S, k));
    r = Math.max(r, 15 / k);
    c.lineWidth = lw + 3;
    c.strokeStyle = "rgba(8,14,10,.4)";
    c.beginPath();
    c.arc(0, 0, r * k, 0, TAU);
    c.stroke();
    c.lineWidth = lw;
    c.strokeStyle = col;
    c.beginPath();
    c.arc(0, 0, r * k, -Math.PI / 2, -Math.PI / 2 + TAU * v);
    c.stroke();
    c.restore();
  }
  // How each man looks right now.
  function body(S, c, m) {
    const [X, Y, k] = pt(S, m.x, m.z);
    if (k <= 0 || k > 90 || Y > S.H + 260 || Y < S.hor) return;
    const h = manH(S, k) * (m.ps === 4 || m.ps === 5 ? 1.03 : m.ps === 1 || m.ps === 2 ? 0.98 : 1),
      K = m.s ? S.kit.def : S.kit.off,
      fin = S.q != null,
      ft = S.ft || 0,
      vz = S.flip ? -m.vz : m.vz,
      vx = S.flip ? -m.vx : m.vx,
      v = hy(vx, vz),
      home = (m.s === 0) !== !!S.flip,
      me = m === S.me && !fin;
    if (v > 1.6 && Math.abs(vz) > 0.8) m.bk = vz > 0 ? 1 : 0;
    const b = m.st === "blk" || m.bk == null || v < 0.7 ? (home ? 1 : 0) : m.bk;
    m.ph = (m.ph || m.i) + v * (S.dt || 0) * 2.1;
    let p = "run",
      o = { k: K, n: m.n, sk: m.sk, b, a: m.ph, look: 0 };
    const still = S.t < 0.04 || S.phase === "ready" || S.phase === "set";
    if (still && !S.ret) p = m === S.qb && !S.pa_ ? "qb" : m.ps === 1 ? "set" : "set";
    else if (m.st === "down") p = m.dv && ft < 0.3 ? "dive" : "down";
    else if (m.st === "blk") p = "block";
    else if (m.st === "lunge") p = "dive";
    else if (m.st === "ice") p = "set";
    else if (S.res && S.res.td && m === S.car && ft > 0.75) p = "cheer";
    else if (S.ph === "air" && S.b.to === m && S.b.t0 + S.b.T - S.t < 0.24) p = "reach";
    else if (m.st === "threw" && S.t - m.t0 < 0.45) {
      p = "throw";
      o.v = cl((S.t - m.t0) * 7, 0.2, 1);
    } else if (m.has && m.st !== "car" && (S.ph === "pass" || S.ph === "wait")) {
      p = S.t < S.turned ? "carry" : S.P === BOOK.statue ? "throw" : "qb";
      if (S.t < S.turned) o.b = 0;
      if (p === "throw") o.v = 0.2;
    } else if (S.ret && m === S.car && S.t < S.air0) p = "reach";
    else if (m.has) p = "carry";
    else if (v < 0.7) p = "stand";
    if (p === "dive" || p === "down") o.d = m.dd || (m.dd = vx < 0 ? -1 : 1);
    else m.dd = 0;
    o.p = p;
    o.ball = m.has && !S.toss && p !== "down" && !(S.ret && S.t < S.air0 * 0.8) && !(m === S.car && S.res && /N|F/.test(S.res.t));
    if (p === "run" || p === "carry") o.lean = cl(vx * 0.03, -0.26, 0.26);
    if (m === S.car && S.jt > 0) o.lean = (S.flip ? -1 : 1) * S.jd * 0.38;
    let up = 0;
    if (m.air > 0 && m.airT) up = Math.sin((1 - m.air / m.airT) * Math.PI) * (m === S.me && S.flip ? 34 : 62);
    if (up) o.up = up;
    // powers: light on the ground, speed behind him, never a costume
    const lit = m === S.fxm && S.ct - S.fxt < 4 ? cl(1 - (S.ct - S.fxt - 2.6) / 1.4, 0, 1) : 0,
      col = S.fxk && ICON[S.fxk] ? ICON[S.fxk][0] : "#ffffff";
    if (lit > 0) glow(c, X, Y - h * 0.08, h * 0.95, col, 0.6 * lit, 0.42);
    if (me) {
      c.save();
      c.translate(X, Y);
      c.scale(1, flatOf(S, k));
      c.lineWidth = Math.max(3.5, k * 0.13);
      c.strokeStyle = "rgba(255,255,255,.92)";
      c.beginPath();
      c.arc(0, 0, Math.max(16, k * 0.95), 0, TAU);
      c.stroke();
      c.restore();
    }
    if (m === S.car && !S.calm && v > 5.4 && (lit > 0 || (m === S.me && v > 7.4)) && p === "carry") {
      // where he just was
      const n = lit > 0 ? 4 : 2;
      for (let i = n; i > 0; i--) {
        c.globalAlpha = (lit > 0 ? 0.24 : 0.12) * (1 - i / (n + 1));
        man(c, X - vx * i * 0.03 * k, Y + vz * i * 0.03 * k * 0.5, h, { k: K, b, p, a: m.ph - i * 0.35, ns: 1, n: m.n });
      }
      c.globalAlpha = 1;
    }
    if (m.gh > 0) c.globalAlpha = 0.55;
    if (m.st === "lunge" && m.met && !S.calm) {
      c.globalAlpha = 0.5;
      c.strokeStyle = ICON.meteor[0];
      c.lineCap = "round";
      for (let i = -1; i < 2; i++) {
        c.lineWidth = k * (0.24 - Math.abs(i) * 0.08);
        c.beginPath();
        c.moveTo(X + i * k * 0.4, Y - h * 0.4);
        c.lineTo(X + i * k * 0.4 - vx * k * 0.09, Y - h * 0.4 + vz * k * 0.05);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    man(c, X, Y, h, o);
    c.globalAlpha = 1;
    if (m.st === "ice" || (m.quake > S.t && m.cold)) {
      glow(c, X, Y - h * 0.45, h * 0.62, "#bfe6ff", 0.55, 1.1);
      glow(c, X, Y, h * 0.6, "#e8f7ff", 0.8, 0.36);
    }
    return [X, Y, k, h];
  }
  // Defense: your man wears his name, whoever has the ball wears the ball. Nothing is drawn over either.
  function youTag(S, c) {
    const [X, Y, k] = pt(S, S.me.x, S.me.z),
      z = cl(k * 0.62, 13, 18),
      y = Y - manH(S, k) - 9 - (S.calm ? 0 : Math.abs(Math.sin(S.ct * 5)) * 3);
    c.font = font(z, 800);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = c.measureText("YOU").width + 14,
      h = z + 7;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(X - w / 2, y - h);
    c.lineTo(X + w / 2, y - h);
    c.lineTo(X + w / 2, y);
    c.lineTo(X + 6, y);
    c.lineTo(X, y + 7);
    c.lineTo(X - 6, y);
    c.lineTo(X - w / 2, y);
    c.closePath();
    c.lineWidth = 5;
    c.strokeStyle = "#0c120d";
    c.stroke();
    c.fillStyle = "#35e06a";
    c.fill();
    c.fillStyle = "#0c120d";
    c.fillText("YOU", X, y - h / 2 + 1);
  }
  function ballTag(S, c, q) {
    const [X, Y, k] = pt(S, q.x, q.z),
      r = cl(k * 0.7, 13, 19),
      y = Y - manH(S, k) - r - 8;
    c.beginPath();
    c.arc(X, y, r, 0, TAU);
    c.moveTo(X - 6, y + r - 1);
    c.lineTo(X, y + r + 7);
    c.lineTo(X + 6, y + r - 1);
    c.lineWidth = 5;
    c.strokeStyle = "#0c120d";
    c.stroke();
    c.fillStyle = "#ffd21f";
    c.fill();
    pig(c, X, y, r * 0.62, 0.3);
  }
  const depthOf = (S, m) => (S.flip ? -m.z : m.z);
  // Under every receiver: a full green ring is open, a broken yellow one is a fight, a red cross is a gift to the other team.
  const RING = ["#ff4b3a", "#ffd21f", "#35e06a"];
  function ring_(S, c, r, on) {
    const [X, Y, k] = pt(S, r.x, r.z),
      v = Math.max(0, says(S, r)),
      R_ = Math.max(18, k * 1.7) * (on ? 1.25 : 1);
    if (!on && !v && S.t < 0.9) return;
    c.save();
    c.translate(X, Y);
    c.scale(1, flatOf(S, k));
    c.lineCap = "butt";
    if (v === 1) c.setLineDash([R_ * 0.62, R_ * 0.42]);
    [[(v ? 5 : 3) + 3, "rgba(8,14,10,.55)"], [v === 2 ? 6 : v ? 5 : 3, RING[v]]].forEach(([w, col]) => {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      c.arc(0, 0, R_, 0, TAU);
      if (!v) {
        const q = R_ * 0.5;
        c.moveTo(-q, -q);
        c.lineTo(q, q);
        c.moveTo(q, -q);
        c.lineTo(-q, q);
      }
      c.stroke();
    });
    c.restore();
  }
  // the throw you are about to make: a dotted arc and the spot it comes down on
  function aim_(S, c) {
    const a = S.aim,
      f = S.pa_ || S.qb,
      p = aimAt(S, a.r, a.nx, a.nz),
      px = p[0],
      pz = p[1],
      v = a.off ? -1 : hy(a.nx, a.nz) > 0.3 ? klass(room_(S, a.r, a.nx, a.nz)) : says(S, a.r),
      col = v < 0 ? "#b9bec6" : RING[v],
      up = arcUp(hy(px - f.x, pz - f.z));
    for (let i = 1; i < 15; i++) {
      const u = i / 15,
        [X, Y] = pt(S, f.x + (px - f.x) * u, f.z + (pz - f.z) * u, 3.4 + 4 * up * u * (1 - u));
      c.fillStyle = "rgba(8,14,10,.5)";
      c.beginPath();
      c.arc(X, Y, 4.6, 0, TAU);
      c.fill();
      c.fillStyle = col;
      c.beginPath();
      c.arc(X, Y, 3.2, 0, TAU);
      c.fill();
    }
    mark(S, c, px, pz, 1.5, col, 5);
  }
  // Where it comes down, and a ring that closes on it. When they meet, tap.
  function land_(S, c) {
    const b = S.b,
      e = Math.max(0, b.t0 + b.T - S.t),
      [X, Y, k] = pt(S, b.px, b.pz),
      hot = e < 0.42,
      r0 = 19;
    c.save();
    c.translate(X, Y);
    c.scale(1, flatOf(S, k));
    c.fillStyle = b.tq ? "rgba(53,224,106,.5)" : hot ? "rgba(255,210,31,.5)" : "rgba(255,255,255,.22)";
    c.beginPath();
    c.arc(0, 0, r0, 0, TAU);
    c.fill();
    [[8, "rgba(8,14,10,.5)"], [5, b.tq ? "#35e06a" : hot ? "#ffd21f" : "#ffffff"]].forEach(([w, col]) => {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      c.arc(0, 0, r0, 0, TAU);
      c.stroke();
      if (b.tq) return;
      c.beginPath();
      c.arc(0, 0, r0 + Math.min(46, Math.max(0, e - 0.1) * 58), 0, TAU);
      c.stroke();
    });
    c.restore();
  }
  // Where the line is winning: three yards of warm grass, and it fades as the men there lose their grip.
  function strip_(S, c) {
    const q = S.lane,
      a = pt(S, q.x - q.w, q.z0),
      b = pt(S, q.x + q.w, q.z0),
      d = pt(S, q.x + q.w, q.z1),
      e = pt(S, q.x - q.w, q.z1),
      v = cl((q.t1 - S.t) / 0.35, 0, 1) * (S.phase === "live" ? 1 : 0.7);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.lineTo(d[0], d[1]);
    c.lineTo(e[0], e[1]);
    c.closePath();
    c.globalAlpha = 0.5 * v;
    c.fillStyle = "#ffc93c";
    c.fill();
    c.globalAlpha = v;
    c.lineWidth = 3;
    c.strokeStyle = "#ffe27a";
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(e[0], e[1]);
    c.moveTo(b[0], b[1]);
    c.lineTo(d[0], d[1]);
    c.stroke();
    c.globalAlpha = 1;
  }
  // A tackler about to go: solid red under him, and the red fills up until he leaves his feet.
  function red_(S, c, d) {
    const [X, Y, k] = pt(S, d.x, d.z);
    if (Y > S.H + 40) return;
    const r = Math.max(20, k * 1.45),
      u = d.st === "lunge" ? 1 : cl((S.t - (d.tl == null ? S.t : d.tl)) / TELL, 0, 1);
    c.save();
    c.translate(X, Y);
    c.scale(1, flatOf(S, k));
    c.fillStyle = "rgba(255,45,30,.4)";
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    c.fillStyle = "#ff3b2a";
    c.beginPath();
    c.arc(0, 0, r * u, 0, TAU);
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = "rgba(8,14,10,.55)";
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = "#ff3b2a";
    c.stroke();
    c.restore();
  }
  // The stiff arm: a full gold ring under the runner is ready, a part of one is on its way back.
  function arm_(S, c) {
    const [X, Y, k] = pt(S, S.car.x, S.car.z),
      r = Math.max(21, k * 1.3),
      v = S.stf == null ? 1 : S.stf;
    c.save();
    c.translate(X, Y);
    c.scale(1, flatOf(S, k));
    c.lineCap = "butt";
    [[v >= 1 ? 9 : 7, "rgba(8,14,10,.5)", 1], [v >= 1 ? 6 : 4, v >= 1 ? "#ffd21f" : "#bcd3ff", v]].forEach(([w, col, u]) => {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * u);
      c.stroke();
    });
    c.restore();
    // two dots: the jukes left in his legs
    if (S.leg != null)
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.arc(X - 7 + i * 14, Y + r * flatOf(S, k) + 9, 4.5, 0, TAU);
        c.fillStyle = S.leg >= i + 1 ? "#35e06a" : "rgba(8,14,10,.55)";
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = "rgba(8,14,10,.8)";
        c.stroke();
      }
  }
  // The first few runs and the first few defensive snaps say one thing at a time, when it matters, in one line.
  const LESSON = 6;
  function guide(S) {
    if (S.les == null) {
      const k = S.flip ? "ar_ld" : "ar_lr";
      S.les = S.wk ? 1 : (G[k] || 0) < LESSON ? 1 : 0;
      if (S.les && !S.wk) G[k] = (G[k] || 0) + 1;
    }
    // the play itself said something new
    if (S.hint !== S.hintG) S.hint0 = S.hint;
    if (S.new_ && S.ph === "pass" && !S.flip && S.q == null) {
      // the first throws: wait, see green, throw. The next two: what holding on does for you.
      const g = S.rc.some((r) => says(S, r) === 2);
      S.hint = S.aim ? (S.new_ > 2 ? (IN.pc ? "Drag to lead him, let go to throw" : "Slide to lead him, let go to throw") : "Let go to throw") : !g ? "Wait for a green ring" : S.new_ > 2 ? (IN.pc ? "Hold the button on him: time slows" : "Hold him: time slows down") : IN.pc ? "Green is open: click him" : "Green is open: press him";
      S.hintG = S.hint;
      return;
    }
    if (!S.les || S.q != null || S.t < (S.hintT || 0)) return;
    const c = S.car,
      m = S.me;
    let h = "";
    if (S.flip) {
      const q = c || (S.def === "cover" ? null : S.pa_ || S.qb);
      if (m.st === "blk") h = "Pull away from him";
      else if (S.ph === "air" && S.b) h = S.b.t0 + S.b.T - S.t < 0.5 ? "Tap now" : "Get to the ring";
      else if (S.def === "blitz" && S.t < 0.4) h = "Tap now: jump the snap";
      else if (q && m.st === "me" && gapTo(m, q) < HIT && (c || S.def === "blitz")) h = S.def === "strip" ? "Tap now: punch it out" : "Tap now: hit him";
      else if (c && S.def !== "strip") h = IN.pc ? "WASD: run to the ball" : "Slide: run to the ball";
    } else if (S.ph === "run" && c === m) {
      let red = 0,
        near = 0;
      for (const d of S.df) {
        if (d.st === "down" || d.st === "blk") continue;
        if (d.tl != null && !d.shook && d.z > c.z - 1.5) red = 1;
        if (gapTo(d, c) < ARM && d.z > c.z - 1.4) near = 1;
      }
      if (near && S.stf >= 1) h = IN.pc ? "S: stiff-arm" : "Tap: stiff-arm";
      else if (red && S.leg >= 1) h = IN.pc ? "Click away from red" : "Flick away from red";
      else if (S.lane && S.t < S.lane.t1 && c.z < 0) h = IN.pc ? "A and D: into the gold lane" : "Slide into the gold lane";
    }
    h = h || S.hint0;
    if (h === S.hint) return;
    S.hint = S.hintG = h;
    S.hintT = S.t + 0.35;
  }
  FIELD.draw = function (S, c) {
    const t = S.t,
      fin = S.q != null,
      ft = S.ft || 0,
      go = S.phase === "live" || fin;
    if (S.fxk && S.fxd !== S.fxt) {
      S.fxd = S.fxt;
      S.fxm = S.ph === "run" && !S.flip ? S.car : S.me;
      turfUp(S, S.fxm.x, S.fxm.z, 12, 190);
    }
    if (S.ph === "air" && S.fxm === S.qb && S.b) S.fxm = S.b.to;
    // the ground first: cracks, pickups, rings
    if (S.qk) {
      const u = S.ct - S.qk.t,
        [X, Y, k] = pt(S, S.qk.x, S.qk.z),
        r = Math.min(1, u * 3.4) * 7.5 * k;
      c.save();
      c.translate(X, Y);
      c.scale(1, 0.42);
      c.globalAlpha = cl(2.2 - u, 0, 1);
      c.strokeStyle = "rgba(58,44,26,.6)";
      c.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + hsh(i, S.seed) * 0.5;
        c.lineWidth = k * 0.09;
        c.beginPath();
        c.moveTo(0, 0);
        for (let j = 1; j < 5; j++) c.lineTo(Math.cos(a + (hsh(i, j) - 0.5) * 0.4) * r * (j / 4), Math.sin(a + (hsh(i, j) - 0.5) * 0.4) * r * (j / 4));
        c.stroke();
      }
      if (u < 0.6) {
        c.lineWidth = k * 0.5 * (1 - u / 0.6);
        c.strokeStyle = "rgba(222,214,190,.8)";
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      c.restore();
      c.globalAlpha = 1;
    }
    if (S.wallT && S.fxk === "wall" && !fin) {
      const a = pt(S, -4.6, 1.5),
        b = pt(S, 4.6, 1.5);
      c.globalAlpha = 0.55;
      c.strokeStyle = ICON.wall[0];
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.globalAlpha = 1;
    }
    for (const p of S.pk) {
      const [X, Y, k] = pt(S, p.x, p.z);
      if (Y > S.H + 20 || Y < S.wy || k < 4) continue;
      const g = p.got ? S.ct - p.got : 0;
      if (g > 0.35) continue;
      const r = Math.max(15, k * 1.05) * (1 + g * 3),
        col = ICON[p.k][0];
      glow(c, X, Y, r * (2 + Math.sin(S.ct * 5) * 0.15), col, (1 - g / 0.35) * 0.75, 0.45);
      c.globalAlpha = 1 - g / 0.35;
      c.drawImage(decal(p.k), X - r, Y - r * 0.46, r * 2, r * 0.92);
      if (!p.got) {
        c.font = font(cl(k * 0.72, 13, 22), 800);
        c.textAlign = "center";
        c.textBaseline = "top";
        c.lineWidth = 3;
        c.strokeStyle = "rgba(8,14,10,.7)";
        c.strokeText(PW[p.k].s, X, Y + r * 0.5);
        c.fillStyle = "#fff";
        c.fillText(PW[p.k].s, X, Y + r * 0.5);
      }
      c.globalAlpha = 1;
    }
    // the lane, warm on the grass until it closes
    if (S.lane && !S.flip && !fin && S.phase !== "ready" && (S.ph === "run" || S.ph === "wait") && t < S.lane.t1) strip_(S, c);
    if (go && !fin && S.rc && !S.flip && S.ph === "pass" && !(S.P.one && !S.pa_) && t > (S.turned || 0)) {
      look_(S);
      for (const r of S.rc) if (!(r.wait > 0)) ring_(S, c, r, S.aim && S.aim.r === r);
    }
    if (go && !fin && S.ph === "run" && !S.flip) {
      for (const d of S.df) if (d.st !== "down" && d.st !== "blk" && !d.shook && (d.st === "lunge" || (d.warn && t - d.warn < 0.1))) red_(S, c, d);
      if (S.me === S.car) arm_(S, c);
    }
    if (S.flip && !fin && (S.ph === "run" || S.def === "blitz")) {
      // inside this ring a hit gets there. Gold means now.
      const q = S.car || S.qb,
        g = gapTo(S.me, q);
      if (g < 9) mark(S, c, q.x, q.z, HIT, g < HIT ? "#ffd21f" : "#ffffff", g < HIT ? 6 : 3);
    }
    if (S.flip && !fin && S.swf && S.ct - S.swf < 0.5) mark(S, c, S.me.x, S.me.z, 1 + (0.5 - (S.ct - S.swf)) * 5, "#35e06a", 6);
    if (S.flip && S.def === "cover" && S.ph === "pass" && !fin) mark(S, c, S.tgt.x, S.tgt.z, 1.4, "#f4f4ee", 4);
    // decoys
    if (S.cl)
      for (const q of S.cl) {
        const [X, Y, k] = pt(S, q.x, q.z);
        c.globalAlpha = 0.5 * cl(S.clT, 0, 1);
        if (Y > S.hor) man(c, X, Y, manH(S, k), { k: S.flip ? S.kit.def : S.kit.off, n: q.n, sk: q.sk, b: 1, p: "carry", a: S.ct * 14, lean: q.vx * 0.03 });
        c.globalAlpha = 1;
      }
    // the men, far to near
    const L_ = S.ord && S.ord.length === S.men.length && S.ord[0].i0 === S.men[0] ? S.ord : (S.ord = S.men.slice());
    L_.sort((a, b) => depthOf(S, b) - depthOf(S, a));
    const open_ = !S.flip && !fin && (S.ph === "pass" || S.ph === "air") && S.rc ? S.rc.filter((r) => !(r.wait > 0)).map((r) => pt(S, r.x, r.z)) : [];
    const key_ = S.flip && !fin && S.phase !== "ready" ? [S.me, S.car || S.pa_ || S.qb].filter(Boolean).map((m) => [...pt(S, m.x, m.z), m]) : !S.flip && !fin && S.ph === "run" && S.car ? [[...pt(S, S.car.x, S.car.z), S.car]] : [];
    if (key_.length && S.flip) mark(S, c, S.me.x, S.me.z, 1.5, "#35e06a", 5);
    for (const m of L_) {
      // a blocker in front of a receiver turns to glass
      if (open_.length && (m.ps === 4 || m.ps === 5)) {
        const [X, Y, k] = pt(S, m.x, m.z),
          h = manH(S, k);
        if (open_.some((q) => Y > q[1] && Y - q[1] < h * 1.1 && Math.abs(X - q[0]) < h * 0.5)) c.globalAlpha = 0.45;
      }
      // anybody standing in front of you or the ball turns to glass
      if (key_.length && !key_.some((q) => q[3] === m)) {
        const [X, Y, k] = pt(S, m.x, m.z),
          h = manH(S, k);
        if (key_.some((q) => Y > q[1] && Y - q[1] < h * 1.1 && Math.abs(X - q[0]) < h * 0.5)) c.globalAlpha = 0.4;
      }
      body(S, c, m);
      c.globalAlpha = 1;
    }
    if (S.aim && S.ph === "pass" && !fin && !S.flip) {
      ring_(S, c, S.aim.r, true);
      aim_(S, c);
    }
    // and over his head too, where nobody can stand in front of it
    if (go && !fin && S.ph === "run" && !S.flip && S.me === S.car)
      for (const d of S.df)
        if (d.st !== "down" && d.st !== "blk" && !d.shook && (d.st === "lunge" || (d.warn && t - d.warn < 0.1))) {
          const [X, Y, k] = pt(S, d.x, d.z),
            y = Y - manH(S, k) - 6;
          if (Y > S.H + 40) continue;
          c.beginPath();
          c.moveTo(X - 11, y - 17);
          c.lineTo(X + 11, y - 17);
          c.lineTo(X, y);
          c.closePath();
          c.lineJoin = "round";
          c.lineWidth = 6;
          c.strokeStyle = "#0c120d";
          c.stroke();
          c.fillStyle = "#ff3b2a";
          c.fill();
        }
    // over the men, or a lineman hides the one thing you have to watch
    if (S.ph === "air" && !fin && !S.dump) land_(S, c);
    // which one is you, over his head, because a ring gets lost in a crowd
    if (S.flip && !fin && S.phase !== "ready") {
      const who = S.car || (S.ph === "air" ? null : S.pa_ || S.qb);
      if (who && who !== S.me) ballTag(S, c, who);
      youTag(S, c);
    }
    if (S.def === "strip" && S.car && !fin) {
      const [X, Y, k] = pt(S, S.car.x + S.arm * 0.85, S.car.z, 2);
      glow(c, X, Y, k * 1.5, "#ffd21f", 0.7 + Math.sin(S.ct * 8) * 0.2);
      pig(c, X, Y, Math.max(6, k * 0.46), 0.3);
    }
    this.ball(S, c, fin, ft);
    if (S.armd && S.ct - S.armd[1] < 0.26) {
      const u = 1 - (S.ct - S.armd[1]) / 0.26,
        m = S.flip ? S.me : S.car || S.me,
        a = pt(S, m.x, m.z, 2.3),
        b = pt(S, S.armd[0].x, S.armd[0].z, 2.2);
      c.globalAlpha = u * 0.8;
      c.strokeStyle = "#fff3cf";
      c.lineCap = "round";
      c.lineWidth = a[2] * 0.34 * u;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (S.bump) {
      turfUp(S, S.bx, S.bz, Math.round(6 + 14 * S.bump));
      S.shake = Math.max(S.shake || 0, 0.12 + 0.16 * S.bump);
      S.bump = 0;
      sfx("hit");
    }
    if (S.jt > 0 && S.jt > 0.16 && S.car) turfUp(S, S.car.x, S.car.z, 2, 120);
    // time running differently for everybody else: cooler light, dark edges
    if ((S.stopT > 0 || S.slowT > 0) && !fin) {
      const a = S.stopT > 0 ? 0.34 : 0.2;
      c.fillStyle = `rgba(196,214,232,${a * 0.5})`;
      c.fillRect(-20, -20, S.W + 40, S.H + 40);
      const g = c.createRadialGradient(S.W / 2, S.H * 0.6, Math.min(S.W, S.H) * 0.3, S.W / 2, S.H * 0.6, Math.max(S.W, S.H) * 0.7);
      g.addColorStop(0, "rgba(10,18,34,0)");
      g.addColorStop(1, `rgba(10,18,34,${a * 1.6})`);
      c.fillStyle = g;
      c.fillRect(-20, -20, S.W + 40, S.H + 40);
    }
  };
  // The ball when nobody is holding it.
  FIELD.ball = function (S, c, fin, ft) {
    const b = S.b;
    if (S.toss) {
      const o = S.toss,
        u = (S.t - o.t0) / o.T;
      if (u >= 1 || fin) S.toss = null;
      else {
        const [X, Y, k] = pt(S, o.a.x + (o.b.x - o.a.x) * u, o.a.z + (o.b.z - o.a.z) * u, 2.4 + Math.sin(u * Math.PI) * 1.2);
        pig(c, X, Y, Math.max(6, k * 0.46), S.ct * 12);
      }
    }
    if (S.ret && S.t < S.air0 * 0.8 && S.phase === "live") {
      const [X, Y, k] = pt(S, S.car.x, S.car.z, 4 + (S.air0 * 0.8 - S.t) * 26);
      pig(c, X, Y, Math.max(6, k * 0.46), S.ct * 9);
    }
    if (b && S.ph === "air") {
      const u = cl((S.t - b.t0) / b.T, 0, 1),
        at_ = (v) => pt(S, b.fx + (b.px - b.fx) * v, b.fz + (b.pz - b.fz) * v, high(b, v));
      if (!fin || (S.res && S.res.t !== "I" && ft < 0.45)) {
        if (!fin) {
          if (S.las_) {
            const p = at_(0),
              q = at_(u);
            c.strokeStyle = "rgba(255,226,170,.85)";
            c.lineWidth = Math.max(3, q[2] * 0.22);
            c.lineCap = "round";
            c.beginPath();
            c.moveTo(p[0], p[1]);
            c.lineTo(q[0], q[1]);
            c.stroke();
          } else if (!S.calm)
            for (let i = 6; i > 0; i--) {
              const v = u - i * 0.04;
              if (v < 0) continue;
              const [X, Y, k] = at_(v);
              c.fillStyle = `rgba(255,244,214,${0.34 - i * 0.045})`;
              c.beginPath();
              c.arc(X, Y, k * 0.22, 0, TAU);
              c.fill();
            }
          if (S.mag && u > 0.6) {
            const r = b.to,
              q = pt(S, r.x, r.z, 3);
            for (let i = 0; i < 3; i++) {
              c.globalAlpha = 0.5 - i * 0.14;
              c.strokeStyle = ICON.magnet[0];
              c.lineWidth = 3;
              c.beginPath();
              c.arc(q[0], q[1], q[2] * (0.8 + i * 0.7 - (S.ct * 3) % 0.7), 0, TAU);
              c.stroke();
            }
            c.globalAlpha = 1;
          }
          const [X, Y, k] = at_(u),
            g = pt(S, b.fx + (b.px - b.fx) * u, b.fz + (b.pz - b.fz) * u);
          c.fillStyle = "rgba(6,14,8,.35)";
          c.beginPath();
          c.ellipse(g[0], g[1], g[2] * 0.4, g[2] * 0.15, 0, 0, TAU);
          c.fill();
          pig(c, X, Y, Math.max(5, k * 0.42), -0.8 + Math.sin(S.ct * 38) * 0.1);
        } else {
          const q = S.bd || { x: b.px, z: b.pz },
            [X, Y, k] = pt(S, q.x + ft * 2.4, q.z - ft * 1.5, Math.max(0.2, 3.4 + ft * 3 - ft * ft * 26));
          pig(c, X, Y, Math.max(6, k * 0.46), ft * 14);
        }
      }
    }
    if (fin && S.res && S.res.t === "F") {
      const m = S.car,
        [X, Y, k] = pt(S, m.x + 0.8 + ft * 2.6, m.z + ft, 0.3 + Math.abs(Math.sin(ft * 6)) * 1.6 * Math.max(0, 1 - ft * 0.6));
      pig(c, X, Y, Math.max(6, k * 0.46), ft * 9);
    }
  };
  SC.play = SC.stop = SC.ret = SC.how = FIELD;

  SC.kick = {
    how: "Tap once to set your aim, leaning into the wind. Tap again when the power bar is in the gold.",
    init(S) {
      const k = cl((S.r.k - 70) / 25, -0.8, 0.9),
        w = { wind: 1, rain: 0.55, snow: 0.7, cold: 0.45 }[S.wxk] || 0.38;
      S.cz = -14.5 * cl(1 + (S.g - 6) / 42, 1, 1.9) ** 0.9;
      S.pz = S.g + 10; // the posts are where the posts are
      S.wind = (hsh(S.seed, 3) * 1.4 + 0.5) * w * (hsh(S.seed, 4) < 0.5 ? -1 : 1);
      S.mph = Math.max(1, Math.round(Math.abs(S.wind) * 15));
      S.drift = S.wind * (0.7 + S.dist / 55) * 1.9;
      S.om = lv(S, 1.75, 2.2, 2.7) * (1 - k * 0.14);
      // farther out the same small mistake is a bigger miss
      S.amp = 3.6 + S.dist * 0.06;
      S.om *= 0.8 + S.dist * 0.006;
      S.gz = cl(0.42 + S.dist * 0.0085, 0.55, 0.93);
      S.gw = lv(S, 0.1, 0.078, 0.06) * (1 + k * 0.3) * (1.25 - S.dist / 160);
      S.pv = lv(S, 0.95, 1.2, 1.45);
      S.ph = "aim";
      S.aim = 0;
      S.pow = 0;
      S.hint = "Tap to aim";
    },
    step(S, dt) {
      if (S.q != null) return;
      if (S.ph === "aim") {
        S.aim = Math.sin(S.t * S.om - 1.2) * S.amp;
        if (S.t > 6) this.go(S);
      } else {
        const u = (S.t - S.pt) * S.pv;
        S.pow = 1 - Math.abs(1 - (u % 2));
        if (u > 4) this.go(S);
      }
    },
    go(S) {
      if (S.q != null || S.t < 0.3) return;
      if (S.ph === "aim") {
        S.ph = "pow";
        S.pt = S.t;
        S.hint = "Tap in the gold";
        sfx("tick");
        return;
      }
      if (S.t - S.pt < 0.2) return;
      const e = Math.abs(S.aim + S.drift) / 3.3,
        p = Math.abs(S.pow - S.gz) / S.gw;
      const a = e < 0.28 ? 1 : cl(1 - (e - 0.28) / 0.75, 0, 1),
        b = p < 1 ? 1 : cl(1 - (p - 1) / 2.2, 0, 1);
      S.q = cl(a * 0.55 + b * 0.45 - (a < 0.25 || b < 0.15 ? 0.2 : 0), 0, 1);
      // too much leg pulls it wide, too little never gets there
      const off = S.pow - S.gz;
      S.x1 = (S.aim + S.drift) * (1 + Math.max(0, off - S.gw) * 4);
      S.short = off < -S.gw * (S.dist > 45 ? 1.1 : S.dist > 32 ? 1.5 : 2.4);
      S.made = Math.abs(S.x1) < 3.2 && !S.short;
      S.q = S.made ? Math.max(0.72, S.q) : Math.min(0.5, S.q);
      S.word = S.q > 0.9 ? "Pure" : S.q > 0.6 ? "Solid" : S.q > 0.35 ? "Off the side" : "Shanked";
      sfx("kick");
    },
    tap(S) {
      this.go(S);
    },
    key() {},
    draw(S, c) {
      const K = S.kit,
        fin = S.q != null,
        ft = S.ft || 0,
        [PX, PY, pk, phw] = posts(S, c, S.pz),
        P_ = [];
      const good = S.made;
      if (!fin) {
        // where the aim points on the posts
        const X = PX + S.aim * pk,
          y = PY - 4.4 * pk;
        const [bx, by] = at(S, 0, 0, 0.6);
        c.setLineDash([12, 10]);
        c.lineWidth = 5;
        c.strokeStyle = S.ph === "aim" ? "#fff" : "#ffd21f";
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx + (X - bx) * 0.45, y - 40, X, y);
        c.stroke();
        c.setLineDash([]);
        c.lineWidth = 9;
        c.strokeStyle = INK;
        const T_ = () => {
          c.beginPath();
          c.arc(X, y, 15, 0, TAU);
          c.moveTo(X - 23, y);
          c.lineTo(X + 23, y);
          c.moveTo(X, y - 23);
          c.lineTo(X, y + 23);
          c.stroke();
        };
        T_();
        c.lineWidth = 4;
        c.strokeStyle = S.ph === "aim" ? "#fff" : "#ffd21f";
        T_();
        if (S.eye) ringUp(c, PX - S.drift * pk, y, 21);
      }
      // the front line, theirs and ours, small and low so the posts stay clear
      const cl_ = ease((S.kt || 0) * 3);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 1.6;
        P_.push([
          1,
          () => {
            const [X, Y, k] = at(S, x, 1);
            man(c, X, Y, S.mh * k * 0.9, { k: K.off, n: 60 + i * 5, bd: 1, sk: SK[(i + S.seed) % 6], b: 1, p: fin ? "block" : "set" });
          },
        ]);
        if (i < 6)
          P_.push([
            2.7,
            () => {
              const [X, Y, k] = at(S, x + 0.8, 2.7);
              man(c, X, Y, S.mh * k * 0.9, {
                k: K.def,
                n: 91 + i,
                bd: 1,
                sk: SK[(i * 3 + S.seed) % 6],
                p: fin && ft < 0.7 ? "reach" : "set",
                up: fin && ft < 0.6 ? Math.sin(cl(ft / 0.6, 0, 1) * Math.PI) * 26 : 0,
              });
            },
          ]);
      }
      const kz = fin ? -0.5 : -2.6;
      P_.push([
        -0.1,
        () => {
          const [X, Y, k] = at(S, 1.35, -0.1);
          man(c, X, Y, S.mh * k, { k: K.off, n: 12, sk: SK[S.seed % 6], p: "hold", look: -1 });
        },
      ]);
      P_.push([
        kz,
        () => {
          const [X, Y, k] = at(S, fin ? -0.55 : -1.7, kz);
          man(c, X, Y, S.mh * k * 1.05, {
            k: K.off,
            n: nums(S.pl.k, 9),
            sk: skin(S.pl.k, 9),
            b: 1,
            p: fin ? (good && ft > 1 ? "cheer" : "kick") : "stand",
            kv: fin ? cl(ft * 7, 0, 1) : 0,
            a: S.ct * 9,
          });
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
      const [bx, by, bk] = at(S, 0.1, -0.3, 0.45);
      if (!fin) pig(c, bx, by, bk * 0.42, Math.PI / 2);
      else {
        const u = ft / 1.05,
          block = S.out && !good && /block/i.test(S.out.tx);
        const xT = good || S.short ? S.x1 : Math.abs(S.x1) < 3.75 ? Math.sign(S.x1) * 3.3 : S.x1,
          doink = !good && !S.short && Math.abs(S.x1) < 3.75;
        if (u < 1.35 && !(doink && u > 1.32)) {
          const v = Math.min(u, doink ? 1 : 1.3),
            back = doink && u > 1 ? (u - 1) * 2 : 0,
            z = S.pz * v * (S.short ? 0.82 : 1) - back * 9,
            x = xT * v * (0.55 + 0.45 * v) + back * Math.sign(xT) * 4,
            y = Math.max(0.3, 0.5 + 15 * v - (S.short ? 14 : doink ? 8 : 7.5) * v * v - back * back * 24);
          for (let i = 6; i > 0 && !S.calm; i--) {
            const w = Math.max(0, v - i * 0.03),
              [X, Y, k] = at(S, xT * w * (0.55 + 0.45 * w), S.pz * w * (S.short ? 0.82 : 1), 0.5 + 15 * w - (S.short ? 14 : 7.5) * w * w);
            c.fillStyle = `rgba(255,225,120,${0.42 - i * 0.055})`;
            c.beginPath();
            c.arc(X, Y, Math.max(3, k * 0.3), 0, TAU);
            c.fill();
          }
          const [X, Y, k] = at(S, x, z, y);
          pig(c, X, Y, Math.max(5, k * 0.5), ft * 14);
          if (doink && u > 1 && !S.boom) {
            S.boom = 1;
            burst(S, X, Y, 18, ["#ffd21f", "#fff"], 240);
            sfx("doink");
            S.pop = "Off the upright";
          }
        }
        void block;
        void cl_;
      }
      // wind sock and the power bar
      const wx = S.W / 2,
        wy = 76, // right under the line that says what to do
        wd = S.wind > 0 ? 1 : -1;
      c.fillStyle = "rgba(8,12,18,.82)";
      c.beginPath();
      c.roundRect ? c.roundRect(wx - 92, wy - 19, 184, 38, 5) : c.rect(wx - 92, wy - 19, 184, 38);
      c.fill();
      word(c, `Wind ${S.mph} mph`, wx - wd * 22, wy + 1, 24);
      const n = S.mph > 12 ? 3 : S.mph > 6 ? 2 : 1;
      for (let i = 0; i < n; i++) arrow(c, wx + wd * (54 + i * 12), wy, 9, wd, "#ffd21f");
      if (S.ph === "pow" && ft < 0.35) {
        const bh = S.H * 0.46,
          bw = 38,
          x = S.W - bw - 20,
          y = S.H * 0.3;
        c.fillStyle = INK;
        c.fillRect(x - 5, y - 5, bw + 10, bh + 10);
        const g = c.createLinearGradient(0, y + bh, 0, y);
        g.addColorStop(0, "#2f7de0");
        g.addColorStop(0.6, "#35b04a");
        g.addColorStop(1, "#e2402f");
        c.fillStyle = "#2a323d";
        c.fillRect(x, y, bw, bh);
        c.fillStyle = "#ffd21f";
        c.fillRect(x - 5, y + bh * (1 - S.gz - S.gw), bw + 10, bh * S.gw * 2);
        c.fillStyle = g;
        c.fillRect(x + 7, y + bh * (1 - S.pow), bw - 14, bh * S.pow);
        c.fillStyle = "#fff";
        c.fillRect(x - 9, y + bh * (1 - S.pow) - 3, bw + 18, 6);
      }
    },
    pow(S, k) {
      if (k === "light") S.slowT = 6;
      if (k === "icev") S.eye = 1;
    },
    fin: () => 1.75,
    bot(S, sk) {
      const j = (S.jit = S.jit == null ? (R() - 0.5) * 2 * (1 - sk) : S.jit);
      if (S.ph === "aim") {
        if (S.t > 0.6 && Math.abs(S.aim + S.drift - j * 3.4) < 0.32) this.go(S);
      } else if (Math.abs(S.pow - cl(S.gz + j * 0.3, 0.05, 0.98)) < 0.035) this.go(S);
    },
  };
  const ringUp = (c, X, Y, r) => {
    c.lineWidth = 6;
    c.strokeStyle = "#ffd21f";
    c.beginPath();
    c.arc(X, Y, r, 0, TAU);
    c.stroke();
  };

  /* ---------- three more for the field, each with its own thumb ---------- */
  // Return: hold and steer. Five walls of blockers, one way through each.
  // Their kick: beat the count, pick the soft side of the guard, and go up with it.
  SC.block = {
    how: "Tap the moment the ball is snapped. Tap the side the guard leaves open. Tap once more when the ring closes to get a hand up.",
    pc: "Press up the moment the ball is snapped. Then left or right, the side the guard leaves open. Up again when the ring closes to get a hand up.",
    init(S) {
      S.cz = S.W < S.H ? -10.5 : -15;
      S.cx = 0;
      S.goal = 100 - S.g;
      S.fd = null;
      S.los = 0;
      S.sn = 0.9 + hsh(S.seed, 1) * 1.7;
      S.bob = S.diff && hsh(S.seed, 2) < lv(S, 0, 0.5, 0.8) ? S.sn - 0.45 - hsh(S.seed, 3) * 0.2 : 0;
      S.side = hsh(S.seed, 4) < 0.5 ? -1 : 1;
      S.kt = 1.45;
      S.tw = lv(S, 0.12, 0.08, 0.06) * (1 + cl((S.r.dl - S.r.ol) / 60, -0.3, 0.3));
      S.g2 = R() < fgP(100 - S.g, S.r.k) ? 1 : 0;
      S.x = 0;
      S.zz = -0.9;
      S.a = [null, null, null];
      S.got = null;
      S.hint = "Wait for the snap";
    },
    step(S, dt) {
      if (S.q != null) return;
      const u = S.t - S.sn;
      if (S.a[1] != null) {
        const ok = S.a[1] === S.side;
        S.x += ((ok ? S.side * 1.3 : S.a[1] * 0.4) - S.x) * Math.min(1, dt * 6);
        S.zz += ((ok ? 2.3 : 0.1) - S.zz) * Math.min(1, dt * 5);
      }
      if (S.a[0] == null && u > 0.6) S.a[0] = 0;
      if (u > 0 && S.a[1] == null) S.hint = "Which side is soft?";
      if (S.a[1] != null) S.hint = "Get a hand up";
      if (S.a[1] == null && u > 1.05) S.a[1] = 0;
      if (u > S.kt + 0.12) {
        const p = S.a[2] == null ? 0 : cl(1 - (Math.abs(S.a[2] - S.kt + 0.06) - S.tw) / (S.tw * 1.5), 0, 1),
          v = S.a[0] * 0.3 + (S.a[1] === S.side ? 0.32 : 0) + p * 0.38;
        S.got = v > lv(S, 0.86, 0.9, 0.95) ? 1 : 0;
        S.q = S.got ? 1 : cl(v * 0.6, 0, 0.58);
        S.word = S.got ? "Got a hand on it" : p < 0.3 ? "Mistimed the jump" : S.a[1] !== S.side ? "Wrong shoulder" : "Just over him";
        sfx(S.got ? "hit" : "kick");
      }
    },
    go(S, d) {
      const u = S.t - S.sn;
      if (S.q != null) return;
      if (S.a[0] == null) {
        if (u < 0) {
          S.a[0] = 0;
          S.pop = "Leaned too soon";
        } else {
          S.a[0] = cl(1.25 - u * 2.1, 0, 1);
          S.pop = u < 0.32 ? "Great jump" : "Off the ball";
          sfx("cut");
        }
        return;
      }
      if (u < 0.12) return;
      if (S.a[1] == null) {
        if (!d) return;
        S.a[1] = d;
        S.pop = d === S.side ? "Through" : "Stonewalled";
        sfx(d === S.side ? "cut" : "hit");
      } else if (S.a[2] == null && u > 0.7) {
        S.a[2] = u;
        S.jt = S.ct;
        sfx("cut");
      }
    },
    tap(S, X) {
      this.go(S, X < S.W / 2 ? -1 : 1);
    },
    key(S, k) {
      this.go(S, k === "ArrowLeft" || k === "a" ? -1 : k === "ArrowRight" || k === "d" ? 1 : 0);
    },
    draw(S, c) {
      const K = S.kit,
        u = S.t - S.sn,
        fin = S.q != null,
        ft = S.ft || 0,
        P_ = [],
        put = (x, z, o) =>
          P_.push([
            z,
            () => {
              const [X, Y, k] = at(S, x, z);
              man(c, X, Y, S.mh * k, o);
            },
          ]),
        live = u > 0;
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 1.55,
          g = i === (S.side > 0 ? 4 : 2) && live;
        put(x + (g ? S.side * 0.25 : 0), 1.1, { k: K.off, n: 60 + ((i * 7 + S.seed) % 19), bd: 1, sk: SK[(i + S.seed) % 6], b: 0, p: live ? "block" : "set", lean: i === 3 && S.bob && S.t > S.bob && S.t < S.bob + 0.12 ? 0.12 : g ? -S.side * 0.16 : 0 });
        if (i !== 3) put(x + 0.5, -0.9 + (live ? 0.5 : 0), { k: K.def, n: 90 + ((i * 3 + S.seed) % 10), bd: 1, sk: SK[(i * 3 + S.seed) % 6], b: 1, p: live ? "block" : "set" });
      }
      const hop = S.jt == null ? 0 : Math.sin(cl((S.ct - S.jt) / 0.6, 0, 1) * Math.PI);
      put(S.x, S.zz, { k: K.def, n: nums(S.pl.dl[0], 92), sk: skin(S.pl.dl[0], 92), bd: 0.9, b: 1, p: hop > 0 ? "reach" : live && S.a[1] != null ? "run" : live ? "block" : "set", a: S.ct * 13, up: hop * 40 });
      put(1.2, 8, { k: K.off, n: 12, sk: SK[S.seed % 6], p: "hold", look: -1 });
      const kv = live ? cl((u - S.kt + 0.12) * 7, 0, 1) : 0;
      put(live ? cl(1.8 - (u / S.kt) * 1.7, 0.1, 1.8) : 1.8, live ? 9.8 - Math.min(1, u / S.kt) * 1.5 : 10, { k: K.off, n: nums(S.pl.k, 9), sk: skin(S.pl.k, 9), p: kv > 0 ? "kick" : live && u > 0.7 ? "run" : "stand", kv, a: S.ct * 10 });
      P_.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
      const [mx, my, mk_] = at(S, S.x, S.zz);
      c.save();
      c.translate(mx, my);
      c.scale(1, 0.36);
      c.lineWidth = 4;
      c.strokeStyle = "#fff";
      c.beginPath();
      c.arc(0, 0, mk_ * 0.95, 0, TAU);
      c.stroke();
      c.restore();
      // the ball: down, back to the holder, then up
      let b;
      if (!live) b = [0, 1.6, 0.4];
      else if (u < 0.4) b = [u * 2.6, 1.6 + (u / 0.4) * 6.2, 0.6 + Math.sin((u / 0.4) * Math.PI) * 0.7];
      else if (u < S.kt) b = [0.6, 7.9, 0.45];
      else {
        const v = u - S.kt + ft;
        b = S.got && v > 0.16 ? [S.x + (v - 0.16) * 5, 2.6 + (v - 0.16) * 5, Math.max(0.3, 4.6 + (v - 0.16) * 4 - (v - 0.16) * (v - 0.16) * 18)] : [0.6 + (S.x - 0.6) * Math.min(1, v * 5) * (S.got ? 1 : 0.4), 7.9 - v * 24, 0.5 + v * 19];
      }
      const [X, Y, k] = at(S, b[0], b[1], b[2]);
      if (b[1] > S.cz + 3) pig(c, X, Y, Math.min(60, k * 0.42), live ? S.ct * 14 : Math.PI / 2);
      if (fin) return;
      if (live && S.a[1] == null && S.a[0] != null) {
        const [ax, ay, ak] = at(S, 0, 0.8, 4.6);
        [-1, 1].forEach((d) => arrow(c, ax + d * ak * 2.3, ay, ak * 0.7, d, d === S.side && S.diff < 1 ? "#ffd21f" : "#f4f4ee"));
      }
      if (S.a[1] != null && S.a[2] == null) {
        const r0 = mk_ * 0.9,
          e = S.kt - 0.06 - u,
          h = Math.abs(e) < S.tw,
          y = my - S.mh * mk_ * 1.35;
        for (const [r, w, col] of [
          [r0, 4, "#f4f4ee"],
          [r0 * (1 + cl(e, 0, 1.2) * 2.2), 5, h ? "#ffd21f" : "#f4f4ee"],
        ]) {
          c.lineWidth = w;
          c.strokeStyle = col;
          c.beginPath();
          c.arc(mx, y, r, 0, TAU);
          c.stroke();
        }
      }
    },
    pow(S, k) {
      if (k === "light") S.slowT = 3;
    },
    fin: () => 1.1,
    bot(S, sk) {
      const l = 0.05 + (1 - sk) * 0.42,
        u = S.t - S.sn;
      if (S.a[0] == null && u > l) this.go(S, 0);
      else if (S.a[1] == null && u > 0.3 + l) this.go(S, R() < (1 - sk) * 0.4 ? -S.side : S.side);
      else if (S.a[1] != null && S.a[2] == null) {
        if (S.jit == null) S.jit = (R() - 0.5) * (1 - sk) * 0.8;
        if (u > S.kt - 0.06 + S.jit) this.go(S, 0);
      }
    },
  };

  // Jump ball: slide under it, then let go to jump.
  SC.jump = {
    how: "Slide your thumb to stay under the ball. Let go to jump when the ring turns gold.",
    pc: "Hold left or right to stay under the ball. Press up to jump when the ring turns gold.",
    init(S) {
      const e = cl((S.r.wr - S.r.pd) / 30, -0.5, 0.6);
      S.hail = S.play === "hail";
      S.cz = -14.5;
      // the spot it comes down on: the end zone when it is in range, the sticks and then some when it is not
      S.mz = S.hail || S.g <= 24 ? S.g + 4 : Math.max(16, Math.min(S.g - 2, S.ds + 6));
      S.res = null;
      S.x = S.tx = S.vx = S.dir = 0;
      S.jt = null;
      S.xr = 4.4;
      S.T = lv(S, 4.6, 4.2, 3.8) + (S.hail ? 0.5 : 0);
      S.tj = S.T - 0.27;
      S.tw = lv(S, 0.175, 0.125, 0.092) * (1 + e * 0.4);
      S.L1 = (hsh(S.seed, 3) * 2 - 1) * S.xr * 0.8;
      S.ds_ = S.L1 > 0 ? -1 : 1;
      S.dx = S.ds_ * 1.7;
      S.am = S.xr * lv(S, 0.45, 0.62, 0.78) * (hsh(S.seed, 4) < 0.5 ? -1 : 1);
      S.call = "deep";
      if (S.mag) S.tw *= 1.6;
      S.hint = "Get under it";
    },
    // the wind moves the spot around until the ball starts down
    land: (S, t) => cl(S.L1 + S.am * Math.sin(t * 2.1 + S.seed) * cl((S.T - 0.75 - t) / 1.3, 0, 1), -S.xr, S.xr),
    step(S, dt) {
      // the camera goes with the ball
      S.cz = -14.5 + (S.mz - 11.6 + 14.5) * ease(((S.q != null ? S.t + (S.ft || 0) : S.t) + 0.1) / (S.T * 0.5));
      if (S.q != null) return;
      if (S.dir) S.tx = cl(S.tx + S.dir * 9 * S.wx * dt, -S.xr, S.xr);
      const x0 = S.x,
        m = dt * 6.6 * S.wx,
        l = this.land(S, S.t);
      S.x += cl(S.tx - S.x, -m, m);
      S.vx += ((dt ? (S.x - x0) / dt : 0) - S.vx) * Math.min(1, dt * 12);
      const dv = lv(S, 3.2, 4, 4.8) * S.wx * dt;
      S.dx += cl(l + S.ds_ * 1.5 - S.dx, -dv, dv);
      if (S.t > S.tj - 0.9) S.hint = S.keys ? "Up on gold" : "Let go on gold";
      if (S.t > S.T + 0.1) this.leap(S, 1);
    },
    leap(S, no) {
      if (S.q != null) return;
      if (!no && S.t < S.tj - 0.62) return;
      const d = Math.abs(S.t - S.tj),
        e = Math.abs(S.x - this.land(S, S.T)),
        a = e < 0.65 ? 1 : cl(1 - (e - 0.65) / 1.7, 0, 1),
        b = no ? 0 : d < S.tw ? 1 : cl(1 - (d - S.tw) / (S.tw * 2.6), 0, 1);
      S.jt = no ? null : S.t;
      S.q = cl(a * 0.5 + b * 0.5 - (Math.min(a, b) < 0.2 ? 0.22 : 0), 0, 1);
      // up at the right time in the right place is a catch, and nothing else is
      const got = S.q >= lv(S, 0.7, 0.8, 0.87) + (S.hail ? 0.13 : 0),
        z = Math.min(S.g, Math.floor(S.mz + 0.4)),
        w = S.pl.wr[0],
        d_ = S.pl.cb[0];
      S.res = got ? { t: "C", g: z, td: S.mz >= S.g, deep: true, who: w, tk: d_ } : { t: S.q < 0.13 && Math.abs(S.dx - this.land(S, S.T)) < 2.2 ? "I" : "N", g: 0, deep: true, who: w, tk: d_ };
      if (S.res.t === "I") S.res.g = z;
      S.q = got ? cl(0.75 + S.q * 0.25, 0, 1) : Math.min(S.q, 0.4);
      S.word = no ? "Never jumped" : S.q > 0.9 ? "High point" : S.q > 0.6 ? "Got up there" : a < 0.4 ? "Out of reach" : S.t < S.tj ? "Too early" : "Too late";
      sfx("cut");
    },
    drag(S, X) {
      S.tx = cl((X - S.W / 2) / at(S, 0, S.mz)[2], -S.xr, S.xr);
    },
    tap(S, X) {
      this.drag(S, X);
    },
    up(S) {
      this.leap(S);
    },
    key(S, k) {
      if (k === "ArrowUp") return this.leap(S);
      const d = k === "ArrowLeft" || k === "a" ? -1 : k === "ArrowRight" || k === "d" ? 1 : 0;
      if (!d) return;
      if (S.dir !== d) S.tx = S.x;
      S.dir = d;
      S.tx = cl(S.tx + d * 0.35 * S.wx, -S.xr, S.xr);
    },
    keyup(S, k) {
      if (S.dir === { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[k]) S.dir = 0;
    },
    draw(S, c) {
      const K = S.kit,
        P_ = [],
        fin = S.q != null,
        ft = S.ft || 0,
        t = fin ? S.t + ft : S.t,
        l = this.land(S, t),
        hit = t >= S.T,
        out = S.out,
        got = S.res && S.res.t === "C",
        bad = S.res && S.res.t === "I",
        since = t - S.T,
        hop = (t0) => (t0 == null || t < t0 ? 0 : Math.sin(cl((t - t0) / 0.66, 0, 1) * Math.PI)),
        rx = S.x;
      void out;
      if (!hit) {
        ring(S, c, l, S.mz, 1.35 + Math.sin(S.ct * 10) * 0.08, 1, Math.abs(S.x - l) < 0.75 ? "#ffd21f" : "#fff", 7);
        const [X, Y, k] = at(S, l, S.mz);
        c.fillStyle = "rgba(2,14,8,.5)";
        c.beginPath();
        c.ellipse(X, Y, k * 0.5, k * 0.2, 0, 0, TAU);
        c.fill();
      }
      if (S.cz < 0)
        for (let i = 0; i < 6; i++) {
          const x = i < 5 ? (i - 2) * 1.8 : 0,
            z = i < 5 ? -1 : -6;
          P_.push([
            z,
            () => {
              const [X, Y, k] = at(S, x, z);
              man(c, X, Y, S.mh * k, i < 5 ? { k: K.off, n: 58 + i * 4, bd: 1, sk: SK[(i * 5 + S.seed) % 6], b: 1, p: "block" } : { k: K.off, n: nums(S.pl.qb, 1), sk: skin(S.pl.qb, 1), b: 1, p: "throw", v: 1 });
            },
          ]);
        }
      const others = S.hail
        ? [
            [-3.4, 1.9, 0],
            [3.2, 2.1, 1],
            [-1.7, 2.7, 1],
            [1.8, 2.9, 0],
          ]
        : [[S.ds_ * 3.4, 3.2, 1]];
      others.forEach(([x, z, d], i) => {
        const X_ = S.L1 * 0.5 + x * S.wx ** 0.6;
        P_.push([
          S.mz + z,
          () => {
            const [X, Y, k] = at(S, X_, S.mz + z);
            man(c, X, Y, S.mh * k, {
              k: d ? K.def : K.off,
              n: nums(d ? S.pl.cb[(i + 1) % 3] : S.pl.wr[1 + (i % 2)], 60 + i),
              sk: skin(d ? S.pl.cb[(i + 1) % 3] : S.pl.wr[1 + (i % 2)], 60 + i),
              p: t > S.tj - 0.1 && since < 0.6 ? "reach" : "run",
              a: S.ct * 8 + i,
              up: hop(S.tj - 0.05 + i * 0.05) * 30,
            });
          },
        ]);
      });
      // the man covering him
      P_.push([
        S.mz + 0.6,
        () => {
          const x = S.dx + (fin && !got ? cl(l - S.dx, -1, 1) * Math.min(1, ft * 5) : 0),
            [X, Y, k] = at(S, x, S.mz + 0.6);
          man(c, X, Y, S.mh * k * 1.02, {
            k: K.def,
            n: nums(S.pl.cb[0], 31),
            sk: skin(S.pl.cb[0], 31),
            p: got && since > 0.5 ? "down" : t > S.tj - 0.12 && since < 0.7 && !(bad && since > 0.4) ? "reach" : bad && since > 0.4 ? "carry" : "run",
            a: S.ct * 11,
            up: hop(S.tj - 0.04) * (got ? 26 : 44),
            ball: bad && hit,
            d: -1,
          });
        },
      ]);
      P_.push([
        S.mz,
        () => {
          const [X, Y, k] = at(S, rx, S.mz),
            mv = Math.abs(S.vx) > 0.8 && !fin,
            air = hop(S.jt);
          if (air > 0.1) S.hd = [X, Y - S.mh * k * (1.08 + air * 0.5), k];
          man(c, X, Y, S.mh * k * 1.08, {
            k: K.off,
            n: nums(S.pl.wr[0], 5),
            sk: skin(S.pl.wr[0], 5),
            p: got && since > 0.65 ? (S.res.td ? "cheer" : "down") : S.jt != null || t > S.tj - 0.7 ? "reach" : "run",
            a: mv ? S.ct * 14 : Math.PI * Math.round(S.ct * 2) * 0,
            up: air * 50,
            lean: fin ? 0 : cl(S.vx / (30 * S.wx), -0.22, 0.22),
            ball: got && hit,
          });
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
      // the ball: out of his hand, over everybody and down
      const ball = (v) => {
        const h = 3 + Math.sin(v * Math.PI) * 9.6 + v * 1.9;
        return at(S, l * v ** 0.7, -6 + (S.mz + 6) * v, h);
      };
      if (!hit) {
        const u = cl(t / S.T, 0, 1);
        for (let i = 6; i > 0 && !S.calm; i--) {
          const [X, Y, k] = ball(Math.max(0, u - i * 0.018));
          c.fillStyle = `rgba(255,225,120,${0.42 - i * 0.055})`;
          c.beginPath();
          c.arc(X, Y, Math.min(13, k * 0.24), 0, TAU);
          c.fill();
        }
        const [X, Y, k] = ball(u);
        pig(c, X, Y, Math.min(60, k * 0.44), -0.8 + S.ct * 5);
      } else if (fin && !got && !bad) {
        const [X, Y, k] = at(S, l + since * 5 * S.ds_, S.mz - 0.5, Math.max(0.3, 4.6 + since * 5 - since * since * 16));
        pig(c, X, Y, k * 0.44, ft * 13);
      }
      if (!fin) {
        const [X, Y, k] = at(S, S.x, S.mz, S.mh * 1.42),
          u = S.tj - S.t,
          r0 = k * 0.8,
          hot_ = Math.abs(u) < S.tw;
        if (u < 1.35) {
          const r = r0 * (1 + cl(u, 0, 1.4) * 2.1);
          [
            [r0, 10, INK],
            [r0, 5, hot_ ? "#ffd21f" : "#fff"],
            [r, 11, INK],
            [r, 6, hot_ ? "#ffd21f" : "#ff5a4d"],
          ].forEach(([q, w, col]) => {
            c.lineWidth = w;
            c.strokeStyle = col;
            c.beginPath();
            c.arc(X, Y, q, 0, TAU);
            c.stroke();
          });
        }
        const off = l - S.x;
        if (Math.abs(off) > 1 && S.t > 0.4) {
          const [X2, Y2, k2] = at(S, S.x + Math.sign(off) * 1.7, S.mz, 1.8);
          arrow(c, X2 + Math.sign(off) * Math.sin(S.ct * 9) * 5, Y2, k2 * 0.6, Math.sign(off), "#ffd21f");
        }
      }
      if (fin && hit && !S.boom) {
        S.boom = 1;
        const [X, Y] = at(S, l, S.mz, 5);
        burst(S, X, Y, got ? 26 : 14, got ? ["#fff", "#ffd21f", K.off.trim] : ["#fff", "#c9d2da"], 340);
        S.shake = 0.22;
        sfx("hit");
      }
    },
    pow(S, k) {
      if (k === "light") S.slowT = 3;
      if (k === "magnet") S.tw *= 1.7;
      if (k === "hang") S.tw *= 1.9;
    },
    fin: (S) => Math.max(0, S.T - S.t) + 1.25,
    bot(S, sk) {
      if (S.jit == null) S.jit = [(R() - 0.5) * 2 * (1 - sk) * 0.6, (R() - 0.5) * 2 * (1 - sk) * 4.4];
      S.tx = cl(this.land(S, S.t) + S.jit[1], -S.xr, S.xr);
      if (S.t >= S.tj + S.jit[0]) this.leap(S);
    },
  };

  // Trench: left, right, left, right, in time.
  SC.pile = {
    how: "Drive your legs: tap left, right, left, right, each time the ball lands on that foot.",
    pc: "Drive your legs: left arrow, right arrow, left, right, each time the ball lands on that foot.",
    init(S) {
      const e = cl((S.flip ? S.r.dl - S.r.ol : S.r.ol - S.r.dl) / 26, -0.5, 0.6);
      // the real yard, the real line: every beat moves the pile and the pile is where the ball is
      S.goal = S.flip ? 100 - S.g : S.g;
      S.los = 0;
      S.fd = S.ds < S.g ? (S.flip ? -S.ds : S.ds) : null;
      S.res = null;
      S.good_ = 0;
      S.drv = 1;
      S.cz = S.W < S.H ? -14.5 : -14;
      S.call = "run";
      S.n = 0;
      S.sum = S.push = S.vis = S.jolt = 0;
      S.side = hsh(S.seed, 2) < 0.5 ? -1 : 1;
      S.gap = lv(S, 0.76, 0.66, 0.57);
      S.nx = 1.25;
      S.pv = 0.35;
      S.tw = lv(S, 0.11, 0.08, 0.06) * (1 + e * 0.3);
      S.pwr = 0.36 * (1 + e * 0.16);
      S.hint = "Stay on the beat";
    },
    step(S, dt) {
      S.vis += (S.push - S.vis) * Math.min(1, dt * 7);
      S.jolt = Math.max(0, S.jolt - dt * 5);
      if (S.q != null) return;
      // they push back the whole time
      if (S.drv) S.push = Math.max(S.flip ? -4 : -1.2, S.push - dt * (S.flip ? lv(S, 0.29, 0.37, 0.45) : lv(S, 0.05, 0.09, 0.13)));
      if (S.t > S.nx + S.tw * 2.6) this.beat(S, 0);
    },
    beat(S, v, w) {
      S.sum += v;
      if (v > 0.6) S.good_++;
      S.push += v > 0.25 ? v * S.pwr : -0.16;
      S.n++;
      S.hb = [S.side, v, S.ct];
      if (v < 0.4 || v > 0.9) S.pop = w || (v > 0.9 ? ["Drive", "Dig", "Push", "Again", "Move", "Heave"][S.n % 6] : "Slipped");
      if (v > 0.4) {
        S.jolt = v;
        S.bump = v;
        sfx("hit");
      }
      S.side = -S.side;
      S.pv = S.nx;
      S.gap *= 0.975;
      S.nx = Math.max(S.t + 0.3, S.nx + S.gap);
      if (S.n > 8) {
        S.q = cl(S.sum / 9, 0, 1);
        const out = S.flip ? -S.push + 0.35 : S.push + 0.55,
          td = out >= S.g,
          y = td ? S.g : cl(Math.floor(out), -Math.min(3, 99 - S.g), S.g - 1);
        S.res = { t: "R", g: y, td, who: S.flip ? S.pl.rb : S.play === "sneak" ? S.pl.qb : S.pl.rb, tk: S.pl.lb };
        S.word = S.q > 0.85 ? "Moved the world" : S.q > 0.6 ? "Leaning forward" : S.q > 0.35 ? "Stalemate" : "Stood up";
      }
    },
    go(S, s) {
      if (S.q != null || S.t < 0.4) return;
      const d = Math.abs(S.t - S.nx);
      if (S.nx - S.t > S.gap * 0.5) return;
      if (s !== S.side) return this.beat(S, 0, "Wrong foot");
      this.beat(S, d < S.tw ? 1 : cl(1 - (d - S.tw) / (S.tw * 2.4), 0, 1));
    },
    tap(S, X) {
      this.go(S, X < S.W / 2 ? -1 : 1);
    },
    key(S, k) {
      if (k === "ArrowLeft" || k === "a" || k === "1") this.go(S, -1);
      if (k === "ArrowRight" || k === "d" || k === "3") this.go(S, 1);
    },
    draw(S, c) {
      const K = S.kit,
        P_ = [],
        fin = S.q != null,
        ft = S.ft || 0,
        won = fin && S.out && S.out.good,
        me = S.flip ? { off: K.def, def: K.off } : K,
        v = S.vis + S.jolt * 0.16 + (fin && S.res ? ease(ft / 0.6) * ((S.flip ? -1 : 1) * (S.res.td ? S.g + 1.6 : S.res.g + 0.15) + (S.flip ? -2.2 : 1.7) - S.vis) : 0),
        sg = Math.sin(S.ct * 7) * 0.05,
        ln = S.hb ? S.hb[0] * 0.09 * Math.max(0, 1 - (S.ct - S.hb[2]) * 4) : 0;
      const put = (x, z, o) =>
        P_.push([
          z,
          () => {
            const [X, Y, k] = at(S, x, z);
            man(c, X, Y, S.mh * k, o);
          },
        ]);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 1.5,
          o = Math.abs(i - 2) * -0.16;
        put(x + sg * (i % 2 ? 1 : -1), v - 0.5 + o, { k: me.off, n: 54 + i * 5, sk: SK[(i * 5 + S.seed) % 6], b: 1, p: "block", lean: ln });
        put(x + 0.3 - sg, v + 0.75 + o, {
          k: me.def,
          n: 90 + i,
          sk: SK[(i * 3 + S.seed) % 6],
          p: won && ft > 0.35 && i % 2 ? "down" : "block",
          lean: -ln,
          d: i < 2 ? -1 : 1,
        });
        if (i < 4) put((i - 1.5) * 1.8, v + 1.9 + (i % 2) * 0.4, { k: me.def, n: nums(S.pl.def[i % 4], 70 + i), sk: skin(S.pl.def[i % 4], 70 + i), p: won && ft > 0.45 ? "down" : "block", d: i < 2 ? -1 : 1 });
      }
      // two friends shove from behind, the back squeezed between them
      [-1, 1].forEach((d) => put(d * 1.55, v - 2.25, { k: me.off, n: d < 0 ? 44 : 86, sk: SK[(S.seed + d + 7) % 6], b: 1, p: "block", lean: ln }));
      const bz = v - 1.7;
      const own_ = S.flip ? S.pl.lb : S.res ? S.res.who : S.play === "sneak" ? S.pl.qb : S.pl.rb;
      // on the goal line their back is on the far side of it, looking for a way over
      if (S.flip) put(Math.sin(S.ct * 2) * 0.8, v + 2.3 - (fin ? ease(ft / 0.6) * 0.8 : 0), { k: K.off, n: nums(S.pl.rb, 2), sk: skin(S.pl.rb, 2), p: fin && ft > 0.5 ? (S.res.td ? "cheer" : "down") : "carry", a: S.ct * 10, ball: 1 });
      put(S.flip ? 0.2 : 0, bz, {
        k: me.off,
        n: nums(own_, 2),
        sk: skin(own_, 2),
        b: 1,
        p: S.flip ? (won && ft > 0.75 ? "cheer" : "block") : S.res && S.res.td && ft > 0.75 ? "cheer" : fin && ft > 0.45 ? "down" : "carry",
        a: S.ct * (fin ? 14 : 9),
        ball: !S.flip,
        lean: ln * 1.4,
        up: S.res && S.res.td && !S.flip ? Math.sin(cl((ft - 0.2) / 0.6, 0, 1) * Math.PI) * 30 : 0,
      });
      P_.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
      if (S.bump) {
        const [X, Y] = at(S, S.side * -1.5, v + 0.2, 2.6);
        burst(S, X, Y, Math.round(14 * S.bump), ["#fff", "#ffb51f", K.off.trim], 320);
        S.shake = 0.14 * S.bump;
        S.bump = 0;
      }
      if (fin) return;
      // two feet and a ball that bounces from one to the other
      const pw = Math.min(150, S.W * 0.34),
        ph_ = 74,
        y = S.H - 146,
        dx = Math.min(S.W / 2 - pw / 2 - 12, 330),
        hot_ = Math.abs(S.nx - S.t) < S.tw * 1.1;
      [-1, 1].forEach((d) => {
        const X = S.W / 2 + d * dx,
          on_ = S.side === d,
          fl = S.hb && S.hb[0] === d && S.ct - S.hb[2] < 0.22;
        c.beginPath();
        c.roundRect ? c.roundRect(X - pw / 2, y, pw, ph_, 10) : c.rect(X - pw / 2, y, pw, ph_);
        c.fillStyle = fl ? (S.hb[1] > 0.4 ? "#35c05a" : "#e2402f") : on_ && hot_ ? "#ffd21f" : "rgba(8,12,18,.86)";
        c.fill();
        c.lineWidth = on_ ? 6 : 3;
        c.strokeStyle = on_ ? "#ffd21f" : "rgba(255,255,255,.6)";
        c.stroke();
        c.font = font(34);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = on_ && hot_ && !fl ? "#15171a" : "#fff";
        c.fillText(d < 0 ? "Left" : "Right", X, y + ph_ / 2 + 2);
      });
      const u = cl((S.t - S.pv) / Math.max(0.1, S.nx - S.pv), 0, 1),
        X = S.W / 2 + S.side * dx * (S.n ? u * 2 - 1 : u),
        Y = y - 12 - Math.sin(u * Math.PI) * 62;
      pig(c, X, Y, 17, S.side * u * 5);
    },
    pow(S, k) {
      if (k === "freight") S.pwr *= 1.7;
      else S.drv = 0;
    },
    fin: () => 1.25,
    bot(S, sk) {
      if (S.jn !== S.n) {
        S.jit = (R() - 0.5) * 2 * (1 - sk) * 0.36;
        S.jw = R() < (1 - sk) * 0.18;
      }
      S.jn = S.n;
      if (S.t >= S.nx + S.jit) this.go(S, S.jw ? -S.side : S.side);
    },
  };

  /* ---------- four short ones for the week: sled, tape, gauntlet and a campus visit ---------- */
  SC.sled = {
    how: "Tap each time the ring closes on the pad. Six hits, and it speeds up.",
    init(S) {
      S.cz = -13;
      S.goal = 34;
      S.n = 0;
      S.push = 0;
      S.sum = 0;
      S.nx = 1.25;
      S.gap = lv(S, 1.15, 1, 0.88);
      S.tw = lv(S, 0.12, 0.09, 0.07);
      S.hint = "On the beat";
    },
    step(S, dt) {
      S.vis = (S.vis || 0) + (S.push - (S.vis || 0)) * Math.min(1, dt * 7);
      S.cz = -13 + S.vis * (S.calm ? 0 : 0.75);
      if (S.q != null) return;
      if (S.t > S.nx + S.tw * 3) this.score(S, 0);
    },
    score(S, v) {
      S.sum += v;
      S.push += v * 1.5;
      S.n++;
      S.pop = v > 0.9 ? "Boom" : v > 0.4 ? "Moved it" : "Late";
      if (v > 0.4) {
        S.bump = v;
        sfx("hit");
      }
      S.gap *= 0.9;
      S.nx = Math.max(S.t + 0.42, S.nx + S.gap);
      if (S.n > 5) {
        S.q = S.sum / 6;
        S.word = S.q > 0.8 ? "Drive block" : S.q > 0.5 ? "Good work" : "Do it again tomorrow";
      }
    },
    go(S) {
      if (S.q != null || S.t < 0.3) return;
      const d = Math.abs(S.t - S.nx);
      if (S.nx - S.t > 0.5) return;
      this.score(S, d < S.tw ? 1 : cl(1 - (d - S.tw) / (S.tw * 2.4), 0, 1));
    },
    tap(S) {
      this.go(S);
    },
    key() {},
    draw(S, c) {
      const v = S.vis || 0,
        K = S.kit.off,
        jolt = S.bump ? 0.35 : 0,
        P_ = [];
      S.dz = v;
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 2.15;
        P_.push([
          2.6 + v,
          () => {
            const [X, Y, k] = at(S, x, 2.6 + v);
            c.fillStyle = "rgba(2,14,8,.38)";
            c.beginPath();
            c.ellipse(X, Y, k * 1.1, k * 0.35, 0, 0, TAU);
            c.fill();
            c.fillStyle = INK;
            c.fillRect(X - k * 0.98, Y - k * 3.3, k * 1.96, k * 3.1);
            c.fillStyle = i % 2 ? K.st : K.h;
            c.fillRect(X - k * 0.84, Y - k * 3.16, k * 1.68, k * 2.82);
            c.fillStyle = "rgba(255,255,255,.22)";
            c.fillRect(X - k * 0.84, Y - k * 3.16, k * 0.32, k * 2.82);
            c.fillStyle = "rgba(0,0,0,.25)";
            c.fillRect(X - k * 0.84, Y - k * 1.0, k * 1.68, k * 0.18);
          },
        ]);
        P_.push([
          0.9 + v + jolt,
          () => {
            const [X, Y, k] = at(S, x, 0.9 + v + jolt);
            man(c, X, Y, S.mh * k, { k: K, n: 52 + i * 6, bd: 1, sk: SK[(i * 5 + S.seed) % 6], b: 1, p: "block" });
          },
        ]);
      }
      const [a, b] = [at(S, -5.8, 3.2 + v, 0.4), at(S, 5.8, 3.2 + v, 0.4)];
      c.strokeStyle = INK;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.strokeStyle = "#ffd21f";
      c.lineWidth = 6;
      c.stroke();
      P_.sort((p, q) => q[0] - p[0]).forEach((z) => z[1]());
      if (S.bump) {
        const [X, Y] = at(S, 0, 2 + v, 1.8);
        burst(S, X, Y, Math.round(20 * S.bump), ["#fff", "#ffb51f", K.trim], 380);
        S.shake = 0.18 * S.bump;
        S.bump = 0;
      }
      if (S.q == null) {
        const [X, Y, k] = at(S, 0, 2.6 + v, 1.7),
          r0 = k * 1.15,
          u = S.nx - S.t,
          hot_ = Math.abs(u) < S.tw,
          r = r0 * (1 + cl(u, 0, 1.4) * 2.4);
        [
          [r0, 10, INK],
          [r0, 5, hot_ ? "#ffd21f" : "#fff"],
          [r, 11, INK],
          [r, 6, hot_ ? "#ffd21f" : "#ff5a4d"],
        ].forEach(([q, w, col]) => {
          c.lineWidth = w;
          c.strokeStyle = col;
          c.beginPath();
          c.arc(X, Y, q, 0, TAU);
          c.stroke();
        });
      }
      for (let i = 0; i < 6; i++) {
        const X = S.W / 2 + (i - 2.5) * 34;
        c.beginPath();
        c.arc(X, S.H - 78, 9, 0, TAU);
        c.fillStyle = i < S.n ? "#ffd21f" : "rgba(5,10,16,.6)";
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = "#fff";
        c.stroke();
      }
    },
    fin: () => 0.8,
    bot(S, sk) {
      S.jit = S.jn === S.n ? S.jit : (R() - 0.5) * (1 - sk) * 0.8;
      S.jn = S.n;
      if (S.t >= S.nx + S.jit) this.go(S);
    },
  };
  SC.film = {
    how: "Four recruits run, from different starting marks. When the tape stops, tap the one who was fastest. Three clips.",
    init(S) {
      S.cz = -12;
      S.goal = 46;
      S.rd = 0;
      S.right = 0;
      this.next(S);
    },
    next(S) {
      const b = Math.floor(hsh(S.seed + S.rd * 7, 1) * 4),
        gap = lv(S, 1.1, 0.8, 0.6) * [1.15, 1, 0.85][S.rd];
      S.best = b;
      S.pk = null;
      S.t0 = S.t;
      S.rn = [0, 1, 2, 3].map((i) => ({
        x: (i - 1.5) * 3.1 * Math.min(1.5, S.wx),
        z: 20 - hsh(S.seed + S.rd, 10 + i) * 6 - (i === b ? -1.5 : 0),
        v: 5.4 + hsh(S.seed + S.rd, 20 + i) * 0.7 + (i === b ? 0.7 + gap : 0),
        n: [7, 12, 21, 4, 88, 3, 15, 24, 1, 9, 33, 80][(i * 3 + S.rd + S.seed) % 12],
      }));
      S.hint = `Clip ${S.rd + 1} of 3. Watch their feet`;
    },
    step(S) {
      if (S.q != null) return;
      const u = S.t - S.t0;
      if (u > 2.3 && S.pk == null) S.hint = "Who was fastest?";
      if (S.pk != null && S.t - S.pt > 0.9) {
        S.rd++;
        if (S.rd > 2) {
          S.q = S.right / 3;
          S.word = ["Bring glasses", "One good eye", "Good eye", "Scout of the year"][S.right];
        } else this.next(S);
      }
    },
    go(S, i) {
      if (S.q != null || S.pk != null || S.t - S.t0 < 2.3 || !S.rn[i]) return;
      S.pk = i;
      S.pt = S.t;
      if (i === S.best) S.right++;
      S.pop = i === S.best ? "That is him" : "Not him";
      sfx(i === S.best ? "tick" : "cut");
    },
    tap(S, X) {
      if (S.t - S.t0 < 2.3) return;
      const d = S.rn.map((r) => Math.abs(at(S, r.x, this.z(S, r))[0] - X));
      this.go(S, d.indexOf(Math.min(...d)));
    },
    key() {},
    z: (S, r) => r.z - Math.min(2.3, S.t - S.t0) * r.v,
    draw(S, c) {
      const u = S.t - S.t0,
        stop = u >= 2.3;
      [...S.rn]
        .map((r, i) => [r, i])
        .sort((a, b) => this.z(S, b[0]) - this.z(S, a[0]))
        .forEach(([r, i]) => {
          const [X, Y, k] = at(S, r.x, this.z(S, r));
          if (stop && S.pk != null) ring(S, c, r.x, this.z(S, r), 1.5, 1, i === S.best ? "#ffd21f" : "#7d8792", 8);
          man(c, X, Y, S.mh * k * 1.2, {
            k: {
              ...S.kit.off,
              j: ["#e2492f", "#2a7de1", "#f0b429", "#2c9c5a"][i],
              num: i === 2 ? "#15171a" : "#fff",
              h: "#e8ebee",
              st: ["#e2492f", "#2a7de1", "#f0b429", "#2c9c5a"][i],
              p: "#2b303a",
              sock: "#f1f1ee",
              trim: "#15171a",
            },
            n: r.n,
            sk: SK[(i * 5 + S.seed + S.rd) % 6],
            p: S.pk != null && i === S.best ? "cheer" : "run",
            a: stop ? S.t0 * 9 + 2.3 * r.v * 2.1 : u * r.v * 2.1,
          });
        });
      // tape: scan lines, a tracking bar and the stamp
      c.fillStyle = "rgba(8,12,30,.16)";
      for (let y = 0; y < S.H; y += 4) c.fillRect(0, y, S.W, 1.6);
      if (!S.calm) {
        c.fillStyle = "rgba(255,255,255,.1)";
        c.fillRect(0, (S.ct * 90) % S.H, S.W, 26);
      }
      const y = S.hor * 0.62;
      word(c, stop ? "Stop" : "Play", 40, y, 26, stop ? "#ff8a78" : "#fff");
      word(c, `Clip ${Math.min(3, S.rd + 1)} of 3`, S.W - 56, y, 26);
    },
    fin: () => 0.5,
    bot(S, sk) {
      if (S.t - S.t0 > 2.5 && S.pk == null) this.go(S, R() < sk ? S.best : (S.best + 1) % 4);
    },
  };

  // Gauntlet: nine balls at your own two hands.
  SC.gaunt = {
    how: "Nine balls, three arms. Tap each ball as it fills its ring.",
    pc: "Nine balls, three arms. Press left, up or right for that side as each ball fills its ring.",
    init(S) {
      S.cz = -9;
      S.goal = 40;
      S.bare = 1;
      S.sum = 0;
      S.n = 0;
      S.fl = lv(S, 1.05, 0.9, 0.78);
      S.tw = lv(S, 0.15, 0.11, 0.085);
      let t = 1.4,
        l = -1;
      S.bl = [...Array(9)].map((_, i) => {
        let k = Math.floor(hsh(S.seed, 80 + i) * 3);
        if (k === l) k = (k + 1) % 3;
        l = k;
        const b = { t, k, h: hsh(S.seed, 95 + i) < 0.5 ? 0 : 1, a: Math.floor(hsh(S.seed, 110 + i) * 3), v: null };
        t += lv(S, 0.92, 0.8, 0.7) * (1 - i * 0.035);
        return b;
      });
      S.hint = "Eyes on the ball";
    },
    spot: (S, b) => [S.W / 2 + (b.k - 1) * Math.min(S.W * 0.31, 250), S.H * (b.h ? 0.44 : 0.62) + (b.k === 1 ? -S.H * 0.03 : 0)],
    step(S) {
      if (S.q != null) return;
      for (const b of S.bl) if (b.v == null && S.t > b.t + S.tw * 2.2) this.catch_(S, b, 0);
    },
    catch_(S, b, v) {
      b.v = v;
      b.ct = S.ct;
      S.sum += v;
      S.n++;
      S.gl = b;
      if (v < 0.35) S.pop = "Dropped";
      else if (v > 0.9 && S.n % 3 === 0) S.pop = ["Glue", "Soft hands", "Snatched it"][(S.n / 3 - 1) % 3];
      sfx(v > 0.35 ? "tick" : "cut");
      if (S.n > 8) {
        S.q = cl(S.sum / 9, 0, 1);
        S.word = S.q > 0.85 ? "Glue hands" : S.q > 0.6 ? "Good set" : "Balls everywhere";
      }
    },
    go(S, f0) {
      if (S.q != null) return;
      const b = S.bl.filter((b) => b.v == null && b.t - S.t < 0.42 && f0(b)).sort((a, b) => a.t - b.t)[0];
      if (!b) return;
      const d = Math.abs(S.t - b.t);
      this.catch_(S, b, d < S.tw ? 1 : cl(1 - (d - S.tw) / (S.tw * 2), 0, 1));
    },
    tap(S, X, Y) {
      this.go(S, (b) => {
        const [x, y] = this.spot(S, b);
        return Math.hypot(x - X, y - Y) < 88;
      });
    },
    key(S, k) {
      const i = { 1: 0, ArrowLeft: 0, a: 0, 2: 1, ArrowUp: 1, ArrowDown: 1, s: 1, 3: 2, ArrowRight: 2, d: 2 }[k];
      if (i != null) this.go(S, (b) => b.k === i);
    },
    draw(S, c) {
      const K = S.kit.off;
      [0, 1, 2].forEach((i) => {
        const x = (i - 1) * 4.6 * S.wx ** 0.7,
          [X, Y, k] = at(S, x, 9),
          b = S.bl.find((b) => b.a === i && S.t > b.t - S.fl - 0.35 && S.t < b.t - S.fl + 0.3),
          v = b ? cl((S.t - (b.t - S.fl) + 0.1) * 6, 0, 1) : 0;
        man(c, X, Y, S.mh * k, { k: K, n: [11, 8, 16][i], sk: SK[(i * 5 + S.seed) % 6], p: b ? "throw" : "qb", v, ball: !b || v < 0.5 });
      });
      // farthest ball first
      [...S.bl]
        .sort((a, b) => b.t - a.t)
        .forEach((b) => {
          const u = 1 - (b.t - S.t) / S.fl;
          if (u < 0 || (b.v != null && S.ct - b.ct > 0.35)) return;
          const [x1, y1] = this.spot(S, b),
            [x0, y0] = at(S, (b.a - 1) * 4.6 * S.wx ** 0.7 + 0.5, 9, 3.4),
            w = Math.min(1, u),
            e = w ** 1.7,
            R0 = 47;
          if (b.v == null) {
            const hot_ = Math.abs(S.t - b.t) < S.tw;
            c.lineWidth = 11;
            c.strokeStyle = INK;
            c.beginPath();
            c.arc(x1, y1, R0, 0, TAU);
            c.stroke();
            c.lineWidth = 6;
            c.strokeStyle = hot_ ? "#ffd21f" : "#fff";
            c.stroke();
            pig(c, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(w * Math.PI) * 34, 6 + e * 27, S.ct * 9 + b.k);
          } else if (b.v > 0.35) this.gloves(S, c, x1, y1, 1);
          else pig(c, x1 + (S.ct - b.ct) * 160 * (b.k - 1 || 0.6), y1 + (S.ct - b.ct) * 420, 30, S.ct * 12);
        });
      if (S.gl == null || S.ct - S.gl.ct > 0.35 || S.gl.v <= 0.35) {
        const n = S.bl.find((b) => b.v == null),
          [x, y] = n && n.t - S.t < 0.5 ? this.spot(S, n) : [S.W / 2, S.H * 0.76];
        S.gx = S.gx == null ? x : S.gx + (x - S.gx) * 0.1;
        S.gy = S.gy == null ? y + 80 : S.gy + (Math.min(y + 96, S.H * 0.8) - S.gy) * 0.1;
        this.gloves(S, c, S.gx, S.gy, 0);
      } else [S.gx, S.gy] = this.spot(S, S.gl);
      for (let i = 0; i < 9; i++) {
        const b = S.bl[i];
        c.beginPath();
        c.arc(S.W / 2 + (i - 4) * 28, S.H - 78, 8.5, 0, TAU);
        c.fillStyle = b.v == null ? "rgba(5,10,16,.6)" : b.v > 0.35 ? "#ffd21f" : "#e2402f";
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = "#fff";
        c.stroke();
      }
    },
    // your own hands, open or closed on a ball
    gloves(S, c, x, y, shut_) {
      const g = S.kit.off,
        col = cr(g.h, "#2f9e45") > 1.35 ? g.h : "#f4f4f1";
      if (shut_) pig(c, x, y, 33, 0.2);
      [-1, 1].forEach((d) => {
        c.save();
        c.translate(x + d * (shut_ ? 33 : 41), y + 12);
        c.scale(d, 1);
        c.rotate(shut_ ? -0.45 : -0.12);
        c.lineCap = c.lineJoin = "round";
        const fg = (w, sc) => {
          c.lineWidth = w;
          c.strokeStyle = sc;
          c.beginPath();
          // sleeve, then four fingers and a thumb
          c.moveTo(10, 60);
          c.lineTo(4, 22);
          [-12, -4, 4, 12].forEach((q, i) => {
            c.moveTo(q * 0.8, 8);
            c.lineTo(q * 1.25, -24 - (i === 1 || i === 2 ? 7 : 0));
          });
          c.moveTo(-8, 14);
          c.lineTo(-23, -3);
          c.stroke();
          c.beginPath();
          c.arc(0, 10, 15 + (w - 10) / 2, 0, TAU);
          c.fillStyle = sc;
          c.fill();
        };
        fg(16, INK);
        fg(10, col);
        c.fillStyle = g.st;
        c.fillRect(-9, 23, 26, 7);
        c.restore();
      });
    },
    fin: () => 0.7,
    bot(S, sk) {
      const b = S.bl.find((b) => b.v == null);
      if (!b) return;
      if (b.j == null) b.j = (R() - 0.5) * 2 * (1 - sk) * 0.42;
      if (S.t >= b.t + b.j) this.go(S, (x) => x === b);
    },
  };

  // Campus visit: remember what he asked to see.
  const STOPS = ["Stadium", "Weight room", "Library", "Locker room", "Dining hall", "Dorm"];
  SC.visit = {
    how: "He tells you what he wants to see. Then tap those places in the same order. Two rounds.",
    flat: 1,
    init(S) {
      S.rd = 0;
      S.right = 0;
      S.all = 0;
      S.px = S.py = null;
      this.next(S);
    },
    next(S) {
      const n = lv(S, [3, 4], [4, 5], [4, 6])[S.rd];
      S.sq = [0, 1, 2, 3, 4, 5].sort((a, b) => hsh(S.seed + S.rd * 11, a) - hsh(S.seed + S.rd * 11, b)).slice(0, n);
      S.all += n;
      S.ph = "show";
      S.t0 = S.t;
      S.per = lv(S, 0.78, 0.66, 0.56);
      S.i = 0;
      S.bad = null;
      S.hint = `Round ${S.rd + 1} of 2. Watch`;
    },
    cur(S) {
      const i = Math.floor((S.t - S.t0 - 0.35) / S.per);
      return S.ph === "show" && i >= 0 && i < S.sq.length ? i : -1;
    },
    step(S) {
      if (S.q != null) return;
      if (S.ph === "show" && S.t - S.t0 > 0.35 + S.per * S.sq.length) {
        S.ph = "go";
        S.pt = S.t;
        S.hint = "Your turn. Same order";
      }
      if (S.ph === "go" && S.t - S.pt > 2 + S.sq.length * 1.1) {
        S.pop = "He is looking at his phone";
        S.ph = "end";
        S.pt = S.t;
      }
      if (S.ph === "end" && S.t - S.pt > 0.75) {
        if (++S.rd > 1) {
          S.q = S.right / S.all;
          S.word = S.q > 0.95 ? "Perfect host" : S.q > 0.6 ? "He had fun" : S.q > 0.3 ? "Polite handshake" : "Got lost twice";
        } else this.next(S);
      }
    },
    go(S, k) {
      if (S.q != null || S.ph !== "go" || k < 0 || k > 5) return;
      S.at = k;
      S.hitc = S.ct;
      if (S.sq[S.i] === k) {
        S.i++;
        S.right++;
        sfx("tick");
        if (S.i >= S.sq.length) {
          S.pop = S.rd ? "That is everything" : "He loved it";
          S.ph = "end";
          S.pt = S.t;
        }
      } else {
        S.bad = k;
        S.pop = "Not there";
        S.ph = "end";
        S.pt = S.t;
        sfx("cut");
      }
    },
    box(S, i) {
      const wide = S.W > S.H,
        n = wide ? 3 : 2,
        m = wide ? 2 : 3,
        gw = Math.min(S.W, 900),
        gh = S.H - 70,
        w = gw / n,
        h = gh / m;
      return [(S.W - gw) / 2 + (i % n) * w + 10, 6 + Math.floor(i / n) * h + 6, w - 20, h - 14];
    },
    tap(S, X, Y) {
      for (let i = 0; i < 6; i++) {
        const [x, y, w, h] = this.box(S, i);
        if (X >= x - 8 && X <= x + w + 8 && Y >= y - 6 && Y <= y + h + 6) return this.go(S, i);
      }
    },
    key() {},
    draw(S, c) {
      const K = S.kit.off,
        cur = this.cur(S);
      c.fillStyle = "#2f9e45";
      c.fillRect(0, 0, S.W, S.H);
      c.fillStyle = "#278f3d";
      for (let i = 0; i < S.H / 44; i += 2) c.fillRect(0, i * 44, S.W, 44);
      // brick walks between the buildings
      c.strokeStyle = "#cf9a6b";
      c.lineWidth = 22;
      c.beginPath();
      const B = [0, 1, 2, 3, 4, 5].map((i) => this.box(S, i));
      c.moveTo(S.W / 2, 0);
      c.lineTo(S.W / 2, S.H);
      c.stroke();
      B.forEach(([x, y, w, h], i) => {
        const lit = cur >= 0 && S.sq[cur] === i,
          done = S.ph !== "show" && S.sq.slice(0, S.i).includes(i),
          bad = S.bad === i,
          s = lit && !S.calm ? 1.04 : 1;
        c.save();
        c.translate(x + w / 2, y + h / 2);
        c.scale(s, s);
        c.translate(-w / 2, -h / 2);
        c.beginPath();
        c.roundRect ? c.roundRect(0, 0, w, h, 8) : c.rect(0, 0, w, h);
        c.fillStyle = lit ? "#ffd21f" : done ? "#bfeec9" : bad ? "#ffb3a8" : "#dff0f7";
        c.fill();
        c.save();
        c.clip();
        const bh = h - 38,
          q = Math.min(w / 100, bh / 82);
        c.fillStyle = lit ? "#e8b90c" : "#8fcf8f";
        c.fillRect(0, bh - 10 * q, w, 12 * q + 2);
        c.translate(w / 2 - 50 * q, bh - 80 * q);
        c.scale(q, q);
        this.house(c, i, K);
        c.restore();
        c.fillStyle = INK;
        c.fillRect(0, h - 36, w, 28);
        c.beginPath();
        c.roundRect ? c.roundRect(0, h - 36, w, 36, [0, 0, 8, 8]) : c.rect(0, h - 36, w, 36);
        c.fill();
        c.font = font(Math.min(25, w * 0.16));
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#fff";
        c.fillText(STOPS[i], w / 2, h - 16);
        c.beginPath();
        c.roundRect ? c.roundRect(0, 0, w, h, 8) : c.rect(0, 0, w, h);
        c.lineWidth = lit || done || bad ? 6 : 4;
        c.strokeStyle = bad ? "#d1332a" : done ? "#1f8a43" : INK;
        c.stroke();
        const no = lit ? cur + 1 : done ? S.sq.indexOf(i) + 1 : 0;
        if (no) {
          c.beginPath();
          c.arc(24, 24, 18, 0, TAU);
          c.fillStyle = done ? "#1f8a43" : INK;
          c.fill();
          c.font = font(26);
          c.fillStyle = "#fff";
          c.fillText(String(no), 24, 26);
        }
        c.restore();
      });
      // the recruit walks to wherever you point
      const tg = S.at == null ? (S.W > S.H ? [Math.max(26, B[0][0] - 40), S.H * 0.55] : [S.W / 2, S.H * 0.5]) : [B[S.at][0] + B[S.at][2] * 0.8, B[S.at][1] + B[S.at][3] - 30],
        k = Math.min(1, (S.dt || 0.016) * 9);
      S.px = S.px == null ? tg[0] : S.px + (tg[0] - S.px) * k;
      S.py = S.py == null ? tg[1] : S.py + (tg[1] - S.py) * k;
      this.kid(S, c, S.px, S.py, Math.hypot(tg[0] - S.px, tg[1] - S.py) > 6);
    },
    // each place in a 100 by 80 box
    house(c, i, K) {
      const bx = (x, y, w, h, f0, lw = 3) => {
          c.fillStyle = f0;
          c.fillRect(x, y, w, h);
          if (lw) {
            c.lineWidth = lw;
            c.strokeStyle = INK;
            c.strokeRect(x, y, w, h);
          }
        },
        sh = (p, f0, lw = 3) => {
          c.beginPath();
          p.forEach((q) => c.lineTo(q[0], q[1]));
          c.closePath();
          c.fillStyle = f0;
          c.fill();
          c.lineWidth = lw;
          c.strokeStyle = INK;
          c.stroke();
        },
        el_ = (x, y, a, b, f0, lw = 3) => {
          c.beginPath();
          c.ellipse(x, y, a, b, 0, 0, TAU);
          c.fillStyle = f0;
          c.fill();
          if (lw) {
            c.lineWidth = lw;
            c.strokeStyle = INK;
            c.stroke();
          }
        };
      c.lineJoin = "round";
      if (i === 0) {
        [14, 86].forEach((x) => {
          bx(x - 1.5, 14, 3, 34, INK, 0);
          bx(x - 9, 8, 18, 9, "#fffbe0", 2.5);
        });
        sh([[6, 38], [94, 38], [84, 72], [16, 72]], K.h);
        el_(50, 38, 44, 14, mix(K.h, "#ffffff", 0.35));
        el_(50, 40, 30, 8.5, "#2f9e45", 2.5);
        [38, 50, 62].forEach((x) => bx(x - 0.7, 33, 1.4, 14, "#fff", 0));
        [26, 42, 58, 74].forEach((x) => bx(x - 5, 56, 10, 15, INK, 0));
      } else if (i === 1) {
        bx(12, 26, 76, 46, "#6d7682");
        bx(8, 20, 84, 9, K.h);
        bx(24, 40, 52, 5, "#d8dee4", 2);
        [22, 32, 64, 74].forEach((x, j) => bx(x - 1, j % 3 ? 32 : 35, 6, j % 3 ? 21 : 15, "#22272f", 2));
        bx(42, 56, 16, 16, "#22272f", 2.5);
      } else if (i === 2) {
        sh([[8, 32], [50, 8], [92, 32]], "#e9dcc0");
        bx(12, 32, 76, 40, "#f4ead2");
        [20, 36, 58, 74].forEach((x) => bx(x, 34, 7, 34, "#ffffff", 2.5));
        bx(46, 44, 9, 28, "#7d4b2c", 2);
        bx(8, 68, 84, 5, "#cbb992", 2.5);
        sh([[40, 26], [50, 21], [60, 26], [50, 30]], "#2a7de1", 2);
      } else if (i === 3) {
        bx(12, 18, 76, 54, "#39424f");
        [16, 40, 64].forEach((x) => bx(x, 22, 20, 46, "#9aa5b1", 2.5));
        sh([[43, 28], [47, 26], [53, 26], [57, 28], [59, 36], [55, 36], [55, 50], [45, 50], [45, 36], [41, 36]], K.h, 2.5);
        c.font = font(14);
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        c.fillStyle = K.st;
        c.fillText("1", 50, 46);
        [26, 74].forEach((x) => el_(x, 34, 7, 7, x < 50 ? K.h : K.st, 2.5));
        [26, 74].forEach((x) => bx(x - 6, 56, 12, 5, "#f7f7f4", 2));
      } else if (i === 4) {
        bx(12, 30, 76, 42, "#b5482f");
        for (let j = 0; j < 8; j++) bx(8 + j * 10.5, 24, 10.5, 12, j % 2 ? "#fff" : "#e2402f", 2);
        el_(34, 54, 13, 13, "#fff", 2.5);
        el_(34, 54, 6, 6, "#f0b429", 2);
        bx(56, 44, 22, 28, "#f4ead2", 2.5);
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(62, 48);
        c.lineTo(62, 66);
        c.moveTo(71, 48);
        c.lineTo(71, 66);
        c.stroke();
      } else {
        bx(22, 8, 56, 64, "#c56a45");
        bx(18, 4, 64, 7, "#7d3a22");
        for (let r_ = 0; r_ < 3; r_++) for (let q = 0; q < 3; q++) bx(28 + q * 16.5, 16 + r_ * 14, 11, 9, (r_ + q) % 2 ? "#ffe08a" : "#a9d8f0", 2);
        bx(44, 58, 12, 14, "#4a2a19", 2.5);
      }
    },
    // a kid in a hoodie, no helmet
    kid(S, c, X, Y, walk) {
      const s = Math.min(1.25, S.H / 620),
        a = walk ? Math.sin(S.ct * 16) * 6 : 0,
        sk = S.sk || "#7d4b2c",
        K = S.kit.off;
      c.save();
      c.translate(X, Y - (walk ? Math.abs(a) * 0.7 : 0));
      c.scale(s, s);
      c.lineCap = "round";
      const ln = (p, w, col) => {
        [
          [w + 5, INK],
          [w, col],
        ].forEach(([q, z]) => {
          c.lineWidth = q;
          c.strokeStyle = z;
          c.beginPath();
          c.moveTo(p[0], p[1]);
          c.lineTo(p[2], p[3]);
          c.stroke();
        });
      };
      ln([-6, -22, -7 + a, -3], 8, "#2b3a55");
      ln([6, -22, 7 - a, -3], 8, "#2b3a55");
      ln([-14, -46, -19 - a * 0.6, -28], 7, K.h);
      ln([14, -46, 19 + a * 0.6, -28], 7, K.h);
      c.beginPath();
      c.moveTo(-15, -52);
      c.lineTo(15, -52);
      c.lineTo(13, -20);
      c.lineTo(-13, -20);
      c.closePath();
      c.lineWidth = 5;
      c.lineJoin = "round";
      c.strokeStyle = INK;
      c.stroke();
      c.fillStyle = K.h;
      c.fill();
      c.fillStyle = K.st;
      c.fillRect(-9, -42, 18, 5);
      const cir = (x, y, r_, f0, o = 1) => {
        c.beginPath();
        c.arc(x, y, r_, 0, TAU);
        if (o) {
          c.lineWidth = 5;
          c.stroke();
        }
        c.fillStyle = f0;
        c.fill();
      };
      cir(0, -66, 14, "#1d1512");
      cir(0, -63, 11.5, sk, 0);
      cir(-4.5, -64, 2, INK, 0);
      cir(4.5, -64, 2, INK, 0);
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, -61, 5, S.bad != null ? Math.PI * 1.15 : 0.2, S.bad != null ? Math.PI * 1.85 : Math.PI - 0.2);
      c.stroke();
      c.restore();
    },
    fin: () => 0.5,
    bot(S, sk) {
      if (S.ph === "go" && S.t - S.pt > 0.45 && !(S.bt > S.t)) {
        S.bt = S.t + 0.38;
        this.go(S, R() < 0.5 + sk * 0.5 ? S.sq[S.i] : (S.sq[S.i] + 1) % 6);
      }
    },
  };

  /* ---------- sound: see sound.js ---------- */
  const sfx = (k, v) => SND.play(k, v),
    hush = () => SND.off();

  /* ---------- power-up art ---------- */
  // each power: its light, a solid mark and a line mark, all on a 48 grid
  const ICON = {
    freight: ["#e8a24a", "M9 17h20l9 9v9H9Z", "M5 21H2M6 28H1M13 40a3 3 0 1 0 .1 0M31 40a3 3 0 1 0 .1 0"],
    light: ["#f2d85c", "M27 4 11 27h11l-3 17 18-25H25Z", ""],
    hang: ["#9fd3f0", "M24 7l9 11h-6v9h-6v-9h-6Z", "M9 38q15-11 30 0"],
    ghost: ["#cfd8e6", "M13 41V21a11 11 0 0 1 22 0v20l-5.500-4-5.500 4-5.500-4Z", "M20 21v3M28 21v3"],
    laser: ["#ff8a6b", "M35 13a6 6 0 1 1-.1 0", "M6 37 28 22M6 30l12-8M14 41l14-10"],
    magnet: ["#ef7f77", "M10 9h8v16a6 6 0 0 0 12 0V9h8v16a14 14 0 0 1-28 0Z", "M10 15h8M30 15h8"],
    quake: ["#d9b88a", "M6 13h36v5H6Z", "M24 20l-5 8 8 5-5 10M15 24l-6 9M34 23l6 11"],
    boots: ["#b9a2ea", "M15 7h11v17l13 6v8H15Z", "M12 43h28"],
    arms: ["#f0b98a", "M31 13l4-4 3 3-2 4 6-1 1 5-7 5-7-3Z", "M5 37 30 21"],
    icev: ["#a9e0ff", "", "M24 6v36M8.500 15l31 18M39.500 15l-31 18M24 13l-5-4M24 13l5-4M24 35l-5 4M24 35l5 4"],
    stop: ["#dfe6ee", "", "M24 7a17 17 0 1 1-.1 0M24 14v10l7 5"],
    clones: ["#a8d5a2", "M24 9a5 5 0 1 1-.1 0ZM16 40V25q0-5 8-5t8 5v15Z", "M8 36V25q0-3 4-4M40 36V25q0-3-4-4"],
    meteor: ["#ff9d5c", "M31 22a9 9 0 1 1-.1 0", "M5 7l17 17M15 5l12 12M5 17l12 12"],
    noise: ["#e8c65a", "M8 20h8l14-9v26l-14-9H8Z", "M35 18q4 6 0 12M40 13q8 11 0 22"],
    wall: ["#d98e73", "M7 13h15v7H7ZM26 13h15v7H26ZM7 32h15v7H7ZM26 32h15v7H26ZM15 22.500h18v7H15Z", ""],
  };
  const icon = (k, s = 40) =>
    `<svg class="ar_ic" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><circle cx="24" cy="24" r="23" fill="#10161e"/><circle cx="24" cy="24" r="22" fill="none" stroke="${ICON[k][0]}" stroke-width="2"/><g transform="translate(5 5) scale(.79)"><path d="${ICON[k][1]}" fill="#f3efe4"/><path d="${ICON[k][2]}" fill="none" stroke="${ICON[k][0]}" stroke-width="3"/></g></svg>`;

  /* ---------- the overlay that runs a moment ---------- */
  let S = null,
    el = null,
    scale = 2,
    raf = 0;
  const WK = ["sled", "film", "gaunt", "visit"];
  const quiet = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Everything a scene needs to know about the snap, read from the live game. kind is a scene in SC; on offense it is settled by the play picked.
  function scene(kind, x = {}) {
    const L = G.live,
      wk = WK.includes(kind),
      s = {
        kind,
        t: 0,
        ct: 0,
        fx: [],
        diff: G.rules.diff,
        calm: quiet(),
        phase: "ready",
        seed: Math.floor(R() * 99999),
        free: Math.floor(R() * 4),
        keys: IN.pc,
        sky: ["day", "dusk", "night", "dusk", "night", "day"][(G.w + G.u) % 6],
        cx: 0,
        out: null,
        q: null,
      };
    if (wk || !L) {
      const k = kit(G.u, 1);
      return Object.assign(
        s,
        {
          home: G.u,
          away: G.u,
          ot: G.u,
          dt: G.u,
          kit: { off: k, def: k },
          wxk: "clear",
          goal: 40,
          sky: kind === "film" || kind === "gaunt" ? "day" : "dusk",
          pl: {},
          r: {},
        },
        x,
      );
    }
    const u = L.u,
      D_ = L.dec || {},
      ds_ = kind === "stop" || kind === "block" || (kind === "pile" && x.flip),
      o = ds_ ? 1 - u : u,
      d = 1 - o,
      A_ = rate(L.t[o]).u,
      B = rate(L.t[d]).u,
      Q = lineup(),
      O = Q[o],
      D = Q[d],
      two = D_.k === "two",
      rt = kind === "ret",
      pu = rt && D_.c === "pu",
      go = two ? 3 : rt ? (pu ? cl(L.y + (L.pn || 40), 20, 97) : 96 - Math.floor(hsh(L.np, 3) * 5)) : 100 - L.y,
      call = ds_ ? D_.oc || (R() < ctx(o).pr ? "pass" : "run") : null,
      st = kind === "stop" ? D_.st || stopFor(call, x.want) : null;
    return Object.assign(
      s,
      {
        home: L.t[0],
        away: L.t[1],
        ot: L.t[o],
        dt: L.t[d],
        kit: { off: kit(L.t[o], o === 0), def: kit(L.t[d], d === 0) },
        wxk: L.wx.k,
        // the real spot: g yards to the goal line, ds to the marker
        g: go,
        ds: two ? 3 : L.ds,
        y0: 100 - go,
        flip: ds_ && kind !== "block",
        ret: rt,
        ko: rt && !pu,
        two,
        los: rt ? null : 0,
        fd: kind === "kick" || kind === "block" || rt || two || L.ds >= go ? null : L.ds,
        goal: go,
        dist: 117 - L.y,
        call,
        ...(st ? { def: st[0], vr: st[1] } : {}),
        r: {
          qb: A_[0],
          wr: A_[2],
          ol: A_[4],
          rb: A_[1],
          k: A_[9],
          dl: B[5],
          pd: (B[7] + B[8]) / 2,
          rd: B[6],
          o: rate(L.t[o]).o,
          d: rate(L.t[d]).d,
        },
        Q: { o: O, d: D },
        pl: {
          qb: O[0][0],
          wr: [O[2][0], O[2][2] || O[2][1], O[2][1]],
          rb: O[1][0],
          k: O[9][0],
          cb: [D[7][0], D[8][0], D[7][1]],
          def: [D[6][0], D[6][1], D[8][0], D[8][1]],
          lb: D[6][0],
          dl: D[5],
        },
      },
      x,
    );
  }
  const TITLE = {
    play: "Your snap",
    how: "How you play",
    kick: "The kick",
    stop: "Your defense",
    ret: "The return",
    jump: "The jump ball",
    pile: "The trenches",
    block: "Block it",
    sled: "Thursday practice",
    film: "Tape night",
    gaunt: "Tuesday practice",
    visit: "Campus visit",
  };
  const btn = (a, t, c = "") => `<button class="${c}" data-ar="${a}">${t}</button>`;
  // who has the edge, in one line and with real ratings
  function edge(s) {
    if (SC[s.kind].h) return howOf(s); // CAMP: always says how it is played
    const r = s.r,
      p = s.pl,
      n = (q, w) => (q ? `${sn(q.n)} (${q.o})` : w);
    return (
      {
        play: () => `${n(p.qb, "Your quarterback")}, ${n(p.rb, "your back")} and ${n(p.wr[0], "your receiver")}. Your line is ${Math.round(r.ol)}, their front ${Math.round(r.dl)}.`,
        kick: () => `${n(p.k, "Your kicker")} from ${s.dist} yards. Wind ${s.mph} mph.`,
        stop: () => DEF[s.def].x,
        block: () => `${n(p.k, "Their kicker")} from ${s.dist} yards.`,
        ret: () => `${n(p.rb, "Your return man")} against ${Math.round(r.rd)} coverage.`,
        jump: () => `${n(p.wr[0], "Your receiver")} up against ${n(p.cb[0], "their corner")}.`,
        pile: () => (s.flip ? `${n(p.lb, "Your linebacker")} and the front against a ${Math.round(r.ol)} line.` : `Your line is ${Math.round(r.ol)}. Theirs is ${Math.round(r.dl)}.`),
        gaunt: () => "Do well and the week pays you a power.",
        visit: () => `${s.rn} wants a tour. A good one is worth up to 4 points of interest.`,
        sled: () => "Do well and the week pays you a power.",
        film: () => "Get two of three and a recruit on your board gets a free film grade and a warmer feeling about you.",
      }[s.kind] || (() => "")
    )();
  }
  // how it is played, in the words of what he is holding: pc is the line for a computer where one was written
  const howOf = (s) => {
    const o = s.kind === "stop" || (s.kind === "pile" && s.flip) ? DEF[s.def] : s.play && BOOK[s.play] ? BOOK[s.play] : SC[s.kind];
    return IN.pc && o.pc ? o.pc : IN.say(o.how);
  };
  const hkey = (s) => (s.kind === "stop" ? "d_" + s.def : s.play || s.kind);
  // A play the way it looks on the whiteboard.
  const chalk = (k) => {
    const b = BOOK[k];
    return `<svg class="ar_ck" viewBox="0 0 100 60" aria-hidden="true"><g class="d">${[
      [34, 23],
      [45, 23],
      [56, 23],
      [67, 23],
      [30, 14],
      [50, 14],
      [70, 14],
    ]
      .map(([x, y]) => `<path d="m${x - 2} ${y - 2} 4 4m0-4-4 4"/>`)
      .join("")}</g><g class="o">${[34, 42, 50, 58, 66].map((x) => `<circle cx="${x}" cy="31" r="2.600"/>`).join("")}<circle cx="50" cy="39" r="2.600"/><circle cx="50" cy="47" r="2.600"/><circle cx="14" cy="31" r="2.600"/><circle cx="86" cy="31" r="2.600"/><circle cx="26" cy="33" r="2.600"/></g><g class="r">${(b.a || [])
      .map((d) => {
        const n = d.replace("M", "").split(" ").map(Number),
          l = n.length,
          a = Math.atan2(n[l - 1] - n[l - 3], n[l - 2] - n[l - 4]),
          e = (q) => `${(n[l - 2] - Math.cos(a + q) * 6).toFixed(1)} ${(n[l - 1] - Math.sin(a + q) * 6).toFixed(1)}`;
        return `<path d="${d.replace(/^M(\S+ \S+) /, "M$1L")}"/><path d="M${e(0.55)}L${n[l - 2]} ${n[l - 1]}L${e(-0.55)}"/>`;
      })
      .join("")}</g></svg>`;
  };
  const HOW3 = [
    ["Big moments", "About five snaps a game land on you. The staff has the rest."],
    ["Every offensive snap", "Pick the play and run it, every time you have the ball. Sim ahead whenever you like."],
    ["Every snap, both sides", "Offense and defense. All of it is yours, and so is the blame."],
  ];
  const chip = (s) => {
    // what you could start this snap with: a man on fire brings his own, or one out of the bag
    if (s.wk || s.kind === "how") return "";
    const k = s.play || s.kind,
      f = SC[s.kind] === FIELD ? (s.kind === "stop" ? "stop" : s.kind === "ret" ? "ret" : "play") : s.kind,
      h = held().filter((p) => PW[p].k.includes(f));
    void k;
    return h.length
      ? `<div class="ar_pw" role="group" aria-label="Powers in the bag">${h.map((k) => `<button data-ar="pw|${k}" aria-pressed="${s.pick === k}">${icon(k, 30)}<span>${PW[k].s}</span></button>`).join("")}</div>${s.pick ? `<p class="ar_pd">${PW[s.pick].x} Use it whenever you want during the snap.</p>` : ""}`
      : "";
  };
  function panel() {
    const s = S,
      f0 = el.querySelector(".ar_f"),
      L = G.live,
      D = L && !L.over && L.dec,
      every = D && D.every,
      fires = L && L.hot && !s.wk ? Object.keys(L.hot).map((i) => [his_(i, L.hot[i][1]), L.hot[i][1]]).filter((x) => x[0]) : [];
    let h = "";
    f0.className = "ar_f";
    if (s.phase === "ready") {
      if (s.kind === "how")
        h = `<h2>${D.h}</h2><div class="ar_hw">${HOW3.map((x, i) => `<button data-ar="how|${i}" class="${i ? "" : "ar_go gold"}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join("")}</div><p class="ar_pd">${D.x}</p>`;
      else if (s.opts) {
        // the huddle
        if (every) f0.classList.add("ar_q");
        const d4 = every && L.dn === 4,
          fgd = 117 - L.y,
          fp = d4 && fgP(L.y, s.r.k),
          fire = fires.filter((x) => x[1] === L.u);
        h = `<h2>${D.k === "arc" ? D.h : s.lab}</h2>${fire.length ? `<p class="ar_hot">On fire: ${fire.map((x) => sn(x[0].n)).join(" and ")}</p>` : ""}<div class="ar_bk ${s.opts.length < 3 ? "n" + s.opts.length : ""}" role="group" aria-label="Pick a play">${s.opts
          .map((k, i) => `<button data-ar="play|${k}" class="${i || (d4 && D.c !== "go" && D.c) ? "" : "ar_go"}">${chalk(k)}<b>${BOOK[k].n}</b><span>${BOOK[k].x}</span></button>`)
          .join("")}</div>${
          d4
            ? `<div class="ar_k4">${!L.ot ? `<button data-ar="punt" class="${D.c === "pu" ? "ar_go" : ""}">Punt</button>` : ""}${fp > 0.05 ? `<button data-ar="fgk" class="${D.c === "fg" ? "ar_go" : ""}">Kick from ${fgd}, ${pc(fp)}</button>` : ""}</div>`
            : ""
        }${chip(s)}${every ? `<div class="ar_sm"><button data-ar="simd">Sim to next drive</button><button data-ar="simr">Sim the rest</button></div>` : `<div class="ar_sm"><button data-ar="skip">Let them play it</button>${s.back ? `<button data-ar="back">Change the call</button>` : ""}</div>`}`;
      } else if (s.side && s.side.k) {
        h = `${SLG.card(s)}<div class="ar_b">${btn("start", "Start", "ar_go")}${btn("skip", "Skip it", "ar_no")}</div>`; // SIDE
      } else {
        const seen = (G.ar_seen || []).includes(s.wk ? s.kind : hkey(s)),
          fire = fires.filter((x) => (s.kind === "stop" ? x[1] !== L.u : x[1] === L.u));
        if (every) f0.classList.add("ar_q");
        h = `<p class="ar_k">${s.kind === "stop" || (s.kind === "pile" && s.flip) ? D.h || s.lab : TITLE[s.kind]}</p><h2>${s.wk ? { sled: "Move the sled", film: "Spot the sleeper", gaunt: "Run the gauntlet", visit: s.rn }[s.kind] || SC[s.kind].h || s.lab : s.kind === "stop" || (s.kind === "pile" && s.flip) ? DEF[s.def].n : D && D.k === "arc" ? D.h : s.lab}</h2>${
          seen ? `<p>${edge(s)}</p>` : `<p class="ar_how">${howOf(s)}</p>`
        }${fire.length ? `<p class="ar_hot">${s.kind === "stop" ? "Look out for" : "On fire:"} ${fire.map((x) => sn(x[0].n)).join(" and ")}</p>` : ""}${chip(s)}${s.kind === "stop" && !s.wk ? loudV("ar") : ""}<div class="ar_b">${btn("start", s.wk ? "Start" : { kick: "Line it up", stop: "Get set", ret: "Catch it", block: "Line up", pile: "Dig in" }[s.kind] || "Snap it", "ar_go")}${every ? "" : btn("skip", s.wk ? "Not this week" : "Let them play it", "ar_no")}${s.back && !every ? btn("back", "Change the call", "ar_no") : ""}</div>${every ? `<div class="ar_sm"><button data-ar="simd">Sim to next drive</button><button data-ar="simr">Sim the rest</button></div>` : ""}`;
      }
    } else if (s.phase === "pause")
      h = `<h2>Paused</h2><p>${s.side && s.side.k ? "The game is waiting for you." : s.wk ? (s.kind === "visit" ? "He can wait a minute." : "The drill will wait.") : s.ph === "air" ? "The ball is in the air." : s.flip && owed(s) ? "He is loose. Walk off now and he scores." : s.kind === "stop" || s.flip ? free_(G.live) >= 100 - G.live.y ? "Walk off now and they score." : `Walk off now and they take ${free_(G.live)} yards${free_(G.live) >= G.live.ds ? " and a first down" : ""}.` : "Give up now and you lose six yards and the down."}</p><div class="ar_b">${btn("resume", "Resume", "ar_go")}${!s.wk && s.ph === "air" ? "" : btn("quit", s.wk ? "Stop here" : s.flip ? "Walk off" : "Give up on it", "ar_no")}</div>`;
    else if (s.phase === "result") h = result();
    f0.innerHTML = h;
    f0.hidden = !h;
    el.dataset.ph = s.phase;
    el.dataset.k = s.wk ? "w" : "p";
    const b = f0.querySelector(".ar_go");
    if (b) b.focus({ preventScroll: true });
    acts_();
  }
  // why the ball was not caught, in words he can use on the next one
  function why_(s) {
    const b = s.b;
    if (s.flip || !b || SC[s.kind] !== FIELD || b.v == null) return "";
    return b.v === 0 ? "He was covered" : b.tq ? "Knocked loose" : IN.say("Tap when the ring closes");
  }
  function headline(s) {
    const o = s.out || {},
      z = s.res || {};
    if (s.wk) return s.word;
    if (o.ret) return o.td ? "Touchdown" : o.ko ? (o.y > 50 ? `To their ${100 - o.y}` : o.y === 50 ? "To midfield" : `Out to the ${o.y}`) : o.g > 0 ? `${o.g} yard${o.g === 1 ? "" : "s"} back` : "No return";
    if (s.kind === "kick") return o.pts && o.pts[o.o] === 3 ? "It is good" : "No good";
    if (s.kind === "block") return o.pts && o.pts[o.o] === 3 ? "It is good" : s.got ? "Blocked" : "No good";
    if (s.two) return o.two ? "Two points" : "No good";
    if (o.sf) return o.mine ? "Safety, them" : "Safety";
    if (o.td) return o.mine ? "Touchdown" : "They score";
    if (o.e === "int" || o.e === "six") return o.mine ? "Picked off" : "Interception";
    if (o.e === "sk") return o.mine ? "Sacked" : "Sack";
    if (o.e === "fum") return o.mine ? "Fumble" : "Ball is out";
    if (o.rev) return "Under review";
    if (o.fd) return o.mine ? `First down, ${plural(o.g, "yard")}` : `They get ${o.g}`;
    if (o.e === "inc") return o.mine ? "Incomplete" : z.w ? "Incomplete" : s.flip ? "Broken up" : why_(s) || "Broken up";
    return o.g > 0 ? `${o.g} yard${o.g === 1 ? "" : "s"}${o.mine ? "" : ", no more"}` : o.g < 0 ? `Loss of ${-o.g}` : "No gain";
  }
  // Three true things about the snap, nothing predicted.
  function facts(s) {
    const o = s.out || {},
      a = [];
    if (s.wk || !s.out) return "";
    if (SC[s.kind] === FIELD) {
      const g = o.g || 0;
      a.push([o.ko && !o.td ? o.y - s.y0 : g, Math.abs(o.ko && !o.td ? o.y - s.y0 : g) === 1 ? "yard" : "yards"]);
      if (!s.flip) {
        a.push([s.beat || 0, s.beat === 1 ? "man beaten" : "men beaten"]);
        a.push([s.mph || 0, "mph, top speed"]);
      } else a.push([s.t.toFixed(1), "seconds"], [Math.max(0, (o.ds0 || s.ds) - g), "yards short"]);
      if (s.flip && (o.fd || o.td)) a.pop();
      if (s.b && s.res && s.res.t === "C" && !s.flip) a.splice(1, 1, [Math.max(0, Math.round(s.b.pz)), "yards in the air"]);
    } else if (s.kind === "kick" || s.kind === "block") a.push([s.dist, "yards"], ...(s.kind === "kick" && s.mph ? [[s.mph, "mph of wind"]] : []));
    else if (s.kind === "pile") a.push([o.g || 0, "yards"], [s.good_ || 0, "clean drives of nine"]);
    else a.push([o.g || 0, "yards"], [s.T ? s.T.toFixed(1) : 0, "seconds in the air"]);
    return `<div class="ar_ft">${a.map((x) => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("")}</div>`;
  }
  function result() {
    const s = S,
      o = s.out || {},
      g = s.wk ? s.q >= 0.6 : o.good;
    return `<p class="ar_k">${s.wk || !(s.play || s.def) ? TITLE[s.kind] : s.flip ? DEF[s.def].n : BOOK[s.play].n}</p><h2 class="${g ? "ar_w" : "ar_l"}">${headline(s)}</h2><p>${s.wk ? s.say || "" : o.tx || ""}</p>${facts(s)}${s.won ? `<div class="ar_won">${icon(s.won, 44)}<p><b>${PW[s.won].n}</b>${PW[s.won].x}</p></div>` : ""}<div class="ar_b">${btn("close", s.wk ? (s.side && s.side.k ? "Back to the game" : G.live ? "Back to the stadium" : "Back to campus") : "Keep going", "ar_go")}</div>`;
  }
  function size() {
    // camp: its games keep the clue strip above the picture, so the picture is what the canvas really covers
    el.classList.toggle("ar_own", !!SC[S.kind].own);
    const b = el.querySelector("canvas").getBoundingClientRect(),
      cv = el.querySelector("canvas");
    S.dpr = Math.min(scale, devicePixelRatio || 1);
    S.W = Math.max(280, Math.round(b.width));
    S.H = Math.max(260, Math.round(b.height));
    cv.width = S.W * S.dpr;
    cv.height = S.H * S.dpr;
    camera(S);
    S.bg = null;
  }
  // The stands are painted for a few distances and kept for the whole game; in between they are simply drawn closer.
  const BG = new Map(),
    FAR = [26, 38, 56, 82, 122, 170, 230];
  function stands(s, c, fr) {
    const d = s.goal + 14 - s.cz,
      fld = SC[s.kind].fld,
      far = FAR.find((x) => x >= d) || FAR[6],
      id = [s.W, s.H, s.dpr, s.home, s.away, s.sky, s.wx, fld ? 1 : 0, far, far < 57 ? 0 : fr].join();
    let b = BG.get(id);
    if (!b) {
      const g = s.goal,
        z = s.cz,
        x = s.cx,
        h = s.ch;
      const hr = s.hor;
      if (fld) {
        s.ch = 14;
        // the stand is painted for a level look and set down on the wall, so it is as sharp as the men
        s.hor = Math.round(s.H * (s.W < s.H ? 0.17 : 0.15));
      }
      s.goal = far - 14 - 14.5;
      s.cz = -14.5;
      s.cx = 0;
      b = [bowl(s, fr), s.wy];
      s.goal = g;
      s.cz = z;
      s.cx = x;
      s.ch = h;
      s.hor = hr;
      if (BG.size > 7) BG.delete(BG.keys().next().value);
      BG.set(id, b);
    }
    if (fld) {
      // the wall stands where the grass ends, whatever height we are looking from
      s.wy = s.hor + (s.ch * s.F) / Math.max(12, d);
      const q = Math.max(far / Math.max(12, d), s.wy / b[1]),
        x0 = s.W / 2 - cl((s.cx || 0) * (s.F / d) * 0.35, -s.W * (q - 1) * 0.5, s.W * (q - 1) * 0.5);
      c.drawImage(b[0], x0 - (s.W / 2) * q, s.wy - b[1] * q, s.W * q, s.H * q);
      return;
    }
    const k = far / Math.max(12, d),
      X = s.W / 2 - (s.cx || 0) * (s.F / d) * 0.35;
    s.wy = Math.min(s.H * 0.72, s.hor + (b[1] - s.hor) * k);
    c.drawImage(b[0], X - (s.W / 2) * k, s.hor - s.hor * k, s.W * k, s.H * k);
    if (k * s.W < s.W + Math.abs(X - s.W / 2) * 2) c.drawImage(b[0], 0, 0, s.W, s.H);
  }
  function paint_() {
    const s = S,
      c = el.querySelector("canvas").getContext("2d");
    c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    // with a sheet over the lower half the camera stands farther back, and walks in at the snap
    const fld = SC[s.kind].fld,
      ch0 = s.ch,
      up = (fld || s.kind === "pile" || s.kind === "jump") && s.W < s.H && (s.phase === "ready" || s.phase === "result") ? (fld ? 1 : s.flip ? 11 : 15) : 0,
      cz0 = s.cz;
    s.lf = s.lf == null ? up : s.lf + (up - s.lf) * Math.min(1, (s.dt || 0.016) * 7);
    if (fld) s.ch *= 1 - 0.5 * s.lf;
    else s.cz -= s.lf;
    const loud = s.phase === "live" || s.phase === "fin" ? 0.22 : 0.45,
      fr = s.calm ? 0 : Math.floor(s.ct / loud) % 2;
    if (!SC[s.kind].flat) stands(s, c, fr);
    if (!s.calm && s.phase !== "ready" && !s.wk) {
      // camera flashes in the far stand
      for (let i = 0; i < 5; i++) {
        const n = Math.floor(s.ct * 9) + i * 31;
        if (hsh(n, 77) < 0.45) {
          c.fillStyle = "rgba(255,255,255,.95)";
          c.beginPath();
          c.arc(hsh(n, 78) * s.W, s.hor * 0.45 + hsh(n, 79) * Math.max(10, s.wy - s.hor * 0.7), 2 + hsh(n, 80) * 2, 0, TAU);
          c.fill();
        }
      }
    }
    if (s.shake > 0 && !s.calm) c.translate((R() - 0.5) * 18 * s.shake, (R() - 0.5) * 14 * s.shake);
    if (!SC[s.kind].flat) {
      turf(s, c);
      if (s.kind !== "kick" && s.kind !== "block" && s.goal - s.cz < 125) posts(s, c, s.goal + 10, 6.6);
    }
    SC[s.kind].draw(s, c);
    weather(s, c);
    drawFx(s, c, s.dt || 0);
    s.cz = cz0;
    s.ch = ch0;
    if (s.slowT > 0 && s.phase === "live" && !SC[s.kind].fld) {
      c.fillStyle = "rgba(170,200,226,.16)";
      c.fillRect(-20, -20, s.W + 40, s.H + 40);
    }
  }
  function say_(t, k = "") {
    const f0 = el.querySelector(".ar_fl");
    f0.innerHTML = `<b class="${k}">${t}</b>`;
    el.querySelector(".ar_live").textContent = t;
  }
  // The buttons that sit over the field during a snap.
  function acts_() {
    const e = el.querySelector(".ar_ac"),
      s = S,
      on_ = s.phase === "live" || s.phase === "set",
      h =
        on_ && s.chg && !s.fired
          ? `<button data-ar="fire" class="ar_pb">${icon(s.chg, 40)}<span>${PW[s.chg].s}</span></button>`
          : "";
    const w = on_ && s.kind === "play" && s.ph === "pass" && !(s.P === BOOK.dpass && !s.pa_) ? `<button data-ar="away" class="ar_tw">Throw it away</button>` : "";
    if (e.dataset.h !== h + w) {
      e.dataset.h = h + w;
      e.innerHTML = w + h;
    }
  }
  function power(s = S) {
    // pressed while they are still lining up: it goes off at the snap
    if (s && s.phase === "set" && s.chg) s.arm_ = 1;
    if (!s || s.phase !== "live" || s.q != null || !s.chg || s.fired) return;
    s.fired = 1;
    if (s.free_) (G.live.hu = G.live.hu || {})[s.free_] = G.live.np;
    else {
      const h = held(),
        i = h.indexOf(s.chg);
      if (i >= 0) h.splice(i, 1);
    }
    if (SC[s.kind].fld) fire(s, s.chg, s.flip ? s.me : s.ph === "run" ? s.car : s.pa_ || s.qb);
    else {
      s.pop = PW[s.chg].n;
      s.popk = "pw";
      sfx("power");
      if (SC[s.kind].pow) SC[s.kind].pow(s, s.chg);
    }
    if (el) acts_();
  }
  function hud() {
    const s = S,
      b = SC[s.kind].bar && s.phase === "live" ? SC[s.kind].bar(s) : null,
      e = el.querySelector(".ar_bar"),
      t = el.querySelector(".ar_tip"),
      h = SC[s.kind].own ? SC[s.kind].tell(s) : s.teach && s.phase !== "ready" && s.t < 2.4 && s.q == null ? s.teach : s.phase === "live" ? s.hint : s.phase === "fin" ? s.why || "" : "";
    e.hidden = !b;
    if (b) {
      e.firstChild.textContent = b[0];
      e.lastChild.firstChild.style.width = cl(b[1] * 100, 0, 100) + "%";
      e.classList.toggle("hot", b[1] < 0.34);
    }
    const w = IN.say(h);
    if (t.textContent !== w) t.textContent = w;
    acts_();
  }
  function frame(now) {
    if (!S) return;
    raf = requestAnimationFrame(frame);
    const s = S,
      dt = cl((now - (s.last || now)) / 1000, 0, 0.05);
    s.last = now;
    if (s.phase === "pause" || document.hidden) return;
    // A slow phone gets fewer pixels rather than a choppy game.
    if (dt > 0) {
      s.lag = (s.lag == null ? 0.016 : s.lag) * 0.95 + dt * 0.05;
      if (s.lag > 0.027 && scale > 1 && s.ct > 0.8) {
        scale = Math.max(1, scale - 0.5);
        s.lag = 0.016;
        const cz = s.cz;
        size();
        s.cz = cz;
      }
    }
    advance_(dt);
    if (S) {
      paint_();
      hud();
    }
  }
  // One tick of the moment. Kept apart from drawing.
  function advance_(dt) {
    const s = S,
      M = SC[s.kind];
    s.dt = dt;
    s.ct += dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
    // every snap yours: once you know the job, the defense lines up by itself
    if (s.phase === "ready" && s.go_ > 0 && (s.go_ -= dt) <= 0) return start();
    if (s.phase === "set") {
      s.st -= dt;
      if (s.st <= 0) {
        s.phase = "live";
        if (M.fld) sfx("snap");
        el.dataset.ph = "live";
        el.querySelector(".ar_fl").innerHTML = "";
        if (s.arm_) power();
      }
    } else if (s.phase === "live") {
      // while you are picking your spot, time holds its breath, but not forever
      if (s.aim) s.aimL = (s.aimL || 0) + dt;
      const v = (s.slowT > 0 && !M.fld ? 0.5 : 1) * (s.calm ? 0.78 : 1) * (s.aim && s.aimL < 1.8 ? 0.35 : 1);
      if (s.slowT > 0 && !M.fld) s.slowT -= dt;
      s.t += dt * v;
      M.step(s, dt * v);
      if (s.pop) {
        say_(s.pop, s.popk || "sm");
        s.pop = s.popk = "";
      }
      if (s.q != null) over_();
      else note_(s);
    } else if (s.phase === "fin") {
      s.ft += dt;
      M.step(s, dt);
      if (s.pop) {
        say_(s.pop, "sm");
        s.pop = "";
      }
      if (!s.told && s.ft > s.len * (M.fld ? 0.36 : 0.62)) {
        s.told = 1;
        const g = s.wk ? s.q >= 0.6 : s.out.good;
        say_(headline(s), g ? "win" : "bad");
        s.why = s.out && /int|six/.test(s.out.e || "") && !s.out.mine ? why_(s) : "";
        sfx(g ? (s.out && s.out.td ? "td" : "cheer") : "groan");
        const o = s.out || {},
          t = T[s.wk ? G.u : g ? G.u : s.ot === G.u ? s.dt : s.ot];
        if (g && (s.wk || o.td || o.two || s.kind === "kick")) confetti(s, 90, [t.c1, alt(t), "#ffffff"]);
      }
      // a snap on the field ends when it ends: no card to dismiss
      const q = s.quick || (M.fld && !s.wk);
      if (s.ft > s.len + (q ? 0.12 : 0.55)) {
        if (q) return finish_();
        s.phase = "result";
        panel();

      }
    }
  }
  // every snap yours: no card to dismiss, straight back to the huddle
  function finish_() {
    const f0 = S.on.close;
    shut();
    if (f0) f0();
  }
  // The hands are done. The game is told what happened, and saved, before the finish is shown.
  function over_() {
    const s = S;
    if (s.word && !s.wk && !SC[s.kind].fld) say_(s.word, "sm");
    s.out = s.done({ q: s.q, call: s.call, word: s.word }) || {
      good: s.q >= 0.5,
      pts: [0, 0],
      o: 0,
      g: s.q >= 0.5 ? 8 : 0,
      ps: false,
      fd: s.q >= 0.5,
      mine: s.kind !== "stop",
      tx: "",
    };
    s.ft = 0;
    s.len = SC[s.kind].fin(s);
    s.phase = "fin";
    el.dataset.ph = "fin";
    acts_();
  }
  function head(s) {
    const L = G.live;
    if (s.wk || !L)
      return `<div class="ar_t" style="${tc(G.u)}">${helm(G.u, 36)}<b>${T[G.u].a}</b></div><div class="ar_c"><b>${TITLE[s.kind]}</b></div>`;
    const t = (i) =>
      `<div class="ar_t" style="${tc(L.t[i])}">${helm(L.t[i], 36)}<span>${T[L.t[i]].a}</span><b>${L.s[i]}</b></div>`;
    return `${t(0)}<div class="ar_c"><b>${L.ot ? "OT" : clk(L.c)}</b><span>${L.ot ? "" : `Q${L.q}, `}${s.two ? "the try" : s.kind === "ret" ? (L.dec && L.dec.c === "pu" ? "punt" : "kickoff") : `${ordn(Math.min(4, L.dn))} & ${L.ds >= 100 - L.y ? "goal" : L.ds}`}</span></div>${t(1)}`;
  }
  // Public: run one moment. kind is any word (see kindOf), x overrides scene facts, done({q}) returns what happened (or nothing).
  // on.skip runs for "let them play it", on.back for changing the call, on.close when the player is finished with it.
  function moment(kind, x, done, on = {}) {
    shut();
    x = x || {};
    if (!SC[kind] && kind !== "how") {
      kind = kindOf(kind, !G.live || G.live.p === G.live.u);
      if (/^(run|throw|jump|pile)$/.test(kind) && !x.play && !x.opts) x = { opts: sheet(kind), ...x };
      if (!SC[kind]) kind = "play";
    }
    const how = kind === "how";
    S = scene(how ? "play" : kind, x);
    Object.assign(S, {
      done,
      on,
      wk: WK.includes(kind),
      back: !!on.back,
      lab: on.lab || TITLE[kind],
    });
    // behind the huddle they stand in the first play of the three that lines up on the field
    if (S.kind === "play" && !S.play) S.play = (S.opts || []).find((k) => BOOK[k].set) || "zone";
    el = document.createElement("div");
    el.id = "arc";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", TITLE[kind]);
    el.style.cssText = `--f:${T[G.u].c1};--fo:${onT(T[G.u].c1)}`;
    el.innerHTML = `<header class="ar_h${S.wk ? " ar_wkh" : ""}">${head(S)}<div class="ar_x"><button data-ar="snd" aria-pressed="${!!G.ar_snd}" aria-label="Sound">${spk()}</button><button data-ar="pause" class="ar_ps" aria-label="Pause"><i></i><i></i></button></div></header><div class="ar_s" tabindex="-1"><canvas role="img" aria-label="${TITLE[kind]}"></canvas><div class="ar_bar" hidden><span></span><i><u></u></i></div><p class="ar_tip"></p><div class="ar_fl"></div><div class="ar_ac"></div></div><section class="ar_f"></section><p class="ar_live" aria-live="polite"></p>`;
    document.body.appendChild(el);
    document.documentElement.classList.add("ar_lock");
    $("#app").inert = true;
    size();
    S.nopk = 1;
    SC[S.kind].init(S);
    if (how) S.kind = "how";
    el.addEventListener("click", click);
    const st = el.querySelector(".ar_s");
    st.addEventListener("pointerdown", down);
    st.addEventListener("pointermove", move);
    st.addEventListener("pointerup", lift);
    st.addEventListener("pointercancel", lift);
    panel();
    S.last = 0;
    if (S.quick && S.kind === "stop" && !held().length && (G.ar_seen || []).includes(hkey(S))) S.go_ = 0.7;
    SND.bed(0.55);
    raf = requestAnimationFrame(frame);
    return S;
  }
  const spk = () =>
    `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z" fill="currentColor"/>${G.ar_snd ? '<path d="M16 8q3 4 0 8M19 5q5 7 0 14" stroke="currentColor" stroke-width="2" fill="none"/>' : '<path d="m16 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2"/>'}</svg>`;
  function shut() {
    if (!S) return;
    cancelAnimationFrame(raf);
    S = null;
    hush();
    el.remove();
    el = null;
    document.documentElement.classList.remove("ar_lock");
    $("#app").inert = false;
  }
  // Take play k out of the huddle and line up in it.
  function choose(k) {
    const s = S,
      b = BOOK[k];
    s.play = k;
    s.kind = b.sc || "play";
    // nothing the huddle was showing for another play comes along
    s.hint = "";
    s.lane = null;
    if (s.on.pick) s.on.pick(k);
    start();
  }
  // A man on fire carries his own power, once every eight snaps.
  function ready_(s) {
    const L = G.live;
    s.chg = s.pick || null;
    s.free_ = 0;
    if (!L || !L.hot || s.wk) return;
    const p = s.kind === "pile" || s.kind === "kick" || s.kind === "block" ? null : s.kind === "jump" ? s.pl.wr[0] : s.me && s.me.p;
    const w = [p, !s.flip && s.P && s.P.f === "run" && s.kind === "play" ? (s.car || s.rb || {}).p : null, !s.flip && s.rc ? null : null].find((q) => q && isHot(q));
    if (w && !s.chg && !(L.np - ((L.hu || {})[w.i] || -99) < 18) && !Object.values(L.hu || {}).some((n) => L.np - n < 9)) {
      const f = s.kind === "stop" ? "stop" : s.kind === "ret" ? "ret" : s.kind === "jump" ? "jump" : "play",
        k = L.hot[w.i][0],
        g = PW[k].k.includes(f) && !(s.P && s.P.f === "run" && /laser|magnet|wall/.test(k)) ? k : { stop: "arms", jump: "hang" }[f] || "boots";
      s.chg = g;
      s.free_ = w.i;
    }
    // theirs are harder to live with
    if (SC[s.kind].fld)
      s.men.forEach((m) => {
        if (isHot(m.p) && m.s === (s.flip ? 0 : 1)) {
          m.sp += 0.35;
          if (m.pow != null) m.pow += 0.4;
        }
      });
  }
  function start() {
    const s = S;
    if (s.phase !== "ready") return;
    const sn_ = hkey(s),
      isNew = !s.wk && s.opts && !(G.ar_seen || []).includes(sn_);
    s.nopk = s.wk || (s.quick && hsh(s.seed, 230) < 0.5) ? 1 : 0;
    // the first four snaps of a career are about the ball, so nothing else lies on the grass
    if (!s.wk) {
      if (G.ar_n == null) G.ar_n = (G.ar_seen || []).length > 3 ? 4 : 0;
      if (G.ar_n < 4) {
        G.ar_n++;
        s.nopk = 1;
      }
    }
    const cz = s.cz,
      cx = s.cx;
    camera(s);
    SC[s.kind].init(s);
    if (SC[s.kind].fld) {
      s.cz = cz;
      s.cx = cx;
    }
    if (!s.wk) ready_(s);
    G.ar_seen = [...new Set([...(G.ar_seen || []), s.wk ? s.kind : sn_])];
    if (s.on.start) s.on.start();
    s.phase = "set";
    // on the field one short line at a time does the teaching (guide), not a paragraph
    s.teach = isNew && !SC[s.kind].fld ? howOf(s) : "";
    // the first few throws teach the thumb, not the play
    if (s.kind === "play" && s.P && s.P.f === "pass" && !s.P.one && (G.ar_ps || 0) < 4) {
      s.teach = "";
      s.new_ = G.ar_ps = (G.ar_ps || 0) + 1;
    }
    s.st = s.calm ? 0.7 : 0.4;
    if (SC[s.kind].own) s.st = 0.12; // camp: he just read the line and pressed Start
    panel();
    el.querySelector(".ar_s").focus({ preventScroll: true });
    if (!isNew && !SC[s.kind].own) say_(s.wk ? "Ready" : s.kind === "play" || (s.opts && s.play) ? BOOK[s.play].n : s.def ? DEF[s.def].n : TITLE[s.kind], "sm set");
    if (!SC[s.kind].fld) sfx("whistle");
  }
  function pause() {
    if (S && (S.phase === "live" || S.phase === "set")) {
      S.was = S.phase;
      S.dir = 0;
      // whatever was held is let go: nobody runs on by himself after a break
      if (S.mv) S.mv = [0, 0];
      if (S.ph === "pass") S.aim = S.slide = null;
      S.phase = "pause";
      panel();
    }
  }
  function click(e) {
    const b = e.target.closest("[data-ar]");
    if (!b || !S) return;
    const [k, v] = b.dataset.ar.split("|"),
      s = S,
      on = s.on;
    if (k === "start") start();
    if (k === "play") return choose(v);
    if (k === "fire") return power();
    if (k === "away") return ditch();
    if (/^(how|punt|fgk|simd|simr)$/.test(k)) return table(k, v);
    if (k === "pw") {
      s.pick = s.pick === v ? null : v;
      const f0 = document.activeElement && document.activeElement.dataset.ar;
      panel();
      const g = f0 && el.querySelector(`[data-ar="${f0}"]`);
      if (g) g.focus({ preventScroll: true });
    }
    if (k === "pause") pause();
    if (k === "resume") {
      s.phase = s.was;
      s.last = 0;
      panel();
      el.querySelector(".ar_s").focus({ preventScroll: true });
    }
    if (k === "quit") {
      s.q = s.wk ? 0 : TUNE.bail;
      s.res = null;
      s.phase = "live";
      s.word = s.side && s.side.k ? "Never mind" : "Broken play"; // SIDE
      panel();
      over_();
    }
    if (k === "loud") {
      loud();
      panel();
      saveNow();
    }
    if (k === "snd") {
      G.ar_snd = G.ar_snd ? 0 : 1;
      G.ar_snd ? (SND.bed(0.55), sfx("good")) : hush();
      b.innerHTML = spk();
      b.setAttribute("aria-pressed", !!G.ar_snd);
      save();
    }
    if (k === "skip" || k === "back" || k === "close") {
      shut();
      const f0 = on[k];
      if (f0) f0();
    }
  }
  // nobody open: put it in the bench
  function ditch(s = S) {
    if (!s || s.phase !== "live" || s.q != null || s.ph !== "pass") return;
    s.dump = 1;
    s.b = { fx: (s.pa_ || s.qb).x, fz: (s.pa_ || s.qb).z, px: HW + 2, pz: 5, t0: s.t, T: 0.5, up: 1.4, to: s.rc[0], D: 16 };
    (s.pa_ || s.qb).has = 0;
    s.ph = "air";
  }
  function down(e) {
    // a button on the field is a button: capturing the pointer here would eat its click
    if (!S || e.target.closest("[data-ar]") || !IN.hand(e)) return;
    // tapping past the teaching line, or past the end of a quick snap
    if (S.phase === "set" && S.teach) S.st = 0;
    if (S.phase === "fin" && (S.quick || (SC[S.kind].fld && !S.wk)) && S.told) return finish_();
    if (S.phase !== "live" || S.q != null) return;
    const b = el.querySelector("canvas").getBoundingClientRect();
    S.hold = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (x) {}
    SC[S.kind].tap(S, e.clientX - b.left, e.clientY - b.top);
  }
  function move(e) {
    if (!S || S.phase !== "live" || S.q != null || !SC[S.kind].drag || !IN.hand(e)) return;
    // on a computer the keys do the moving: the mouse only drags what it is holding
    if (IN.pc && !(e.buttons && S.hold === e.pointerId)) return;
    S.hold = e.pointerId;
    const b = el.querySelector("canvas").getBoundingClientRect();
    SC[S.kind].drag(S, e.clientX - b.left, e.clientY - b.top);
  }
  function lift(e) {
    if (!S) return;
    // the finger that only tapped is up again: the one that steers is still steering
    if (S.hold !== e.pointerId) return void (S.duo = 0);
    S.hold = null;
    if (e.type === "pointerup" && S.phase === "live" && S.q == null && SC[S.kind].up) SC[S.kind].up(S);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", (e) => {
      if (!S || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab") return;
      if (e.key === "Escape") {
        e.stopPropagation();
        if (S.phase === "live" || S.phase === "set") pause();
        return;
      }
      const k = IN.key(e.key);
      if (!k || S.phase !== "live" || S.q != null) return;
      e.preventDefault();
      SC[S.kind].key(S, k);
    });
    document.addEventListener("keyup", (e) => S && IN.key(e.key) && S.phase === "live" && SC[S.kind].keyup && SC[S.kind].keyup(S, IN.key(e.key)));
    document.addEventListener("visibilitychange", () => document.hidden && pause());
    addEventListener("resize", () => {
      if (!S) return;
      const cz = S.cz;
      size();
      S.cz = cz;
      if (S.phase === "ready" && !(S.opts && S.kind !== "play")) SC[S.kind].init(S);
    });
  }

  /* what the play-by-play says about a snap that was really played */
  const SAY = {
    big: ["{r} splits two of them and is off, {y}. {t} from behind.", "One cut and {r} has {y}. {t} never got his feet set.", "{r} turns the corner and the bench starts running too. {y}.", "{r} breaks into the open for {y}. {t} saves the rest.", "{r} leaves a trail of people on the grass and takes {y}.", "{r} gets to the second level and past it. {y}.", "There goes {r}. {y} before {t} runs him down."],
    huge: ["{r} is gone for {y}, and only {t} had the angle.", "{r} turns nothing into {y}. The bench ran with him.", "{y} by {r}. The tackle by {t} was mostly a favor to everybody's lungs."],
    td: ["{r} goes in from {n} out. Touchdown.", "{r} finds the paint. Touchdown, {y}.", "{r} gets the corner and the points. Touchdown from {n} out.", "Nobody lays a clean hand on {r}. Touchdown, {y}."],
    tdl: ["{r} goes {y} and nobody catches him. Touchdown.", "Touchdown, {r}. {y}, and the last ten were for the cameras.", "{r} outruns every angle they had. {y}, touchdown."],
    ob: ["{r} gets the edge, {y}, and {t} shoves him into the water table.", "{r} runs {y} and out of bounds. Smart.", "{t} rides {r} out after {y}.", "{r} takes {y} and steps out in front of {t}.", "{r} gets {y} down the sideline and out.", "{y} for {r}, who runs out of field."],
    cbig: ["{q} steps up and lets it fly. {r} has it, {y}.", "{r} gets a step on {t}, and {q} saw it. {y}.", "{q} finds {r} with nobody around him, {y}.", "{q} goes up top to {r} for {y}.", "{q} lets it go and {r} runs under it. {y}.", "{r} takes it in stride and it is {y} before {t} gets him down."],
    closs: ["{q} to {r}, and {t} is there before the ball cools. {L}", "{r} has it and has nowhere to take it. {L}", "{q} dumps it to {r}, and {t} had read the same page. {L}", "{r} catches it going backward. {L}"],
    ctd: ["{q} to {r}. Touchdown, {y}.", "{r} is standing in the paint with the ball. Touchdown, {y}.", "{q} threads it and {r} does the rest. Touchdown from {n} out."],
    ctdl: ["{q} to {r}, and there is nobody else in the picture. {y}, touchdown.", "{r} gets behind all of them. {q} finds him. Touchdown, {y}."],
    away: ["{q} throws it to a man selling peanuts. Smart enough.", "{q} gets rid of it. Nobody was open and he knew it.", "{q} throws it away and lives to call another one."],
    out: ["{q} puts it out of bounds, near {r}.", "The throw to {r} lands on the white stripe."],
    pick: ["{q} never saw {t}, who has the ball now.", "{t} steps in front of {r} and takes it.", "{q} throws it to the wrong jersey. {t} says thank you.", "{t} reads it all the way. Intercepted."],
    fum: ["{t} puts his helmet on the ball and it is loose. {r} never gets it back.", "{t} knocks it out of {r}'s arm. Somebody else has it now.", "{r} loses it on the hit by {t}."],
    sneak: ["{q} keeps his head down and gets {y}.", "Nobody sees the ball, but it is {y} farther along. {q} had it.", "{q} finds the one soft spot in the pile, {y}.", "{q} goes in behind the center for {y}.", "Low man wins, and it was {q}. {y}.", "{q} leans, and the pile leans with him. {y}."],
    kgood: ["{r} drills it from {n}. Good.", "{r} from {n}. Down the middle, no arguments.", "Snap, hold, and {r} puts it through from {n}.", "{r} knows it before he looks up. Good from {n}."],
    kin: ["{r} from {n}. It sneaks inside the upright. Good.", "{r} starts it wide from {n} and it changes its mind. Good."],
    kshort: ["{r} from {n}. Short, and he knew it off his foot.", "{r} leaves it a yard under the bar from {n}."],
    kpost: ["{r} from {n}. Off the upright and out.", "{r} hits the paint on the post from {n}. No good."],
    kleft: ["{r} hooks it left from {n}. No good.", "{r} from {n}. Left all the way."],
    kright: ["{r} pushes it right from {n}. No good.", "{r} from {n}. Right all the way."],
    kblk: ["{t} gets a hand on it. Blocked.", "{t} goes up and the kick goes nowhere. Blocked.", "Two thumps where there should be one. {t} blocked it."],
    sack0: ["{t} drags {q} down right at the line. No gain.", "{q} almost gets back to the line before {t} does. Almost.", "{t} has {q} by the shirt, right where they started. No gain."],
    sneakL: ["{q} pushes, they push harder. Loss of {n}.", "The whole pile goes the wrong way with {q} in it. Minus {n}.", "{q} gets stood up and carried back {n}."],
    sneak0: ["{q} pushes and nothing moves.", "The pile stands straight up, with {q} in it. No gain."],
  };
  // Both halves of a sentence, for the snaps that come up twenty times a game: no pair is used twice before all of them were.
  const TWO = {
    few: [
      ["{r} pushes for {y}", "{r} gets {y}", "{y} for {r}", "{r} squeezes out {y}", "{r} keeps his feet for {y}", "{r} takes what is there, {y}", "{r} finds a crack and {y}", "{r} falls forward for {y}"],
      [". {t} on the stop.", " before {t} drags him down.", ", and {t} had to earn it.", ". {t} is still talking about it.", " with {t} on his back.", " into {t}'s shoulder.", ". {t} was in the way, as usual.", " and {t} gets up slowly."],
    ],
    some: [
      ["{r} finds a crease and takes {y}", "Good hole, better cut. {r} goes for {y}", "{r} picks his way for {y}", "{r} bounces it and gets {y}", "{r} runs behind his pads for {y}", "{r} sees it before anybody else does, {y}", "{r} slips one and gets {y}", "{y} for {r}, and it looked easy"],
      [". {t} brings him down.", " until {t} arrives.", ". {t} got there late.", ", {t} with the tackle.", ". It takes {t} and some of the grass.", " before {t} gets an ankle.", ". {t} finally wraps him up.", ", the last two with {t} along for the ride."],
    ],
    cshort: [
      ["{q} to {r} for {y}", "{q} finds {r}, {y}", "Quick one to {r}, {y}", "{q} hits {r} in stride for {y}", "{r} snatches it for {y}", "{q} takes the easy one, {r} for {y}", "{q} puts it on {r}'s numbers, {y}", "{r} turns around and it is there, {y}"],
      [". {t} is right there.", ", and {t} wraps him up.", ". {t} makes him pay for it.", " before {t} closes.", ". {t} was a step away.", ", {t} on the tackle.", ". {t} gives him no more than that.", " in front of {t}."],
    ],
    cmid: [
      ["{q} fits it to {r} for {y}", "{q} waits, and {r} comes open for {y}", "{q} puts it where only {r} can reach, {y}", "{r} sits down in the window for {y}", "{q} looks left, throws right, {r} for {y}", "{r} pulls it in for {y}", "{q} threads it to {r}, {y}", "{r} goes up between two of them for {y}"],
      [".", ". {t} finishes it.", ". {t} had a hand close to it.", " with {t} hanging on.", " before {t} catches up.", ". {t} wants a word with somebody.", ", {t} on the stop.", ". {t} shakes his head all the way back."],
    ],
    brk: [
      ["{q} goes to {r}", "{q} tries {r} in traffic", "{q} looks for {r}", "{q} throws it at {r}", "{r} had it for a moment", "{q} trusts {r} with this one", "{q} squeezes it toward {r}", "{r} gets two hands up"],
      [", and {t} gets a hand in.", ". {t} knocks it down.", ". {t} had other plans.", ", but {t} read it.", ". {t} arrives with the ball.", ", and {t} rips it out.", ". {t} says no.", ". {t} got there first."],
    ],
    miss: [
      ["{q} throws it past {r}", "{q} misses {r}", "A step too far for {r}", "{q} and {r} had two ideas about that route", "{q} puts it behind {r}", "{r} dives and gets grass", "{q} sails one over {r}", "{r} never had a chance at it"],
      [".", ". Incomplete.", ". They will talk about it on the bench.", ". Good arm, wrong zip code.", ". Nobody else was near it either.", ". He knew it when he let it go.", ". The ball boy has it.", ". On to the next one."],
    ],
    none: [
      ["{r} runs into {t} and stays there", "Nothing there for {r}", "{t} closes the door on {r}", "{r} finds the pile and nothing behind it", "{r} meets {t} at the line", "{t} fills the hole {r} wanted", "{r} dances and {t} does not", "{r} gets it, looks up, and there is {t}"],
      [". No gain.", ". That was that.", ". They measure it with a shrug.", ". Zero.", ". Back to the huddle.", ". Not one inch.", ". The line owes him one.", ". Same spot, more grass stains."],
    ],
    loss: [
      ["{t} gets to {r} before the play does", "{r} is run down behind the line by {t}", "{t} is waiting in the backfield for {r}", "{r} tries to bounce it and {t} says no", "{t} beats his man and gets {r}", "{r} never gets started, {t} saw to it"],
      [". Loss of {n}.", ". Back {n}.", ". Minus {n}.", ". That costs {n}.", ". They give back {n}.", ". {n} the wrong way."],
    ],
    sack: [
      ["{t} gets to {q}", "{q} holds it one beat too long and {t} is there", "{q} goes down under {t}", "The pocket folds and {t} is first through it", "{t} comes free and {q} never sees him", "{q} looks for somebody and finds {t}"],
      [". Loss of {n}.", ". Back {n}.", ". Minus {n}.", ". That costs {n}.", ". {n} the wrong way.", ". Sacked for {n}."],
    ],
  };
  function line_(k, v) {
    const L = G.live,
      w = TWO[k],
      a = w ? w[0].flatMap((x) => w[1].map((y) => x + y)) : SAY[k],
      u = (L.tl = L.tl || {}),
      h = u[k] || [],
      // not a whole line twice, and neither half twice in a row
      last = h.length ? h[h.length - 1] : -1,
      n2 = w ? w[1].length : 1,
      f0 = a.map((x, i) => i).filter((i) => !h.includes(i)),
      f1 = w && last >= 0 ? f0.filter((i) => Math.floor(i / n2) !== Math.floor(last / n2) && i % n2 !== last % n2) : f0,
      f = f1.length ? f1 : f0,
      i = f.length ? f[ri(0, f.length - 1)] : ri(0, a.length - 1);
    u[k] = [...(f.length > 1 ? h : []), i];
    const s = a[i].replace(/\{(\w)\}/g, (m, c) => (v[c] != null ? v[c] : m)).replace(/(^|\. )(a|an|no|the) /g, (m, p, w) => p + w[0].toUpperCase() + w.slice(1) + " ");
    return s[0].toUpperCase() + s.slice(1);
  }
  const NOTE = {
    counter: "Counter. ",
    draw: "Draw. ",
    option: "Option. ",
    statue: "Statue of Liberty. ",
    endar: "End around. ",
    fake: "It is a fake. ",
    screen: "Screen. ",
    pa: "Play action. ",
    flea: "Flea flicker. ",
    dpass: "Double pass. ",
    wheel: "Wheel route. ",
    sweep: "Sweep. ",
    hail: "Hail Mary. ",
  };
  function tale(s, z) {
    const n = (p, d) => (p ? sn(p.n) : d),
      g = z.g,
      two = s.P === BOOK.dpass && s.pa_ && s.thr,
      v = { r: n(z.who, "the runner"), t: n(z.tk, "the defense"), q: two ? n(s.thr.p, "the receiver") : n(s.Q.o[0][0], "the quarterback"), y: ys(g), n: Math.abs(g), L: g < 0 ? `Loss of ${-g}.` : "No gain." };
    let k;
    if (z.t === "S") k = g < 0 ? "sack" : "sack0";
    else if (z.t === "F") k = "fum";
    else if (z.t === "I") k = "pick";
    else if (z.t === "N") k = s.dump ? "away" : z.w === "Thrown out of bounds" ? "out" : z.tk ? "brk" : "miss";
    else if (z.t === "C") k = z.td ? (g > 24 ? "ctdl" : "ctd") : g <= 0 ? "closs" : g < 8 ? "cshort" : g < 20 ? "cmid" : "cbig";
    else if (s.play === "sneak") k = z.td ? "td" : g > 0 ? "sneak" : g < 0 ? "sneakL" : "sneak0";
    else if (z.td) k = g > 24 ? "tdl" : "td";
    else if (z.ob && g > 0) k = "ob";
    else k = g < 0 ? "loss" : g === 0 ? "none" : g < 4 ? "few" : g < 10 ? "some" : g < 25 ? "big" : "huge";
    return (s.flip ? "" : NOTE[s.play] || "") + line_(k, v);
  }
  // What walking out of this snap costs right now, when it is worse than the usual price: he is loose, or the ball is already up.
  // Null when the usual price is enough. The same answer for the pause sheet and for a closed page.
  function owed(s) {
    const L = G.live,
      to = 100 - L.y;
    if (s.res || s.two || s.ret || (s.kind !== "play" && s.kind !== "stop")) return null;
    if (s.flip && s.car && s.car.z > 4) return { t: "R", g: to, td: 1, tx: "Nobody is left to stop him, and nobody does." };
    if (s.ph !== "air" || !s.b) return null;
    const g = Math.max(1, Math.round(s.b.pz));
    if (s.flip) return Math.max(g, free_(L)) >= to ? { t: "C", g: to, td: 1, tx: "The ball comes down and nobody is there to argue." } : { t: "C", g: Math.max(g, free_(L)), td: 0, tx: "The ball comes down and nobody is there to argue." };
    return s.b.v === 0 ? { t: "I", g: Math.min(g, to), tx: "It goes up into a crowd, and the wrong man comes down with it." } : null;
  }
  // Written down and saved the moment it changes, so closing the page is never the cheap way out.
  function note_(s) {
    const L = G.live;
    if (s.wk || !L || !L.ar) return;
    const w = owed(s),
      k = w ? w.t + w.td + (w.t === "R" ? "" : w.g) : "";
    if (k === (s.owk || "")) return;
    s.owk = k;
    if (w) L.ar.w = w;
    else delete L.ar.w;
    saveNow();
  }
  // What the game needs to hear about scene s.
  function fact(s) {
    if (s.kind === "kick") {
      if (s.q == null || s.made == null) return broke("kick");
      const v = { r: sn(s.pl.k.n), n: s.dist },
        w = s.made ? (Math.abs(s.x1) > 2.5 ? "kin" : "kgood") : s.short ? "kshort" : Math.abs(s.x1) < 3.75 ? "kpost" : s.x1 < 0 ? "kleft" : "kright";
      return { ok: s.made ? 1 : 0, kw: line_(w, v) };
    }
    if (s.kind === "block") return s.q == null || s.got == null ? broke("block") : { ok: s.got ? 0 : s.g2, kw: s.got ? line_("kblk", { t: sn(s.pl.dl[0].n), n: s.dist }) : null };
    const z = s.res;
    if (!z) return owed(s) || broke(s.flip ? "stop" : s.kind);
    if (s.ret) {
      const y = cl(s.y0 + z.g, 1, 99);
      return { ret: 1, td: z.td ? 1 : 0, y, g: Math.max(0, z.g) };
    }
    if (s.two) return { ok: z.td ? 1 : 0 };
    return { ...z, tx: tale(s, z) };
  }

  /* ---------- joining it to the game screen ---------- */
  let by = 0;
  const saveNow = () => {
    save(1);
    flush();
  };
  // After a moment or a skipped one the game goes on the way it was going.
  function onward() {
    if (U.pc !== "one" && !U.run) return A.skip();
    render();
    save();
    if (U.run) loop();
  }
  function launch(kind, ch) {
    const L = G.live,
      D = L.dec,
      arc = D.k === "arc",
      o = D.o.find((v) => v[0] === ch),
      call = L.call,
      x = {};
    let m = kind;
    if (kind === "how") return moment("how", {}, null, {});
    if (kind === "snap" || /^(run|throw|short|jump|flea|fake|pile)$/.test(kind)) {
      m = "play";
      x.opts = kind === "snap" && D.picks ? D.picks.filter((k) => BOOK[k]) : sheet(kind === "snap" ? null : kind, D.k === "two");
      if (!x.opts.length) x.opts = ["zone"];
      if (!arc) L.kw = [...(L.kw || []), ...x.opts].slice(-45);
    }
    if (kind === "stop") {
      x.call = D.oc || (R() < ctx(L.p).pr ? "pass" : "run");
      const st = D.st || stopFor(x.call, { bz: ["blitz", "spy"], cv: ["cover", "strip"], st: ["hit", "wall", "strip"] }[ch]);
      x.def = st[0];
      x.vr = st[1];
      if (st[0] === "wall") {
        m = "pile";
        x.flip = 1;
      }
    }
    if (D.every) x.quick = 1;
    moment(
      m,
      x,
      ({ q, call: c }) => {
        const z = fact(S),
          r = resolve(ch, q, c, z, S.def ? S.def + ":" + (S.vr || "") : S.play || S.kind);
        if (L.ag === 2 && !L.ag2) {
          L.ag2 = 1;
          S.won = give();
        }
        if (L.dec && L.dec.k === "chl") r.rev = 1;
        saveNow();
        return r;
      },
      {
        lab: o && !arc ? o[1] : D.h,
        start() {
          L.ar = { k: S.flip ? "stop" : S.kind, ch, st: 1 };
          saveNow();
        },
        skip() {
          if (arc) {
            pass();
            stepAll();
            return onward();
          }
          count(kind);
          by = 1;
          A.dec(ch);
          by = 0;
        },
        back: arc ? null : () => render(),
        close: () => onward(),
      },
    );
  }
  // A.dec asks here first. True means the choice is being played.
  function hook(k) {
    const L = G.live,
      D = L.dec;
    if (by || !D) return false;
    if (D.k === "arc") {
      if (k === "let") {
        pass();
        stepAll();
        onward();
      } else launch(D.m, "go");
      return true;
    }
    if (D.k === "sl") return false; // SIDE
    if (!enabled() || L.auto || !left()) return false;
    const m = kindFor(D, k);
    if (!m) return false;
    launch(m, k);
    return true;
  }
  // The buttons that belong to playing every snap.
  function table(k, v) {
    const L = G.live,
      D = L.dec;
    if (k === "how") {
      G.ar_m = +v;
      pass();
    } else if (k === "punt") {
      L.dec = null;
      L.arn = L.np;
      L.d4 = "pu";
    } else if (k === "fgk") {
      D.m = "kick";
      D.c = "fg";
      D.o[0][1] = "Kick it";
      shut();
      saveNow();
      return launch("kick", "go");
    } else {
      L.ars = k === "simd" ? L.dv || 0 : -1;
      pass();
    }
    shut();
    stepAll();
    onward();
  }

  /* celebrations over the field on the game screen */
  let was = null,
    fxc = null;
  function party(t, n) {
    const f0 = document.querySelector(".fw");
    if (!f0 || quiet()) return;
    if (fxc) fxc.remove();
    const b = f0.getBoundingClientRect(),
      cv = (fxc = document.createElement("canvas")),
      W = b.width,
      H = b.height + 90,
      s = { W, H, fx: [] },
      c = cv.getContext("2d");
    cv.className = "ar_fx";
    cv.width = W;
    cv.height = H;
    cv.style.cssText = `left:${b.left + scrollX}px;top:${b.top + scrollY}px;width:${W}px;height:${H}px`;
    document.body.appendChild(cv);
    confetti(s, n, [t.c1, alt(t), "#ffd21f", "#ffffff"]);
    let l = 0,
      q = 0;
    const go = (now) => {
      const dt = cl((now - (l || now)) / 1000, 0, 0.05);
      l = now;
      q += dt;
      if (cv !== fxc || q > 3.2 || !s.fx.length) {
        cv.remove();
        return;
      }
      c.clearRect(0, 0, W, H);
      drawFx(s, c, dt);
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  /* ---------- two small extras: a halftime talk and the home crowd ---------- */
  const TALK = {
    calm: ["Calm them down", 0.5, 0, "Everybody breathes. The second half starts with eleven men who know the play.", "They nod. Half of them were already calm."],
    fire: ["Fire them up", 1.1, -0.9, "They nearly take the door off on the way out.", "It was loud. It was not new."],
    chal: ["Challenge them", 1.7, -1.5, "{l} stands up before you finish and says the rest himself.", "Nobody looks up. That one will sit in the room a while."],
  };
  // How likely each talk is to land: the score, the mood in the room and the leaders you have.
  function talkP(k) {
    const m = lead_(G.live),
      mood = G.m.room - 55,
      d = G.sk.day * 0.02;
    return cl(
      {
        calm: 0.6 + (m > 0 ? 0.12 : m < -10 ? -0.18 : 0),
        fire: 0.44 + (m < 0 ? 0.2 : m > 7 ? -0.2 : 0) + mood * 0.002,
        chal: 0.3 + leaders() * 0.09 + mood * 0.005 + (m < -10 ? 0.05 : 0),
      }[k] + d,
      0.12,
      0.88,
    );
  }
  function talk(k) {
    const L = G.live,
      u = L.u,
      t = TALK[k];
    if (!t || !L.dec || L.dec.k !== "half" || L.tk) return;
    const ok = R() < talkP(k),
      v = t[ok ? 1 : 2],
      l = my().r.filter((p) => p.t === 0).sort((a, b) => b.o - a.o)[0] || lineup()[u][0][0];
    L.ob[u] += v;
    L.db[u] += v;
    if (k !== "calm") addMo(u, ok ? 14 : -10);
    if (k === "chal") bump({ room: ok ? 1 : -1 });
    L.tk = [t[0], ok ? 1 : 0, (ok ? t[3] : t[4]).replace("{l}", l ? sn(l.n) : "A senior")];
    say(L.tk[2], "d", u);
  }
  const talkV = () => {
    const L = G.live;
    return L.tk
      ? `<div class="ar_tk done"><p><b class="${L.tk[1] ? "good" : "bad"}">${L.tk[0]}: ${L.tk[1] ? "it lands" : "it falls flat"}.</b> ${L.tk[2]}</p></div>`
      : `<div class="ar_tk"><p><b>Say something first?</b> Up to you.</p><div role="group" aria-label="Halftime talk">${Object.keys(TALK)
          .map((k) => `<button data-a="artk|${k}"><b>${TALK[k][0]}</b><span>${pc(talkP(k))} it lands</span></button>`)
          .join("")}</div></div>`;
  };
  // Once a half at home, on their third down: harder to run on and harder to throw on until the drive ends.
  const half_ = () => (G.live.q < 3 ? 1 : 2);
  function canLoud() {
    const L = G.live,
      g = myGame();
    return !!L && !L.pre && !L.over && !L.auto && L.u === 0 && !(g && g.n) && L.p === 1 && L.dn === 3 && !L.k2 && L.ko == null && L.ld !== half_();
  }
  function loud() {
    const L = G.live;
    if (!canLoud()) return;
    const v = cl(1.5 + G.m.fans * 0.025, 2, 4),
      dv = L.dv || 0;
    L.ld = half_();
    L.ldp = L.np;
    fx(0, "rd", v, dv);
    fx(0, "pd", v, dv);
    addMo(0, 6);
    say("You wave your arms and the whole building stands up.", "d", 0);
    sfx("cheer");
  }
  const loudV = (a) =>
    canLoud()
      ? `<button class="ar_lo" data-${a === "ar" ? "ar" : "a"}="${a === "ar" ? "loud" : "arloud"}">${icon("noise", 34)}<span><b>Get loud</b>Once a half. Tougher on them until this drive ends.</span></button>`
      : G.live && G.live.ldp === G.live.np && !G.live.over
        ? `<p class="ar_lo on" role="status">${icon("noise", 34)}<span><b>The place is shaking</b>They cannot hear a thing.</span></p>`
        : "";
  // Both are laid into the game screen after it is drawn.
  function extras(L) {
    const o = document.querySelector("#call .opts");
    if (o && L.dec && L.dec.k === "half") o.insertAdjacentHTML("beforebegin", talkV());
    const w = !L.dec || L.dec.k === "def" ? document.querySelector(".fld.call .wrap") : null,
      h = w && !w.querySelector(".ar_lo") ? loudV("a") : "";
    if (h) (w.querySelector(".opts,.row") || w.lastElementChild).insertAdjacentHTML("beforebegin", h);
    // who is having a day, both sides
    const sb = document.querySelector(".game .sb"),
      hot = enabled() && L.hot ? Object.keys(L.hot).map((i) => [his_(i, L.hot[i][1]), L.hot[i]]).filter((x) => x[0]) : [];
    if (sb && hot.length && !document.querySelector(".ar_day"))
      sb.insertAdjacentHTML(
        "afterend",
        `<p class="ar_day"><b>On fire</b>${hot.map(([p, v]) => `<span style="--c:${T[L.t[v[1]]].c1}">${icon(v[0], 26)}${sn(p.n)}</span>`).join("")}</p>`,
      );
  }
  // Called after every render: puts the overlay up when a moment is waiting, settles one that was left, and celebrates new points.
  function sync() {
    if (typeof A !== "undefined" && !A.ar) Object.assign(A, acts);
    if (typeof CAMP !== "undefined") CAMP.sync(); // CAMP: pregame and spring cards
    if (typeof SLG !== "undefined" && !S && SLG.sync()) return; // SIDE: a mini game between the snaps
    const L = G && G.live;
    if (!L || U.v !== "game") {
      if (S && !S.wk) shut();
      was = null;
      return;
    }
    if (!L.pre && !L.over) extras(L);
    if (S) return;
    if (L.ar && L.ar.st) {
      // The page was closed in the middle of it. It cannot be tried again; it counts as a broken play.
      const { ch, w } = L.ar;
      if (L.dec) {
        const m = L.dec.k === "arc" ? L.dec.m : L.dec.k,
          kd = /^ret/.test(m) ? "ret" : /block/.test(m) ? "block" : /kick|fg/.test(m) || ch === "fg" ? "kick" : L.p !== L.u ? "stop" : m;
        resolve(ch, TUNE.bail, undefined, w || broke(kd));
      }
      delete L.ar;
      saveNow();
      toast("You left in the middle of that snap, so it broke down.");
      return render();
    }
    const k = L.s.join();
    if (was && was[0] === L.t.join() && was[1] !== k && !L.pre) {
      const a = was[1].split(",").map(Number),
        us = L.s[L.u] > a[L.u],
        i = us ? L.u : 1 - L.u;
      document.querySelectorAll(".sb .s>b").forEach((e, j) => L.s[j] !== a[j] && e.classList.add("ar_pop"));
      if (us && L.s[i] - a[i] > 5 && !(L.over && L.s[i] < L.s[1 - i])) party(T[L.t[i]], 90);
      if (us) sfx("cheer");
    }
    was = [L.t.join(), k];
    const fw = document.querySelector(".fw");
    if (fw && !L.pre) {
      const m = gdMom();
      fw.style.setProperty("--ar_m", T[m.t].c1);
      fw.classList.toggle("ar_hotm", m.v > 40);
    }
    if (L.dec && L.dec.k === "arc") {
      if (!enabled()) {
        pass();
        stepAll();
        return onward();
      }
      launch(L.dec.m, "go");
    }
  }
  /* pieces for the pages */
  const bag = () => {
    const h = held();
    return `<div class="ar_bag" role="group" aria-label="Powers held">${[0, 1, 2].map((i) => (h[i] ? `<span>${icon(h[i], 34)}${PW[h[i]].s}</span>` : '<span class="e">Empty</span>')).join("")}</div>`;
  };
  // Under "Stop me for" on the game and pregame screens.
  const bar = () =>
    `<div class="stop ar_set"><span class="b">You play</span>${seg("arm", enabled() ? mode() + 1 : 0, ["Nothing", "Big moments", "Every offensive snap", "Every snap"])}${enabled() ? `<span class="b">Powers</span>${bag()}` : ""}</div>`;
  // The House rules rows on the Program page.
  const row = () =>
    `<span class="b">You play</span>${seg("arm", enabled() ? mode() + 1 : 0, ["Nothing", "Big moments", "Every offensive snap", "Every snap"])}<span class="b">Sound</span>${seg("arsnd", G.ar_snd ? 1 : 0, ["Off", "On"])}`;
  // After the game: a win puts one power-up in the bag. Safe to call on every render.
  function post() {
    const L = G.live;
    if (!enabled() || !L || !L.over) return "";
    if (L.aw == null) L.aw = L.s[L.u] > L.s[1 - L.u] ? give() || "full" : "no";
    if (L.aw === "no") return "";
    return `<div class="ar_won in">${L.aw === "full" ? bag() : icon(L.aw, 52)}<p>${L.aw === "full" ? "<b>Bag is full</b>You already hold three powers. Use one next Saturday." : `<b>You won ${PW[L.aw].n}</b>${PW[L.aw].x}`}</p></div>`;
  }
  // Name of the power-up this win put in the bag, for the final score graphic.
  const wonName = () => {
    post();
    const a = G.live && G.live.aw;
    return a && PW[a] ? PW[a].n : "";
  };
  const wkey = () => G.y * 100 + G.w,
    // the recruit who gets the tour: on your board, undecided, and the best mix of good and interested
    guest = () => G.rec.filter((r) => r.u && r.c === -1 && r.I[G.u] != null).sort((a, b) => b.o * 0.6 + b.I[G.u] * 0.4 - a.o * 0.6 - a.I[G.u] * 0.4)[0],
    wkind = () => {
      if (typeof CAMP !== "undefined") return CAMP.week(guest()); // CAMP: the camps and these four share one rotation
      const k = ["visit", "sled", "film", "gaunt"][(G.w + G.y) % 4];
      return k === "visit" && !guest() ? "film" : k;
    };
  const WKC = {
    sled: ["Hit the sled", () => "Six hits, ten seconds. A good set earns a power for Saturday."],
    film: ["Spot the sleeper", () => "Three clips from a camp nobody else drove to. A good eye helps with a recruit."],
    gaunt: ["Run the gauntlet", () => "Nine balls, ten seconds. Good hands earn a power for Saturday."],
    visit: ["Show him around", () => `${guest().n} is on campus. Remember what he wants to see and he likes you a little more.`],
  };
  const WKP = {
    gaunt:
      '<svg viewBox="0 0 120 90"><path d="M0 0h120v90H0Z" fill="#2f9e45"/><path d="M0 30h120v30H0Z" fill="#278f3d"/><g stroke="#0a0e14" stroke-width="3" stroke-linejoin="round"><circle cx="60" cy="36" r="27" fill="none" stroke="#0a0e14" stroke-width="9"/><circle cx="60" cy="36" r="27" fill="none" stroke="#ffd21f" stroke-width="4"/><path d="M36 36q24-26 48 0q-24 26-48 0Z" fill="#a4521f"/><path d="M50 36h20M55 32v8M60 32v8M65 32v8" stroke="#fff"/><path d="M14 90V64l-6-16 7-4 6 10 1-20 8 0 2 18 5-14 7 3-3 20 8-4 4 6-15 17v10ZM106 90V64l6-16-7-4-6 10-1-20-8 0-2 18-5-14-7 3 3 20-8-4-4 6 15 17v10Z" fill="var(--c1)"/></g></svg>',
    visit:
      '<svg viewBox="0 0 120 90"><path d="M0 0h120v90H0Z" fill="#9ed4f5"/><path d="M0 58h120v32H0Z" fill="#2f9e45"/><path d="M50 90 57 58h8l9 32Z" fill="#cf9a6b"/><g stroke="#0a0e14" stroke-width="3" stroke-linejoin="round"><path d="M26 30 61 10l35 20Z" fill="var(--c1)"/><path d="M30 30h62v30H30Z" fill="#f4ead2"/><path d="M37 32h7v26h-7ZM49 32h7v26h-7ZM67 32h7v26h-7ZM79 32h7v26h-7Z" fill="#fff"/><path d="M6 78V40M6 40h20l-5 7 5 7H6" fill="var(--c2)"/><path d="M88 88V68q0-6 9-6t9 6v20Z" fill="var(--c1)"/><circle cx="97" cy="54" r="9" fill="#7d4b2c"/><path d="M88 53q1-10 9-10t9 10q-9-6-18 0Z" fill="#1d1512"/></g></svg>',
  };
  function home() {
    if (!enabled() || G.ph !== "season" || G.w > 13 || G.ar_w === wkey()) return "";
    const g = myGame();
    if (g && g.d) return "";
    const k = wkind();
    if (typeof CAMP !== "undefined" && CAMP.is(k)) return CAMP.card(k); // CAMP
    return `<section class="ar_wk ar_${k}"><div class="ar_pic" aria-hidden="true">${WKP[k] || (k === "sled" ? '<svg viewBox="0 0 120 90"><path d="M0 60h120v30H0Z" fill="#2f9e45"/><path d="M0 68h120v6H0Z" fill="#278f3d"/><path d="M20 72h84" stroke="#0a0e14" stroke-width="9"/><path d="M20 72h84" stroke="#ffd21f" stroke-width="4"/><g stroke="#0a0e14" stroke-width="3"><path d="M24 20h20v50H24ZM80 20h20v50H80Z" fill="var(--c2)"/><path d="M50 12h24v58H50Z" fill="var(--c1)"/></g><path d="M62 24l4 9 10-3-5 9 9 5-10 3 2 10-9-5-7 8-1-10-10 0 7-7-6-8 10 1Z" fill="#fff" stroke="#0a0e14" stroke-width="2.500"/></svg>' : '<svg viewBox="0 0 120 90"><path d="M8 8h104v74H8Z" fill="#0a0e14"/><path d="M16 16h88v58H16Z" fill="#2f9e45"/><path d="M16 50h88v24H16Z" fill="#278f3d"/><g stroke="#0a0e14" stroke-width="2.500"><path d="M26 40h12v18H26ZM48 36h12v18H48ZM82 44h12v18H82Z" fill="#fff"/><path d="M65 28h13v20H65Z" fill="#ffd21f"/><circle cx="32" cy="34" r="6" fill="#e2492f"/><circle cx="54" cy="30" r="6" fill="#2a7de1"/><circle cx="71.500" cy="21" r="7" fill="var(--c1)"/><circle cx="88" cy="38" r="6" fill="#f0b429"/></g><path d="M16 26h88M16 36h88M16 46h88M16 56h88M16 66h88" stroke="#0a0e14" opacity=".25"/></svg>')}</div><div><h2>${WKC[k][0]}</h2><p>${WKC[k][1]()}</p><div class="row"><button class="p" data-a="arwk">Play it</button><button class="q" data-a="arno">Skip this week</button></div></div></section>`;
  }
  function weekly() {
    if (typeof CAMP !== "undefined" && CAMP.is(wkind())) return CAMP.camp(wkind()); // CAMP
    const k = wkind(),
      vr = k === "visit" ? guest() : null;
    moment(
      k,
      vr ? { rn: vr.n, sk: typeof fskinOf === "function" ? skin(vr, vr.i) : undefined } : {},
      ({ q }) => {
        const s = S;
        if (vr) {
          const n = Math.round(q * 4);
          if (n && vr.I[G.u] != null) vr.I[G.u] = Math.round((vr.I[G.u] + n) * 10) / 10;
          s.say = n
            ? `${vr.n}'s interest is up ${n}. ${n > 3 ? "His mother asked about the library twice." : n > 1 ? "He took pictures of the locker room." : "He got a free lunch out of it."}`
            : `${vr.n} saw a lot of parking lots. No harm done.`;
        } else if (k === "sled" || k === "gaunt") {
          if (q >= 0.6) {
            s.won = give();
            s.say = s.won
              ? k === "gaunt"
                ? "Nothing hits the ground, and the managers get to go home early."
                : "The line moves as one, and the assistants pretend they expected it."
              : "Clean work. Your bag of powers is already full, so the credit goes to the locker room.";
            if (!s.won) bump({ room: 1 });
          } else s.say = "Nobody got hurt and nobody got better.";
        } else {
          const r = G.rec.filter((r) => r.u && r.c === -1).sort((a, b) => (a.sc || 0) - (b.sc || 0) || b.o - a.o)[0];
          if (q > 0.6 && r) {
            r.sc = Math.min(2, (r.sc || 0) + 1);
            if (r.I[G.u] != null) r.I[G.u] += 3;
            s.say = `${r.n}'s coach was in the room. You know him better now, and his interest is up 3.`;
          } else if (q > 0.6) {
            G.hrs += 3;
            s.say = "Nobody is on your board yet, so the time you saved goes back to recruiting. Three more hours.";
          } else s.say = "The one you liked runs a respectable time for a tight end.";
        }
        saveNow();
        return { good: q >= 0.6 };
      },
      {
        start() {
          G.ar_w = wkey();
          saveNow();
        },
        skip: () => acts.arno(),
        close: () => render(),
      },
    );
  }
  const acts = {
    ar(v) {
      G.ar_on = +v;
      render();
      save();
    },
    arm(v) {
      G.ar_on = +v ? 1 : 0;
      if (+v) G.ar_m = +v - 1;
      if (G.live) delete G.live.ars;
      render();
      save();
    },
    arsnd(v) {
      G.ar_snd = +v;
      if (G.ar_snd) sfx("cheer");
      render();
      save();
    },
    arwk: () => weekly(),
    artk(k) {
      talk(k);
      render();
      save();
    },
    arloud() {
      loud();
      render();
      save();
    },
    arno() {
      G.ar_w = wkey();
      render();
      save();
    },
  };

  return {
    r,
    f,
    ret,
    ask,
    talk,
    talkP,
    loud,
    canLoud,
    kindOf,
    kindFor,
    resolve,
    pass,
    give,
    held,
    moment,
    // Scenes from other files. d is a scene like the ones in SC; o = {title, tag (word on the result card), pw: [power-up keys]}. All of them count as week scenes: no snap behind them.
    add(k, d, o) {
      SC[k] = d;
      TITLE[k] = o.title;
      WK.push(k);
      (o.pw || []).forEach((p) => PW[p] && !PW[p].k.includes(k) && PW[p].k.push(k));
    },
    // the drawing kit, so scenes from other files look like the ones here
    more: { pig, word, font, burst, uni: kit }, // CAMP: a few more tools for camp.js
    kit: { uni: kit, skin, man, at, sfx, bit, lv, hsh, ease, say: (t, k) => say_(t, k), SK, INK, saveNow },
    moment_over: () => shut(),
    on: enabled, // SIDE
    idle: (L) => mode() > 0 && L.ars != null && simmed(L), // SIDE: he asked to be left alone for a while
    go: () => onward(), // SIDE
    // run a choice without opening a mini game for it
    quiet(fn) {
      by = 1;
      try {
        fn();
      } finally {
        by = 0;
      }
    },
    hook,
    sync,
    bar,
    row,
    post,
    wonName,
    home,
    bag,
    icon,
    powers,
    heat,
    hotB,
    kw,
    own,
    isHot,
    mode,
    TUNE,
    PW,
    BOOK,
    DEF,
    SC,
    lab: {
      sheet,
      power,
      stopFor,
      fact,
      ready_,
      shut,
      TUNE,
      room_,
      throwTo,
      near2,
      pt,
      scene,
      camera,
      at,
      get S() {
        return S;
      },
    },
  };
})();
// The agreed name. ARC itself is the story table in events.js, so the call is tucked onto it without being listed.
if (typeof ARC !== "undefined") Object.defineProperty(ARC, "moment", { value: ARCADE.moment });
