// Arcade layer: playable big moments, power-ups, weekly drills and the livelier game day.
// game.js and ui.js call in through a few lines marked ARC. Without this file the game plays exactly as before.
// Saved: G.ar_on (0 off), G.ar_snd (1 on), G.ar_p power-ups held, G.ar_seen how-tos shown, G.ar_w weekly drill used,
// and in the live game L.ar (moment under way), L.ac count, L.al last play, L.ak last kind, L.ag great ones, L.aw win reward given,
// L.ks kinds shown this game, L.ld half the crowd was used in, L.tk what the halftime talk did.
const ARCADE = (() => {
  /* ---------- rules: no page needed, so tests can run them in node ---------- */
  // q 0..1 is how well it was played. 0.5 changes nothing, and neither does skipping (q null).
  const TUNE = { up: 1, dn: 0.8, fgUp: 1.05, fgDn: 0.8, max: 5, bail: 0.3 };
  const push = (q) => (q == null ? 0 : cl((q - 0.5) * 2, -1, 1));
  const PW = {
    ice: {
      n: "Ice in His Veins",
      s: "Ice",
      x: "Everything slows down to about half speed.",
      k: ["throw", "run", "kick", "stop", "ret", "jump", "pile"],
    },
    wall: { n: "Iron Wall", s: "Iron Wall", x: "The line holds much longer, or opens a wider hole.", k: ["throw", "run", "ret", "pile"] },
    trick: { n: "Trick Play", s: "Trick", x: "The defense bites hard on the fake and stands still.", k: ["throw", "run"] },
    noise: { n: "Crowd Noise", s: "Noise", x: "They cannot hear the snap count. No fakes, a slower play.", k: ["stop"] },
    eye: { n: "Film Room", s: "Film", x: "The answer is drawn on the field for you.", k: ["throw", "run", "kick", "stop", "ret", "jump"] },
    wind: { n: "Second Wind", s: "2nd Wind", x: "Blow it and you get the snap again.", k: ["throw", "run", "kick", "stop", "ret", "jump", "pile"] },
  };
  const held = () => (G.ar_p = (G.ar_p || ["ice"]).filter((k) => PW[k]).slice(0, 3));
  function give(k) {
    const h = held();
    if (h.length > 2) return null;
    k = k || pick(Object.keys(PW).filter((x) => !h.includes(x)));
    h.push(k);
    return k;
  }
  const enabled = () => !!G && G.ar_on !== 0;
  // How good one simulated snap is for the side with the ball.
  const worth = (z, L) =>
    z.t === "F" || z.t === "I"
      ? -60 - (z.six ? 20 : 0)
      : z.g + (z.t === "S" ? -4 : 0) + (z.g >= L.ds ? 14 : 0) + (L.y + z.g >= 100 ? 20 : 0);
  // A snap played well (or badly) sometimes gets its dice thrown twice and keeps the better (or worse) one. a is the first throw,
  // again throws once more, o is the side with the ball. The simulation stays in charge of what can happen.
  function r(a, again, o, rnd = R) {
    const L = G.live,
      v = push(L.arq);
    // Played perfectly it should nearly always work: up to three more throws while the snap still fails.
    if (v >= 0.8) {
      const mine = o === L.u,
        bad = (z) => (mine ? z.t === "F" || z.t === "I" || z.g < (L.dn > 2 ? L.ds : 1) : z.t !== "F" && z.t !== "I" && z.g >= L.ds);
      let z = a;
      for (let i = 0; i < 4 && (!i || bad(z)); i++) {
        const b = again();
        if (worth(b, L) > worth(z, L) === mine) z = b;
      }
      return z;
    }
    if (!v || rnd() >= Math.abs(v) * (v > 0 ? TUNE.up : TUNE.dn)) return a;
    const b = again(),
      up = worth(b, L) > worth(a, L);
    return v > 0 === (o === L.u) ? (up ? b : a) : up ? a : b;
  }
  // The same for a kick or a try, which is one number.
  function f(p, o) {
    const L = G.live,
      v = push(L.arq);
    if (!v || p <= 0 || p >= 1) return p;
    const s = v * (v > 0 ? TUNE.fgUp : TUNE.fgDn) * (o === L.u ? 1 : -1);
    return 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + s)));
  }

  // Kick returns: y is where it would have come out (kickoff) or the yards brought back (punt). 100 or more is all the way.
  let rv = 0;
  const back_ = (y, v, rnd) => (v > 0 ? y + v * (4 + rnd() * 16) : v < 0 ? Math.max(0, y + v * (2 + rnd() * 7)) : y);
  function ret(y, ko) {
    const v = push(G.live.arq);
    return (rv = v ? (!ko && v > 0 && R() < 0.03 * v ? 100 : Math.round(back_(y, v, R))) : y);
  }

  /* which snaps become moments */
  const KIND = ["throw", "run", "kick", "stop", "ret", "jump", "pile"];
  // Variety first: of the games that fit this snap, one that has not been seen today.
  const used = (k) => (G.live.ks || []).includes(k),
    fresh = (a) => a.find((k) => !used(k));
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
    const g = L.ds <= 1 || L.y >= 97 ? ["pile", "run"] : ["run"],
      t = {
        play: { run: g, short: ["throw"], deep: ["jump", "throw"], flea: ["throw"] },
        rz: { run: g, short: ["throw"], deep: ["jump", "throw"] },
        "4th": { go: L.ds <= 2 ? ["pile", "run"] : L.ds > 9 ? ["jump", "throw"] : ["throw", "jump"], fg: ["kick"], fk: ["run"], ffg: ["run"] },
        eoh: { fg: ["kick"], near: ["throw"], go: ["jump"] },
        two: { p: ["throw", "jump"], r: ["pile", "run"] },
        def: { bz: ["stop"], cv: ["stop"], st: ["stop"] },
      }[D.k];
    if (t) return t[k] ? fresh(t[k]) || t[k][0] : null;
    if (D.w !== "p" || L.k2 || L.ko != null || /^(n|k|stand|ice|rush|y|y2)$/.test(k)) return null;
    const w = `${k} ${o[1]}`.toLowerCase();
    if (/field goal/.test(w)) return "kick";
    if (/\b(run|sneak|dive|keep it on the ground)\b/.test(w)) return "run";
    if (/\b(throw|pass|deep|short|shot|fade|slant|flea)\b/.test(w)) return "throw";
    return null;
  }
  const left = () => (G.live.ac || 0) < TUNE.max + (G.live.q > 3 ? 1 : 0);
  // Asked just before a snap (c is set on fourth down: fg, go or pu). Stops the game with a small decision when this one should be played.
  function ask(v, o, c) {
    const L = G.live;
    if (!enabled() || L.auto || L.dec || L.over || L.arn === L.np || !left()) return false;
    // One budget with the coach's questions (game.js): a moment takes the place of a question, it is never one more.
    const lv0 = askLv(),
      nd = L.nd || 0;
    if (!lv0 || (L.am || 0) >= (lv0 > 1 ? 5 : 3) || nd >= (lv0 > 1 ? 10 : 6) - (L.q < 3 ? 1 : 0)) return false;
    if (L.np - L.lq < 8 && !(L.ot || L.q > 3)) return false;
    // On a kick coming to you (c is ko for a kickoff, pu for a punt) the return man is yours, whoever has the ball now.
    const mine = o === L.u,
      rt = !mine && (c === "ko" || c === "pu"),
      ld = L.s[L.u] - L.s[1 - L.u],
      late = L.q >= 4 && Math.abs(ld) <= 8 && (L.ot || L.c < 420),
      red = L.y >= 80,
      gl = L.ds >= 100 - L.y;
    let k = null,
      w = 0;
    if (rt) {
      if (used("ret") || (L.mop || [])[L.u] || (c === "pu" && L.y > 55)) return false;
      k = "ret";
      w = 0.5 + hsh(L.np, 12) * 0.24;
    } else if (c === "pu") return false;
    else if (c === "fg") {
      if (!mine) return false;
      const big = (L.q >= 4 && ld <= 0 && ld >= -3 && (L.ot || L.c < 180)) || (L.ot && L.q > 4);
      if (used("kick") && !big && lv0 < 2) return false;
      k = "kick";
      w = big ? 1.2 : L.q === 2 && L.c < 20 ? 0.85 : L.q >= 4 && Math.abs(ld) < 8 ? 0.8 : 0.5;
    } else if (mine) {
      if (L.dn >= 3 || c === "go") {
        const f = L.ds <= 1 || L.y >= 98 ? ["pile", "run"] : L.ds <= 3 ? ["run", "throw"] : L.ds > 8 ? ["jump", "throw"] : L.ds > 5 ? ["throw", "jump"] : hsh(L.np, 5) < 0.5 ? ["run", "throw"] : ["throw", "run"];
        k = fresh(f) || (L.ot || lv0 > 1 ? f[0] : null);
        w = (k === "pile" ? 0.86 : k === "run" ? 0.64 : k === "jump" ? 0.62 : 0.65) + (c === "go" ? 0.3 : 0);
      } else if (L.y >= 90 && gl) {
        k = fresh(L.y >= 97 ? ["pile", "run"] : hsh(L.np, 6) < 0.5 ? ["run", "throw", "jump"] : ["jump", "throw", "run"]);
        w = k === "pile" ? 0.72 : 0.45;
      } else if (L.dn === 1 && L.y < 60 && !used("run") && hsh(L.np, 8) < 0.3) {
        k = "run";
        w = 0.5;
      } else return false;
    } else {
      if (L.dn !== 3 || (used("stop") && lv0 < 2)) return false;
      k = "stop";
      w = 0.66;
    }
    if (!k) return false;
    w += (red ? 0.18 : 0) + (late ? 0.4 : 0) - (k === L.ak ? 0.24 : 0) - (L.q > 3 && Math.abs(ld) > 17 ? 0.4 : 0);
    // Spread them over the game: easy to earn when behind the pace, hard when ahead of it.
    const t = L.ot ? 1 : ((L.q - 1) * 900 + 900 - L.c) / 3600,
      n = L.am || 0,
      d = n - t * (lv0 > 1 ? 5 : 3),
      gap = L.np - (L.al || -9),
      lim = d < -0.6 ? 0.4 : d < 0.35 ? 0.62 : 0.92;
    if (w < lim || (gap < 9 && w < 1)) return false;
    // What the other side has called is settled now, with the same dice the play would have used.
    let oc = null;
    if (!mine && !rt) {
      const X = ctx(o),
        p = X.pr + (L.dn >= 3 && L.ds > 5 ? 0.3 : 0) - (L.ds <= 2 ? 0.22 : 0);
      oc = R() < p ? (R() < X.dp ? "deep" : R() < X.sh ? "short" : "pass") : "run";
    }
    L.am = (L.am || 0) + 1;
    L.lq = L.np;
    L.nd = nd + 1;
    L.dec = {
      k: "arc",
      m: k,
      c: c || 0,
      oc,
      h: rt
        ? c === "ko"
          ? "Kickoff, coming to you"
          : `They punt from ${L.y < 50 ? "their own " + L.y : L.y === 50 ? "midfield" : "your " + (100 - L.y)}`
        : `${ordn(Math.min(4, L.dn))} and ${gl ? "goal" : L.ds} at ${yl(L.y)}`,
      x: {
        ret: "Eleven men, one seam.",
        jump: "Put it up and let him go get it.",
        pile: "Everybody in the building knows what is coming.",
        throw: "Your quarterback, your eyes.",
        run: "One gap, then daylight.",
        kick: `${117 - L.y} yards. The whole building is watching one foot.`,
        stop: `${T[L.t[o]].n} has the ball and you have the call.`,
      }[k],
      o: [
        ["go", "Play it", "A few seconds, one thumb"],
        ["let", "Let them play it", rt ? "The staff handles this kick" : "The staff handles this snap"],
      ],
      b: "let",
      w: "p",
    };
    return true;
  }
  function count(k) {
    const L = G.live;
    L.ac = (L.ac || 0) + 1;
    L.al = L.np;
    L.ak = k;
    L.arn = L.np;
    L.ks = [...(L.ks || []), k].slice(-9);
  }
  // "Let them play it": the snap is simulated as if nobody had asked.
  function pass() {
    const L = G.live,
      D = L.dec;
    L.dec = null;
    delete L.ar;
    count(D.m);
    if (D.c && D.c !== "ko") L.d4 = D.c;
  }
  // Commit a played moment: choose, run the snap, and say what happened. ch is the option picked, call the kind of play it turned into.
  function resolve(ch, q, call) {
    const L = G.live,
      D = L.dec,
      m = L.ar && L.ar.k,
      b = { s: [...L.s], np: L.np, ln: L.ln, o: L.p, y: L.y, ds: L.ds, st: JSON.stringify(L.st) };
    delete L.ar;
    rv = 0;
    L.arq = q;
    if (q >= 0.85) L.ag = (L.ag || 0) + 1;
    if (D.k === "arc") {
      L.dec = null;
      count(D.m);
      if (D.c && D.c !== "ko") L.d4 = D.c;
      if (D.c !== "fg" && D.m !== "ret") L.call = D.oc || call || null;
    } else {
      count(m);
      decide(ch);
    }
    let n = 0;
    while (L.np === b.np && !L.dec && !L.over && n++ < 8) stepAll();
    delete L.arq;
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
              : `${w} calls for the fair catch.`;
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
        ps: !run,
        pts,
        o: b.o,
        mine: b.o === L.u,
        fd: !td && (run || ps) >= b.ds,
        tx,
        two: b.y === L.y && pts[b.o] === 2,
      };
    if (!r.e && !run && !ps && D.k !== "two" && !/run|pile/.test(D.k === "arc" ? D.m : m)) r.e = "inc";
    r.good = r.mine
      ? td || r.fd || r.e === "fg" || pts[L.u] > 0
      : !(td || r.fd || r.e === "fg") && (["sk", "int", "fum", "inc", "fm", "six"].includes(r.e) || r.g < b.ds);
    return r;
  }
  // The odds of a good result on this snap with and without the player's hands on it, from the same dice as the game.
  function odds(k, q, call) {
    const L = G.live,
      o = L.p,
      D = L.dec,
      was = L.arq;
    if (k === "ret") {
      const d = lcg(L.ln * 7919 + 31),
        ko = D.c === "ko",
        go = (v) => {
          let n = 0;
          for (let i = 0; i < 1200; i++) {
            const y = ko ? (d() < 0.7 ? 25 : 16 + d() * 27) : d() < 0.4 ? 2 + d() * 13 : 0;
            if (back_(y, v, d) >= (ko ? 30 : 8)) n++;
          }
          return n / 1200;
        };
      return [go(0), go(push(q))];
    }
    if (k === "kick" || D.k === "two") {
      const p = D.k === "two" ? p2(o) : fgP(L.y, rate(L.t[o]).k);
      L.arq = q;
      const z = [p, f(p, o)];
      L.arq = was;
      return z;
    }
    const X = ctx(o),
      go = (v) => {
        L.arq = v;
        const d = lcg(L.ln * 7919 + 31),
          one = () => roll(X, call, L.dn, L.ds, L.y, d);
        let n = 0;
        for (let i = 0; i < 1200; i++) {
          const z = r(one(), one, o, d);
          if (z.t !== "F" && z.t !== "I" && z.g >= L.ds) n++;
        }
        return n / 1200;
      },
      z = [go(null), go(q)];
    L.arq = was;
    return o === L.u ? z : z.map((v) => 1 - v);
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
  function camera(S) {
    const W = S.W,
      H = S.H;
    S.hor = Math.round(H * (W < H ? 0.2 : 0.16));
    S.F = Math.min(W * 1.15, H * 0.92);
    S.wx = cl(W / 2 / (S.F / 20) / 9.2, 1, 2);
    S.ch = (12 * (H * (W < H ? 0.8 : 0.9) - S.hor)) / S.F;
    S.mh = W < H ? 3.5 : 3.5;
  }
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
    // side stands run down both edges where the screen is wide enough to see them
    const SL = 11.6 * S.wx;
    [-1, 1].forEach((d) => {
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
      ez = S.goal + 10;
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
    for (let z = st, i = k5; i > 0; z += 5, i--) if (i % 2) strip(z, Math.min(z + 5, S.goal), G1);
    // sideline apron
    strip(near, ez + 4, cold ? "#aebfc2" : "#1c6b33", hw, 99);
    strip(near, ez + 4, cold ? "#aebfc2" : "#1c6b33", -99, -hw);
    strip(ez, ez + 4, cold ? "#aebfc2" : "#1c6b33");
    // end zone
    const hc = lum(T[S.home].c1) < 0.02 ? "#23262d" : T[S.home].c1;
    strip(S.goal, ez, hc, -hw, hw);
    if (S.goal < 60) {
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
      if (z < near) continue;
      line(z, z - S.cz > 40 ? 0.42 : 0.2, wl);
    }
    for (let z = S.goal - Math.floor(S.goal - near); z < Math.min(S.goal, S.cz + 34); z++) {
      [-3.1 * S.wx, 3.1 * S.wx, -hw + 0.8, hw - 0.8].forEach((v) => line(z, 0.14, wl, v - 0.35, v + 0.35));
    }
    strip(near, ez, wl, -hw - 0.35, -hw);
    strip(near, ez, wl, hw, hw + 0.35);
    line(ez, 0.4, wl);
    line(S.goal, 0.4, "#fff");
    // yard numbers, laid flat
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    for (let z = S.goal - Math.floor((S.goal - near) / 10) * 10; z < Math.min(S.goal - 4, S.cz + 60); z += 10) {
      const yd = Math.round(S.goal - z),
        v = yd > 50 ? 100 - yd : yd;
      if (v < 10 || S.bare) continue;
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
    if (S.hit && (S.hit.t += dt) < 0.22) {
      const k = S.hit.t / 0.22,
        r = 26 + k * 74;
      c.save();
      c.translate(S.hit.x, S.hit.y);
      c.globalAlpha = 1 - k;
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          q = i % 2 ? r * 0.46 : r;
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.closePath();
      c.fillStyle = "#fff";
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = "#ffb51f";
      c.stroke();
      c.restore();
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
  const lv = (S, a, b, c) => [a, b, c][S.diff];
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

  SC.throw = {
    how: "A ring fills under each receiver as he gets open. Tap him when it turns gold, before the rush gets home.",
    keys: "Keys 1, 2, 3 throw left, middle, right",
    init(S) {
      const e = cl((S.r.qb + S.r.wr - S.r.pd * 2) / 34, -0.6, 0.7),
        w = lv(S, 0.62, 0.48, 0.38) * (1 + e * 0.45) * (S.pw === "trick" ? 1.5 : S.pw === "wall" ? 1.3 : 1);
      S.cz = -17.5;
      S.T = (lv(S, 4.6, 4.1, 3.7) + cl((S.r.ol - S.r.dl) / 26, -0.5, 0.6)) * (S.pw === "wall" ? 1.42 : 1);
      // one comes open early and short, one in the middle, one late and deep; one of them is mostly a decoy
      const order = [0, 1, 2].sort((a, b) => hsh(S.seed, a) - hsh(S.seed, b)),
        decoy = Math.floor(hsh(S.seed, 9) * 3);
      const room = cl(S.goal + 7, 6, 16);
      S.wr = [0, 1, 2].map((i) => {
        const d = order[i],
          depth = Math.min([4.5, 9, 14][d], room * [0.45, 0.72, 0.95][d]),
          x0 = [-7.6, 5.2, 7.9][i] * S.wx * (i === 1 ? 0.62 : 1),
          sd = x0 < 0 ? 1 : -1,
          v = Math.floor(hsh(S.seed, 20 + i) * 3);
        return {
          x0,
          d,
          c: [1.15, 1.95, 2.75][d] * (S.T / 4.1) ** 0.5 + hsh(S.seed, 30 + i) * 0.3,
          w: w * [1, 1.05, 0.95][d],
          m: i === decoy ? 0.55 : 1,
          pts: [
            [x0, 0.6],
            [x0 + sd * 0.4, depth * [0.75, 0.8, 0.7][d]],
            [x0 + sd * S.wx * [[5, 3.4, 0.6][v], [4.4, -1.4, 2.6][v], [4.6, 0.3, 3][v]][d], depth],
            [x0 + sd * S.wx * [[9, 6, 1.2][v], [8, -2.6, 3][v], [7.4, 0.4, 5][v]][d], depth * (d === 1 && v === 2 ? 0.86 : 1.06)],
          ],
          p: S.pl.wr[i],
          cb: S.pl.cb[i],
        };
      });
      S.read = [...S.wr].filter((r) => r.m === 1).sort((a, b) => a.c - b.c)[0];
      S.hint = "Wait for gold, then tap him";
    },
    pos(r, t) {
      const u = cl((t / (r.c + 0.9)) * 3, 0, 3),
        i = Math.min(2, Math.floor(u)),
        k = u - i,
        a = r.pts[i],
        b = r.pts[i + 1];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    },
    open(r, t) {
      const d = Math.abs(t - r.c) / r.w;
      return r.m * (d < 0.55 ? 1 : d < 1.25 ? 1 - (d - 0.55) / 0.7 : 0) + 0;
    },
    step(S, dt) {
      if (S.q != null) return;
      if (S.t >= S.T) {
        S.q = 0.04;
        S.end = "sack";
      }
    },
    go(S, i) {
      const r = S.wr[i];
      if (!r || S.q != null || S.t < 0.35) return;
      const o = this.open(r, S.t);
      S.to = i;
      S.q = cl(0.1 + o * 0.8 + (o > 0.9 && S.t < S.T * 0.86 ? 0.1 : 0) + (r.d === 2 && o > 0.6 ? 0.05 : 0), 0, 1);
      S.call = ["short", "pass", "deep"][r.d];
      S.from = [0.6, -6.4, 3.4];
      S.word = o > 0.9 ? "Dime" : o > 0.55 ? "On target" : o > 0.2 ? "Tight window" : "Into coverage";
    },
    tap(S, X, Y) {
      let b = -1,
        bd = 1e9;
      S.wr.forEach((r, i) => {
        const [x, z] = this.pos(r, S.t),
          [a, y, k] = at(S, x, z),
          d = Math.hypot(a - X, (y - S.mh * 0.45 * k - Y) * 0.8);
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      if (bd < Math.max(90, S.W * 0.16)) this.go(S, b);
    },
    key(S, k) {
      if (k >= "1" && k <= "3") {
        const o = [0, 1, 2].sort((a, b) => this.pos(S.wr[a], S.t)[0] - this.pos(S.wr[b], S.t)[0]);
        this.go(S, o[k - 1]);
      }
    },
    draw(S, c) {
      const t = S.t,
        K = S.kit,
        P_ = [],
        fin = S.q != null,
        ft = S.ft || 0,
        late = cl((t - S.T * 0.72) / (S.T * 0.28), 0, 1);
      if (S.pw === "eye" && !fin)
        S.wr.forEach((r) => {
          c.setLineDash([10, 8]);
          c.lineWidth = 4;
          c.strokeStyle = r === S.read ? "#ffd21f" : "rgba(255,255,255,.55)";
          c.beginPath();
          r.pts.forEach((p, i) => {
            const [X, Y] = at(S, p[0], p[1]);
            i ? c.lineTo(X, Y) : c.moveTo(X, Y);
          });
          c.stroke();
          c.setLineDash([]);
        });
      // receivers and the men on them
      S.wr.forEach((r, i) => {
        let [x, z] = this.pos(r, t);
        const o = this.open(r, t),
          [x2, z2] = this.pos(r, t + 0.1),
          far = 1 + o * 3,
          sd = i ? 1 : -1,
          frz = S.pw === "trick" && t < 1.3 ? 0.25 : 1;
        const tgt = fin && S.to === i,
          got = tgt && S.out && ft > S.fly && ((S.out.ps && S.out.g > 0) || S.out.td || S.out.two);
        let dx = x - Math.sign(x2 - x || 1) * far * 0.8 + sd * 0.3,
          dz = z * frz + far * 0.7 + 0.5;
        if (got) z += Math.min((ft - S.fly) * 6, S.out.td ? 9 : 2.4);
        if (!fin) {
          const gold = o > 0.9;
          ring(
            S,
            c,
            x,
            z,
            gold ? 1.7 + Math.sin(S.ct * 14) * 0.12 : 1.45,
            Math.max(0.04, o),
            gold ? "#ffd21f" : o > 0.45 ? "#ff9d2e" : "#ff5a4d",
            gold ? 8 : 5,
          );
        }
        P_.push([
          z,
          () => {
            const [X, Y, k] = at(S, x, z);
            man(c, X, Y, S.mh * k, {
              k: K.off,
              n: nums(r.p, i),
              sk: skin(r.p, i),
              b: !(fin && tgt) && t > 0.1 ? 1 : 0,
              p:
                t < 0.08 && !fin
                  ? "set"
                  : tgt && ft > S.fly - 0.25
                    ? got && S.out.td && ft > S.fly + 0.6
                      ? "cheer"
                      : got
                        ? "carry"
                        : "reach"
                    : "run",
              a: S.ct * 13 + i,
              up: tgt && !got && ft > S.fly - 0.2 && ft < S.fly + 0.3 ? 14 : 0,
              ball: got,
              lean: cl((x2 - x) * 1.2, -0.18, 0.18),
            });
            if (!fin && o > 0.9) arrow2(c, X, Y - S.mh * k * 1.22 - Math.abs(Math.sin(S.ct * 9)) * 6, Math.max(9, k * 0.55));
            if (!fin && S.keys) word(c, String(this.rank(S, i)), X, Y + k * 0.55, Math.max(16, k * 0.8));
          },
        ]);
        P_.push([
          dz,
          () => {
            const [X, Y, k] = at(S, dx, dz);
            man(c, X, Y, S.mh * k, {
              k: K.def,
              n: nums(r.cb, 30 + i),
              sk: skin(r.cb, 30 + i),
              p: tgt && S.out && !got && ft > S.fly - 0.2 ? "reach" : t < 0.08 ? "set" : "run",
              a: S.ct * 12 + i * 2,
              ball: tgt && S.out && /int|six/.test(S.out.e) && ft > S.fly,
              look: cl((x - dx) * 0.4, -1, 1),
            });
          },
        ]);
      });
      // the line, giving ground as the clock runs
      const back = cl(t / S.T, 0, 1) * 2.6;
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 1.75,
          z = -0.8 - back * (i % 2 ? 0.8 : 1),
          wob = Math.sin(S.ct * 9 + i * 2) * 0.09;
        P_.push([
          z,
          () => {
            const [X, Y, k] = at(S, x * 1.05 + wob, z);
            man(c, X, Y, S.mh * k, {
              k: K.off,
              n: 50 + ((i * 7 + S.seed) % 29),
              bd: 1,
              sk: SK[(i * 5 + S.seed) % 6],
              b: 1,
              p: t < 0.05 ? "set" : "block",
            });
          },
        ]);
        if (i < 4) {
          const free = i === S.free,
            zz = free && late > 0 ? 0.7 - back + (-6.6 - (0.7 - back)) * late : 0.9 - back * 0.9,
            xx =
              free && late > 0
                ? (i - 1.5) * 2.1 + (0.4 - (i - 1.5) * 2.1) * late + Math.sin(late * 3) * (i < 2 ? -2.2 : 2.2)
                : (i - 1.5) * 1.9 - wob;
          P_.push([
            zz,
            () => {
              const [X, Y, k] = at(S, xx, zz);
              man(c, X, Y, S.mh * k, {
                k: K.def,
                n: 90 + i,
                sk: SK[(i * 3 + S.seed) % 6],
                p: t < 0.05 ? "set" : free && late > 0.2 ? "run" : "block",
                a: S.ct * 14,
                look: 0,
              });
            },
          ]);
        }
      }
      // quarterback
      const dq = -4.2 - Math.min(2.4, t * 2.6),
        sacked = S.end === "sack" || (S.out && S.out.e === "sk" && ft > 0.2);
      P_.push([
        dq,
        () => {
          const [X, Y, k] = at(S, 0, dq);
          const lk = S.wr.reduce((a, r) => (this.open(r, t) > this.open(a, t) ? r : a), S.wr[0]);
          man(c, X, Y, S.mh * k * 1.06, {
            k: K.off,
            n: nums(S.pl.qb, 1),
            sk: skin(S.pl.qb, 1),
            b: 1,
            p: sacked ? "down" : fin ? "throw" : "qb",
            v: fin ? cl(ft * 6, 0, 1) : 0,
            ball: !fin || ft < 0.1,
            a: 0,
            up: fin ? 0 : Math.abs(Math.sin(S.ct * 6)) * 2.5,
            look: cl(this.pos(lk, t)[0] * 0.08, -0.7, 0.7),
            d: -1,
          });
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
      if (fin && !sacked) {
        // the ball in the air
        const r = S.wr[S.to],
          [x, z] = this.pos(r, S.t),
          u = cl(ft / S.fly, 0, 1),
          bad = S.out && /int|six/.test(S.out.e),
          miss = S.out && !bad && !(S.out.td || S.out.g > 0 || S.out.two),
          ex = x + (miss ? 1.5 * (u > 0.8 ? 1 : 0.6) : bad ? -1 : 0),
          h = 3.2 + Math.sin(u * Math.PI) * (1.4 + r.d * 1.7) - u * 0.6 - (miss && ft > S.fly ? (ft - S.fly) * 9 : 0);
        if (u < 1 || (miss && ft < S.fly + 0.32)) {
          for (let i = 0; i < 7; i++) {
            const v = u - i * 0.035;
            if (v < 0 || S.calm) break;
            const [X, Y, k] = at(
              S,
              ex * v + 0.5 * (1 - v),
              -6.4 + (z + 6.4) * v,
              3.2 + Math.sin(v * Math.PI) * (1.4 + r.d * 1.7) - v * 0.6,
            );
            c.fillStyle = `rgba(255,225,120,${0.4 - i * 0.05})`;
            c.beginPath();
            c.arc(X, Y, k * 0.3, 0, TAU);
            c.fill();
          }
          const [X, Y, k] = at(
            S,
            ex * u + 0.5 * (1 - u) + (miss && ft > S.fly ? (ft - S.fly) * 3 : 0),
            -6.4 + (z + 6.4) * u,
            Math.max(0.2, h),
          );
          pig(c, X, Y, k * 0.42, -0.9 + Math.sin(S.ct * 40) * 0.1);
        }
      }
      if (sacked && !S.boom) {
        S.boom = 1;
        const [X, Y] = at(S, 0, -6.4, 1.5);
        burst(S, X, Y, 26, ["#fff", "#ffb51f", (T[S.dt] || T[G.u]).c1], 420);
        S.shake = 0.35;
      }
    },
    rank(S, i) {
      return [0, 1, 2].sort((a, b) => this.pos(S.wr[a], S.t)[0] - this.pos(S.wr[b], S.t)[0]).indexOf(i) + 1;
    },
    bar: (S) => ["Pocket", 1 - S.t / S.T],
    fin(S) {
      S.fly = S.to == null ? 0 : 0.42 + S.wr[S.to].d * 0.16;
      return S.fly + 1.1;
    },
    bot(S, sk) {
      const r = S.wr.filter((r) => r.m === 1).sort((a, b) => a.c - b.c)[0];
      if (S.t > r.c + 0.12 + (1 - sk) * (0.2 + hsh(S.seed, 77) * 1.3)) this.go(S, S.wr.indexOf(r));
    },
  };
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

  SC.run = {
    how: "Tap left or right to change lanes. Hit the gap in the line, then cut away when a tackler lunges at you.",
    keys: "Left and right arrows cut",
    init(S) {
      const e = cl((S.r.rb - S.r.rd) / 30, -0.5, 0.6);
      S.cz = -14;
      S.call = "run";
      // near the goal line the lane is stretched so there is room to run, and the yard numbers are left off
      if (S.goal < 28) {
        S.goal = 28;
        S.bare = 1;
      }
      S.lw = 1.95 * Math.min(1.35, S.wx);
      S.l = 2;
      S.x = 0;
      S.z = -5;
      S.v = 0;
      S.hole = [0, 1, 3, 4][Math.floor(hsh(S.seed, 1) * 4)];
      if (S.pw === "wall") S.hole = S.hole < 2 ? 1 : 3;
      S.sp = lv(S, 6.9, 7.7, 8.5);
      S.rx = lv(S, 6.6, 5.6, 4.9) * (1 + e * 0.35);
      S.hp = S.r.rb >= 78 ? 1 : 0;
      S.sc = 0;
      const g = Math.max(12, S.goal);
      S.rows = [0, 1, 2, 3].map((i) => {
        const z = 9 + i * 5.6;
        return {
          z: Math.min(z, g + 6 + i),
          l: Math.floor(hsh(S.seed, 40 + i) * 5),
          m: i > 0 && hsh(S.seed, 50 + i) < lv(S, 0.15, 0.4, 0.6) ? 1 : 0,
          p: S.pl.def[i],
          s: 0,
          k: i,
        };
      });
      S.hint = "Find the gap";
    },
    step(S, dt) {
      if (S.q != null) return;
      if (S.slow > 0) S.slow -= dt;
      const sp = S.t < 0.25 ? 0 : S.z < 3 ? S.sp * 0.62 : S.sp;
      S.z += sp * (S.slow > 0 ? 0.35 : 1) * dt;
      const tx = (S.l - 2) * S.lw;
      S.x += cl(tx - S.x, -dt * S.lw * 7.5, dt * S.lw * 7.5);
      S.cz = S.calm ? -14 + Math.max(0, S.z - 4) * 0.55 : S.z < -3 ? -14 : S.z - 11;
      S.cx = S.x * (S.W < S.H ? 0.62 : 0.2);
      if (!S.thru && S.z > 2.4) {
        S.thru = 1;
        const wide = S.pw === "wall" ? 1.6 : 0.62;
        if (Math.abs(S.x - (S.hole - 2) * S.lw) < S.lw * wide) {
          S.sc += 0.24;
          S.pop = "Through the gap";
        } else {
          S.slow = 0.55;
          S.l = S.hole;
          S.pop = "Piled up";
          S.bump = 1;
          S.sc -= 0.12;
        }
        S.hint = "Cut when he lunges";
      }
      for (const r of S.rows) {
        if (r.s > 1) continue;
        const d = r.z - S.z;
        if (r.x == null) r.x = (r.l - 2) * S.lw;
        const bite = S.pw === "trick" && r.k < 2;
        if (d < S.rx + 7 && r.s === 0 && !bite) {
          // he mirrors you until he commits
          const w = (S.l - 2) * S.lw;
          r.x += cl(w - r.x, -dt * S.lw * 3.4, dt * S.lw * 3.4);
          if (d < S.rx) {
            r.s = 1;
            r.tx = Math.abs(w - r.x) < S.lw * 1.6 ? w : r.x;
          }
        }
        if (r.s === 1) {
          r.x += cl(r.tx - r.x, -dt * S.lw * 4, dt * S.lw * 4);
          r.z -= dt * 2.2;
        }
        if (d < 0.7) {
          r.s = 2;
          const m2 = r.m ? r.x + (r.x > 0 ? -1 : 1) * S.lw * 2 : null;
          if (Math.abs(S.x - r.x) < S.lw * 0.6) {
            r.hit = 1;
            S.bump = 1;
            if (S.hp > 0) {
              S.hp--;
              S.sc += 0.06;
              S.slow = 0.25;
              S.pop = "Runs through him";
            } else {
              S.q = cl(0.06 + S.sc, 0, 1);
              S.end = "tackle";
              S.by = r;
              return;
            }
          } else {
            S.sc += 0.17;
            S.pop = ["Made him miss", "Gone", "Ankles", "Nobody left"][r.k];
          }
          if (r.k === 3) {
            S.q = cl(0.06 + S.sc, 0, 1);
            S.end = "free";
            return;
          }
          void m2;
        }
      }
    },
    go(S, d) {
      if (S.q != null || S.slow > 0.3) return;
      S.l = cl(S.l + d, 0, 4);
      S.cut = d;
      S.ctm = S.ct;
      sfx("cut");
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
        t = S.t,
        fin = S.q != null,
        ft = S.ft || 0,
        op = ease((t - 0.15) / 0.6);
      // the gap, and a lane marker under the runner
      const lane = (l, col) => {
        const x = (l - 2) * S.lw,
          a = at(S, x - S.lw * 0.42, 0.2),
          b = at(S, x + S.lw * 0.42, 0.2),
          e = at(S, x + S.lw * 0.42, 5),
          f0 = at(S, x - S.lw * 0.42, 5);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(b[0], b[1]);
        c.lineTo(e[0], e[1]);
        c.lineTo(f0[0], f0[1]);
        c.fill();
      };
      if (S.z < 4 && (op > 0.35 || S.pw === "eye")) lane(S.hole, `rgba(255,210,31,${0.35 + Math.sin(S.ct * 12) * 0.16})`);
      // blockers and the front, pushed apart where the gap is
      for (let l = 0; l < 5; l++)
        for (const [z, d] of [
          [1.2, 0],
          [2.6, 1],
        ]) {
          const dir = l === S.hole ? (l < 2 ? -1 : 1) : 0,
            sh = l === S.hole ? op * S.lw * 0.95 * dir : l === S.hole + dir ? 0 : 0,
            x = (l - 2) * S.lw + sh + Math.sin(S.ct * 8 + l) * 0.07,
            zz = z + (l === S.hole ? op * 1.1 : 0) + (d ? 0 : 0);
          P_.push([
            zz,
            () => {
              const [X, Y, k] = at(S, x, zz);
              if (Y < S.H + 160)
                man(c, X, Y, S.mh * k, {
                  k: d ? K.def : K.off,
                  n: d ? 90 + l : 60 + l * 3,
                  sk: SK[(l * 5 + d + S.seed) % 6],
                  b: d ? 0 : 1,
                  p: t < 0.2 ? "set" : l === S.hole && op > 0.8 && d ? "down" : "block",
                  d: l < 2 ? -1 : 1,
                });
            },
          ]);
        }
      S.rows.forEach((r) => {
        const x = r.x == null ? (r.l - 2) * S.lw : r.x,
          past = r.s > 1 && !r.hit;
        P_.push([
          r.z,
          () => {
            const [X, Y, k] = at(S, x, r.z);
            if (r.z < S.cz + 2) return;
            if (r.s === 1) ring(S, c, x, r.z, 1.35, 1, "#ff3b30", 6);
            man(c, X, Y, S.mh * k, {
              k: K.def,
              n: nums(r.p, 50 + r.k),
              sk: skin(r.p, 50 + r.k),
              p:
                r.hit && S.by === r
                  ? "dive"
                  : r.hit || past
                    ? "down"
                    : r.s === 1 && r.z - S.z < 2.6
                      ? "dive"
                      : t < 0.2
                        ? "set"
                        : S.pw === "trick" && r.k < 2
                          ? "set"
                          : "run",
              d: (r.x || 0) > S.x ? -1 : 1,
              a: S.ct * 13 + r.k,
              look: cl((S.x - x) * 0.4, -1, 1),
            });
            if (r.s === 1) word(c, "!", X, Y - S.mh * k * 1.2, Math.max(22, k * 1.1), "#ff3b30", "#fff");
            if (S.pw === "trick" && r.k < 2 && r.s < 2) word(c, "?", X, Y - S.mh * k * 1.2, Math.max(20, k), "#ffd21f");
          },
        ]);
      });
      const down = fin && S.end === "tackle" && !(S.out && S.out.td) && ft > 0.15,
        td = S.out && S.out.td;
      const z = S.z + (fin && !down ? Math.min(ft, 0.9) * S.sp : 0);
      P_.push([
        z,
        () => {
          const [X, Y, k] = at(S, S.x, z),
            cut = S.ctm != null ? cl(1 - (S.ct - S.ctm) / 0.28, 0, 1) * S.cut : 0;
          if (!S.calm && S.z > 3 && !fin)
            for (let i = 1; i < 4; i++) {
              c.globalAlpha = 0.16 - i * 0.04;
              man(c, X - cut * i * k * 0.5, Y + i * 5, S.mh * k, { k: K.off, b: 1, p: "carry", a: S.ct * 15 - i * 0.4, ns: 1 });
            }
          c.globalAlpha = 1;
          man(c, X, Y, S.mh * k * 1.05, {
            k: K.off,
            n: nums(S.pl.rb, 2),
            sk: skin(S.pl.rb, 2),
            b: 1,
            p: down ? "down" : td && ft > 0.7 ? "cheer" : "carry",
            a: t < 0.25 ? 0 : S.ct * 15,
            ball: !down || S.out.e !== "fum",
            lean: cut * 0.42,
            up: Math.abs(cut) * 9,
            d: 1,
          });
          if (down && S.out && S.out.e === "fum")
            pig(c, X + 40 + ft * 60, Y - 20 - Math.abs(Math.sin(ft * 6)) * 30, k * 0.42, ft * 9);
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
      if (S.bump) {
        S.bump = 0;
        const [X, Y] = at(S, S.x, S.z + 0.6, 1.8);
        burst(S, X, Y, 20, ["#fff", "#ffb51f", K.off.trim], 360);
        S.shake = 0.25;
        sfx("hit");
      }
      if (!S.calm && S.z > 3 && !fin && !(S.slow > 0)) {
        c.strokeStyle = "rgba(255,255,255,.35)";
        c.lineWidth = 3;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = hsh(i, Math.floor(S.ct * 14)),
            x = i % 2 ? S.W * (0.86 + a * 0.14) : S.W * a * 0.14,
            y = S.H * (0.35 + hsh(i, 5) * 0.6);
          c.moveTo(x, y);
          c.lineTo(x + (i % 2 ? 1 : -1) * 16, y + 46);
        }
        c.stroke();
      }
      if (!fin && S.t < 1.6) {
        const y = S.H * 0.72,
          p = 1 + Math.sin(S.ct * 8) * 0.12;
        arrow(c, S.W * 0.09, y, 24 * p, -1, "#fff");
        arrow(c, S.W * 0.91, y, 24 * p, 1, "#fff");
      }
    },
    fin: (S) => (S.end === "free" ? 1.3 : 1.1),
    bot(S, sk) {
      if (!S.thru) {
        if (S.t > 0.5 && S.l !== S.hole && !(S.bt > S.t)) {
          S.bt = S.t + 0.16;
          if (R() < 0.3 + sk * 0.7) this.go(S, S.hole > S.l ? 1 : -1);
        }
        return;
      }
      const r = S.rows.find((r) => r.s === 1 && Math.abs(r.tx - (S.l - 2) * S.lw) < 0.3);
      if (r && !r.bt) {
        r.bt = 1;
        if (R() < 0.25 + sk * 0.75) this.go(S, S.l > 2 ? -1 : S.l < 2 ? 1 : R() < 0.5 ? 1 : -1);
      }
    },
  };

  SC.kick = {
    how: "Tap once to set your aim, leaning into the wind. Tap again when the power bar is in the gold.",
    keys: "Space sets the aim, then the power",
    init(S) {
      const k = cl((S.r.k - 70) / 25, -0.8, 0.9),
        w = { wind: 1, rain: 0.55, snow: 0.7, cold: 0.45 }[S.wxk] || 0.38;
      S.cz = -14.5;
      S.pz = 15 + cl(S.dist - 20, 0, 45) * 0.34;
      S.wind = (hsh(S.seed, 3) * 1.4 + 0.5) * w * (hsh(S.seed, 4) < 0.5 ? -1 : 1);
      S.mph = Math.max(1, Math.round(Math.abs(S.wind) * 15));
      S.drift = S.wind * (0.7 + S.dist / 55) * 1.9;
      S.om = lv(S, 1.75, 2.2, 2.7) * (1 - k * 0.14);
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
        S.aim = Math.sin(S.t * S.om - 1.2) * 5.4;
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
      S.x1 = S.aim + S.drift;
      S.word = S.q > 0.9 ? "Pure" : S.q > 0.6 ? "Solid" : S.q > 0.35 ? "Off the side" : "Shanked";
      sfx("kick");
    },
    tap(S) {
      this.go(S);
    },
    key(S, k) {
      if (k === " " || k === "Enter" || k === "ArrowUp") this.go(S);
    },
    draw(S, c) {
      const K = S.kit,
        fin = S.q != null,
        ft = S.ft || 0,
        [PX, PY, pk, phw] = posts(S, c, S.pz),
        P_ = [];
      const good = S.out && S.out.pts[S.out.o] === 3;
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
        if (S.pw === "eye") ringUp(c, PX - S.drift * pk, y, 21);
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
        const xT = good
            ? cl(S.x1, -2.2, 2.2)
            : S.q > 0.62
              ? Math.sign(S.x1 || S.wind) * 3.3
              : Math.abs(S.x1) > 3.6
                ? S.x1
                : Math.sign(S.x1 || S.wind) * 4.8,
          doink = !good && S.q > 0.62;
        if (u < 1.35 && !(doink && u > 1.32)) {
          const v = Math.min(u, doink ? 1 : 1.3),
            back = doink && u > 1 ? (u - 1) * 2 : 0,
            z = S.pz * v - back * 9,
            x = xT * v * (0.55 + 0.45 * v) + back * Math.sign(xT) * 4,
            y = Math.max(0.3, 0.5 + 13 * v - (doink ? 6.4 : 7) * v * v - back * back * 24);
          for (let i = 6; i > 0 && !S.calm; i--) {
            const w = Math.max(0, v - i * 0.03),
              [X, Y, k] = at(S, xT * w * (0.55 + 0.45 * w), S.pz * w, 0.5 + 13 * w - 7 * w * w);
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
        wy = S.H * 0.045 + 18,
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

  SC.stop = {
    how: "Watch where the ball goes and tap that side: left, middle or right. Then tap again when the ring closes on him.",
    keys: "Left, down and right arrows pick a side. Space makes the hit",
    init(S) {
      const e = cl((S.r.d - S.r.o) / 30, -0.5, 0.6);
      S.cz = -17;
      S.run = S.call === "run";
      S.side = Math.floor(hsh(S.seed, 2) * 3) - 1;
      S.fake = S.pw !== "noise" && hsh(S.seed, 6) < lv(S, 0, 0.35, 0.6);
      S.rt = lv(S, 2.5, 2.05, 1.75) * (S.pw === "noise" ? 1.3 : 1);
      S.ts = lv(S, 1.25, 1.05, 0.88) * (S.pw === "noise" ? 1.25 : 1);
      S.tw = lv(S, 0.17, 0.13, 0.1) * (1 + e * 0.4);
      S.sx = 4.9 * S.wx;
      S.me = 0;
      S.ph = "read";
      S.hint = "Which way is it going?";
    },
    // where the runner or the ball is headed, with a false step first when they fake
    lean(S) {
      const f0 = S.fake ? 0.42 : 0;
      return S.t < f0
        ? -(S.side || 1) * ease(S.t / 0.3) * 0.5
        : S.side * ease((S.t - f0 - 0.1) / 0.9) - (S.fake ? (S.side || 1) * 0.5 * (1 - ease((S.t - f0) / 0.3)) : 0);
    },
    step(S, dt) {
      if (S.q != null) return;
      if (S.ph === "read" && S.t > S.rt) this.pickS(S, null);
      if (S.ph === "hit") {
        const u = (S.t - S.pt) / S.ts;
        S.u = u;
        if (u > 1.3) this.end(S, 0);
      }
      const x = (S.pk || 0) * S.sx;
      S.me += cl(x - S.me, -dt * 15 * S.wx, dt * 15 * S.wx);
    },
    pickS(S, s) {
      if (S.ph !== "read" || S.t < 0.25) return;
      S.pk = s == null ? 0 : s;
      S.ok = s === S.side;
      S.quick = S.ok ? cl(1.25 - (S.t / S.rt) * 0.6, 0.6, 1) : 0;
      S.ph = "hit";
      S.pt = Math.max(S.t, 0);
      S.hint = "Now. Time the hit";
      S.pop = s == null ? "Froze" : S.ok ? "Good read" : "Wrong way";
      sfx("cut");
    },
    end(S, v) {
      S.hitv = v;
      S.q = cl((S.ok ? 0.45 * S.quick : 0) + v * (S.ok ? 0.55 : 0.36) + 0.02, 0, 1);
      S.word = v > 0.9 ? "Perfect timing" : v > 0.45 ? "Right there" : v > 0 ? "A half step late" : "Whiffed";
    },
    go(S) {
      if (S.ph !== "hit" || S.q != null || S.t - S.pt < 0.18) return;
      const d = Math.abs(S.u - 1) * S.ts;
      this.end(S, d < S.tw ? 1 : cl(1 - (d - S.tw) / (S.tw * 3), 0, 1));
      S.boom = 0;
    },
    tap(S, X) {
      if (S.ph === "read") this.pickS(S, X < S.W * 0.36 ? -1 : X > S.W * 0.64 ? 1 : 0);
      else this.go(S);
    },
    key(S, k) {
      const s = { ArrowLeft: -1, a: -1, 1: -1, ArrowDown: 0, ArrowUp: 0, s: 0, 2: 0, ArrowRight: 1, d: 1, 3: 1 }[k];
      if (S.ph === "read" && s != null) this.pickS(S, s);
      else if (S.ph === "hit" && (k === " " || k === "Enter")) this.go(S);
    },
    draw(S, c) {
      const K = S.kit,
        t = S.t,
        fin = S.q != null,
        ft = S.ft || 0,
        P_ = [],
        ln = this.lean(S),
        u = S.ph === "hit" ? cl(S.u || 0, 0, 1.15) : 0;
      // the three zones to choose from
      if (S.ph === "read" && !fin)
        [-1, 0, 1].forEach((s) => {
          const x = s * S.sx,
            w = S.sx * 0.42,
            a = at(S, x - w, -3.2),
            b = at(S, x + w, -3.2),
            e = at(S, x + w, 0.4),
            f0 = at(S, x - w, 0.4);
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
          c.lineTo(e[0], e[1]);
          c.lineTo(f0[0], f0[1]);
          c.closePath();
          c.fillStyle = S.pw === "eye" && s === S.side ? "rgba(255,210,31,.55)" : "rgba(255,255,255,.16)";
          c.fill();
          c.lineWidth = 3;
          c.strokeStyle = S.pw === "eye" && s === S.side ? "#ffd21f" : "rgba(255,255,255,.75)";
          c.stroke();
        });
      // their offense, facing you
      const tgtX = S.side * S.sx;
      let cx,
        cz = 10.5;
      if (S.run) {
        cx = ln * S.sx * 0.72;
        cz = 10.5 - ease(t / S.rt) * 4.2;
        if (S.ph === "hit") {
          cx = tgtX * (0.72 + 0.28 * Math.min(1, u));
          cz = 6.3 - Math.min(1, u) * 7.6;
        }
      }
      for (let i = 0; i < 5; i++) {
        const pull = S.run && i === (S.side > 0 ? 1 : 3) && S.side ? ease((t - 0.3) / 0.9) : 0,
          x = (i - 2) * 1.75 + pull * S.side * 4.5 + (S.run ? ln * 0.7 : 0),
          z = 4.6 + pull * 0.9 - (S.run ? 0.8 : -0.5) * ease(t / 1.2);
        P_.push([
          z,
          () => {
            const [X, Y, k] = at(S, x, z);
            man(c, X, Y, S.mh * k, {
              k: K.off,
              n: 58 + i * 4,
              bd: 1,
              sk: SK[(i * 5 + S.seed) % 6],
              p: t < 0.05 ? "set" : pull > 0.1 ? "run" : "block",
              a: S.ct * 12,
            });
          },
        ]);
        if (i < 4)
          P_.push([
            z - 1.5,
            () => {
              const [X, Y, k] = at(
                S,
                (i - 1.5) * 1.9 + (S.run ? ln * 0.4 : 0),
                3 + Math.sin(S.ct * 7 + i) * 0.07 + (S.run ? -0.5 : 0.9) * ease(t / 1.2),
              );
              man(c, X, Y, S.mh * k, { k: K.def, n: 91 + i, sk: SK[(i * 3 + S.seed) % 6], b: 1, p: t < 0.05 ? "set" : "block" });
            },
          ]);
      }
      const qz = S.run ? 8.6 : 8.4 + ease(t / 1) * 2.4,
        thr = !S.run && S.ph === "hit";
      P_.push([
        qz,
        () => {
          const [X, Y, k] = at(S, S.run ? -ln * 0.8 : 0, qz);
          man(c, X, Y, S.mh * k, {
            k: K.off,
            n: nums(S.pl.oqb, 7),
            sk: skin(S.pl.oqb, 7),
            p: thr ? "throw" : "qb",
            v: thr ? 1 : 0,
            ball: !S.run && !thr,
            look: S.run ? 0 : cl(ln * 1.3, -1, 1),
          });
        },
      ]);
      const sl = thr || (fin && !S.run),
        made = fin && S.out && S.out.good;
      // three receivers cross toward the zones on a pass; the runner carries on a run
      if (!S.run)
        [-1, 0, 1].forEach((s) => {
          const k0 = ease(t / S.rt),
            x = s * S.sx * (0.75 + 0.25 * k0),
            z = s === S.side ? 6 - k0 * 5 : 6 - k0 * 3;
          P_.push([
            z,
            () => {
              const [X, Y, k] = at(S, x, z);
              const me_ = s === S.side;
              if (me_ && S.ph === "hit") S.tp = [X, Y, k];
              man(c, X, Y, S.mh * k, {
                k: K.off,
                n: nums(S.pl.owr[s + 1], 80 + s),
                sk: skin(S.pl.owr[s + 1], 80 + s),
                p:
                  sl && me_ && u > 0.6 ? (fin && made ? "reach" : fin && ft > 0.5 ? "carry" : "reach") : t < 0.05 ? "set" : "run",
                a: S.ct * 12 + s,
                ball: fin && me_ && !made && ft > 0.2,
              });
            },
          ]);
        });
      P_.push([
        11.2,
        () => {
          if (S.run) return;
          const [X, Y, k] = at(S, 2.2, 10.2 - ease(t) * 0.8);
          man(c, X, Y, S.mh * k, { k: K.off, n: nums(S.pl.orb, 22), sk: skin(S.pl.orb, 22), p: "block" });
        },
      ]);
      if (S.run)
        P_.push([
          cz,
          () => {
            const [X, Y, k] = at(S, cx, cz);
            S.tp = [X, Y, k];
            man(c, X, Y, S.mh * k * 1.04, {
              k: K.off,
              n: nums(S.pl.orb, 22),
              sk: skin(S.pl.orb, 22),
              p: fin && made && ft > 0.12 ? "down" : "carry",
              a: S.ct * 14,
              ball: 1,
              lean: cl(ln * 0.16, -0.2, 0.2),
              d: 1,
            });
          },
        ]);
      const mz = -4.6 + (S.ph === "hit" ? Math.min(1, u) * 2.4 : 0) + (S.run ? 0 : S.ph === "hit" ? Math.min(1, u) * 1.6 : 0);
      P_.push([
        mz,
        () => {
          const [X, Y, k] = at(S, S.me + (S.ph === "read" ? Math.sin(S.ct * 5) * 0.12 : 0), mz);
          man(c, X, Y, S.mh * k * 1.06, {
            k: K.def,
            n: nums(S.pl.lb, 44),
            sk: skin(S.pl.lb, 44),
            b: 1,
            p: fin ? (made ? (S.run ? "dive" : "reach") : "down") : S.ph === "read" ? "set" : "run",
            a: S.ct * 14,
            up: fin && !S.run ? 16 : 0,
            d: S.side < 0 ? -1 : 1,
          });
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
      if (S.ph === "read" && !fin)
        [-1, 0, 1].forEach((q) => {
          const [X, Y0] = at(S, q * S.sx * 0.86, -6.6),
            Y = Math.min(Y0, S.H - 92);
          word(c, ["Left", "Middle", "Right"][q + 1], cl(X, 42, S.W - 42), Y, S.W < 600 ? 24 : 32);
        });
      if (!S.run && S.ph === "hit" && S.tp) {
        const [ax, ay] = at(S, 0, qz, 3.2),
          v = Math.min(1, u),
          X = ax + (S.tp[0] - ax) * v,
          Y = ay + (S.tp[1] - S.mh * S.tp[2] - ay) * v - Math.sin(v * Math.PI) * 50;
        if (!fin || ft < 0.2) pig(c, X, Y, S.tp[2] * (0.28 + v * 0.16), 0.9);
      }
      if (S.ph === "hit" && !fin && S.tp) {
        const [X, Y, k] = S.tp,
          y = Y - S.mh * k * (S.run ? 0.5 : 0.95),
          r0 = S.mh * k * 0.5,
          r = r0 * (1 + Math.max(0, 1 - u) * 2.6),
          hot_ = Math.abs(u - 1) * S.ts < S.tw;
        c.lineWidth = 9;
        c.strokeStyle = INK;
        c.beginPath();
        c.arc(X, y, r0, 0, TAU);
        c.stroke();
        c.lineWidth = 5;
        c.strokeStyle = hot_ ? "#ffd21f" : "#fff";
        c.stroke();
        c.lineWidth = 11;
        c.strokeStyle = INK;
        c.beginPath();
        c.arc(X, y, r, 0, TAU);
        c.stroke();
        c.lineWidth = 6;
        c.strokeStyle = hot_ ? "#ffd21f" : "#ff5a4d";
        c.stroke();
      }
      if (fin && !S.boom && ft > 0.08) {
        S.boom = 1;
        if (made && S.tp) {
          burst(S, S.tp[0], S.tp[1] - S.mh * S.tp[2] * 0.5, 30, ["#fff", "#ffb51f", K.def.trim], 460);
          S.shake = 0.4;
          sfx("hit");
        }
      }
      if (S.pw === "noise" && !fin) {
        c.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          const v = (S.ct * 0.7 + i / 3) % 1;
          c.strokeStyle = `rgba(255,210,31,${(1 - v) * 0.7})`;
          [0, S.W].forEach((X) => {
            c.beginPath();
            c.arc(X, S.H * 0.3, 30 + v * S.W * 0.4, 0, TAU);
            c.stroke();
          });
        }
      }
    },
    bar: (S) => (S.ph === "read" ? ["Read", 1 - S.t / S.rt] : null),
    fin: () => 1.25,
    bot(S, sk) {
      if (S.ph === "read") {
        if (S.t > 0.95 + (1 - sk) * 0.5) this.pickS(S, R() < 0.33 + sk * 0.67 ? S.side : ((S.side + 2) % 3) - 1);
      } else {
        S.jit = S.jit == null ? (R() - 0.5) * 2 * (1 - sk) * 0.7 : S.jit;
        if (S.u * S.ts > S.ts + S.jit) this.go(S);
      }
    },
  };

  /* ---------- three more for the field, each with its own thumb ---------- */
  // Return: hold and steer. Five walls of blockers, one way through each.
  SC.ret = {
    how: "Hold your thumb down and slide it. The returner follows it into the gold gap in every wall.",
    keys: "Hold the left and right arrows to steer",
    init(S) {
      const e = cl((S.r.rb - S.r.rd) / 30, -0.5, 0.6);
      if (S.g0 == null) S.g0 = S.goal;
      if (S.g0 < 76) S.bare = 1;
      S.goal = Math.max(76, S.g0);
      S.los = S.fd = null;
      S.cz = -11;
      S.cx = 0;
      S.z = S.x = S.tx = S.vx = S.dir = S.sc = S.slow = 0;
      S.hp = 1;
      S.sp = lv(S, 9, 9.8, 10.6);
      S.xr = 5.4 * S.wx;
      const w = lv(S, 1.8, 1.42, 1.15) * S.wx ** 0.6 * (1 + e * 0.3) * (S.pw === "wall" ? 1.45 : 1);
      let g = 0;
      S.wv = [0, 1, 2, 3, 4].map((i) => {
        // the next gap is always a real move away from the last one, never out of reach
        const d = S.xr * (0.55 + hsh(S.seed, 60 + i) * 0.5),
          s = Math.abs(g) > S.xr * 0.4 ? -Math.sign(g) : hsh(S.seed, 70 + i) < 0.5 ? -1 : 1;
        g = cl(g + s * d, -S.xr * 0.86, S.xr * 0.86);
        return { z: 15 + i * 10.5, g, w, k: i, m: i > 1 ? lv(S, 0, 0.45, 0.8) * S.wx : 0, d: 0 };
      });
      S.hint = "Slide to the gold gap";
    },
    gx: (S, r) => cl(r.g + Math.sin(S.t * 1.7 + r.k * 2) * r.m, -S.xr, S.xr),
    step(S, dt) {
      if (S.q != null) return;
      if (S.slow > 0) S.slow -= dt;
      if (S.t > 0.45) S.z += S.sp * (S.slow > 0 ? 0.45 : 1) * dt;
      if (S.dir) S.tx = cl(S.tx + S.dir * 12 * S.wx * dt, -S.xr, S.xr);
      const x0 = S.x,
        m = dt * 10.5 * S.wx;
      S.x += cl(S.tx - S.x, -m, m);
      S.vx += ((dt ? (S.x - x0) / dt : 0) - S.vx) * Math.min(1, dt * 14);
      S.cz = S.z - 11;
      S.cx = S.x * 0.22;
      const r = S.wv.find((r) => !r.d);
      if (!r || S.z < r.z - 0.3) return;
      r.d = 1;
      const off = Math.abs(S.x - this.gx(S, r));
      if (off < r.w * 0.8) {
        S.sc += 0.19;
        S.pop = ["Clean", "Through", "Found the seam", "Still going", "Daylight"][r.k];
        sfx("tick");
      } else if (off < r.w * 1.2) {
        S.sc += 0.1;
        S.pop = "Squeezed by";
        sfx("cut");
      } else {
        S.bump = 1;
        sfx("hit");
        if (S.hp-- > 0) {
          S.slow = 0.5;
          S.pop = "Spins off him";
        } else {
          S.q = cl(0.05 + S.sc, 0, 1);
          S.end = "tackle";
          S.word = "Wrapped up";
          return;
        }
      }
      if (r.k > 3) {
        S.q = cl(0.05 + S.sc, 0, 1);
        S.end = "free";
      }
    },
    drag(S, X) {
      S.tx = cl((X / S.W - 0.5) * 2.5 * S.xr, -S.xr, S.xr);
    },
    tap(S, X) {
      this.drag(S, X);
    },
    key(S, k) {
      const d = k === "ArrowLeft" || k === "a" ? -1 : k === "ArrowRight" || k === "d" ? 1 : 0;
      if (!d) return;
      if (S.dir !== d) S.tx = S.x;
      S.dir = d;
      S.tx = cl(S.tx + d * 0.7 * S.wx, -S.xr, S.xr);
    },
    keyup(S, k) {
      if (S.dir === { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[k]) S.dir = 0;
    },
    draw(S, c) {
      const K = S.kit,
        P_ = [],
        fin = S.q != null,
        ft = S.ft || 0,
        td = S.out && S.out.td,
        nx = S.wv.find((r) => !r.d),
        z = S.z + (fin && S.end === "free" ? Math.min(ft, td ? 1.6 : 0.8) * S.sp * 0.8 : 0);
      if (fin && S.end === "free" && !S.calm) S.cz = z - 11;
      S.wv.forEach((r) => {
        const g = this.gx(S, r),
          d = r.z - S.z;
        if (d < -0.9 || d > 34) return;
        if (!r.d && (S.pw === "eye" || r === nx) && !fin) {
          // the way through, painted on the grass
          const [a, b, e, f0] = [
            [g - r.w, r.z - 5.5],
            [g + r.w, r.z - 5.5],
            [g + r.w * 0.85, r.z + 2],
            [g - r.w * 0.85, r.z + 2],
          ].map((p) => at(S, p[0], p[1]));
          c.fillStyle = `rgba(255,205,20,${0.78 + Math.sin(S.ct * 11) * 0.12})`;
          c.beginPath();
          [a, b, e, f0].forEach((p) => c.lineTo(p[0], p[1]));
          c.closePath();
          c.fill();
          c.lineWidth = 3;
          c.strokeStyle = "#fff";
          c.stroke();
          const [X, Y, k] = at(S, g, r.z, S.mh * 1.25);
          arrow2(c, X, Y - Math.abs(Math.sin(S.ct * 8)) * 8, Math.max(9, k * 0.62));
        }
        // each wall is pairs of blockers and tacklers, with the pair at the gap missing
        const n = Math.ceil((S.xr * 2 + 5) / (2.5 * S.wx ** 0.5));
        for (let i = 0; i <= n; i++) {
          const x0 = -S.xr - 2.5 + (i * (S.xr * 2 + 5)) / n,
            o = x0 - g;
          if (Math.abs(o) < r.w * 0.75 + 0.35) continue;
          const x = Math.abs(o) < r.w + 1.1 ? g + Math.sign(o) * (r.w + 1.1) : x0,
            wob = Math.sin(S.ct * 9 + i * 2 + r.k) * 0.08,
            id = i * 5 + r.k * 3 + S.seed;
          P_.push([
            r.z + 0.5,
            () => {
              const [X, Y, k] = at(S, x + wob, r.z + 0.5);
              man(c, X, Y, S.mh * k, { k: K.def, n: 20 + (id % 38), sk: SK[id % 6], p: d > 20 ? "run" : "block", a: S.ct * 12 + i, look: cl((S.x - x) * 0.3, -1, 1) });
            },
          ]);
          if (d < 24)
            P_.push([
              r.z - 0.5,
              () => {
                const [X, Y, k] = at(S, x - wob, r.z - 0.5);
                man(c, X, Y, S.mh * k, { k: K.off, n: 30 + ((id * 3) % 27), sk: SK[(id + 2) % 6], b: 1, p: "block" });
              },
            ]);
        }
      });
      const down = fin && !td && (S.end === "tackle" ? ft > 0.12 : ft > 0.75);
      P_.push([
        z,
        () => {
          const [X, Y, k] = at(S, S.x, z),
            ln = cl(S.vx / (24 * S.wx), -0.36, 0.36);
          if (!S.calm && !fin && S.z > 1)
            for (let i = 1; i < 4; i++) {
              c.globalAlpha = 0.17 - i * 0.04;
              man(c, X - ln * i * k * 0.9, Y + i * 6, S.mh * k, { k: K.off, b: 1, p: "carry", a: S.ct * 15 - i * 0.4, ns: 1 });
            }
          c.globalAlpha = 1;
          const early = S.t < 0.4;
          man(c, X, Y, S.mh * k * 1.06, {
            k: K.off,
            n: nums(S.pl.rb, 2),
            sk: skin(S.pl.rb, 2),
            b: 1,
            p: down ? "down" : td && ft > 0.9 ? "cheer" : early ? "reach" : "carry",
            a: early ? 0 : S.ct * 15,
            ball: !early || S.t > 0.3,
            lean: down ? 0 : ln,
            d: 1,
          });
          if (early && S.t < 0.3) pig(c, X, Y - S.mh * k * (1.2 + (0.3 - S.t) * 5), k * 0.42, S.ct * 8);
        },
      ]);
      if (down || (S.end === "tackle" && fin))
        P_.push([
          z - 0.1,
          () => {
            const v = ease(ft / 0.2),
              [X, Y, k] = at(S, S.x - 2.6 + v * 1.3, z - 0.1);
            man(c, X, Y, S.mh * k, { k: K.def, n: 41, sk: SK[S.seed % 6], p: "dive", d: 1 });
          },
        ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
      if (S.bump) {
        S.bump = 0;
        const [X, Y] = at(S, S.x, S.z + 0.6, 1.8);
        burst(S, X, Y, 20, ["#fff", "#ffb51f", K.off.trim], 360);
        S.shake = 0.28;
      }
      // the thumb strip: where you are, and where the gap is
      if (!fin && S.phase !== "ready") {
        const w = Math.min(S.W * 0.8, 520),
          y = S.H - 92,
          X = (x) => S.W / 2 + (x / S.xr) * w * 0.5;
        c.fillStyle = "rgba(8,12,18,.78)";
        c.beginPath();
        c.roundRect ? c.roundRect(S.W / 2 - w / 2 - 18, y - 13, w + 36, 26, 13) : c.rect(S.W / 2 - w / 2 - 18, y - 13, w + 36, 26);
        c.fill();
        if (nx) {
          const g = this.gx(S, nx),
            h = (nx.w / S.xr) * w * 0.5;
          c.fillStyle = "#ffd21f";
          c.fillRect(X(g) - h, y - 7, h * 2, 14);
        }
        c.beginPath();
        c.arc(X(S.x), y, 15, 0, TAU);
        c.fillStyle = "#fff";
        c.fill();
        c.lineWidth = 5;
        c.strokeStyle = INK;
        c.stroke();
      }
    },
    fin: (S) => (S.end === "free" ? 1.5 : 1),
    bot(S, sk) {
      const r = S.wv.find((r) => !r.d);
      if (!r) return;
      if (r.jt == null) r.jt = (R() - 0.5) * 2 * (1 - sk) * r.w * 3.4;
      S.tx = cl(this.gx(S, r) + r.jt, -S.xr, S.xr);
    },
  };

  // Jump ball: slide under it, then let go to jump.
  SC.jump = {
    how: "Slide your thumb to stay under the ball. Let go to jump when the ring turns gold.",
    keys: "Arrows slide, Space jumps",
    init(S) {
      const e = cl((S.r.wr - S.r.pd) / 30, -0.5, 0.6);
      if (S.g0 == null) S.g0 = S.goal;
      S.hail = S.g0 < 36 || (G.live && G.live.dec && G.live.dec.k === "eoh");
      S.goal = S.hail ? 4 : 24;
      S.bare = 1;
      S.los = S.fd = null;
      S.cz = -4.4;
      S.mz = 7;
      S.x = S.tx = S.vx = S.dir = 0;
      S.jt = null;
      S.xr = 3.7 * S.wx;
      S.T = lv(S, 4.7, 4.3, 3.9);
      S.tj = S.T - 0.27;
      S.tw = lv(S, 0.175, 0.125, 0.092) * (1 + e * 0.4);
      S.L1 = (hsh(S.seed, 3) * 2 - 1) * S.xr * 0.8;
      S.ds_ = S.L1 > 0 ? -1 : 1;
      S.dx = S.ds_ * 1.7;
      S.am = S.xr * lv(S, 0.45, 0.62, 0.78) * (hsh(S.seed, 4) < 0.5 ? -1 : 1);
      S.call = "deep";
      S.hint = "Get under it";
    },
    // the wind moves the spot around until the ball starts down
    land: (S, t) => cl(S.L1 + S.am * Math.sin(t * 2.1 + S.seed) * cl((S.T - 0.75 - t) / 1.3, 0, 1), -S.xr, S.xr),
    step(S, dt) {
      if (S.q != null) return;
      if (S.dir) S.tx = cl(S.tx + S.dir * 9 * S.wx * dt, -S.xr, S.xr);
      const x0 = S.x,
        m = dt * 6.6 * S.wx,
        l = this.land(S, S.t);
      S.x += cl(S.tx - S.x, -m, m);
      S.vx += ((dt ? (S.x - x0) / dt : 0) - S.vx) * Math.min(1, dt * 12);
      const dv = lv(S, 3.2, 4, 4.8) * S.wx * dt;
      S.dx += cl(l + S.ds_ * 1.5 - S.dx, -dv, dv);
      if (S.t > S.tj - 0.9) S.hint = "Let go on gold";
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
      if (k === " " || k === "Enter" || k === "ArrowUp") return this.leap(S);
      const d = k === "ArrowLeft" || k === "a" ? -1 : k === "ArrowRight" || k === "d" ? 1 : 0;
      if (!d) return;
      if (S.dir !== d) S.tx = S.x;
      S.dir = d;
      S.tx = cl(S.tx + d * 0.35 * S.wx, -S.xr, S.xr);
    },
    keyup(S, k) {
      SC.ret.keyup(S, k);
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
        got = out && ((out.ps && out.g > 0) || out.td || out.two),
        bad = out && /int|six/.test(out.e),
        since = t - S.T,
        hop = (t0) => (t0 == null || t < t0 ? 0 : Math.sin(cl((t - t0) / 0.66, 0, 1) * Math.PI)),
        rx = got || !fin ? S.x : S.x;
      if (!hit) {
        ring(S, c, l, S.mz, 1.35 + Math.sin(S.ct * 10) * 0.08, 1, Math.abs(S.x - l) < 0.75 ? "#ffd21f" : "#fff", 7);
        const [X, Y, k] = at(S, l, S.mz);
        c.fillStyle = "rgba(2,14,8,.5)";
        c.beginPath();
        c.ellipse(X, Y, k * 0.5, k * 0.2, 0, 0, TAU);
        c.fill();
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
            p: got && since > 0.65 ? (out.td || out.two ? "cheer" : "carry") : S.jt != null || t > S.tj - 0.7 ? "reach" : "run",
            a: mv ? S.ct * 14 : Math.PI * Math.round(S.ct * 2) * 0,
            up: air * 50,
            lean: fin ? 0 : cl(S.vx / (30 * S.wx), -0.22, 0.22),
            ball: got && hit,
          });
        },
      ]);
      P_.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
      // the ball: up out of the bottom of the screen, over everybody and down
      const ball = (v) => {
        const h = 3 + Math.sin(v * Math.PI) * 9.6 + v * 1.9;
        return at(S, l * v ** 0.7, -1.2 + (S.mz + 1.2) * v, h);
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
    keys: "Left and right arrows are your feet",
    init(S) {
      const e = cl((S.r.ol - S.r.dl) / 26, -0.5, 0.6);
      if (S.g0 == null) S.g0 = S.goal;
      S.need = 2.8;
      S.los = 0;
      if (S.g0 < 4) {
        S.goal = S.need;
        S.fd = null;
      } else {
        S.fd = S.need;
        S.goal = Math.max(24, S.g0);
      }
      S.bare = 1;
      S.cz = S.W < S.H ? -14.5 : -11.5;
      S.call = "run";
      S.n = 0;
      S.sum = S.push = S.vis = S.jolt = 0;
      S.side = hsh(S.seed, 2) < 0.5 ? -1 : 1;
      S.gap = lv(S, 0.76, 0.66, 0.57);
      S.nx = 1.25;
      S.pv = 0.35;
      S.tw = lv(S, 0.11, 0.08, 0.06) * (1 + e * 0.3) * (S.pw === "wall" ? 1.4 : 1);
      S.pwr = 0.37 * (1 + e * 0.12);
      S.hint = "Stay on the beat";
    },
    step(S, dt) {
      S.vis += (S.push - S.vis) * Math.min(1, dt * 7);
      S.jolt = Math.max(0, S.jolt - dt * 5);
      if (S.q != null) return;
      // they push back the whole time
      if (S.pw !== "wall") S.push = Math.max(-0.8, S.push - dt * lv(S, 0.04, 0.07, 0.1));
      if (S.t > S.nx + S.tw * 2.6) this.beat(S, 0);
    },
    beat(S, v, w) {
      S.sum += v;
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
        v = S.vis + S.jolt * 0.16 + (won ? ease(ft / 0.7) * Math.max(0, S.need + 0.9 - S.vis) : 0),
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
        put(x + sg * (i % 2 ? 1 : -1), v - 0.5 + o, { k: K.off, n: 54 + i * 5, sk: SK[(i * 5 + S.seed) % 6], b: 1, p: "block", lean: ln });
        put(x + 0.3 - sg, v + 0.75 + o, {
          k: K.def,
          n: 90 + i,
          sk: SK[(i * 3 + S.seed) % 6],
          p: won && ft > 0.35 && i % 2 ? "down" : "block",
          lean: -ln,
          d: i < 2 ? -1 : 1,
        });
        if (i < 4) put((i - 1.5) * 1.8, v + 1.9 + (i % 2) * 0.4, { k: K.def, n: nums(S.pl.def[i % 4], 70 + i), sk: skin(S.pl.def[i % 4], 70 + i), p: won && ft > 0.45 ? "down" : "block", d: i < 2 ? -1 : 1 });
      }
      // two friends shove from behind, the back squeezed between them
      [-1, 1].forEach((d) => put(d * 1.55, v - 2.25, { k: K.off, n: d < 0 ? 44 : 86, sk: SK[(S.seed + d + 7) % 6], b: 1, p: "block", lean: ln }));
      const bz = v - 1.7 + (won ? ease((ft - 0.2) / 0.6) * 2.6 : 0);
      put(0, bz, {
        k: K.off,
        n: nums(S.pl.rb, 2),
        sk: skin(S.pl.rb, 2),
        b: 1,
        p: won && ft > 0.75 ? "cheer" : fin && !won && ft > 0.45 ? "down" : "carry",
        a: S.ct * (fin ? 14 : 9),
        ball: 1,
        lean: ln * 1.4,
        up: won ? Math.sin(cl((ft - 0.2) / 0.6, 0, 1) * Math.PI) * 42 : 0,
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
    bar: (S) => ["Push", cl((S.vis + 0.4) / (S.need + 0.4), 0, 1)],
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
    keys: "Space hits the sled",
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
    key(S, k) {
      if (k === " " || k === "Enter") this.go(S);
    },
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
    keys: "Keys 1 to 4 pick a runner",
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
    key(S, k) {
      if (k >= "1" && k <= "4") this.go(S, k - 1);
    },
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
          if (stop) word(c, String(i + 1), X, Y + 20, 26, "#fff");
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
    keys: "Keys 1, 2, 3 catch left, middle, right",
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
    keys: "Keys 1 to 6 pick a place",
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
    key(S, k) {
      if (k >= "1" && k <= "6") this.go(S, k - 1);
    },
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
        c.fillText(S.keys ? `${i + 1}  ${STOPS[i]}` : STOPS[i], w / 2, h - 16);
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

  /* ---------- sound: made here, off until asked for ---------- */
  let AC = null,
    hum = null;
  const noisy = () => {
    const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    return b;
  };
  function sfx(k) {
    if (!G || !G.ar_snd || typeof AudioContext === "undefined") return;
    try {
      if (!AC) {
        AC = new AudioContext();
        AC.nz = noisy();
      }
      if (AC.state === "suspended") AC.resume();
      const t = AC.currentTime,
        out = AC.destination,
        gain = (a, d, v) => {
          const g = AC.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(v, t + a);
          g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
          g.connect(out);
          return g;
        },
        nz = (fq, q, a, d, v, type = "bandpass") => {
          const s = AC.createBufferSource(),
            b = AC.createBiquadFilter();
          s.buffer = AC.nz;
          s.loop = true;
          b.type = type;
          b.frequency.value = fq;
          b.Q.value = q;
          s.connect(b).connect(gain(a, d, v));
          s.start(t);
          s.stop(t + a + d + 0.05);
        },
        tone = (f0, f1, a, d, v, type = "sine") => {
          const o = AC.createOscillator();
          o.type = type;
          o.frequency.setValueAtTime(f0, t);
          o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
          o.connect(gain(a, d, v));
          o.start(t);
          o.stop(t + a + d + 0.05);
        };
      if (k === "hit") {
        nz(420, 0.6, 0.004, 0.16, 0.5, "lowpass");
        tone(130, 45, 0.004, 0.17, 0.5);
      }
      if (k === "kick") tone(190, 60, 0.003, 0.13, 0.6);
      if (k === "doink") tone(720, 640, 0.003, 0.5, 0.25, "triangle");
      if (k === "tick") tone(880, 880, 0.003, 0.06, 0.18, "square");
      if (k === "cut") nz(1800, 1, 0.004, 0.07, 0.18);
      if (k === "whistle") [2100, 2230].forEach((v) => tone(v, v * 0.98, 0.02, 0.32, 0.06, "square"));
      if (k === "cheer") {
        nz(900, 0.5, 0.35, 1.9, 0.42);
        nz(1900, 0.8, 0.5, 1.5, 0.16);
      }
      if (k === "groan") nz(330, 0.8, 0.2, 1.1, 0.4);
      if (k === "crowd" && !hum) {
        const s = AC.createBufferSource(),
          b = AC.createBiquadFilter(),
          g = AC.createGain();
        s.buffer = AC.nz;
        s.loop = true;
        b.type = "bandpass";
        b.frequency.value = 620;
        b.Q.value = 0.4;
        g.gain.value = 0.05;
        s.connect(b).connect(g).connect(out);
        s.start();
        hum = s;
      }
    } catch (e) {
      AC = null;
    }
  }
  const hush = () => {
    try {
      hum && hum.stop();
    } catch (e) {}
    hum = null;
  };

  /* ---------- power-up art ---------- */
  const ICON = {
    ice: '<path d="M24 4 40 13v22L24 44 8 35V13Z" fill="#1c5fb8"/><path d="M24 4 40 13 24 22 8 13Z" fill="#a9e4ff"/><path d="M8 13l16 9v22L8 35Z" fill="#4fb2f2"/><path d="M13 20l6 3.500v8l-6-3.500Z" fill="#e9faff"/><path d="M29 27l3-1.500 1 4 3-1.500v3l-3 5-4-4Z" fill="#e9faff"/>',
    wall: '<path d="M6 12h36v28H6Z" fill="#7d2316"/><path d="M6 12h15v8H6ZM23 12h19v8H23ZM6 22h8v8H6ZM16 22h15v8H16ZM33 22h9v8h-9ZM6 32h15v8H6ZM23 32h19v8H23Z" fill="#e2643f"/><path d="M6 12h15v2.500H6ZM23 12h19v2.500H23ZM16 22h15v2.500H16ZM6 32h15v2.500H6Z" fill="#ffab85"/><path d="M10 12V6h6v6M21 12V6h6v6M32 12V6h6v6" fill="#e2643f"/>',
    trick:
      '<path d="M5 10h22v30H5Z" fill="#f4f1e6" transform="rotate(-9 16 25)"/><path d="M21 8h22v31H21Z" fill="#6c2bb8" transform="rotate(8 32 24)"/><path d="M27 31c0-9 3-12 10-12l-1-5 8 7-8 7v-5c-4 0-5 2-5 8Z" fill="#ffd21f"/><path d="m10 16 5 5m0-5-5 5" stroke="#d1332a" stroke-width="3" fill="none"/><circle cx="12" cy="32" r="3.500" stroke="#1b4fc4" stroke-width="3" fill="none"/>',
    noise:
      '<path d="M6 19 26 9v28L6 28Z" fill="#ffb51f"/><path d="M6 19l20-10v7L6 23Z" fill="#ffe08a"/><path d="M10 28h7l3 13h-7Z" fill="#c4361f"/><path d="M25 7h5v32h-5Z" fill="#c4361f"/><path d="M34 15q6 8 0 17M39 10q10 13 0 27" stroke="#c4361f" stroke-width="4" fill="none"/>',
    eye: '<path d="M4 9h40v29H4Z" fill="#20303f"/><path d="M8 12h4v4H8ZM8 20h4v4H8ZM8 28h4v4H8ZM36 12h4v4h-4ZM36 20h4v4h-4ZM36 28h4v4h-4Z" fill="#f4f1e6"/><path d="M15 12h18v23H15Z" fill="#2f9e45"/><path d="M19 32V24q0-5 9-5" stroke="#ffd21f" stroke-width="3" fill="none"/><path d="m26 14 7 5-7 5Z" fill="#ffd21f"/><circle cx="19" cy="31" r="3" fill="#fff"/>',
    wind: '<path d="M39 22A16 16 0 1 0 37 33" stroke="#0f8f7c" stroke-width="7" fill="none"/><path d="M30 20h15L41 7Z" fill="#0f8f7c"/><path d="M23 15v10l7 4" stroke="#ff7a3c" stroke-width="5" fill="none"/>',
  };
  const icon = (k, s = 40) =>
    `<svg class="ar_ic" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${ICON[k]}</svg>`;

  /* ---------- the overlay that runs a moment ---------- */
  let S = null,
    el = null,
    scale = 2,
    raf = 0;
  const WK = ["sled", "film", "gaunt", "visit"];
  const quiet = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Everything a scene needs to know about the snap, read from the live game.
  function scene(kind, x) {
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
        keys: typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches,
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
      o = kind === "stop" ? 1 - u : u,
      d = 1 - o,
      A_ = rate(L.t[o]).u,
      B = rate(L.t[d]).u,
      Q = lineup(),
      O = Q[o],
      D = Q[d],
      two = L.dec && L.dec.k === "two",
      go = two ? 3 : 100 - L.y;
    return Object.assign(
      s,
      {
        home: L.t[0],
        away: L.t[1],
        ot: L.t[o],
        dt: L.t[d],
        kit: { off: kit(L.t[o], o === 0), def: kit(L.t[d], d === 0) },
        wxk: L.wx.k,
        los: kind === "stop" ? 3.8 : 0,
        fd: kind === "kick" || kind === "ret" || two ? null : kind === "stop" ? 3.8 - L.ds : L.ds,
        goal: kind === "stop" ? 3.8 + L.y : kind === "ret" ? (L.dec && L.dec.c === "pu" ? cl(L.y + 40, 45, 95) : 95) : go,
        dist: 117 - L.y,
        call: kind === "stop" ? (L.dec && L.dec.oc) || (R() < ctx(o).pr ? "pass" : "run") : null,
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
        pl: {
          qb: O[0][0],
          wr: [O[2][0], O[2][2] || O[2][1], O[2][1]],
          rb: O[1][0],
          k: O[9][0],
          cb: [D[7][0], D[8][0], D[7][1]],
          def: [D[6][0], D[6][1], D[8][0], D[8][1]],
          lb: D[6][0],
          oqb: O[0][0],
          orb: O[1][0],
          owr: O[2].slice(0, 3),
        },
      },
      x,
    );
  }
  const TITLE = {
    throw: "The throw",
    run: "The run",
    kick: "The kick",
    stop: "The stop",
    ret: "The return",
    jump: "The jump ball",
    pile: "The trenches",
    sled: "Thursday practice",
    film: "Tape night",
    gaunt: "Tuesday practice",
    visit: "Campus visit",
  };
  const btn = (a, t, c = "") => `<button class="${c}" data-ar="${a}">${t}</button>`;
  // who has the edge, in one line and with real ratings
  function edge(s) {
    const r = s.r,
      p = s.pl,
      n = (q, w) => (q ? `${sn(q.n)} (${q.o})` : w);
    return {
      throw: () =>
        `${n(p.qb, "Your quarterback")} against a ${Math.round(r.pd)} secondary. Line ${Math.round(r.ol)}, rush ${Math.round(r.dl)}.`,
      run: () =>
        `${n(p.rb, "Your back")} against ${Math.round(r.rd)} linebackers.${r.rb >= 78 ? " He can run through one tackle." : ""}`,
      kick: () => `${n(p.k, "Your kicker")} from ${s.dist} yards. Wind ${s.mph} mph.`,
      stop: () => `${n(p.lb, "Your linebacker")} leads a ${Math.round(r.d)} defense against a ${Math.round(r.o)} offense.`,
      ret: () => `${n(p.rb, "Your return man")} against ${Math.round(r.rd)} coverage. He can shake off one hit.`,
      jump: () => `${n(p.wr[0], "Your receiver")} up against ${n(p.cb[0], "their corner")}.`,
      pile: () => `Your line is ${Math.round(r.ol)}. Theirs is ${Math.round(r.dl)}. ${n(p.rb, "Your back")} is right behind you.`,
      gaunt: () => "Do well and the week pays you a power-up.",
      visit: () => `${s.rn} wants a tour. A good one is worth up to 4 points of interest.`,
      sled: () => "Do well and the week pays you a power-up.",
      film: () => "Get two of three and a recruit on your board gets a free film grade and a warmer feeling about you.",
    }[s.kind]();
  }
  function panel() {
    const s = S,
      f0 = el.querySelector(".ar_f"),
      seen = (G.ar_seen || []).includes(s.kind);
    let h = "";
    if (s.phase === "ready") {
      const D = G.live && !G.live.over && G.live.dec,
        usable = s.wk ? [] : held().filter((k) => PW[k].k.includes(s.kind));
      h = `<p class="ar_k">${TITLE[s.kind]}</p><h2>${s.wk ? { sled: "Move the sled", film: "Spot the sleeper", gaunt: "Run the gauntlet", visit: s.rn }[s.kind] : D && D.k === "arc" ? D.h : s.lab}</h2>${
        seen ? `<p>${edge(s)}</p>` : `<p class="ar_how">${SC[s.kind].how}${s.keys ? ` ${SC[s.kind].keys}.` : ""}</p>`
      }${
        usable.length
          ? `<div class="ar_pw" role="group" aria-label="Power-ups">${usable.map((k) => `<button data-ar="pw|${k}" aria-pressed="${s.pick === k}">${icon(k, 38)}<span>${PW[k].s}</span></button>`).join("")}</div><p class="ar_pd">${s.pick ? PW[s.pick].x : "Tap a power-up to use it on this one, or save it."}</p>`
          : ""
      }${s.kind === "stop" && !s.wk ? loudV("ar") : ""}<div class="ar_b">${btn("start", s.wk ? "Start" : { throw: "Snap it", run: "Snap it", kick: "Line it up", stop: "Get set", ret: "Catch it", jump: "Throw it up", pile: "Dig in" }[s.kind], "ar_go")}${btn("skip", s.wk ? "Not this week" : "Let them play it", "ar_no")}${s.back ? btn("back", "Change the call", "ar_no") : ""}</div>`;
    } else if (s.phase === "pause")
      h = `<h2>Paused</h2><p>${s.wk ? s.kind === "visit" ? "He can wait a minute." : "The drill will wait." : "Leaving now counts as a broken play, a little worse than letting the team run it."}</p><div class="ar_b">${btn("resume", "Resume", "ar_go")}${btn("quit", s.wk ? "Stop here" : "Throw it away", "ar_no")}</div>`;
    else if (s.phase === "result") h = result();
    else h = "";
    f0.innerHTML = h;
    f0.hidden = !h;
    el.dataset.ph = s.phase;
    const b = f0.querySelector(".ar_go");
    if (b) b.focus({ preventScroll: true });
  }
  function headline(s) {
    const o = s.out || {};
    if (s.wk) return s.word;
    if (o.ret) return o.td ? "Touchdown" : o.ko ? (o.y > 50 ? `To their ${100 - o.y}` : o.y === 50 ? "To midfield" : `Out to the ${o.y}`) : o.g > 0 ? `${o.g} yard${o.g === 1 ? "" : "s"} back` : "Fair catch";
    if (s.kind === "kick") return o.pts && o.pts[o.o] === 3 ? "It is good" : "No good";
    if (o.two) return "Two points";
    if (o.td) return o.mine ? "Touchdown" : "They score";
    if (o.e === "int" || o.e === "six") return o.mine ? "Picked off" : "Interception";
    if (o.e === "sk") return o.mine ? "Sacked" : "Sack";
    if (o.e === "fum") return o.mine ? "Fumble" : "Ball is out";
    if (o.rev) return "Under review";
    if (o.fd) return o.mine ? "First down" : "First down, them";
    if (o.e === "inc") return o.mine ? "Incomplete" : "Broken up";
    return o.mine ? (o.g > 0 ? `${o.g} yard${o.g === 1 ? "" : "s"}, short` : "Stuffed") : "Stop";
  }
  function result() {
    const s = S,
      o = s.out || {},
      g = s.wk ? s.q >= 0.6 : o.good,
      od = s.od;
    return `<p class="ar_k">${s.wk ? TITLE[s.kind] : `Your ${{ throw: "read", run: "run", kick: "kick", stop: "stop", ret: "return", jump: "jump", pile: "push" }[s.kind]}: ${grade(s.q)}`}</p><h2 class="${g ? "ar_w" : "ar_l"}">${headline(s)}</h2><p>${s.wk ? s.say || "" : o.tx || ""}</p>${
      od && !s.wk
        ? `<div class="ar_od"><span>Before</span><b>${pc(od[0])}</b><i><u style="width:${pc(od[1])}"></u><s style="left:${pc(od[0])}"></s></i><span>After your play</span><b>${pc(od[1])}</b></div>`
        : ""
    }${s.won ? `<div class="ar_won">${icon(s.won, 44)}<p><b>${PW[s.won].n}</b>${PW[s.won].x}</p></div>` : ""}<div class="ar_b">${btn("close", s.wk ? "Back to campus" : "Keep going", "ar_go")}</div>`;
  }
  const grade = (q) => (q >= 0.85 ? "great" : q >= 0.62 ? "good" : q >= 0.42 ? "all right" : q >= 0.2 ? "poor" : "busted");
  function size() {
    const b = el.querySelector(".ar_s").getBoundingClientRect(),
      cv = el.querySelector("canvas");
    S.dpr = Math.min(scale, devicePixelRatio || 1);
    S.W = Math.max(280, Math.round(b.width));
    S.H = Math.max(260, Math.round(b.height));
    cv.width = S.W * S.dpr;
    cv.height = S.H * S.dpr;
    camera(S);
    S.bg = null;
  }
  function paint_() {
    const s = S,
      c = el.querySelector("canvas").getContext("2d");
    if (!s.bg && !SC[s.kind].flat) {
      const g = s.goal,
        z = s.cz;
      s.goal = Math.min(s.goal, 80);
      s.bg = [bowl(s, 0), bowl(s, 1)];
      s.goal = g;
      s.cz = z;
    }
    c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    const loud = s.phase === "live" || s.phase === "fin" ? 0.22 : 0.45,
      fr = s.calm ? 0 : Math.floor(s.ct / loud) % 2;
    if (s.bg) c.drawImage(s.bg[fr], 0, 0, s.W, s.H);
    if (!s.calm && s.phase !== "ready" && !s.wk) {
      // camera flashes in the far stand
      for (let i = 0; i < 5; i++) {
        const n = Math.floor(s.ct * 9) + i * 31;
        if (hsh(n, 77) < 0.45) {
          c.fillStyle = "rgba(255,255,255,.95)";
          c.beginPath();
          c.arc(hsh(n, 78) * s.W, s.hor * 0.45 + hsh(n, 79) * Math.max(10, s.wy - s.hor * 0.7), 2 + hsh(n, 80) * 3, 0, TAU);
          c.fill();
        }
      }
    }
    if (s.shake > 0 && !s.calm) c.translate((R() - 0.5) * 26 * s.shake, (R() - 0.5) * 20 * s.shake);
    if (!SC[s.kind].flat) {
      turf(s, c);
      if (s.kind !== "kick" && s.goal < 70) posts(s, c, s.goal + 10, 6.6);
    }
    SC[s.kind].draw(s, c);
    weather(s, c);
    drawFx(s, c, s.dt || 0);
    if (s.pw === "ice" && s.phase === "live") {
      const g = c.createRadialGradient(s.W / 2, s.H / 2, Math.min(s.W, s.H) * 0.35, s.W / 2, s.H / 2, Math.max(s.W, s.H) * 0.62);
      g.addColorStop(0, "rgba(120,205,255,0)");
      g.addColorStop(1, "rgba(150,220,255,.62)");
      c.fillStyle = g;
      c.fillRect(-20, -20, s.W + 40, s.H + 40);
    }
  }
  function say_(t, k = "") {
    const f0 = el.querySelector(".ar_fl");
    f0.innerHTML = `<b class="${k}">${t}</b>`;
    el.querySelector(".ar_live").textContent = t;
  }
  function hud() {
    const s = S,
      b = SC[s.kind].bar && s.phase === "live" ? SC[s.kind].bar(s) : null,
      e = el.querySelector(".ar_bar"),
      t = el.querySelector(".ar_tip"),
      h = s.phase === "live" ? s.hint : "";
    e.hidden = !b;
    if (b) {
      e.firstChild.textContent = b[0];
      e.lastChild.firstChild.style.width = cl(b[1] * 100, 0, 100) + "%";
      e.classList.toggle("hot", b[1] < 0.34);
    }
    if (t.textContent !== h) t.textContent = h;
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
    if (s.phase === "set") {
      s.st -= dt;
      if (s.st <= 0) {
        s.phase = "live";
        el.dataset.ph = "live";
        el.querySelector(".ar_fl").innerHTML = "";
      }
    } else if (s.phase === "live") {
      const v = (s.pw === "ice" ? 0.56 : 1) * (s.calm ? 0.72 : 1);
      s.t += dt * v;
      M.step(s, dt * v);
      if (s.pop) {
        say_(s.pop, "sm");
        s.pop = "";
      }
      if (s.q != null) over_();
    } else if (s.phase === "fin") {
      s.ft += dt;
      M.step(s, dt);
      if (s.pop) {
        say_(s.pop);
        s.pop = "";
      }
      if (!s.told && s.ft > s.len * 0.62) {
        s.told = 1;
        const g = s.wk ? s.q >= 0.6 : s.out.good;
        say_(headline(s), g ? "win" : "bad");
        sfx(g ? "cheer" : "groan");
        const o = s.out || {},
          t = T[s.wk ? G.u : g ? G.u : s.ot === G.u ? s.dt : s.ot];
        if (g) confetti(s, o.td || o.two || s.kind === "kick" ? 130 : 50, [t.c1, alt(t), "#ffd21f", "#ffffff"]);
        if ((o.td || o.e === "int") && !s.calm) el.classList.add("ar_flash");
      }
      if (s.ft > s.len + 0.55) {
        s.phase = "result";
        panel();
      }
    }
  }
  // The hands are done. Second Wind may give the snap back; otherwise the game is asked what happened, and saved, before the finish is shown.
  function over_() {
    const s = S;
    if (s.pw === "wind" && s.q < 0.5 && !s.again) {
      const keep = {
        again: 1,
        q: null,
        end: null,
        boom: 0,
        t: 0,
        ft: 0,
        to: null,
        thru: 0,
        sc: 0,
        bump: 0,
        slow: 0,
        by: null,
        pk: null,
        u: 0,
        jit: null,
        seed: s.seed + 13,
        phase: "set",
        st: 1,
        pop: "",
        ctm: null,
        fx: [],
      };
      Object.assign(s, keep);
      camera(s);
      SC[s.kind].init(s);
      say_("Second wind", "win");
      return;
    }
    if (s.word && !s.wk) say_(s.word, s.q >= 0.6 ? "win sm" : "sm");
    if (!s.wk) s.od = s.odf ? s.odf(s.q, s.call) : null;
    s.out = s.done({ q: s.q, call: s.call, word: s.word }) || {
      good: s.q >= 0.5,
      pts: [0, 0],
      o: 0,
      g: s.q >= 0.5 ? 8 : 0,
      ps: s.kind === "throw",
      fd: s.q >= 0.5,
      mine: s.kind !== "stop",
      tx: "",
    };
    s.ft = 0;
    s.len = SC[s.kind].fin(s);
    s.phase = "fin";
    el.dataset.ph = "fin";
  }
  function head(s) {
    const L = G.live;
    if (s.wk || !L)
      return `<div class="ar_t" style="${tc(G.u)}">${helm(G.u, 36)}<b>${T[G.u].a}</b></div><div class="ar_c"><b>${TITLE[s.kind]}</b></div>`;
    const t = (i) =>
      `<div class="ar_t" style="${tc(L.t[i])}">${helm(L.t[i], 36)}<span>${T[L.t[i]].a}</span><b>${L.s[i]}</b></div>`;
    return `${t(0)}<div class="ar_c"><b>${L.ot ? "OT" : clk(L.c)}</b><span>${L.ot ? "" : `Q${L.q}, `}${L.k2 ? "the try" : s.kind === "ret" ? (L.dec && L.dec.c === "pu" ? "punt" : "kickoff") : `${ordn(Math.min(4, L.dn))} & ${L.ds >= 100 - L.y ? "goal" : L.ds}`}</span></div>${t(1)}`;
  }
  // Public: run one moment. kind is any word (see kindOf), x overrides scene facts, done({q}) returns what happened (or nothing).
  // on.skip runs for "let them play it", on.back for changing the call, on.close when the player is finished with it.
  function moment(kind, x, done, on = {}) {
    shut();
    kind = SC[kind] ? kind : kindOf(kind, !G.live || G.live.p === G.live.u);
    S = scene(kind, x || {});
    Object.assign(S, {
      done,
      on,
      wk: WK.includes(kind),
      back: !!on.back,
      lab: on.lab || TITLE[kind],
      odf: on.odds,
    });
    el = document.createElement("div");
    el.id = "arc";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", TITLE[kind]);
    el.style.cssText = `--f:${T[G.u].c1};--fo:${onT(T[G.u].c1)}`;
    el.innerHTML = `<header class="ar_h${S.wk ? " ar_wkh" : ""}">${head(S)}<div class="ar_x"><button data-ar="snd" aria-pressed="${!!G.ar_snd}" aria-label="Sound">${spk()}</button><button data-ar="pause" class="ar_ps" aria-label="Pause"><i></i><i></i></button></div></header><div class="ar_s" tabindex="-1"><canvas role="img" aria-label="${TITLE[kind]}. ${SC[kind].how}"></canvas><div class="ar_bar" hidden><span></span><i><u></u></i></div><p class="ar_tip"></p><div class="ar_fl"></div></div><section class="ar_f"></section><p class="ar_live" aria-live="polite"></p>`;
    document.body.appendChild(el);
    document.documentElement.classList.add("ar_lock");
    $("#app").inert = true;
    size();
    SC[kind].init(S);
    el.addEventListener("click", click);
    const st = el.querySelector(".ar_s");
    st.addEventListener("pointerdown", down);
    st.addEventListener("pointermove", move);
    st.addEventListener("pointerup", lift);
    st.addEventListener("pointercancel", lift);
    panel();
    S.last = 0;
    if (G.ar_snd) sfx("crowd");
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
  function start() {
    const s = S;
    if (s.phase !== "ready") return;
    if (s.pick) {
      s.pw = s.pick;
      const h = held();
      h.splice(h.indexOf(s.pick), 1);
      const cz = s.cz;
      camera(s);
      SC[s.kind].init(s);
      s.cz = cz;
    }
    G.ar_seen = [...new Set([...(G.ar_seen || []), s.kind])];
    if (s.on.start) s.on.start();
    s.phase = "set";
    s.st = s.calm ? 0.8 : 0.55;
    panel();
    el.querySelector(".ar_s").focus({ preventScroll: true });
    say_(s.wk ? "Ready" : { stop: "Eyes up", ret: "Here it comes", jump: "Deep ball", pile: "Low man wins" }[s.kind] || "Set");
    sfx("whistle");
  }
  function pause() {
    if (S && (S.phase === "live" || S.phase === "set")) {
      S.was = S.phase;
      S.dir = 0;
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
      s.phase = "live";
      s.pw = null;
      s.word = "Thrown away";
      if (s.kind === "throw" && s.to == null) s.end = "sack";
      if (s.kind === "run" || s.kind === "ret") s.end = "tackle";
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
      G.ar_snd ? (sfx("crowd"), sfx("whistle")) : hush();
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
  function down(e) {
    if (!S || S.phase !== "live" || S.q != null) return;
    const b = el.querySelector("canvas").getBoundingClientRect();
    S.keys = e.pointerType === "mouse" && S.keys;
    S.hold = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (x) {}
    SC[S.kind].tap(S, e.clientX - b.left, e.clientY - b.top);
  }
  function move(e) {
    if (!S || S.phase !== "live" || S.q != null || !SC[S.kind].drag) return;
    // a thumb already down when play starts counts too
    if (S.hold !== e.pointerId && !(e.pointerType !== "mouse" || e.buttons)) return;
    S.hold = e.pointerId;
    const b = el.querySelector("canvas").getBoundingClientRect();
    SC[S.kind].drag(S, e.clientX - b.left, e.clientY - b.top);
  }
  function lift(e) {
    if (!S || S.hold !== e.pointerId) return;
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
      if (S.phase !== "live" || S.q != null || (e.target.closest && e.target.closest("[data-ar]"))) return;
      if (/^(Arrow|\s|Enter|[0-9])/.test(e.key) || /^[asd]$/.test(e.key)) e.preventDefault();
      S.keys = true;
      SC[S.kind].key(S, e.key);
    });
    document.addEventListener("keyup", (e) => S && S.phase === "live" && SC[S.kind].keyup && SC[S.kind].keyup(S, e.key));
    document.addEventListener("visibilitychange", () => document.hidden && pause());
    addEventListener("resize", () => {
      if (!S) return;
      const cz = S.cz;
      size();
      S.cz = cz;
      if (S.phase === "ready") SC[S.kind].init(S);
    });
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
      call = L.call;
    moment(
      kind,
      {},
      ({ q, call: c }) => {
        const r = resolve(ch, q, c);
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
        odds: (q, c) => odds(kind, q, arc ? D.oc || c || call : c || ch),
        start() {
          L.ar = { k: kind, ch, st: 1 };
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
    if (!enabled() || L.auto || !left()) return false;
    const m = kindFor(D, k);
    if (!m) return false;
    launch(m, k);
    return true;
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
  }
  // Called after every render: puts the overlay up when a moment is waiting, settles one that was left, and celebrates new points.
  function sync() {
    if (typeof A !== "undefined" && !A.ar) Object.assign(A, acts);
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
      const { ch } = L.ar;
      if (L.dec) resolve(ch, TUNE.bail);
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
      if (us || L.over) party(T[L.t[i]], L.s[i] - a[i] > 5 ? 120 : 60);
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
    return `<div class="ar_bag" role="group" aria-label="Power-ups held">${[0, 1, 2].map((i) => (h[i] ? `<span>${icon(h[i], 34)}${PW[h[i]].s}</span>` : '<span class="e">Empty</span>')).join("")}</div>`;
  };
  // Under "Stop me for" on the game and pregame screens.
  const bar = () =>
    `<div class="stop ar_set"><span class="b">Play the big snaps</span>${seg("ar", enabled() ? 1 : 0, ["Sim them", "Play them"])}${enabled() ? `<span class="b">Power-ups</span>${bag()}` : ""}</div>`;
  // The House rules rows on the Program page.
  const row = () =>
    `<span class="b">Big snaps</span>${seg("ar", enabled() ? 1 : 0, ["Sim them", "Play them"])}<span class="b">Sound</span>${seg("arsnd", G.ar_snd ? 1 : 0, ["Off", "On"])}`;
  // After the game: a win puts one power-up in the bag. Safe to call on every render.
  function post() {
    const L = G.live;
    if (!enabled() || !L || !L.over) return "";
    if (L.aw == null) L.aw = L.s[L.u] > L.s[1 - L.u] ? give() || "full" : "no";
    if (L.aw === "no") return "";
    return `<div class="ar_won in">${L.aw === "full" ? bag() : icon(L.aw, 52)}<p>${L.aw === "full" ? "<b>Bag is full</b>You already hold three power-ups. Use one next Saturday." : `<b>You won ${PW[L.aw].n}</b>${PW[L.aw].x}`}</p></div>`;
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
      const k = ["visit", "sled", "film", "gaunt"][(G.w + G.y) % 4];
      return k === "visit" && !guest() ? "film" : k;
    };
  const WKC = {
    sled: ["Hit the sled", () => "Six hits, ten seconds. A good set earns a power-up for Saturday."],
    film: ["Spot the sleeper", () => "Three clips from a camp nobody else drove to. A good eye helps with a recruit."],
    gaunt: ["Run the gauntlet", () => "Nine balls, ten seconds. Good hands earn a power-up for Saturday."],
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
    return `<section class="ar_wk ar_${k}"><div class="ar_pic" aria-hidden="true">${WKP[k] || (k === "sled" ? '<svg viewBox="0 0 120 90"><path d="M0 60h120v30H0Z" fill="#2f9e45"/><path d="M0 68h120v6H0Z" fill="#278f3d"/><path d="M20 72h84" stroke="#0a0e14" stroke-width="9"/><path d="M20 72h84" stroke="#ffd21f" stroke-width="4"/><g stroke="#0a0e14" stroke-width="3"><path d="M24 20h20v50H24ZM80 20h20v50H80Z" fill="var(--c2)"/><path d="M50 12h24v58H50Z" fill="var(--c1)"/></g><path d="M62 24l4 9 10-3-5 9 9 5-10 3 2 10-9-5-7 8-1-10-10 0 7-7-6-8 10 1Z" fill="#fff" stroke="#0a0e14" stroke-width="2.500"/></svg>' : '<svg viewBox="0 0 120 90"><path d="M8 8h104v74H8Z" fill="#0a0e14"/><path d="M16 16h88v58H16Z" fill="#2f9e45"/><path d="M16 50h88v24H16Z" fill="#278f3d"/><g stroke="#0a0e14" stroke-width="2.500"><path d="M26 40h12v18H26ZM48 36h12v18H48ZM82 44h12v18H82Z" fill="#fff"/><path d="M65 28h13v20H65Z" fill="#ffd21f"/><circle cx="32" cy="34" r="6" fill="#e2492f"/><circle cx="54" cy="30" r="6" fill="#2a7de1"/><circle cx="71.500" cy="21" r="7" fill="var(--c1)"/><circle cx="88" cy="38" r="6" fill="#f0b429"/></g><path d="M16 26h88M16 36h88M16 46h88M16 56h88M16 66h88" stroke="#0a0e14" opacity=".25"/></svg>')}</div><div><h2>${WKC[k][0]}</h2><p>${WKC[k][1]()}</p><div class="row"><button class="p" data-a="arwk">Play it</button><button class="q" data-a="arno">Skip this week</button></div></div></section>`;
  }
  function weekly() {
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
              : "Clean work. Your bag of power-ups is already full, so the credit goes to the locker room.";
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
    odds,
    give,
    held,
    moment,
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
    TUNE,
    PW,
    SC,
    lab: {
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
