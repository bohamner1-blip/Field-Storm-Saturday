// All the sound. Short hits are drawn sample by sample below; the crowd is real stadium recordings in crowd.js, fetched only when sound is on.
// SND.play(name, v) one sound; SND.bed(v) how loud the stadium sits, 0 to 1; SND.off().
const SND = (() => {
  const SR = 32000,
    TAU = Math.PI * 2;
  let ac = null,
    out = null,
    bedG = null,
    bedN = null,
    want = 0,
    asked = 0;
  const lib = {},
    last = {},
    on = () => !!(typeof G !== "undefined" && G && G.ar_snd && typeof AudioContext !== "undefined");
  // f(t) for d seconds
  const mk = (d, f) => {
    const a = new Float32Array(Math.floor(SR * d));
    for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i);
    // never a click at either end
    for (let i = 0; i < 40; i++) a[i] *= i / 40;
    for (let i = 0; i < 400 && i < a.length; i++) a[a.length - 1 - i] *= i / 400;
    let m = 0;
    for (const v of a) m = Math.max(m, Math.abs(v));
    return a.map((v) => (v * 0.9) / (m || 1));
  };
  const sweep = (a, b, k) => (t) => TAU * (b * t + ((a - b) * (1 - Math.exp(-k * t))) / k),
    // noise through a two-pole band, so it can be soft or sharp
    band = (fq, q) => {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      return (t) => {
        const w = (TAU * (typeof fq === "function" ? fq(t) : fq)) / SR,
          al = Math.sin(w) / (2 * q),
          x = Math.random() * 2 - 1,
          y = (al * x - al * x2 + 2 * Math.cos(w) * y1 - (1 - al) * y2) / (1 + al);
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        return y;
      };
    },
    E = (t, k) => Math.exp(-t * k),
    sat = (x) => Math.tanh(x),
    // a wooden bar: warm, short, in tune
    bar = (f, t, k = 14) => (t < 0 ? 0 : (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 3.93 * t) * E(t, 45)) * E(t, k)),
    // a section of horns: a few saws a hair apart, opening up as they are blown
    horn = (f, t, d) => {
      if (t < 0 || t > d + 0.12) return 0;
      let y = 0;
      const open = 1 + 9 * Math.min(1, t / 0.05) * (0.55 + 0.45 * E(t, 5));
      for (const c of [0.996, 1, 1.005]) for (let n = 1; n < 12; n++) y += (Math.sin(TAU * f * c * n * t) / n) * Math.min(1, Math.exp((open - n) * 0.6));
      return y * Math.min(1, t / 0.018) * (t > d ? E(t - d, 28) : 1);
    };
  const MAKE = {
    hit: () => {
      const p = sweep(165, 48, 26), n = band(900, 0.7);
      return mk(0.3, (t) => sat(2.2 * Math.sin(p(t)) * E(t, 15) + 5 * n(t) * E(t, 60)));
    },
    big: () => {
      const p = sweep(150, 38, 17), n = band(700, 0.6), m = band(2600, 1.2);
      return mk(0.55, (t) => sat(3 * Math.sin(p(t)) * E(t, 8) + 7 * n(t) * E(t, 38) + 4 * m(t) * E(t, 90)));
    },
    snap: () => {
      const p = sweep(320, 120, 60), n = band(1700, 1.2);
      return mk(0.12, (t) => Math.sin(p(t)) * E(t, 45) + 4 * n(t) * E(t, 110));
    },
    pass: () => {
      const n = band((t) => 500 + 2600 * Math.sin(Math.PI * Math.min(1, t / 0.24)), 1.6);
      return mk(0.26, (t) => n(t) * Math.sin(Math.PI * Math.min(1, t / 0.26)) ** 2);
    },
    grab: () => {
      const p = sweep(260, 95, 45), n = band(1300, 0.9);
      return mk(0.18, (t) => sat(1.6 * Math.sin(p(t)) * E(t, 26) + 7 * n(t) * E(t, 85)));
    },
    cut: () => {
      const n = band((t) => 1500 + 9000 * t, 1.1);
      return mk(0.1, (t) => n(t) * Math.min(1, t / 0.012) * E(t, 34));
    },
    kick: () => {
      const p = sweep(210, 62, 30), n = band(1100, 0.8);
      return mk(0.28, (t) => sat(2 * Math.sin(p(t)) * E(t, 16) + 4 * n(t) * E(t, 80)));
    },
    doink: () => mk(0.9, (t) => [1, 2.76, 5.4, 8.9].reduce((s, r, i) => s + (Math.sin(TAU * 392 * r * t) * E(t, 5 + i * 6)) / (i + 1), 0)),
    tick: () => mk(0.16, (t) => bar(784, t, 26)),
    good: () => mk(0.34, (t) => bar(659, t) + bar(988, t - 0.075)),
    bad: () => mk(0.38, (t) => bar(277, t, 11) + bar(208, t - 0.1, 10)),
    power: () => mk(0.72, (t) => 0.5 * [523, 659, 784, 1047].reduce((s, f, i) => s + bar(f, t - i * 0.06, 8), 0) + 0.16 * horn(262, t - 0.18, 0.3)),
    whistle: () => {
      const n = band(3000, 3);
      return mk(0.42, (t) => (Math.sin(TAU * (2850 * t + 9 * Math.sin(TAU * 34 * t) / 34)) * (0.62 + 0.38 * Math.sin(TAU * 34 * t)) + 0.5 * n(t)) * Math.min(1, t / 0.015) * (t > 0.33 ? E(t - 0.33, 40) : 1));
    },
    // the band: four notes up and a held chord, over a snare and a bass drum
    band: () => {
      const N = [[0, 196, 0.1], [0.14, 262, 0.1], [0.28, 330, 0.1], [0.42, 392, 0.24], [0.42, 330, 0.24], [0.74, 330, 0.09], [0.88, 392, 0.85], [0.88, 330, 0.85], [0.88, 262, 0.85], [0.88, 131, 0.85]],
        sn = band(2100, 0.7),
        D = [0, 0.14, 0.28, 0.42, 0.74, 0.88],
        K = [0, 0.42, 0.88];
      return mk(1.95, (t) => {
        let y = 0, a = 0, b = 0;
        for (const [s, f, d] of N) y += horn(f, t - s, d) * 0.3;
        for (const s of D) if (t >= s) a = Math.max(a, E(t - s, 26));
        for (const s of K) if (t >= s && t < s + 0.35) b += Math.sin(sweep(130, 52, 24)(t - s)) * E(t - s, 11);
        return sat(y * 0.62 + sn(t) * a * 2.2 + b * 0.8);
      });
    },
    // boom, boom, clap: what a stadium does on third down
    stomp: () => {
      const c = band(1500, 0.9), l = band(180, 0.8);
      return mk(5.2, (t) => {
        const u = t % 1.28,
          h = (s) => (u >= s && u < s + 0.3 ? Math.sin(sweep(110, 50, 24)(u - s)) * E(u - s, 14) + 2 * l(u) * E(u - s, 22) : 0);
        return h(0) + h(0.32) + (u >= 0.64 ? 5 * c(u) * E(u - 0.64, 34) : 0);
      });
    },
  };
  // how loud each one is next to the others
  const VOL = { hit: 0.55, big: 0.85, snap: 0.4, pass: 0.3, grab: 0.55, cut: 0.2, kick: 0.6, doink: 0.4, tick: 0.22, good: 0.32, bad: 0.34, power: 0.45, whistle: 0.13, band: 0.42, stomp: 0.4, td1: 0.9, td2: 0.9, up: 0.6, ooh: 0.6 },
    // sounds that would nag if they were always the same
    VARY = { hit: 0.12, big: 0.08, snap: 0.06, pass: 0.1, grab: 0.08, cut: 0.16, kick: 0.06 };
  const buf = (k) => {
    if (lib[k]) return lib[k];
    if (!MAKE[k]) return null;
    const d = MAKE[k](),
      b = ac.createBuffer(1, d.length, SR);
    b.copyToChannel(d, 0);
    return (lib[k] = b);
  };
  function people() {
    if (asked || typeof document === "undefined") return;
    asked = 1;
    const s = document.createElement("script");
    s.src = "crowd.js";
    s.onload = () => {
      for (const k in self.SND_DATA) {
        const r = atob(self.SND_DATA[k]),
          u = new Uint8Array(r.length);
        for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
        ac.decodeAudioData(u.buffer, (b) => {
          lib[k] = k === "bed" ? loop(b) : b;
          if (k === "bed") sit();
        }, () => {});
      }
      self.SND_DATA = null;
    };
    document.head.append(s);
  }
  // fold the tail over the head, so the stadium never has a seam
  function loop(b) {
    const x = b.getChannelData(0),
      p = Math.floor(b.sampleRate * 0.15),
      f = Math.floor(b.sampleRate * 1.5),
      n = x.length - f - p * 2,
      o = ac.createBuffer(1, n, b.sampleRate),
      y = o.getChannelData(0);
    for (let i = 0; i < n; i++) y[i] = x[p + i];
    for (let i = 0; i < f; i++) {
      const u = i / f;
      y[i] = x[p + i] * Math.sin((u * Math.PI) / 2) + x[p + n + i] * Math.cos((u * Math.PI) / 2);
    }
    return o;
  }
  function sit() {
    if (!lib.bed || bedN || !want) return;
    bedN = ac.createBufferSource();
    bedN.buffer = lib.bed;
    bedN.loop = true;
    bedN.connect(bedG);
    bedN.start();
  }
  function start() {
    if (!ac) {
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0.9;
      const c = ac.createDynamicsCompressor();
      c.threshold.value = -10;
      c.ratio.value = 5;
      c.attack.value = 0.002;
      out.connect(c).connect(ac.destination);
      bedG = ac.createGain();
      bedG.gain.value = 0;
      bedG.connect(out);
      people();
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
  }
  function one(k, v = 1, at = 0) {
    const b = buf(k);
    if (!b) return;
    const t = ac.currentTime;
    // the same sound twice at once is only louder
    if (last[k] > t + at - 0.05) return;
    last[k] = t + at;
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = b;
    s.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * (VARY[k] || 0);
    g.gain.value = (VOL[k] || 0.4) * v;
    s.connect(g).connect(out);
    s.start(t + at);
  }
  // the older names, and the ones that are more than one sound
  const MIX = {
    cheer: (v) => one("up", v),
    groan: (v) => one("ooh", v),
    td: (v) => (one(Math.random() < 0.5 ? "td1" : "td2", v), one("band", v, 0.35)),
  };
  function play(k, v = 1) {
    if (!on()) return;
    try {
      start();
      MIX[k] ? MIX[k](v) : one(k, v);
    } catch (e) {}
  }
  function bed(v, s = 0.8) {
    want = v;
    if (!on()) {
      if (bedG) bedG.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      return;
    }
    try {
      start();
      sit();
      bedG.gain.setTargetAtTime(v * v * 0.42, ac.currentTime, s);
    } catch (e) {}
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => ac && (document.hidden ? ac.suspend() : on() && ac.resume()));
  return { play, bed, off: () => bed(0, 0.05), MAKE, SR, VOL };
})();
