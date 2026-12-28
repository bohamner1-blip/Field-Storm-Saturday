// Pregame games and defensive mini camps. Loaded after arcade.js, before ui.js. Registers scenes with ARCADE.add.
// Every scene is {init, step, draw, tap, key} like the ones in arcade.js, plus bot(S, p), which says what a player would do next:
// {x, y} a tap, {x, y, hold: 1} a thumb kept down there, {up: 1} letting go, {k} a key, {kh} a key held ("" lets go). Tests drive the real page with it.
// Saved: G.pg = {w week, k games on offer, d game taken or "no", r what came of it, f effects for Saturday}, G.pgs games already offered,
// G.cp = {b: {camp: best score}, s: camps seen, g: {player: points gained}, y: season of g, f: Saturday effects, w: their week, sp: spring days used}.
// The look: one loud cartoon. Fat ink, flat bright color, big heads. The older scenes are written in the first kit (guy, head, wall) and drawn by the newer one (tguy, tface).
const CAMP = (() => {
  const { lv, hsh, ease, sfx, saveNow } = ARCADE.kit,
    { pig, font, uni } = ARCADE.more,
    TAU = Math.PI * 2,
    INK = "#17131c",
    PAPER = "#efe6d2",
    SKN = ["#8c5b3b", "#a06c48", "#b98459", "#835436", "#94623f", "#ab774f", "#e0b48f", "#cb9871"],
    PRE = {},
    CMP = {};
  let c = null; // the canvas being drawn on

  /* ---------- pens ---------- */
  const MX = new Map();
  // two colors mixed, kept so a frame does not do it again
  const mix = (a, b, k) => {
    const id = a + b + k;
    let v = MX.get(id);
    if (v) return v;
    const h = (q, i) => parseInt(q.slice(i, i + 2), 16);
    v =
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(h(a, i) * (1 - k) + h(b, i) * k)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    if (MX.size > 600) MX.clear();
    MX.set(id, v);
    return v;
  };
  const dk = (q, k = 0.28) => mix(q, "#1c1a26", k),
    lt = (q, k = 0.25) => mix(q, "#fbf1da", k),
    // a school color the way it comes off a press: a little less of everything
    pr = (q) => q;
  // the first kit was drawn with a thin pen: everything it inks gets the fat one
  let fatk = 1.7;
  const fl = (v) => (v && v <= 2.6 ? v * fatk : v);
  // dull paint turned up: tans go gold, grays go violet, skin and school colors are left alone
  const VV = new Map(),
    KEEP = new Set();
  const viv = (v) => {
    if (typeof v !== "string" || !/^#.{6}$/.test(v) || KEEP.has(v)) return v;
    let q = VV.get(v);
    if (q) return q;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)),
      mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      C = mx - mn,
      l = r * 0.3 + g * 0.59 + b * 0.11,
      hue = !C ? 0 : mx === r ? (60 * (g - b)) / C : mx === g ? 120 + (60 * (b - r)) / C : 240 + (60 * (r - g)) / C,
      H = (o) =>
        "#" +
        o
          .map((x) =>
            Math.round(cl(x, 0, 255))
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
    if (l > 236 || l < 34 || C > 105) q = v;
    else if (C < 24) q = H([l * 0.93, l * 0.94, l * 1.16 + 10]);
    else if (hue > 6 && hue < 33) q = H([r, g, b].map((x) => l + (x - l) * 1.25));
    else if (hue >= 33 && hue < 66) q = H([l + (r - l) * 1.9 + 18, l + (g - l) * 1.5 + 4, l + (b - l) * 2.5]);
    else q = H([r, g, b].map((x) => (l + (x - l) * 1.9) * 1.08));
    if (VV.size > 900) VV.clear();
    VV.set(v, q);
    return q;
  };
  // from here on this canvas mixes its own paint
  const CP = typeof CanvasRenderingContext2D === "undefined" ? null : CanvasRenderingContext2D.prototype;
  const vivid = (x, on) => {
    if (!CP || !x) return;
    ["fillStyle", "strokeStyle"].forEach((k) => {
      if (!on) return delete x[k];
      const d = Object.getOwnPropertyDescriptor(CP, k);
      if (d && d.set) Object.defineProperty(x, k, { configurable: true, get: () => d.get.call(x), set: (v) => d.set.call(x, viv(v)) });
    });
  };
  const pen = (f, lw = 2, col = INK) => {
    if (col === INK) lw = fl(lw);
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (lw) {
      c.lineWidth = lw;
      c.lineJoin = c.lineCap = "round";
      c.strokeStyle = col;
      c.stroke();
    }
  };
  const poly = (p, f, lw) => {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    pen(f, lw);
  };
  // a closed soft shape through the middles of its sides
  const blob = (p, f, lw) => {
    const n = p.length / 2;
    c.beginPath();
    c.moveTo((p[0] + p[2 * n - 2]) / 2, (p[1] + p[2 * n - 1]) / 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      c.quadraticCurveTo(p[i * 2], p[i * 2 + 1], (p[i * 2] + p[j * 2]) / 2, (p[i * 2 + 1] + p[j * 2 + 1]) / 2);
    }
    c.closePath();
    pen(f, lw);
  };
  const oval = (x, y, a, b = a, f, lw, r = 0) => {
    c.beginPath();
    c.ellipse(x, y, Math.abs(a), Math.abs(b), r, 0, TAU);
    pen(f, lw);
  };
  // the same, lit from the upper left
  const ball = (x, y, a, b, f, lw, r = 0) => {
    oval(x, y, a, b, dk(f, 0.24), lw, r);
    oval(x - a * 0.13, y - b * 0.13, a * 0.83, b * 0.83, f, 0, r);
  };
  const box = (x, y, w, h, f, lw, r = 0) => {
    c.beginPath();
    r && c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
    pen(f, lw);
  };
  // an open line: straight points, or bent through them. ink outlines it.
  const line = (p, w, col, ink = 0, bend = 0) => {
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(p[0], p[1]);
    if (bend && p.length > 4) {
      let i = 2;
      for (; i < p.length - 4; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
    } else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    if (ink) {
      c.lineWidth = w + fl(ink);
      c.strokeStyle = INK;
      c.stroke();
    }
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  };
  // an arm or a leg: thick at one end, thin at the other, with its far side in shade
  const seg = (x1, y1, x2, y2, r1, r2) => {
    const t = Math.atan2(y2 - y1, x2 - x1);
    c.arc(x1, y1, r1, t + Math.PI / 2, t - Math.PI / 2);
    c.arc(x2, y2, r2, t - Math.PI / 2, t + Math.PI / 2);
    c.closePath();
  };
  const limb = (x1, y1, x2, y2, r1, r2, f, lw = 1.5) => {
    c.beginPath();
    seg(x1, y1, x2, y2, r1, r2);
    pen(dk(f, 0.26), lw);
    c.beginPath();
    seg(x1 - r1 * 0.24, y1 - 0.2, x2 - r2 * 0.24, y2 - 0.2, r1 * 0.7, r2 * 0.68);
    c.fillStyle = f;
    c.fill();
  };
  const put = (x, y, s, r, f, sx = 1) => {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    c.scale(s * sx, s);
    f();
    c.restore();
  };
  // Fine shading lines, the way an engraver would. Only for painted backgrounds.
  const hatch = (x, y, w, h, col, gap = 5, sl = 0.6) => {
    if (fatk > 1) return; // flat color has no engraving in it
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.beginPath();
    for (let q = x - h * sl; q < x + w; q += gap) {
      c.moveTo(q, y + h);
      c.lineTo(q + h * sl, y);
    }
    c.lineWidth = 0.8;
    c.strokeStyle = col;
    c.stroke();
    c.restore();
  };
  // Painted once per size and stamped after that. The last pass is the paper it is printed on.
  const back = (S, id, f, w = S.W, h = S.H, bare = 0) => {
    const k = [id, Math.round(w), Math.round(h), S.dpr].join();
    S.cb = S.cb || {};
    let v = S.cb[id];
    if (!v || v.k !== k) {
      v = S.cb[id] = document.createElement("canvas");
      v.k = k;
      v.width = Math.max(1, Math.ceil(w * S.dpr));
      v.height = Math.max(1, Math.ceil(h * S.dpr));
      const o = c;
      c = v.getContext("2d");
      c.scale(S.dpr, S.dpr);
      if (!bare) vivid(c, 1);
      if (!bare) {
        c.fillStyle = PAPER;
        c.fillRect(0, 0, w, h);
      }
      f(w, h);
      c = o;
    }
    return v;
  };
  const wall = (S, id, f) => c.drawImage(back(S, id, f), 0, 0, S.W, S.H);
  const txt = (t, x, y, px, col = "#fff", al = "center", w = 800) => {
    c.font = w >= 800 ? tf(px * 0.95) : font(px, w);
    c.textAlign = al;
    c.textBaseline = "middle";
    c.fillStyle = col;
    c.fillText(t, x, y);
  };
  const plain = (px, w = 600) => `${w} ${px}px Archivo, "Helvetica Neue", Arial, sans-serif`;
  const wraps = (t, w) => {
    const o = [];
    let l = "";
    t.split(" ").forEach((q) => {
      const n = l ? l + " " + q : q;
      if (l && c.measureText(n).width > w) {
        o.push(l);
        l = q;
      } else l = n;
    });
    if (l) o.push(l);
    return o;
  };
  // a set of type on a strip of paper
  const label = (t, x, y, px, bg = PAPER, col = INK, al = "center") => {
    c.font = tf(px * 0.95);
    const w = c.measureText(t).width + px * 0.8,
      l = al === "center" ? x - w / 2 : al === "left" ? x : x - w;
    c.fillStyle = "rgba(20,14,8,.35)";
    c.fillRect(l + 1.5, y - px * 0.68 + 2, w, px * 1.36);
    c.fillStyle = bg;
    c.fillRect(l, y - px * 0.68, w, px * 1.36);
    txt(t, l + w / 2, y + px * 0.04, px, col);
  };
  // one plain line that says what just happened, where it happened
  const note = (S, t, x, y, ok = 1) => {
    // a new line takes the place of an old one in the same spot
    S.nt = S.nt.filter((n) => Math.abs(n.x - x) > 150 * S.u || Math.abs(n.y - n.l * 22 - y) > 34 * S.u);
    S.nt.push({ t, x, y, ok, l: 0 });
    if (S.nt.length > 4) S.nt.shift();
  };
  const notes = (S) => {
    S.nt = S.nt.filter((b) => (b.l += S.dt || 0) < 0.95);
    S.nt.forEach((b) => {
      c.globalAlpha = b.l > 0.7 ? (0.95 - b.l) / 0.25 : 1;
      let px = Math.max(20, 27 * S.u);
      c.font = tf(px);
      const w0 = c.measureText(b.t).width,
        w = Math.min(w0 / 2 + 8, S.W / 2 - 6);
      if (w0 > S.W - 20) px *= (S.W - 20) / w0;
      slab(
        b.t,
        cl(b.x, w, S.W - w),
        b.y - (S.calm ? 0 : b.l * 22),
        px * (S.calm ? 1 : 1 + Math.max(0, 0.22 - b.l * 1.6)),
        b.ok ? GLD : "#fff",
        b.ok ? NK : "#b3160d",
      );
      c.globalAlpha = 1;
    });
  };
  // dust, spray and steam: soft specks that drift and fade
  const puff = (S, x, y, n, col, v = 70, r = 5, g = 0) => {
    if (S.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n && S.pf.length < 120; i++) {
      const a = R() * TAU,
        s = v * (0.3 + R() * 0.8);
      S.pf.push({
        x: x + (R() - 0.5) * r * 2,
        y: y + (R() - 0.5) * r,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s * 0.6,
        r: r * (0.5 + R()),
        l: 0,
        m: 0.4 + R() * 0.5,
        c: col,
        g,
      });
    }
  };
  const puffs = (S) => {
    const d = S.dt || 0;
    S.pf = S.pf.filter((p) => (p.l += d) < p.m);
    for (const p of S.pf) {
      p.vy += p.g * d;
      p.x += p.vx * d;
      p.y += p.vy * d;
      c.globalAlpha = 0.55 * (1 - p.l / p.m);
      c.fillStyle = p.c;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (p.g ? 1 : 1 + p.l * 1.6), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  /* ---------- people ---------- */
  // Where the joint goes between a shoulder and a hand, or a hip and a foot. b picks the side it bends to.
  const bend = (x, y, X, Y, l1, l2, b) => {
    let dx = X - x,
      dy = Y - y,
      d = Math.hypot(dx, dy) || 0.01;
    const m = l1 + l2 - 0.2;
    if (d > m) {
      X = x + (dx * m) / d;
      Y = y + (dy * m) / d;
      dx = X - x;
      dy = Y - y;
      d = m;
    }
    const a = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)),
      t = Math.atan2(dy, dx) + a * b;
    return [x + Math.cos(t) * l1, y + Math.sin(t) * l1, X, Y];
  };
  // A head, in units of half its own width: eyes at 0, chin at 1.25, crown at -1.3. Features fill in as it gets bigger on the page.
  // o: sk, hr hair, hc its color, hat, lids [l, r] 0 open to 1 shut, look -1..1, brow -1 worried to 1 stern, mo mouth -1 down to 1 up, op open 0..1, teeth, brd, gl
  const FHR = { twist: "short", band: "fade", braid: "braids", long: "wig", visor: "cap", brim: "cap" },
    face = (o) => {
      const l = o.lids || [0, 0],
        mo = o.mo == null ? 0.15 : o.mo,
        op = o.op || 0;
      return {
        sk: o.sk,
        hr: FHR[o.hr] || o.hr || "fade",
        hc: o.hc || (o.hr === "gray" ? "#d9d5e2" : undefined),
        hat: o.hat,
        pl: o.pl,
        lid: l,
        eye: l[0] > 0.88 && l[1] > 0.88 ? "shut" : op > 0.75 && !(o.brow > 0.5) ? "wide" : 0,
        look: [(o.look || 0) * 1.1, 0],
        br: o.brow || 0,
        mo: o.teeth ? "teeth" : op > 0.08 ? "open" : mo > 0.6 ? "grin" : mo > 0.05 ? "smile" : mo < -0.12 ? "frown" : "flat",
        op,
        brd: o.brd === "stub" ? "" : o.brd,
        gl: o.gl,
        back: o.back,
      };
    };
  function head(x, y, r, o = {}) {
    tface(x, y + r * 0.1, r * 1.2, { ...face(o), rot: o.rot, k: o.k || 1 });
  }
  // A person 100 units tall, feet at 0,0, about seven heads. Give the hands and feet; elbows and knees find themselves.
  // o: hands [[x, y], [x, y]], feet [[x, y], [x, y]], eb and kn (which way they bend), top, sh its color, pt trousers, shorts, w width,
  // fat, sit, back, flip, rot, up, num, body(w) extra drawing on the chest, held() drawn last, and everything head() takes.
  const HY = (y) => (y > -50 ? y * 0.62 : y > -80 ? -31 + (y + 50) * 0.8 : y > -106 ? -55 + (y + 80) * 1.6 : y + 9.4),
    HX = (x) => x * 1.42;
  function guy(x, y, h, o = {}) {
    const s = h / 100,
      w = o.w || 1,
      h0 = o.hands || [
        [-11.2 * w - 3, -49],
        [11.2 * w + 3, -49],
      ],
      H = h0.map((q) => [HX(q[0]), HY(q[1])]),
      m = [(h0[0][0] + h0[1][0]) / 2, (h0[0][1] + h0[1][1]) / 2],
      M = [(H[0][0] + H[1][0]) / 2, (H[0][1] + H[1][1]) / 2],
      K = 1.36,
      at_ = (X, Y, a, b, k, f) => {
        c.save();
        c.translate(X, Y);
        c.scale(k, k);
        c.translate(-a, -b);
        f();
        c.restore();
      };
    tguy(x, y - (o.up || 0) * s + (o.sit ? 10 * s : 0), h, {
      f: face(o),
      hands: H,
      feet: o.feet && o.feet.map((q) => [q[0] * 1.6, q[1] * 0.8 - 2]),
      top: o.top === "polo" ? "tee" : o.top || "tee",
      bk: o.back,
      sh: o.sh || "#ffffff",
      pt: o.pt || "#3d4fb0",
      shoe: o.shoe,
      w: Math.min(1.5, w * (o.fat ? 1.2 : 1)),
      num: o.flip ? null : o.num,
      nc: o.nc,
      flip: o.flip,
      rot: o.rot,
      ns: o.ns,
      nolegs: o.nolegs,
      nohead: o.nohead,
      lean: (o.sx || 0) * 0.02,
      hx: (o.hx || 0) * 1.4,
      hy: (o.hy || 0) * 1.4,
      tilt: o.tilt,
      gl: o.glv,
      armb: o.far && o.far[0] && o.far[1],
      behind: o.behind && (() => at_(0, -41, 0, -65, K, o.behind)),
      body: o.body && (() => at_(0, -41, 0, -65, K, () => o.body(11.2 * w, -80, -50, 0))),
      held: o.held && (() => at_(M[0], M[1], m[0], m[1], K, () => o.held(h0))),
    });
  }
  // a player in his helmet, asked for the way the main game asks: k kit, n number, p what he is doing, a phase, b seen from behind
  const MANP = {
    stand: [
      [-27, -34],
      [27, -34],
    ],
    cheer: [
      [-29, -92],
      [29, -92],
    ],
    block: [
      [-25, -56],
      [25, -56],
    ],
    set: [
      [-20, -26],
      [20, -26],
    ],
    reach: [
      [-10, -104],
      [14, -106],
    ],
    hold: [
      [-8, -48],
      [10, -48],
    ],
    dive: [
      [-16, -108],
      [16, -108],
    ],
    down: [
      [-32, -72],
      [32, -72],
    ],
  };
  function man(_, x, y, h, o) {
    const K = o.k,
      p = o.p,
      go = p === "run" || p === "carry",
      ball = o.ball || p === "carry",
      j = p === "cheer" && !(o.a == null) ? Math.abs(Math.sin(o.a)) * h * 0.06 : 0,
      ha =
        MANP[p] ||
        (ball
          ? [
              [-29, -46],
              [17, -40],
            ]
          : null);
    tguy(x, y - j, h * 0.95, {
      top: "jersey",
      sh: K.j,
      pt: K.p,
      num: o.n,
      nc: K.num,
      bk: o.b,
      w: 1 + (o.bd || 0) * 0.3,
      run: go ? o.a || 0 : null,
      hands: ha,
      feet:
        p === "set" || p === "block"
          ? [
              [-17, -2],
              [15, -2],
            ]
          : null,
      q: p === "set" ? 0.1 : 0,
      rot: (o.lean || 0) + (p === "down" ? 1.35 : p === "dive" ? 0.35 : 0),
      f: {
        sk: o.sk,
        hr: "helm",
        hat: K.h,
        st: K.st,
        back: o.b,
        look: [(o.look || 0) * 1.1, 0],
        br: p === "block" || p === "set" ? 1 : p === "down" ? -1 : 0.3,
        mo: p === "cheer" ? "grin" : p === "down" ? "wob" : p === "block" ? "teeth" : "flat",
      },
      held: ball ? (H) => pig(c, H[1][0], H[1][1] - 1, 9, 0.9) : null,
    });
  }
  // feet that walk; a is the phase
  const walk = (a, k = 1) => {
    const s = Math.sin(a) * k;
    return {
      feet: [
        [-5 + s * 5, -Math.max(0, s) * 9],
        [5 - s * 5, -Math.max(0, -s) * 9],
      ],
      up: Math.abs(Math.cos(a)) * 1.4 * k,
    };
  };

  /* ---------- a person in the mascot suit: an animal picked from the nickname, in school colors ---------- */
  const KIND = [
    ["bug", /Jacket|Hornet/],
    ["cat", /Tiger|cat|Lion|Cougar|Panther|Jaguar|Kat/i],
    ["dog", /dog|Husk|Terrier|Wol(f|ve)|Lobo/i],
    ["bird", /hawk|eagle|cardinal|owl|falcon|duck|jay|cock|hen|runner|Hokie/i],
    ["bear", /Bear|Bruin|Badger|Gopher|Beaver/],
    ["liz", /Gator|Frog|Terrapin|Dragon/],
    ["bull", /Longhorn|Buffalo|Bison|Bull|Herd/],
    ["ram", /Ram|Mids|Tar Heel/],
    ["hog", /back/],
    ["horse", /Mustang|Bronco|Zip|Cowboy|Knight|Cavalier/],
  ];
  const beast = (i) => (KIND.find((k) => k[1].test(T[i].k)) || ["old"])[0],
    BN = {
      bug: "bug",
      cat: "cat",
      dog: "dog",
      bird: "bird",
      bear: "bear",
      liz: "lizard",
      bull: "bull",
      ram: "ram",
      hog: "hog",
      horse: "horse",
      old: "old-timer",
    };
  // the suit and its trim: never black cloth, never two the same
  const coat = (i) => {
    const t = T[i],
      a = lum(t.c1) < 0.02 ? (lum(t.c2) > 0.05 && lum(t.c2) < 0.9 ? t.c2 : "#4a5160") : t.c1,
      b = cr(a, t.c2) > 1.5 ? t.c2 : cr(a, t.c1) > 1.5 ? t.c1 : "#ece4d2";
    return [pr(a.toLowerCase()), pr(b.toLowerCase())];
  };
  // The suit's head, in units of its half width. The eyes are painted plastic and never change; whoever is inside sees out of the mouth.
  function shead(x, y, r, o) {
    const [f, g] = o.col,
      k = o.kind,
      W = "#e9dfc9",
      D = dk(f, 0.26),
      L = Math.max(0.035, 1.3 / r);
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.scale(r * (o.flip ? -1 : 1), r);
    const ear = (p, q) =>
      [-1, 1].forEach((d) => {
        blob(
          p.map((v, i) => (i % 2 ? v : v * d)),
          d > 0 ? D : f,
          L,
        );
        if (q && !o.back)
          blob(
            q.map((v, i) => (i % 2 ? v : v * d)),
            g,
            0,
          );
      });
    if (k === "cat") ear([0.42, -0.8, 0.72, -1.3, 1, -0.55, 0.8, -0.4], [0.62, -0.82, 0.73, -1.1, 0.9, -0.6]);
    if (k === "dog") ear([0.55, -0.95, 1.1, -1, 1.3, 0.2, 1.05, 0.55, 0.85, 0]);
    if (k === "bear") [-1, 1].forEach((d) => (ball(d * 0.74, -0.85, 0.3, 0.3, f, L), oval(d * 0.74, -0.83, 0.16, 0.16, g, 0)));
    if (k === "bird")
      [-0.3, 0, 0.3].forEach((q, i) => blob([q - 0.14, -0.85, q * 1.7, -1.45 + Math.abs(q) * 0.6, q + 0.16, -0.88], i % 2 ? g : f, L));
    if (k === "liz") [-0.5, -0.17, 0.17, 0.5].forEach((q) => poly([q - 0.15, -0.84, q * 1.08, -1.2 + Math.abs(q) * 0.3, q + 0.15, -0.84], g, L));
    if (k === "bull")
      [-1, 1].forEach(
        (d) => (
          line([d * 0.72, -0.66, d * 1.35, -0.72, d * 1.5, -1.2], 0.2, "#d9ccad", L * 2, 1),
          blob([d * 0.8, -0.42, d * 1.35, -0.42, d * 1.12, -0.1, d * 0.84, -0.16], f, L)
        ),
      );
    if (k === "horse") ear([0.34, -0.9, 0.5, -1.42, 0.72, -0.82]);
    if (k === "hog") ear([0.46, -0.8, 1.05, -1.2, 1, -0.4]);
    if (k === "bug")
      [-1, 1].forEach((d) => (line([d * 0.3, -0.9, d * 0.42, -1.3, d * 0.7, -1.42], 0.07, INK, 0, 1), oval(d * 0.72, -1.43, 0.11, 0.11, g, L)));
    const shape = () => {
      c.beginPath();
      if (k === "horse") c.ellipse(0, 0.08, 0.88, 1.16, 0, 0, TAU);
      else c.ellipse(0, 0, 1.02, 1.02, 0, 0, TAU);
    };
    shape();
    pen(f, L);
    c.save();
    c.clip();
    oval(0.62, 0.3, 0.85, 1.25, D, 0);
    oval(-0.24, -0.06, 0.86, 1.02, f, 0);
    // nap of the plush
    c.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = hsh(i, 21) * TAU,
        q = 0.45 + hsh(i, 22) * 0.52,
        X = Math.cos(a) * q,
        Y = Math.sin(a) * q;
      c.moveTo(X, Y);
      c.lineTo(X * 1.07, Y * 1.07 + 0.05);
    }
    c.lineWidth = 0.022;
    c.strokeStyle = dk(f, 0.4);
    c.stroke();
    if (k === "cat" && !o.back) [-0.24, 0, 0.24].forEach((q) => line([q, -0.98, q * 0.8, -0.7], 0.09, dk(g, 0.05)));
    if (k === "cat") [-1, 1].forEach((d) => [0.1, 0.34].forEach((q) => line([d * 1.02, q, d * 0.74, q + 0.02], 0.09, dk(g, 0.05))));
    if (k === "bug") [0.62, 0.84].forEach((q) => line([-0.9, q, 0, q + 0.1, 0.9, q], 0.1, INK, 0, 1));
    if (k === "dog" && !o.back) blob([-0.17, -1.05, 0.17, -1.05, 0.22, 0.1, -0.22, 0.1], g, 0);
    if (k === "horse") blob([-0.22, -1.2, 0.22, -1.2, 0.3, -0.5, 0.05, -0.25, -0.22, -0.55], g, 0);
    c.restore();
    if (o.back) {
      // the zip up the back of the head
      line([0, -0.7, 0, 1], 0.03, "#cfc6b2");
      if (k === "ram") horns();
      c.restore();
      return;
    }
    if (k === "old") {
      // an old-timer in a leather helmet, foam jaw and all
      blob([-0.86, -0.1, 0.86, -0.1, 0.84, 0.74, 0.34, 1.14, -0.34, 1.14, -0.84, 0.74], "#b88a63", L);
      c.beginPath();
      c.moveTo(-1.02, 0.2);
      c.bezierCurveTo(-1.12, -1.4, 1.12, -1.4, 1.02, 0.2);
      c.quadraticCurveTo(0.86, -0.36, 0, -0.38);
      c.quadraticCurveTo(-0.86, -0.36, -1.02, 0.2);
      pen(f, L);
      [-0.32, 0, 0.32].forEach((q) => line([q * 0.9, -1.08 + Math.abs(q) * 0.16, q * 1.2, -0.4], 0.05, g));
      line([-0.4, 0.5, 0, 0.42, 0.4, 0.5], 0.14, "#3a2a1c", 0, 1);
      line([-0.26, 0.76, 0.26, 0.76], 0.05, "#3a2418");
    }
    const ey = k === "liz" ? -0.5 : k === "old" ? 0.04 : -0.2,
      ew = k === "bug" ? 0.3 : 0.17;
    [-1, 1].forEach((d) => {
      const ex = d * 0.4;
      // sewn felt eyes: half shut, brown, a heavy lid
      blob(
        [ex - ew * 1.1, ey + 0.02, ex - ew * 0.3, ey - ew * 0.62, ex + ew * 0.7, ey - ew * 0.5, ex + ew * 1.1, ey + 0.03, ex, ey + ew * 0.6],
        "#e2d9c5",
        L * 0.7,
      );
      oval(ex + (o.look || 0) * 0.02, ey + 0.005, ew * 0.46, ew * 0.5, "#4a3220", 0);
      oval(ex + (o.look || 0) * 0.02, ey + 0.005, ew * 0.24, ew * 0.27, "#1d1613", 0);
      line(
        [ex - ew * 1.15, ey + 0.02, ex - ew * 0.3, ey - ew * 0.6, ex + ew * 0.7, ey - ew * 0.48, ex + ew * 1.15, ey + 0.03],
        0.06,
        dk(k === "old" ? "#b88a63" : f, 0.45),
        0,
        1,
      );
      line([ex - d * 0.2, ey - 0.16, ex + d * 0.04, ey - 0.25, ex + d * 0.26, ey - 0.18], 0.07, k === "old" ? "#6b4a30" : D, 0, 1);
    });
    // the mouth is black mesh
    const mesh = (y0, w, h) => {
      c.beginPath();
      c.moveTo(-w, y0);
      c.quadraticCurveTo(0, y0 + h * 0.35, w, y0);
      c.quadraticCurveTo(w * 0.7, y0 + h, 0, y0 + h);
      c.quadraticCurveTo(-w * 0.7, y0 + h, -w, y0);
      pen("#1a1614", L);
      if (r > 14) hatch(-w, y0, w * 2, h, "rgba(255,255,255,.0)", 0.08);
    };
    if (k === "bird") {
      blob([-0.4, 0.14, 0, -0.1, 0.4, 0.14, 0.26, 0.52, 0, 0.9, -0.26, 0.52], "#cf9a3a", L);
      line([-0.3, 0.3, 0, 0.42, 0.3, 0.3], 0.035, INK, 0, 1);
      mesh(0.62, 0.24, 0.24);
    } else if (k === "liz") {
      blob([-0.92, 0.02, 0, -0.26, 0.92, 0.02, 0.98, 0.5, 0.5, 0.86, -0.5, 0.86, -0.98, 0.5], lt(f, 0.14), L);
      [-0.2, 0.2].forEach((q) => oval(q, 0.02, 0.05, 0.04, INK, 0));
      mesh(0.36, 0.7, 0.3);
      for (let i = -3; i < 4; i++)
        poly([i * 0.19 - 0.05, 0.4 - Math.abs(i) * 0.012, i * 0.19 + 0.05, 0.4 - Math.abs(i) * 0.012, i * 0.19, 0.49], W, 0);
    } else if (k === "bug") mesh(0.2, 0.3, 0.24);
    else if (k !== "old") {
      const z = k === "horse" || k === "bull" ? 0.62 : 0.52;
      ball(0, 0.44, z, k === "horse" ? 0.54 : 0.4, k === "hog" ? lt(f, 0.3) : W, L);
      if (k === "hog") (ball(0, 0.26, 0.28, 0.2, lt(f, 0.42), L), [-0.1, 0.1].forEach((q) => oval(q, 0.26, 0.045, 0.07, INK, 0)));
      else if (k === "bull" || k === "horse") [-0.2, 0.2].forEach((q) => oval(q, 0.24, 0.06, 0.08, INK, 0));
      else blob([-0.17, 0.12, 0.17, 0.12, 0.08, 0.3, -0.08, 0.3], INK, 0);
      mesh(0.5, z * 0.58, 0.24);
      if (k === "cat") [-1, 1].forEach((d) => [0.34, 0.46].forEach((q) => line([d * 0.56, q, d * 1.1, q - 0.12 + (q - 0.34) * 2], 0.018, INK)));
    }
    if (k === "ram") horns();
    function horns() {
      [-1, 1].forEach((d) => {
        c.beginPath();
        for (let i = 0; i < 22; i++) {
          const a = -1.9 + i * 0.26,
            q = 0.5 - i * 0.018;
          c.lineTo(d * (0.96 + Math.cos(a) * q * 0.8), -0.06 + Math.sin(a) * q);
        }
        c.lineCap = "round";
        c.lineWidth = 0.28;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 0.28 - L * 1.6;
        c.strokeStyle = "#d9ccad";
        c.stroke();
      });
    }
    c.restore();
  }
  // o: kind, col, let (letter on the shirt), and everything guy() takes. h is the height of the person inside.
  function mascot(x, y, h, o) {
    const [f, g] = o.col,
      tail = () => /cat|horse|bull|liz|dog/.test(o.kind) && line([4, -48, 17, -40, 15, -24], o.kind === "liz" ? 7 : 4, f, 1.6, 1);
    guy(x, y, h, {
      w: 1.16,
      top: "jacket",
      sh: f,
      pt: f,
      nohead: 1,
      glv: g,
      shoe: "#e6dfd0", // his own sneakers
      behind: o.back ? null : tail,
      ...o,
      body(w, sy, hy, ox) {
        // a game jersey over the suit
        c.save();
        c.beginPath();
        c.moveTo(ox - w, sy + 2);
        c.quadraticCurveTo(ox, sy - 6, ox + w, sy + 2);
        c.lineTo(w * 0.86, hy - 2);
        c.lineTo(-w * 0.86, hy - 2);
        c.closePath();
        pen(g, 1.2);
        c.clip();
        c.fillStyle = "rgba(28,26,38,.2)";
        c.fillRect(ox + w * 0.35, sy - 6, w, 60);
        c.restore();
        txt(o.back ? "00" : o.let || "", ox, sy + 13, 15, cr(g, "#ffffff") > 2.2 ? "#f6f0e0" : INK);
        if (o.body) o.body(w, sy, hy, ox);
      },
      held(H) {
        if (o.back) tail();
        [0, 1].forEach((i) => ball(H[i][0], H[i][1], 4.6, 4.4, g, 1.2));
        shead((o.hx || 0) + (o.sx || 0), -93 + (o.hy || 0) + (o.sit ? 24 : 0) + (o.sy || 0), 11.5, { ...o, rot: o.tilt, flip: 0 });
        if (o.held) o.held(H);
      },
    });
  }
  const ours = (S, o) => ({ kind: S.mk[0], col: S.mc[0], let: T[S.me].a[0], ...o }),
    theirs = (S, o) => ({ kind: S.mk[1], col: S.mc[1], let: T[S.op].a[0], ...o });

  /* ---------- places ---------- */
  // a stand full of people, for painted backgrounds
  // One small person in a crowd, from a number. Lines are a deep shade of their own skin and the eyes are brown dots:
  // at this size white eyes or a red mouth on a dark face turn people into something ugly. Never do that.
  const HAIR = ["#2a1c16", "#3a241a", "#2a1c16", "#5a3a28", "#2a1c16", "#8d8794"];
  const pip = (x, y, r, i, col, up) => {
    const v = hsh(i, 5),
      sk = SKN[Math.floor(v * 97) % SKN.length],
      ink = dk(sk, 0.55),
      hc = HAIR[Math.floor(v * 613) % 6],
      st = Math.floor(v * 1511) % 7,
      L = Math.max(0.8, r * 0.13),
      disc = (a, b, q, f) => {
        c.beginPath();
        c.arc(a, b, q, 0, TAU);
        pen(f, L, dk(f, 0.45));
      };
    if (st === 1) disc(x, y - r * 0.32, r * 1.28, hc);
    if (st === 2) disc(x, y - r * 1.15, r * 0.42, hc);
    if (st === 3) [-1, 1].forEach((d) => line([x + d * r * 0.86, y - r * 0.3, x + d * r * 0.98, y + r * 0.95], r * 0.42, hc, 0));
    disc(x, y, r, sk);
    if (st !== 4) {
      c.beginPath();
      c.arc(x, y, r * 1.02, Math.PI * 1.13, -Math.PI * 0.13);
      c.quadraticCurveTo(x, y - r * 0.62, x - r * 0.94, y - r * 0.4);
      c.closePath();
      c.fillStyle = st > 4 ? col : hc;
      c.fill();
      if (st > 4) line([x - r * 0.6, y - r * 0.42, x + r * 0.95, y - r * 0.38], r * 0.26, dk(col, 0.25), 0);
    }
    if (r < 3.4) return;
    [-1, 1].forEach((d) => oval(x + d * r * 0.36, y + r * 0.12, r * 0.12, r * 0.15, "#3a2216", 0));
    if (up) oval(x, y + r * 0.56, r * 0.26, r * 0.18, "#fff6ea", 0);
    else line([x - r * 0.28, y + r * 0.5, x, y + r * 0.64, x + r * 0.28, y + r * 0.5], r * 0.11, ink, 0, 1);
  };
  const crowd = (x, y, w, h, cols, st, seed = 1) => {
    st *= 1.6;
    const rh = st * 0.95;
    for (let q = y + st * 0.55, r = 0; q < y + h + rh * 0.4; q += rh, r++) {
      c.fillStyle = r % 2 ? "#7a62dc" : "#8b74ea";
      c.fillRect(x, q - st * 0.1, w, rh + 1);
      for (let p = x + (r % 2 ? st * 0.5 : 0), i = 0; p < x + w; p += st, i++) {
        const id = i * 31 + r * 7 + seed,
          b = cols[Math.floor(hsh(i + r * 57 + seed, 9) * cols.length)],
          sk = SKN[Math.floor(hsh(id, 5) * 97) % SKN.length],
          up = hsh(id, 8) > 0.78;
        if (up) [-1, 1].forEach((d) => line([p + d * st * 0.3, q + st * 0.3, p + d * st * 0.42, q - st * 0.32], st * 0.14, sk, st * 0.09));
        c.beginPath();
        c.arc(p, q + st * 0.64, st * 0.42, Math.PI, 0);
        pen(b, Math.max(1, st * 0.06), dk(b, 0.5));
        pip(p, q, st * 0.32, id, b, up);
      }
    }
  };
  // On a wide screen the picture is as tall as on a phone but three times as wide, so people get lost in it: draw them bigger.
  const BIG = {
    sign: 1.6,
    senr: 1.4,
    hide: 1.55,
    stack: 1.15,
    flag: 1.2,
    tee: 1.25,
    auto: 1.05,
    spri: 1.45,
    snow: 1.45,
    masc: 1.12,
    photo: 1.15,
    goat: 1.2,
    gran: 1.12,
    chkn: 1.35,
    wher: 1.12,
    tkl: 1.35,
    tip: 1.35,
    zone: 1.35,
    goal: 1.25,
    six: 1.4,
    grd: 1.3,
    rush: 1.12,
    band: 1.4,
    roof: 1.15,
    wndw: 1.12,
    chug: 1.15,
  };
  // Mown grass seen flat. n stripes; vertical when v is set.
  const lawn = (x, y, w, h, n, v, a = "#43cf5b", b = "#35bd4f") => {
    c.fillStyle = a;
    c.fillRect(x, y, w, h);
    c.fillStyle = b;
    for (let i = 0; i < n; i += 2) v ? c.fillRect(x + (i * w) / n, y, w / n, h) : c.fillRect(x, y + (i * h) / n, w, h / n);
  };
  const shade = (y0, y1, a, b, w = 4000) => {
    // no gray skies: day is blue and night is purple
    const C = (v) =>
      Math.max(...[1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))) - Math.min(...[1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)));
    if (C(a) < 60) [a, b] = lum(a) > 0.17 ? ["#38b6ff", "#9be3ff"] : ["#2b2f9e", "#6a4cd8"];
    // three flat bands, not a fade
    [
      [0, 0],
      [0.5, 0.5],
      [0.78, 1],
    ].forEach(([q, k]) => {
      c.fillStyle = k === 0 ? a : k === 1 ? b : mix(a, b, 0.5);
      c.fillRect(0, y0 + (y1 - y0) * q, w, (y1 - y0) * (1 - q) + 0.5);
    });
  };
  // a line of trees far off
  const trees = (y, w, h, col, seed = 1) => {
    c.beginPath();
    c.moveTo(-20, y + 3);
    for (let x = -20, i = 0; x < w + h; x += h * 0.72, i++)
      c.arc(x + h * 0.4, y - h * (0.2 + hsh(i, seed) * 0.3), h * (0.4 + hsh(i, seed + 1) * 0.16), Math.PI, 0);
    c.lineTo(w + 60, y + 3);
    c.closePath();
    pen("#1fae55", Math.max(2.4, h * 0.075), NK);
  };
  // A man in a helmet seen from the side, moving right. p: run, jump, duck, push, down. a is the stride.
  function side(x, y, h, o) {
    const s = h / 100,
      k = o.k,
      a = o.a || 0,
      p = o.p || "run",
      S1 = Math.sin(a),
      C1 = Math.cos(a),
      sk = o.sk || SKN[1],
      LW = Math.max(1.3, 1.1 / s);
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(24,18,10,.28)";
    c.beginPath();
    c.ellipse(0, 0, 22 * s, 3.6 * s, 0, 0, TAU);
    c.fill();
    c.translate(0, -(o.up || 0) * s);
    c.scale((o.flip ? -1 : 1) * s, s);
    if (o.rot) c.rotate(o.rot);
    const low = p === "duck" ? 15 : p === "push" ? 10 : 0,
      hp = [p === "push" ? -14 : -3, -48 + low],
      sh = [p === "push" ? 14 : p === "duck" ? 15 : 6, -77 + low * 1.9];
    const leg = (v, w, f) => {
      const kn = p === "jump" ? (f ? [18, -56] : [-13, -38]) : [hp[0] + 12 * v + 5, hp[1] + 22 - Math.max(0, w) * 8],
        ft = p === "jump" ? (f ? [38, -46] : [-34, -42]) : [kn[0] - 6 + 9 * v - Math.max(0, w) * 15, Math.min(-3, kn[1] + 23 - Math.max(0, w) * 11)];
      limb(kn[0], kn[1], ft[0], ft[1], 4, 2.7, f ? k.sock : dk(k.sock, 0.25), LW);
      limb(hp[0], hp[1], kn[0], kn[1], 7, 4.6, f ? k.p : dk(k.p, 0.25), LW);
      blob([ft[0] - 4, ft[1] - 3, ft[0] + 3, ft[1] - 3, ft[0] + 9, ft[1] + 2.6, ft[0] - 4, ft[1] + 2.6], "#e6dfd0", LW);
    };
    const arm = (v, f) => {
      const e = p === "push" ? [sh[0] + 12, sh[1] + 11] : [sh[0] - 12 * v, sh[1] + 13],
        q = p === "push" ? [sh[0] + 26, sh[1] + 2] : [e[0] + 12 - 4 * v, e[1] + 2 - v * 9];
      limb(e[0], e[1], q[0], q[1], 3, 2.2, f ? sk : dk(sk, 0.25), LW);
      limb(sh[0], sh[1] + 2, e[0], e[1], 5.2, 3.4, f ? k.j : dk(k.j, 0.3), LW);
      ball(q[0], q[1], 3.2, 3.2, k.trim, LW);
      if (o.ball && f) pig(c, q[0] + 1, q[1] - 3, 5.6, -0.6);
    };
    arm(-S1, 0);
    leg(-S1, C1, 0);
    leg(S1, -C1, 1);
    blob(
      [sh[0] - 11, sh[1] - 7, sh[0] + 9, sh[1] - 6, sh[0] + 11, sh[1] + 9, hp[0] + 8, hp[1] + 4, hp[0] - 8, hp[1] + 2, sh[0] - 13, sh[1] + 8],
      k.j,
      LW,
    );
    if (o.n != null && !o.flip) txt(String(o.n), sh[0] - 2, sh[1] + 9, 13, k.num);
    // a big round helmet with somebody worried in it
    c.save();
    c.translate(sh[0] + 6, sh[1] - 13);
    blob([0, -10, 13, -8, 15, 4, 11, 13, 1, 13], sk, LW);
    [6.5, 12.5].forEach((x) => {
      c.beginPath();
      c.ellipse(x, -0.6, 2.3, 2.7, 0, 0, TAU);
      pen("#fffaf2", LW * 0.3, dk(sk, 0.58));
      oval(x + 0.6, 0, 1.5, 1.9, "#4a2a18", 0);
      line([x - 2.2, -2.6, x + 2.2, -2.6], 1.2, dk(sk, 0.58), 0);
    });
    c.beginPath();
    c.moveTo(4, 14);
    c.bezierCurveTo(-24, 16, -24, -20, -1, -20);
    c.bezierCurveTo(8, -20, 15, -15, 16, -7);
    c.bezierCurveTo(8, -9, 3, -4, 4, 14);
    c.closePath();
    pen(k.h, LW, NK);
    line([-13, -12, -4, -17, 7, -16], 3.4, k.st, 0, 1);
    line([3, 6, 17, 6], 2.2, "#e8ecfa", LW * 1.5);
    line([4, 12, 16, 12, 17, 5], 2.2, "#e8ecfa", LW * 1.5);
    c.restore();
    arm(S1, 1);
    c.restore();
  }
  // an arrow that says which way, in a flat round of paper
  const way = (x, y, r, a, on, t) => {
    r *= on ? 1.24 : 0.94;
    oval(x, y + 4, r, r, NK, 0);
    oval(x, y, r, r, on ? GLD : "#ffffff", 3.4);
    if (t) return txt(t, x, y + 1, r * 0.9, INK);
    put(x, y, r, a, () => {
      line([-0.42, 0, 0.42, 0], 0.17, INK);
      line([0.08, -0.36, 0.44, 0, 0.08, 0.36], 0.17, INK);
    });
  };

  // a small figure that is drawn often: kept as a picture, one per id
  const stamp = (S, id, x, y, r, fn) => {
    const q = c.getTransform().a,
      k = id + "|" + Math.round(r) + "|" + q,
      A_ = (S.sp_ = S.sp_ || new Map());
    let v = A_.get(k);
    if (!v) {
      v = document.createElement("canvas");
      v.width = v.height = Math.ceil(r * 2 * q);
      const o = c;
      c = v.getContext("2d");
      c.scale(q, q);
      c.translate(r, r);
      fn();
      c = o;
      if (A_.size > 420) A_.clear();
      A_.set(k, v);
    }
    c.drawImage(v, x - r, y - r, r * 2, r * 2);
  };
  // a jersey on a hanger: x is its middle, y its collar
  const jersey = (x, y, w, h, col, trim, n, nc) => {
    poly(
      [
        x - w * 0.3,
        y,
        x + w * 0.3,
        y,
        x + w * 0.68,
        y + h * 0.05,
        x + w,
        y + h * 0.34,
        x + w * 0.7,
        y + h * 0.4,
        x + w * 0.65,
        y + h,
        x - w * 0.65,
        y + h,
        x - w * 0.7,
        y + h * 0.4,
        x - w,
        y + h * 0.34,
        x - w * 0.68,
        y + h * 0.05,
      ],
      col,
      1.6,
    );
    line([x - w * 0.3, y, x, y + h * 0.1, x + w * 0.3, y], w * 0.1, trim, 0.8, 1);
    if (n != null) txt(String(n), x, y + h * 0.52, w * 0.9, nc, "center", 850);
  };

  // a wide screen spreads things out, so the reach grows with it (1 on a phone)
  const room = (S, hw) => cl(Math.sqrt(hw / (171 * S.u)), 1, 1.5);

  /* ---------- registering a scene ---------- */
  const TIER = (q) => (q >= 0.85 ? 3 : q >= 0.6 ? 2 : q >= 0.35 ? 1 : 0),
    letter = (q) =>
      q >= 0.95 ? "A+" : q >= 0.88 ? "A" : q >= 0.78 ? "B+" : q >= 0.68 ? "B" : q >= 0.6 ? "C+" : q >= 0.48 ? "C" : q >= 0.35 ? "D" : "F",
    end = (S, q, w) => {
      if (S.q != null) return;
      S.q = cl(q, 0, 1);
      S.word = w[TIER(S.q)] || w.find(Boolean);
    },
    // harder the deeper into the season: 1 in week 1, 1.2 by the playoff
    deep = (S) => 1 + S.dep * 0.2,
    // a steady random number for bots, one per id
    nz = (S, id, sd) => {
      if (S.nb[id] == null) S.nb[id] = (R() + R() + R() + R() - 2) * 1.73;
      return S.nb[id] * sd;
    },
    slip = (S, id, p) => {
      if (S.nb["e" + id] == null) S.nb["e" + id] = R();
      return S.nb["e" + id] < p;
    };
  // games whose clue is an order, not a score: those speak up from the first second
  const CUE = "hide bus coin drum goat snor brk masc tkl goal shed senr pant".split(" ");
  function scn(k, m, M, camp) {
    const init = M.init,
      draw = M.draw,
      fit = (S) => (S.u = cl(Math.min(S.W / 390, S.H / 720), 0.5, 1.35) * (S.W > S.H * 1.25 ? BIG[k] || 1 : 1));
    Object.assign(M, {
      flat: 1,
      h: m.n,
      how: m.how,
      pc: m.pc && (/arrow|left|\bup\b/i.test(m.pc) && !/WASD/.test(m.pc) ? m.pc + " WASD works too." : m.pc),
      tap: M.tap || (() => {}),
      key: M.key || (() => {}),
      fin: M.fin || (() => 0.8),
      // the clue strip above the picture: what to do, then whatever the game has to say
      own: 1,
      tell: (S) => (S.phase === "ready" || !S.hint || (S.t < 2.2 && !CUE.includes(k)) ? (S.keys && m.pcgo) || m.go || "" : S.hint),
      init(S) {
        const o = opp();
        S.me = G.u;
        S.op = o;
        S.mk = [beast(G.u), beast(o)];
        S.mc = [coat(G.u), coat(o)];
        if (cr(S.mc[0][0], S.mc[1][0]) < 1.12) S.mc[1] = [S.mc[1][1], S.mc[1][0]];
        S.kt = [uni(G.u, 1), uni(o, 0)];
        S.dep = G.ph === "season" ? cl((G.w - 1) / 14, 0, 1) : 0.4;
        S.nt = [];
        S.pf = [];
        S.nb = {};
        S.hint = "";
        KEEP.clear();
        [
          ...SKN,
          ...SKN.flatMap((q) => [0.08, 0.26, 0.55, 0.58].map((k) => dk(q, k))),
          "#3d1f1a",
          "#8f5548",
          "#4a2a18",
          ...S.mc.flat(),
          ...S.kt.flatMap((k) => Object.values(k)),
          "#ffffff",
          "#17131c",
        ].forEach((q) => KEEP.add(q));
        fit(S);
        init.call(M, S);
      },
      draw(S, q) {
        c = q;
        fit(S);
        tu = S.u;
        fatk = M.toon ? 1 : 1.7;
        if (!M.toon) vivid(c, 1);
        c.save();
        draw.call(M, S);
        c.restore();
        vivid(c, 0);
        if (!M.toon) pops(S);
        puffs(S);
        notes(S);
      },
    });
    (camp ? CMP : PRE)[k] = m;
    ARCADE.add(k, M, { title: camp ? "Mini camp" : "Pregame" });
  }
  const opp = () => {
      const g = G.ph === "season" ? myGame() : null;
      return g ? (g.h === G.u ? g.a : g.h) : rivMap[G.u] ? rivMap[G.u][0] : (G.u + 9) % T.length;
    },
    // a real man on your roster at one of these positions, best first
    guyAt = (p, i = 0) => {
      const a = my()
        .r.filter((x) => p.includes(x.p) && !x.inj)
        .sort((x, y) => y.o - x.o);
      return a[i % Math.max(1, a.length)] || { n: "The new kid", i: 0, o: 60, p: p[0] };
    },
    // his own skin, brought up a little when it is so deep that a drawn face would be lost in it
    skn = (p) => {
      let k = typeof fskinOf === "function" && p.i ? [].concat(fskinOf(frace(p), fseed(p)))[0] : SKN[(p.i || 0) % 6];
      if (!/^#.{6}$/.test(k)) return k;
      for (let i = 0; i < 9 && lum(k) < 0.105; i++) k = mix(k, "#b9794f", 0.18);
      KEEP.add(k);
      [0.08, 0.26, 0.58].forEach((q) => KEEP.add(dk(k, q)));
      return k;
    };
  const HR = ["fade", "twist", "locs", "fade", "afro", "band", "bald", "flat", "fade", "braid"],
    // somebody in a crowd, the same one every time for the same number
    body = (i, o) => ({
      sk: SKN[Math.floor(hsh(i, 61) * 6.99)],
      hr: HR[Math.floor(hsh(i, 62) * 10)],
      w: 0.92 + hsh(i, 63) * 0.22,
      brd: hsh(i, 64) < 0.25 ? "stub" : "",
      ...o,
    });

  /* ==================== pregame ==================== */
  // ---- burgers for the line: six patties, each with its own clock
  scn(
    "grill",
    {
      n: "Feed the line",
      go: "Tap a burger when it steams",
      on: (x) => (x.home ? 1.5 : 1),
      how: "Tap a burger when it steams to flip it, and again to serve it. Too soon is raw, too late is charcoal.",
      win: { f: [["ry", 3, "h"]], room: 1 },
      ok: { f: [["ry", 1.5, "h"]] },
      tx: [
        "Two linemen ordered pizza to the locker room. It cost you $4K and some respect.",
        "They ate it. They did not say anything.",
        "Everybody is fed and nobody is sleepy. That is the whole art of it.",
        "{ol} had four and asked to run block before kickoff.",
      ],
      cost: { cash: -0.004 },
    },
    {
      init(S) {
        S.T = 18;
        S.need = lv(S, 7, 9, 10);
        S.good = S.bad = 0;
        S.nx = 0;
        S.p = [0, 1, 2, 3, 4, 5].map((i) => this.raw(S, i, i < 2 ? i * 0.7 - 1.1 : i * 0.55));
        S.men = [0, 1, 2, 3].map((i) => guyAt([4, 5], i));
      },
      raw(S, i, d = 0.35) {
        const n = S.nx++;
        return { t0: S.t + d, a: (1.5 + hsh(S.seed + n, 7) * 1.5) / deep(S), side: 0, n, w: lv(S, 1.35, 0.8, 0.64) };
      },
      cell(S, i) {
        const tall = S.W < S.H,
          n = tall ? 2 : 3,
          m = tall ? 3 : 2,
          w = Math.min(S.W - 40, (tall ? 350 : 660) * S.u) / n,
          y0 = S.H * (tall ? 0.45 : 0.44),
          h = (S.H - y0 - 86 * S.u) / m;
        return [S.W / 2 + ((i % n) - (n - 1) / 2) * w, y0 + 14 * S.u + (Math.floor(i / n) + 0.5) * h, Math.min(w, h * 1.35) * 0.36];
      },
      go(S, i) {
        const p = S.p[i];
        if (S.q != null || !p) return;
        const t = S.t - p.t0,
          [x, y] = this.cell(S, i);
        if (t < 0.12) return;
        if (t < p.a) {
          S.bad++;
          note(S, "Still raw", x, y, 0);
          sfx("cut");
          S.p[i] = this.raw(S, i, 0.7);
        } else if (t < p.a + p.w) {
          sfx("tick");
          if (p.side) {
            S.good++;
            note(S, "Served", x, y);
            S.p[i] = this.raw(S, i, 0.5);
          } else Object.assign(p, { side: 1, t0: S.t, a: p.a * 0.85, ft: S.ct });
        } else {
          S.p[i] = this.raw(S, i, 0.6);
        }
      },
      step(S) {
        if (S.q != null) return;
        S.hint = `${S.good} of ${S.need} plates`;
        S.p.forEach((p, i) => {
          if (!p.dead && S.t - p.t0 > p.a + p.w) {
            p.dead = 1;
            S.bad++;
            const [x, y] = this.cell(S, i);
            note(S, "Burnt", x, y, 0);
          }
        });
        if (S.good >= S.need || S.t > S.T)
          end(S, S.good >= S.need ? 0.8 + 0.2 * cl(((S.T - S.t) / S.T) * 4, 0, 1) - S.bad * 0.03 : (S.good / S.need) * 0.74 - S.bad * 0.03, [
            "Pizza it is",
            "Edible",
            "Fed and happy",
            "Best plate in the state",
          ]);
      },
      bar: (S) => ["Kickoff lunch", 1 - S.t / S.T],
      tap(S, X, Y) {
        for (let i = 0; i < 6; i++) {
          const [x, y, r] = this.cell(S, i);
          if (Math.hypot(X - x, (Y - y) * 1.2) < r * 1.35) return this.go(S, i);
        }
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * (W < H ? 0.45 : 0.44),
          wide = Math.min(W - 16, (W < H ? 374 : 700) * u);
        wall(S, "lot", () => {
          shade(0, H * 0.3, "#c5cdc9", "#e4dcc6");
          trees(H * 0.27, W, 60 * u, "#6fa65e", 3);
          // the stadium past the trees, then the lot
          poly([W * 0.58, H * 0.25, W * 0.62, H * 0.12, W * 1.05, H * 0.1, W * 1.05, H * 0.27], "#b9ad9a", 1.4);
          for (let i = 0; i < 12; i++) line([W * (0.635 + i * 0.035), H * 0.125, W * (0.61 + i * 0.038), H * 0.25], 1, "#8f8371");
          c.fillStyle = "#a59c8d";
          c.fillRect(0, H * 0.26, W, H);
          hatch(0, H * 0.26, W, H * 0.2, "rgba(60,48,34,.16)", 7);
          // tent
          const x = W * 0.24,
            tw = 230 * u;
          [-1, 1].forEach((d) => line([x + d * tw * 0.46, H * 0.12, x + d * tw * 0.46, H * 0.42], 3.5 * u, "#d8d2c4", 1.4));
          poly([x - tw * 0.52, H * 0.13, x - tw * 0.12, H * 0.045, x + tw * 0.12, H * 0.045, x + tw * 0.52, H * 0.13], S.mc[0][0], 1.6);
          poly([x + tw * 0.1, H * 0.13, x + tw * 0.05, H * 0.045, x + tw * 0.12, H * 0.045, x + tw * 0.52, H * 0.13], dk(S.mc[0][0]), 0);
          for (let i = 0; i < 8; i++)
            poly(
              [x - tw * 0.52 + i * tw * 0.13, H * 0.13, x - tw * 0.52 + (i + 1) * tw * 0.13, H * 0.13, x - tw * 0.455 + i * tw * 0.13, H * 0.155],
              i % 2 ? S.mc[0][1] : S.mc[0][0],
              1,
            );
        });
        // four linemen, waiting
        const n = W < H ? 4 : 6;
        for (let i = 0; i < n; i++) {
          const m = S.men[i % 4],
            hun = (S.good + i) % 4 === 0,
            x = W / 2 + (i - (n - 1) / 2) * Math.min(92 * u, W / n);
          guy(x, gy + 44 * u, (205 + hsh(i, 8) * 16) * u, {
            ...body(m.i || i, { sk: skn(m) }),
            w: 1.5,
            fat: 1,
            top: "jersey",
            sh: pr(S.kt[0].j),
            nc: S.kt[0].num,
            num: 60 + ((m.i || i) % 20),
            nolegs: 1,
            ns: 1,
            hands: [
              [-9, -44],
              [9, -44],
            ],
            look: Math.sin(S.ct * 0.7 + i) > 0 ? 0.6 : -0.4,
            mo: hun ? 0.6 : -0.2,
            tilt: S.calm ? 0 : Math.sin(S.ct + i * 2) * 0.04,
            held: () => (
              oval(0, -43, 12, 3.4, "#e9e3d4", 1.1),
              i < S.good % 5 && (oval(0, -46, 6, 3, "#b98a4e", 1), line([-6, -45, 6, -45], 1.6, "#5a3523"))
            ),
          });
        }
        // the grill
        c.drawImage(
          back(
            S,
            "grl" + gy,
            () => {
              const x = W / 2 - wide / 2;
              box(x, gy, wide, H - gy + 10, "#3a3836", 2, 10 * u);
              box(x + 10 * u, gy + 12 * u, wide - 20 * u, H - gy - 30 * u, "#1f1c1a", 1.4, 6 * u);
              for (let i = 0; i < 70; i++) {
                const q = hsh(i, 31);
                oval(
                  x + 20 * u + q * (wide - 40 * u),
                  gy + 20 * u + hsh(i, 32) * (H - gy - 60 * u),
                  (5 + q * 9) * u,
                  (3 + q * 5) * u,
                  i % 3 ? "#54281a" : "#8f4526",
                  0,
                );
              }
              for (let y = gy + 22 * u; y < H - 24 * u; y += 13 * u) line([x + 14 * u, y, x + wide - 14 * u, y], 2.6 * u, "#77716a", 1);
              box(x, gy - 9 * u, wide, 13 * u, "#4b4845", 1.6, 5 * u);
            },
            W,
            H,
            1,
          ),
          0,
          0,
          W,
          H,
        );
        S.p.forEach((p, i) => {
          const [x, y, r] = this.cell(S, i),
            t = S.t - p.t0;
          if (t < 0) return;
          const k = cl(t / p.a, 0, 1),
            rdy = t >= p.a && !p.dead,
            top = p.dead ? "#241d1a" : p.side ? "#6d4129" : mix("#a9655a", "#8d5a44", Math.round(k * 6) / 6),
            rim = p.dead ? "#161210" : mix("#a9655a", "#4c2c1d", Math.round(k * 8) / 8),
            jump = p.ft && S.ct - p.ft < 0.24 ? Math.sin(((S.ct - p.ft) / 0.24) * Math.PI) : 0,
            Y = y - jump * r * 0.9;
          if (jump) oval(x, y + 4, r * 0.9, r * 0.5, "rgba(0,0,0,.4)", 0);
          oval(x, Y + r * 0.14, r, r * 0.68, rim, 2);
          oval(x, Y, r * 0.97, r * 0.62 * (1 - jump * 0.8), top, 0);
          if (p.side || p.dead)
            for (let j = -2; j < 3; j++)
              line([x + j * r * 0.32 - r * 0.12, Y - r * 0.36, x + j * r * 0.32 + r * 0.1, Y + r * 0.36], r * 0.07, "#2a1912");
          else
            for (let j = 0; j < 7; j++)
              oval(x + (hsh(p.n * 9 + j, 3) - 0.5) * r * 1.4, Y + (hsh(p.n * 9 + j, 4) - 0.5) * r * 0.7, r * 0.05, r * 0.035, "#c98c7c", 0);
          if (rdy) {
            // steam says now
            for (let j = 0; j < 3; j++) {
              const q = ((S.calm ? 0.5 : S.ct * 0.9) + j / 3) % 1;
              c.globalAlpha = 0.75 * (1 - q);
              line(
                [
                  x + (j - 1) * r * 0.5,
                  Y - r * 0.2 - q * r * 0.9,
                  x + (j - 1) * r * 0.5 + r * 0.14,
                  Y - r * 0.5 - q * r * 0.9,
                  x + (j - 1) * r * 0.5 - r * 0.06,
                  Y - r * 0.8 - q * r * 0.9,
                ],
                r * 0.13,
                "#f3ead8",
                0,
                1,
              );
            }
            c.globalAlpha = 1;
            c.beginPath();
            c.ellipse(x, Y + r * 0.06, r * 1.13, r * 0.82, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - (t - p.a) / p.w));
            c.lineWidth = 3.4;
            c.strokeStyle = "#e8c46a";
            c.stroke();
          }
          if (p.dead && R() < 0.2) puff(S, x, Y - r * 0.4, 1, "#6d655c", 24, 6);
        });
      },
      bot(S, p) {
        for (let i = 0; i < 6; i++) {
          const q = S.p[i],
            id = "g" + q.n + q.side,
            t = S.t - q.t0;
          if (q.bt === undefined) q.bt = 0;
          if (q.dead && t > q.a + q.w + 0.4 + p.rt) return this.hit(S, i);
          if (!q.dead && t > q.a + p.rt + Math.abs(nz(S, id, p.sd * 3)) - (slip(S, id, p.er) ? 0.9 : 0) && !(S.bz > S.t)) {
            S.bz = S.t + p.rt * 0.6;
            return this.hit(S, i);
          }
        }
      },
      hit(S, i) {
        const [x, y] = this.cell(S, i);
        return { x, y, k: String(i + 1) };
      },
    },
  );

  // ---- one chest, one enormous letter, one thumb
  scn(
    "paint",
    {
      n: "Paint the front row",
      go: "Rub the letter until it is solid",
      on: (x) => (x.home ? 2 : 0),
      how: "Each fan gets one letter. Rub your finger over the white letter on his chest until it is solid.",
      pc: "Each fan gets one letter. Hold the mouse button and rub the white letter on his chest until it is solid.",
      win: { fans: 3, mo: 10 },
      ok: { fans: 2 },
      tx: [
        "On television it spells something close to a cough. Your fans will hear about it, down 1.",
        "You can read it if you already know where you are.",
        "Spelled right, shirts off, 41 degrees. That is love.",
        "The broadcast opened on them. Their moms called. All of them.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        const t = T[S.me],
          fit = (a) => a.map((w) => w.toUpperCase().replace(/[^A-Z]/g, "")).filter((w) => w.length > 2 && w.length < 8);
        S.wd_ = fit([t.n])[0] || fit([t.k])[0] || fit(t.k.split(" "))[0] || t.a.toUpperCase().replace(/[^A-Z]/g, "");
        S.i = 0;
        S.T = S.wd_.length * lv(S, 4.4, 3.4, 2.8) + 2;
        S.slop = S.rub = 0;
        S.kd = [0, 0];
        S.b_ = null;
        S.fc_ = [];
        // the paint has to show on white
        const [A, B] = S.mc[0];
        S.col = cr(A, "#ffffff") > 2.4 ? A : cr(B, "#ffffff") > 2.4 ? B : "#17131c";
        S.dun = -9;
        this.cut(S);
      },
      // where the letter goes: as big as the chest allows
      box_: (S) => ({ x: S.W / 2, y: S.H * 0.68, w: Math.min(S.W * 0.74, 330 * S.u, S.H * 0.62), h: S.H * 0.5 }),
      cut(S) {
        const b = this.box_(S),
          l = S.wd_[S.i];
        S.cel = [];
        S.need = 0;
        S.sl_ = S.t;
        S.mk_ = null;
        S.bk_ = [S.W, S.H].join();
        if (typeof document === "undefined") {
          for (let i = 0; i < 40; i++) S.cel.push({ x: b.x + (i % 2 ? 60 : -60) * S.u, y: b.y - b.h * 0.4 + (i >> 1) * b.h * 0.04, on: 0 });
          return;
        }
        const v = document.createElement("canvas"),
          q = S.dpr || 1;
        v.width = Math.ceil(b.w * q);
        v.height = Math.ceil(b.h * q);
        const g = v.getContext("2d", { willReadFrequently: true });
        g.scale(q, q);
        g.font = tf(200);
        const m = g.measureText(l),
          tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
          th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
          k = Math.min((b.w - 34 * S.u) / tw, (b.h - 30 * S.u) / th),
          kx = Math.min((b.w - 34 * S.u) / tw, k * 1.25);
        g.translate(b.w / 2, b.h / 2);
        g.scale(kx, k);
        S.lt_ = {
          l,
          kx,
          k,
          x: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
          y: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
        };
        g.fillStyle = "#fff";
        g.fillText(l, S.lt_.x, S.lt_.y);
        const d = g.getImageData(0, 0, v.width, v.height).data,
          st = 13 * S.u;
        for (let y = st / 2; y < b.h; y += st)
          for (let x = st / 2; x < b.w; x += st)
            if (d[(Math.floor(y * q) * v.width + Math.floor(x * q)) * 4 + 3] > 128) S.cel.push({ x: b.x - b.w / 2 + x, y: b.y - b.h / 2 + y, on: 0 });
        g.setTransform(q, 0, 0, q, 0, 0);
        g.globalCompositeOperation = "source-atop";
        S.mk_ = v;
        S.mg = g;
      },
      R_: (S) => 68 * S.u,
      // everything between the last point and this one gets wet
      wet(S, X, Y) {
        if (S.q != null || S.i >= S.wd_.length) return;
        const r = this.R_(S),
          o = S.b_ || [X, Y],
          b = this.box_(S),
          n = Math.max(1, Math.ceil(Math.hypot(X - o[0], Y - o[1]) / (r * 0.5)));
        for (let j = 1; j <= n; j++) {
          const x = o[0] + ((X - o[0]) * j) / n,
            y = o[1] + ((Y - o[1]) * j) / n;
          let any = 0;
          S.cel.forEach((q) => {
            const d = Math.hypot(q.x - x, q.y - y);
            if (d < r + 8 * S.u) any = 1;
            if (d < r && !q.on) q.on = 1;
          });
          S.rub++;
          if (!any) S.slop++;
          if (S.mg) {
            S.mg.fillStyle = S.col;
            S.mg.beginPath();
            S.mg.arc(x - b.x + b.w / 2, y - b.y + b.h / 2, r, 0, TAU);
            S.mg.fill();
          }
        }
        S.b_ = [X, Y];
        S.done_ = S.cel.filter((q) => q.on).length / Math.max(1, S.cel.length);
        if (S.done_ >= 0.8) {
          S.i++;
          S.dun = S.ct;
          S.done_ = 0;
          sfx("tick");
          puff(S, b.x, b.y, 14, S.col, 260, 9, 500);
          if (S.i >= S.wd_.length) {
            if (S.mg) (S.mg.fillRect(0, 0, 999, 999), 0);
            end(S, 0.68 + 0.36 * cl(((S.T - S.t) / S.T) * 2.6, 0, 1) - Math.min(0.08, (S.slop / Math.max(1, S.rub)) * 0.2), [
              "",
              "",
              "Front row ready",
              "Made the broadcast",
            ]);
          } else this.cut(S);
        }
      },
      step(S, dt) {
        if (S.q != null) return;
        if (S.bk_ !== [S.W, S.H].join()) this.cut(S);
        if (S.kd[0] || S.kd[1]) {
          const b = this.box_(S),
            o = S.b_ || [b.x - b.w * 0.36, b.y - b.h * 0.4],
            v = 560 * S.u * dt;
          this.wet(S, cl(o[0] + S.kd[0] * v, b.x - b.w / 2, b.x + b.w / 2), cl(o[1] + S.kd[1] * v, b.y - b.h / 2, b.y + b.h / 2));
        }
        if (S.t > S.T) end(S, 0.58 * ((S.i + (S.done_ || 0)) / S.wd_.length), ["Spells trouble", "Close enough", "", ""]);
      },
      bar: (S) => ["Doors open", 1 - S.t / S.T],
      tap(S, X, Y) {
        S.b_ = null;
        this.wet(S, X, Y);
      },
      drag(S, X, Y) {
        this.wet(S, X, Y);
      },
      up(S) {
        S.b_ = null;
      },
      // the letter itself: ink edge, white tape, wet paint
      glyph(S) {
        const b = this.box_(S),
          g = S.lt_;
        if (!g || !S.mk_) return;
        c.save();
        c.translate(b.x, b.y);
        c.scale(g.kx, g.k);
        c.font = tf(200);
        c.textAlign = "left";
        c.textBaseline = "alphabetic";
        c.lineJoin = "round";
        c.strokeStyle = NK;
        c.lineWidth = (24 * S.u) / g.k;
        c.strokeText(g.l, g.x, g.y);
        c.restore();
        c.drawImage(S.mk_, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          [A, B] = S.mc[0],
          n = S.wd_.length,
          i = Math.min(S.i, n - 1),
          won = S.q != null && S.q >= 0.6;
        tu = u;
        flat(S, "pnt", () => {
          c.fillStyle = "#38b6ff";
          c.fillRect(0, 0, W, H);
          for (let r = 0; r < 7; r++)
            for (let x = -20 * u + (r % 2) * 22 * u, k = 0; x < W + 20 * u; x += 44 * u, k++) {
              const y = H * 0.2 + r * 50 * u;
              blob(
                [x - 18 * u, y + 44 * u, x - 15 * u, y + 15 * u, x + 15 * u, y + 15 * u, x + 18 * u, y + 44 * u],
                [A, B, "#ffffff"][k % 3],
                2.8 * u,
              );
              pip(x, y, 14 * u, k + r * 50, [A, B, "#ffffff"][k % 3], 0);
            }
          c.fillStyle = "rgba(56,120,220,.35)";
          c.fillRect(0, 0, W, H);
        });
        // the man himself, straight out of a cold parking lot
        const sk = SKN[(i * 5 + 1) % 6],
          in_ = S.calm ? 1 : cl((S.ct - S.dun) / 0.16, 0, 1),
          b = this.box_(S),
          sw = Math.min(W * 0.49, 215 * u),
          tick = S.hold != null && S.b_ && !S.calm ? Math.sin(S.ct * 30) * 2 * u : 0,
          hop = won && !S.calm ? -Math.abs(Math.sin(S.ct * 11)) * 14 * u : 0;
        c.save();
        c.translate((1 - in_) * W * 0.5 + tick, hop);
        [-1, 1].forEach((d) => line([X + d * sw * 0.86, H * 0.46, X + d * sw * 1.12, H * 0.72, X + d * sw * 1.02, H + 30], 62 * u, sk, 8 * u, 1));
        c.beginPath();
        c.moveTo(X - sw * 0.36, H * 0.375);
        c.bezierCurveTo(X - sw * 1.1, H * 0.385, X - sw * 1.12, H * 0.6, X - sw * 0.96, H + 30);
        c.lineTo(X + sw * 0.96, H + 30);
        c.bezierCurveTo(X + sw * 1.12, H * 0.6, X + sw * 1.1, H * 0.385, X + sw * 0.36, H * 0.375);
        c.closePath();
        pen(sk, 4 * u, NK);
        tface(X, H * 0.27, Math.min(56 * u, H * 0.088), {
          sk,
          hr: [...HR2, "bean"][(i * 3 + 1) % 7],
          hat: A,
          brd: ["", "goat", "stache", ""][i % 4],
          look: [0, 1],
          eye: won ? "joy" : S.b_ && S.rub % 40 < 20 ? "wide" : 0,
          mo: won ? "grin" : S.b_ ? "teeth" : "smile",
          br: S.b_ ? -0.8 : 0,
        });
        this.glyph(S);
        c.restore();
        // the word along the top, with the one you are on lit up
        const lw = Math.min((W - 20 * u) / n, 54 * u),
          ty = 34 * u;
        [...S.wd_].forEach((l, j) => {
          const x = X + (j - (n - 1) / 2) * lw,
            cur = j === S.i,
            s = cur ? 1.16 : 1;
          if (cur) box(x - (lw * s) / 2, ty - 28 * u, lw * s, 56 * u, GLD, 4 * u, 8 * u);
          else box(x - lw / 2 + 3 * u, ty - 22 * u, lw - 6 * u, 44 * u, j < S.i ? S.col : "#ffffff", 3 * u, 7 * u);
          slab(
            l,
            x,
            ty + 2 * u,
            Math.min(34 * u, lw * 0.8) * s,
            cur ? NK : j < S.i ? (inky(S.col) || cr(S.col, "#ffffff") > 2.4 ? "#ffffff" : NK) : "#a39bb8",
            0,
          );
        });
        if (S.q != null) return;
        // a hand shows the move until yours turns up
        if (!S.rub) {
          const t = S.calm ? 0.35 : (S.ct * 0.62) % 1,
            z = t * 5,
            k = Math.floor(z),
            f = z - k,
            x = b.x + (k % 2 ? 1 - 2 * f : 2 * f - 1) * b.w * 0.27,
            y = b.y - b.h * 0.34 + t * b.h * 0.68;
          c.globalAlpha = 0.9;
          const pts = [];
          for (let j = 0; j <= 5; j++) pts.push(b.x + (j % 2 ? 1 : -1) * b.w * 0.27, b.y - b.h * 0.34 + (j / 5) * b.h * 0.68);
          c.setLineDash([2, 15 * u]);
          c.lineCap = "round";
          c.beginPath();
          for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
          c.lineWidth = 8 * u;
          c.strokeStyle = RED;
          c.stroke();
          c.setLineDash([]);
          c.globalAlpha = 1;
          put(x, y, 1.25 * u, -0.25, () => {
            blob([-9, 2, -8, -10, 0, -16, 8, -10, 9, 24, 24, 26, 32, 40, 28, 70, -4, 74, -20, 52, -24, 34, -10, 38], "#ffffff", 4);
          });
        } else if (S.b_) {
          const [x, y] = S.b_;
          c.beginPath();
          c.arc(x, y, this.R_(S), 0, TAU);
          c.lineWidth = 5 * u;
          c.strokeStyle = GLD;
          c.stroke();
        }
      },
      bot(S, p) {
        if (S.t < p.rt || S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.03;
        if (S.bi !== S.i) {
          S.bi = S.i;
          S.bz = S.t + p.rt * 0.8;
          return;
        }
        const o = S.b_ || [S.W / 2, S.H * 0.4],
          L = S.cel.filter((q) => !q.on).sort((a, b) => Math.hypot(a.x - o[0], a.y - o[1]) - Math.hypot(b.x - o[0], b.y - o[1]));
        if (!L[0]) return;
        const v = (30 - p.sd * 170) * S.u,
          dx = L[0].x - o[0],
          dy = L[0].y - o[1],
          d = Math.hypot(dx, dy) || 1,
          k = Math.min(1, v / d);
        return {
          x: o[0] + dx * k + (R() - 0.5) * p.sd * 200,
          y: o[1] + dy * k + (R() - 0.5) * p.sd * 200,
          hold: 1,
          kh: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : dy < 0 ? "ArrowUp" : "ArrowDown",
        };
      },
    },
  );

  // ---- through the marching band with the kicking tee
  scn(
    "band",
    {
      n: "Wrong side of the band",
      go: "Tap above you to step up",
      on: (x) => (x.home ? 1.6 : 1),
      how: "You forgot the kicking tee. Tap above you to step up, or beside you to step over. Do not touch the band.",
      pc: "Get the kicking tee up to the kicker. If it is the wrong one, go back for the other. Do not touch the band. They all turn around on the whistle.",
      pcgo: "Arrows or WASD step",
      win: { f: [["px", 3, "h"]], mo: 6 },
      ok: { f: [["px", 1.5, "h"]] },
      tx: [
        "The sousaphone section filed a complaint. It was well written. Fans down 1.",
        "You got there with a cymbal print on your shoulder.",
        "Tee delivered. The drum major gave you half a nod.",
        "Not one wrong step. The band director asked if you play anything.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        S.r = 0;
        S.x = 0;
        S.hits = 0;
        S.T = S.keys ? 30 : 15;
        S.stun = 0;
        S.rows = [];
        S.bk = 0; // on a computer: 1 while he goes back for the other tee
        S.tn = S.keys ? 2.4 : 1e9; // when the band turns around
        const k = lv(S, 0.8, 1, 1.18) * deep(S) * (S.W > S.H * 1.25 ? 1.3 : 1) * (S.keys ? 0.65 : 1);
        S.nr = S.W > S.H * 1.25 ? 5 : 8; // rows to cross: fewer and bigger people on a wide screen
        for (let r = 1; r < S.nr; r++)
          S.rows.push({
            d: (r + (S.seed % 2)) % 2 ? 1 : -1,
            v: (58 + hsh(S.seed, r) * 44) * k,
            g: (118 + hsh(S.seed, r + 20) * 44) * (S.keys ? 0.9 : 1),
            o: hsh(S.seed, r + 40) * 200,
            k: (r + S.seed) % 5,
          });
      },
      gy: (S, r) => (S.nr < 8 ? S.H * 0.92 - (r * S.H * 0.68) / S.nr : S.H - 104 * S.u - r * ((S.H - 254 * S.u) / 8)),
      // the nearest band member in row r at x, in units
      near(S, r, x) {
        const L = S.rows[r - 1];
        if (!L) return 999;
        const p = x - L.o - L.d * L.v * S.t,
          m = ((p % L.g) + L.g) % L.g;
        return Math.min(m, L.g - m);
      },
      go(S, dx, dr) {
        if (S.q != null || S.stun > S.t || S.mv > S.t) return;
        S.mv = S.t + 0.13;
        S.gr = 0;
        S.px = S.x;
        S.pr_ = S.r;
        S.mt = S.ct;
        const w = S.W / S.u / 2 - 26;
        S.x = cl(S.x + dx * 46, -w, w);
        S.r = cl(S.r + dr, 0, S.nr);
        sfx("cut");
      },
      step(S) {
        if (S.q != null) return;
        S.hint = S.keys ? (S.tn - S.t < 0.9 ? "Whistle. They are turning" : S.bk ? "Wrong tee. Go back for the other one" : "") : "";
        if (S.t > S.tn) {
          S.rows.forEach((L) => ((L.o += 2 * L.d * L.v * S.t), (L.d = -L.d)));
          S.tn = S.t + 2.4;
          S.wh = 0;
        } else if (S.tn - S.t < 0.9 && !S.wh) {
          S.wh = 1;
          sfx("tick");
        }
        if (S.stun < S.t && !(S.gr > S.t) && S.r > 0 && S.r < S.nr && this.near(S, S.r, S.x) < 25) {
          S.hits++;
          S.stun = S.t + 0.55;
          if (S.keys) S.gr = S.t + 1.9; // on a computer they let him find his feet, until he steps
          note(S, ["That was a clarinet", "Trombone", "Excuse me", "Sorry, sorry"][S.hits % 4], S.W / 2 + S.x * S.u, this.gy(S, S.r) - 90 * S.u, 0);
          S.shake = 0.15;
          sfx("hit");
          S.px = S.x;
          S.pr_ = S.r;
          S.mt = S.ct;
          S.r += S.bk ? 1 : -1;
        }
        if (S.keys && !S.bk && !S.t1 && S.r >= S.nr) {
          S.bk = 1;
          S.t1 = S.t;
          note(S, "Wrong tee", S.W / 2, this.gy(S, S.nr) + 40 * S.u, 0);
          sfx("tick");
        } else if (S.bk && S.r < 1) {
          S.bk = 0;
          note(S, "That one", S.W / 2, this.gy(S, 0) - 150 * S.u, 1);
          sfx("tick");
        }
        if (S.r >= S.nr && !S.bk)
          end(S, 1 - S.hits * (S.keys ? 0.14 : 0.12) - Math.max(0, S.t - (S.keys ? 15 : 6.5)) * (S.keys ? 0.0125 : 0.035), [
            "Lost in the brass",
            "Bruised, but there",
            "Tee delivered",
            "Not a wrong step",
          ]);
        else if (S.t > S.T) end(S, (S.t1 ? 1 : S.r / S.nr) * 0.5, ["Lost in the brass", "Still out there", "", ""]);
      },
      bar: (S) => ["Kickoff", 1 - S.t / S.T],
      tap(S, X, Y) {
        const x = S.W / 2 + S.x * S.u,
          y = this.gy(S, S.r) - 30 * S.u;
        if (Y > y - 40 * S.u && Math.abs(X - x) > 46 * S.u) this.go(S, X < x ? -1 : 1, 0);
        else if (Y > y + 80 * S.u) this.go(S, 0, -1);
        else this.go(S, 0, 1);
      },
      key(S, k) {
        const m = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
        if (m) this.go(S, ...m);
      },
      tune(k, x, y, w) {
        // what he carries: trumpet, drum, sousaphone, flute, cymbals
        if (k === 0) (line([5, -76, 19, -78], 2, "#c9a548", 1), poly([19, -81, 24, -84, 24, -72, 19, -75], "#c9a548", 1));
        if (k === 1) (box(-13, -62, 26, 15, "#e9e2d1", 1.2, 2), box(-13, -62, 26, 3, "#b03a2e", 0), line([-7, -66, 2, -61], 1.4, "#8a6a42"));
        if (k === 2)
          (c.beginPath(),
            c.ellipse(0, -66, 15, 19, 0.3, 0, TAU),
            (c.lineWidth = 5),
            (c.strokeStyle = INK),
            c.stroke(),
            (c.lineWidth = 3.2),
            (c.strokeStyle = "#c9a548"),
            c.stroke(),
            oval(9, -108, 11, 9, "#d8b85e", 1.2),
            oval(9, -108, 6, 5, "#8f7430", 0));
        if (k === 3) line([3, -80, 20, -79], 1.6, "#c4c8cc", 0.8);
        if (k === 4) [-1, 1].forEach((d) => oval(d * 8, -68, 3, 9, "#d8b85e", 1.1));
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          fy = this.gy(S, S.nr);
        wall(S, "fld", () => {
          lawn(0, 0, W, H, 9);
          c.fillStyle = "#e6dfcf";
          c.fillRect(0, this.gy(S, 0) + 12 * u, W, 5 * u);
          c.fillRect(0, fy + 12 * u, W, 5 * u);
          for (let i = -6; i < 7; i++) {
            const x = W / 2 + i * 130 * u;
            c.fillStyle = "rgba(230,223,207,.55)";
            c.fillRect(x, fy + 14 * u, 2.4 * u, this.gy(S, 0) - fy);
            for (let y = fy + 50 * u; y < this.gy(S, 0); y += 24 * u) c.fillRect(x + 62 * u, y, 8 * u, 2);
          }
          [10, 20, 30, 40, 50].forEach((n, i) =>
            [-1, 1].forEach((d) =>
              slab(String(n), W / 2 + d * (W * 0.5 - 36 * u), this.gy(S, 0) - ((this.gy(S, 0) - fy) * (i + 0.5)) / 5, 32 * u, "#fff", NK, -d * 0.0),
            ),
          );
          c.fillStyle = "#6a4cd8";
          c.fillRect(0, 0, W, fy - 40 * u);
          crowd(0, -4, W, fy - 60 * u, [A, B, A], 19 * u);
          c.fillStyle = dk(A, 0.1);
          c.fillRect(0, fy - 52 * u, W, 16 * u);
          hatch(0, this.gy(S, 0) + 17 * u, W, 120 * u, "rgba(30,40,20,.2)", 6);
        });
        // the kicker, waiting on you
        for (let i = -2; i < 3; i++)
          man(c, W / 2 + (i * 62 + 8) * u, fy + 10 * u, 74 * u, {
            k: S.kt[0],
            n: i ? 30 + i * 7 : 96,
            sk: SKN[(i + 4) % 7],
            p: i ? "stand" : "cheer",
            a: S.ct * 5,
            ns: 0,
            bd: 0.2,
          });
        for (let r = S.nr - 1; r >= 0; r--) {
          const y = this.gy(S, r);
          if (S.r === r || (S.r === S.nr && r === S.nr - 1)) {
            const k = cl((S.ct - (S.mt || -9)) / 0.13, 0, 1),
              px = S.px == null ? S.x : S.px + (S.x - S.px) * k,
              y0 = S.pr_ == null ? this.gy(S, S.r) : this.gy(S, S.pr_ + (S.r - S.pr_) * k);
            if (S.gr > S.t) c.globalAlpha = S.calm || Math.sin(S.ct * 24) > 0 ? 0.55 : 1;
            guy(W / 2 + px * u, y0, 92 * u, {
              back: 1,
              sk: SKN[0],
              hr: "cap",
              hat: "#f0402c",
              top: "polo",
              sh: "#ffffff",
              pt: "#2f6bff",
              ...walk(k < 1 ? S.ct * 26 : 0, k < 1 ? 1 : 0),
              rot: S.stun > S.t && !S.calm ? Math.sin(S.ct * 30) * 0.07 : 0,
              hands: [
                [-12, -52],
                [15, -90],
              ],
              held: () => poly([11, -96, 19, -96, 21, -91, 9, -91], "#c9772c", 1),
            });
            c.globalAlpha = 1;
          }
          const L = S.rows[r - 1];
          if (!L) continue;
          const n = Math.ceil(W / u / L.g) + 2,
            of_ = (((L.o + L.d * L.v * S.t) % L.g) + L.g) % L.g;
          for (let i = 0; i < n; i++) {
            const x = (Math.floor(-W / u / 2 / L.g) + i) * L.g + of_,
              id = r;
            const m_ = ((Math.round((x - of_) / L.g) % 5) + 5) % 5,
              ph_ = ((Math.round(((S.ct * 7 + m_ * 1.7) / TAU) * 10) % 10) + 10) % 10;
            stamp(S, [r, m_, ph_].join(), W / 2 + x * u, y - 44 * u, 66 * u, () =>
              guy(0, 44 * u, 84 * u, {
                sk: SKN[(r * 3 + m_) % 7],
                hr: "shako",
                hat: A,
                pl: B,
                top: "band",
                sh: A,
                pt: B === "#ece4d2" ? "#e6dfd0" : dk(B, 0.05),
                flip: L.d < 0,
                ...walk((ph_ * TAU) / 10, 0.8),
                hands:
                  L.k === 0 || L.k === 3
                    ? [
                        [4, -76],
                        [8, -77],
                      ]
                    : L.k === 4
                      ? [
                          [-8, -68],
                          [8, -68],
                        ]
                      : [
                          [-9, -62],
                          [9, -62],
                        ],
                held: () => this.tune(L.k),
              }),
            );
          }
        }
        // which one is you, in a field full of yellow
        if (S.q == null) {
          const k = cl((S.ct - (S.mt || -9)) / 0.13, 0, 1),
            x = W / 2 + (S.px == null ? S.x : S.px + (S.x - S.px) * k) * u,
            y = S.pr_ == null ? this.gy(S, S.r) : this.gy(S, S.pr_ + (S.r - S.pr_) * k),
            b = S.calm ? 0 : Math.sin(S.ct * 8) * 4 * u;
          poly([x - 15 * u, y - 122 * u + b, x + 15 * u, y - 122 * u + b, x, y - 101 * u + b], GLD, 4 * u);
          slab("YOU", x, y - 137 * u + b, 24 * u, "#ffffff");
          if (!S.r)
            (way(x, y - 190 * u, 23 * u, -Math.PI / 2, 1),
              way(x - 88 * u, y - 38 * u, 21 * u, Math.PI, 0),
              way(x + 88 * u, y - 38 * u, 21 * u, 0, 0));
          if (S.bk) (slab("THE OTHER TEE", W / 2, this.gy(S, 0) + 26 * u, 24 * u, GLD), way(x, y + 26 * u, 20 * u, Math.PI / 2, 1));
          else slab("BRING IT HERE", W / 2, fy - 88 * u, 24 * u, GLD);
          if (S.tn - S.t < 0.9)
            [0.2, 0.8].forEach((q) => slab("ABOUT FACE", W * q, this.gy(S, 0) + 22 * u, (S.calm ? 34 : 32 + Math.sin(S.ct * 20) * 3) * u, "#ffffff"));
        }
      },
      bot(S, p) {
        if (S.stun > S.t || S.t < (S.bz || 0)) return;
        if (!S.r && S.t < p.rt) return;
        if (S.keys) {
          // how long each spot stays free, as well as this player can judge it
          const sees = !slip(S, "wh" + S.tn.toFixed(1), p.er * 3),
            free = (r, x) => {
              const L = S.rows[r - 1];
              if (!L) return 9;
              let d = 0.05;
              for (; d < 1.2; d += 0.05) {
                const over = S.t + d - S.tn,
                  q = x - L.o - L.d * L.v * (S.t + d - (over > 0 && sees ? 2 * over : 0)),
                  m = ((q % L.g) + L.g) % L.g;
                if (Math.min(m, L.g - m) < 28) break;
              }
              return d + nz(S, [r, x, Math.floor(S.t * 2.5)].join(), p.sd * 3.5);
            },
            up = S.bk ? -1 : 1,
            w = S.W / S.u / 2 - 26,
            now = S.gr > S.t ? 9 : free(S.r, S.x),
            go = (k) => ((S.bz = S.t + 0.15 + p.rt * 0.4), { k });
          if (free(S.r + up, S.x) > 0.54 - p.er * 0.8) return go(up > 0 ? "ArrowUp" : "ArrowDown");
          if (now > 0.35) return;
          const o = [
            [free(S.r, cl(S.x - 46, -w, w)), "ArrowLeft"],
            [free(S.r, cl(S.x + 46, -w, w)), "ArrowRight"],
            [free(S.r - up, S.x) - 0.2, up > 0 ? "ArrowDown" : "ArrowUp"],
            [free(S.r + up, S.x), up > 0 ? "ArrowUp" : "ArrowDown"],
          ].sort((a, b) => b[0] - a[0])[0];
          return o[0] > now ? go(o[1]) : null;
        }
        const r = S.r + 1,
          safe = (rr, x, dt) => {
            const L = S.rows[rr - 1];
            if (!L) return 1;
            const t0 = S.t,
              f = (d) => {
                const q = x - L.o - L.d * L.v * (t0 + d),
                  m = ((q % L.g) + L.g) % L.g;
                return Math.min(m, L.g - m);
              };
            return f(0) > 27 && f(dt / 2) > 27 && f(dt) > 27;
          },
          bad = slip(S, "b" + Math.floor(S.t * 3), p.er);
        const hop = { x: S.W / 2 + S.x * S.u, y: this.gy(S, S.r) - 90 * S.u, k: "ArrowUp" };
        if (bad || safe(r, S.x, 0.42 - p.er * 0.8)) {
          S.bz = S.t + 0.2 + p.rt * 0.5;
          return hop;
        }
        if (S.r && !safe(S.r, S.x, 0.3)) {
          S.bz = S.t + 0.16 + p.rt * 0.5;
          const d = safe(S.r, S.x + 46, 0.3) ? 1 : -1;
          return { x: S.W / 2 + (S.x + d * 80) * S.u, y: this.gy(S, S.r) - 20 * S.u, k: d > 0 ? "ArrowRight" : "ArrowLeft" };
        }
      },
    },
  );

  // ---- the equipment truck: stack what it hands you
  // eight things, and something is the matter with all but the first: how it hangs and how it lands is in sw, drop and step
  const CRATES = [
    ["GAME BALLS", 156, 48, "#ff8a2a", "Easy one"],
    ["ICE", 138, 46, "#5fd0ff", "Ice slides"],
    ["ONE CAT", 126, 46, "#b04be0", "The cat is driving"],
    ["BALLOONS", 118, 50, "#ff5fa8", "Balloons float"],
    ["MASCOT", 108, 52, "#2fae4e", "He is still in there"],
    ["DO NOT STACK", 104, 40, "#f0402c", "Stack it"],
    ["COACH'S SNACKS", 112, 40, "#ffc91f", "Coach is eating it. Hurry"],
    ["ONE EGG", 44, 50, "#ffffff", "It is one egg"],
  ];
  scn(
    "stack",
    {
      n: "Unload the truck",
      go: "Tap to drop it",
      on: () => 1,
      how: "The crane swings, you tap to let go. Eight pieces, and every one has a problem. One of them is an egg.",
      win: {
        f: [
          ["ry", 2, "h"],
          ["rd", 2, "h"],
        ],
      },
      ok: { f: [["rd", 1.5, "h"]] },
      tx: [
        "The chin straps are in the lake. Do not ask how. New ones cost $3K.",
        "It stands if nobody breathes near it.",
        "A clean stack. The equipment manager took off his cap.",
        "Eight high and straight as a goalpost. He asked if you want his job.",
      ],
      cost: { cash: -0.003 },
    },
    {
      init(S) {
        S.i = 0;
        S.pt = 0;
        S.fall = [];
        S.tw = [];
        S.dr = null;
        S.w = lv(S, 2, 3.2, 3.7) * deep(S);
        S.t0 = 0;
        S.cy = 0;
        S.th = 0;
      },
      // how wide the piece on the hook is right now: coach does not wait
      wd: (S) => CRATES[S.i][1] * (S.i === 6 ? 1 - 0.5 * cl((S.t - S.t0 - 0.3) / 1.7, 0, 1) : 1),
      top: (S) => S.tw.reduce((a, b) => a + b.h, 0),
      sw(S) {
        const t = S.t - S.t0,
          A = Math.min(S.W / S.u / 2 - 40, 150),
          w = S.w * 1.12,
          sd = S.i % 2 ? 0 : Math.PI;
        // the cat stops to look at things, the mascot fights the box, the red one only comes from one side
        if (S.i === 2) {
          const q = (t * w) / 1.05,
            f = Math.floor(q);
          return Math.sin((f + ease(cl((q - f) * 2.2, 0, 1))) * 1.05 + sd + 1.2) * A;
        }
        if (S.i === 4) return Math.sin(t * w * 0.85 + sd + 1.2) * A + Math.sin(t * 17) * 15;
        if (S.i === 5) return A * 1.25 * (((t * w * 0.26) % 1) * 2 - 1);
        return Math.sin(t * w * (S.i === 7 ? 0.8 : 1 + S.i * 0.03) + sd + 1.2) * A;
      },
      drop(S) {
        if (S.q != null || S.dr || S.i > 7 || S.t - S.t0 < 0.15) return;
        const [n, , h, col] = CRATES[S.i];
        S.dr = { n, w: this.wd(S), h, col, x: this.sw(S), y: 330, v: 260 };
        sfx("cut");
      },
      step(S, dt) {
        S.tw.forEach((b) => b.out && ((b.vy += 900 * dt), (b.y -= b.vy * dt), (b.r += b.vr * dt), (b.x += b.vx * dt)));
        S.fall = S.fall.filter((b) => ((b.vy += 900 * dt), (b.y -= b.vy * dt), (b.r += b.vr * dt), (b.x += b.vx * dt), b.y > -400));
        const h = this.top(S);
        S.cy += (Math.max(0, h - 170) - S.cy) * Math.min(1, dt * 5);
        if (S.q != null) return;
        S.hint = "";
        if (!S.dr) {
          if (S.th === S.i && S.phase !== "ready") (pop(S, CRATES[S.i][4], S.W / 2, S.H * 0.1, 1, 0.8), S.th++);
          if (S.t - S.t0 > 1.9) this.drop(S);
          return;
        }
        const d = S.dr;
        if (d.n === "BALLOONS") {
          d.v = 430;
          d.r = S.calm ? 0 : Math.sin(S.t * 9) * 0.1;
        } else d.v += 3000 * dt;
        d.y -= d.v * dt;
        const base = h - S.cy;
        if (d.y <= base) {
          const t = S.tw[S.tw.length - 1],
            tx = t ? t.x : 0,
            tw = t ? t.w : 240,
            off = d.x - tx,
            X = S.W / 2 + d.x * S.u,
            Y = this.fl(S) - base * S.u;
          if (Math.abs(off) < tw / 2 - 2) {
            const e = Math.abs(off) / (tw / 2);
            S.pt += t ? 0.42 + 0.58 * cl(1.12 - e * 1.5, 0, 1) : 0.7;
            // ice keeps going a little after it lands
            if (d.n === "ICE") d.x = tx + cl(off * 1.4, -tw / 2 + 4, tw / 2 - 4);
            S.tw.push({ ...d, y: 0, r: 0 });
            puff(S, X, Y, 6, "#cbbfa6", 60, 6);
            if (t && e < 0.1) note(S, "Square", X, Y - 40 * S.u);
            sfx("hit");
          } else {
            S.fall.push({ ...d, y: base, vy: -120, vx: Math.sign(off) * 110, r: 0, vr: Math.sign(off) * 3 });
            pop(
              S,
              {
                ICE: "Now it is water",
                "ONE CAT": "The cat landed fine",
                BALLOONS: "There they go",
                MASCOT: "Ow",
                "DO NOT STACK": "Technically correct",
                "COACH'S SNACKS": "Coach is crying",
                "ONE EGG": "Breakfast",
              }[d.n] || "In the gravel",
              S.W / 2,
              Y - 60 * S.u,
              0,
              0.8,
            );
            sfx("groan");
          }
          S.dr = null;
          S.i++;
          S.t0 = S.t;
          if (S.i > 7) end(S, S.pt / 7.7, ["Mostly gravel", "It stands, sort of", "Good stack", "Straight as a goalpost"]);
        }
      },
      fl: (S) => S.H - 96 * S.u,
      tap(S) {
        this.drop(S);
      },
      crate(x, y, u, b, r = 0) {
        // x, y is the middle of its underside
        put(x, y, u, r, () => {
          const { w, h, col } = b;
          const L = 3.4;
          if (b.n === "ONE EGG") {
            blob([-w * 0.36, -h * 0.3, -w * 0.2, -h * 0.86, 0, -h, w * 0.2, -h * 0.86, w * 0.36, -h * 0.3, 0, 0], "#fff6dd", L);
            [-6, 6].forEach((q) => oval(q, -h * 0.5, 2.6, 3.6, NK, 0));
            line([-4, -h * 0.28, 0, -h * 0.34, 4, -h * 0.28], 2.2, NK, 0, 1);
            return;
          }
          if (b.n === "ONE CAT") {
            // riding on top, in charge
            line([w * 0.3, -h, w * 0.42, -h - 18, w * 0.34, -h - 32], 7, "#ff9a1f", 5, 1);
            blob([-20, -h + 2, -17, -h - 24, 0, -h - 30, 17, -h - 24, 22, -h + 2], "#ff9a1f", L);
            [-1, 1].forEach(
              (d) => (
                poly([d * 5, -h - 28, d * 17, -h - 44, d * 19, -h - 24], "#ff9a1f", L),
                oval(d * 7, -h - 19, 4.4, 5.4, "#fff", 2),
                oval(d * 7, -h - 18, 1.8, 3.2, NK, 0)
              ),
            );
            line([-4, -h - 9, 0, -h - 12, 4, -h - 9], 2.2, NK, 0, 1);
          }
          if (b.n === "BALLOONS")
            [
              [-34, -30, RED],
              [0, -44, GLD],
              [34, -30, "#5fd0ff"],
            ].forEach(([x, y, f]) => (line([x, -h, x, -h + y + 14], 2.4, NK), oval(x, -h + y, 14, 17, f, L)));
          if (b.n === "MASCOT") [-1, 1].forEach((d) => line([d * w * 0.3, -h, d * w * 0.4, -h - 20], 13, "#ffe88a", 6));
          box(-w / 2, -h, w, h, col, L, 5);
          c.fillStyle = dk(col, 0.2);
          c.fillRect(-w / 2 + 1, -h * 0.24, w - 2, h * 0.24 - 1);
          [-1, 1].forEach((d) => box(d * (w / 2 - 6) - 3, -h, 6, h, dk(col, 0.34), 0));
          c.font = tf(13.3);
          const q = Math.min(1, (w - 20) / c.measureText(b.n).width);
          put(0, -h * 0.55, q * 1.25 > 1.25 ? 1.25 : q, 0, () => slab(b.n, 0, 0, 14, "#fff"));
        });
      },
      draw(S) {
        const { W, H, u } = S,
          fy = this.fl(S);
        wall(S, "dock", () => {
          shade(0, H, "#34404f", "#7d7a72");
          for (let i = 0; i < 40; i++) oval(hsh(i, 1) * W, hsh(i, 2) * H * 0.4, 1, 1, "#d9d4c4", 0);
          // the truck, tailgate open
          const x = W / 2 + Math.min(110 * u, W * 0.2),
            w = 520 * u;
          box(x, fy - 330 * u, w, 300 * u, "#ffffff", 2);
          box(x, fy - 330 * u, 26 * u, 300 * u, "#2c2926", 1.6);
          c.fillStyle = S.mc[0][0];
          c.fillRect(x + 27 * u, fy - 214 * u, w, 64 * u);
          txt(T[S.me].n.toUpperCase(), x + 40 * u, fy - 180 * u, 42 * u, on(S.mc[0][0]) === "#ffffff" ? "#f3ead8" : INK, "left", 900);
          hatch(x + 27 * u, fy - 60 * u, w, 30 * u, "rgba(40,30,20,.35)", 5);
          [90, 200].forEach(
            (q) => (oval(x + q * u, fy - 10 * u, 32 * u, 32 * u, "#24211f", 1.6), oval(x + q * u, fy - 10 * u, 14 * u, 14 * u, "#9a948a", 1)),
          );
          c.fillStyle = "#4a3fae";
          c.fillRect(0, fy, W, H);
          hatch(0, fy, W, H - fy, "rgba(30,24,18,.25)", 6);
          box(W / 2 - 122 * u, fy - 4 * u, 244 * u, 12 * u, "#7c5f3f", 1.6);
          line([W * 0.2, H * 0.08, W * 0.2, fy], 4 * u, "#3b3936", 1);
          box(W * 0.2 - 16 * u, H * 0.07, 32 * u, 13 * u, "#f4e7bd", 1.4);
        });
        const h0 = -S.cy * u;
        c.save();
        c.translate(0, -h0);
        let y = 0;
        const lean = S.tw.length > 2 ? S.tw[S.tw.length - 1].x * 0.02 : 0;
        S.tw.forEach((b, i) => {
          const wob = S.calm ? 0 : Math.sin(S.ct * 1.7) * lean * i * 0.4;
          this.crate(W / 2 + (b.x + wob) * u, fy - y * u - (i ? 0 : 4 * u), u, b);
          y += b.h;
        });
        c.restore();
        S.fall.forEach((b) => this.crate(W / 2 + b.x * u, fy - b.y * u, u, b, b.r));
        // the equipment man
        guy(Math.max(38 * u, W / 2 - 176 * u), fy + 8 * u + S.cy * u, 158 * u, {
          sk: SKN[2],
          hr: "cap",
          hat: S.mc[0][1],
          hc: "#fff",
          brd: "stache",
          top: "jacket",
          sh: "#2fae4e",
          pt: "#5b5347",
          hands: [
            [-5, -62],
            [15, -64],
          ],
          look: 0.8,
          hx: 0,
          tilt: -0.05,
          mo: S.fall.length ? -0.8 : 0,
          held: () => (box(6, -72, 15, 18, "#8f7550", 1.1), box(8, -70, 11, 14, PAPER, 0)),
        });
        if (S.q == null && S.i < 8) {
          const d = S.dr,
            x = d ? d.x : this.sw(S),
            [n, , h, col] = CRATES[S.i],
            w = d ? d.w : this.wd(S),
            X = W / 2 + x * u,
            Y = fy - (d ? d.y : 330) * u,
            hy = fy - 330 * u - h * u,
            hk = W / 2 + this.sw(S) * u;
          line([W / 2 + (hk - W / 2) * 0.5, -4, hk, hy - 26 * u], 2, "#2a2724");
          oval(hk, hy - 20 * u, 6 * u, 7 * u, "#8f8a80", 1.4);
          if (!d) {
            line([X - w * 0.4 * u, hy, X, hy - 16 * u, X + w * 0.4 * u, hy], 1.8, "#2a2724");
            c.setLineDash([4, 7]);
            line([X, Y + 4, X, fy - (this.top(S) - S.cy) * u], 1.3, "rgba(240,228,196,.5)");
            c.setLineDash([]);
          }
          this.crate(X, Y, u, { n, w, h, col }, d ? d.r || 0 : S.i === 4 && !S.calm ? Math.sin(S.ct * 30) * 0.05 : 0);
          // coach, helping himself
          if (S.i === 6 && !d) {
            tface(X + (w / 2 + 34) * u, Y - 20 * u, 29 * u, {
              sk: SKN[3],
              hr: "cap",
              hat: S.mc[0][0],
              brd: "stache",
              hc: "#e6e2ee",
              mo: Math.sin(S.ct * 22) > 0 ? "chew" : "grin",
              look: [-1, 0],
            });
          }
        }
      },
      bot(S, p) {
        if (S.dr || S.i > 7) return;
        const t = S.tw[S.tw.length - 1],
          tx = t ? t.x : 0,
          e = nz(S, S.i, p.sd),
          q = { ...S, t: S.t + e };
        if (S.t - S.t0 < 0.35 + p.rt) return;
        if (S.bl == null) S.bl = this.sw(q);
        const x = this.sw(q),
          b = S.bl;
        S.bl = x;
        if ((b - tx) * (x - tx) <= 0) {
          S.bl = null;
          return { x: S.W / 2, y: S.H * 0.6, k: " " };
        }
      },
    },
  );

  // ---- the referee who does not flip coins
  scn(
    "coin",
    {
      n: "The coin flip, sort of",
      go: "Follow the coin",
      on: () => 1,
      how: "This referee does not flip coins. He puts it under a cap. Watch it, then tap the cap.",
      win: { ball: 1, mo: 6 },
      ok: { ball: 1 },
      tx: [
        "You pointed at the wrong cap and then at the referee. He wrote something down.",
        "One out of three. {opp} says you looked confident.",
        "You take the ball. He shook your hand for too long.",
        "Three for three. He asked how you did it, then asked you not to say.",
      ],
      cost: { mo: -4 },
    },
    {
      init(S) {
        S.rd = 0;
        S.sc = 0;
        this.next(S);
      },
      next(S) {
        const r = S.rd;
        S.n = r > 1 ? 4 : 3;
        S.ord = [...Array(S.n).keys()];
        S.cn = Math.floor(hsh(S.seed, r + 3) * S.n);
        S.sw = lv(S, [4, 5, 6], [5, 7, 8], [6, 8, 10])[r];
        S.du = lv(S, [0.5, 0.42, 0.36], [0.42, 0.34, 0.28], [0.36, 0.28, 0.23])[r] / deep(S);
        S.i = 0;
        S.ph = "show";
        S.p0 = S.t;
        S.hint = ["Watch the coin", "Same again, faster", "Four caps now. He owns four caps"][r];
        S.pk = null;
        this.pair(S);
      },
      pair(S) {
        const a = Math.floor(hsh(S.seed + S.rd * 31, S.i * 2) * S.n);
        S.pa = [a, (a + 1 + Math.floor(hsh(S.seed + S.rd * 31, S.i * 2 + 1) * (S.n - 1))) % S.n];
      },
      spot(S, sl) {
        const g = Math.min(124 * S.u, (S.W - 20) / S.n);
        return [S.W / 2 + (sl - (S.n - 1) / 2) * g, S.H * 0.66, g];
      },
      step(S) {
        if (S.q != null) return;
        const t = S.t - S.p0;
        if (S.ph === "show" && t > 0.8) {
          S.ph = "mix";
          S.p0 = S.t;
        } else if (S.ph === "mix" && t > S.du) {
          const [a, b] = S.pa;
          [S.ord[a], S.ord[b]] = [S.ord[b], S.ord[a]];
          S.i++;
          S.p0 = S.t;
          if (S.i >= S.sw) {
            S.ph = "ask";
            S.hint = "Which cap?";
          } else this.pair(S);
        } else if (S.ph === "ask" && t > 3) this.go(S, -1);
        else if (S.ph === "tell" && t > 0.6) {
          if (++S.rd > 2) end(S, S.sc, ["He keeps the coin", "One of three", "You take the ball", "You take the ball"]);
          else this.next(S);
        }
      },
      go(S, sl) {
        if (S.ph !== "ask" || sl >= S.n) return;
        S.pk = sl;
        const ok = sl >= 0 && S.ord[sl] === S.cn;
        S.sc += ok ? [0.25, 0.3, 0.45][S.rd] : 0;
        const [x, y] = this.spot(S, Math.max(0, sl));
        note(S, sl < 0 ? "Too slow" : ok ? "There it is" : "Empty", x, y - 90 * S.u, ok);
        sfx(ok ? "tick" : "cut");
        S.ph = "tell";
        S.p0 = S.t;
      },
      tap(S, X, Y) {
        for (let i = 0; i < S.n; i++) {
          const [x, y, g] = this.spot(S, i);
          if (Math.abs(X - x) < g * 0.5 && Math.abs(Y - y) < 90 * S.u) return this.go(S, i);
        }
      },
      cap(x, y, s, a = 0) {
        put(x, y, s, a, () => {
          blob([-33, 2, -34, -20, -22, -40, 0, -45, 22, -40, 34, -20, 33, 2], "#26262a", 1.6);
          blob([8, -42, 24, -38, 34, -18, 32, 2, 14, 2], "#18181b", 0);
          line([0, -44, 0, -2], 1, "#4a4a50");
          line([-17, -39, -20, -2], 1, "#4a4a50");
          blob([-40, 0, 0, -14, 40, 0, 46, 13, 0, 5, -46, 13], "#1c1c1f", 1.6);
          oval(0, -45, 3, 2, "#4a4a50", 0.8);
          box(-9, -33, 18, 13, PAPER, 0.8, 1);
          txt("REF", 0, -26, 10, INK);
        });
      },
      draw(S) {
        const { W, H, u } = S,
          [x0, ty] = [W / 2, H * 0.66];
        wall(S, "mid", () => {
          shade(0, H * 0.36, "#8d99a0", "#c8bfa8");
          crowd(0, H * 0.13, W, H * 0.16, [...S.mc[0], S.mc[1][0], S.mc[0][0]], 15 * u);
          c.fillStyle = dk(S.mc[0][0], 0.15);
          c.fillRect(0, H * 0.3, W, H * 0.035);
          lawn(0, H * 0.335, W, H, 11);
          for (let i = 1; i < 7; i++) {
            const y = H * (0.34 + i * i * 0.014);
            c.fillStyle = "rgba(232,225,208,.7)";
            c.fillRect(0, y, W, 0.8 + i * 0.7);
          }
          c.fillStyle = "rgba(30,24,16,.18)";
          c.beginPath();
          c.ellipse(W / 2, H * 0.9, W * 0.6, H * 0.1, 0, 0, TAU);
          c.fill();
        });
        // captains keeping their distance
        [-1, 1].forEach((d) => {
          const x = W / 2 + d * Math.min(W * 0.4, 260 * u);
          man(c, x, H * 0.5, 150 * u, { k: S.kt[d < 0 ? 0 : 1], n: d < 0 ? 5 : 52, sk: SKN[d < 0 ? 1 : 3], p: "stand" });
        });
        const mixing = S.ph === "mix",
          t = cl((S.t - S.p0) / S.du, 0, 1);
        let hd = [
          [-13, -56],
          [13, -56],
        ];
        guy(x0, H * 0.93, 520 * u, {
          sk: SKN[6],
          hr: "bald",
          brd: "stache",
          hc: "#6f6a62",
          top: "zebra",
          sh: "#ece6d8",
          pt: "#1d1c1e",
          hands:
            mixing && !S.calm
              ? [
                  [-13 + Math.sin(S.t * 19) * 7, -54],
                  [13 + Math.sin(S.t * 19 + 2) * 7, -54],
                ]
              : hd,
          look: S.ph === "ask" ? Math.sin(S.ct * 2) : 0,
          brow: S.ph === "ask" ? -0.6 : 0.3,
          mo: S.ph === "tell" && S.pk != null && S.ord[S.pk] !== S.cn ? 0.9 : -0.1,
          ns: 1,
          nolegs: 1,
        });
        // his folding table
        const tw = Math.min(W - 6, 520 * u);
        poly([x0 - tw * 0.46, ty - 34 * u, x0 + tw * 0.46, ty - 34 * u, x0 + tw * 0.5, ty + 34 * u, x0 - tw * 0.5, ty + 34 * u], "#b9a27c", 2);
        c.fillStyle = "#8d7650";
        c.fillRect(x0 - tw * 0.5, ty + 34 * u, tw, 12 * u);
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        c.strokeRect(x0 - tw * 0.5, ty + 34 * u, tw, 12 * u);
        [-1, 1].forEach((d) => line([x0 + d * tw * 0.44, ty + 46 * u, x0 + d * tw * 0.36, H - 6], 5 * u, "#8f8a80", 1.6));
        const at_ = [];
        for (let sl = 0; sl < S.n; sl++) {
          let [x, y] = this.spot(S, sl);
          if (mixing && S.pa.includes(sl)) {
            const o = S.pa[0] === sl ? 1 : 0,
              x1 = this.spot(S, S.pa[o])[0],
              e = ease(t);
            x += (x1 - x) * e;
            y += Math.sin(e * Math.PI) * (o ? 24 : -20) * u;
          }
          at_.push([x, y, S.ord[sl], sl]);
        }
        at_
          .sort((a, b) => a[1] - b[1])
          .forEach(([x, y, id, sl]) => {
            const up =
              id === S.cn && S.ph === "show"
                ? Math.sin(cl((S.t - S.p0) / 1.0, 0, 1) * Math.PI)
                : S.ph === "tell" && (sl === S.pk || id === S.cn)
                  ? Math.min(1, (S.t - S.p0) * 5)
                  : 0;
            oval(x, y + 12 * u, 42 * u, 9 * u, "rgba(40,28,14,.35)", 0);
            if (id === S.cn && up > 0.02) {
              oval(x, y + 5 * u, 16 * u, 7 * u, "#8f7430", 1.4);
              oval(x, y + 2.5 * u, 16 * u, 7 * u, "#d8b85e", 1.2);
            }
            this.cap(x, y + 2 * u - up * 62 * u, u * 1.02, up * -0.16);
          });
      },
      bot(S, p) {
        if (S.ph !== "ask" || S.t - S.p0 < p.rt + 0.2) return;
        // a tired eye loses the coin once in a while, more when it goes fast
        const lost = slip(S, "c" + S.rd, p.er * (1 + S.rd) + Math.max(0, 0.34 - S.du) * p.sd * 22);
        let sl = S.ord.indexOf(S.cn);
        if (lost) sl = (sl + 1) % S.n;
        const [x, y] = this.spot(S, sl);
        return { x, y, k: String(sl + 1) };
      },
    },
  );

  // the guard's visits: what you hear, how much warning, how long he looks, is he only scratching, what you tell him, back again at once
  const GRD = [
    ["Hm?", 1.1, 0.8, 0, "Laundry. Just laundry"],
    ["Itchy", 1, 0, 1, ""],
    ["SQUIRREL", 0.95, 0.5, 0, "He is looking at it, not you", 1],
    ["BAAAA", 0.8, 0.9, 0, "The laundry did not say that"],
    ["RING RING", 1, 1.25, 0, "It is his mom. Wait"],
    ["BEEP BEEP", 0.9, 1.15, 0, "There are two of them"],
  ];
  // ---- the live mascot has to be somewhere else by morning
  scn(
    "hide",
    {
      n: "Move the live mascot",
      go: "Hold to pull. Let go if he turns",
      on: (x) => (x.riv ? 3 : 0.9),
      how: "Hold to pull the wagon. Let go before the guard turns around. He gives a little warning.",
      pc: "Hold the right arrow to pull the wagon. Let go before the guard turns around. He gives a little warning.",
      pcgo: "Hold right to pull. Let go if he turns",
      win: { mo: 14, fans: 1 },
      ok: { mo: 8 },
      tx: [
        "Campus police have the animal, the wagon and your student ID. {opp} heard. They start with a little momentum.",
        "It is hidden, but it ate somebody's thesis on the way.",
        "Safe in the chemistry building. It seems calmer than you.",
        "Nobody saw a thing. The guard waved at you and you waved back.",
      ],
      cost: { mo: -5 },
    },
    {
      init(S) {
        S.d = 0;
        S.T = 14;
        S.cy = -1; // which visit this is: every one is different
        S.g = 0; // 0 back turned, 1 about to turn, 2 looking
        S.gt = 1.3;
        S.k = 0;
        S.pull = 0;
        S.v = 0;
        S.got = 0;
      },
      step(S, dt) {
        if (S.q != null) return;
        const V = GRD[Math.max(0, S.cy) % GRD.length];
        S.hint = S.g === 2 ? V[4] : S.g ? "Freeze" : S.d < 0.02 ? (S.keys ? "Hold the right arrow" : "Hold to pull") : "";
        S.gt -= dt;
        if (S.gt <= 0) {
          S.g = (S.g + 1) % 3;
          S.k++;
          const h = hsh(S.seed, S.k);
          if (S.g === 1) (S.cy++, (S.fake = 0));
          const v = GRD[Math.max(0, S.cy) % GRD.length];
          S.gt = S.g === 0 ? (S.cy >= 0 && v[5] ? 0.55 : 0.8 + h * 0.9) / deep(S) : S.g === 1 ? (lv(S, 0.7, 0.61, 0.54) * v[1]) / deep(S) : v[2];
          if (S.g === 1) S.fake = v[3];
          if (S.g === 2 && S.fake) {
            // he only scratched his neck
            S.g = 0;
            S.fake = 0;
            S.gt = 0.6 + h;
          }
        }
        // still holding after he was caught: he goes again by himself
        S.pull = S.wnt && !(S.safe - 0.8 > S.t) ? 1 : 0;
        S.v += (S.pull - S.v) * Math.min(1, dt * 11);
        S.d += S.v * dt * lv(S, 0.19, 0.185, 0.17);
        if (S.g === 2 && S.v > 0.32 && !(S.safe > S.t)) {
          S.got++;
          S.d = Math.max(0, S.d - 0.14);
          S.safe = S.t + 1.3;
          S.v = 0;
          S.shake = 0.12;
          note(S, ["What is in the wagon?", "Does laundry have hooves?", "Step away from the laundry"][S.got % 3], S.W * 0.5, S.H * 0.3, 0);
          sfx("groan");
        }
        if (S.d >= 1) end(S, 0.72 + 0.28 * cl((S.T - S.t) / 4.5, 0, 1) - S.got * 0.07, ["", "Barely", "Safe and sound", "Nobody saw a thing"]);
        else if (S.t > S.T) end(S, S.d * 0.55, ["Caught in the open", "Halfway hidden", "", ""]);
      },
      bar: (S) => ["Sunrise", 1 - S.t / S.T],
      tap(S) {
        S.wnt = 1;
      },
      drag() {},
      up(S) {
        S.wnt = 0;
      },
      key(S, k) {
        if (k === "ArrowRight") this.tap(S);
      },
      keyup(S, k) {
        if (k === "ArrowRight") S.wnt = 0;
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * 0.72,
          look = S.g === 2;
        wall(S, "quad", () => {
          shade(0, H * 0.6, "#26324a", "#56606c");
          oval(W * 0.78, H * 0.14, 21 * u, 21 * u, "#fff3a8", 2);
          oval(W * 0.78 - 7 * u, H * 0.135, 5 * u, 4 * u, "#f0d873", 0);
          for (let i = 0; i < 60; i++) oval(hsh(i, 1) * W, hsh(i, 2) * H * 0.4, 0.9, 0.9, "#cfd0c4", 0);
          // old campus: a bell tower and a hall with lit windows
          const b = (x, w, h, col) => {
            box(x, H * 0.6 - h, w, h, col, 1.4);
            hatch(x + w * 0.6, H * 0.6 - h, w * 0.4, h, "rgba(10,12,24,.35)", 5);
            for (let i = 0; i < w / (22 * u) - 1; i++)
              for (let j = 0; j < h / (34 * u) - 1; j++)
                box(x + (10 + i * 22) * u, H * 0.6 - h + (14 + j * 34) * u, 10 * u, 17 * u, hsh(i * 9 + j, x | 0) < 0.3 ? "#ffd23a" : "#3d2a86", 0.8);
          };
          b(W * 0.05, 190 * u, 150 * u, "#8a4fd0");
          b(W * 0.05 + 210 * u, 44 * u, 250 * u, "#a45fe8");
          poly([W * 0.05 + 206 * u, H * 0.6 - 250 * u, W * 0.05 + 258 * u, H * 0.6 - 250 * u, W * 0.05 + 232 * u, H * 0.6 - 305 * u], "#ff5fa8", 2);
          for (let x = W * 0.05 + 280 * u; x < W; x += 230 * u) b(x, 200 * u, (110 + hsh(x | 0, 3) * 60) * u, "#7a45c4");
          trees(H * 0.62, W, 46 * u, "#1e4322", 6);
          c.fillStyle = "#1f9d4d";
          c.fillRect(0, H * 0.6, W, H);
          hatch(0, H * 0.6, W, H * 0.4, "rgba(10,20,14,.35)", 6);
          poly([0, gy - 6 * u, W, gy - 6 * u, W, gy + 50 * u, 0, gy + 50 * u], "#ff9d5a", 2);
          for (let x = 0; x < W; x += 26 * u) line([x, gy - 6 * u, x - 14 * u, gy + 50 * u], 1.4, "#c9642d");
        });
        // lamps and bushes slide by as he walks
        const pan = S.d * 900 * u;
        for (let i = 0; i < 9; i++) {
          const x = i * 240 * u - pan * 0.7 + 60 * u;
          if (x < -90 * u || x > W + 90 * u) continue;
          if (i % 2) {
            line([x, gy - 10 * u, x, gy - 170 * u], 3.6 * u, "#23262b", 1);
            oval(x, gy - 178 * u, 11 * u, 13 * u, "#f0dfa8", 1.4);
          } else
            blob([x - 50 * u, gy - 4 * u, x - 44 * u, gy - 42 * u, x, gy - 60 * u, x + 44 * u, gy - 40 * u, x + 52 * u, gy - 4 * u], "#12803a", 1.6);
        }
        const gx = W - Math.min(74 * u, W * 0.18),
          px = Math.max(112 * u, W * 0.24) + S.d * Math.max(50 * u, W * 0.36 - 60 * u),
          mv = S.v > 0.1;
        // the guard, and what his flashlight sees
        if (look) {
          const g = c.createLinearGradient(gx, 0, 0, 0);
          g.addColorStop(0, "rgba(255,240,190,.6)");
          g.addColorStop(1, "rgba(255,240,190,.10)");
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(gx - 102 * u, gy - 107 * u);
          c.lineTo(-20, gy - 210 * u);
          c.lineTo(-20, gy + 50 * u);
          c.closePath();
          c.fill();
        }
        guy(gx, gy + 6 * u, 172 * u, {
          sk: SKN[6],
          hr: "cap",
          hat: "#2a3140",
          hc: "#8a8074",
          top: "jacket",
          sh: "#47546b",
          pt: "#2a3140",
          fat: 1,
          w: 1.12,
          back: !look,
          tilt: S.g === 1 ? 0.12 : 0,
          brow: 0.8,
          mo: -0.5,
          look: -0.7,
          hands: look
            ? [
                [-22, -76],
                [13, -52],
              ]
            : [
                [-13, -50],
                [S.g === 1 ? 9 : 13, S.g === 1 ? -88 : -50],
              ],
          held: () =>
            look &&
            // a fat yellow camping light held up by his cheek, nothing you could take for anything else
            (box(-34, -84, 15, 10, "#ffd21c", 2, 3),
            blob([-34, -86, -44, -91, -44, -72, -34, -73], "#ff5a3c", 2),
            oval(-44, -81.5, 3, 9, "#fffbe0", 1.6)),
        });
        const vk = GRD[Math.max(0, S.cy) % GRD.length][0];
        if (S.g === 1) slab(vk, Math.min(gx - 34 * u, W - 80 * u), gy - 214 * u, 32 * u, GLD, NK, S.calm ? 0 : Math.sin(S.ct * 20) * 0.05);
        if (S.cy >= 0 && S.g) {
          if (vk === "RING RING") box(gx - 48 * u, gy - 128 * u, 17 * u, 34 * u, "#5fd0ff", 3.4 * u, 4 * u);
          if (vk === "SQUIRREL")
            put(
              gx,
              gy - 176 * u,
              u,
              0,
              () => (
                blob([10, 0, 34, -10, 30, -44, 12, -36, 18, -16], "#c4622d", 3),
                blob([-16, 0, -14, -24, 4, -28, 14, 0], "#c4622d", 3),
                oval(-12, -28, 11, 10, "#c4622d", 3),
                oval(-15, -30, 2.4, 3, NK, 0)
              ),
            );
          // the other guard, on patrol, on a scooter
          if (vk === "BEEP BEEP") {
            const q = S.g === 1 ? 0 : 1 - S.gt / 1.15,
              x = W + 60 * u - q * (W + 160 * u);
            line([x - 34 * u, gy + 38 * u, x + 34 * u, gy + 38 * u, x - 34 * u, gy + 38 * u, x - 42 * u, gy - 46 * u], 6 * u, "#dfe6f5", 5 * u);
            [-34, 34].forEach((d) => oval(x + d * u, gy + 46 * u, 11 * u, 11 * u, NK, 0));
            guy(x, gy + 36 * u, 140 * u, {
              sk: SKN[1],
              hr: "cap",
              hat: "#2d58d6",
              top: "jacket",
              sh: "#2d58d6",
              pt: "#1d2f7c",
              hands: [
                [-20, -66],
                [-18, -62],
              ],
              look: -1,
              mo: 1,
              op: 0.3,
            });
          }
        }
        // the wagon and the laundry
        const wx = px - 62 * u,
          bob = mv && !S.calm ? Math.sin(S.ct * 15) * 1.4 * u : 0,
          col = S.mc[0][0],
          k = S.mk[0];
        line([px + 6 * u, gy - 66 * u + 6 * u, wx + 34 * u, gy - 12 * u], 2.6 * u, "#2c2a28", 1);
        [-26, 24].forEach((d) =>
          put(
            wx + d * u,
            gy + 8 * u,
            u,
            S.d * 60,
            () => (oval(0, 0, 9, 9, "#2a2623", 1.4), oval(0, 0, 4, 4, "#a29a8c", 0.8), line([-6, 0, 6, 0], 1, "#a29a8c")),
          ),
        );
        put(wx, gy + bob, u, 0, () => {
          // ears or a comb, making the sheet stick up
          if (k === "bird") blob([8, -62, 12, -80, 18, -68, 24, -78, 26, -60], "#d9d2c2", 1.4);
          else if (/bull|ram|hog/.test(k)) (line([6, -58, -4, -76], 4, "#d9ccad", 1.4), line([24, -58, 34, -76], 4, "#d9ccad", 1.4));
          else [8, 25].forEach((q) => blob([q - 6, -58, q, -78, q + 7, -58], "#d9d2c2", 1.4));
          blob([-40, -8, -42, -40, -22, -46, -2, -44, 4, -66, 28, -68, 36, -40, 40, -8], "#e4dccb", 1.6);
          line([-30, -12, -26, -38], 1, "#b9ae98");
          line([-6, -12, -2, -42], 1, "#b9ae98");
          line([20, -12, 18, -34], 1, "#b9ae98");
          if (/cat|dog|horse|bull|liz|hog/.test(k)) line([-39, -20, -52, -26 + (S.calm ? 0 : Math.sin(S.ct * 5) * 5), -56, -38], 3.4, col, 1.3, 1);
          else line([-38, -18, -48, -24], 6, col, 1.3);
          box(-42, -14, 84, 17, "#9c3f30", 1.6, 2);
          box(-27, -40, 44, 14, PAPER, 1);
          txt("LAUNDRY", -5, -33, 11, INK);
        });
        guy(px + 26 * u, gy + 8 * u, 150 * u, {
          sk: SKN[1],
          hr: "bean",
          hat: S.mc[0][1],
          top: "hoodie",
          sh: S.mc[0][0],
          pt: "#33373f",
          ...walk(mv ? S.ct * 10 : 0, mv ? 1 : 0),
          sx: mv ? 4 : 0,
          hands: [
            [-14, -45],
            [mv ? 9 : 12, -50],
          ],
          look: S.g ? 0.9 : 0.2,
          brow: S.g ? -0.9 : 0,
          mo: look ? 0.7 : -0.2,
          op: 0,
        });
        // how far to go
        const y = H - Math.min(76 * u, H * 0.09),
          w = Math.min(W - 60, 420 * u);
        line([W / 2 - w / 2, y, W / 2 + w / 2, y], 5, "rgba(20,18,16,.6)");
        line([W / 2 - w / 2, y, W / 2 - w / 2 + w * Math.min(1, S.d), y], 5, PAPER);
        label("Chemistry", W / 2 + w / 2, y - 20, 15, PAPER, INK, "right");
      },
      bot(S, p) {
        const id = "h" + S.k;
        if (S.g && S.pull)
          return S.gt < 9 &&
            S.t > (S.ht = S.hk === id ? S.ht : ((S.hk = id), S.t + p.rt + Math.abs(nz(S, id, p.sd * 2)) + (slip(S, id, p.er) ? 0.5 : 0)))
            ? { up: 1, kh: "" }
            : null;
        if (!S.g && !S.pull)
          return S.t > (S.ht = S.hk === id ? S.ht : ((S.hk = id), S.t + p.rt)) ? { x: S.W * 0.5, y: S.H * 0.7, hold: 1, kh: "ArrowRight" } : null;
      },
    },
  );

  // ---- the bus bathroom door
  scn(
    "bus",
    {
      n: "The bus bathroom",
      go: "Pull left, right, left, right",
      on: (x) => (x.road ? 3 : 0),
      how: "A freshman wants to ride to the stadium in there. Tap left, right, left, right to pull. Rest when he pulls back.",
      pc: "A freshman wants to ride to the stadium in there. Press left, right, left, right to pull. Rest when he pulls back.",
      win: { room: 2, f: [["rd", 2, "h"]] },
      ok: { room: 1 },
      tx: [
        "He is in there. He has snacks. The driver says the door is $3K.",
        "He came out on his own when the bus stopped.",
        "The door is open and so are the windows. Thank you.",
        "Door open, freshman seated, seniors clapping. A leader of men.",
      ],
      cost: { cash: -0.003 },
    },
    {
      init(S) {
        S.g = 0.4;
        S.sd = 0;
        S.T = 15;
        S.k = 0;
        S.yk = 0; // 1 he is winding up, 2 he pulls
        S.yt = 1.6;
        S.imp = 0;
      },
      step(S, dt) {
        if (S.q != null) return;
        S.yt -= dt;
        if (S.yt <= 0) {
          S.yk = (S.yk + 1) % 3;
          S.k++;
          const h = hsh(S.seed, S.k);
          S.yt = S.yk === 1 ? lv(S, 0.56, 0.47, 0.42) : S.yk === 2 ? 0.75 + h * 0.4 : (0.9 + h * 1.2) / deep(S);
        }
        S.imp *= Math.exp(-dt * 8);
        S.g -= dt * (S.yk === 2 ? 0.1 : lv(S, 0.046, 0.055, 0.064)) * deep(S);
        S.hint = S.yk === 2 ? "He pulls. Rest" : S.yk ? "He takes a breath" : S.sd > 0 ? "Left" : "Right";
        if (S.g >= 1) end(S, 0.72 + 0.28 * cl((S.T - S.t) / 7.5, 0, 1), ["", "", "Door open", "Door off its track"]);
        else if (S.g <= 0) end(S, 0.1, ["He is in there now", "", "", ""]);
        else if (S.t > S.T) end(S, S.g * 0.55, ["Locked", "A draw through a door", "", ""]);
      },
      pull(S, d) {
        if (S.q != null) return;
        if (S.yk === 2) {
          S.g -= 0.055;
          S.imp = -1;
          if (!(S.nw > S.t)) {
            note(S, "Your grip slips", S.W * 0.5, S.H * 0.3, 0);
            S.nw = S.t + 0.7;
          }
          sfx("cut");
        } else if (d !== S.sd) {
          S.sd = d;
          S.g += lv(S, 0.049, 0.046, 0.043) * (S.t - (S.lt || 0) < 0.085 ? 0.35 : 1);
          S.lt = S.t;
          S.imp = 1;
          sfx("tick");
        } else S.g -= 0.018;
      },
      bar: (S) => ["Bus leaves", 1 - S.t / S.T],
      tap(S, X) {
        this.pull(S, X < S.W / 2 ? -1 : 1);
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") this.pull(S, -1);
        if (k === "ArrowRight" || k === "d") this.pull(S, 1);
      },
      draw(S) {
        const { W, H, u } = S,
          cx_ = W / 2,
          dw = 158 * u,
          top = H * 0.17,
          bot = H * 0.8,
          x0 = cx_ - dw / 2 - 22 * u;
        wall(S, "bus", () => {
          c.fillStyle = "#4d5258";
          c.fillRect(0, 0, W, H);
          // ceiling, racks and windows running to the back wall
          poly([0, 0, W, 0, cx_ + 170 * u, H * 0.13, cx_ - 170 * u, H * 0.13], "#8d9094", 1.4);
          [-1, 1].forEach((d) => {
            const e = d < 0 ? 0 : W;
            poly([e, 0, cx_ + d * 170 * u, H * 0.13, cx_ + d * 170 * u, H * 0.22, e, H * 0.16], "#6a6e73", 1.4);
            poly([e, H * 0.18, cx_ + d * 170 * u, H * 0.235, cx_ + d * 170 * u, H * 0.44, e, H * 0.5], "#a9bcc4", 1.4);
            line([cx_ + d * 300 * u, H * 0.2, cx_ + d * 300 * u, H * 0.48], 7 * u, "#4d5258");
          });
          c.fillStyle = "#3b3f45";
          c.fillRect(cx_ - 170 * u, H * 0.13, 340 * u, H * 0.72);
          c.strokeRect(cx_ - 170 * u, H * 0.13, 340 * u, H * 0.72);
          poly([0, H, W, H, cx_ + 170 * u, H * 0.85, cx_ - 170 * u, H * 0.85], "#33363b", 1.4);
          for (let i = 0; i < 5; i++) line([cx_ + (i - 2) * 60 * u, H * 0.85, cx_ + (i - 2) * 130 * u, H], 1, "#24262a");
          // the bathroom itself
          box(x0, top, dw + 6 * u, bot - top, "#d5cdbb", 2);
          c.fillStyle = "#b8af9b";
          c.fillRect(x0 + dw * 0.62, top + 2, dw * 0.4, bot - top - 4);
          box(x0 + 14 * u, top + 40 * u, 46 * u, 60 * u, "#a9bcc4", 1.4);
          box(x0 + 20 * u, bot - 96 * u, 78 * u, 95 * u, "#eee7d8", 1.4, 6 * u);
          oval(x0 + 59 * u, bot - 96 * u, 42 * u, 12 * u, "#f6f0e2", 1.4);
        });
        const w = dw * (1 - cl(S.g, 0, 1) * 0.86),
          dx = x0 + (dw - w) + S.imp * 2; // the door slides shut to the left
        // the freshman, holding on
        const hard = S.yk === 2,
          fy = bot - 4 * u;
        guy(x0 + 44 * u - (hard ? 6 * u : 0), fy, 300 * u, {
          sk: SKN[0],
          hr: "twist",
          top: "hoodie",
          sh: S.mc[0][0],
          pt: "#7d7566",
          ns: 1,
          w: 0.94,
          sx: hard ? -3 : 0,
          hands: [
            [(dx - x0 - 42 * u) / (3 * u) - 2, -72],
            [(dx - x0 - 40 * u) / (3 * u) - 1, -58],
          ],
          eb: [-1, -1],
          brow: hard ? 1 : -0.8,
          lids: hard ? [0.7, 0.7] : [0, 0],
          op: hard ? 0.35 : S.yk === 1 ? 0.5 : 0,
          teeth: hard,
          mo: -0.6,
          look: 0.6,
        });
        // door and its track
        c.save();
        c.beginPath();
        c.rect(x0 - 1, top - 2, dw + 9 * u, bot - top + 4);
        c.clip();
        box(dx, top, dw + 40 * u, bot - top, "#85898d", 2);
        c.fillStyle = "#74787c";
        c.fillRect(dx + 14 * u, top + 24 * u, dw, bot - top - 48 * u);
        line([dx + 6 * u, top + 4, dx + 6 * u, bot - 4], 1, "#a9adb0");
        c.restore();
        box(x0 - 7 * u, top - 12 * u, dw + 190 * u - 22 * u, 11 * u, "#5d6166", 1.4);
        label(S.g < 0.25 ? "OCCUPIED" : "VACANT, BARELY", cx_, top - 30 * u, 15 * u, S.g < 0.25 ? "#8f2f22" : PAPER, S.g < 0.25 ? "#fff" : INK);
        // a senior lineman on this side of it
        const lean = S.imp > 0 ? 5 : hard ? -3 : 2;
        guy(Math.min(W - 60 * u, cx_ + 104 * u) + S.imp * 5 * u, H * 0.93, 370 * u, {
          back: 1,
          sk: SKN[3],
          hr: "locs",
          top: "tee",
          sh: "#c8bda6",
          pt: "#33373f",
          w: 1.5,
          fat: 1,
          sx: lean,
          rot: S.calm ? 0 : S.imp * 0.03,
          feet: [
            [-14, 0],
            [14, 0],
          ],
          hands: [
            [(dx - Math.min(W - 60 * u, cx_ + 104 * u)) / (3.7 * u) + 4, S.sd < 0 ? -66 : -58],
            [(dx - Math.min(W - 60 * u, cx_ + 104 * u)) / (3.7 * u) + 5, S.sd < 0 ? -56 : -68],
          ],
          eb: [1, 1],
          body: (ww, sy) => txt("SENIOR", 0, sy + 10, 6.4, "#4a3f30"),
        });
        // two seats in front
        [-1, 1].forEach((d) => {
          const x = cx_ + d * Math.min(W * 0.46, 240 * u);
          blob(
            [
              x - 60 * u,
              H + 20,
              x - 54 * u,
              H - 120 * u,
              x - 30 * u,
              H - 146 * u,
              x + 30 * u,
              H - 146 * u,
              x + 54 * u,
              H - 120 * u,
              x + 60 * u,
              H + 20,
            ],
            S.mc[0][0],
            2,
          );
          box(x - 30 * u, H - 143 * u, 60 * u, 26 * u, PAPER, 1.4, 5 * u);
        });
        [-1, 1].forEach((d) => way(cx_ + d * Math.min(W * 0.4, 200 * u), H - 128 * u, 25 * u, d < 0 ? Math.PI : 0, S.yk !== 2 && d !== S.sd));
        if (S.yk === 2) slab("REST", cx_, H - 128 * u, 44 * u, "#fff", "#b3160d");
      },
      bot(S, p) {
        const slow = slip(S, "y" + S.k, p.er * 1.5);
        if (S.yk === 2 && !slow) return;
        if (S.yk === 1 && S.yt < 0.12 + p.sd && !slow) return;
        if (S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.13 + p.rt * 0.14 + Math.abs(nz(S, "p" + Math.floor(S.t * 7), p.sd * 0.7));
        const d = slip(S, "w" + Math.floor(S.t * 7), p.er * 0.6) ? S.sd || 1 : S.sd > 0 ? -1 : 1;
        return { x: S.W * (d < 0 ? 0.25 : 0.75), y: S.H * 0.7, k: d < 0 ? "ArrowLeft" : "ArrowRight" };
      },
    },
  );

  // ---- coffee for the tuba player, carried down a creaky hall
  scn(
    "tuba",
    {
      n: "Wake the tuba player",
      go: "Slide away from the side that dips",
      on: () => 1,
      how: "He was up late. Bring five coffees down the hall. Slide your thumb away from the side that dips.",
      pc: "He was up late. Bring five coffees down the hall. Hold the arrow away from the side that dips.",
      pcgo: "Hold the arrow away from the dip",
      win: { fans: 2, mo: 8 },
      ok: { fans: 1 },
      tx: [
        "He is awake. He is also wearing the coffee. New uniform, $2K.",
        "Two cups made it. He drank both without opening his eyes.",
        "He sat up, said a full sentence and found his shoes.",
        "All five cups. He played the fight song sitting on the couch, in tune.",
      ],
      cost: { cash: -0.002 },
    },
    {
      init(S) {
        S.a = 0.05 * (S.seed % 2 ? 1 : -1);
        S.va = 0;
        S.u_ = 0;
        S.cup = 5;
        S.T = 12;
        S.ck = 2;
        S.k = 0;
        S.sp = [];
      },
      step(S, dt) {
        if (S.q != null) return;
        const g = lv(S, 3.6, 6, 6.8) * deep(S);
        S.ck -= dt;
        if (S.ck <= 0) {
          S.k++;
          S.kd = hsh(S.seed, S.k) < 0.5 ? -1 : 1;
          S.va += S.kd * lv(S, 0.44, 0.8, 0.92) * (S.keys ? 0.82 : 1) * (0.7 + hsh(S.seed, S.k + 30) * 0.6);
          S.ck = 1.1 + hsh(S.seed, S.k + 60) * 1.1;
          S.crk = S.ct;
          sfx("cut");
        }
        S.va += (g * S.a + S.u_ * 3.4 + Math.sin(S.t * 2.3 + S.seed) * 0.25) * dt;
        S.va *= Math.exp(-dt * 1.5);
        S.a += S.va * dt;
        if (Math.abs(S.a) > 0.36) {
          S.cup--;
          S.spx = S.ct;
          S.spd = Math.sign(S.a);
          note(S, S.cup ? "One down" : "All of them", S.W / 2 + S.spd * 90 * S.u, S.H * 0.6, 0);
          puff(S, S.W / 2 + S.spd * 120 * S.u, S.H * 0.7, 14, "#6d4a2e", 150, 4, 700);
          S.a = S.spd * 0.1;
          S.va = -S.spd * 0.3;
          S.shake = 0.1;
          sfx("hit");
        }
        S.hint = Math.abs(S.a) > 0.07 ? (S.keys ? "Hold " : "Slide ") + (S.a > 0 ? "left" : "right") : "";
        if (!S.cup) end(S, 0.1, ["Coffee everywhere", "", "", ""]);
        else if (S.t > S.T)
          end(S, [0, 0.3, 0.5, 0.68, 0.87, 1][S.cup], ["Coffee everywhere", "He drank what was left", "He is awake", "He can hear colors"]);
      },
      bar: (S) => ["Hallway", 1 - S.t / S.T],
      tap(S, X) {
        S.u_ = cl((X - S.W / 2) / (Math.min(S.W, 560) * 0.32), -1, 1);
      },
      drag(S, X) {
        this.tap(S, X);
      },
      up(S) {
        S.u_ = 0;
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.u_ = -0.8;
        if (k === "ArrowRight" || k === "d") S.u_ = 0.8;
      },
      keyup(S) {
        S.u_ = 0;
      },
      draw(S) {
        const { W, H, u } = S,
          hz = H * 0.36,
          k = 0.52 + (S.t / S.T) * 0.62,
          X = W / 2;
        wall(S, "hall", () => {
          c.fillStyle = "#b9aa8d";
          c.fillRect(0, 0, W, H);
          // floor boards run to the couch
          poly([X - 120 * u, hz + 40 * u, X + 120 * u, hz + 40 * u, W + 200 * u, H, -200 * u, H], "#8d6b48", 1.4);
          for (let i = -7; i < 8; i++) line([X + i * 17 * u, hz + 40 * u, X + i * 75 * u, H], 1, "#6d5034");
          box(X - 120 * u, hz - 130 * u, 240 * u, 170 * u, "#c9bb9e", 1.6);
          [-1, 1].forEach((d) => {
            poly([X + d * 120 * u, hz - 130 * u, X + d * 700 * u, -H * 0.5, X + d * 700 * u, H * 1.1, X + d * 120 * u, hz + 40 * u], "#a8977a", 1.6);
            // trophy cases down both walls
            poly(
              [X + d * 142 * u, hz - 80 * u, X + d * 200 * u, hz - 118 * u, X + d * 200 * u, hz + 70 * u, X + d * 142 * u, hz + 32 * u],
              "#6b5a45",
              1.6,
            );
            poly(
              [X + d * 148 * u, hz - 66 * u, X + d * 194 * u, hz - 96 * u, X + d * 194 * u, hz + 20 * u, X + d * 148 * u, hz + 6 * u],
              "#d6cbb0",
              1,
            );
            oval(X + d * 170 * u, hz - 20 * u, 7 * u, 13 * u, "#c9a548", 1.2);
          });
          hatch(0, 0, W, hz - 60 * u, "rgba(70,50,30,.14)", 6);
          txt("BAND ROOM", X, hz - 108 * u, 15 * u, "#5d4a33");
        });
        // the couch, the tuba player, the tuba
        put(X, hz + 34 * u, u * k, 0, () => {
          box(-94, -58, 188, 40, "#6f5a63", 1.8, 9);
          box(-100, -26, 200, 34, "#7f6872", 1.8, 7);
          [-1, 1].forEach((d) => box(d * 97 - 11, -44, 22, 52, "#6f5a63", 1.8, 8));
          const br = S.calm ? 0 : Math.sin(S.ct * 1.8) * 1.4,
            wake = S.q != null && S.q >= 0.6;
          // lying down, one shoe off
          limb(8, -34, 60, -32, 9, 7, "#2f3440", 1.5);
          limb(60, -32, 98, -30, 7, 5, "#2f3440", 1.5);
          blob([98, -40, 108, -42, 110, -22, 98, -24], "#efe6d2", 1.4);
          blob([-52, -48 - br, 0, -52 - br, 16, -44, 14, -24, -52, -24], S.mc[0][0], 1.6);
          line([-46, -46 - br, 6, -28], 3, "#e9e2d1", 0.8);
          if (!wake) head(-66, -42, 11, { sk: SKN[2], hr: "afro", lids: [1, 1], op: 0.35, rot: -1.2 });
          else head(-60, -66, 11, { sk: SKN[2], hr: "afro", lids: [0.25, 0.4], mo: 0.7 });
          // the tuba is asleep on top of him
          oval(24, -58 - br * 0.6, 23, 15, "", 0);
          c.lineWidth = 8.5;
          c.strokeStyle = INK;
          c.stroke();
          c.lineWidth = 6;
          c.strokeStyle = "#c39d49";
          c.stroke();
          poly([42, -66, 74, -92, 82, -70, 48, -54], "#c39d49", 1.6);
          oval(79, -82, 6, 14, "#8f7430", 1.6, -0.5);
          if (!wake) label("zz", -88, -72 - br * 2, 13);
        });
        // your tray, seen the way you see it
        const ty = H * 0.72,
          tw = Math.min(W * 0.76, 430 * u);
        put(X, ty, 1, S.a, () => {
          oval(0, 12 * u, tw * 0.5, 26 * u, "#5a3e28", 2);
          oval(0, 7 * u, tw * 0.5, 24 * u, "#8a6440", 1.6);
          oval(0, 7 * u, tw * 0.45, 19 * u, "#7a5636", 0);
          const n = S.cup;
          for (let i = 0; i < n; i++) {
            const x = ((i - (n - 1) / 2) * tw * 0.17 + S.a * 60 * u) | 0,
              y = (i % 2 ? 11 : -1) * u;
            c.save();
            c.translate(x, y);
            c.scale(u, u);
            c.rotate(-S.a * 0.35);
            poly([-17, -50, 17, -50, 13, 4, -13, 4], "#efe7d4", 1.6);
            poly([5, -50, 17, -50, 13, 4, 4, 4], "#d3c8b0", 0);
            poly([-16, -34, 16, -34, 14, -12, -14, -12], S.mc[0][0], 1);
            oval(0, -50, 18, 5, "#33302c", 1.5);
            c.restore();
          }
        });
        // both hands
        [-1, 1].forEach((d) => {
          const hx = X + d * Math.cos(S.a) * tw * 0.47,
            hy = ty + d * Math.sin(S.a) * tw * 0.47 + 14 * u;
          limb(X + d * tw * 0.62, H + 30, hx + d * 8 * u, hy + 20 * u, 34 * u, 21 * u, S.mc[0][0], 2);
          blob(
            [
              hx - 20 * u,
              hy + 16 * u,
              hx - 16 * u,
              hy - 9 * u,
              hx + 14 * u,
              hy - 10 * u,
              hx + 23 * u,
              hy + 10 * u,
              hx + 12 * u,
              hy + 30 * u,
              hx - 12 * u,
              hy + 30 * u,
            ],
            SKN[1],
            1.8,
          );
          for (let i = 0; i < 3; i++) line([hx + (-9 + i * 9) * u, hy - 7 * u, hx + (-8 + i * 9) * u, hy + 5 * u], 1.4, dk(SKN[1], 0.45));
        });
        // the slider your thumb is on, and the way it should go
        if (S.q == null) {
          const w = Math.min(W * 0.32, 180 * u),
            y = H - 34 * u,
            nd = Math.abs(S.a) > 0.05 ? -Math.sign(S.a) : 0;
          box(X - w - 16 * u, y - 13 * u, w * 2 + 32 * u, 26 * u, NK, 0, 13 * u);
          if (nd) way(X + nd * (w - 6 * u), y - 46 * u, 26 * u, nd < 0 ? Math.PI : 0, 1);
          oval(X + S.u_ * w, y, 24 * u, 24 * u, GLD, 4 * u);
        }
      },
      bot(S, p) {
        // sees the tray a little late, and pushes the other way
        S.see = S.see || [];
        S.see.push([S.t, S.a, S.va]);
        let v = S.see[0];
        while (S.see.length > 1 && S.see[0][0] < S.t - p.rt * 0.72) v = S.see.shift();
        if (S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.05;
        const e = nz(S, "a" + Math.floor(S.t * 2.5), p.sd * 3.4),
          w = cl(-(v[1] * 3.6 + v[2] * 1.5) + e, -1, 1),
          kh = w > 0.22 ? "ArrowRight" : w < -0.22 ? "ArrowLeft" : "";
        return { x: S.W / 2 + w * Math.min(S.W, 560) * 0.32, y: S.H * 0.8, hold: 1, kh };
      },
    },
  );

  // ---- a drumline, answered
  scn(
    "drum",
    {
      n: "Drumline, call and answer",
      go: "Listen, then play it back",
      on: () => 1.1,
      how: "Their drumline plays a bar. Play it back on the same drums, in time.",
      pc: "Their drumline plays a bar. Play it back in time. Left arrow is the snare, up the tenors, right the bass.",
      pcgo: "Listen, then play it back",
      win: { fans: 2, mo: 10 },
      ok: { mo: 6 },
      tx: [
        "Their drumline kept playing so yours would not have to hear it. They have the momentum.",
        "It was a rhythm. It was not theirs.",
        "Bar for bar. Their snare nodded at yours.",
        "You gave it back better. Their drum major is looking at the ground.",
      ],
      cost: { mo: -5 },
    },
    {
      init(S) {
        S.rd = 0;
        S.pt = 0;
        S.all = 0;
        S.sl = lv(S, 0.3, 0.235, 0.205) / (1 + S.dep * 0.1);
        S.hd = [-9, -9, -9];
        S.th = [-9, -9, -9];
        this.next(S);
      },
      next(S) {
        const n = lv(S, [3, 4, 5], [4, 5, 6], [5, 6, 7])[S.rd];
        const a = [1, 2, 3, 4, 5, 6, 7].sort((x, y) => hsh(S.seed + S.rd * 9, x) - hsh(S.seed + S.rd * 9, y)).slice(0, n - 1);
        S.nt_ = [0, ...a.sort((x, y) => x - y)].map((s, i) => ({ s, d: Math.floor(hsh(S.seed + S.rd * 7, i + 40) * 3), v: null }));
        S.all += n;
        S.ph = "call";
        S.t0 = S.t + 0.55;
        S.hint = `Bar ${S.rd + 1} of 3. Listen`;
      },
      step(S) {
        if (S.q != null) return;
        const b = (S.t - S.t0) / S.sl;
        if (S.ph === "call") {
          S.nt_.forEach((n) => {
            if (!n.c && b >= n.s) {
              n.c = 1;
              S.th[n.d] = S.ct;
              sfx(n.d === 2 ? "kick" : n.d ? "hit" : "tick");
            }
          });
          if (b > 8) {
            S.ph = "ans";
            S.t0 += 8 * S.sl + S.sl * 2;
            S.hint = "Your bar";
          }
        } else {
          S.nt_.forEach((n) => {
            if (n.v == null && b > n.s + 0.95) n.v = 0;
          });
          if (b > 8.6) {
            S.nt_.forEach((n) => (S.pt += n.v || 0));
            if (++S.rd > 2) end(S, S.pt / S.all, ["Lost the beat", "Close to a rhythm", "Bar for bar", "Took their song"]);
            else this.next(S);
          }
        }
      },
      go(S, d) {
        if (S.q != null || d < 0 || d > 2) return;
        S.hd[d] = S.ct;
        sfx(d === 2 ? "kick" : d ? "hit" : "tick");
        if (S.ph !== "ans") return;
        const b = (S.t - S.t0) / S.sl,
          n = S.nt_.filter((n) => n.v == null && Math.abs(b - n.s) < 0.95).sort((x, y) => Math.abs(b - x.s) - Math.abs(b - y.s))[0];
        if (!n) {
          S.pt -= 0.35;
          return;
        }
        const e = Math.abs(b - n.s) * S.sl;
        n.v = n.d !== d ? 0 : e < 0.1 ? 1 : e < 0.17 ? 0.72 : 0.35;
        if (n.d !== d) note(S, "Other drum", ...this.dr(S, d).slice(0, 2), 0);
      },
      dr(S, d) {
        const w = Math.min(S.W / 3, 200 * S.u),
          r = w * 0.44;
        return [S.W / 2 + (d - 1) * w, S.H - 74 * S.u - r * 0.8 - (d === 1 ? 14 * S.u : 0), r];
      },
      tap(S, X, Y) {
        if (Y < S.H * 0.52) return;
        this.go(S, cl(Math.floor((X - S.W / 2) / Math.min(S.W / 3, 200 * S.u) + 1.5), 0, 2));
      },
      key(S, k) {
        const d = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2 }[k];
        if (d != null) this.go(S, d);
      },
      draw(S) {
        const { W, H, u } = S,
          DC = ["#e6decb", "#c39d49", "#a34a38"],
          fl = H * 0.43;
        wall(S, "plaza", () => {
          shade(0, H * 0.34, "#c9cdc4", "#e6dbc0");
          trees(H * 0.24, W, 52 * u, "#7db364", 9);
          // the stadium wall with its arches
          c.fillStyle = "#a97a5c";
          c.fillRect(0, H * 0.13, W, H * 0.24);
          hatch(0, H * 0.13, W, H * 0.24, "rgba(80,40,24,.22)", 4, 0);
          for (let x = 14 * u, i = 0; x < W; x += 92 * u, i++) {
            c.beginPath();
            c.moveTo(x, H * 0.37);
            c.lineTo(x, H * 0.235);
            c.arc(x + 30 * u, H * 0.235, 30 * u, Math.PI, 0);
            c.lineTo(x + 60 * u, H * 0.37);
            c.closePath();
            pen("#4c3d36", 1.6);
          }
          box(-4, H * 0.115, W + 8, 14 * u, "#cbbca0", 1.4);
          c.fillStyle = "#b3a894";
          c.fillRect(0, H * 0.37, W, H);
          for (let i = 1; i < 12; i++) line([0, H * 0.37 + i * i * 5 * u, W, H * 0.37 + i * i * 5 * u], 0.8, "#94897a");
          for (let i = -8; i < 9; i++) line([W / 2 + i * 40 * u, H * 0.37, W / 2 + i * 120 * u, H], 0.8, "#94897a");
        });
        // their three
        [0, 1, 2].forEach((d) => {
          const x = W / 2 + (d - 1) * Math.min(W * 0.31, 170 * u),
            hit = cl(1 - (S.ct - S.th[d]) / 0.16, 0, 1),
            [A, B] = S.mc[1];
          guy(x, fl, 176 * u, {
            sk: SKN[[3, 0, 5][d]],
            hr: "shako",
            hat: A,
            pl: B,
            top: "band",
            sh: A,
            pt: dk(B, 0.1),
            hands: [
              [-10, -60 - (S.calm ? 0 : 5)],
              [10, -60 - hit * 14],
            ],
            look: 0,
            brow: 0.5,
            held() {
              if (d === 2)
                (oval(0, -52, 21, 21, DC[2], 1.4), oval(-2, -52, 16, 17, "#e6decb", 1), hit && oval(-2, -52, 16, 17, "rgba(255,240,190,.8)", 0));
              else if (d === 1)
                [-13, 0, 13].forEach((q) => (box(q - 7, -56, 14, 15, DC[1], 1.2, 1), oval(q, -56, 7, 2.6, hit && !q ? "#fff" : "#efe7d4", 1)));
              else (box(-13, -56, 26, 13, "#b7bcc0", 1.2, 1), oval(0, -56, 13, 3.8, hit ? "#fff" : "#efe7d4", 1.1));
              line([-10, -62, -3, -57], 1.5, "#8a6a42", 0.6);
              line([10, -62 - hit * 14, 3, -57 - hit * 4], 1.5, "#8a6a42", 0.6);
            },
          });
        });
        // the bar on a strip of sheet music
        const sw = Math.min(W - 24, 560 * u),
          sx = W / 2 - sw / 2,
          sy = H * 0.475,
          sh = 86 * u,
          X = (s) => sx + sw * (0.1 + (s / 8) * 0.88);
        box(sx, sy, sw, sh, PAPER, 1.6);
        [0, 1, 2].forEach((i) => line([sx + 8, sy + sh * (0.25 + i * 0.25), sx + sw - 8, sy + sh * (0.25 + i * 0.25)], 0.9, "#8a7d66"));
        [0, 4, 8].forEach((s) => line([X(s) - sw * 0.03, sy + 8, X(s) - sw * 0.03, sy + sh - 8], 0.9, "#8a7d66"));
        const hide_ = S.ph === "ans" && S.diff > 0 && S.rd >= 3 - S.diff;
        S.nt_.forEach((n) => {
          if (S.ph === "call" && !n.c) return;
          const x = X(n.s),
            y = sy + sh * (0.25 + n.d * 0.25);
          c.globalAlpha = hide_ && n.v == null ? 0.0 : S.ph === "ans" && n.v == null ? 0.55 : 1;
          oval(x, y, 12 * u, 9.4 * u, n.v == null ? INK : n.v > 0.6 ? "#207c22" : n.v > 0 ? "#b07a1e" : "#a33326", 0, -0.35);
          line([x + 10.4 * u, y, x + 10.4 * u, y - 28 * u], 2.6 * u, INK);
          c.globalAlpha = 1;
        });
        const b = (S.t - S.t0) / S.sl;
        if (b > -2 && b < 8.6 && S.q == null) {
          const x = X(Math.max(-0.6, b));
          line([x, sy - 5, x, sy + sh + 5], 2.4, S.ph === "ans" ? "#a33326" : "#8a7d66");
        }
        if (S.q == null) slab(S.ph === "ans" ? "YOUR TURN" : "LISTEN", W / 2, sy + sh + 42 * u, 44 * u, S.ph === "ans" ? GLD : "#ffffff");
        // yours, from above
        [0, 1, 2].forEach((d) => {
          const [x, y, r] = this.dr(S, d),
            h = cl(1 - (S.ct - S.hd[d]) / 0.15, 0, 1);
          oval(x + 4, y + r * 0.34, r * 1.02, r * 0.86, "rgba(40,28,14,.35)", 0);
          oval(x, y + r * 0.16, r, r * 0.84, d === 2 ? S.mc[0][0] : DC[d], 2);
          oval(x, y, r, r * 0.84, dk(d === 2 ? S.mc[0][0] : DC[d], 0.2), 1.8);
          oval(x, y, r * 0.88, r * 0.73, h > 0 ? "#fffaf0" : "#e9e0cc", 1.2);
          oval(x, y, r * (0.3 + h * 0.3), r * (0.25 + h * 0.25), h > 0 ? "rgba(163,51,38,.35)" : "rgba(120,100,70,.16)", 0);
          for (let i = 0; i < 8; i++) oval(x + Math.cos((i / 8) * TAU) * r * 0.94, y + Math.sin((i / 8) * TAU) * r * 0.785, 2.4, 2.4, "#cfc8b8", 0.8);
          // on the first bar the next drum lights up
          const nx_ = S.ph === "ans" && !S.rd && S.nt_.find((n) => n.v == null);
          if (nx_ && nx_.d === d) {
            c.beginPath();
            c.ellipse(x, y, r * 1.08, r * 0.92, 0, 0, TAU);
            c.lineWidth = 8 * u;
            c.strokeStyle = "#ffffff";
            c.stroke();
          }
          if (S.keys) way(x, y + r * 1.24, 17 * u, [Math.PI, -Math.PI / 2, 0][d], 0);
          const q = (1 - h) * 26 * u;
          line([x + r * 0.9, y + r * 0.95, x + r * 0.14, y - q * 0.7], 5.4 * u, "#a57f4e", 1.4);
          oval(x + r * 0.1, y - q * 0.75, 5 * u, 4 * u, "#c9a77a", 1.2);
          txt(["Snare", "Tenors", "Bass"][d], x, y + r * 0.43, 17 * u, "#5c4c36");
        });
      },
      bot(S, p) {
        if (S.ph !== "ans") return;
        const b = (S.t - S.t0) / S.sl,
          i = S.nt_.findIndex((n) => n.v == null);
        if (i < 0) return;
        const n = S.nt_[i],
          id = S.rd * 10 + i;
        if (n.bt) return;
        if (b * S.sl >= n.s * S.sl + nz(S, id, p.sd * 1.7) + 0.01) {
          n.bt = 1;
          const d = slip(S, id, p.er * 1.3) ? (n.d + 1) % 3 : n.d,
            [x, y] = this.dr(S, d);
          return { x, y, k: ["ArrowLeft", "ArrowUp", "ArrowRight"][d] };
        }
      },
    },
  );

  // ---- the flag, the tunnel, and a great deal of smoke
  scn(
    "flag",
    {
      n: "Run the flag out",
      go: "Slide to steer around people",
      on: (x) => (x.home ? 1.8 : 0.4),
      how: "You are in front with the flag and the smoke machine is winning. Slide to steer around people.",
      pc: "You are in front with the flag and the smoke machine is winning. Hold left or right to steer around people.",
      pcgo: "Hold left or right to steer",
      win: { fans: 2, mo: 12 },
      ok: { mo: 7 },
      tx: [
        "You wrapped a photographer in the flag. The picture won something. Fans down 1.",
        "The flag made it. Most of you made it.",
        "Out of the smoke, flag high, nobody hurt. The place is up.",
        "Forty yards at a dead run and not one bump. They will use that clip for years.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        S.x = 0;
        S.to = 0;
        S.kd = 0;
        S.ob = [];
        S.nx = 0;
        S.n = 0;
        S.ok = 0;
        S.T = 13;
        S.stum = -9;
        S.v = lv(S, 5.8, 6, 7) * deep(S);
      },
      step(S, dt) {
        if (S.kd) S.to = S.x + S.kd * 0.8;
        S.x = cl(S.x + cl(S.to - S.x, -1, 1) * dt * (S.t - S.stum < 0.5 ? 2.4 : 5.6), -2.08, 2.08);
        S.ob.forEach((o) => (o.z -= S.v * dt));
        if (S.q != null) return;
        S.nx -= dt;
        if (S.nx <= 0 && S.t < S.T - 1.9) {
          S.nx = lv(S, 1.1, 0.95, 0.82) / deep(S);
          const h = hsh(S.seed, S.n * 3),
            a = cl(S.x + (hsh(S.seed, S.n * 3 + 1) - 0.5) * 0.9, -2, 2);
          S.ob.push({ x: a, z: S.n ? 13 : 8.5, k: Math.floor(h * 5), n: S.n });
          // and somebody on the side you would rather go
          if (S.n > 1 && hsh(S.seed, S.n * 3 + 2) < lv(S, 0.2, 0.45, 0.65)) {
            const d = a > 0 ? -1 : 1;
            S.ob.push({ x: cl(a + d * 1.45, -2.08, 2.08), z: 15, k: Math.floor(h * 97) % 5, n: S.n, two: 1 });
          }
          S.n++;
        }
        for (const o of S.ob) {
          if (o.d || o.z > 1.05) continue;
          o.d = 1;
          const hit = Math.abs(o.x - S.x) < 0.54;
          if (hit && S.t - S.stum > 0.35) {
            S.bad = (S.bad || 0) + 1;
            S.stum = S.t;
            S.shake = 0.18;
            note(S, ["Photographer", "Sorry, ma'am", "Water boy", "That was the mayor", "Cable guy"][o.k], S.W / 2, S.H * 0.42, 0);
            sfx("hit");
          }
        }
        S.ob = S.ob.filter((o) => o.z > 0.2);
        S.hint = "";
        if (S.t > S.T) end(S, 1 - (S.bad || 0) * lv(S, 0.2, 0.145, 0.135), ["Tangled up", "Made it, mostly", "Flag is out", "Clean run"]);
      },
      bar: (S) => ["To midfield", 1 - S.t / S.T],
      tap(S, X) {
        S.to = cl(((X - S.W / 2) / (Math.min(S.W, 620 * S.u) / 2)) * 2.4, -2.08, 2.08);
      },
      drag(S, X) {
        this.tap(S, X);
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.kd = -1;
        if (k === "ArrowRight" || k === "d") S.kd = 1;
      },
      keyup(S, k) {
        if (/Left|a/.test(k) && S.kd < 0) S.kd = 0;
        if (/Right|d/.test(k) && S.kd > 0) S.kd = 0;
        if (!S.kd) S.to = S.x;
      },
      at_(S, x, z) {
        const k = (S.H * 0.52) / (z + 0.35),
          s = Math.min(S.W, 620 * S.u) / 2 / 2.6 / ((S.H * 0.52) / 1.4);
        return [S.W / 2 + x * k * s, S.H * 0.3 + k * 0.92, (k / ((S.H * 0.52) / 1.4)) * S.u];
      },
      who(o, x, y, s) {
        const h = 176 * s,
          g = body(o.n * 3 + (o.two ? 1 : 0), {});
        if (o.k === 0)
          guy(x, y, h, {
            ...g,
            sit: 1,
            top: "jacket",
            sh: "#537242",
            pt: "#4a4438",
            kn: [1, 1],
            feet: [
              [-9, 0],
              [12, 0],
            ],
            hands: [
              [-3, -52],
              [4, -52],
            ],
            held: () => (box(-7, -60, 14, 10, "#1f1e20", 1, 1), oval(0, -55, 4.4, 4.4, "#4f5a66", 1.2)),
          });
        else if (o.k === 1)
          guy(x, y, h * 0.95, {
            ...g,
            hr: "bun",
            w: 0.86,
            top: "tee",
            sh: "#d8cdb6",
            pt: "#7d5d50",
            hands: [
              [-19, -92],
              [19, -92],
            ],
            held: (H) => H.forEach((q) => oval(q[0], q[1] - 3, 7, 7, "#c9b98f", 1.2)),
          });
        else if (o.k === 2)
          guy(x, y, h * 0.86, {
            ...g,
            top: "tee",
            sh: "#e6dfd0",
            pt: "#565c66",
            shorts: 1,
            hands: [
              [-12, -46],
              [12, -46],
            ],
            held: () => (box(-18, -46, 9, 14, "#5d7f92", 1.1, 2), box(10, -46, 9, 14, "#5d7f92", 1.1, 2)),
          });
        else if (o.k === 3)
          guy(x, y, h * 1.02, {
            ...g,
            sk: SKN[6],
            hr: "short",
            hc: "#a39c90",
            top: "jacket",
            sh: "#3b4252",
            pt: "#3b4252",
            fat: 1,
            hands: [
              [-10, -56],
              [18, -80],
            ],
          });
        else
          guy(x, y, h, {
            ...g,
            hr: "cap",
            hat: "#33373f",
            top: "tee",
            sh: "#3b3f45",
            pt: "#4a4438",
            hands: [
              [-14, -48],
              [11, -58],
            ],
            held: () => line([11, -58, 20, -30, 34, -4, 70, 0], 2, "#1d1c1b", 0, 1),
          });
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          hz = H * 0.3;
        wall(S, "bowl", () => {
          shade(0, hz, "#a9b4b6", "#ded4bb");
          crowd(-10, H * 0.06, W + 20, hz - H * 0.09, [A, A, B, A], 14 * u, 4);
          c.fillStyle = "rgba(30,22,14,.2)";
          c.fillRect(0, H * 0.05, W, hz - H * 0.08);
          c.fillStyle = dk(A, 0.12);
          c.fillRect(0, hz - 16 * u, W, 17 * u);
          lawn(0, hz, W, H, 8);
          for (let i = 0; i < 8; i++) {
            const y = this.at_(S, 0, 0.8 + i * 2)[1];
            c.fillStyle = "rgba(232,225,208,.75)";
            c.fillRect(0, y, W, Math.max(1, 7 * u * (2 / (1 + i * 2))));
          }
          [-1, 1].forEach((d) => line([W / 2 + d * 26 * u, hz - 2, W / 2 + d * 26 * u, hz - 96 * u], 3 * u, "#cfae52", 1));
          line([W / 2 - 26 * u, hz - 34 * u, W / 2 + 26 * u, hz - 34 * u], 3 * u, "#cfae52", 1);
        });
        S.ob
          .filter((o) => o.z > 0.4)
          .sort((a, b) => b.z - a.z)
          .forEach((o) => {
            const [x, y, s] = this.at_(S, o.x, o.z);
            c.globalAlpha = cl((13 - o.z) / 5, 0, 1);
            this.who(o, x, y, s);
            c.globalAlpha = 1;
          });
        // smoke, thick at the far end
        for (let i = 0; i < 12; i++) {
          const z = 2.6 + ((i * 1.1 + 40 - S.t * 2.4) % 13.2),
            [x, y, s] = this.at_(S, (hsh(i, 7) - 0.5) * 7, z);
          c.globalAlpha = 0.34 * cl((z - 2.4) / 4, 0, 1);
          oval(x + (S.calm ? 0 : Math.sin(S.ct + i) * 12), y - 60 * s, 170 * s, 88 * s, "#ece5d5", 0);
        }
        c.globalAlpha = 1;
        // the man with the flag
        const [x, y, s] = this.at_(S, S.x, 1.05),
          st = S.t - S.stum < 0.45,
          a = S.ct * 13,
          t = (S.to - S.x) * 0.06;
        guy(x, y, 236 * s, {
          back: 1,
          sk: SKN[0],
          hr: "fade",
          top: "jersey",
          sh: pr(S.kt[0].j),
          num: 1,
          nc: S.kt[0].num,
          pt: pr(S.kt[0].p),
          ...walk(a, 1.5),
          rot: st ? Math.sin(S.ct * 22) * 0.13 : t,
          hands: [
            [-5, -72],
            [8, -88],
          ],
          behind() {
            const dr = st ? 0.5 : 0;
            put(3, -72, 1, 0.1 + dr, () => {
              line([0, 30, 0, -112], 2.4, "#8a6a42", 1);
              c.beginPath();
              const w = 104,
                f = (q, z) => -110 + z * 58 + Math.sin(q * 5 - (S.calm ? 0 : S.ct * 9)) * 5 * q + q * 7;
              for (let q = 0; q <= 1.01; q += 0.1) c.lineTo(-q * w, f(q, 0));
              for (let q = 1; q >= -0.01; q -= 0.1) c.lineTo(-q * w, f(q, 1));
              c.closePath();
              pen(A, 1.6);
              txt(T[S.me].a.length > 3 ? T[S.me].a[0] : T[S.me].a, -w * 0.5, f(0.5, 0.5), 38, B, "center", 900);
            });
          },
        });
      },
      bot(S, p) {
        if (S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.06;
        const a = S.ob.filter((o) => !o.d && o.z < 13 - p.rt * 14 && o.z > 1);
        let best = S.x,
          bd = -1e9;
        for (let x = -2.3; x < 2.35; x += 0.1) {
          let v = -Math.abs(x - S.x) * 0.5 - Math.abs(x) * 0.1;
          a.forEach((o) => {
            const g = Math.abs(o.x + nz(S, "o" + o.n + (o.two || ""), p.sd * 5) - x);
            if (g < 0.78) v -= ((0.78 - g) * 26) / (o.z * 0.5 + 1);
          });
          if (v > bd) ((bd = v), (best = x));
        }
        const d = best - S.x;
        return {
          x: S.W / 2 + (best / 2.6) * (Math.min(S.W, 620 * S.u) / 2),
          y: S.H * 0.8,
          hold: 1,
          kh: Math.abs(d) < 0.12 ? "" : d < 0 ? "ArrowLeft" : "ArrowRight",
        };
      },
    },
  );

  // small printed symbols, 40 units wide, for sideline boards
  const SYM = {
    star() {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          q = i % 2 ? 8 : 19;
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.closePath();
      pen("#b8912f", 1.4);
    },
    boat: () => (
      poly([-18, 6, 18, 6, 12, 15, -12, 15], "#7a4a34", 1.4),
      poly([-1, 4, -1, -17, -15, 4], "#d6cbb0", 1.4),
      poly([2, 4, 2, -13, 13, 4], "#a34a38", 1.4)
    ),
    boot: () => blob([-9, -18, 5, -18, 5, 2, 18, 6, 18, 16, -10, 16, -8, 0], "#6b4a2e", 1.4),
    fish: () => (
      blob([-14, 0, -2, -11, 12, -6, 16, 0, 12, 6, -2, 11], "#5d7f92", 1.4),
      poly([-12, 0, -20, -9, -20, 9], "#5d7f92", 1.4),
      oval(9, -2, 1.7, 1.7, INK, 0)
    ),
    key: () => (
      oval(-9, 0, 8, 8, "", 0),
      (c.lineWidth = 5),
      (c.strokeStyle = "#8f7430"),
      c.stroke(),
      line([0, 0, 18, 0], 5, "#8f7430"),
      line([12, 0, 12, 7], 4, "#8f7430"),
      line([18, 0, 18, 8], 4, "#8f7430")
    ),
    moon() {
      c.beginPath();
      c.arc(0, 0, 17, 0.9, 5.4);
      c.arc(8, -2, 12.5, 4.9, 1.35, true);
      c.closePath();
      pen("#8b93a8", 1.4);
    },
    crown: () => poly([-17, 12, -17, -9, -8, 1, 0, -15, 8, 1, 17, -9, 17, 12], "#b8912f", 1.4),
    house: () => (box(-12, -3, 24, 18, "#a34a38", 1.4), poly([-18, -2, 0, -17, 18, -2], "#4a4a50", 1.4), box(-4, 4, 8, 11, PAPER, 1)),
    bell: () => (blob([-15, 11, -10, -4, -8, -17, 8, -17, 10, -4, 15, 11], "#b8912f", 1.4), oval(0, 13, 4, 3.4, "#7a5f1e", 1.2)),
    tree: () => (box(-3, 5, 6, 12, "#6b4a2e", 1.2), blob([-15, 7, -13, -6, 0, -19, 13, -6, 15, 7], "#3d902a", 1.4)),
  };
  const SK_ = Object.keys(SYM);

  // ---- their signal boards, from the bushes
  scn(
    "sign",
    {
      n: "Read their boards",
      go: "Slide the binoculars onto a board",
      on: () => 0, // out of the rotation, kept for old saves
      how: "Three of their signals matter today. Slide the binoculars onto those boards and hold still to read them.",
      pc: "Three of their signals matter today. Move the binoculars onto those boards with the arrows and hold still to read them.",
      pcgo: "Arrows move the binoculars",
      win: {
        f: [
          ["pd", 3, "h"],
          ["rd", 2, "h"],
        ],
      },
      ok: { f: [["pd", 2, "h"]] },
      tx: [
        "You wrote down the lunch order. Eleven turkey, one ham.",
        "Two of three. One of them was a poster for a car wash.",
        "All three signals. Your coordinator has stopped asking where you were.",
        "Every signal, with time to finish your sandwich in the bush.",
      ],
    },
    {
      init(S) {
        const h = (i) => hsh(S.seed, i),
          a = [...SK_].sort((x, y) => h(SK_.indexOf(x) + 3) - h(SK_.indexOf(y) + 3));
        S.n = lv(S, 7, 8, 10);
        S.want = a.slice(0, 3);
        const at = [...Array(10).keys()].sort((x, y) => h(x + 40) - h(y + 40)).slice(0, S.n);
        S.men = at.map((g, i) => ({ g, s: a[i], o: h(i + 60) * 4, i }));
        S.men.forEach((m) => (m.p = [((m.g % 5) + 0.5) / 5 - 0.5 + (h(m.g + 70) - 0.5) * 0.05, m.g < 5 ? 0.3 : S.W > S.H * 1.25 ? 0.57 : 0.49]));
        S.got = [];
        S.sx = S.tx = 0;
        S.sy = S.ty = 0.6;
        S.rd = 0;
        S.on_ = null;
        S.T = lv(S, 15, 11, 9.5) * (S.W > 700 * S.u ? 1.12 : 1);
        S.kd = [0, 0];
      },
      wd: (S) => Math.min(S.W * 1.04, 1000 * S.u),
      pos(S, m) {
        return [S.W / 2 + m.p[0] * this.wd(S), m.p[1] * S.H];
      },
      up_(S, m) {
        // boards go up and come down
        const t = (S.t + m.o) % 4.2;
        return t < 3 ? Math.min(1, t * 6) : Math.max(0, 1 - (t - 3) * 6);
      },
      step(S, dt) {
        if (S.q != null) return;
        if (S.kd[0] || S.kd[1]) {
          S.tx = cl(S.sx + S.kd[0] * 0.17, -0.5, 0.5);
          S.ty = cl(S.sy + S.kd[1] * 0.13, 0.15, 0.75);
        }
        const k = Math.min(1, dt * 7.5);
        S.sx += (S.tx - S.sx) * k;
        S.sy += (S.ty - S.sy) * k;
        const X = S.W / 2 + S.sx * this.wd(S) + (S.calm ? 0 : Math.sin(S.ct * 1.9) * 4),
          Y = S.sy * S.H;
        let n = null;
        S.men.forEach((m) => {
          const [x, y] = this.pos(S, m);
          if (Math.hypot(x - X, y - 70 * S.u * 0.62 - Y) < 40 * S.u && this.up_(S, m) > 0.8 && !m.ok) n = m;
        });
        if (n !== S.on_) {
          S.on_ = n;
          S.rd = 0;
        }
        if (n) {
          S.rd += dt / lv(S, 0.75, 0.9, 1.05);
          if (S.rd >= 1) {
            n.ok = 1;
            S.rd = 0;
            const y = S.want.includes(n.s);
            if (y) S.got.push(n.s);
            note(S, y ? "Got it" : "Means nothing", X, Math.max(Y - 120 * S.u, 120 * S.u), y);
            sfx(y ? "tick" : "cut");
          }
        }
        S.hint = S.on_ ? "Hold it there" : "";
        if (S.got.length > 2) end(S, 0.68 + 0.32 * cl(((S.T - S.t) / S.T) * 1.9, 0, 1), ["", "", "All three signals", "Read like a menu"]);
        else if (S.t > S.T) end(S, S.got.length * 0.24, ["Read the lunch order", "Not enough to go on", "", ""]);
      },
      bar: (S) => ["Walk-through", 1 - S.t / S.T],
      tap(S, X, Y) {
        S.tx = cl((X - S.W / 2) / this.wd(S), -0.5, 0.5);
        S.ty = cl((Y - (S.keys ? 0 : 96 * S.u)) / S.H, 0.1, 0.75);
      },
      drag(S, X, Y) {
        this.tap(S, X, Y);
      },
      key(S, k) {
        if (k === "ArrowLeft") S.kd[0] = -1;
        if (k === "ArrowRight") S.kd[0] = 1;
        if (k === "ArrowUp") S.kd[1] = -1;
        if (k === "ArrowDown") S.kd[1] = 1;
      },
      keyup(S, k) {
        if (/Left|Right/.test(k)) S.kd[0] = 0;
        if (/Up|Down/.test(k)) S.kd[1] = 0;
        if (!S.kd[0]) S.tx = S.sx;
        if (!S.kd[1]) S.ty = S.sy;
      },
      world(S, big) {
        const { W, H, u } = S,
          [A, B] = S.mc[1];
        wall(S, "far", () => {
          shade(0, H * 0.2, "#cdd2ca", "#e8dcc0");
          trees(H * 0.19, W, 50 * u, "#78ad65", 12);
          box(W * 0.1, H * 0.06, W * 0.34, H * 0.13, "#b8a68b", 1);
          for (let i = 0; i < 9; i++) line([W * (0.13 + i * 0.034), H * 0.07, W * (0.13 + i * 0.034), H * 0.185], 0.8, "#93836b");
          lawn(0, H * 0.19, W, H, 12);
          for (let i = 0; i < 7; i++) {
            c.fillStyle = "rgba(232,225,208,.7)";
            c.fillRect(0, H * (0.24 + i * 0.075), W, 1.6);
          }
        });
        [...S.men]
          .sort((a, b) => a.g - b.g)
          .forEach((m) => {
            const [x, y] = this.pos(S, m),
              up = this.up_(S, m),
              h = 76 * u;
            guy(x, y + 26 * u, h, {
              ...body(m.i * 5 + 2, { hr: m.i % 3 ? "cap" : "visor", hat: A }),
              top: "polo",
              sh: m.i % 2 ? A : B,
              pt: "#8a7b5f",
              hands: [
                [-9, -72 - up * 27],
                [9, -72 - up * 27],
              ],
              held() {
                if (up < 0.05) return;
                put(0, -92 - up * 22, up, 0, () => {
                  box(-20, -20, 40, 40, PAPER, 1.4, 2);
                  if (big) put(0, 0, 0.88, 0, SYM[m.s]);
                  else ((c.globalAlpha = 0.5), box(-9, -8, 18, 16, "#a89a7e", 0), (c.globalAlpha = 1));
                  if (m.ok)
                    line(S.want.includes(m.s) ? [-12, 2, -3, 12, 14, -12] : [-13, -13, 13, 13], 4, S.want.includes(m.s) ? "#207c22" : "#a33326");
                });
              },
            });
          });
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2 + S.sx * this.wd(S) + (S.calm ? 0 : Math.sin(S.ct * 1.9) * 4),
          Y = S.sy * H,
          r = 84 * u,
          Z = 1.75;
        this.world(S, 0);
        // the bush you are in
        c.drawImage(
          back(
            S,
            "bush",
            () => {
              for (let i = 0; i < 150; i++) {
                const e = hsh(i, 1),
                  x = e * W,
                  y = H * (0.74 + hsh(i, 2) * 0.28) - Math.abs(e - 0.5) * H * 0.22;
                put(x, y, u * (0.8 + hsh(i, 3) * 0.7), hsh(i, 4) * 6, () => {
                  blob([0, 0, 14, -9, 34, 0, 14, 9], ["#23501b", "#2b6121", "#1d4318", "#337225"][i % 4], 1);
                  line([4, 0, 28, 0], 0.8, "#163810");
                });
              }
            },
            W,
            H,
            1,
          ),
          0,
          0,
          W,
          H,
        );
        // what the glasses see
        c.save();
        c.beginPath();
        [-1, 1].forEach((d) => (c.moveTo(X + d * r * 0.42 + r, Y), c.arc(X + d * r * 0.42, Y, r, 0, TAU)));
        c.clip("nonzero");
        c.translate(X, Y);
        c.scale(Z, Z);
        c.translate(-X, -Y);
        this.world(S, 1);
        c.restore();
        // the barrels, as one outline
        const a = Math.acos(0.42);
        [
          [12 * u, "#26282c"],
          [3 * u, "#5b5f66"],
        ].forEach(([w, col]) => {
          c.beginPath();
          c.arc(X - r * 0.42, Y, r + 4 * u, a, TAU - a);
          c.arc(X + r * 0.42, Y, r + 4 * u, Math.PI + a, Math.PI - a);
          c.closePath();
          c.lineWidth = w;
          c.strokeStyle = col;
          c.stroke();
        });
        line([X - 9, Y, X + 9, Y], 1, "rgba(33,29,26,.5)");
        line([X, Y - 9, X, Y + 9], 1, "rgba(33,29,26,.5)");
        if (S.rd > 0) {
          c.beginPath();
          c.arc(X, Y, r * 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * S.rd);
          c.lineWidth = 5;
          c.strokeStyle = "#e8c46a";
          c.stroke();
        }
        // the three that matter, on an index card
        const w = 262 * u,
          y = 8 * u;
        box(W / 2 - w / 2, y, w, 62 * u, "#ffffff", 4 * u, 8 * u);
        slab("FIND", W / 2 - 92 * u, y + 32 * u, 27 * u, RED);
        S.want.forEach((s, i) =>
          put(W / 2 + (i * 58 - 24) * u, y + 31 * u, u * 1.15, 0, () => {
            c.globalAlpha = S.got.includes(s) ? 0.35 : 1;
            SYM[s]();
            c.globalAlpha = 1;
            if (S.got.includes(s)) line([-14, 2, -4, 12, 16, -13], 5, "#207c22");
          }),
        );
      },
      bot(S, p) {
        S.seen = S.seen || {};
        if (S.t < 0.3 + p.rt) return;
        // looks at each board in turn, knows a match when it sees one, comes back if the board was down
        if (!S.bm_ || S.bm_.ok || S.t > S.bu) {
          const a = S.men.filter((m) => !m.ok && !(S.seen[m.i] && !S.want.includes(m.s)));
          if (!a.length) return;
          const f = (m) => Math.abs(m.p[0] - S.sx) + Math.abs(m.p[1] - S.sy) * 0.8 + (S.men.indexOf(m) === S.men.indexOf(S.bm_) ? 3 : 0);
          S.bm_ = a.sort((x, y) => f(x) - f(y))[0];
          S.bu = S.t + 2.1;
          S.ba = null;
        }
        const m = S.bm_,
          [x, y] = this.pos(S, m),
          e = nz(S, "s" + m.i, p.sd * 90);
        if (S.on_ === m) {
          S.ba = S.ba || S.t;
          if (S.t - S.ba > p.rt * 1.3) S.seen[m.i] = 1;
          if (S.seen[m.i] && !S.want.includes(m.s) && !slip(S, "k" + m.i, p.er * 3)) S.bu = 0;
          else S.bu = S.t + 1;
        }
        const Y = y - 44 * S.u,
          X0 = S.W / 2 + S.sx * this.wd(S),
          dx = x + e - X0,
          dy = Y - S.sy * S.H;
        return {
          x: x + e,
          y: Y + (S.keys ? 0 : 96 * S.u),
          hold: 1,
          kh: Math.abs(dx) > 16 * S.u ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : Math.abs(dy) > 14 * S.u ? (dy < 0 ? "ArrowUp" : "ArrowDown") : "",
        };
      },
    },
  );

  // ---- free shirts at sixty miles an hour
  scn(
    "tee",
    {
      n: "T-shirt cannon",
      go: "Pull back, aim, let go",
      on: (x) => (x.home ? 1.3 : 0),
      how: "Pull back, aim, let go. The people waving want one, and they will not stand still.",
      pc: "Hold the mouse button, pull back, aim, let go. The people waving want one, and they will not stand still.",
      win: { fans: 4 },
      ok: { fans: 2 },
      tx: [
        "One went into a bass drum. One went into a nacho tray. Fans down 1.",
        "A few happy people and one very surprised usher.",
        "Shirts in hands, hands in the air. Nobody checks the size.",
        "You hit the top deck twice. A man proposed with one of those shirts.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        S.n = 7;
        S.ax = 0;
        S.pwr = 0;
        S.sh = [];
        S.pt = 0;
        S.tg = [0, 1, 2, 3].map((i) => this.fan(S, i));
        S.kd = 0;
        S.T = 19;
      },
      fan(S, i) {
        S.fn = (S.fn || 0) + 1;
        const h = (k) => hsh(S.seed + S.fn * 5, k);
        return { r: i % 4, x: (h(1) - 0.5) * 1.6, v: (h(2) < 0.5 ? -1 : 1) * (0.1 + h(3) * 0.16) * lv(S, 0.7, 1, 1.35) * deep(S), n: S.fn, b: S.t };
      },
      hw: (S) => Math.min(S.W * 0.48, 440 * S.u),
      ry: (S, r) => S.H * (0.53 - r * 0.115),
      land(S) {
        return [S.W / 2 + S.ax * this.hw(S), this.ry(S, cl(S.pwr, 0, 1.1) * 3.4 - 0.2)];
      },
      fire(S) {
        if (S.q != null || S.n < 1 || S.pwr < 0.025) return ((S.pwr = 0), void (S.ox = null));
        const [x, y] = this.land(S);
        S.n--;
        S.sh.push({ x, y, l: 0, c: S.n });
        S.kick = S.ct;
        puff(S, S.W / 2, S.H * 0.76, 7, "#e6decb", 90, 8);
        S.ox = null;
        S.pwr = 0;
        sfx("kick");
      },
      step(S, dt) {
        S.tg.forEach((f) => {
          f.x += f.v * dt;
          if (Math.abs(f.x) > 0.92) f.v = -Math.sign(f.x) * Math.abs(f.v);
        });
        if (S.kd) S.ax = cl(S.ax + S.kd * dt * 1.1, -1, 1);
        if (S.pmp) S.pwr = Math.min(1.1, S.pwr + dt * 0.95);
        const F = 0.62;
        for (const s of S.sh) {
          s.l += dt;
          if (s.l < F || s.d) continue;
          s.d = 1;
          let b = null,
            bd = 1e9;
          S.tg.forEach((f) => {
            const q = Math.hypot(S.W / 2 + f.x * this.hw(S) - s.x, (this.ry(S, f.r) - s.y) * 0.9);
            if (q < bd) ((bd = q), (b = f));
          });
          const ok = bd < lv(S, 42, 31, 27) * S.u * room(S, this.hw(S));
          if (ok) {
            S.pt += 1 + b.r * 0.07;
            const i = S.tg.indexOf(b);
            S.joy = { ...b, t: S.ct };
            S.tg[i] = this.fan(S, b.r);
          }
          note(
            S,
            ok
              ? ["Caught it", "He needed that", "Large, perfect", "Section 114 loves you"][s.c % 4]
              : bd < 80 * S.u
                ? "Short a row"
                : ["Nacho tray", "Off an usher", "Empty seat"][s.c % 3],
            s.x,
            s.y - 36 * S.u,
            ok,
          );
          sfx(ok ? "tick" : "cut");
        }
        S.sh = S.sh.filter((s) => s.l < F + 0.1);
        if (S.q != null) return;
        S.hint = `${S.n} shirt${S.n === 1 ? "" : "s"} left`;
        if ((!S.n && !S.sh.length) || S.t > S.T)
          end(S, S.pt / lv(S, 6.2, 6.6, 6.6), ["Mostly nachos", "A few happy people", "Shirts in hands", "The top deck knows you"]);
      },
      tap(S, X, Y) {
        S.ox = X;
        S.oy = Y;
      },
      drag(S, X, Y) {
        if (S.ox == null) ((S.ox = X), (S.oy = Y));
        S.ax = cl((S.ox - X) / (125 * S.u), -1, 1);
        S.pwr = cl((Y - S.oy) / (150 * S.u), 0, 1.1);
      },
      up(S) {
        this.fire(S);
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          hw = this.hw(S);
        wall(S, "deck", () => {
          c.fillStyle = "#8b8171";
          c.fillRect(0, 0, W, H);
          for (let r = 7; r >= -1; r--) {
            const y = this.ry(S, r);
            c.fillStyle = r % 2 ? "#9a8f7d" : "#a4998a";
            c.fillRect(0, y + 14 * u, W, H * 0.115);
            c.fillStyle = "rgba(40,30,20,.2)";
            c.fillRect(0, y + 14 * u, W, 5 * u);
            crowd(-8, y - 12 * u, W + 16, 22 * u, [A, "#d1c6ae", B, A, "#8d7f6b"], 23 * u, r * 13 + 7);
          }
          // the wall and the track
          c.fillStyle = dk(A, 0.08);
          c.fillRect(0, H * 0.61, W, 40 * u);
          line([0, H * 0.61, W, H * 0.61], 5 * u, "#c9c2b2", 1.6);
          for (let x = 20 * u; x < W; x += 260 * u)
            txt(`${T[S.me].n} ${T[S.me].k}`.toUpperCase(), x + 110 * u, H * 0.61 + 22 * u, 19 * u, on(A) === "#ffffff" ? "#f3ead8" : INK);
          c.fillStyle = "#9c5a45";
          c.fillRect(0, H * 0.61 + 40 * u, W, H);
          for (let i = 0; i < 4; i++) line([0, H * (0.7 + i * 0.075), W, H * (0.7 + i * 0.075)], 1.6, "#d8c9ae");
        });
        // the ones who want it
        const wv = S.calm ? 0 : S.ct * 9;
        [3, 2, 1, 0].forEach((r) =>
          S.tg
            .filter((f) => f.r === r)
            .forEach((f) => {
              const x = W / 2 + f.x * hw,
                y = this.ry(S, r),
                q = Math.sin(wv + f.n * 2) * 3;
              guy(x, y + 44 * u, 104 * u, {
                ...body(f.n * 7 + 3, {}),
                top: f.n % 2 ? "tee" : "hoodie",
                sh: "#efe6d2",
                nolegs: 1,
                ns: 1,
                hands: [
                  [-13 + q, -112],
                  [13 + q, -114],
                ],
                op: 0.7,
                look: 0,
                held: () => box(-12 + q, -132, 24, 14, "#b8412f", 1.2),
                body: (w, sy) => 0,
              });
              txt("HERE", x + q * 1.04 * u, y - 85 * u, 11 * u, "#fff");
            }),
        );
        if (S.joy && S.ct - S.joy.t < 0.9) {
          const f = S.joy;
          guy(W / 2 + f.x * hw, this.ry(S, f.r) + 44 * u, 104 * u, {
            ...body(f.n * 7 + 3, {}),
            top: "tee",
            sh: "#efe6d2",
            nolegs: 1,
            ns: 1,
            hands: [
              [-10, -104],
              [10, -104],
            ],
            op: 1,
            held: () => box(-11, -120, 22, 17, A, 1.2, 2),
          });
        }
        // where it is headed
        const cx_ = W / 2,
          cy = H * 0.78;
        if (S.pwr > 0.06 && S.q == null) {
          const [x, y] = this.land(S),
            n = S.diff > 1 ? 9 : 14;
          for (let i = 2; i < n; i++) {
            const t = i / 14;
            oval(cx_ + (x - cx_) * t, cy - 50 * u + (y - cy + 50 * u) * t - Math.sin(t * Math.PI) * 60 * u, 3 * u, 3 * u, PAPER, 1);
          }
          if (S.diff < 2) {
            c.beginPath();
            c.ellipse(x, y, 25 * u, 13 * u, 0, 0, TAU);
            c.lineWidth = 3;
            c.strokeStyle = PAPER;
            c.stroke();
          }
        }
        S.sh.forEach((s) => {
          const t = Math.min(1, s.l / 0.62);
          put(
            cx_ + (s.x - cx_) * t,
            cy - 50 * u + (s.y - cy + 50 * u) * t - Math.sin(t * Math.PI) * 60 * u,
            u * (1.5 - t * 0.8),
            t * 9,
            () => (box(-12, -8, 24, 16, A, 1.6, 5), line([-4, -8, -4, 8], 2, B)),
          );
        });
        if (S.n === 7 && S.pwr < 0.06 && S.q == null) {
          const q = S.calm ? 0.5 : (S.ct * 0.8) % 1,
            hx = cx_ + 92 * u,
            hy = H * 0.72 + q * 110 * u;
          line([hx, H * 0.72, hx, H * 0.72 + 130 * u], 12 * u, GLD, 7 * u);
          poly([hx - 22 * u, H * 0.72 + 124 * u, hx + 22 * u, H * 0.72 + 124 * u, hx, H * 0.72 + 154 * u], GLD, 4 * u);
          slab("PULL", hx, H * 0.69, 30 * u, "#ffffff");
          oval(hx, hy, 17 * u, 17 * u, "#ffffff", 4 * u);
        }
        // you, from behind, with the thing on your shoulder
        const k = S.kick && S.ct - S.kick < 0.16 ? 1 : 0,
          a = S.ax * 0.42;
        guy(cx_ - 34 * u, H * 1.05 + k * 5 * u, 330 * u, {
          back: 1,
          sk: SKN[1],
          hr: "cap",
          hat: B,
          top: "polo",
          sh: A,
          pt: "#4a4438",
          hands: [
            [8, -62],
            [19, -60],
          ],
          eb: [1, 1],
          far: [1, 1],
        });
        put(cx_, cy + 10 * u + k * 10 * u, u, a, () => {
          box(-24, -12, 48, 74, "#5d6166", 1.8, 7);
          box(-19, -96 + S.pwr * 9, 38, 100, "#85898d", 1.8, 3);
          c.fillStyle = "#6f7377";
          c.fillRect(5, -94 + S.pwr * 9, 13, 96);
          oval(0, -96 + S.pwr * 9, 19, 7, "#26282c", 1.8);
          box(-19, -62 + S.pwr * 9, 38, 13, B, 1.2);
          oval(-24, 26, 12, 12, PAPER, 1.6);
          line([-24, 26, -24 + Math.cos(2.6 + S.pwr * 4) * 9, 26 + Math.sin(2.6 + S.pwr * 4) * 9], 2, "#a33326");
        });
        // what is left
        for (let i = 0; i < 7; i++) box(cx_ + (i - 3) * 27 * u - 10 * u, H - 74 * u, 20 * u, 13 * u, i < S.n ? A : "rgba(0,0,0,.25)", 1.2, 3);
      },
      bot(S, p) {
        const id = "t" + S.n;
        if (S.t < (S.bz || 0) || !S.n) return;
        if (S.bs == null || S.bs !== S.n) {
          S.bs = S.n;
          S.b0 = S.t + p.rt * 1.4;
          S.bt = [...S.tg].sort((a, b) => hsh(a.n, S.n) - hsh(b.n, S.n))[0];
          S.bz = S.t + p.rt * 1.4;
          return;
        }
        const f = S.tg.includes(S.bt) ? S.bt : (S.bt = S.tg[0]),
          e = p.sd * 2,
          wait = 0.62 + (S.bp ? 0.06 : 0.3),
          x = cl(f.x + f.v * (slip(S, id, p.er * 3) ? 0 : wait) + nz(S, id, e), -0.98, 0.98),
          pw = Math.max(0.05, (f.r + 0.2) / 3.4 + nz(S, id + "p", e * 0.7));
        if (p.keys) {
          if (S.pmp) {
            if (S.pwr >= pw) return { kh: "" };
            return;
          }
          const d = x + f.v * pw * 0.9 - S.ax;
          if (Math.abs(d) > 0.05) return { kh: d < 0 ? "ArrowLeft" : "ArrowRight" };
          return S.kd ? { kh: "" } : { kh: " " };
        }
        const ox = S.W / 2,
          oy = S.H * 0.7;
        if (!S.bp) {
          S.bp = 1;
          S.bz = S.t + 0.05;
          return { x: ox, y: oy, hold: 1 };
        }
        if (S.bp < 9) {
          S.bp++;
          S.bz = S.t + 0.035;
          return { x: ox - x * 125 * S.u * (S.bp / 9), y: oy + pw * 150 * S.u * (S.bp / 9), hold: 1 };
        }
        S.bp = 0;
        S.bs = null;
        S.bz = S.t + 0.25;
        return { up: 1 };
      },
    },
  );

  // ---- the kicker has opinions
  scn(
    "dare",
    {
      n: "Beat the kicker",
      go: "Tap low on the ball",
      on: (x) => (x.wx === "wind" ? 2 : 1),
      how: "Tap the ball where your foot should meet it: low, and on the side the wind is blowing to. One line for every 5 mph.",
      win: { f: [["px", 2, "h"]], room: 2 },
      ok: { room: 2 },
      tx: [
        "{k} watched all four. He has started charging for lessons.",
        "You made some. {k} was kind about it, which was worse.",
        "You beat him by one. He says he let you.",
        "Four for four, the last from 58. {k} went and sat by himself.",
      ],
    },
    {
      init(S) {
        S.i = 0;
        S.pt = 0;
        S.cur = 0;
        S.kk = guyAt([9]);
        this.next(S);
      },
      // every kick has something wrong with it: nothing, a holder with allergies, a wind that turns, a watermelon that rolls
      next(S) {
        const h = hsh(S.seed, S.i + 2),
          m = lv(S, 2, 3, 4);
        S.rl = hsh(S.seed, S.i + 40) < 0.5 ? -1 : 1;
        S.w = (h < 0.5 ? -1 : 1) * (1 + Math.floor(hsh(S.seed, S.i + 20) * m)) * 5;
        if (S.i && S.w === S.lw) S.w = -S.w;
        S.lw = S.w;
        // late in the swing the flag can turn
        S.gu = S.i === 2 ? (S.w > 0 ? -1 : 1) * lv(S, 5, 10, 10) : 0;
        pop(S, ["Free one", "His cousin holds. Allergies", "The wind is a liar", "That is a watermelon"][S.i], S.W / 2, S.H * 0.13, 1, 0.8);
        S.t0 = S.t;
        S.sw = (lv(S, 2.4, 1.6, 1.4) / deep(S)) * [1, 1.15, 1, 1.15][S.i];
        S.fl_ = null;
        S.cur = 0;
      },
      wind(S) {
        return S.w + (S.gu && S.t - S.t0 > S.sw * 0.42 ? S.gu : 0);
      },
      sz: (S) => (S.i === 1 ? cl((S.t - S.t0 - S.sw * 0.34) / 0.12, 0, 1) : 0),
      by(S) {
        const t = (S.fl_ ? S.fl_.t : S.t) - S.t0,
          d = S.i === 1 ? this.sz(S) * 62 : S.i === 3 ? Math.sin(t * 2.6) * 74 : 0;
        return [S.W / 2 + S.rl * d * S.u, S.H * 0.68, 78 * S.u];
      },
      go(S, x, y) {
        if (S.fl_ || S.q != null) return;
        const w = this.wind(S) / 5,
          e = x == null ? 9 : Math.abs(x - w),
          low = y == null || y > -0.12,
          v = x == null ? 0 : (e < 0.45 ? 1 : e < 0.85 ? 0.75 : e < 1.25 ? 0.25 : 0) * (low ? 1 : 0.3);
        S.pt += v;
        const good = v >= 0.7;
        S.fl_ = { t: S.t, good, m: x == null ? 0 : cl((w - x) * 0.55, -2.4, 2.4), low, x, y };
        note(
          S,
          x == null ? "You missed the ball" : good ? "Good" : !low ? "Line drive" : e < 1.25 ? "Off the upright" : w > x ? "Wide right" : "Wide left",
          S.W / 2,
          S.H * 0.26,
          good,
        );
        sfx(x == null ? "cut" : good ? "kick" : "doink");
        puff(S, S.W / 2, S.H * 0.77, 8, "#5fac41", 90, 5, 300);
      },
      step(S) {
        if (S.q != null) return;
        const w = this.wind(S);
        S.hint = S.fl_ ? "" : `Low, ${Math.abs(w) / 5} line${Math.abs(w) > 5 ? "s" : ""} ${w > 0 ? "right" : "left"} of the laces`;
        if (S.fl_) {
          if (S.t - S.fl_.t > 0.7) {
            if (++S.i > 3) end(S, S.pt / 4, ["Lessons are extra", "He was kind about it", "Beat him by one", "Four for four"]);
            else this.next(S);
          }
        } else if (S.t - S.t0 > S.sw) this.go(S, null);
      },
      bar: (S) => [`From ${[40, 46, 52, 58][Math.min(3, S.i)]}`, S.fl_ ? 1 : 1 - (S.t - S.t0) / S.sw],
      tap(S, X, Y) {
        const [x, y, r] = this.by(S);
        if (Math.abs(X - x) < r * 1.3 && Math.abs(Y - y) < r * 1.9) this.go(S, cl((X - x) / (r * 0.2), -5, 5), (Y - y) / (r * 1.5));
      },
      draw(S) {
        const { W, H, u } = S,
          [bx, by, r] = this.by(S),
          w = this.wind(S),
          hz = H * 0.42,
          far = 1 - S.i * 0.11;
        wall(S, "end", () => {
          shade(0, hz, "#b9c3c0", "#ead9b6");
          (cloud(W * 0.2, H * 0.07, 0.8 * u), cloud(W * 0.84, H * 0.05, u));
          // empty seats, two hours early
          poly([0, hz, 0, hz - 74 * u, W, hz - 74 * u, W, hz], "#ffc06a", 2.2);
          for (let i = 1; i < 7; i++) line([0, hz - i * 11 * u, W, hz - i * 11 * u], 0.8, "#7f7666");
          for (let x = 0; x < W; x += 62 * u) line([x, hz, x + (x - W / 2) * 0.05, hz - 74 * u], 1, "#7f7666");
          lawn(0, hz, W, H, 9);
          for (let i = 0; i < 6; i++) {
            c.fillStyle = "rgba(232,225,208,.75)";
            c.fillRect(0, hz + (H - hz) * (0.07 + i * i * 0.028), W, 1 + i * 0.8);
          }
        });
        // uprights, a little smaller every kick
        const gw = 54 * u * far,
          gy = hz + 5 * u;
        line([W / 2, gy, W / 2, gy - 40 * u * far], 5 * u * far, "#cfae52", 1.4);
        line([W / 2 - gw, gy - 40 * u * far, W / 2 + gw, gy - 40 * u * far], 4 * u * far, "#cfae52", 1.4);
        [-1, 1].forEach((d) => {
          line([W / 2 + d * gw, gy - 40 * u * far, W / 2 + d * gw, gy - 170 * u * far], 4 * u * far, "#cfae52", 1.4);
          const f = (w / 20) * 20 * u,
            q = S.calm ? 0 : Math.sin(S.ct * 9 + d) * 3;
          line(
            [W / 2 + d * gw, gy - 168 * u * far, W / 2 + d * gw + f * 0.6, gy - 165 * u * far + q, W / 2 + d * gw + f * 1.5, gy - 166 * u * far - q],
            4 * u,
            "#b8412f",
            1,
            1,
          );
        });
        // the kicker, arms folded, and the windsock he brought
        guy(Math.max(42 * u, W / 2 - 150 * u), H * 0.6, 168 * u, {
          sk: skn(S.kk),
          hr: "fade",
          top: "jersey",
          sh: pr(S.kt[0].j),
          num: 90 + ((S.kk.i || 0) % 9),
          nc: S.kt[0].num,
          pt: pr(S.kt[0].p),
          hands: [
            [7, -64],
            [-7, -62],
          ],
          look: 0.6,
          brow: S.fl_ && S.fl_.good ? -0.7 : 0.2,
          mo: S.fl_ ? (S.fl_.good ? -0.8 : 0.9) : 0.3,
          tilt: 0.05,
        });
        const px = Math.min(W - 60 * u, W / 2 + 140 * u);
        line([px, H * 0.6, px, H * 0.6 - 165 * u], 4 * u, "#8f8a80", 1.4);
        const L = Math.abs(w) * 3.6 * u,
          d = Math.sign(w),
          dr = (1 - Math.abs(w) / 24) * 26 * u,
          q = S.calm ? 0 : Math.sin(S.ct * 11) * 3 * u,
          sy = H * 0.6 - 160 * u;
        poly([px, sy - 11 * u, px + d * L, sy - 6 * u + dr + q, px + d * L, sy + 6 * u + dr + q, px, sy + 11 * u], "#cf6d2c", 1.6);
        [0.3, 0.7].forEach((z) =>
          line(
            [px + d * L * z, sy + dr * z - 9 * u * (1 - z * 0.4) + q * z, px + d * L * z, sy + dr * z + 9 * u * (1 - z * 0.4) + q * z],
            5 * u,
            PAPER,
          ),
        );
        label(`${Math.abs(w)} mph`, px, H * 0.6 - 196 * u, 17 * u);
        // the ball, close enough to read
        const f = S.fl_,
          mel = S.i === 3;
        // the cousin, flat on the grass, one finger on the ball
        if (S.i === 1 && (!f || f.x == null)) {
          const z = this.sz(S),
            gx = W / 2 - S.rl * 118 * u;
          tface(gx, by + r * 0.86, 47 * u, {
            sk: SKN[4],
            hr: "afro",
            mo: z ? "open" : "wob",
            op: 1,
            eye: z > 0 && z < 1 ? "shut" : 0,
            lid: 0.4,
            br: -1,
            red: 0.25,
            look: [S.rl, 0],
            rot: z > 0 && z < 1 ? S.rl * 0.4 : 0,
          });
          line([gx + S.rl * 26 * u, by + r * 1.5, bx - S.rl * 14 * u, by - r * 1.42], 15 * u, SKN[4], 7 * u);
          if (z) slab("ACHOO", cl(gx, 62 * u, W - 62 * u), by - r * 0.35, 30 * u, "#fff", NK, S.rl * 0.12);
        }
        if (!f || f.x == null) {
          poly([bx - 40 * u, by + r * 1.62, bx + 40 * u, by + r * 1.62, bx + 22 * u, by + r * 1.3, bx - 22 * u, by + r * 1.3], "#2b2622", 1.6);
          c.save();
          c.beginPath();
          c.moveTo(bx, by - r * 1.5);
          c.quadraticCurveTo(bx + r * 1.75, by, bx, by + r * 1.5);
          c.quadraticCurveTo(bx - r * 1.75, by, bx, by - r * 1.5);
          c.closePath();
          pen(mel ? "#2fae4e" : "#c4622d", 2.4);
          c.clip();
          if (mel)
            for (let i = -3; i < 4; i++)
              line(
                [
                  bx + i * r * 0.36,
                  by - r * 1.6,
                  bx + i * r * 0.44 + 9 * u,
                  by - r * 0.5,
                  bx + i * r * 0.44 - 9 * u,
                  by + r * 0.5,
                  bx + i * r * 0.36,
                  by + r * 1.6,
                ],
                11 * u,
                "#0f6b35",
                0,
                1,
              );
          c.fillStyle = mel ? "rgba(6,60,30,.28)" : "#a34a1d";
          c.beginPath();
          c.ellipse(bx + r * 0.75, by + r * 0.1, r * 0.7, r * 1.7, 0, 0, TAU);
          c.fill();
          c.restore();
          if (!mel)
            [-1, 1].forEach((z) =>
              line(
                [bx - r * 0.44, by + z * r * 0.98 + z * r * 0.03, bx, by + z * r * 0.92, bx + r * 0.44, by + z * r * 0.98 + z * r * 0.03],
                6 * u,
                PAPER,
                0,
                1,
              ),
            );
          line([bx, by - r * 0.6, bx, by - r * 0.06], 4 * u, PAPER);
          for (let i = 0; i < 5; i++) line([bx - 9 * u, by - r * 0.53 + i * r * 0.11, bx + 9 * u, by - r * 0.53 + i * r * 0.11], 3 * u, PAPER);
          // lines to aim by
          const m = 4;
          for (let i = -m; i <= m; i++) {
            const x = bx + i * r * 0.2,
              hh = i ? 9 : 15;
            line([x, by + r * 0.42 - hh * u, x, by + r * 0.42 + hh * u], i ? 2.4 : 3.6, i ? "#f3ead8" : "#e8c46a");
          }
          // the shoe is on its way
          if (S.q == null && !f && S.phase !== "ready") {
            const t = cl((S.t - S.t0) / S.sw, 0, 1),
              x = bx - Math.sin((1 - t) * 1.5) * 190 * u,
              y = H - 44 * u - Math.pow(1 - t, 1.4) * 40 * u;
            limb(x - 150 * u, y + 90 * u, x - 34 * u, y - 4 * u, 34 * u, 21 * u, pr(S.kt[0].sock), 2);
            blob(
              [x - 56 * u, y - 22 * u, x - 18 * u, y - 28 * u, x + 26 * u, y - 6 * u, x + 34 * u, y + 15 * u, x - 44 * u, y + 20 * u],
              "#e6dfd0",
              2,
            );
            line([x - 26 * u, y - 14 * u, x - 6 * u, y + 2 * u], 2, "#8f8a80");
            line([x - 14 * u, y - 17 * u, x + 5 * u, y - 1 * u], 2, "#8f8a80");
          }
        } else {
          const t = cl((S.t - f.t) / 0.85, 0, 1),
            x = bx + (W / 2 + f.m * gw * 0.82 - bx) * Math.pow(t, 0.7),
            y = by + ((f.low ? gy - 105 * u * far : gy - 20 * u) - by) * Math.pow(t, 0.62) - Math.sin(t * Math.PI) * 40 * u;
          const q = Math.max(4, r * 0.82 * Math.pow(1 - t, 1.6) + 5 * u);
          if (mel) (oval(x, y, q * 0.8, q, "#2fae4e", 3 * u), line([x, y - q * 0.8, x, y + q * 0.8], q * 0.2, "#0f6b35"));
          else pig(c, x, y, q, S.t * 14);
        }
        // made and missed
        const wn = 34 * u;
        [0, 1, 2, 3].forEach((i) =>
          txt(
            String([40, 46, 52, 58][i]),
            W / 2 + (i - 1.5) * wn * 1.35,
            H - 78 * u,
            i === S.i ? 22 * u : 17 * u,
            i === S.i ? "#e8c46a" : i < S.i ? "rgba(243,234,216,.55)" : "#f3ead8",
          ),
        );
      },
      bot(S, p) {
        if (S.fl_) return;
        const t = S.t - S.t0,
          act = Math.max(S.sw * 0.42 + p.rt + 0.12, p.rt * 2.6);
        const w = (S.gu && slip(S, "g" + S.i, p.er * 2.5) ? S.w : this.wind(S)) / 5,
          x = w + nz(S, "d" + S.i, p.sd * 9);
        if (p.keys) {
          if (t < p.rt || S.t < (S.bz || 0)) return;
          S.bz = S.t + 0.07 + p.sd;
          const g = cl(Math.round(slip(S, "q" + S.i, p.er * 1.5) ? w + 1 : w), -5, 5);
          if (S.cur !== g) return { k: S.cur < g ? "ArrowRight" : "ArrowLeft" };
          return t > act && S.cur === g ? { k: " " } : null;
        }
        if (t < Math.min(act, S.sw - 0.12)) return;
        const [bx, by, r] = this.by(S);
        return { x: bx + x * r * 0.2, y: by + r * 0.5 };
      },
    },
  );

  // ---- forty-four ankles
  scn(
    "tape",
    {
      n: "Tape ankles",
      go: "Follow the dots, do not lift",
      on: () => 1,
      how: "Follow the dots around the ankle without lifting your finger. Lift early and it peels.",
      pc: "Hold the mouse button and follow the dots around the ankle. Let go early and it peels.",
      pcgo: "Follow the dots, do not let go",
      win: {
        f: [
          ["ry", 2, "h"],
          ["pd", 2, "h"],
        ],
      },
      ok: { f: [["ry", 2, "h"]] },
      tx: [
        "One lineman left with his feet taped together. He still made it to the bus.",
        "It holds. It looks like a gift somebody wrapped in a car.",
        "Smooth, tight, on time. The trainer says you can stay.",
        "Not one wrinkle. {rb} asked for you by name.",
      ],
    },
    {
      init(S) {
        S.i = 0;
        S.done_ = 0;
        S.err = 0;
        S.T = lv(S, 21, 13.5, 11) / (1 + S.dep * 0.1);
        this.next(S);
      },
      // wraps cross the ankle and the arch, in a different order each foot
      next(S) {
        const P = [
          [
            [-34, -118],
            [38, -108],
            [-38, -78],
            [40, -66],
            [-22, -30],
            [52, 8],
            [-6, 46],
            [-52, 14],
            [44, -44],
            [-38, -98],
          ],
          [
            [36, -120],
            [-36, -104],
            [40, -80],
            [-40, -58],
            [30, -20],
            [-46, 22],
            [22, 50],
            [66, 18],
            [-34, -36],
            [38, -98],
          ],
          [
            [-36, -122],
            [36, -96],
            [-42, -62],
            [46, -26],
            [-48, 26],
            [34, 52],
            [70, 22],
            [-30, -14],
            [44, -58],
            [-36, -88],
            [36, -120],
          ],
        ];
        S.p = P[(S.i + S.seed) % 3];
        S.k = 0;
        S.on_ = 0;
        S.trail = [];
        S.t0 = S.t;
      },
      spot(S, i) {
        const z = Math.min(S.W / 390, S.H / 560) * 1.45;
        return [S.W / 2 + S.p[i][0] * z, S.H * 0.5 + S.p[i][1] * z, z];
      },
      hitd(S) {
        S.k++;
        S.done_++;
        sfx("tick");
        if (S.k >= S.p.length) {
          note(S, ["Next", "Next", "That is everybody"][S.i], S.W / 2, S.H * 0.2);
          S.i++;
          if (S.i > 2) end(S, 0.72 + 0.3 * cl((S.T - S.t) / 8, 0, 1) - S.err * 0.035, ["", "", "Good tape", "Not one wrinkle"]);
          else this.next(S);
        }
      },
      rip(S) {
        if (S.k < 1) return;
        const n = Math.min(2, S.k);
        S.k -= n;
        S.done_ -= n;
        S.err++;
        S.trail = [];
        const [x, y] = this.spot(S, S.k);
        note(S, "It peels", x, y - 30, 0);
        sfx("cut");
      },
      step(S) {
        if (S.q != null) return;
        S.hint = `Ankle ${Math.min(3, S.i + 1)} of 3`;
        if (S.t > S.T) end(S, (S.done_ / 31) * 0.62 - S.err * 0.02, ["Feet taped together", "It holds, for now", "", ""]);
      },
      bar: (S) => ["Bus is running", 1 - S.t / S.T],
      tap(S, X, Y) {
        const [x, y] = this.spot(S, Math.max(0, S.k - (S.k ? 1 : 0)));
        S.on_ = Math.hypot(X - x, Y - y) < 56;
        S.lx = X;
        S.ly = Y;
        this.drag(S, X, Y);
      },
      drag(S, X, Y) {
        if (S.q != null) return;
        // still pressed from the last foot, or after a slip: slide back onto the dot and go on
        if (!S.on_) {
          const [x, y] = this.spot(S, Math.max(0, S.k - (S.k ? 1 : 0)));
          if (Math.hypot(X - x, Y - y) > 30) return;
          S.on_ = 1;
          S.lx = X;
          S.ly = Y;
        }
        const dx = X - S.lx,
          dy = Y - S.ly,
          far = Math.hypot(dx, dy);
        S.lx = X;
        S.ly = Y;
        // tape does not jump
        if (far > 190 * S.u) return ((S.on_ = 0), this.rip(S));
        for (let j = 1; j <= 4 && S.k < S.p.length; j++) {
          const [x, y] = this.spot(S, S.k);
          if (Math.hypot(X - dx * (1 - j / 4) - x, Y - dy * (1 - j / 4) - y) < 27) {
            const i = S.i;
            this.hitd(S);
            if (S.i !== i) return ((S.on_ = 0), void 0);
          }
        }
        S.fx_ = [X, Y];
      },
      up(S) {
        if (S.on_ && S.k > 1) this.rip(S);
        S.on_ = 0;
        S.fx_ = null;
      },
      dir(S) {
        const a = S.k ? S.p[S.k - 1] : [S.p[0][0] * -1, S.p[0][1]],
          b = S.p[S.k],
          dx = b[0] - a[0],
          dy = b[1] - a[1];
        return Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp";
      },
      draw(S) {
        const { W, H, u } = S,
          z = this.spot(S, 0)[2],
          m = guyAt([1, 2, 6, 7], Math.min(2, S.i)),
          sk = skn(m),
          X = W / 2,
          Y = H * 0.5;
        wall(S, "trn", () => {
          c.fillStyle = "#c6c3b4";
          c.fillRect(0, 0, W, H);
          // tiled training room, shelves of tape
          for (let y = 0; y < H * 0.6; y += 30 * u) line([0, y, W, y], 0.8, "#aeaa99");
          for (let x = (W / 2) % (30 * u); x < W; x += 30 * u) line([x, 0, x, H * 0.6], 0.8, "#aeaa99");
          c.fillStyle = "#8f9a96";
          c.fillRect(0, H * 0.6, W, H);
          hatch(0, H * 0.6, W, H * 0.4, "rgba(40,50,48,.16)", 7);
          for (let j = 0; j < 2; j++) {
            box(-6, H * (0.12 + j * 0.115), W + 12, 9 * u, "#8a6f4d", 1.4);
            for (let i = 0; i < W / (38 * u); i++)
              if (hsh(i, j + 3) > 0.25)
                (ball((i + 0.5) * 38 * u, H * (0.12 + j * 0.115) - 14 * u, 15 * u, 14 * u, "#ece4d2", 1.4),
                  oval((i + 0.5) * 38 * u, H * (0.12 + j * 0.115) - 14 * u, 6 * u, 5.5 * u, "#b09a74", 1));
          }
          // the table
          box(X - 190 * u, H * 0.76, 380 * u, 26 * u, S.mc[0][0], 2, 8 * u);
          c.fillStyle = dk(S.mc[0][0], 0.35);
          c.fillRect(X - 184 * u, H * 0.76 + 26 * u, 368 * u, H);
        });
        put(X, Y, z, 0, () => {
          // shin, ankle and foot, from the front and a little above
          c.beginPath();
          c.moveTo(-46, -330);
          c.bezierCurveTo(-52, -210, -30, -160, -30, -92);
          c.bezierCurveTo(-29, -56, -38, -24, -43, 14);
          c.bezierCurveTo(-49, 58, -30, 78, 2, 78);
          c.bezierCurveTo(44, 80, 72, 62, 67, 28);
          c.bezierCurveTo(60, -10, 33, -34, 30, -88);
          c.bezierCurveTo(30, -160, 54, -210, 50, -330);
          c.closePath();
          pen(sk, 1.8);
          c.save();
          c.clip();
          c.fillStyle = dk(sk, 0.22);
          c.beginPath();
          c.moveTo(20, -340);
          c.bezierCurveTo(26, -200, 8, -150, 12, -88);
          c.bezierCurveTo(18, -20, 60, 0, 52, 70);
          c.lineTo(120, 90);
          c.lineTo(120, -340);
          c.fill();
          box(-70, -345, 150, 118, pr(S.kt[0].sock), 1.6);
          line([-60, -240, 60, -240], 5, pr(S.kt[0].trim));
          c.restore();
          [-1, 1].forEach((d) => line([d * 31 - 3, -84, d * 36 - 3, -74, d * 31 - 3, -64], 1.6, dk(sk, 0.45), 0, 1));
          for (let i = 0; i < 4; i++) line([-22 + i * 21, 78 - Math.abs(i - 1.5) * 4, -20 + i * 21, 60 - Math.abs(i - 1.5) * 3], 1.5, dk(sk, 0.5));
          // the tape so far
          const n = S.k;
          c.lineCap = "butt";
          for (let i = 1; i < n; i++) {
            const a = S.p[i - 1],
              b = S.p[i];
            line([a[0], a[1], b[0], b[1]], 23, "#efe8d8", 2.4);
            const t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
            line([a[0] + Math.cos(t) * 5, a[1] + Math.sin(t) * 5, b[0] + Math.cos(t) * 5, b[1] + Math.sin(t) * 5], 1, "#c2b89f");
          }
        });
        if (S.fx_ && S.on_ && S.k) {
          const [x, y] = this.spot(S, S.k - 1);
          line([x, y, ...S.fx_], 23 * z, "rgba(239,232,216,.8)", 2);
          ball(S.fx_[0], S.fx_[1], 19, 19, "#ece4d2", 1.6);
        }
        if (S.q == null)
          for (let i = Math.min(S.p.length - 1, S.k + 2); i >= S.k; i--) {
            const [x, y] = this.spot(S, i),
              me_ = i === S.k;
            me_
              ? oval(x, y, 27 + (S.calm ? 0 : Math.sin(S.ct * 9) * 3), 27 + (S.calm ? 0 : Math.sin(S.ct * 9) * 3), GLD, 4)
              : oval(x, y, 13, 13, "#ffffff", 2.4);
            if (me_) txt(String(i + 1), x, y + 1, 28, INK);
          }
        label(`${m.n}, ${POSN[m.p].toLowerCase()}`, X, H * 0.9 - 16 * u, 17 * u);
      },
      bot(S, p) {
        const step_ = p.rt * 0.3 + 0.05;
        if (p.keys) {
          if (S.t < (S.bz || p.rt)) return;
          S.bz = S.t + p.rt * 1.25 + Math.abs(nz(S, S.i * 20 + S.k, p.sd * 1.5));
          return { k: slip(S, "t" + S.i * 20 + S.k + S.err, p.er * 0.7) ? "ArrowUp" : this.dir(S) };
        }
        // a finger that moves at a finger's speed
        const v = 560 * S.u * (0.3 / (p.rt + 0.08)),
          [x, y] = this.spot(S, S.k),
          e = nz(S, "e" + S.i + "_" + S.k, p.sd * 190);
        if (S.hold == null || !S.on_) {
          if (S.t < (S.bz || 0)) return;
          if (S.hold != null) return { up: 1 };
          const [a, b] = this.spot(S, Math.max(0, S.k - 1));
          S.bx = a;
          S.by_ = b;
          S.lb = S.t;
          return { x: a, y: b, hold: 1 };
        }
        if (slip(S, "r" + S.i + "_" + S.k + "_" + S.err, p.er * 0.45)) {
          S.nb["er" + S.i + "_" + S.k + "_" + S.err] = 1;
          S.bz = S.t + p.rt;
          return { up: 1 };
        }
        const dt = Math.min(0.05, S.t - S.lb);
        S.lb = S.t;
        const dx = x + e * 0.4 - S.bx,
          dy = y + e * 0.4 - S.by_,
          d = Math.hypot(dx, dy) || 1,
          q = Math.min(d, v * dt);
        S.bx += (dx / d) * q;
        S.by_ += (dy / d) * q;
        S.bz = S.t + step_;
        return { x: S.bx, y: S.by_, hold: 1 };
      },
    },
  );

  // ---- the speech: words that work and words that do not
  const SAY = {
    up: [
      "BROTHERS",
      "SIXTY MINUTES",
      "FOR THE SENIORS",
      "THEY LAUGHED",
      "OUR HOUSE",
      "FINISH",
      "NOBODY BELIEVED",
      "HIT SOMEBODY",
      "ONE MORE DRIVE",
      "TOGETHER",
      "MAKE THEM QUIT",
      "LAST CHANCE",
      "YOUR MAMA IS HERE",
      "NO REGRETS",
      "TAKE IT",
      "ALL OF IT",
      "RIGHT NOW",
      "FOURTH QUARTER",
    ],
    dn: [
      "SYNERGY",
      "PARKING PASSES",
      "MY TAXES",
      "PIE CHART",
      "GLUTEN",
      "FIRE DRILL",
      "SURVEY LINK",
      "DRESS CODE",
      "ANYWAY",
      "CARPOOL",
      "MY PODCAST",
      "WAIVER FORMS",
      "ON AVERAGE",
      "BACK IN 1987",
      "LOST UMBRELLA",
      "QUARTERLY",
      "MY KNEE",
      "WHERE WAS I",
    ],
  };
  scn(
    "hype",
    {
      n: "The speech",
      go: "Tap the words worth saying",
      on: () => 1.1,
      how: "Words are coming out of your mouth. Tap the ones worth saying. Let the rest go by.",
      win: { mo: 14, room: 2 },
      ok: { mo: 8, room: 1 },
      tx: [
        "You told them about parking. Somebody asked a follow-up question.",
        "They nodded. The door opened anyway.",
        "They stood up before you finished. Good sign.",
        "The team left without waiting for the door. You start with the momentum and need a new door.",
      ],
    },
    {
      init(S) {
        const h = (a, k) => [...a].sort((x, y) => hsh(S.seed + k, a.indexOf(x)) - hsh(S.seed + k, a.indexOf(y)));
        const home = G.live ? G.live.u === 0 : myGame() && myGame().h === G.u;
        S.u_ = h(SAY.up, 1).filter((w) => home || w !== "OUR HOUSE");
        S.d_ = h(SAY.dn, 2);
        S.n = lv(S, 14, 16, 18);
        S.wd = [];
        S.nx = 0.1;
        S.i = 0;
        S.good = 0;
        S.sum = 0;
        S.m = 0.3;
        S.life = lv(S, 1.8, 1.28, 1.1) / deep(S);
      },
      step(S, dt) {
        if (S.q != null) return;
        S.nx -= dt;
        if (S.nx <= 0 && S.i < S.n) {
          const h = hsh(S.seed, S.i + 9),
            up = h < 0.56;
          let l = Math.floor(hsh(S.seed, S.i + 50) * 3);
          if (l === S.ll) l = (l + 1) % 3;
          S.ll = l;
          if (up) S.good++;
          S.wd.push({ up, t: up ? S.u_[S.good % S.u_.length] : S.d_[S.i % S.d_.length], l, b: S.t, i: S.i });
          S.i++;
          S.nx = lv(S, 0.86, 0.68, 0.58) / deep(S);
        }
        S.wd.forEach((w) => {
          if (!w.d && S.t - w.b > S.life) {
            w.d = 1;
            w.k = "gone";
            w.e = S.ct;
            if (w.up) S.m = Math.max(0, S.m - 0.05);
          }
        });
        S.wd = S.wd.filter((w) => !w.d || S.ct - w.e < 0.35);
        if (S.i >= S.n && !S.wd.length)
          end(S, S.sum / Math.max(1, S.good), ["They asked about parking", "Polite nodding", "They stood up", "Through the door"]);
      },
      hit(S, w) {
        w.d = 1;
        w.e = S.ct;
        w.k = w.up ? "yes" : "no";
        S.sum += w.up ? 1 : -0.9;
        S.m = cl(S.m + (w.up ? 0.1 : -0.17), 0, 1);
        sfx(w.up ? "tick" : "cut");
        if (!w.up) note(S, ["Coach?", "Somebody coughed", "He said what?"][w.i % 3], S.W / 2, S.H * 0.7, 0);
      },
      at_(S, w) {
        const g = Math.min(S.W / 3, 250 * S.u),
          k = (w.d ? w.e - w.b0 : 0) || 0,
          t = cl((S.t - w.b) / S.life, 0, 1);
        return [S.W / 2 + (w.l - 1) * g * (0.78 + t * 0.2), S.H * (0.47 - t * 0.3), g];
      },
      tap(S, X, Y) {
        const w = S.wd
          .filter((w) => !w.d)
          .map((w) => [w, ...this.at_(S, w)])
          .filter((a) => Math.abs(cl(a[1], a[3] * 0.6, S.W - a[3] * 0.6) - X) < a[3] * 0.72 && Math.abs(a[2] - Y) < 46 * S.u)
          .sort((a, b) => Math.abs(a[2] - Y) - Math.abs(b[2] - Y))[0];
        if (w) this.hit(S, w[0]);
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0];
        wall(S, "lock", () => {
          c.fillStyle = "#6c6558";
          c.fillRect(0, 0, W, H);
          // lockers with jerseys in them
          const w = 86 * u;
          for (let i = -Math.ceil(W / w / 2); i <= W / w / 2; i++) {
            const x = W / 2 + i * w - w / 2;
            box(x, H * 0.07, w, H * 0.52, "#8d7552", 1.6);
            c.fillStyle = "#54462f";
            c.fillRect(x + 6 * u, H * 0.07 + 40 * u, w - 12 * u, H * 0.52 - 46 * u);
            box(x + 6 * u, H * 0.07 + 6 * u, w - 12 * u, 28 * u, A, 1);
            txt(String(((i * 13 + 104) % 89) + 1), x + w / 2, H * 0.07 + 21 * u, 19 * u, on(A) === "#ffffff" ? "#f3ead8" : INK);
            jersey(x + w / 2, H * 0.19, 31 * u, H * 0.19, i % 2 ? pr(S.kt[0].p) : pr(S.kt[0].j), pr(S.kt[0].trim));
          }
          c.fillStyle = "#4a453c";
          c.fillRect(0, H * 0.59, W, H);
          for (let i = 1; i < 9; i++) line([0, H * 0.59 + i * i * 4 * u, W, H * 0.59 + i * i * 4 * u], 0.8, "#3a362f");
        });
        // you, on an equipment trunk
        box(W / 2 - 62 * u, H * 0.655, 124 * u, 46 * u, "#54462f", 1.8, 3);
        line([W / 2 - 62 * u, H * 0.67, W / 2 + 62 * u, H * 0.67], 1.2, "#3a2f1e");
        const g = S.calm ? 0 : Math.sin(S.ct * 5) * 5;
        guy(W / 2, H * 0.657, 226 * u, {
          sk: SKN[2],
          hr: "cap",
          hat: A,
          top: "polo",
          sh: B,
          pt: "#4a4438",
          hands: [
            [-29, -76 - g],
            [27, -92 + g],
          ],
          op: S.q == null && S.phase !== "ready" ? 0.4 + Math.abs(Math.sin(S.ct * 9)) * 0.5 : 0.2,
          brow: 0.7,
        });
        // the room, from behind: they rise with it
        const gp = Math.max(76 * u, W / 11),
          n = Math.ceil(W / gp) + 1;
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < n; i++) {
            const x = W / 2 + (i - (n - 1) / 2 + (r ? 0.5 : 0)) * gp,
              up = cl(S.m * 1.5 - hsh(i + r * 9, 3) * 0.6, 0, 1),
              j = !S.calm && S.m > 0.7 ? Math.abs(Math.sin(S.ct * 8 + i)) * 7 : 0;
            guy(x, H * (1.05 + r * 0.13) - up * 34 * u - j * u, 230 * u, {
              back: 1,
              nolegs: 1,
              ns: 1,
              ...body(i * 3 + r * 7, {}),
              hc: "#1b1512",
              w: 1.22,
              top: "jersey",
              sh: pr(S.kt[0].j),
              num: ((i * 17 + r * 31) % 88) + 1,
              nc: S.kt[0].num,
              hands:
                up > 0.75 && (i + r) % 2
                  ? [
                      [-14, -108],
                      [14, -50],
                    ]
                  : [
                      [-14, -50],
                      [14, -50],
                    ],
            });
          }
        S.wd.forEach((w) => {
          const [x, y, g_] = this.at_(S, w),
            q = w.d ? cl((S.ct - w.e) / 0.35, 0, 1) : 0;
          c.globalAlpha = 1 - q;
          let px = 27 * u;
          c.font = tf(px);
          const mw = c.measureText(w.t).width;
          if (mw > g_ * 1.5 - 24) px *= (g_ * 1.5 - 24) / mw;
          c.font = tf(px);
          const ww = Math.max(84 * u, c.measureText(w.t).width + 26 * u),
            x_ = cl(x, ww / 2 + 4, W - ww / 2 - 4);
          box(x_ - ww / 2, y - 27 * u, ww, 54 * u, w.k === "yes" ? "#19b56b" : w.k === "no" ? RED : "#ffffff", 4 * u, 12 * u);
          slab(w.t, x_, y + 1, px, w.k === "yes" || w.k === "no" ? "#ffffff" : NK, 0);
          c.globalAlpha = 1;
        });
      },
      bar: (S) => ["The room", S.m],
      bot(S, p) {
        const w = S.wd.find((w) => !w.d && !w.no && S.t - w.b > p.rt * 1.7 + Math.abs(nz(S, "w" + w.i, p.sd * 5)));
        if (!w) return;
        const wrong = slip(S, "z" + w.i, p.er * 1.2);
        if (w.up === wrong) return void (w.no = 1);
        const [x, y] = this.at_(S, w);
        return { x, y, k: String(w.l + 1) };
      },
    },
  );

  // ---- the autograph line
  scn(
    "auto",
    {
      n: "Work the autograph line",
      go: "Give each one what they hold out",
      on: (x) => (x.road ? 0.4 : 1.1),
      how: "Sixteen people, one gate. Sign what needs signing, pose for the phones, slap the hands.",
      pc: "Sixteen people, one gate. Left arrow signs, up poses for the phones, right slaps the hands.",
      win: { fans: 3, room: 1 },
      ok: { fans: 2 },
      tx: [
        "You signed a phone and high-fived a baby. Both cried. Fans down 1.",
        "The line moved, mostly past you.",
        "Everybody got something, and nobody got a marker on the forehead.",
        "Sixteen for sixteen. A kid told you his whole life story and you were still on time.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        S.n = 16;
        S.i = 0;
        S.pt = 0;
        S.t0 = 0.3;
        // 0 ball, 1 hat, 2 poster, 3 cast / 4 phone, 5 camera, 6 baby / 7 hand, 8 foam hand
        S.q_ = [...Array(16)].map((_, i) => {
          const b = Math.floor(hsh(S.seed, i + 3) * 3),
            k = hsh(S.seed, i + 40);
          return b === 0 ? Math.floor(k * 4) : b === 1 ? 4 + Math.floor(k * 3) : 7 + Math.floor(k * 2);
        });
        S.res = [];
      },
      per: (S) => (lv(S, 1.6, 1.14, 0.94) / deep(S)) * (1 - S.i * 0.014),
      want: (k) => (k < 4 ? 0 : k < 7 ? 1 : 2),
      go(S, b) {
        if (S.q != null || b < 0 || b > 2 || S.i > 15 || S.t < S.t0) return;
        const t = (S.t - S.t0) / this.per(S),
          ok = this.want(S.q_[S.i]) === b;
        S.pt += ok ? (t < 0.72 ? 1 : 0.85) : -0.25;
        S.last_ = { ok, b, k: S.q_[S.i], t: S.ct };
        if (!ok)
          note(
            S,
            [
              ["You signed his hand", "You signed the phone"][+(this.want(S.q_[S.i]) === 1)],
              "Nice picture of a hat",
              "You slapped it into the street",
            ][b],
            S.W / 2,
            S.H * 0.4,
            0,
          );
        sfx(ok ? "tick" : "cut");
        this.next(S, ok);
      },
      next(S, ok) {
        S.res.push(ok ? 1 : 0);
        S.i++;
        S.t0 = S.t + 0.1;
        if (S.i > 15) end(S, S.pt / 15.6, ["Marker everywhere", "Half the line", "Everybody got something", "Sixteen for sixteen"]);
      },
      step(S) {
        if (S.q != null) return;
        S.hint = `${16 - S.i} to go`;
        if (S.t - S.t0 > this.per(S)) {
          note(S, "Moved along", S.W / 2, S.H * 0.4, 0);
          this.next(S, 0);
        }
      },
      bar: (S) => ["Patience", 1 - (S.t - S.t0) / Math.max(0.1, S.i > 15 ? 1 : 1.3 * (1 - S.i * 0.014))],
      btn(S, b) {
        const w = Math.min(S.W / 3, 200 * S.u);
        return [S.W / 2 + (b - 1) * w, S.H - 122 * S.u, w * 0.92, 92 * S.u];
      },
      tap(S, X, Y) {
        if (Y < S.H * 0.6) return;
        this.go(S, cl(Math.floor((X - S.W / 2) / Math.min(S.W / 3, 200 * S.u) + 1.5), 0, 2));
      },
      key(S, k) {
        const b = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 }[k];
        if (b != null) this.go(S, b);
      },
      thing(S, k, x, y, X, Y, z) {
        const [A, B] = S.mc[0];
        put(X == null ? x : X, X == null ? y : Y, z || 1, 0, () => {
          if (k === 0) pig(c, 0, 0, 10, -0.3);
          if (k === 1) (blob([-10, 3, -10, -8, 0, -12, 10, -8, 10, 3], A, 1.2), blob([-14, 3, 4, -1, 14, 4, 0, 7], dk(A), 1.1));
          if (k === 2) (box(-13, -17, 26, 33, PAPER, 1.2), box(-10, -14, 20, 17, A, 0.8), txt("GO", 0, 10, 9, INK));
          if (k === 3) (limb(-14, 0, 9, 0, 5.4, 4.8, "#ece4d2", 1.2), oval(12, 0, 4, 3.4, SKN[2], 1.1), line([-10, -3, -6, 3], 0.9, "#a33326"));
          if (k === 4) (box(-6.5, -12, 13, 23, "#1f2023", 1.2, 2.4), box(-4.8, -9.6, 9.6, 17, "#8fb0bd", 0));
          if (k === 5) (box(-12, -7, 24, 16, "#33353a", 1.2, 2), oval(0, 1, 6, 6, "#4f5a66", 1.2), box(-9, -10.4, 7, 4, "#33353a", 1));
          if (k === 6) (blob([-9, 2, -8, 16, 8, 16, 9, 2, 0, -2], "#d8c59a", 1.2), head(0, -7, 6.6, { sk: SKN[2], hr: "bald", mo: 0.6 }));
          if (k === 7)
            (limb(0, 16, 0, 0, 3.6, 3.2, SKN[1], 1.1),
              oval(0, -4, 5, 6, SKN[1], 1.1),
              [-4.4, -1.5, 1.5, 4.4].forEach((q) => line([q, -8, q * 1.3, -15], 2.3, SKN[1], 1.2)));
          if (k === 8)
            (blob([-9, 14, -10, -4, -3, -6, -3, -25, 4, -25, 4, -6, 10, -4, 10, 14], inky(A) ? RED : inky(B) || B === "#ece4d2" ? A : B, 1.3),
              txt("1", 0, 5, 11, INK));
        });
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0];
        wall(S, "gate", () => {
          shade(0, H * 0.5, "#c2ccca", "#e9dcbd");
          trees(H * 0.4, W, 60 * u, "#6fa65e", 5);
          // the lot behind it, and the tents people have been at since six in the morning
          c.fillStyle = "#a39a88";
          c.fillRect(0, H * 0.4, W, H * 0.12);
          for (let i = -4; i < 5; i++) {
            const x = W / 2 + (i * 118 + 48) * u;
            [-30, 30].forEach((d) => line([x + d * u, H * 0.41, x + d * u, H * 0.455], 2 * u, "#6d6a62"));
            poly([x - 38 * u, H * 0.41, x - 22 * u, H * 0.375, x + 22 * u, H * 0.375, x + 38 * u, H * 0.41], i % 2 ? A : "#d8cdb6", 1.3);
          }
          // gate 4: brick posts and an iron arch
          [-1, 1].forEach((d) => {
            const x = W / 2 + d * Math.min(W * 0.42, 260 * u);
            box(x - 30 * u, H * 0.1, 60 * u, H * 0.44, "#9b6b50", 1.8);
            for (let j = 0; j < 20; j++) line([x - 30 * u, H * 0.1 + j * 17 * u, x + 30 * u, H * 0.1 + j * 17 * u], 0.8, "#7d5440");
            box(x - 36 * u, H * 0.085, 72 * u, 15 * u, "#cbbca0", 1.6);
          });
          c.beginPath();
          c.ellipse(W / 2, H * 0.15, Math.min(W * 0.42, 260 * u), 58 * u, 0, Math.PI, 0);
          c.lineWidth = 7 * u;
          c.strokeStyle = "#3b3936";
          c.stroke();
          label("GATE 4", W / 2, H * 0.115, 22 * u, A, on(A) === "#ffffff" ? "#f3ead8" : INK);
          c.fillStyle = "#b3a894";
          c.fillRect(0, H * 0.5, W, H);
          for (let i = -8; i < 9; i++) line([W / 2 + i * 34 * u, H * 0.5, W / 2 + i * 130 * u, H], 0.8, "#94897a");
        });
        // the line, back to front
        const mv = cl((S.t - S.t0 + 0.1) / 0.14, 0, 1);
        for (let j = 3; j >= 0; j--) {
          const id = S.i + j;
          if (id > 15) continue;
          const d = Math.max(0, j + 1 - mv),
            s = 1 / (1 + Math.max(0, d) * 0.36),
            x = W / 2 + Math.sin(id * 2.4) * 17 * u + d * 46 * u * (id % 2 ? 1 : -1) * 0.9,
            k = S.q_[id],
            kid = k === 7 || k === 1,
            b = body(id * 11 + (S.seed % 30), {});
          guy(x, H * (0.5 + 0.24 * s), (kid ? 208 : 262) * s * u, {
            ...b,
            hr: ["fade", "braid", "cap", "long", "locs", "short", "bun", "afro"][id % 8],
            hc: id % 8 === 5 ? "#6b4a2e" : "#1b1512",
            sk: id % 8 === 5 || id % 8 === 3 ? SKN[6 + (id % 2)] : b.sk,
            hat: B,
            top: id % 3 ? "tee" : "hoodie",
            sh: [A, "#d8cdb6", B === "#ece4d2" ? "#77808c" : B][id % 3],
            hands: [
              [-9, -63],
              [11, -66],
            ],
            op: j ? 0 : 0.35,
            mo: 0.6,
            held: () => j < 2 && this.thing(S, k, 1, -68),
          });
        }
        // what he wants, in a balloon nobody can miss
        if (S.i < 16 && S.q == null) {
          const k = S.q_[S.i],
            z = 1 + (S.calm ? 0 : cl(0.25 - (S.t - S.t0) * 1.6, 0, S.phase === "live" ? 0.25 : 0)),
            by = H * 0.235;
          poly([W / 2 - 16 * u, by + 40 * u, W / 2 + 16 * u, by + 40 * u, W / 2 + 4 * u, by + 76 * u], "#ffffff", 4 * u);
          box(W / 2 - 112 * u * z, by - 48 * u * z, 224 * u * z, 96 * u * z, "#ffffff", 4 * u, 20 * u);
          c.fillStyle = "#ffffff";
          c.fillRect(W / 2 - 14 * u, by + 34 * u, 28 * u, 12 * u);
          this.thing(S, k, 0, 0, W / 2 - 62 * u, by, 2.5 * u);
          slab(["SIGN IT", "SELFIE", "UP TOP"][this.want(k)], W / 2 + 38 * u, by, 30 * u * z, NK, 0);
        }
        // three hands' worth of choices
        [0, 1, 2].forEach((b) => {
          const [x, y, w, h] = this.btn(S, b),
            on_ = S.last_ && S.last_.b === b && S.ct - S.last_.t < 0.16;
          box(x - w / 2, y - h / 2, w, h, on_ ? (S.last_.ok ? "#cfe0c2" : "#e3b4a6") : PAPER, 1.8, 3);
          put(x, y - 12 * u, u * 1.25, 0, () => {
            if (b === 0)
              (line([-15, 9, 9, -11], 6, "#2b2b30", 1.4),
                line([-15, 9, -20, 13], 3, "#a33326", 1),
                line([-20, 17, -8, 14, 2, 18, 14, 13], 1.6, INK, 0, 1));
            if (b === 1) (box(-17, -10, 34, 23, "#33353a", 1.4, 3), oval(0, 1, 8, 8, "#5d6f7d", 1.4), box(-13, -15, 10, 6, "#33353a", 1.2));
            if (b === 2)
              (oval(0, 5, 9, 10, SKN[1], 1.4),
                [-7, -2.4, 2.4, 7].forEach((q) => line([q, -3, q * 1.35, -15], 3.6, SKN[1], 1.4)),
                line([-9, 7, -16, -1], 3.8, SKN[1], 1.4));
          });
          txt(["Sign", "Photo", "High five"][b], x, y + 31 * u, 19 * u, INK);
          if (S.keys) way(x, y - 58 * u, 20 * u, [Math.PI, -Math.PI / 2, 0][b], 0);
        });
      },
      bot(S, p) {
        if (S.i > 15 || S.t < S.t0 + p.rt * 1.8 + Math.abs(nz(S, S.i, p.sd * 5))) return;
        const w = this.want(S.q_[S.i]),
          b = slip(S, S.i, p.er * 1.3) ? (w + 1) % 3 : w,
          [x, y] = this.btn(S, b);
        return { x, y, k: ["ArrowLeft", "ArrowUp", "ArrowRight"][b] };
      },
    },
  );

  // ---- their walk-through, our sprinklers
  scn(
    "spri",
    {
      n: "Water the grass",
      go: "Tap a sprinkler as they step on it",
      on: (x) => (x.home ? (x.wx === "rain" || x.wx === "snow" ? 0 : 1.2) : 0),
      how: "They are walking through plays on your field. Tap a sprinkler as they step over it. You only have so much water.",
      pc: "They are walking through plays on your field. Click a sprinkler as they step over it. Some of your own men are out there too. Keep them dry.",
      win: { mo: 14, fans: 1 },
      ok: { mo: 8 },
      tx: [
        "You soaked your own logo. The groundskeeper wants a word.",
        "A few wet socks. They have dry ones.",
        "Half of them are squeaking. The film of it is already around.",
        "All but the punter. Their coach is holding a wet clipboard and looking at you.",
      ],
    },
    {
      init(S) {
        S.g = [];
        S.n = 0;
        S.nx = 0.2;
        S.wet = 0;
        S.sp = [0, 0, 0, 0, 0, 0].map(() => -9);
        S.w_ = S.keys ? lv(S, 15, 12, 12) : lv(S, 11, 8, 8);
        S.all = S.keys ? 16 : 8;
        S.us = 0; // our own men, soaked
        S.on_ = S.keys ? 0.5 : 0.7; // when the water stops
      },
      head(S, i) {
        const w = Math.min(S.W, 700 * S.u);
        return [S.W / 2 + (i % 2 ? 1 : -1) * w * 0.23, S.H * (0.3 + Math.floor(i / 2) * 0.2)];
      },
      R: (S) => (S.keys ? 30 : 40) * S.u,
      px(S, g, j) {
        return S.W / 2 + g.d * (-S.W / 2 - (60 - (g.e || 0)) * S.u + (S.t - g.t) * g.v * S.u - j * 40 * S.u);
      },
      go(S, i) {
        if (S.q != null || i < 0 || i > 5 || S.w_ < 1 || S.t - S.sp[i] < 1.1) return;
        S.w_--;
        S.sp[i] = S.t;
        sfx("cut");
      },
      step(S, dt) {
        S.nx -= dt;
        if (S.nx <= 0 && S.n < S.all) {
          const h = hsh(S.seed, S.n);
          S.g.push({
            e: S.n ? 0 : Math.max(150, S.W / 2 / S.u - 330),
            r: (S.n + Math.floor(h * 2)) % 3,
            d: hsh(S.seed, S.n + 20) < 0.5 ? 1 : -1,
            v: (92 + h * 62) * lv(S, 0.85, 1.05, 1.25) * deep(S) * (S.keys ? 1.8 : 1),
            us: S.keys && S.n % 4 === 2 ? 1 : 0,
            t: S.t,
            m: [0, 0, 0],
            n: S.n,
          });
          S.n++;
          S.nx = lv(S, 1.65, 1.4, 1.25) * (S.keys ? 0.8 : 1);
        }
        S.sp.forEach((t0, i) => {
          const a = S.t - t0;
          if (a < 0.1 || a > S.on_) return;
          const [x] = this.head(S, i);
          S.g.forEach((g) => {
            if (g.r !== Math.floor(i / 2)) return;
            g.m.forEach((m, j) => {
              if (m || Math.abs(this.px(S, g, j) - x) > this.R(S)) return;
              g.m[j] = S.ct;
              if (g.us) {
                S.us++;
                sfx("groan");
                return note(S, "He is ours", x, this.head(S, i)[1] - 90 * S.u, 0);
              }
              S.wet++;
              if (g.m.every(Boolean)) note(S, "All three", x, this.head(S, i)[1] - 90 * S.u);
            });
          });
          if (!S.calm && R() < 0.3) puff(S, x + (R() - 0.5) * 100 * S.u, this.head(S, i)[1] - 30 * S.u, 1, "#cfe0e4", 60, 4, 260);
        });
        if (S.q != null) return;
        S.hint = `${S.wet} wet, water for ${S.w_}`;
        const last = S.g[S.g.length - 1];
        if ((S.n >= S.all && last && (S.t - last.t) * last.v * S.u > S.W + 180 * S.u) || (!S.w_ && Math.max(...S.sp) < S.t - 0.9))
          end(S, (S.wet - S.us * 1.5) / (lv(S, 19.5, 25.5, 28) * (S.keys ? 1.34 : 1)), [
            "You watered the logo",
            "A few wet socks",
            "Squeaking all day",
            "Soaked",
          ]);
      },
      tap(S, X, Y) {
        let b = -1,
          d = 95 * S.u;
        for (let i = 0; i < 6; i++) {
          const [x, y] = this.head(S, i),
            q = Math.hypot(X - x, Y - y + 14 * S.u);
          if (q < d) ((d = q), (b = i));
        }
        if (b >= 0) this.go(S, b);
      },
      draw(S) {
        const { W, H, u } = S;
        wall(S, "prac", () => {
          shade(0, H * 0.14, "#d3cfb9", "#efe0bb");
          trees(H * 0.12, W, 34 * u, "#7db066", 8);
          lawn(0, H * 0.13, W, H, 10, 0, "#43cf5b", "#35bd4f");
          for (let i = 0; i < 7; i++) {
            c.fillStyle = "rgba(232,225,208,.65)";
            c.fillRect(0, H * (0.2 + i * 0.1), W, 1.6);
          }
          // early light, long shadows of the uprights
          c.fillStyle = "rgba(40,50,30,.13)";
          poly([W * 0.1, H, W * 0.16, H, W * 0.42, H * 0.14, W * 0.4, H * 0.14], "rgba(40,50,30,.13)", 0);
          poly([W * 0.5, H, W * 0.56, H, W * 0.66, H * 0.14, W * 0.64, H * 0.14], "rgba(40,50,30,.13)", 0);
          put(W / 2, H * 0.5, u, 0, () => {
            c.globalAlpha = 0.5;
            oval(0, 0, 92, 40, S.mc[0][0], 2);
            txt(T[S.me].a, 0, 2, 52, S.mc[0][1], "center", 900);
            c.globalAlpha = 1;
          });
        });
        for (let r = 0; r < 3; r++) {
          [0, 1].forEach((k) => {
            const i = r * 2 + k,
              [x, y] = this.head(S, i),
              a = S.t - S.sp[i],
              on_ = a > 0.1 && a < S.on_ + 0.02;
            oval(x, y + 6 * u, this.R(S), 24 * u, on_ ? "rgba(190,214,220,.35)" : "rgba(30,40,24,.10)", 0);
            if (!on_) {
              c.setLineDash([5, 6]);
              c.beginPath();
              c.ellipse(x, y + 6 * u, this.R(S), 24 * u, 0, 0, TAU);
              c.lineWidth = 1.6;
              c.strokeStyle = "rgba(239,230,210,.75)";
              c.stroke();
              c.setLineDash([]);
            }
            const up = a < 0.95 ? Math.min(1, a * 12) : 0;
            oval(x, y + 4 * u, 21 * u, 11 * u, S.w_ ? "#2f8cff" : "#77808a", 3.4 * u);
            box(x - 5 * u, y - (2 + up * 12) * u, 10 * u, (8 + up * 12) * u, "#4a4d52", 1.4, 2);
            oval(x, y - (2 + up * 12) * u, 7 * u, 3 * u, "#2b2d31", 1.2);
          });
          S.g
            .filter((g) => g.r === r)
            .forEach((g) =>
              g.m.forEach((m, j) => {
                const w = m ? S.ct - m : 0,
                  x = this.px(S, g, j) + (m ? g.d * w * 120 * u : 0),
                  y = this.head(S, r * 2)[1] + 8 * u;
                if (x < -50 * u || x > W + 50 * u) return;
                man(c, x, y, 92 * u, {
                  k: S.kt[g.us ? 0 : 1],
                  n: [12, 54, 88, 7, 71, 33][(g.n + j * 2) % 6],
                  sk: SKN[(g.n * 3 + j) % 7],
                  p: m ? (w < 0.5 ? "cheer" : "run") : "run",
                  a: S.t * (m ? 17 : 7) + j,
                  bd: [0.1, 1, 0.3][j],
                });
                if (g.us && j === 1 && !m) slab("OURS", x, y - 112 * u, 21 * u, GLD);
                if (m)
                  for (let q = 0; q < 4; q++)
                    oval(x + (hsh(q, g.n + j) - 0.5) * 40 * u, y - (30 + ((S.ct * 90 + q * 19) % 60)) * u, 1.8 * u, 3 * u, "#cfe0e4", 0);
              }),
            );
          // the arcs of water fall in front of them
          [0, 1].forEach((k) => {
            const i = r * 2 + k,
              [x, y] = this.head(S, i),
              a = S.t - S.sp[i];
            if (a > 0.06 && a < S.on_ + 0.02) {
              const z = Math.min(1, (a - 0.06) * 9);
              for (let q = -3; q < 4; q++)
                line(
                  [x, y - 13 * u, x + q * 11 * u * z, y - (74 - Math.abs(q) * 8) * u * z, x + q * 22 * u * z, y + 10 * u],
                  6 * u,
                  q % 2 ? "#ffffff" : "#5cc4ff",
                  0,
                  1,
                );
            }
          });
        }
      },
      bot(S, p) {
        for (let i = 0; i < 6; i++) {
          const [x, y] = this.head(S, i),
            r = Math.floor(i / 2);
          for (const g of S.g) {
            if (g.r !== r || g.m[1]) continue;
            const id = g.n + "_" + (i % 2);
            if (S.nb["done" + g.n] || (g.us && !slip(S, "us" + g.n, p.er * 2))) continue;
            // aims to have the middle man over the head when the water comes
            const lead = 0.42,
              m = (this.px(S, g, 1) - x) * g.d + g.v * S.u * (lead + nz(S, id, p.sd * 3.4));
            if (m >= 0 && m < 30 * S.u && !slip(S, id, p.er * 2.2) && S.w_ > 0) {
              S.nb["done" + g.n] = 1;
              // one of ours in the way: let them go, if he notices
              if (
                !g.us &&
                S.g.some((q) => q.us && q.r === r && [0, 1, 2].some((j) => Math.abs(this.px(S, q, j) + q.d * q.v * S.u * 0.3 - x) < 70 * S.u)) &&
                !slip(S, "mix" + id, p.er * 3)
              )
                return;
              return { x, y, k: String(i + 1) };
            }
          }
        }
      },
    },
  );

  // ---- eye to eye in the ice bath
  scn(
    "ice",
    {
      n: "Ice bath, no blinking",
      go: "Tap when he blinks",
      on: () => 1,
      how: "Their captain is in the other tub. Tap the moment he blinks. Both eyes. Nothing else counts.",
      win: { f: [["rd", 3, "h"]], mo: 5 },
      ok: { f: [["rd", 2, "h"]] },
      tx: [
        "You called a sneeze. He is telling everybody. He has a good story voice.",
        "It ended when the trainer needed the tub.",
        "He blinked. He knows it, you know it, the ice knows it.",
        "Every single one. He got out first and forgot his towel.",
      ],
    },
    {
      init(S) {
        S.i = -1;
        S.hit_ = 0;
        S.no = 0;
        S.nx = 1.1;
        S.bl = 0;
        const n = 10,
          a = [...Array(n).keys()].sort((x, y) => hsh(S.seed, x) - hsh(S.seed, y));
        S.ev = [...Array(n)].map((_, i) => (a.indexOf(i) < 5 ? 0 : 1 + Math.floor(hsh(S.seed, i + 30) * 5)));
        // the first one is honest
        S.ev[S.ev.indexOf(0)] = S.ev[0];
        S.ev[0] = 0;
        S.nx = 0.9;
        S.e = null;
        S.lid = [0, 0];
      },
      step(S, dt) {
        const e = S.e,
          t = e ? S.t - e.t : 9;
        // 0 blink, 1 wink left, 2 wink right, 3 squint, 4 looks away, 5 yawn
        const tg =
          !e || t > e.d
            ? [0, 0]
            : e.k === 0
              ? [1, 1]
              : e.k === 1
                ? [1, 0]
                : e.k === 2
                  ? [0, 1]
                  : e.k === 3
                    ? [0.55, 0.55]
                    : e.k === 5
                      ? [0.3, 0.3]
                      : [0, 0];
        S.lid = S.lid.map((v, i) => v + (tg[i] - v) * Math.min(1, dt * 34));
        if (S.q != null) return;
        S.nx -= dt;
        if (e && e.k === 0 && !e.r && t > e.d + e.g) {
          e.r = 1;
          note(S, "Missed one", S.W / 2, S.H * 0.2, 0);
        }
        if (S.nx <= 0) {
          S.i++;
          if (S.i >= S.ev.length)
            return end(S, (S.hit_ - S.no * 0.6) / 5, ["He tells it well", "Call it a draw", "He blinked", "He forgot his towel"]);
          const k = S.ev[S.i],
            d = k === 0 ? lv(S, 0.34, 0.25, 0.19) / (1 + S.dep * 0.15) : 0.3 + hsh(S.seed, S.i) * 0.35;
          S.e = { k, t: S.t, d, g: lv(S, 0.38, 0.31, 0.22), r: 0 };
          S.nx = d + 0.5 + hsh(S.seed, S.i + 60) * 0.65;
        }
        S.hint = `Blinks caught: ${S.hit_}`;
      },
      go(S) {
        if (S.q != null || S.t < (S.lk || 0)) return;
        S.lk = S.t + 0.25;
        const e = S.e;
        if (e && e.k === 0 && !e.r && S.t - e.t < e.d + e.g) {
          e.r = 1;
          S.hit_++;
          note(S, ["Got him", "Again", "That is a blink"][S.hit_ % 3], S.W / 2, S.H * 0.2);
          sfx("tick");
        } else {
          S.no++;
          note(
            S,
            e && S.t - e.t < 0.9
              ? { 1: "That was a wink", 2: "That was a wink", 3: "He is squinting", 4: "He looked at the clock", 5: "He is yawning" }[e.k] ||
                  "You flinched"
              : "You flinched",
            S.W / 2,
            S.H * 0.2,
            0,
          );
          sfx("cut");
        }
      },
      tap(S) {
        this.go(S);
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          e = S.e && S.t - S.e.t < S.e.d ? S.e.k : -1,
          sh = S.calm ? 0 : Math.sin(S.ct * 31) * 0.8;
        wall(S, "tub", () => {
          c.fillStyle = "#a9b6b4";
          c.fillRect(0, 0, W, H);
          for (let y = 0; y < H; y += 34 * u) line([0, y, W, y], 1, "#8f9e9c");
          for (let y = 0, j = 0; y < H; y += 34 * u, j++)
            for (let x = (j % 2) * 34 * u - 60; x < W; x += 68 * u) line([x, y, x, y + 34 * u], 1, "#8f9e9c");
          hatch(0, 0, W, H * 0.5, "rgba(40,60,64,.12)", 6);
          box(X - 150 * u, H * 0.05, 96 * u, 58 * u, PAPER, 1.6);
          txt("QUIET", X - 102 * u, H * 0.05 + 21 * u, 21 * u, INK);
          txt("MEN HURTING", X - 102 * u, H * 0.05 + 41 * u, 13, INK);
          // a clock that has not moved since 1998
          oval(X + 118 * u, H * 0.05 + 30 * u, 30 * u, 30 * u, PAPER, 2);
          line([X + 118 * u, H * 0.05 + 30 * u, X + 118 * u, H * 0.05 + 12 * u], 2, INK);
          line([X + 118 * u, H * 0.05 + 30 * u, X + 131 * u, H * 0.05 + 36 * u], 2, INK);
        });
        const r = 78 * u,
          y0 = H * 0.36,
          sk = SKN[0];
        // his shoulders, his neck, his face
        put(X + sh, y0, r, 0, () => {
          c.beginPath();
          c.moveTo(-3, 4.4);
          c.bezierCurveTo(-2.9, 2.6, -2.3, 2.15, -1.2, 1.85);
          c.quadraticCurveTo(-0.68, 1.6, -0.66, 0.9);
          c.lineTo(0.66, 0.9);
          c.quadraticCurveTo(0.68, 1.6, 1.2, 1.85);
          c.bezierCurveTo(2.3, 2.15, 2.9, 2.6, 3, 4.4);
          c.closePath();
          pen(sk, 0.03);
          c.fillStyle = dk(sk, 0.3);
          c.beginPath();
          c.moveTo(-0.62, 0.95);
          c.quadraticCurveTo(0, 1.95, 0.66, 0.9);
          c.quadraticCurveTo(0.66, 1.6, 1.2, 1.85);
          c.quadraticCurveTo(0, 2.05, -0.62, 0.95);
          c.fill();
          line([-1.9, 2.7, -1, 2.95, -0.12, 2.68], 0.03, dk(sk, 0.5), 0, 1);
          line([1.9, 2.7, 1, 2.95, 0.12, 2.68], 0.03, dk(sk, 0.5), 0, 1);
        });
        head(X + sh, y0, r, {
          sk,
          hr: "locs",
          brd: "full",
          lids: S.lid,
          look: e === 4 ? 1 : 0,
          brow: e === 3 ? 1 : 0.5,
          op: e === 5 ? 0.9 : 0,
          mo: -0.3,
        });
        // breath
        if (!S.calm)
          for (let i = 0; i < 3; i++) {
            const t = (S.ct * 0.35 + i / 3) % 1;
            c.globalAlpha = 0.3 * (1 - t);
            oval(X + (12 + i * 6) * u + t * 60 * u, y0 + 74 * u - t * 40 * u, (14 + t * 36) * u, (8 + t * 20) * u, "#f2f2ea", 0);
          }
        c.globalAlpha = 1;
        // the ice, his tub, and the edge of yours
        const ty = H * 0.67;
        c.fillStyle = "#7fa0a8";
        c.fillRect(0, ty - 8 * u, W, 70 * u);
        for (let i = 0; i < Math.ceil(W / (26 * u)); i++) {
          const x = (i + hsh(i, 2) * 0.6) * 26 * u,
            q = ty - (6 + hsh(i, 3) * 20) * u + (S.calm ? 0 : Math.sin(S.ct * 1.4 + i) * 2);
          put(x, q, u, hsh(i, 4) * 3, () => (box(-13, -11, 26, 22, "#dbe8e8", 1.4, 4), box(-9, -7, 11, 8, "#f4f8f4", 0, 2)));
        }
        box(-12, ty + 14 * u, W + 24, 74 * u, "#8b9094", 2.2, 8 * u);
        c.fillStyle = "#6d7276";
        c.fillRect(0, ty + 60 * u, W, 28 * u);
        c.fillStyle = "#7fa0a8";
        c.fillRect(0, ty + 88 * u, W, H);
        line([0, ty + 89 * u, W, ty + 89 * u], 2, INK);
        label(`${T[S.op].n}, captain`, X, ty + 40 * u, 18 * u);
        [-1, 1].forEach((d) => {
          const x = X + d * 74 * u;
          blob(
            [
              x - 50 * u,
              H + 60 * u,
              x - 40 * u,
              H - 74 * u,
              x - 14 * u,
              H - 104 * u + sh,
              x + 14 * u,
              H - 104 * u + sh,
              x + 40 * u,
              H - 74 * u,
              x + 50 * u,
              H + 60 * u,
            ],
            SKN[1],
            2,
          );
          blob([x + 6 * u, H - 96 * u, x + 30 * u, H - 80 * u, x + 42 * u, H, x + 12 * u, H], dk(SKN[1], 0.2), 0);
        });
        for (let i = 0; i < Math.ceil(W / (40 * u)); i++)
          put(
            (i + 0.4) * 40 * u,
            H - (14 + hsh(i, 8) * 26) * u,
            u * 1.3,
            hsh(i, 9) * 3,
            () => (box(-13, -11, 26, 22, "#dbe8e8", 1.4, 4), box(-9, -7, 11, 8, "#f4f8f4", 0, 2)),
          );
      },
      bot(S, p) {
        const e = S.e;
        if (!e || e.bt || S.t - e.t < p.rt * 1.05 + Math.abs(nz(S, S.i, p.sd * 2.6))) return;
        e.bt = 1;
        const fool = slip(S, S.i, p.er * 1.9);
        if ((e.k === 0) === fool) return;
        return { x: S.W / 2, y: S.H * 0.6, k: " " };
      },
    },
  );

  // ---- he said a thing; finish it
  const RAP = [
    ["My grandma runs that route, and she runs it in a DRESS.", "Then ask her who is cleaning up this whole entire mess."],
    ["We watched your film. We laughed until it hurt our SIDES.", "Then buckle up. You are too short for all my other rides."],
    ["You block like you are holding someone's COAT.", "And you are all alone out here inside a sinking boat."],
    ["I had your poster on my wall. I threw the poster OUT.", "I never heard your name before. So what is this about?"],
    ["Your bus smells like a sandwich and a SHOE.", "That bus is going home with six. What will your bus do?"],
    ["I eat you kids for breakfast with some TOAST.", "You drop more than you swallow, man. I saw you on that post."],
    ["They put you on the punt team since you cannot find the BALL.", "I found it twice against you, and you never moved at all."],
    ["Your coach has got his clipboard upside DOWN.", "He reads it fine. It says tonight we run you out of town."],
    ["I looked you up. Three stars, and two came from your MOM.", "She gave you one for effort. She is sweet like that. Stay calm."],
    ["You had one highlight. You must watch it every NIGHT.", "You are in it, on your back. Somebody turned off your light."],
    ["That helmet is too big. It wobbles when you NOD.", "And yet it fits the man who beat your whole defensive squad."],
    ["We packed a lunch, a lead and our own winning SONG.", "Pack up the lunch, the lead, the bus, and take your band along."],
    ["My cleats cost more than your entire CAR.", "Then use them, man. So far they have not gotten very far."],
    ["You run like you are late to clean your ROOM.", "You tackle like a tired man who leans upon a broom."],
  ];
  const DUD = [
    "That is a hurtful thing to say on a Saturday.",
    "My lawyer will be in touch about that one.",
    "Please keep my grandmother out of this.",
    "You too, and good luck with your season.",
    "I know you are, but what am I?",
    "Ask me again after lunch.",
    "I had a better one in the shower.",
    "My mom said not to talk to strangers.",
    "We can still be friends, you know.",
    "Somebody else wrote that for you.",
  ];
  scn(
    "trash",
    {
      n: "Finish his sentence",
      go: "Pick the one that rhymes",
      on: (x) => (x.riv ? 2.2 : 1),
      how: "He talks, you answer. Pick the comeback that rhymes with his last word, before he walks off.",
      win: { mo: 12, room: 2 },
      ok: { mo: 7 },
      tx: [
        'You said "you too." It is on a shirt already. They start with some momentum.',
        "Your timing was off. Your bench laughed anyway, to be kind.",
        "He had nothing. He tied a shoe that was already tied.",
        "Five for five. Their bench clapped before they caught themselves.",
      ],
      cost: { mo: -5 },
    },
    {
      init(S) {
        S.i = 0;
        S.pt = 0;
        const a = [...RAP.keys()].sort((x, y) => hsh(S.seed, x) - hsh(S.seed, y));
        S.r_ = a.slice(0, 5);
        S.o_ = a.slice(5);
        this.next(S);
      },
      next(S) {
        const k = S.r_[S.i],
          n = lv(S, 0, 1, 2),
          o = [[RAP[k][1], 1]];
        for (let j = 0; j < 2; j++) o.push([j < n ? RAP[S.o_[(S.i * 2 + j) % S.o_.length]][1] : DUD[(S.seed + S.i * 2 + j) % DUD.length], 0]);
        S.op_ = o.sort((x, y) => hsh(S.seed + S.i, x[0].length) - hsh(S.seed + S.i, y[0].length));
        S.t0 = S.t + 0.25;
        S.pk = null;
        S.per = lv(S, 7, 5.4, 4.4) / (1 + S.dep * 0.1);
      },
      step(S) {
        if (S.q != null) return;
        S.hint = "";
        if (S.pk == null) {
          if (S.t - S.t0 > S.per) this.go(S, -1);
        } else if (S.t - S.pt_ > 0.75) {
          if (++S.i > 4) end(S, S.pt / 5, ['"You too."', "They laughed to be kind", "He had nothing", "Their bench clapped"]);
          else this.next(S);
        }
      },
      go(S, b) {
        if (S.pk != null || S.q != null || S.t < S.t0) return;
        S.pk = b;
        S.pt_ = S.t;
        const ok = b >= 0 && S.op_[b][1];
        S.pt += ok ? 0.66 + 0.34 * cl(1.5 - ((S.t - S.t0) / S.per) * 1.35, 0, 1) : -0.18;
        note(
          S,
          b < 0 ? "He walked off" : ok ? ["Oh no", "That one hurt", "Write that down"][S.i % 3] : "That does not rhyme",
          S.W / 2,
          S.H * 0.44,
          ok,
        );
        sfx(ok ? "cheer" : "groan");
      },
      bar: (S) => [`Round ${Math.min(5, S.i + 1)} of 5`, S.pk == null ? 1 - (S.t - S.t0) / S.per : 1],
      row(S, i) {
        const w = Math.min(S.W - 20, 560 * S.u),
          h = 70 * S.u;
        return [S.W / 2, S.H - 42 * S.u - (2.5 - i) * (h + 7 * S.u), w, h];
      },
      tap(S, X, Y) {
        for (let i = 0; i < 3; i++) {
          const [x, y, w, h] = this.row(S, i);
          if (Math.abs(X - x) < w / 2 && Math.abs(Y - y) < h / 2 + 3) return this.go(S, i);
        }
      },
      draw(S) {
        const { W, H, u } = S,
          fy = H * 0.66;
        wall(S, "fifty", () => {
          shade(0, H * 0.3, "#4b5564", "#8b8478");
          crowd(-6, H * 0.05, W + 12, H * 0.27, [S.mc[0][0], S.mc[1][0], "#b9ad97", S.mc[0][0]], 19 * u, 3);
          lawn(0, H * 0.335, W, H, 8);
          for (let i = 0; i < 5; i++) {
            c.fillStyle = "rgba(232,225,208,.75)";
            c.fillRect(0, H * (0.37 + i * i * 0.026), W, 1.4 + i);
          }
        });
        const talk = S.pk == null && S.q == null,
          ok = S.pk != null && S.pk >= 0 && S.op_[S.pk][1],
          bob = S.calm ? 0 : Math.sin(S.ct * 8) * 3 * u;
        // his friends, then him, then the back of your man
        [-1, 1].forEach((d) =>
          man(c, W / 2 + d * 128 * u, H * 0.55, 190 * u, {
            k: S.kt[1],
            n: d < 0 ? 44 : 91,
            sk: SKN[d < 0 ? 0 : 3],
            p: ok ? "cheer" : "stand",
            a: S.ct * 5,
          }),
        );
        man(c, W / 2 + 34 * u + (talk ? bob : 0), fy, 300 * u, {
          k: S.kt[1],
          n: 52,
          sk: SKN[1],
          p: ok ? "stand" : "block",
          bd: 0.8,
          look: ok ? 1 : -0.2,
        });
        man(c, W / 2 - 74 * u - (ok ? bob : 0), fy + 40 * u, 340 * u, { k: S.kt[0], n: 5, sk: SKN[2], b: 1, p: "stand", bd: 0.4 });
        // the line, set like a pull quote
        const w = Math.min(W - 24, 560 * u),
          px = 23 * u,
          L = RAP[S.r_[Math.min(4, S.i)]][0].split(" "),
          lastw = L.pop();
        c.font = tf(px * 0.95);
        const rows = wraps([...L, lastw].join(" "), w - 34 * u),
          h = rows.length * px * 1.16 + 26 * u,
          y = H * 0.115;
        box(W / 2 - w / 2, y, w, h, PAPER, 1.8);
        poly([W / 2 + 26 * u, y + h - 1.5, W / 2 + 40 * u, y + h + 22 * u, W / 2 + 56 * u, y + h - 1.5], PAPER, 1.8);
        c.fillStyle = PAPER;
        c.fillRect(W / 2 + 25 * u, y + h - 5, 33 * u, 5);
        rows.forEach((r, i) => {
          const yy = y + 13 * u + px * 0.62 + i * px * 1.16;
          if (i === rows.length - 1) {
            c.font = tf(px * 0.95);
            const a = r.slice(0, r.length - lastw.length),
              tw = c.measureText(r).width,
              aw = c.measureText(a).width;
            txt(a, W / 2 - tw / 2, yy, px, INK, "left");
            txt(lastw, W / 2 - tw / 2 + aw, yy, px, "#d3190f", "left", 900);
          } else txt(r, W / 2, yy, px, INK);
        });
        // your answers
        S.op_.forEach((o, i) => {
          const [x, yy, ww, hh] = this.row(S, i),
            me_ = S.pk === i;
          box(x - ww / 2, yy - hh / 2, ww, hh, S.pk == null ? PAPER : o[1] ? "#cfe0c2" : me_ ? "#e3b4a6" : "#d8cfbb", 1.8, 2);
          oval(x - ww / 2 + 23 * u, yy, 14 * u, 14 * u, "#2b2622", 0);
          txt(String(i + 1), x - ww / 2 + 23 * u, yy + 1, 17 * u, PAPER);
          let q = Math.max(15, 17 * u);
          c.font = plain(q, 600);
          const r = wraps(o[0], ww - 58 * u),
            lw_ = o[0].split(" ").pop();
          c.textAlign = "left";
          c.textBaseline = "middle";
          c.fillStyle = INK;
          r.forEach((t, j) => {
            const xx = x - ww / 2 + 46 * u,
              y_ = yy + (j - (r.length - 1) / 2) * q * 1.24;
            c.fillStyle = INK;
            c.font = plain(q, 600);
            if (j < r.length - 1) return c.fillText(t, xx, y_);
            // the word that has to rhyme
            const a = t.slice(0, t.length - lw_.length);
            c.fillText(a, xx, y_);
            const aw = c.measureText(a).width;
            c.fillStyle = "#c2201a";
            c.font = plain(q * 1.08, 900);
            c.fillText(lw_, xx + aw, y_);
          });
        });
      },
      bot(S, p) {
        if (S.pk != null || S.t < S.t0 + p.rt * 8.5 + Math.abs(nz(S, S.i, p.sd * 12))) return;
        let b = S.op_.findIndex((o) => o[1]);
        if (slip(S, S.i, p.er * 2)) b = (b + 1) % 3;
        const [x, y] = this.row(S, b);
        return { x, y, k: String(b + 1) };
      },
    },
  );

  // ---- the big screen, in pieces
  scn(
    "jumbo",
    {
      n: "Fix the big screen",
      go: "Tap a panel to turn it",
      on: (x) => (x.home ? (x.night ? 2 : 1.2) : 0),
      how: "The panels came back from repair the wrong way up. Tap one to turn it until the picture is right.",
      win: { fans: 3, mo: 8 },
      ok: { fans: 2 },
      tx: [
        "The whole stadium watched the first quarter sideways. Fans down 1.",
        "It works if you tilt your head. A lot of people are tilting their heads.",
        "Picture up, sound up, electrician up the ladder clapping.",
        "Done with time to spare. They put your face on it, eating.",
      ],
      cost: { fans: -1 },
    },
    {
      init(S) {
        const [n, m] = lv(S, [3, 2], [3, 3], [3, 3]);
        S.n = n;
        S.m = m;
        S.p = [...Array(n * m)].map((_, i) => ({ r: 1 + Math.floor(hsh(S.seed, i) * 3), a: 0 }));
        S.p.forEach((p) => (p.a = p.r));
        S.T = lv(S, 16, 13.4, 11.2) / deep(S);
      },
      step(S, dt) {
        S.p.forEach((p) => (p.a += (p.r - p.a) * Math.min(1, dt * 20)));
        if (S.q != null) return;
        const ok = S.p.filter((p) => p.r % 4 === 0).length;
        S.hint = `${ok} of ${S.p.length} right`;
        if (ok === S.p.length) end(S, 0.7 + 0.3 * cl(((S.T - S.t) / S.T) * 2.6, 0, 1), ["", "", "Picture is up", "Time to spare"]);
        else if (S.t > S.T) end(S, (ok / S.p.length) * 0.58, ["Sideways", "Tilt your head", "", ""]);
      },
      bar: (S) => ["Gates open", 1 - S.t / S.T],
      cell(S, i) {
        const s = Math.min((S.W - 44) / S.n, (S.H * 0.5) / S.m, 178 * S.u);
        return [S.W / 2 + ((i % S.n) - (S.n - 1) / 2) * s, S.H * 0.38 + (Math.floor(i / S.n) - (S.m - 1) / 2) * s, s];
      },
      go(S, i) {
        const p = S.p[i];
        if (!p || S.q != null) return;
        p.r++;
        sfx("cut");
      },
      tap(S, X, Y) {
        S.p.forEach((_, i) => {
          const [x, y, s] = this.cell(S, i);
          if (Math.abs(X - x) < s / 2 && Math.abs(Y - y) < s / 2) this.go(S, i);
        });
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          s = this.cell(S, 0)[2],
          w = s * S.n,
          h = s * S.m;
        wall(S, "night", () => {
          shade(0, H, "#1f2a3e", "#6d6a6e");
          for (let i = 0; i < 70; i++) oval(hsh(i, 1) * W, hsh(i, 2) * H * 0.5, 0.9, 0.9, "#cfd0c4", 0);
          poly([0, H * 0.78, W * 0.3, H * 0.73, W * 0.7, H * 0.73, W, H * 0.78, W, H, 0, H], "#3b3d45", 1.6);
          crowd(0, H * 0.79, W, H * 0.24, ["#4a4d56", "#565963", dk(A, 0.4)], 17 * u, 5);
          c.fillStyle = "rgba(20,22,34,.45)";
          c.fillRect(0, H * 0.73, W, H);
          // steel
          [-1, 1].forEach((d) => {
            const x = W / 2 + d * w * 0.3;
            line([x - 11 * u, H * 0.38, x - 11 * u, H * 0.8], 5 * u, "#55585f", 1.6);
            line([x + 11 * u, H * 0.38, x + 11 * u, H * 0.8], 5 * u, "#55585f", 1.6);
            for (let y = H * 0.5; y < H * 0.78; y += 26 * u) line([x - 11 * u, y, x + 11 * u, y + 26 * u], 2.6 * u, "#55585f", 1.2);
          });
        });
        box(W / 2 - w / 2 - 13 * u, H * 0.38 - h / 2 - 44 * u, w + 26 * u, h + 58 * u, "#26282e", 2.4, 4);
        txt(T[S.me].n.toUpperCase(), W / 2, H * 0.38 - h / 2 - 21 * u, Math.min(30 * u, (w / T[S.me].n.length) * 1.7), "#e8dcc0", "center", 900);
        // the picture: whoever is in the suit, big as a house
        const pic = back(
          S,
          "pic" + S.n + S.m,
          (pw, ph) => {
            c.fillStyle = B;
            c.fillRect(0, 0, pw, ph);
            for (let i = 0; i < 9; i++)
              poly(
                [
                  pw * (i / 8) - ph * 0.5,
                  ph,
                  pw * (i / 8) - ph * 0.5 + pw * 0.055,
                  ph,
                  pw * (i / 8) + pw * 0.055 + ph * 0.1,
                  0,
                  pw * (i / 8) + ph * 0.1,
                  0,
                ],
                mix(B, A, 0.24),
                0,
              );
            shead(pw * 0.5, ph * 0.52, Math.min(pw, ph) * 0.36, ours(S, {}));
            c.fillStyle = A;
            c.fillRect(0, ph * 0.86, pw, ph * 0.14);
            txt("MAKE SOME NOISE", pw / 2, ph * 0.932, Math.min(ph * 0.11, pw * 0.1), on(A) === "#ffffff" ? "#f3ead8" : INK, "center", 900);
            box(0, 0, pw, ph, "", ph * 0.05);
          },
          w,
          h,
          1,
        );
        S.p.forEach((p, i) => {
          const [x, y] = this.cell(S, i),
            ok = p.r % 4 === 0;
          c.save();
          c.translate(x, y);
          c.rotate((p.a * Math.PI) / 2);
          const k = S.dpr;
          c.drawImage(pic, (i % S.n) * s * k, Math.floor(i / S.n) * s * k, s * k, s * k, -s / 2, -s / 2, s, s);
          c.restore();
          // a dark line of pixels between panels
          c.strokeStyle = ok ? "rgba(30,30,36,.35)" : "#1a1b20";
          c.lineWidth = ok ? 1.5 : 5;
          c.strokeRect(x - s / 2, y - s / 2, s, s);
        });
        // scan lines, faint
        c.fillStyle = "rgba(20,20,30,.10)";
        for (let y = H * 0.38 - h / 2; y < H * 0.38 + h / 2; y += 5) c.fillRect(W / 2 - w / 2, y, w, 1.4);
        // the electrician
        const lx = W / 2 + w / 2 - 16 * u;
        [-9, 9].forEach((d) => line([lx + d * u, H * 0.38 + h / 2 - 40 * u, lx + d * 1.6 * u, H + 10], 3.4 * u, "#a57f4e", 1.4));
        for (let y = H * 0.38 + h / 2 - 20 * u; y < H; y += 22 * u) line([lx - 10 * u, y, lx + 12 * u, y], 2.8 * u, "#a57f4e", 1);
        guy(lx, H * 0.38 + h / 2 + 128 * u, 150 * u, {
          back: S.q == null,
          sk: SKN[3],
          hr: "cap",
          hat: "#c98a2f",
          top: "jacket",
          sh: "#5f6b74",
          pt: "#3a4048",
          ns: 1,
          hands:
            S.q != null && S.q >= 0.6
              ? [
                  [-6, -92],
                  [6, -92],
                ]
              : [
                  [-6, -92],
                  [12, -62],
                ],
          feet: [
            [-5, -6],
            [5, 0],
          ],
          mo: S.q >= 0.6 ? 0.9 : -0.3,
        });
      },
      bot(S, p) {
        if (S.t < (S.bz || p.rt * 3)) return;
        let i = S.bi != null && S.p[S.bi].r % 4 ? S.bi : -1;
        const fresh = i < 0;
        if (fresh) i = S.p.findIndex((q) => q.r % 4);
        if (i < 0) return;
        S.bi = i;
        S.bn = (S.bn || 0) + 1;
        const over = slip(S, "j" + S.bn, p.er * 0.6);
        S.bz = S.t + p.rt * 0.8 + Math.abs(nz(S, "j" + S.bn, p.sd * 3));
        if (fresh && !S.bf) return void (S.bf = 1);
        S.bf = 0;
        const [x, y] = this.cell(S, over ? (i + 1) % S.p.length : i);
        return { x, y, k: String((over ? (i + 1) % S.p.length : i) + 1) };
      },
    },
  );

  // ---- where did the field go
  scn(
    "snow",
    {
      n: "Shovel the numbers",
      go: "Scrub the lines clear",
      on: (x) => (x.wx === "snow" ? 9 : x.wx === "cold" ? 1.6 : 0),
      how: "Clear the yard lines and the numbers. Somebody is making a snow angel out there. Go around him.",
      pc: "Clear the yard lines and the numbers with the arrows. Go around the snow angels and the snowball, which covers your lines again. Leave the yellow snow alone. It will snow twice.",
      pcgo: "Arrows push the shovel",
      win: { f: [["ry", 3, "h"]], fans: 1 },
      ok: { f: [["ry", 2, "h"]] },
      tx: [
        "You cleared a nice path to nowhere. The officials will guess.",
        "Some of the lines are lines again.",
        "You can tell the 40 from the 50. That is the job.",
        "Every line, both numbers, and one dry snow angel.",
      ],
    },
    {
      init(S) {
        this.lay_(S, S.seed);
        S.ye = 0;
        S.rd = 0;
        S.sb = null;
        S.dz = -1;
        S.x = S.tx = 0;
        S.y = S.ty = 0.84;
        S.T = ((S.keys ? lv(S, 22, 16.5, 14.5) : lv(S, 11, 7.6, 7)) / (1 + S.dep * 0.12)) * (S.keys ? 1 : cl(this.hw(S) / (203 * S.u), 1, 1.5));
        S.kd = [0, 0];
        S.path = [];
        S.dn = 0;
        S.ow = 0;
      },
      // what has to be cleared, and who is lying in it
      lay_(S, sd) {
        // yard lines every 0.2 of the width and one row of numbers, as cells to be cleared
        S.c_ = [];
        for (let l = 0; l < 4; l++) for (let y = 0; y < 13; y++) S.c_.push({ x: -0.72 + l * 0.48, y: 0.14 + y * 0.052, d: 0 });
        for (let g = 0; g < 3; g++) for (let k = 0; k < 4; k++) S.c_.push({ x: -0.48 + g * 0.48 + (k - 1.5) * 0.1, y: 0.6, d: 0, b: 1 });
        S.a = { x: hsh(sd, 1) < 0.5 ? -0.24 : 0.24, y: 0.3 };
        S.as = [S.a];
        if (S.keys) {
          // four of them on a computer, each on his own line, and a snowball
          const o = Math.floor(hsh(sd, 2) * 4);
          S.as = [0.27, 0.426, 0.374, 0.322].map((y, i) => ({
            x: -0.72 + ((o + i * (o % 2 ? 1 : 3)) % 4) * 0.48 + (hsh(sd, i + 5) < 0.5 ? 0.115 : -0.115),
            y,
          }));
          S.a = S.as[0];
          S.nb_ = 0;
          S.bt_ = S.t + 1.6;
        }
        S.yl = [];
        if (S.keys) {
          // a yellow patch near the end of each line, away from the men; the line stops there
          S.yl = [0, 1, 2, 3].map((l) => ({ x: -0.72 + l * 0.48, y: (l + sd) % 2 ? 0.166 : 0.69 }));
          S.c_ = S.c_.filter((q) => !S.yl.some((a) => Math.abs(a.x - q.x) < 0.01 && (a.y > 0.5 ? q.y > a.y - 0.045 : q.y < a.y + 0.045)));
        }
        S.dn = 0;
      },
      hw: (S) => Math.min(S.W * 0.52, 400 * S.u),
      step(S, dt) {
        if (S.q != null) return;
        if (S.keys) this.ball_(S, dt);
        const sp = S.dz > S.t ? 0 : lv(S, 1.35, 1.25, 1.2) * (S.keys ? 0.65 : 1) * dt;
        if (S.kd[0] || S.kd[1]) {
          S.tx = cl(S.x + S.kd[0] * 0.2, -0.98, 0.98);
          S.ty = cl(S.y + S.kd[1] * 0.12, 0.08, 0.86);
        }
        const hw = this.hw(S) / S.H,
          dx = (S.tx - S.x) * hw,
          dy = S.ty - S.y,
          d = Math.hypot(dx, dy),
          m = Math.min(d, sp);
        S.mv = d > 0.01;
        if (d > 0.002) {
          S.x += ((dx / d) * m) / hw;
          S.y += (dy / d) * m;
          if (d > 0.01) S.dr = Math.atan2(dy, dx);
        }
        const r = 37 * S.u;
        for (const q of S.c_)
          if (!q.d && Math.hypot((q.x - S.x) * this.hw(S), (q.y - S.y) * S.H) < r) {
            q.d = 1;
            S.dn++;
          }
        S.path.push([S.x, S.y]);
        if (S.path.length > 60) S.path.shift();
        const hit = S.as.find((a) => Math.hypot((a.x - S.x) * this.hw(S), (a.y - S.y) * S.H) < (S.keys ? 51 : 44) * S.u);
        if (hit && !(S.at_ > S.t)) {
          S.ow++;
          if (S.keys) S.dz = S.t + 0.9;
          S.at_ = S.t + (S.keys ? 1.9 : 1.4);
          note(S, ["That is a guard", "He was almost done"][S.ow % 2], S.W / 2 + hit.x * this.hw(S), hit.y * S.H - 60 * S.u, 0);
          sfx("groan");
        }
        const ye = S.yl.find((a) => !a.h && Math.hypot((a.x - S.x) * this.hw(S), (a.y - S.y) * S.H) < 32 * S.u);
        if (ye) {
          ye.h = 1;
          S.ye++;
          note(
            S,
            ["Not that snow", "He is keeping that shovel", "Yellow", "Burn the shovel"][S.ye % 4],
            S.W / 2 + ye.x * this.hw(S),
            ye.y * S.H - 46 * S.u,
            0,
          );
          sfx("groan");
        }
        const k = S.dn / S.c_.length;
        S.hint = `${Math.round(k * 100)}% clear${S.keys ? (S.rd ? ", second snow" : ", first snow") : ""}`;
        if (S.keys && k >= 0.9 && !S.rd) {
          // on a computer the sky has a second helping
          S.rd = 1;
          this.lay_(S, S.seed + 1);
          // a short one: it only buries two of the four lines
          const o = Math.floor(hsh(S.seed, 77) * 3);
          for (const q of S.c_)
            if (q.b || Math.abs(q.x - (-0.72 + o * 0.48)) > 0.01 && Math.abs(q.x - (-0.72 + (o + 1) * 0.48)) > 0.01) {
              q.d = 1;
              S.dn++;
            }
          S.yl = S.yl.filter((a) => Math.hypot((a.x - S.x) * this.hw(S), (a.y - S.y) * S.H) > 60 * S.u);
          S.at_ = S.t + 1.2;
          S.sb = null;
          S.sn = null;
          S.bt = null;
          note(S, "It is snowing again", S.W / 2, S.H * 0.5, 0);
          sfx("groan");
        } else if (k >= (S.keys ? 0.9 : 0.97))
          end(
            S,
            S.keys
              ? // a cleared field is a job done: bumps, yellow snow and dawdling only cost you the last word on it
                cl(1 - S.ow * 0.12 - S.ye * 0.06 - 0.2 * cl(S.t / S.T, 0, 1), 0.62, 1)
              : 0.78 + 0.22 * cl((S.T - S.t) / 3, 0, 1) - S.ow * 0.08,
            ["", "", "You can read it", "Every line"],
          );
        else if (S.t > S.T)
          end(S, S.keys ? (S.rd + k) * 0.29 : k - 0.32 - S.ow * 0.08, ["A path to nowhere", "Some of the lines", "You can read it", "Every line"]);
      },
      // two teammates roll a snowball across: a warning at the edge, then it covers whatever it crosses
      ball_(S, dt) {
        const b = S.sb;
        if (!b) {
          if (S.t > S.bt_ && S.nb_ < 2) {
            const i = S.nb_++;
            S.sb = { d: hsh(S.seed, 30 + i) < 0.5 ? 1 : -1, y: [0.22, 0.48, 0.34, 0.7][Math.floor(hsh(S.seed, 40 + i) * 4)], t: S.t };
            S.sb.x = -S.sb.d * (S.W / 2 / this.hw(S) - 0.06);
            sfx("tick");
          }
          return;
        }
        if (S.t - b.t < 0.9) return;
        b.x += b.d * dt * 0.95;
        const R_ = 22 * S.u;
        for (const q of S.c_)
          if (q.d && Math.hypot((q.x - b.x) * this.hw(S), (q.y - b.y) * S.H) < R_) {
            q.d = 0;
            S.dn--;
          }
        if (!b.h && Math.hypot((b.x - S.x) * this.hw(S), (b.y - S.y) * S.H) < 52 * S.u) {
          b.h = 1;
          S.dz = S.t + 1.2;
          note(S, "Flattened", S.W / 2 + S.x * this.hw(S), S.y * S.H - 70 * S.u, 0);
          S.shake = 0.15;
          sfx("hit");
        }
        if (Math.abs(b.x) > S.W / 2 / this.hw(S) + 0.25) {
          S.sb = null;
          S.bt_ = S.t + 0.9;
        }
      },
      bar: (S) => ["Kickoff", 1 - S.t / S.T],
      tap(S, X, Y) {
        S.tx = cl((X - S.W / 2) / this.hw(S), -0.98, 0.98);
        S.ty = cl(Y / S.H, 0.08, 0.88);
      },
      drag(S, X, Y) {
        this.tap(S, X, Y);
      },
      up(S) {
        S.tx = S.x;
        S.ty = S.y;
      },
      key(S, k) {
        if (k === "ArrowLeft") S.kd[0] = -1;
        if (k === "ArrowRight") S.kd[0] = 1;
        if (k === "ArrowUp") S.kd[1] = -1;
        if (k === "ArrowDown") S.kd[1] = 1;
      },
      keyup(S, k) {
        if (/Left|Right/.test(k)) S.kd[0] = 0;
        if (/Up|Down/.test(k)) S.kd[1] = 0;
        S.tx = S.x;
        S.ty = S.y;
      },
      draw(S) {
        const { W, H, u } = S,
          hw = this.hw(S),
          X = (x) => W / 2 + x * hw;
        wall(S, "turf", () => {
          lawn(0, 0, W, H, 9, 1, "#449335", "#3a892e");
          for (let l = -3; l < 8; l++) {
            const x = X(-0.72 + l * 0.48);
            c.fillStyle = "#e8e1d0";
            c.fillRect(x - 3.5 * u, 0, 7 * u, H);
            for (let i = 1; i < 5; i++) [0.08, 0.92].forEach((q) => c.fillRect(x + i * hw * 0.096, H * q, 3 * u, 13 * u));
          }
          [0, 1, 2].forEach((g) => txt(["40", "50", "40"][g].split("").join("  "), X(-0.48 + g * 0.48), H * 0.6, 62 * u, "#e8e1d0", "center", 900));
        });
        // the snow is its own sheet, and the shovel cuts holes in it
        const k = [W, H, S.dpr].join();
        if (!S.sn || S.sn.k !== k) {
          const o = back(
            S,
            "snw",
            () => {
              c.fillStyle = "#e9ebe6";
              c.fillRect(0, 0, W, H);
              for (let i = 0; i < 260; i++)
                oval(
                  hsh(i, 1) * W,
                  hsh(i, 2) * H,
                  (14 + hsh(i, 3) * 46) * u,
                  (4 + hsh(i, 4) * 10) * u,
                  i % 2 ? "rgba(255,255,252,.5)" : "rgba(176,190,200,.28)",
                  0,
                );
              hatch(0, 0, W, H, "rgba(150,164,176,.14)", 9, 0.3);
            },
            W,
            H,
            1,
          );
          const q = (S.sn = document.createElement("canvas"));
          q.k = k;
          q.width = o.width;
          q.height = o.height;
          q.g = q.getContext("2d");
          q.g.drawImage(o, 0, 0);
          q.g.scale(S.dpr, S.dpr);
          q.g.globalCompositeOperation = "destination-out";
          S.c_.forEach((e) => e.d && (q.g.beginPath(), q.g.arc(X(e.x), e.y * H, 36 * u, 0, TAU), q.g.fill()));
          S.lp = null;
          q.o = o;
        }
        const g = S.sn.g,
          sx = X(S.x),
          sy = S.y * H;
        if (S.lp) {
          g.beginPath();
          g.moveTo(S.lp[0], S.lp[1]);
          g.lineTo(sx, sy);
          g.lineCap = "round";
          g.lineWidth = 70 * u;
          g.strokeStyle = "#000";
          g.stroke();
        }
        S.lp = [sx, sy];
        if (S.sb && S.ct && S.t - S.sb.t >= 0.9) {
          // fresh snow behind the ball
          const r = 23 * u,
            z = S.dpr,
            bx = X(S.sb.x),
            by = S.sb.y * H;
          g.globalCompositeOperation = "source-over";
          if (bx > r && bx < W - r) g.drawImage(S.sn.o, (bx - r) * z, (by - r) * z, 2 * r * z, 2 * r * z, bx - r, by - r, 2 * r, 2 * r);
          g.globalCompositeOperation = "destination-out";
        }
        c.drawImage(S.sn, 0, 0, W, H);
        // where the paint is, for anybody who has not shoveled this one before
        c.globalAlpha = 0.6;
        for (let l = 0; l < 4; l++) {
          const x = X(-0.72 + l * 0.48);
          c.setLineDash([16 * u, 12 * u]);
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, H);
          c.lineWidth = 7 * u;
          c.strokeStyle = "#5aa6e8";
          c.stroke();
        }
        c.setLineDash([]);
        [0, 1, 2].forEach((g) => txt(["40", "50", "40"][g].split("").join("  "), X(-0.48 + g * 0.48), H * 0.6, 62 * u, "#5aa6e8", "center", 900));
        c.globalAlpha = 1;
        // the snow angel, a guard in full pads
        S.yl.forEach((a) => {
          if (a.h) return;
          const x = X(a.x),
            y = a.y * H;
          blob(
            [x - 25 * u, y, x - 12 * u, y - 13 * u, x + 10 * u, y - 15 * u, x + 26 * u, y - 2 * u, x + 13 * u, y + 13 * u, x - 13 * u, y + 12 * u],
            "rgba(246,214,40,.8)",
            0,
          );
          blob(
            [x - 15 * u, y + 1 * u, x - 6 * u, y - 7 * u, x + 8 * u, y - 6 * u, x + 15 * u, y + 2 * u, x + 4 * u, y + 7 * u],
            "rgba(214,170,10,.75)",
            0,
          );
          [[-31, 9, 4], [30, -11, 3.4], [24, 15, 3]].forEach((q) => oval(x + q[0] * u, y + q[1] * u, q[2] * u, q[2] * 0.6 * u, "rgba(246,214,40,.8)", 0));
        });
        const f = S.calm ? 0.5 : 0.5 + Math.sin(S.ct * 4) * 0.5;
        S.as.forEach((a, n) => {
          const ax = X(a.x),
            ay = a.y * H;
          [-1, 1].forEach(
            (d) => (
              oval(ax + d * 25 * u, ay - 12 * u, 24 * u, 22 * u, "rgba(120,136,150,.35)", 0),
              oval(ax + d * 13 * u, ay + 34 * u, 15 * u, 21 * u, "rgba(120,136,150,.35)", 0)
            ),
          );
          put(ax, ay + 58 * u, u * 1.18, 0, () =>
            guy(0, 0, 100, {
              ns: 1,
              sk: SKN[1 + n * 2],
              hr: "bean",
              hat: S.mc[0][1],
              top: "hoodie",
              sh: S.mc[0][0],
              pt: "#7d8288",
              fat: 1,
              w: 1.25,
              hands: [
                [-32, -66 - f * 26],
                [32, -66 - f * 26],
              ],
              feet: [
                [-9 - f * 9, -3],
                [9 + f * 9, -3],
              ],
              mo: 0.9,
              op: 0.4,
              lids: [0.9, 0.9],
            }),
          );
        });
        // you and the shovel
        const dr = S.dr == null ? -Math.PI / 2 : S.dr,
          st = S.mv ? S.ct * 11 : 0;
        put(sx, sy, u, dr + Math.PI / 2, () => {
          blob([-37, -4, -30, -15, 0, -19, 30, -15, 37, -4, 0, -8], "#f3f4ef", 1.2);
          box(-35, -9, 70, 13, "#7a4a34", 1.8, 3);
          line([0, 2, 0, 52], 4, "#a57f4e", 1.6);
        });
        guy(sx - Math.cos(dr) * 46 * u, sy - Math.sin(dr) * 34 * u + 46 * u, 98 * u, {
          sk: SKN[2],
          hr: "bean",
          hat: "#a33326",
          top: "jacket",
          sh: "#5b6470",
          pt: "#3a4048",
          back: Math.sin(dr) < 0.2,
          ...walk(st, S.mv ? 0.9 : 0),
          hands: [
            [-6, -56],
            [6, -62],
          ],
        });
        if (S.sb) {
          const b = S.sb,
            r = 40 * u,
            w = S.t - b.t < 0.9,
            bx = X(b.x) + (w && !S.calm ? Math.sin(S.ct * 22) * 3 * u : 0),
            by = b.y * H;
          guy(bx - b.d * 58 * u, by + 40 * u, 96 * u, {
            sk: SKN[4],
            hr: "bean",
            hat: GLD,
            top: "hoodie",
            sh: S.mc[0][0],
            pt: "#3a4048",
            flip: b.d < 0,
            ...walk(w ? 0 : S.ct * 13, w ? 0 : 1),
            hands: [
              [20, -62],
              [22, -48],
            ],
          });
          oval(bx, by + 34 * u, r, 9 * u, "rgba(90,110,140,.35)", 0);
          oval(bx, by, r, r, "#ffffff", 3.6 * u);
          const q = S.calm ? 0 : b.x * 9;
          [0, 2.1, 4.2].forEach((e) => oval(bx + Math.cos(q + e) * r * 0.5, by + Math.sin(q + e) * r * 0.5, r * 0.2, r * 0.13, "#cfdcf2", 0));
          if (w) slab("HEADS UP", bx + b.d * 110 * u, by, 24 * u, GLD);
        }
        // still coming down
        if (!S.calm) {
          c.fillStyle = "rgba(255,255,255,.9)";
          for (let i = 0; i < 46; i++) {
            const y = ((hsh(i, 5) + S.ct * (0.07 + hsh(i, 6) * 0.08)) % 1) * H;
            c.fillRect(((((hsh(i, 7) + Math.sin(S.ct * 0.7 + i) * 0.012) % 1) + 1) % 1) * W, y, 2.6, 2.6);
          }
        }
      },
      // the test player on a computer: the shortest walk to the next snowy spot, around whatever he notices
      plan_(S, p) {
        const yl = S.yl.filter((a, i) => !a.h && !slip(S, "yl" + i, p.er * 2));
        if (S.pn) {
          // a turn waits for the middle of the lane
          const h = /Left|Right/.test(S.kh_ || ""),
            v = /Left|Right/.test(S.pn[0]),
            o = h ? S.x * this.hw(S) - S.pn[1] : S.y * S.H - S.pn[2],
            w = /Left|Up/.test(S.kh_ || "") ? -o : o;
          if (S.kh_ && h !== v && w < -5 * S.u && w > -10 * S.u) return;
          const k = S.pn[0];
          S.pn = null;
          return { kh: k };
        }
        // a man lying still is seen by everybody; how wide a berth he gets depends on the player
        const men = S.as.map((a, i) => ({ x: a.x, y: a.y, r: (62 - Math.abs(nz(S, "a" + i + "," + Math.floor(S.t / 3), p.sd * 150))) * S.u })),
          fx = S.x * this.hw(S) + S.kd[0] * 24 * S.u,
          fy = S.y * S.H + S.kd[1] * 24 * S.u;
        if (
          S.t < (S.bz || 0) &&
          !men.some((a) => Math.hypot(a.x * this.hw(S) - fx, a.y * S.H - fy) < a.r) &&
          !yl.some((a) => Math.hypot(a.x * this.hw(S) - fx, a.y * S.H - fy) < 40 * S.u)
        )
          return;
        const g = 16 * S.u,
          hw = this.hw(S),
          nx = Math.floor((1.96 * hw) / g) + 1,
          ny = Math.floor((0.78 * S.H) / g) + 1,
          X = (i) => -0.98 * hw + (i % nx) * g,
          Y = (i) => 0.08 * S.H + Math.floor(i / nx) * g,
          px = S.x * hw,
          py = S.y * S.H,
          b = S.sb && !slip(S, "sb" + S.nb_, p.er * 2) ? S.sb : 0,
          bad = (i) =>
            yl.some((a) => Math.hypot(a.x * hw - X(i), a.y * S.H - Y(i)) < 43 * S.u) ||
            men.some((a) => Math.hypot(a.x * hw - X(i), a.y * S.H - Y(i)) < a.r) ||
            (b && Math.abs(b.y * S.H - Y(i)) < 68 * S.u && (X(i) - b.x * hw) * b.d > -50 * S.u && (X(i) - b.x * hw) * b.d < 420 * S.u),
          s0 = cl(Math.round((px + 0.98 * hw) / g), 0, nx - 1) + nx * cl(Math.round((py - 0.08 * S.H) / g), 0, ny - 1),
          D = [],
          F = [],
          Q = [s0],
          B_ = [];
        if (s0 === S.s0_ && S.bt && !S.bt.d && S.t < S.bu) return;
        S.s0_ = s0;
        D[s0] = 0;
        for (let i = 0; i < nx * ny; i++) B_[i] = bad(i) ? 18 : 1;
        for (let h = 0; h < Q.length; h++) {
          const i = Q[h];
          for (const [d, k] of [
            [-nx, "ArrowUp"],
            [nx, "ArrowDown"],
            [-1, "ArrowLeft"],
            [1, "ArrowRight"],
          ]) {
            const j = i + d;
            if (j < 0 || j >= nx * ny || (Math.abs(d) === 1 && Math.floor(i / nx) !== Math.floor(j / nx))) continue;
            const v = D[i] + B_[j] + (i === s0 && k === S.kh_ ? -0.5 : 0);
            if (D[j] == null || v < D[j] - 1e-6) ((D[j] = v), (F[j] = i === s0 ? k : F[i]), Q.push(j));
          }
        }
        let best = null,
          bv = 1e9,
          bt = null;
        const keep = S.bt && !S.bt.d && S.t < S.bu;
        S.c_.forEach((q, n) => {
          if (q.d || (keep && q !== S.bt)) return;
          const cx = Math.round((q.x * hw + 0.98 * hw) / g),
            cy = Math.round((q.y * S.H - 0.08 * S.H) / g);
          for (let y = cy - 3; y <= cy + 3; y++)
            for (let x = cx - 3; x <= cx + 3; x++) {
              const i = y * nx + x;
              if (x < 0 || y < 0 || x >= nx || y >= ny || (F[i] == null && i !== s0)) continue;
              if (Math.hypot(q.x * hw - X(i), q.y * S.H - Y(i)) > 33 * S.u) continue;
              const v = D[i] + nz(S, "n" + n, p.sd * 20);
              if (v < bv)
                ((bv = v),
                  (best =
                    i !== s0
                      ? F[i]
                      : Math.abs(q.y * S.H - py) > Math.abs(q.x * hw - px)
                        ? q.y * S.H > py
                          ? "ArrowDown"
                          : "ArrowUp"
                        : q.x * hw > px
                          ? "ArrowRight"
                          : "ArrowLeft"),
                  (bt = q));
            }
        });
        if (!keep) {
          S.bt = bt;
          S.bu = S.t + 1.6;
          S.bz = S.t + p.rt * 0.5 + p.sd;
        }
        if (best && best !== S.kh_) S.pn = [best, X(s0), Y(s0)];
      },
      bot(S, p) {
        if (S.t < p.rt + 0.1) return;
        if (S.keys) return this.plan_(S, p);
        if (S.bt == null || S.bt.d || S.t > S.bu) {
          const f = (q) => Math.hypot((q.x - S.x) * this.hw(S) * 1.7, (q.y - S.y) * S.H) + nz(S, "n" + S.c_.indexOf(q), p.sd * 420);
          const a = S.c_.filter((q) => !q.d);
          if (!a.length) return;
          S.bt = a.sort((x, y) => f(x) - f(y))[0];
          S.bu = S.t + 1.2;
          S.bz = S.t + p.rt * 0.12 + p.sd * 0.4;
        }
        if (S.t < S.bz) return;
        let tx = S.bt.x,
          ty = S.bt.y;
        // around the man on the ground
        const ax = (S.a.x - S.x) * this.hw(S),
          ay = (S.a.y - S.y) * S.H;
        if (Math.hypot(ax, ay) < 74 * S.u && !slip(S, "a" + Math.floor(S.t), p.er * 2)) {
          tx = S.x + (ax > 0 ? -0.2 : 0.2);
          ty = S.y + (ty > S.y ? 0.06 : -0.06);
        }
        const dx = (tx - S.x) * this.hw(S),
          dy = (ty - S.y) * S.H;
        return {
          x: S.W / 2 + tx * this.hw(S),
          y: ty * S.H,
          hold: 1,
          kh: Math.abs(dx) > Math.max(12 * S.u, Math.abs(dy) * 0.6) ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : dy < 0 ? "ArrowUp" : "ArrowDown",
        };
      },
    },
  );

  // ---- rain, a flat roof, and forty dry uniforms
  scn(
    "roof",
    {
      n: "The locker room roof",
      go: "Slide the bucket under the drips",
      on: (x) => (x.wx === "rain" ? 9 : x.home ? 0.8 : 0.4),
      how: "The roof leaks in eleven places and you have one bucket. Watch where the ceiling swells, and be there.",
      pc: "The roof leaks in eleven places and you have one bucket. Watch where the ceiling swells, then hold left or right to be there.",
      pcgo: "Hold left or right, under the drips",
      win: { f: [["px", 3, "h"]], room: 1 },
      ok: { f: [["px", 2, "h"]] },
      tx: [
        "The whole offense will play in damp socks. The bill for the roof is $4K.",
        "Half dry. The dry half is not sharing.",
        "Uniforms dry, floor mostly dry, one shoe lost.",
        "Not a drop on the floor. They named the bucket after you.",
      ],
      cost: { cash: -0.004 },
    },
    {
      init(S) {
        S.x = S.to = 0;
        S.d_ = [];
        S.n = 0;
        S.nx = 0.4;
        S.got = 0;
        S.miss = 0;
        S.kd = 0;
        S.all = 17;
        S.pd = [];
      },
      hw: (S) => Math.min(S.W * 0.44, 380 * S.u),
      step(S, dt) {
        if (S.kd) S.to = cl(S.x + S.kd * 0.35, -1, 1);
        const v = 3.1 * dt;
        S.x += cl(S.to - S.x, -v, v);
        S.nx -= dt;
        if (S.nx <= 0 && S.n < S.all && S.q == null) {
          const h = hsh(S.seed, S.n),
            far = lv(S, 0.45, 0.6, 0.72);
          // never where the bucket already is
          let x = S.x + (h < 0.5 ? -1 : 1) * (far * 0.55 + hsh(S.seed, S.n + 30) * far * 1.5);
          if (x < -1) x = S.x + (-1 - x) + far * 0.55;
          if (x > 1) x = S.x - (x - 1) - far * 0.55;
          S.d_.push({ x: cl(x, -1, 1), t: S.t, n: S.n, f: lv(S, 0.9, 0.54, 0.48) / deep(S) });
          S.n++;
          S.nx = lv(S, 0.78, 0.42, 0.37) / deep(S);
        }
        for (const d of S.d_) {
          if (d.d || S.t - d.t < d.f + 0.42) continue;
          d.d = 1;
          const ok = Math.abs(d.x - S.x) * this.hw(S) < 40 * S.u * room(S, this.hw(S));
          if (ok) {
            S.got++;
            S.splash = S.ct;
            sfx("tick");
          } else {
            S.miss++;
            S.pd.push(d.x);
            puff(S, S.W / 2 + d.x * this.hw(S), S.H * 0.84, 5, "#9db7bf", 80, 3, 300);
            if (S.miss % 3 === 1)
              note(
                S,
                ["Number 74's socks", "Not the playbook", "Somebody's lunch"][Math.floor(S.miss / 3) % 3],
                S.W / 2 + d.x * this.hw(S),
                S.H * 0.74,
                0,
              );
            sfx("cut");
          }
        }
        S.d_ = S.d_.filter((d) => !d.d);
        if (S.q != null) return;
        S.hint = `${S.got} caught, ${S.miss} on the floor`;
        if (S.n >= S.all && !S.d_.length) end(S, (S.got - 1.5) / (S.all - 2), ["Damp socks", "Half dry", "Dry enough", "Not a drop"]);
      },
      tap(S, X) {
        S.to = cl((X - S.W / 2) / this.hw(S), -1, 1);
      },
      drag(S, X) {
        this.tap(S, X);
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.kd = -1;
        if (k === "ArrowRight" || k === "d") S.kd = 1;
      },
      keyup(S, k) {
        if ((/Left|^a$/.test(k) && S.kd < 0) || (/Right|^d$/.test(k) && S.kd > 0)) {
          S.kd = 0;
          S.to = S.x;
        }
      },
      draw(S) {
        const { W, H, u } = S,
          hw = this.hw(S),
          top = H * 0.17,
          fl = H * 0.86;
        wall(S, "eq", () => {
          c.fillStyle = "#8e8a78";
          c.fillRect(0, 0, W, H);
          // ceiling tiles with old water marks
          c.fillStyle = "#d8cfb8";
          c.fillRect(0, 0, W, top);
          for (let i = -8; i < 9; i++) line([W / 2 + i * 70 * u, top, W / 2 + i * 120 * u, 0], 1.2, "#a79d85");
          [0.35, 0.7].forEach((q) => line([0, top * q, W, top * q], 1.2, "#a79d85"));
          for (let i = 0; i < 6; i++) oval(hsh(i, 2) * W, top * (0.25 + hsh(i, 3) * 0.6), (20 + hsh(i, 4) * 20) * u, 8 * u, "rgba(130,96,50,.32)", 0);
          line([0, top, W, top], 3, INK);
          hatch(0, top, W, H * 0.25, "rgba(40,36,24,.18)", 6);
          // a rail of game uniforms
          line([0, H * 0.33, W, H * 0.33], 5 * u, "#6d6a64", 1.6);
          const g = 64 * u;
          for (let i = 0; i <= W / g; i++) {
            const x = (i + 0.4) * g;
            line([x, H * 0.33, x, H * 0.345], 2, INK);
            jersey(x, H * 0.345, 31 * u, H * 0.185, pr(S.kt[0].j), pr(S.kt[0].trim));
            txt(String(((i * 23 + 7) % 88) + 1), x, H * 0.44, 28 * u, S.kt[0].num, "center", 850);
            box(x - 17 * u, H * 0.53, 34 * u, 62 * u, pr(S.kt[0].p), 1.4, 3);
            line([x, H * 0.53 + 14 * u, x, H * 0.53 + 62 * u], 1, INK);
          }
          c.fillStyle = "#5f5b50";
          c.fillRect(0, fl - 12 * u, W, H);
          for (let i = 1; i < 6; i++) line([0, fl - 12 * u + i * i * 5 * u, W, fl - 12 * u + i * i * 5 * u], 0.8, "#4a463d");
          box(-6, H * 0.77, W + 12, 13 * u, "#9a7650", 1.6);
          for (let x = 40 * u; x < W; x += 170 * u) box(x, H * 0.77 + 13 * u, 12 * u, fl - H * 0.77 - 20 * u, "#6e5235", 1.4);
        });
        S.pd.forEach((x) => oval(W / 2 + x * hw, fl + 4 * u, 28 * u, 6 * u, "rgba(160,188,196,.5)", 0));
        S.d_.forEach((d) => {
          const x = W / 2 + d.x * hw,
            a = S.t - d.t;
          // swell, then fall
          const s = Math.min(1, a / 0.42);
          oval(x, top, (11 + s * 17) * u, (5 + s * 12) * u, "#35b4ff", 3 * u);

          if (a > 0.42) {
            const t = Math.pow((a - 0.42) / d.f, 1.5),
              y = top + 10 * u + (H * 0.745 - top) * t;
            c.beginPath();
            c.moveTo(x, y - 34 * u);
            c.quadraticCurveTo(x + 23 * u, y + 5 * u, x, y + 16 * u);
            c.quadraticCurveTo(x - 23 * u, y + 5 * u, x, y - 34 * u);
            pen("#35b4ff", 3 * u);
          }
        });
        const x = W / 2 + S.x * hw,
          mv = Math.abs(S.to - S.x) > 0.02,
          sp = S.splash && S.ct - S.splash < 0.25;
        guy(x, fl + 8 * u, 178 * u, {
          sk: SKN[0],
          hr: "cap",
          hat: S.mc[0][1],
          top: "tee",
          sh: "#c8bda6",
          pt: "#4a4438",
          ...walk(mv ? S.ct * 16 : 0, mv ? 1 : 0),
          hands: [
            [-12, -86],
            [12, -86],
          ],
          look: 0,
          brow: -0.4,
          tilt: 0,
          held: () => (
            poly([-20, -108, 20, -108, 15, -82, -15, -82], "#8b9094", 1.4),
            oval(0, -108, 20, 5, sp ? "#dbe8e8" : "#7fa0a8", 1.3),
            poly([6, -106, 20, -108, 15, -82, 6, -82], "#6d7276", 0)
          ),
        });
        if (!S.calm) {
          c.strokeStyle = "rgba(200,216,220,.25)";
          c.lineWidth = 1.2;
          c.beginPath();
          c.stroke();
        }
      },
      bot(S, p) {
        if (S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.045;
        const d = S.d_.find((d) => !d.d && S.t - d.t > p.rt + 0.02);
        if (!d) return;
        const x = cl(d.x + nz(S, "r" + d.n, p.sd * 2.1) + (slip(S, "r" + d.n, p.er * 1.4) ? 0.24 : 0), -1, 1),
          e = x - S.x;
        return { x: S.W / 2 + x * this.hw(S), y: S.H * 0.8, hold: 1, kh: Math.abs(e) < 0.05 ? "" : e < 0 ? "ArrowLeft" : "ArrowRight" };
      },
    },
  );

  // ---- senior day: whose mom is whose
  scn(
    "senr",
    {
      n: "Senior day flowers",
      go: "Remember who holds which number",
      on: () => 0, // out of the rotation, kept for old saves
      how: "Remember who holds which number. Then the signs come down, and each senior needs his own family.",
      win: { room: 4, fans: 3 },
      ok: { room: 2, fans: 2 },
      tx: [
        "You gave the flowers to a referee's wife. She was thrilled. The mothers were not.",
        "Most of the right hugs. One long, polite one.",
        "Every senior found his people. The student section got quiet, then loud.",
        "All of them, and you remembered a grandmother's name. Nobody was ready to play for ten minutes.",
      ],
    },
    {
      init(S) {
        const a = my()
          .r.filter((p) => p.y === 3 && !p.inj)
          .sort((x, y) => y.o - x.o)
          .slice(0, 9);
        S.sr = [...Array(9)].map((_, i) => a[i] || { n: name(), i: 900 + i, p: i });
        const u_ = new Set();
        S.no = S.sr.map((p, i) => {
          let v = 1 + Math.floor(hsh(p.i || i, 41) * 98);
          while (u_.has(v)) v = (v % 98) + 1;
          u_.add(v);
          return v;
        });
        S.b = -1;
        S.pt = 0;
        S.k = 0;
        this.next(S);
      },
      next(S) {
        S.b++;
        S.n = S.b ? lv(S, 4, 5, 5) : lv(S, 3, 4, 5);
        S.f = [...Array(S.n).keys()].map((i) => i + (S.b ? 4 : 0)).sort((x, y) => hsh(S.seed + S.b, x) - hsh(S.seed + S.b, y));
        S.ask = [...S.f].sort((x, y) => hsh(S.seed + S.b + 9, x) - hsh(S.seed + S.b + 9, y)).slice(0, S.b ? 3 : 2);
        S.ph = "show";
        S.p0 = S.t;
        S.i = 0;
        S.sh = lv(S, 3.2, 2.6, 2.1) / (1 + S.dep * 0.05) + S.b * 0.35;
        S.hint = "Remember the numbers";
        S.hug = null;
      },
      step(S) {
        if (S.q != null) return;
        const t = S.t - S.p0;
        if (S.ph === "show" && t > S.sh) {
          S.ph = "ask";
          S.p0 = S.t + 0.12;
          S.hint = "Whose family?";
        } else if (S.ph === "ask" && t > lv(S, 4.4, 3.6, 3)) this.go(S, -1);
        else if (S.ph === "hug" && t > 0.6) {
          S.i++;
          S.hug = null;
          if (S.i >= S.ask.length) {
            if (S.b)
              end(S, S.pt / 5, [
                "Flowers to a referee's wife",
                "Most of the right hugs",
                "Every senior found his people",
                "You knew the grandmother",
              ]);
            else this.next(S);
          } else {
            S.ph = "ask";
            S.p0 = S.t;
            S.hint = "Whose family?";
          }
        }
      },
      spot(S, i) {
        const w = Math.min((S.W - 8) / S.n, 180 * S.u);
        return [S.W / 2 + (i - (S.n - 1) / 2) * w, S.H * 0.43, w];
      },
      go(S, i) {
        if (S.ph !== "ask" || S.t < S.p0 || i >= S.n) return;
        const ok = i >= 0 && S.f[i] === S.ask[S.i],
          j = S.f.indexOf(S.ask[S.i]);
        S.pt += ok ? 1 : 0;
        S.hug = { i, ok, j };
        S.ph = "hug";
        S.p0 = S.t;
        const [x, y] = this.spot(S, Math.max(0, i));
        note(S, i < 0 ? "She waved at you" : ok ? "That is her" : "Not his mother", x, y - 130 * S.u, ok);
        sfx(ok ? "tick" : "groan");
      },
      tap(S, X, Y) {
        for (let i = 0; i < S.n; i++) {
          const [x, y, w] = this.spot(S, i);
          if (Math.abs(X - x) < w / 2 && Y > y - 170 * S.u && Y < y + 70 * S.u) return this.go(S, i);
        }
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0];
        wall(S, "sen", () => {
          shade(0, H * 0.1, "#b9c3c0", "#e4dcc6");
          crowd(-6, H * 0.05, W + 12, H * 0.2, [A, B, A, "#cfc5b0"], 17 * u, 9);
          c.fillStyle = "rgba(30,24,18,.16)";
          c.fillRect(0, 0, W, H * 0.25);
          c.fillStyle = dk(A, 0.1);
          c.fillRect(0, H * 0.245, W, 26 * u);
          txt("THANK YOU, SENIORS", W / 2, H * 0.245 + 14 * u, 18 * u, on(A) === "#ffffff" ? "#f3ead8" : INK);
          lawn(0, H * 0.245 + 26 * u, W, H, 8);
          for (let i = 0; i < 5; i++) {
            c.fillStyle = "rgba(232,225,208,.7)";
            c.fillRect(0, H * (0.33 + i * i * 0.032), W, 1.5 + i);
          }
        });
        const dn = S.ph === "show" ? 0 : 1,
          sg = S.ph === "show" ? cl((S.t - S.p0) * 5, 0, 1) : 0;
        S.f.forEach((f, i) => {
          const [x, y, w] = this.spot(S, i),
            h = Math.min(172 * u, w * 2.3),
            p = S.sr[f],
            sk = skn(p),
            show = S.ph === "show" || (S.hug && (S.hug.j === i || S.hug.i === i)),
            hap = S.hug && S.hug.ok && S.hug.i === i;
          // dad or a brother a step behind, mom in front
          guy(x + w * 0.2, y - 12 * u, h * 1.04, {
            sk: mix(sk, "#8a5f40", 0.15),
            hr: ["bald", "cap", "fade", "gray", "short"][f % 5],
            hc: f % 2 ? "#6f6a62" : "#1b1512",
            hat: B,
            brd: f % 3 ? "" : "full",
            top: "polo",
            sh: "#d8cdb6",
            pt: "#4a4438",
            fat: f % 2,
            mo: 0.5,
            hands: hap
              ? [
                  [-10, -104],
                  [12, -104],
                ]
              : undefined,
          });
          guy(x - w * 0.07, y, h * 0.94, {
            sk,
            hr: ["bun", "long", "locs", "braid", "afro"][(f * 2) % 5],
            w: 0.9,
            top: "tee",
            sh: A,
            pt: "#33373f",
            mo: hap ? 1 : 0.5,
            op: hap ? 0.5 : 0,
            hands: show
              ? [
                  [-15, -93],
                  [15, -93],
                ]
              : [
                  [-9, -52],
                  [9, -52],
                ],
            held() {
              if (show) {
                box(-20, -128, 40, 34, PAPER, 1.4);
                txt(String(S.no[f]), 0, -110, 27, dk(A, 0.05) === "#ffffff" ? INK : lum(A) > 0.55 ? INK : A, "center", 900);
              } else box(-13, -56, 26, 13, "#d9cdb2", 1.2);
            },
          });
        });
        if (S.ph !== "show" && S.i < S.ask.length) {
          const f = S.ask[S.i],
            p = S.sr[f],
            t = S.ph === "ask" ? cl((S.t - S.p0 + 0.35) / 0.4, 0, 1) : 1,
            hg = S.hug && S.hug.i >= 0 ? ease(cl((S.t - S.p0) / 0.5, 0, 1)) : 0,
            [hx, hy] = hg ? this.spot(S, S.hug.i) : [W / 2, 0],
            x = W / 2 + (hx - W / 2) * hg,
            y = H * (1.2 - t * 0.36) + (hy + 34 * u - H * 0.84) * hg,
            h = (250 - hg * 78) * u;
          guy(x, y, h, {
            sk: skn(p),
            hr: HR[f % 6],
            back: hg > 0,
            top: "jersey",
            sh: pr(S.kt[0].j),
            num: S.no[f],
            nc: S.kt[0].num,
            pt: pr(S.kt[0].p),
            w: 1.3,
            mo: 0.5,
            ...walk(t < 1 || (hg && hg < 1) ? S.ct * 12 : 0, t < 1 || (hg && hg < 1) ? 1 : 0),
            hands: [
              [-14, -50],
              [9, -66],
            ],
            held: () => {
              line([9, -66, 7, -54], 3, "#327b24", 1);
              [
                [4, -74],
                [10, -78],
                [15, -73],
                [9, -71],
              ].forEach((q, i) => ball(q[0], q[1], 4, 4, i % 2 ? "#c98f8a" : "#e6d9b8", 1));
            },
          });
          if (!hg) label(`${p.n}, number ${S.no[f]}`, W / 2, H * 0.86, 20 * u);
        }
      },
      bot(S, p) {
        if (S.ph !== "ask" || S.t < S.p0 + p.rt * 2.6) return;
        let i = S.f.indexOf(S.ask[S.i]);
        if (slip(S, "f" + S.b + S.i, p.er * 2.6)) i = (i + 1) % S.n;
        const [x, y] = this.spot(S, i);
        return { x, y: y - 60 * S.u, k: String(i + 1) };
      },
    },
  );

  // ---- eight faces, one picture
  scn(
    "photo",
    {
      n: "The team picture",
      go: "Tap when all eight look at you",
      on: (x) => (x.po ? 9 : 0.8),
      how: "Four shots. Take the picture when all eight look at the camera with their eyes open. It never lasts.",
      win: { room: 3, mo: 6 },
      ok: { room: 2 },
      tx: [
        "It will hang in the lobby for forty years. One man is mid-sneeze.",
        "They will crop two people out of it.",
        "Good picture. Even the kicker has his eyes open.",
        "All eight, chins up, jackets straight. {qb}'s mother ordered twelve copies.",
      ],
    },
    {
      init(S) {
        S.n = 4;
        S.pt = 0;
        S.f = [...Array(8)].map((_, i) => ({ b: 0, i }));
        S.men = [...Array(8)].map((_, i) => guyAt([[4, 5, 6, 5, 0, 1, 2, 7][i]], i > 3 ? 0 : i));
        S.k = 0;
        S.gd = 0;
        S.nx = 0.6;
        this.mess(S);
        S.fr = -9;
        S.T = 22;
      },
      // somebody is always doing something, until for a moment nobody is
      mess(S) {
        const n = 2 + Math.floor(hsh(S.seed, S.k) * 3);
        S.f.forEach((f) => (f.b = 0));
        for (let j = 0; j < n; j++) S.f[Math.floor(hsh(S.seed, S.k * 7 + j) * 8)].b = 1 + Math.floor(hsh(S.seed, S.k * 7 + j + 3) * 4);
        S.gd = 0;
        S.k++;
      },
      step(S, dt) {
        if (S.q != null) return;
        if (S.t - S.fr < 0.7) return;
        S.nx -= dt;
        if (S.nx <= 0) {
          if (S.gd) {
            this.mess(S);
            S.nx = 0.42 + hsh(S.seed, S.k + 50) * 0.5;
          } else if (S.k % 3 && hsh(S.seed, S.k + 80) < 0.72) {
            this.mess(S);
            S.nx = 0.36 + hsh(S.seed, S.k + 50) * 0.44;
          } else {
            S.f.forEach((f) => (f.b = 0));
            S.gd = 1;
            S.g0 = S.t;
            S.k++;
            S.nx = lv(S, 0.7, 0.5, 0.42) / (1 + S.dep * 0.12);
          }
        }
        S.hint = `${S.n} shot${S.n === 1 ? "" : "s"} left`;
        if (!S.n || S.t > S.T) end(S, S.pt / 3.7, ["Mid-sneeze", "Crop two people out", "Good picture", "Twelve copies"]);
      },
      go(S) {
        if (S.q != null || !S.n || S.t - S.fr < 0.72 || S.t < 0.2) return;
        const bad = S.f.filter((f) => f.b).length;
        S.n--;
        S.pt += [1, 0.5, 0.2][bad] || 0;
        S.fr = S.t;
        S.fl2 = S.ct;
        const j = S.f.find((f) => f.b);
        note(
          S,
          bad
            ? bad > 1
              ? `${bad} of them moved`
              : ["", "He blinked", "He is looking at a bird", "He is talking", "He has a hand up"][j.b]
            : "That is the one",
          S.W / 2,
          S.H * 0.17,
          !bad,
        );
        sfx(bad ? "cut" : "tick");
      },
      tap(S) {
        this.go(S);
      },
      draw(S) {
        const { W, H, u } = S,
          A = cr(S.mc[0][0], "#24206b") < 1.6 ? S.mc[0][1] : S.mc[0][0];
        flat(S, "studio", () => {
          c.fillStyle = "#2fb4ff";
          c.fillRect(0, 0, W, H);
          for (let i = 0; i < 14; i += 2)
            poly(
              [
                W / 2,
                H * 0.36,
                W / 2 + Math.cos((i / 14) * TAU) * H,
                H * 0.36 + Math.sin((i / 14) * TAU) * H,
                W / 2 + Math.cos(((i + 1) / 14) * TAU) * H,
                H * 0.36 + Math.sin(((i + 1) / 14) * TAU) * H,
              ],
              "#52c4ff",
              0,
            );
          // the good curtains
          [-1, 1].forEach((d) => {
            const x = W / 2 + d * W * 0.5;
            for (let i = 0; i < 3; i++)
              blob(
                [
                  x + d * 20,
                  -20,
                  x - d * (62 - i * 18) * u,
                  -20,
                  x - d * (50 - i * 18) * u,
                  H * 0.3,
                  x - d * (34 - i * 14) * u,
                  H * 0.62,
                  x + d * 20,
                  H * 0.62,
                ],
                ["#c4203a", RED, "#c4203a"][i],
                3.4 * u,
              );
          });
          c.fillStyle = "#ffb52e";
          c.fillRect(0, H * 0.6, W, H);
          for (let i = 0; i < 6; i++) line([W / 2 + (i - 2.5) * W * 0.16, H * 0.6, W / 2 + (i - 2.5) * W * 0.42, H], 3 * u, "#e08a12");
          line([0, H * 0.6, W, H * 0.6], 3.6 * u, NK);
          box(W / 2 - 66 * u, 20 * u, 132 * u, 72 * u, GLD, 3.6 * u, 8 * u);
          box(W / 2 - 55 * u, 30 * u, 110 * u, 52 * u, A, 3 * u, 5 * u);
          slab(`${G.y}`, W / 2, 57 * u, 42 * u, "#fff");
        });
        const one = (i, x, y, h) => {
          const f = S.f[i],
            m = S.men[i],
            b = f.b,
            J = (k) => (S.calm ? 0 : Math.sin(S.ct * 30 + i) * k);
          tguy(x + (b === 3 ? J(1.5) : 0) * u, y, h, {
            top: "suit",
            sh: i % 2 ? "#3a2f8f" : "#24206b",
            sl: i % 2 ? "#3a2f8f" : "#24206b",
            tie: A,
            w: i < 4 ? 1.12 : 1,
            nolegs: 1,
            ns: 1,
            f: tman(m, {
              hr: ["fade", "afro", "flat", "locs", "short", "bald", "braids", "fade"][i],
              brd: ["", "goat", "", "full", "", "full", "", "stache"][i],
              gl: i === 6 ? "geek" : "",
              eye: b === 1 ? "shut" : b === 2 ? "wide" : 0,
              look: b === 2 ? [1, -1.1] : b === 4 ? [-0.8, 0] : [0, 0.15],
              mo: [["smile", "grin", "smile"][i % 3], "wob", "oh", "open", "grin"][b],
              op: b === 3 ? 0.5 + Math.abs(J(0.5)) : 0,
              br: b === 1 ? -0.5 : 0,
              rot: b === 2 ? 0.14 : 0,
            }),
            hands:
              b === 4
                ? [
                    [-14, -36],
                    [26, -92 + J(3)],
                  ]
                : [
                    [-13, -34],
                    [13, -34],
                  ],
            // the bird is real
            held:
              b === 2
                ? () =>
                    put(
                      4,
                      -112,
                      0.72,
                      0,
                      () => (
                        blob([-16, 0, -20, -12, -4, -20, 14, -12, 24, -16, 18, 2, 2, 8], "#5ff0c8", 3),
                        oval(-14, -16, 9, 9, "#5ff0c8", 3),
                        poly([-22, -18, -33, -14, -22, -11], "#ff9a1f", 2.4),
                        oval(-15, -18, 2.4, 3, NK, 0),
                        line([-2, 8, -2, 16], 2.6, "#ff9a1f"),
                        line([5, 7, 5, 16], 2.6, "#ff9a1f")
                      ),
                    )
                : null,
          });
        };
        const g = Math.min(W / 4.1, 132 * u);
        for (let i = 0; i < 4; i++) one(i, W / 2 + (i - 1.5) * g, H * 0.575, 262 * u);
        box(-8, H * 0.52, W + 16, 14 * u, "#fff", 3 * u);
        c.fillStyle = "#b04be0";
        c.fillRect(0, H * 0.52 + 14 * u, W, 30 * u);
        line([0, H * 0.52 + 44 * u, W, H * 0.52 + 44 * u], 3 * u, NK);
        for (let i = 4; i < 8; i++) one(i, W / 2 + (i - 5.5) * g, H * 0.775, 278 * u);
        box(-8, H * 0.715, W + 16, 14 * u, "#fff", 3 * u);
        c.fillStyle = "#b04be0";
        c.fillRect(0, H * 0.715 + 14 * u, W, 40 * u);
        // who is not ready, in words the size of the problem
        S.f.forEach((f, i) => {
          if (f.b && S.q == null)
            slab(
              ["", "BLINK", "BIRD", "YAP", "WAVE"][f.b],
              W / 2 + ((i % 4) - 1.5) * g,
              i < 4 ? H * 0.188 : H * 0.376,
              25 * u,
              "#ffffff",
              "#b3160d",
              ((i % 3) - 1) * 0.08,
            );
        });
        // the frame lines in the finder
        c.strokeStyle = "#fff";
        c.lineWidth = 4 * u;
        const x0 = 12 * u,
          y0 = H * 0.19,
          x1 = W - 12 * u,
          y1 = H * 0.8,
          q = 26 * u;
        [
          [x0, y0, 1, 1],
          [x1, y0, -1, 1],
          [x0, y1, 1, -1],
          [x1, y1, -1, -1],
        ].forEach(([x, y, a, b]) => {
          c.beginPath();
          c.moveTo(x + a * q, y);
          c.lineTo(x, y);
          c.lineTo(x, y + b * q);
          c.stroke();
        });
        // the shutter button
        const by = H - 112 * u;
        oval(W / 2, by, 43 * u, 43 * u, "#fff", 3.8 * u);
        oval(W / 2, by, 32 * u, 32 * u, S.ct - (S.fl2 || -9) < 0.15 ? "#fff" : RED, 3.4 * u);
        for (let i = 0; i < 4; i++) box(W / 2 + 62 * u + i * 21 * u, by - 9 * u, 15 * u, 19 * u, i < S.n ? PAPER : "rgba(0,0,0,.3)", 1.2, 2);
        const fl = S.ct - (S.fl2 || -9);
        if (fl < 0.22) {
          c.fillStyle = `rgba(255,252,240,${S.calm ? 0.35 * (1 - fl / 0.22) : 0.85 * (1 - fl / 0.22)})`;
          c.fillRect(0, 0, W, H);
        }
      },
      bot(S, p) {
        if (S.t - S.fr < 0.75 || !S.n) return;
        if (S.gd && S.bg_ !== S.k && S.t - S.g0 > p.rt * 1.15 + Math.abs(nz(S, "p" + S.k, p.sd * 3))) {
          S.bg_ = S.k;
          return { x: S.W / 2, y: S.H - 112 * S.u, k: " " };
        }
        // sees one coming that never came
        if (!S.gd && S.bw !== S.k) {
          S.bw = S.k;
          if (slip(S, "x" + S.k, p.er * 0.55)) return { x: S.W / 2, y: S.H - 112 * S.u, k: " " };
        }
      },
    },
  );

  // ---- two people in suits, one midfield
  scn(
    "masc",
    {
      n: "Mascot bout",
      go: "See his arm, tap the other side",
      on: (x) => (x.riv ? 2.6 : 1.1),
      how: "He swings a foam finger. See which arm goes up, tap the other side to lean away, then shove him while he wobbles.",
      pc: "He swings a foam finger. See which arm goes up, press the other arrow to lean away, then any arrow to shove him while he wobbles.",
      pcgo: "See his arm, lean the other way",
      win: { fans: 3, mo: 12 },
      ok: { mo: 8 },
      tx: [
        "Your mascot is lying down. A child is asking questions. They have the momentum.",
        "Both of them needed water. It is 110 degrees in there.",
        "Theirs sat down on the 50 and did not want to talk about it.",
        "He walked off holding his own head. The student section will sing about it.",
      ],
      cost: { mo: -6 },
    },
    {
      init(S) {
        S.i = 0;
        S.n = 7;
        S.pt = 0;
        S.ph = "wait";
        S.p0 = S.t;
        S.d = 0;
        S.ln = 0;
        S.lt = -9;
        S.lx = 0;
        S.dz = 0;
        S.sh2 = -9;
        this.next(S);
      },
      next(S) {
        const h = (k) => hsh(S.seed + S.i * 5, k);
        S.d = h(1) < 0.5 ? -1 : 1; // the side of the screen his arm goes up on
        S.wt = 0.35 + h(2) * 0.75;
        S.tw = lv(S, 0.58, 0.47, 0.39) / deep(S);
        S.fk = S.i > 1 && h(3) < lv(S, 0, 0.3, 0.45); // starts with one arm, uses the other
        S.ph = "wait";
        S.p0 = S.t;
        S.push = 0;
      },
      step(S, dt) {
        S.lx += ((S.t - S.lt < 0.42 ? S.ln : 0) - S.lx) * Math.min(1, dt * 16);
        if (S.q != null) return;
        const t = S.t - S.p0;
        S.hint = S.ph === "off" ? "Now. Shove him" : S.i ? "" : "Watch his arms";
        if (S.ph === "wait" && t > S.wt) {
          S.ph = "up";
          S.p0 = S.t;
          S.sw_ = 0;
        } else if (S.ph === "up") {
          if (S.fk && !S.sw_ && t > S.tw * 0.45) {
            S.sw_ = 1;
            S.d = -S.d;
            S.p0 = S.t;
          } else if (t > S.tw) {
            // the swing lands on the side it came from
            const ok = S.t - S.lt < 0.42 && S.ln === -S.d;
            S.ph = ok ? "off" : "hit";
            S.p0 = S.t;
            S.hx = S.ct;
            if (ok) S.pt += 0.7;
            else {
              S.shake = 0.15;
              puff(S, S.W / 2, S.H * 0.6, 8, "#e9e0cc", 90, 7);
            }
            note(S, ok ? "Missed you" : S.t - S.lt < 0.42 ? "Leaned into it" : "Foam finger", S.W / 2, S.H * 0.2, ok);
            sfx(ok ? "cut" : "hit");
          }
        } else if (S.ph === "off" && t > lv(S, 1, 0.8, 0.68)) this.nx_(S);
        else if (S.ph === "hit" && t > 0.65) this.nx_(S);
      },
      nx_(S) {
        if (++S.i >= S.n) end(S, S.pt / S.n, ["He is lying down", "Both need water", "Theirs sat down", "Holding his own head"]);
        else this.next(S);
      },
      lean(S, d) {
        if (S.q != null || S.t - S.lt < 0.5) return;
        S.lt = S.t;
        S.ln = d;
      },
      shove(S) {
        if (S.ph !== "off" || S.push > 1 || S.t - S.p0 < 0.08) return;
        S.push++;
        S.pt += 0.15;
        S.sh2 = S.ct;
        puff(S, S.W / 2, S.H * 0.45, 5, "#e9e0cc", 70, 6);
        sfx("hit");
      },
      tap(S, X) {
        if (S.ph === "off") return this.shove(S);
        this.lean(S, X < S.W / 2 ? -1 : 1);
      },
      key(S, k) {
        if (S.ph === "off") return this.shove(S);
        if (k === "ArrowLeft" || k === "a") this.lean(S, -1);
        if (k === "ArrowRight" || k === "d") this.lean(S, 1);
      },
      bar: (S) => ["His legs", 1 - S.pt / (S.n * 0.95)],
      foam(x, y, r, col) {
        put(x, y, 1, r, () => {
          blob([-8, 4, -9, -13, -4, -16, -4, -35, 4, -35, 4, -16, 9, -13, 8, 4], col, 1.2);
          line([1, -13, 1, -3], 0.8, dk(col, 0.4));
        });
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * 0.63,
          t = S.t - S.p0,
          up = S.ph === "up" ? Math.min(1, t * 7) : 0,
          sw = S.ph === "off" || S.ph === "hit" ? Math.max(0, 1 - t * 2.2) : 0,
          wob = S.ph === "off" && !S.calm ? Math.sin(S.ct * 13) * 0.06 : 0,
          pu = S.ct - S.sh2 < 0.22 ? 1 - (S.ct - S.sh2) / 0.22 : 0;
        wall(S, "mid2", () => {
          shade(0, H * 0.32, "#aab4b4", "#e2d5b8");
          crowd(-6, H * 0.03, W + 12, H * 0.27, [S.mc[0][0], S.mc[0][1], S.mc[0][0], S.mc[1][0]], 21 * u, 21);
          c.fillStyle = "rgba(30,24,18,.18)";
          c.fillRect(0, 0, W, H * 0.31);
          c.fillStyle = dk(S.mc[0][0], 0.1);
          c.fillRect(0, H * 0.31, W, 20 * u);
          lawn(0, H * 0.31 + 20 * u, W, H, 8);
          for (let i = 0; i < 6; i++) {
            c.fillStyle = "rgba(232,225,208,.75)";
            c.fillRect(0, H * (0.37 + i * i * 0.02), W, 1.3 + i * 0.9);
          }
          put(W / 2, H * 0.66, u, 0, () => {
            c.globalAlpha = 0.6;
            oval(0, 0, 190, 62, S.mc[0][0], 2);
            oval(0, 0, 176, 54, "", 2);
            c.globalAlpha = 1;
          });
        });
        // two cheerleaders and a photographer who came for this
        guy(W / 2 - 158 * u, H * 0.5, 128 * u, {
          ...body(3, { hr: "bun", sk: SKN[1], w: 0.88 }),
          top: "tee",
          sh: S.mc[0][0],
          pt: "#4a4438",
          hands: [
            [-25, -100],
            [25, -100],
          ],
          mo: 0.8,
          // shakers held up high, clear of her face
          held: (q) => q.forEach((z) => star(z[0], z[1] - 4, 11, S.mc[0][0], S.calm ? 0 : S.ct * 3, 1.4)),
        });
        guy(W / 2 + 156 * u, H * 0.51, 128 * u, {
          ...body(8, {}),
          sit: 1,
          top: "jacket",
          sh: "#537242",
          pt: "#4a4438",
          hands: [
            [-4, -58],
            [4, -58],
          ],
          held: () => (box(-7, -66, 14, 10, "#1f1e20", 1, 1), oval(0, -61, 4.4, 4.4, "#4f5a66", 1.2)),
        });
        const d = S.d,
          a = S.calm ? 0 : Math.sin(S.ct * 6),
          i = d < 0 ? 0 : 1,
          H1 = [
            [-16, -56 + a],
            [16, -56 - a],
          ];
        H1[i] = [d * (15 + up * 7 - sw * 26), -56 - up * 46 + sw * 12];
        if (S.ph === "off" && !sw) ((H1[0] = [-22, -70 + a * 4]), (H1[1] = [22, -70 - a * 4]));
        const out = S.q != null && S.q >= 0.6;
        mascot(
          W / 2 + (S.ph === "off" ? -d * 10 * u : 0) + pu * 6 * u,
          gy - pu * 8 * u,
          268 * u,
          theirs(S, {
            rot: wob + pu * 0.09 + (out ? 0.1 : 0) - d * sw * 0.05,
            sit: out,
            hands: out
              ? [
                  [-14, -34],
                  [14, -34],
                ]
              : H1,
            tilt: wob * 2,
            held: (q) =>
              [0, 1].forEach((j) => !out && this.foam(q[j][0], q[j][1], (j ? 1 : -1) * (j === i ? up * 0.25 - sw * 1.1 : 0.2), S.mc[1][1])),
          }),
        );
        // ours, from behind
        const down = S.q != null && S.q < 0.35;
        mascot(
          W / 2 + S.lx * 96 * u,
          H * 1.0 + 8 * u - pu * 14 * u,
          316 * u,
          ours(S, {
            back: 1,
            rot: S.lx * 0.2 + (down ? 0.3 : 0),
            hands: pu
              ? [
                  [-9, -98],
                  [9, -98],
                ]
              : [
                  [-17, -66],
                  [17, -66],
                ],
          }),
        );
        if (S.q == null && S.ph !== "off")
          [-1, 1].forEach((z) => way(W / 2 + z * Math.min(W * 0.41, 230 * u), H * 0.8, 24 * u, z < 0 ? Math.PI : 0, 1));
      },
      bot(S, p) {
        const id = S.i + "_" + (S.sw_ || 0);
        if (S.ph === "off") {
          if (S.t - S.p0 < p.rt * 1.2 + S.push * 0.16 + p.sd || S.t < (S.bz || 0)) return;
          S.bz = S.t + 0.14;
          return { x: S.W / 2, y: S.H * 0.5, k: "ArrowUp" };
        }
        if (S.ph !== "up" || S.nb["m" + id]) return;
        const wait = S.fk && !S.sw_ && !slip(S, "f" + S.i, p.er * 5) ? 9 : Math.max(p.rt * 0.95 + Math.abs(nz(S, id, p.sd * 2)), S.tw - 0.36);
        if (S.t - S.p0 < wait) return;
        S.nb["m" + id] = 1;
        const z = slip(S, id, p.er) ? S.d : -S.d;
        return { x: S.W * (z < 0 ? 0.2 : 0.8), y: S.H * 0.75, k: z < 0 ? "ArrowLeft" : "ArrowRight" };
      },
    },
  );

  /* ==================== defensive mini camps: three stages each, every one a little meaner ==================== */
  // scout team colors, washed too many times
  const scout = (S) =>
      S.sck ||
      (S.sck = {
        ...S.kt[0],
        j: "#ff7a1f",
        num: "#ffffff",
        h: "#ffffff",
        st: "#ff7a1f",
        p: "#ffffff",
        sock: "#ff7a1f",
        trim: "#17131c",
        ...(warm(S.kt[0].j) ? { j: "#1fb6ff", st: "#1fb6ff", sock: "#1fb6ff" } : {}),
      }),
    // the scout team wears whatever your team does not
    warm = (v) => /^#/.test(v) && parseInt(v.slice(1, 3), 16) > 150 && parseInt(v.slice(5, 7), 16) < 110,
    hd = (S) => deep(S) * (1 + S.sg * 0.13),
    msk = (S) => (S.man ? skn(S.man) : SKN[1]),
    mno = (S) => (S.man && S.man.i ? 40 + (S.man.i % 58) : 54);
  function drill(k, m, M) {
    const rep = m.rep || 3;
    const base = {
      isC: 1,
      init(S) {
        S.sg = S.rp = S.pt = 0;
        S.res = null;
        if (M.set) M.set(S);
        M.next(S);
        S.r0 = S.t + 0.05;
      },
      open: (S) => !S.res && S.q == null && S.t >= S.r0,
      score(S, v, w, x, y) {
        if (S.res || S.q != null) return;
        S.pt += v;
        S.res = { v, t: S.ct, st: S.t };
        if (w) note(S, w, x == null ? S.W / 2 : x, y == null ? S.H * 0.17 : y, v >= 0.6);
        sfx(v >= 0.6 ? "hit" : "cut");
      },
      step(S, dt) {
        if (M.anim) M.anim(S, dt);
        if (S.q != null) return;
        if (S.res) {
          if (S.t - S.res.st < (M.gap || 0.5)) return;
          const was = S.res;
          S.res = null;
          S.rp++;
          let wait = 0;
          if (S.rp >= rep) {
            S.rp = 0;
            S.sg++;
            if (S.sg > 2) return ((S.res = was), end(S, S.pt / (rep * 3), m.end));
            wait = 0.4;
            if (!M.mute) note(S, m.st[S.sg], S.W / 2, S.H * 0.3);
          }
          M.next(S);
          S.r0 = S.t + wait;
          return;
        }
        if (S.t >= S.r0) M.live(S, dt, S.t - S.r0);
      },
      bar: (S) => [m.st[Math.min(2, S.sg)], (S.sg * rep + S.rp) / (rep * 3)],
    };
    Object.assign(M, { ...base, ...M });
    scn(k, m, M, 1);
  }
  // practice field: tower, fence, sleds, grass that has had a hard week
  const yard = (S, hz, o = {}) => {
    const { W, H, u } = S;
    shade(0, H * hz, o.sky || "#58b8f3", o.low || "#d6f0ff");
    trees(H * (hz - 0.015), W, 46 * u, "#79ab67", o.seed || 4);
    if (o.tower !== 0) {
      const x = W * (o.tower || 0.82);
      [-13, 13].forEach((d) => line([x + d * u, H * hz, x + d * 0.6 * u, H * hz - 92 * u], 2.4 * u, "#6d6a62", 1));
      for (let i = 0; i < 4; i++) line([x - 12 * u, H * hz - i * 22 * u, x + 11 * u, H * hz - (i + 1) * 22 * u], 1.2 * u, "#6d6a62");
      box(x - 18 * u, H * hz - 108 * u, 36 * u, 18 * u, "#8d8676", 1.4);
      line([x - 18 * u, H * hz - 116 * u, x + 18 * u, H * hz - 116 * u], 2 * u, "#6d6a62");
    }
    for (let x = 0; x < W; x += 13 * u) line([x, H * hz - 15 * u, x, H * hz], 0.8, "#7b7a70");
    line([0, H * hz - 15 * u, W, H * hz - 15 * u], 1.4, "#7b7a70");
    lawn(0, H * hz, W, H, o.n || 9, 0, "#43cf5b", "#35bd4f");
  };
  const DIRK = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3 },
    KDIR = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"],
    // how good a reaction was: windows widen on Easy
    quick = (S, r, a = 0.42) => {
      const w = lv(S, 1.4, 1.1, 0.92);
      return r < a * w ? 1 : r < (a + 0.2) * w ? 0.72 : r < (a + 0.45) * w ? 0.3 : 0.1;
    };

  // ---- three cones and a man with the ball
  drill(
    "tkl",
    {
      n: "Tackling circuit",
      go: "Tap the cone he is running to",
      why: "Three cones, one runner, no arm tackles.",
      pos: [6, 8],
      unit: "rd",
      st: ["Straight ahead", "One fake", "Full speed"],
      end: ["Arm tackles", "Late to the party", "Wrapped up", "Clean and square"],
      how: "Tap the cone he is running to, then tap it again just as he gets there.",
      tx: [
        "He hugged a cone. The cone had a good day.",
        "Right place, wrong time. He tackled the air behind the man.",
        "Head up, arms around, feet moving.",
        "The scout team back asked to switch to the band.",
      ],
    },
    {
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 11 + S.rp * 3, i);
        S.c0 = Math.floor(h(1) * 3);
        S.fk = S.sg && h(2) < (S.sg > 1 ? 0.8 : 0.6) ? (S.c0 + 1 + Math.floor(h(3) * 2)) % 3 : -1;
        S.du = lv(S, 2.1, 1.62, 1.42) / hd(S);
        S.ln = -1;
        S.wr = null;
      },
      cone(S, i) {
        return [S.W / 2 + (i - 1) * Math.min(S.W * 0.31, 190 * S.u), S.H * 0.66];
      },
      run(S, p) {
        const [x, y] = this.cone(S, S.c0),
          y0 = S.H * 0.31,
          f = S.fk >= 0 ? this.cone(S, S.fk)[0] : x,
          X0 = S.W / 2;
        // heads one way, plants, goes the other
        const a = Math.min(p, 0.42) / 0.42,
          b = cl((p - 0.42) / 0.5, 0, 1),
          mid = X0 + (f - X0) * 0.5;
        return [p < 0.42 ? X0 + (mid - X0) * a : mid + (x - mid) * b, y0 + (y - y0) * Math.pow(p, 1.25)];
      },
      live(S, dt, t) {
        S.hint = S.ln < 0 ? "Which cone?" : "Now time it";
        if (t > S.du * 1.17) this.score(S, S.ln === S.c0 ? 0.12 : 0, S.ln < 0 ? "Nobody home" : S.ln === S.c0 ? "He ran through it" : "Wrong cone");
      },
      go(S, i) {
        if (!this.open(S)) return;
        if (i !== S.ln && i >= 0) {
          S.ln = i;
          S.lt = S.t;
          return sfx("tick");
        }
        if (S.ln < 0 || S.t - S.lt < 0.12) return;
        const e = Math.abs(S.t - S.r0 - S.du),
          early = S.t - S.r0 < S.du,
          w = lv(S, 1.35, 1, 0.85),
          v = S.ln !== S.c0 ? 0 : e < 0.1 * w ? 1 : e < 0.18 * w ? 0.72 : e < 0.28 * w ? 0.3 : 0;
        const [x, y] = this.cone(S, S.ln);
        if (v >= 0.6) puff(S, x, y, 9, "#70a43e", 110, 6, 260);
        this.score(
          S,
          v,
          S.ln !== S.c0 ? "Wrong cone" : v === 1 ? "Square and clean" : v > 0.6 ? "Got him down" : early ? "Dove too soon" : "Arm tackle",
          x,
          y - 150 * S.u,
        );
      },
      tap(S, X, Y) {
        if (Y < S.H * 0.36) return;
        this.go(S, cl(Math.round((X - S.W / 2) / Math.min(S.W * 0.31, 190 * S.u)) + 1, 0, 2));
      },
      draw(S) {
        const { W, H, u } = S;
        wall(S, "yd", () => {
          yard(S, 0.25, { tower: 0.16 });
          for (let i = 0; i < 5; i++) {
            c.fillStyle = "rgba(232,225,208,.62)";
            c.fillRect(0, H * (0.3 + i * i * 0.03), W, 1.4 + i * 0.7);
          }
          // a row of waiting teammates
          for (let i = 0; i < 5; i++) man(c, W * (0.56 + i * 0.1), H * 0.29, 60 * u, { k: S.kt[0], n: 21 + i * 13, sk: SKN[i], p: "stand" });
        });
        const T_ = cl(((S.res ? S.res.st : S.t) - S.r0) / S.du, 0, 1.17) + (S.res && S.res.v < 0.6 ? (S.t - S.res.st) * 0.7 : 0),
          got = S.res && S.res.v >= 0.6,
          [rx, ry] = this.run(S, T_);
        // chalk rings where the hit belongs
        [0, 1, 2].forEach((i) => {
          const [x, y] = this.cone(S, i);
          c.beginPath();
          c.ellipse(x, y + 4 * u, 46 * u, 15 * u, 0, 0, TAU);
          c.lineWidth = S.ln === i ? 4 : 2;
          c.strokeStyle = S.ln === i ? "#e8c46a" : "rgba(239,230,210,.8)";
          c.stroke();
        });
        const run = () =>
          man(c, rx, Math.min(ry, H * 0.8), (70 + 105 * Math.pow(T_, 1.4)) * u, {
            k: scout(S),
            n: 32,
            sk: SKN[3],
            p: got ? "down" : "run",
            ball: !got,
            a: S.t * 13,
            d: 1,
          });
        run();
        [0, 1, 2].forEach((i) => {
          const [x, y] = this.cone(S, i);
          poly([x - 19 * u, y + 66 * u, x + 19 * u, y + 66 * u, x + 5 * u, y + 24 * u, x - 5 * u, y + 24 * u], "#c96a2c", 1.8);
          box(x - 25 * u, y + 64 * u, 50 * u, 8 * u, "#a85520", 1.6, 2);
          txt(String(i + 1), x, y + 53 * u, 22 * u, PAPER);
        });
        // the ring closes as he gets there: tap when it touches
        if (S.ln >= 0 && !S.res) {
          const [x, y] = this.cone(S, S.ln),
            z = 1 + 2.1 * Math.max(0, 1 - T_);
          c.beginPath();
          c.ellipse(x, y + 4 * u, 46 * u * z, 15 * u * z, 0, 0, TAU);
          c.lineWidth = 7 * u;
          c.strokeStyle = T_ > 0.9 ? "#ffffff" : GLD;
          c.stroke();
        } else if (!S.res)
          [0, 1, 2].forEach((i) => {
            const [x, y] = this.cone(S, i);
            slab(S.keys ? "CLICK" : "TAP", x, y - 30 * u, 24 * u, GLD);
          });
        const [lx, ly] = S.ln < 0 ? [W / 2, H * 0.97] : this.cone(S, S.ln),
          k = S.ln < 0 ? 0 : cl((S.t - S.lt) / 0.25, 0, 1),
          px = W / 2 + (lx - W / 2) * k,
          py = H * 1.0 + (ly + 44 * u - H) * (got ? 1 : k * 0.35);
        man(c, px, py, 205 * u, {
          k: S.kt[0],
          n: mno(S),
          sk: msk(S),
          b: 1,
          p: got ? "dive" : S.ln < 0 ? "set" : k < 1 ? "run" : "block",
          a: S.t * 14,
          bd: 0.6,
        });
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const t = S.t - S.r0,
          id = S.sg + "_" + S.rp,
          see = S.fk >= 0 && !slip(S, id, p.er * 3) ? S.du * 0.42 + p.rt + 0.1 : p.rt * 1.4 + 0.1,
          c1 = S.fk >= 0 && slip(S, id, p.er * 3) ? S.fk : S.c0;
        if (S.ln < 0) {
          if (t < see) return;
          const [x, y] = this.cone(S, c1);
          return { x, y, k: String(c1 + 1) };
        }
        if (t >= S.du + nz(S, id, p.sd * 2.2) && S.t - S.lt > 0.13) {
          const [x, y] = this.cone(S, S.ln);
          return { x, y, k: " " };
        }
      },
    },
  );

  // ---- take it from him
  drill(
    "strip",
    {
      n: "Strip drill",
      go: "Tap when the ball swings out",
      why: "He carries it like a grocery bag. Go get it.",
      pos: [5, 6],
      unit: "pd",
      rep: 2,
      st: ["Warm up", "Now he is careful", "Now he is weird"],
      end: ["He still has it", "One came loose", "Ball is out", "Took everything"],
      how: "Punch the ball when it swings away from his ribs. Six reps, one punch each. Do not punch his phone.",
      tx: [
        "He punched a man in the hip six times. The hip is fine.",
        "A couple came out. One of those was dropped before he got there.",
        "The ball came out and he knew which way it would bounce.",
        "The backs have started carrying it with both hands at dinner.",
      ],
    },
    {
      mute: 1, // every rep announces itself
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 7 + S.rp * 3, i);
        S.f0 = h(1) * 6;
        // plain, his lunch, switching hands, both arms over it, his phone in the other hand, two of them
        S.kd = S.sg * 2 + S.rp;
        S.w = lv(S, 3.3, 4.5, 5.1) * hd(S);
        S.sd = h(2) < 0.5 ? -1 : 1;
        S.sw = S.kd === 2 ? 0.55 + h(3) * 0.4 : 99;
        S.cv = S.kd === 3 ? 0 : 99;
        S.lim = lv(S, 2.6, 2.1, 1.95);
        pop(
          S,
          ["Punch it out", "That is his lunch", "He switches hands", "Wait for it", "He is on the phone", "He has two"][S.kd],
          S.W / 2,
          S.H * 0.09,
          1,
          0.8,
        );
        S.pn = null;
      },
      // how far off his ribs the ball is, -1 to 1, and which arm has it
      at_(S, t) {
        t = Math.max(0, t);
        const cv = t >= S.cv && t < S.cv + 0.75,
          o = Math.sin(t * S.w + S.f0),
          d = t > S.sw && t < S.sw + 1.35 ? -S.sd : S.sd,
          ch = Math.min(Math.abs(t - S.sw), Math.abs(t - S.sw - 1.35));
        return { o: cv ? -0.8 : ch < 0.16 ? -1 : o, d, cv };
      },
      pos(S, a) {
        const { W, H, u } = S,
          q = (a.o + 1) / 2;
        return [W / 2 + a.d * (66 + q * 66) * u, H * (0.56 - q * 0.035)];
      },
      live(S, dt, t) {
        S.hint = "";
        if (t > S.lim) this.score(S, 0, "He jogged off with it");
      },
      go(S, X, Y) {
        if (!this.open(S)) return;
        const a = this.at_(S, S.t - S.r0),
          [x, y] = this.pos(S, a),
          m = S.W - x, // the same spot under his other arm
          two = S.kd === 5 && X != null && Math.abs(X - m) < Math.abs(X - x),
          tel = S.kd === 4 && X != null && Math.hypot(X - m, Y - y) < 62 * S.u,
          far = X == null ? 0 : Math.hypot(X - (two ? m : x), Y - y) / S.u,
          v = far > 62 ? 0 : a.o > 0.66 ? 1 : a.o > 0.35 ? 0.7 : a.o > 0 ? 0.25 : 0;
        S.pn = { x: X == null ? x : X, y: Y == null ? y : Y, a, v };
        this.score(
          S,
          v,
          tel
            ? "His mom heard that"
            : far > 62
              ? "All hip"
              : v === 1
                ? ["Ball is out", "Turkey, no mayo", "Out", "Patience", "Call him back", "Both of them"][S.kd]
                : v > 0.6
                  ? "It came loose"
                  : a.cv
                    ? "Two hands on it"
                    : "Tucked tight",
          S.W / 2,
        );
      },
      tap(S, X, Y) {
        this.go(S, X, Y);
      },
      draw(S) {
        const { W, H, u } = S,
          K = scout(S),
          t = (S.res ? S.res.st : S.t) - S.r0,
          a = S.pn ? S.pn.a : this.at_(S, t),
          [bx, by] = this.pos(S, a),
          b = S.calm ? 0 : Math.sin(S.t * S.w * 2) * 3 * u,
          X = W / 2;
        wall(S, "ln", () => {
          yard(S, 0.3, { tower: 0.12, sky: "#ffae52", low: "#ffe38f", seed: 9 });
          // the rope lane he runs through
          [-1, 1].forEach((d) => {
            for (let i = 0; i < 5; i++)
              line(
                [X + d * (60 + i * i * 13) * u, H * (0.33 + i * i * 0.03), X + d * (60 + i * i * 13) * u, H * (0.27 + i * i * 0.012)],
                (2 + i) * u,
                "#c96a2c",
                1.2,
              );
            line([X + d * 60 * u, H * 0.285, X + d * 270 * u, H * 0.5], 2 * u, "#e8e1d0");
          });
        });
        c.save();
        c.translate(0, b);
        const arm = (d, x, y, ball_) => {
          const sx = X + d * 92 * u,
            sy = H * 0.385,
            [ex, ey] = [X + d * (118 + (ball_ ? (a.o + 1) * 16 : 6)) * u, H * 0.5];
          limb(ex, ey, x, y, 21 * u, 15 * u, SKN[2], 2);
          limb(sx, sy, ex, ey, 34 * u, 22 * u, K.j, 2);
          line([ex - d * 20 * u, ey - 16 * u, ex + d * 20 * u, ey - 6 * u], 4 * u, K.trim);
        };
        // legs, then back, pads and helmet
        [-1, 1].forEach((d) => limb(X + d * 34 * u, H * 0.68, X + d * 40 * u, H + 20 * u, 40 * u, 30 * u, K.p, 2));
        const front = a.o < -0.2 || a.cv,
          loose = S.pn && S.pn.v >= 0.6;
        // what he is carrying today
        const it = (x, y, r, q) => {
          if (S.kd !== 1) return pig(c, x, y, r * 1.15, q);
          put(x, y, (r * 1.15) / 40, q - 1.2, () => {
            blob([-40, 14, -44, -8, -30, -20, 30, -20, 44, -8, 40, 14], "#e9a552", 3.4);
            [
              [-22, "#8fdd4a"],
              [0, RED],
              [20, "#ffd23a"],
            ].forEach(([x, f]) => oval(x, 12, 14, 7, f, 2.6));
            blob([-42, 14, 42, 14, 34, 25, -34, 25], "#e9a552", 3.4);
          });
        };
        if (front && !loose) it(bx, by, 34 * u, 1.2);
        const both = S.kd > 3 && !front,
          mx = W - bx;
        arm(-a.d, both ? mx : X - a.d * (a.cv ? -10 : 104) * u, both ? by : H * (a.cv ? 0.57 : 0.6), both);
        if (!front) arm(a.d, bx, by, 1);
        else arm(a.d, bx - a.d * 6 * u, by + 5 * u, 1);
        blob(
          [
            X - 104 * u,
            H * 0.37,
            X - 48 * u,
            H * 0.325,
            X + 48 * u,
            H * 0.325,
            X + 104 * u,
            H * 0.37,
            X + 88 * u,
            H * 0.47,
            X + 66 * u,
            H * 0.68,
            X - 66 * u,
            H * 0.68,
            X - 88 * u,
            H * 0.47,
          ],
          K.j,
          2.2,
        );
        blob(
          [X + 40 * u, H * 0.34, X + 98 * u, H * 0.375, X + 84 * u, H * 0.47, X + 62 * u, H * 0.67, X + 34 * u, H * 0.67],
          "rgba(60,50,34,.18)",
          0,
        );
        txt("28", X, H * 0.49, 104 * u, K.num, "center", 900);
        box(X - 68 * u, H * 0.665, 136 * u, 15 * u, "#5b564b", 1.8);
        ball(X, H * 0.25, 92 * u, 90 * u, K.h, 2.2);
        line([X, H * 0.25 - 86 * u, X, H * 0.25 + 70 * u], 19 * u, K.st);
        if (!front && !loose) {
          it(bx, by, 36 * u, 1.35);
          if (S.kd === 5) it(mx, by, 36 * u, 1.75);
          oval(bx - a.d * 20 * u, by + 4 * u, 13 * u, 17 * u, SKN[2], 1.6);
        }
        if (S.kd === 4 && !front) (box(mx - 15 * u, by - 30 * u, 30 * u, 54 * u, "#5fd0ff", 4 * u, 6 * u), txt("MOM", mx, by - 4 * u, 11 * u, NK));
        c.restore();
        if (loose) {
          const q = S.t - S.res.st;
          it(bx + a.d * q * 150 * u, by - q * 240 * u + q * q * 620 * u, 34 * u, q * 12);
          if (S.kd === 5) it(mx - a.d * q * 150 * u, by - q * 260 * u + q * q * 620 * u, 34 * u, -q * 12);
        }
        // your fist
        if (S.pn) {
          const q = cl((S.t - S.res.st) / 0.12, 0, 1),
            back_ = cl((S.t - S.res.st - 0.2) / 0.35, 0, 1),
            fx = S.pn.x,
            fy = S.pn.y + (1 - q + back_) * 200 * u;
          limb(fx + a.d * 60 * u, fy + 280 * u, fx, fy + 34 * u, 38 * u, 25 * u, msk(S), 2);
          blob(
            [
              fx - 30 * u,
              fy + 26 * u,
              fx - 32 * u,
              fy - 8 * u,
              fx - 12 * u,
              fy - 20 * u,
              fx + 16 * u,
              fy - 19 * u,
              fx + 31 * u,
              fy - 5 * u,
              fx + 29 * u,
              fy + 27 * u,
            ],
            pr(S.kt[0].trim),
            2,
          );
          [-13, 1, 15].forEach((d) => line([fx + d * u, fy - 16 * u, fx + d * u, fy + 3 * u], 1.6, INK));
        }
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const t = S.t - S.r0,
          id = "s" + S.sg + S.rp;
        if (t < p.rt * 2 + 0.25) return;
        const e = nz(S, id, p.sd * 1.7),
          a = this.at_(S, t),
          b = this.at_(S, t - 0.05),
          f = Math.sin((t - e) * S.w + S.f0);
        if (a.cv && !slip(S, id, p.er * 2)) return;
        if (Math.abs(t - S.sw) < 0.3 || Math.abs(t - S.sw - 1.35) < 0.3) return;
        if (f > 0.86 && a.d === b.d) {
          const [x, y] = this.pos(S, a);
          return { x, y, k: " " };
        }
      },
    },
  );

  // ---- hips, eyes, plant
  drill(
    "brk",
    {
      n: "Backpedal and break",
      go: "Go the way he goes",
      why: "Run backwards. Then stop doing that, fast.",
      pos: [7],
      unit: "pd",
      st: ["Honest routes", "Head fakes", "Double moves"],
      end: ["Turned around", "A step behind", "In his pocket", "Ran his route for him"],
      how: "Stay low until he breaks. The moment he goes, tap the way he went: left, right, down past you, or up where he came from.",
      pc: "Stay low until he breaks. The moment he goes, press the arrow the way he went: left, right, down past you, or up where he came from.",
      tx: [
        "He covered the wrong man. There was only one man.",
        "He got there in time to help the receiver up.",
        "Plant, drive, arrive. He was in the man's back pocket.",
        "The receiver asked him what was next. He knew.",
      ],
    },
    {
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 9 + S.rp * 4, i);
        S.d = Math.floor(h(1) * 4);
        if (S.d === S.ld) S.d = (S.d + 1) % 4;
        S.ld = S.d;
        S.tb = 0.5 + h(2) * 0.8;
        S.fk = S.sg && h(3) < 0.75 ? (h(4) < 0.5 ? 0 : 2) : -1;
        S.f2 = S.sg > 1 ? (S.fk === 0 ? 2 : 0) : -1;
        S.my_ = -1;
      },
      live(S, dt, t) {
        S.hint = t < S.tb ? "Stay low" : "Go";
        if (t > S.tb + lv(S, 1.25, 1, 0.85)) this.score(S, 0, "He is gone");
      },
      go(S, i) {
        if (!this.open(S)) return;
        const r = S.t - S.r0 - S.tb;
        S.my_ = i;
        const v = r < 0.05 ? 0 : i !== S.d ? 0 : quick(S, r / 1, 0.44);
        this.score(S, v, r < 0.05 ? "You guessed" : i !== S.d ? "Wrong way" : v === 1 ? "On his hip" : v > 0.6 ? "Close enough" : "A step late");
      },
      disc(S, i) {
        const r = Math.min(S.W * 0.34, 150 * S.u);
        return [S.W / 2 + [-r, 0, r, 0][i], S.H * 0.8 + [0, -r * 0.62, 0, r * 0.62][i]];
      },
      tap(S, X, Y) {
        let b = -1,
          d = 74 * S.u;
        for (let i = 0; i < 4; i++) {
          const [x, y] = this.disc(S, i),
            q = Math.hypot(X - x, Y - y);
          if (q < d) ((d = q), (b = i));
        }
        if (b >= 0) this.go(S, b);
      },
      key(S, k) {
        if (DIRK[k] != null) this.go(S, DIRK[k]);
      },
      draw(S) {
        const { W, H, u } = S,
          t = Math.max(0, S.t - S.r0),
          run = S.calm ? 0 : S.res ? (S.res.st - S.r0) * 0.5 : t * 0.5;
        wall(S, "sky", () => yard(S, 0.22, { tower: 0, seed: 14, n: 2, g1: "#51a23d", g2: "#51a23d", sky: "#7ccaf4" }));
        // the field slides away under his feet
        for (let i = 0; i < 9; i++) {
          const z = ((((i - run * 2.4) % 9) + 9) % 9) / 9,
            y = H * (0.22 + 0.78 * z * z);
          c.fillStyle = `rgba(232,225,208,${0.25 + z * 0.55})`;
          c.fillRect(0, y, W, 1 + z * 5);
          [-1, 1].forEach((d) => c.fillRect(W / 2 + d * (18 + z * z * 95) * u - 5 * z * u, y - 13 * z * u, 10 * z * u, 3 * z * u));
        }
        [-1, 1].forEach((d) =>
          poly(
            [W / 2 + d * 70 * u, H * 0.22, W / 2 + d * 74 * u, H * 0.22, W / 2 + d * 520 * u, H, W / 2 + d * 490 * u, H],
            "rgba(232,225,208,.8)",
            0,
          ),
        );
        // the receiver
        let x = 0,
          y = 0.47 + Math.min(t, S.tb) * 0.035,
          h = 150 + Math.min(t, S.tb) * 14,
          ln = 0;
        const jab = (at, d) => {
          const q = (t - at) / 0.2;
          if (d >= 0 && q > 0 && q < 1) {
            x += (d - 1) * Math.sin(q * Math.PI) * 24;
            ln = (d - 1) * 0.14 * Math.sin(q * Math.PI);
          }
        };
        jab(S.tb - 0.24, S.fk);
        jab(S.tb - 0.5, S.f2);
        const g = t - S.tb;
        if (g > 0) {
          const q = Math.min(g, 1.3);
          if (S.d === 0 || S.d === 2) ((x += (S.d - 1) * q * 210), (ln = (S.d - 1) * 0.2));
          if (S.d === 3) ((h += q * 150), (y += q * 0.17), (x += q * 60));
          if (S.d === 1) ((h -= q * 55), (y -= q * 0.075));
        }
        const back_ = S.d === 1 && g > 0;
        man(c, W / 2 + x * u, H * y, h * u, {
          k: scout(S),
          n: 81,
          sk: SKN[0],
          p: back_ && g > 0.3 ? "stand" : "run",
          b: back_ && g > 0.12,
          lean: ln,
          a: S.t * 13,
          bd: 0.15,
        });
        // your corner, low, seen from behind
        const m = S.res && S.my_ >= 0 ? cl((S.t - S.res.st) / 0.5, 0, 1) : 0,
          dx = [-1, 0, 1, 0][Math.max(0, S.my_)] * m * 130 * u,
          dy = [0, -1, 0, 1][Math.max(0, S.my_)] * m * 40 * u;
        man(c, W / 2 + dx, H * 0.86 + dy + (S.calm ? 0 : Math.sin(S.t * 16) * 2 * u), 158 * u, {
          k: S.kt[0],
          n: mno(S),
          sk: msk(S),
          b: 1,
          p: m ? "run" : "block",
          a: S.t * 15,
          bd: 0.1,
        });
        if (S.q == null)
          for (let i = 0; i < 4; i++) {
            const [a, b] = this.disc(S, i);
            c.globalAlpha = S.res && S.d !== i ? 0.35 : 1;
            way(a, b, 27 * u, [Math.PI, -Math.PI / 2, 0, Math.PI / 2][i], S.res && S.d === i);
            c.globalAlpha = 1;
          }
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const id = S.sg + "_" + S.rp,
          t = S.t - S.r0 - S.tb,
          fool = S.fk >= 0 && slip(S, "f" + id, p.er * 2);
        let d = S.d;
        if (fool) {
          if (t < -0.2 + p.rt) return;
          d = S.fk;
        } else {
          if (t < p.rt * 1.35 + Math.abs(nz(S, id, p.sd * 2.6))) return;
          if (slip(S, id, p.er)) d = (d + 1) % 4;
        }
        const [x, y] = this.disc(S, d);
        return { x, y, k: KDIR[d] };
      },
    },
  );

  // ---- through the facemask
  const RD = ["Scrape left", "Fill", "Scrape right", "Drop"];

  // ---- he sets, you answer
  const MV = ["Club left", "Bull rush", "Club right", "Rip under"];
  drill(
    "rush",
    {
      n: "Pass-rush moves",
      go: "Swipe the open way",
      why: "Every tackle leaves a door open. Pick the right door.",
      pos: [5],
      unit: "pd",
      rep: 2,
      st: ["One move", "Move and counter", "Three in a row"],
      end: ["Stoned", "Got a hand on him", "Around the edge", "Lived in the backfield"],
      how: "Swipe the open way. He leans right: go left. He leans left: go right. Up on his heels: up. Hands too high: down.",
      pc: "Press the arrow for the open way. He leans right: left. He leans left: right. Up on his heels: up. Hands too high: down.",
      pcgo: "Press the open way",
      tx: [
        "He rushed a dummy and the dummy held up well.",
        "He got a hand on the passer, late, and apologized.",
        "He beat the man, then beat him the other way.",
        "The left tackle has asked about playing tight end.",
      ],
    },
    {
      next(S) {
        S.n = S.sg + 1;
        S.i = 0;
        S.v = 0;
        S.nr = 0;
        this.fresh(S);
      },
      fresh(S) {
        const h = hsh(S.seed + S.sg * 17 + S.rp * 7, S.i * 3 + 1);
        S.d = Math.floor(h * 4);
        if (S.d === S.ld) S.d = (S.d + 1) % 4;
        S.ld = S.d;
        S.tb = S.t + (S.i ? 0.22 : 0.5 + hsh(S.seed, S.sg + S.rp * 5) * 0.5);
        S.hit_ = null;
      },
      anim(S, dt) {
        S.nz_ = (S.nz_ || 0) + (S.nr / Math.max(1, S.n) - (S.nz_ || 0)) * Math.min(1, dt * 7);
      },
      live(S) {
        S.hint = S.n > 1 ? `Move ${Math.min(S.n, S.i + 1)} of ${S.n}` : "";
        if (S.hit_) {
          if (S.t - S.hit_.t > 0.3) {
            if (++S.i >= S.n) this.score(S, S.v / S.n, S.v / S.n > 0.95 ? "Free run" : S.v / S.n >= 0.6 ? "Got home" : "He held up");
            else this.fresh(S);
          }
          return;
        }
        if (S.t - S.tb > lv(S, 1.35, 1.02, 0.88) / deep(S)) this.act(S, -1);
      },
      act(S, i) {
        if (!this.open(S) || S.hit_) return;
        const r = S.t - S.tb,
          v = i < 0 || r < 0.05 || i !== S.d ? 0 : quick(S, r, 0.5);
        S.v += v;
        if (v >= 0.6) S.nr++;
        S.hit_ = { t: S.t, i, v };
        if (v < 0.6)
          note(S, r < 0.05 ? "Too soon" : i < 0 ? "Stood there" : i !== S.d ? "He was ready for that" : "Slow hands", S.W / 2, S.H * 0.17, 0);
        sfx(v >= 0.6 ? "hit" : "cut");
      },
      tap(S, X, Y) {
        S.o_ = [X, Y];
      },
      drag(S, X, Y) {
        if (!S.o_) return;
        const dx = X - S.o_[0],
          dy = Y - S.o_[1];
        if (Math.hypot(dx, dy) < 34) return;
        S.o_ = null;
        this.act(S, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : dy < 0 ? 1 : 3);
      },
      up(S) {
        S.o_ = null;
      },
      key(S, k) {
        if (DIRK[k] != null) this.act(S, DIRK[k]);
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          K = scout(S);
        wall(S, "pit", () => {
          yard(S, 0.33, { tower: 0.14, seed: 31, sky: "#ff9a62", low: "#ffdc8c", g1: "#67a231", g2: "#62992e" });
          // bags in a row
          for (let i = 0; i < 4; i++) {
            const x = W * (0.62 + i * 0.12);
            box(x - 9 * u, H * 0.33 - 24 * u, 18 * u, 46 * u, "#a34a38", 1.4, 7 * u);
          }
          [-1, 1].forEach((d) => line([X + d * 70 * u, H * 0.4, X + d * 330 * u, H], 6 * u, "rgba(232,225,208,.75)"));
        });
        // the passer dummy: a trash can in a jersey
        const z = S.nz_ || 0,
          qh = (74 + z * 70) * u,
          qy = H * (0.43 + z * 0.04);
        box(X - qh * 0.24, qy - qh * 0.75, qh * 0.48, qh * 0.75, K.j, 1.8, qh * 0.05);
        [0.25, 0.5].forEach((q) => line([X - qh * 0.24, qy - qh * q, X + qh * 0.24, qy - qh * q], 1.2, "#8a8271"));
        ball(X, qy - qh * 0.86, qh * 0.17, qh * 0.17, "#a34a38", 1.6);
        txt("QB", X, qy - qh * 0.4, qh * 0.27, INK);
        const on_ = S.t >= S.tb && !(S.res && !S.hit_),
          e = on_ ? cl((S.t - S.tb) / 0.12, 0, 1) : 0,
          w = S.hit_ && S.hit_.v >= 0.6 ? cl((S.t - S.hit_.t) / 0.26, 0, 1) : 0,
          d = S.d,
          lx = (d === 0 ? 1 : d === 2 ? -1 : 0) * e,
          bob = S.calm ? 0 : Math.sin(S.t * 9) * 3 * u,
          tx = X + lx * (40 + w * 62) * u,
          ty = H * (0.82 - (d === 1 ? e * 0.045 + w * 0.06 : 0)) + bob,
          h = (365 - (d === 1 ? e * 34 : 0)) * u,
          rot = lx * (0.13 + w * 0.12) + (d === 3 ? w * 0.12 : 0);
        c.save();
        c.translate(tx, ty);
        c.rotate(rot);
        c.translate(-tx, -ty);
        man(c, tx, ty, h, { k: K, n: 76, sk: SKN[2], p: e ? (d === 1 ? "stand" : d === 3 ? "reach" : "block") : "set", a: 0, bd: 1 });
        c.restore();
        // your own hands at the bottom of the picture
        const m = S.hit_ && S.hit_.i >= 0 ? 1 - cl((S.t - S.hit_.t) / 0.3, 0, 1) : 0,
          v =
            S.hit_ && S.hit_.i >= 0
              ? [
                  [-1, 0],
                  [0, -1],
                  [1, 0],
                  [0, 1],
                ][S.hit_.i]
              : [0, 0];
        [-1, 1].forEach((g) => {
          const x = X + g * 96 * u + v[0] * m * 95 * u,
            y = H * 0.93 + v[1] * m * 84 * u - bob;
          limb(x + g * 52 * u, H + 90 * u, x, y + 24 * u, 40 * u, 27 * u, msk(S), 2);
          blob(
            [
              x - 31 * u,
              y + 32 * u,
              x - 34 * u,
              y - 10 * u,
              x - 14 * u,
              y - 36 * u,
              x + 13 * u,
              y - 36 * u,
              x + 34 * u,
              y - 10 * u,
              x + 30 * u,
              y + 32 * u,
            ],
            pr(S.kt[0].trim),
            2,
          );
          [-11, 1, 13].forEach((q) => line([x + q * u, y - 32 * u, x + q * u, y - 9 * u], 1.6, INK));
        });
        if (S.hit_ && S.hit_.v >= 0.6) slab(MV[S.hit_.i], X, H * 0.17, 34 * u, GLD);
        // the first stage points; after that he is on his own
        if (on_ && !S.hit_ && S.sg < 1 && S.q == null)
          way(X + [-142, 0, 142, 0][d] * u, H * [0.56, 0.3, 0.56, 0.86][d], 34 * u, [Math.PI, -Math.PI / 2, 0, Math.PI / 2][d], 1);
      },
      bot(S, p) {
        if (!this.open(S) || S.hit_) return;
        const id = S.sg + "_" + S.rp + "_" + S.i,
          t = S.t - S.tb;
        if (t < p.rt * 1.35 + Math.abs(nz(S, id, p.sd * 2.6))) return;
        const d = slip(S, id, p.er * 1.7) ? (S.d + 1) % 4 : S.d,
          v = [
            [-1, 0],
            [0, -1],
            [1, 0],
            [0, 1],
          ][d];
        if (p.keys) return { k: KDIR[d] };
        const X = S.W / 2,
          Y = S.H * 0.72;
        if (S.bo !== id) {
          S.bo = id;
          S.bq = 0;
          return S.bh ? ((S.bh = 0), (S.bo = null), { up: 1 }) : ((S.bh = 1), { x: X, y: Y, hold: 1 });
        }
        S.bq++;
        return { x: X + v[0] * S.bq * 16, y: Y + v[1] * S.bq * 16, hold: 1 };
      },
    },
  );

  // ---- a ball with no plan
  drill(
    "tip",
    {
      n: "Tipped ball",
      go: "Drag him under the ball",
      why: "It comes off somebody's helmet. It belongs to whoever wants it.",
      pos: [7, 8],
      unit: "pd",
      st: ["One tip", "A long way off", "Tipped twice"],
      end: ["Off the facemask", "Fingertips", "Two hands", "Everything in the air"],
      how: "Drag your man under the ball. The shadow is honest. The ball is not.",
      pc: "Run your man under the ball with the arrows. The shadow is honest. The ball is not.",
      pcgo: "Run him under the ball",
      tx: [
        "He caught one with his teeth. It does not count, and it hurt.",
        "Fingertips, mostly. The ball boy caught more.",
        "If it is in the air, it has his name on it.",
        "Quarterbacks have started aiming at the ground.",
      ],
    },
    {
      set(S) {
        S.x = S.tx = 0;
        S.y = S.ty = 0.72;
        S.kd = [0, 0];
      },
      hw: (S) => Math.min(S.W * 0.44, 400 * S.u),
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 19 + S.rp * 5, i),
          far = [0.62, 0.95, 0.8][S.sg],
          a = h(1) * TAU;
        S.a0 = { x: (h(2) - 0.5) * 0.5, y: 0.4 };
        // somewhere he is not standing
        const spot = (fx, fy, d, a) => [
          cl(Math.abs(fx + Math.cos(a) * d) > 0.92 ? fx - Math.cos(a) * d : fx + Math.cos(a) * d, -0.92, 0.92),
          cl(fy + Math.sin(a) * d * 0.28, 0.44, 0.84),
        ];
        S.l1 = spot(S.x, S.y, far, a);
        S.t1 = 0.5;
        S.du = lv(S, 1.62, 1.18, 1.05) / Math.sqrt(hd(S)) + (S.sg === 1 ? 0.12 : 0);
        S.two = S.sg > 1;
        S.l2 = S.two ? spot(S.l1[0], S.l1[1], 0.6 + h(4) * 0.25, h(5) * TAU) : null;
        S.gz = 0;
      },
      // where the ball is: ground x and y, and height
      ball(S, t) {
        const A = S.a0;
        if (t < S.t1) {
          const q = t / S.t1;
          return [A.x * q, 0.27 + (A.y - 0.27) * q, 0.12 + 0.05 * Math.sin(q * Math.PI), q];
        }
        const m = S.two ? S.du * 0.6 : 9,
          a = t - S.t1;
        if (a < m) {
          const q = a / (S.two ? S.du * 0.95 : S.du);
          return [A.x + (S.l1[0] - A.x) * q, A.y + (S.l1[1] - A.y) * q, Math.max(0, 0.15 + 1.35 * q - 1.5 * q * q), q];
        }
        const [mx, my_, mz] = this.ball(S, S.t1 + m - 0.001),
          q = (a - m) / (S.du * 0.9);
        return [mx + (S.l2[0] - mx) * q, my_ + (S.l2[1] - my_) * q, Math.max(0, mz + (1.25 - mz) * q - 1.25 * q * q), q];
      },
      dur: (S) => S.t1 + (S.two ? S.du * 1.5 : S.du),
      anim(S, dt) {
        if (S.kd[0] || S.kd[1]) {
          S.tx = cl(S.x + S.kd[0] * 0.3, -1, 1);
          S.ty = cl(S.y + S.kd[1] * 0.1, 0.36, 0.9);
        }
        if (S.res) return;
        const hw = this.hw(S),
          dx = (S.tx - S.x) * hw,
          dy = (S.ty - S.y) * S.H,
          d = Math.hypot(dx, dy),
          v = Math.max(400 * S.u, 2.2 * hw) * dt,
          m = Math.min(d, v);
        S.mv = d > 5 ? 1 : 0;
        if (d > 0.5) {
          S.x += ((dx / d) * m) / hw;
          S.y += ((dy / d) * m) / S.H;
          if (Math.abs(dx) > 2) S.fc = Math.sign(dx);
        }
      },
      live(S, dt, t) {
        S.hint = t < S.t1 ? "Here it comes" : "";
        if (t < this.dur(S)) return;
        const [bx, by] = this.ball(S, this.dur(S)),
          d = Math.hypot((bx - S.x) * this.hw(S), (by - S.y) * S.H * 1.25) / S.u,
          w = lv(S, 1.25, 1, 0.88) * room(S, this.hw(S)),
          v = d < 27 * w ? 1 : d < 46 * w ? 0.7 : d < 70 * w ? 0.25 : 0;
        if (!v) puff(S, S.W / 2 + bx * this.hw(S), by * S.H, 5, "#70a43e", 80, 5, 300);
        this.score(S, v, v === 1 ? "Two hands" : v ? (v > 0.6 ? "He held on" : "Fingertips") : "Off the grass");
      },
      tap(S, X, Y) {
        S.tx = cl((X - S.W / 2) / this.hw(S), -1, 1);
        S.ty = cl((Y - 6 * S.u) / S.H, 0.36, 0.9);
      },
      drag(S, X, Y) {
        this.tap(S, X, Y);
      },
      up(S) {
        S.tx = S.x;
        S.ty = S.y;
      },
      key(S, k) {
        if (k === "ArrowLeft") S.kd[0] = -1;
        if (k === "ArrowRight") S.kd[0] = 1;
        if (k === "ArrowUp") S.kd[1] = -1;
        if (k === "ArrowDown") S.kd[1] = 1;
      },
      keyup(S, k) {
        if (/Left|Right/.test(k)) S.kd[0] = 0;
        if (/Up|Down/.test(k)) S.kd[1] = 0;
        S.tx = S.x;
        S.ty = S.y;
      },
      draw(S) {
        const { W, H, u } = S,
          hw = this.hw(S),
          K = scout(S);
        wall(S, "bowl", () => {
          // the old practice bowl on a gray afternoon, seen from the lift
          shade(0, H * 0.2, "#8f9ca0", "#c8c9bd");
          trees(H * 0.16, W, 34 * u, "#689162", 17);
          poly([0, H * 0.2, 0, H * 0.155, W, H * 0.155, W, H * 0.2], "#9b9484", 1.4);
          for (let i = 1; i < 4; i++) line([0, H * (0.155 + i * 0.011), W, H * (0.155 + i * 0.011)], 0.9, "#7a7467");
          lawn(0, H * 0.2, W, H, 11, 1, "#549a44", "#4f9140");
          for (let i = 0; i < 9; i++) {
            c.fillStyle = "rgba(232,225,208,.55)";
            c.fillRect(0, H * (0.24 + i * 0.09), W, 2);
            if (i % 2) txt(String(50 - i * 5), W * 0.09, H * (0.24 + i * 0.09) - 15 * u, 26 * u, "rgba(232,225,208,.5)", "center", 900);
          }
        });
        const t = Math.max(0, S.t - S.r0),
          tt = S.res ? this.dur(S) : Math.min(t, this.dur(S)),
          [bx, by, bz, q] = this.ball(S, tt),
          X = W / 2 + bx * hw,
          Y = by * H;
        man(c, W / 2, H * 0.27, 82 * u, { k: K, n: 7, sk: SKN[5], p: t < 0.12 ? "stand" : "hold" });
        // the man it hits on the helmet
        man(c, W / 2 + S.a0.x * hw, H * S.a0.y + 5 * u, 96 * u, { k: K, n: 72, sk: SKN[1], p: "block", b: 1, bd: 1 });
        if (S.two)
          man(c, W / 2 + this.ball(S, S.t1 + S.du * 0.6 - 0.001)[0] * hw, H * (this.ball(S, S.t1 + S.du * 0.6 - 0.001)[1] + 0.005), 102 * u, {
            k: K,
            n: 85,
            sk: SKN[3],
            p: "stand",
            b: 1,
          });
        const me_ = () => {
          const got = S.res && S.res.v >= 0.6;
          man(c, W / 2 + S.x * hw, S.y * H + 6 * u, 122 * u, {
            k: S.kt[0],
            n: mno(S),
            sk: msk(S),
            p: got ? "carry" : S.mv ? "run" : bz > 0.05 ? "reach" : "stand",
            ball: got,
            a: S.t * 15,
            bd: 0.2,
          });
        };
        // shadow, then whoever is nearer the camera
        if (!S.res || S.res.v < 0.6) {
          const r = (30 - Math.min(1, bz) * 9) * u;
          oval(X, Y + 5 * u, r, r * 0.42, "rgba(12,14,10,.72)", 0);
          if (!S.res && t > S.t1) {
            c.beginPath();
            c.ellipse(X, Y + 5 * u, 46 * u, 20 * u, 0, 0, TAU);
            c.lineWidth = 6 * u;
            c.strokeStyle = GLD;
            c.stroke();
          }
          if (S.diff === 0 && t > S.t1 && !S.res) {
            const l = S.two && t > S.t1 + S.du * 0.6 ? S.l2 : S.l1;
            line([W / 2 + l[0] * hw - 9, l[1] * H - 9, W / 2 + l[0] * hw + 9, l[1] * H + 9], 3, "#e8c46a");
            line([W / 2 + l[0] * hw + 9, l[1] * H - 9, W / 2 + l[0] * hw - 9, l[1] * H + 9], 3, "#e8c46a");
          }
        }
        me_();
        if (!S.res || S.res.v < 0.6)
          pig(c, X, Y - (18 + bz * 250) * u - (S.res ? 0 : 0), (11 + bz * 8) * u, S.calm ? q * 6 : S.t * 17 + Math.sin(S.t * 9));
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const t = S.t - S.r0,
          id = S.sg + "_" + S.rp;
        if (t < S.t1 + p.rt * 1.1) return p.keys ? { kh: "" } : null;
        const m = S.two && t > S.t1 + S.du * 0.6 + p.rt * 1.1,
          l = m ? S.l2 : S.l1,
          e = p.sd * 1.75,
          left = this.dur(S) - t,
          near = left < 0.55 ? 1 : 2.2, // better as it comes down
          x = l[0] + nz(S, id + m, e) * near + (slip(S, id, p.er * 1.3) ? 0.3 : 0),
          y = l[1] + nz(S, id + m + "y", e * 0.35) * near,
          dx = (x - S.x) * this.hw(S),
          dy = (y - S.y) * S.H;
        return {
          x: S.W / 2 + x * this.hw(S),
          y: y * S.H + 6 * S.u,
          hold: 1,
          kh: Math.abs(dx) > 11 * S.u ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : Math.abs(dy) > 10 * S.u ? (dy < 0 ? "ArrowUp" : "ArrowDown") : "",
        };
      },
    },
  );

  // ---- hands off, then go
  drill(
    "shed",
    {
      n: "Shed the block",
      go: "Tap the hand that grabs you",
      why: "He wants to hold on to you. Decline.",
      pos: [5, 6],
      unit: "rd",
      rep: 2,
      st: ["Two grabs", "Three grabs", "Four grabs"],
      end: ["Held all day", "One arm free", "Off the block", "Nobody can hold him"],
      how: "Tap the hand that grabs you, both means the middle. When he is off you, tap the side the runner is on.",
      pc: "Left or right arrow knocks away the hand that grabs you, up takes both. When he is off you, press the side the runner is on.",
      pcgo: "Knock away the hand that grabs you",
      tx: [
        "They looked like a couple at a school dance.",
        "He got loose, waved, and got grabbed again.",
        "Hands off, eyes up, in the hole.",
        "The guard was left holding a jersey tag.",
      ],
    },
    {
      next(S) {
        S.n = S.sg + 2;
        S.i = 0;
        S.v = 0;
        S.ln = 0;
        S.fr = 0;
        this.fresh(S);
      },
      fresh(S) {
        const h = hsh(S.seed + S.sg * 23 + S.rp * 9, S.i * 3 + 2),
          run = S.i >= S.n;
        S.g = run ? (h < 0.5 ? 0 : 2) : Math.floor(h * 3);
        if (!run && S.g === S.lg && hsh(S.seed, S.i + S.rp + 60) < 0.7) S.g = (S.g + 1) % 3;
        S.lg = S.g;
        S.tb = S.t + (S.i ? (run ? 0.3 : 0.2) : 0.45 + hsh(S.seed, S.rp + S.sg * 3) * 0.4);
        S.hit_ = null;
      },
      anim(S, dt) {
        S.fr += (S.i / (S.n + 1) - S.fr) * Math.min(1, dt * 6);
      },
      live(S) {
        S.hint = S.i >= S.n ? "Find the runner" : "";
        if (S.hit_) {
          if (S.t - S.hit_.t > 0.24) {
            if (++S.i > S.n) {
              const v = S.v / (S.n + 1);
              this.score(S, v, v > 0.95 ? "In the hole" : v >= 0.6 ? "Made the stop" : "Still attached");
            } else this.fresh(S);
          }
          return;
        }
        if (S.t - S.tb > lv(S, 1.2, 0.95, 0.8) / deep(S)) this.act(S, -1);
      },
      act(S, i) {
        if (!this.open(S) || S.hit_) return;
        const r = S.t - S.tb,
          v = i < 0 || r < 0.05 || i !== S.g ? 0 : quick(S, r, 0.46);
        S.v += v;
        S.hit_ = { t: S.t, i, v };
        if (v < 0.6)
          note(
            S,
            r < 0.05 ? "Too soon" : i < 0 ? "He has you" : i !== S.g ? (S.i >= S.n ? "Runner went the other way" : "Other hand") : "Slow",
            S.W / 2,
            S.H * 0.17,
            0,
          );
        sfx(v >= 0.6 ? "hit" : "cut");
      },
      tap(S, X) {
        const d = (X - S.W / 2) / Math.min(S.W, 560 * S.u);
        this.act(S, S.i >= S.n ? (d < 0 ? 0 : 2) : d < -0.15 ? 0 : d > 0.15 ? 2 : 1);
      },
      key(S, k) {
        const i = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[k];
        if (i != null) this.act(S, i);
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          K = scout(S),
          sk = SKN[1],
          jo = S.calm ? 0 : Math.sin(S.t * 14) * 3 * u,
          run = S.i >= S.n || (S.res && S.q == null),
          on_ = S.t >= S.tb;
        wall(S, "mud", () => {
          shade(0, H * 0.4, "#8c9396", "#b9b29c");
          trees(H * 0.36, W, 60 * u, "#65885c", 23);
          c.fillStyle = "#b5642d";
          c.fillRect(0, H * 0.4, W, H);
          for (let i = 0; i < 60; i++)
            oval(hsh(i, 1) * W, H * (0.41 + hsh(i, 2) * 0.6), (14 + hsh(i, 3) * 34) * u, (3 + hsh(i, 4) * 7) * u, i % 2 ? "#43cf5b" : "#94481a", 0);
          hatch(0, H * 0.4, W, H * 0.6, "rgba(40,30,18,.18)", 7);
        });
        // the runner shows up on one side or the other
        if (run && (on_ || S.res)) {
          const e = cl((S.t - S.tb) / 0.5, 0, 1),
            s = S.g === 0 ? -1 : 1;
          man(c, X + s * (178 - e * 34) * u, H * (0.63 + e * 0.05), (170 + e * 60) * u, {
            k: K,
            n: 33,
            sk: SKN[3],
            p: "run",
            ball: 1,
            a: S.t * 13,
            lean: s * 0.08,
          });
        }
        // him: chest, shoulders, face, all of it in your way
        const lx = X + (run && S.hit_ && S.hit_.v ? (S.g === 0 ? 1 : -1) * 60 * u : 0),
          y0 = H * 0.36 + jo + S.fr * 16 * u;
        const tor = (a, col, w) => {
          c.beginPath();
          c.moveTo(lx + a * 44 * u, y0 + 40 * u);
          c.quadraticCurveTo(lx + 122 * u, y0 + 44 * u, lx + 150 * u, y0 + 92 * u);
          c.quadraticCurveTo(lx + 142 * u, y0 + 200 * u, lx + 122 * u, y0 + 300 * u);
          c.lineTo(lx + 126 * u, H + 30);
          if (a < 0) {
            c.lineTo(lx - 126 * u, H + 30);
            c.lineTo(lx - 122 * u, y0 + 300 * u);
            c.quadraticCurveTo(lx - 142 * u, y0 + 200 * u, lx - 150 * u, y0 + 92 * u);
            c.quadraticCurveTo(lx - 122 * u, y0 + 44 * u, lx - 44 * u, y0 + 40 * u);
          } else c.lineTo(lx + 80 * u, H + 30);
          c.closePath();
          pen(col, w);
        };
        tor(-1, K.j, 2.4);
        tor(1.2, "rgba(60,50,34,.18)", 0);
        // the edge of the pads under the jersey, and his belt
        line(
          [lx - 128 * u, y0 + 136 * u, lx - 60 * u, y0 + 150 * u, lx, y0 + 134 * u, lx + 60 * u, y0 + 150 * u, lx + 128 * u, y0 + 136 * u],
          2.2,
          "rgba(90,80,60,.55)",
          0,
          1,
        );
        line([lx - 40 * u, y0 + 42 * u, lx, y0 + 66 * u, lx + 40 * u, y0 + 42 * u], 9 * u, K.trim, 1.4, 1);
        box(lx - 123 * u, y0 + 318 * u, 246 * u, 17 * u, "#5b564b", 1.8);
        txt("65", lx, y0 + 208 * u, 128 * u, K.num, "center", 900);
        // helmet and face
        tface(lx, y0 - 34 * u, 78 * u, {
          sk,
          hr: "helm",
          hat: K.h,
          st: K.st,
          br: run ? -1 : 1,
          eye: on_ && !run ? "wide" : 0,
          look: [run ? (S.g === 0 ? -1 : 1) : 0, 0.2],
          mo: run && S.hit_ && S.hit_.v ? "wob" : "teeth",
        });
        // his hands: resting, coming, or knocked away
        [0, 2].forEach((h) => {
          const d = h ? 1 : -1,
            mine = !run && (S.g === 1 || S.g === h),
            e = mine && on_ ? cl((S.t - S.tb) / 0.13, 0, 1) : 0,
            off = S.hit_ && mine && S.hit_.v > 0 ? cl((S.t - S.hit_.t) / 0.16, 0, 1) : 0,
            gx = X + d * (150 - e * 74 + off * 92) * u,
            gy = H * (0.62 + e * 0.1 - off * 0.05) + jo,
            r = (32 + e * 24 - off * 14) * u,
            ex = lx + d * 176 * u,
            ey = y0 + 190 * u;
          limb(lx + d * 132 * u, y0 + 104 * u, ex, ey, 44 * u, 33 * u, K.j, 2.2);
          limb(ex, ey, gx, gy + r * 0.3, 31 * u, 23 * u, sk, 2.2);
          put(gx, gy, r / 32, -d * 0.18, () => {
            [-20, -7, 7, 20].forEach((q, i) => limb(q, -12, q * 1.2, -34 + (i % 3 ? -5 : 0) + e * 7, 7.4, 6.2, K.trim, 1.6));
            blob([-28, -10, -25, 21, 0, 29, 25, 21, 28, -10, 0, -18], K.trim, 1.9);
            limb(-d * 22, 6, -d * 38, -11, 8, 6.4, K.trim, 1.6);
          });
        });
        // the first two grabs are pointed out
        if (S.sg < 1 && on_ && !run && !S.hit_ && S.q == null)
          slab(S.keys ? ["LEFT", "UP", "RIGHT"][S.g] : "TAP", X + (S.g - 1) * 76 * u, H * 0.72 - 74 * u, 40 * u, GLD);
        // your forearms, swatting
        const m = S.hit_ && S.hit_.i >= 0 && !run ? 1 - cl((S.t - S.hit_.t) / 0.24, 0, 1) : 0;
        [0, 2].forEach((h) => {
          const d = h ? 1 : -1,
            go = m && (S.hit_.i === 1 || S.hit_.i === h) ? m : 0,
            x = X + d * (66 + go * 34) * u,
            y = H * 0.94 - go * 165 * u;
          limb(X + d * 160 * u, H + 60 * u, x, y + 20 * u, 40 * u, 26 * u, msk(S), 2);
          blob(
            [
              x - 28 * u,
              y + 28 * u,
              x - 31 * u,
              y - 8 * u,
              x - 12 * u,
              y - 31 * u,
              x + 12 * u,
              y - 31 * u,
              x + 31 * u,
              y - 8 * u,
              x + 28 * u,
              y + 28 * u,
            ],
            pr(S.kt[0].trim),
            2,
          );
        });
      },
      bot(S, p) {
        if (!this.open(S) || S.hit_) return;
        const id = S.sg + "_" + S.rp + "_" + S.i,
          t = S.t - S.tb;
        if (t < p.rt * 1.3 + Math.abs(nz(S, id, p.sd * 2.4))) return;
        const g = slip(S, id, p.er * 1.4) ? (S.g + (S.i >= S.n ? 2 : 1)) % (S.i >= S.n ? 4 : 3) : S.g;
        return { x: S.W / 2 + (g - 1) * Math.min(S.W, 560 * S.u) * 0.3, y: S.H * 0.7, k: ["ArrowLeft", "ArrowUp", "ArrowRight"][g] };
      },
    },
  );

  // ---- one yard, all mud
  drill(
    "goal",
    {
      n: "Goal-line shoving",
      go: "Hold. Let go when the ball moves",
      why: "One yard, eleven large men, no secrets.",
      pos: [5],
      unit: "rd",
      st: ["On the snap", "Hard counts", "And the leaper"],
      end: ["In the end zone", "Gave a yard", "Not today", "Moved them back a zip code"],
      how: "Hold to dig in. Let go the instant the ball moves. If the back leaps, tap to meet him.",
      pc: "Hold the mouse button to dig in. Let go the instant the ball moves. If the back leaps, click to meet him.",
      tx: [
        "Offside, then flattened, then offside again.",
        "He held for a second. The play lasted two.",
        "They got nothing, and mud.",
        "The scout team punted on first and goal.",
      ],
    },
    {
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 31 + S.rp * 5, i);
        S.dg = 0;
        S.ts = 0.95 + h(1) * 1.2;
        S.hc = S.sg ? [0.5 + h(2) * 0.4, S.sg > 1 || h(3) < 0.5 ? S.ts - 0.42 : -9] : [];
        S.go_ = null;
        S.lp = S.sg > 1 && (S.rp === 1 || h(4) < 0.6) ? 0.62 + h(5) * 0.35 : 0;
        S.lv_ = null;
        S.pz = 0;
      },
      anim(S, dt) {
        const t = S.go_ && S.go_.v >= 0.6 ? 1 : S.go_ || (S.res && S.res.v < 0.6) ? -1 : 0;
        S.pz += (t - S.pz) * Math.min(1, dt * 4.5);
      },
      live(S, dt, t) {
        S.hint = S.go_ ? "" : S.dg ? "Hold it" : "Hold to dig in";
        if (!S.go_) {
          if (t > S.ts + lv(S, 0.85, 0.7, 0.6)) this.fire(S, 9);
          return;
        }
        if (!S.lp) return;
        const e = t - S.go_.t - S.lp;
        if (!S.lv_ && e > 0.42) this.meet(S, 9);
      },
      fire(S, r) {
        const k = lv(S, 1.35, 1.12, 0.98),
          v = r < 0.03 ? 0 : r < 0.27 * k ? 1 : r < 0.4 * k ? 0.72 : r < 0.6 * k ? 0.3 : 0;
        S.dg = 0;
        if (r < 0.03) {
          S.go_ = { t: S.t - S.r0, v: 0 };
          return this.score(S, 0, "Offside");
        }
        S.go_ = { t: S.t - S.r0, v };
        if (v >= 0.6) puff(S, S.W / 2, S.H * 0.68, 10, "#6b5a3c", 150, 7, 320);
        if (S.lp && v >= 0.6) {
          note(S, "Good pop. Look up", S.W / 2, S.H * 0.17);
          sfx("hit");
        } else this.score(S, v, r > 8 ? "Flat-footed" : v === 1 ? "First off the ball" : v > 0.6 ? "Held the line" : "Late");
      },
      meet(S, e) {
        const k = lv(S, 1.35, 1.12, 0.98),
          a = Math.abs(e - 0.14),
          v = a < 0.13 * k ? 1 : a < 0.24 * k ? 0.7 : 0;
        S.lv_ = { v, t: S.t };
        this.score(
          S,
          S.go_.v * 0.45 + v * 0.55 * (S.go_.v > 0.9 ? 1 : 0.95),
          v === 1 ? "Met him at the top" : v ? "Got enough of him" : "He went right over",
        );
      },
      tap(S) {
        if (!this.open(S)) return;
        const t = S.t - S.r0;
        if (S.go_) {
          if (S.lp && !S.lv_ && t - S.go_.t > 0.2) this.meet(S, t - S.go_.t - S.lp);
          return;
        }
        S.dg = 1;
        S.dt0 = S.t;
      },
      up(S) {
        if (!this.open(S) || !S.dg || S.go_) return;
        // a brush of the screen is not digging in
        if (S.t - S.dt0 < 0.12 && S.t - S.r0 < S.ts) return void (S.dg = 0);
        this.fire(S, S.t - S.r0 - S.ts);
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * 0.7,
          K = scout(S),
          t = Math.max(0, S.t - S.r0),
          X = W / 2,
          snap = t >= S.ts,
          push = S.pz * 74 * u;
        wall(S, "gl", () => {
          shade(0, H * 0.46, "#4b4fb8", "#a9b6ff");
          trees(H * 0.42, W, 52 * u, "#5f6b5f", 41);
          // the stands behind the end zone, wet and empty
          poly([0, H * 0.46, 0, H * 0.35, W, H * 0.35, W, H * 0.46], "#b7a8ff", 2);
          for (let i = 1; i < 6; i++) line([0, H * (0.35 + i * 0.018), W, H * (0.35 + i * 0.018)], 1.6, "#7d68e0");
          c.fillStyle = "#43cf5b";
          c.fillRect(0, H * 0.46, W, H);
          for (let i = 0; i < 90; i++)
            oval(
              hsh(i, 1) * W,
              H * (0.47 + hsh(i, 2) * 0.55),
              (12 + hsh(i, 3) * 40) * u,
              (3 + hsh(i, 4) * 6) * u,
              ["#35bd4f", "#b5642d", "#94481a"][i % 3],
              0,
            );
          // goal line on the left, his to defend
          poly([X - 92 * u, H * 0.46, X - 84 * u, H * 0.46, X - 128 * u, H, X - 158 * u, H], "#fff", 2);
          poly([0, H * 0.46, X - 92 * u, H * 0.46, X - 158 * u, H, 0, H], pr(S.mc[0][0]), 0);
          slab(T[S.me].n[0], (X - 110 * u) / 2, H * 0.53, 54 * u, "#fff");
          box(X - 104 * u, H * 0.46 - 26 * u, 11 * u, 30 * u, "#cf6d2c", 1.4);
        });
        // referee, soaked
        guy(Math.min(W - 40 * u, X + 160 * u), H * 0.53, 118 * u, {
          sk: SKN[2],
          hr: "cap",
          hat: "#1f2023",
          top: "zebra",
          pt: "#efe8da",
          hands:
            S.go_ && !S.go_.v && t < S.ts
              ? [
                  [-10, -52],
                  [10, -52],
                ]
              : undefined,
        });
        const cnt = !snap && S.hc.some((q) => t > q && t < q + 0.16),
          sh = cnt && !S.calm ? 4 * u : 0,
          e = snap ? cl((t - S.ts) / 0.16, 0, 1) : 0,
          mine = S.go_ && S.go_.v > 0 ? 1 : 0,
          low = S.dg && !S.go_;
        // the passer and the back behind their line
        side(X + 176 * u + push, gy - 24 * u, 156 * u, { k: K, sk: SKN[5], n: 9, flip: 1, p: "duck", a: 0.6 });
        const L = S.lp && S.go_ && S.go_.v >= 0.6 ? t - S.go_.t - S.lp : -9,
          q = cl((L + 0.32) / 0.75, 0, 1);
        if (q > 0) {
          const hit_ = S.lv_ && S.lv_.v > 0 ? S.lv_ : null,
            q2 = hit_ ? cl((hit_.t - S.r0 - S.go_.t - S.lp + 0.32) / 0.75, 0, 1) : q,
            b = hit_ ? S.t - hit_.t : 0;
          side(
            X + 170 * u - q2 * 230 * u + b * 150 * u,
            gy - Math.sin(q2 * Math.PI) * 165 * u + (hit_ ? Math.min(Math.sin(q2 * Math.PI) * 165 * u, b * b * 900 * u) : 0),
            168 * u,
            { k: K, sk: SKN[3], n: 34, flip: 1, p: "jump", ball: 1, rot: hit_ ? b * 1.6 : -0.18 },
          );
        } else
          side(X + 238 * u + push * 0.6, gy - 12 * u, 164 * u, {
            k: K,
            sk: SKN[3],
            n: 34,
            flip: 1,
            p: snap ? "run" : "duck",
            a: snap ? S.t * 12 : 0.6,
          });
        // three men wide, back to front
        [2, 1, 0].forEach((i) => {
          const y = gy + (1 - i) * 30 * u,
            dx = (i - 1) * 22 * u,
            hh = (184 - i * 9) * u;
          side(X + 58 * u + dx + push - (mine ? 0 : e * 13 * u) - (cnt ? sh : 0), y, hh, {
            k: K,
            sk: SKN[(i * 2 + 1) % 6],
            n: 60 + i * 7,
            flip: 1,
            p: snap ? "push" : "duck",
            a: snap ? S.t * 11 + i : 0.5,
          });
          const g = i === 1 ? mine || (S.go_ ? 1 : 0) : S.res || S.go_ ? 1 : e;
          side(X - 60 * u + dx + push * 0.98 + (g ? 9 * u : low && i === 1 ? -8 * u : 0), y + (low && i === 1 ? 5 * u : 0), hh, {
            k: S.kt[0],
            sk: i === 1 ? msk(S) : SKN[(i * 3) % 6],
            n: i === 1 ? mno(S) : 90 + i,
            p: g ? "push" : "duck",
            a: g ? S.t * 12 + i * 2 : 0.4,
          });
        });
        // the ball, which is the only thing to look at
        if (!snap) {
          pig(c, X + 2 * u - (cnt ? 0 : 0), gy + 27 * u, 15 * u, 1.57);
          c.beginPath();
          c.arc(X + 2 * u, gy + 27 * u, 27 * u, 0, TAU);
          c.lineWidth = 2.4;
          c.strokeStyle = "rgba(232,196,106,.9)";
          c.stroke();
        } else pig(c, X + (2 + e * 150) * u + push, gy + (27 - e * 88) * u, 13 * u, e * 5);
        if (cnt) slab(["HUT", "BLUE 80", "SET"][S.rp % 3], Math.min(W - 70 * u, X + 110 * u), gy - 184 * u, 34 * u, "#ffffff");
        // how low he is
        box(X - 112 * u, H - 122 * u, 224 * u, 76 * u, S.dg ? "#ffffff" : GLD, 4 * u, 14 * u);
        slab(
          S.go_ ? (S.lp && !S.lv_ ? (S.keys ? "CLICK HIM" : "TAP HIM") : "DRIVE") : S.dg ? "LET GO ON THE SNAP" : "HOLD",
          X,
          H - 84 * u,
          (S.dg && !S.go_ ? 22 : 38) * u,
          NK,
          0,
        );
        if (!S.calm) {
          c.strokeStyle = "rgba(215,222,224,.42)";
          c.lineWidth = 1.2;
          c.beginPath();
          for (let i = 0; i < 40; i++) {
            const x = hsh(i, 7) * W * 1.1,
              y = ((hsh(i, 8) + S.ct * (1.1 + hsh(i, 9) * 0.5)) % 1) * H;
            c.moveTo(x, y);
            c.lineTo(x - 3, y + 15);
          }
          c.stroke();
        }
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const t = S.t - S.r0,
          id = S.sg + "_" + S.rp,
          xy = { x: S.W / 2, y: S.H - 90 * S.u };
        if (S.go_) {
          if (S.lp && !S.lv_ && t - S.go_.t - S.lp > 0.14 + nz(S, "l" + id, p.sd * 2.6) + p.rt * 0.12)
            return p.keys ? { k: " " } : S.hold != null ? { up: 1 } : { ...xy, hold: 1 };
          return p.keys ? { kh: "" } : S.hold != null ? { up: 1 } : null;
        }
        if (!S.dg) return t > p.rt * 0.8 ? (S.hold != null ? { up: 1 } : p.keys ? { kh: " " } : { ...xy, hold: 1 }) : null;
        const jump = S.hc.findIndex((q, i) => q > 0 && t > q + p.rt && t < q + p.rt + 0.05 && slip(S, "j" + id + i, p.er * 1.6));
        if (jump >= 0 || t > S.ts + p.rt * 0.88 + Math.abs(nz(S, id, p.sd * 1.6))) return p.keys ? { kh: "" } : { up: 1 };
      },
    },
  );

  // ---- the only drill the defense begs for
  drill(
    "six",
    {
      n: "Pick-six return",
      go: "Tap high to jump, low to duck",
      why: "He has the ball now. He has never had the ball.",
      pos: [8, 7],
      unit: "pd",
      st: ["To midfield", "Past the coaches", "The last thirty"],
      end: ["Ran into a pole", "Tackled by equipment", "Six points", "High-stepped the last ten"],
      how: "Jump the rolling bags, duck the padded poles. Tap high on the screen to jump, low to duck.",
      pc: "Jump the rolling bags, duck the padded poles. Up arrow jumps, down arrow ducks.",
      pcgo: "Up jumps, down ducks",
      tx: [
        "He was tackled by a bag. Twice by the same bag.",
        "He scored, eventually, with some of a pole on him.",
        "All the way back, both feet, no fumble.",
        "He asked if he can stay on offense. No.",
      ],
    },
    {
      init(S) {
        S.sg = S.rp = S.pt = 0;
        S.res = null;
        S.r0 = 0;
        S.o = [];
        let t = 0.95;
        for (let i = 0; i < 18; i++) {
          const s = Math.floor(i / 6),
            h = (k) => hsh(S.seed + i, k);
          S.o.push({ t, k: h(1) < 0.5 ? 0 : 1, s });
          // same thing three times running teaches nothing
          if (i > 1 && S.o[i].k === S.o[i - 1].k && S.o[i].k === S.o[i - 2].k) S.o[i].k = 1 - S.o[i].k;
          t += (lv(S, 1.15, 0.92, 0.82) / (deep(S) * (1 + s * 0.15))) * (0.86 + h(2) * 0.42);
        }
        S.up_ = S.dn_ = -9;
        S.bad = 0;
        S.sl = 0;
        S.dx = 0;
        S.vv = 1;
      },
      step(S, dt) {
        S.vv += ((S.t - (S.stm || -9) < 0.45 ? 0.45 : 1) - S.vv) * Math.min(1, dt * 9);
        S.dx += dt * 330 * S.vv * S.u;
        if (S.q != null) return;
        for (const o of S.o) {
          if (o.d || S.t < o.t) continue;
          o.d = 1;
          const j = S.t - S.up_,
            d = S.t - S.dn_,
            ok = o.k ? d >= 0 && d < 0.5 && !(j > 0.05 && j < 0.5) : j > 0.05 && j < 0.5;
          if (ok) S.pt++;
          else {
            S.bad++;
            S.stm = S.t;
            o.x = 1;
            note(S, o.k ? "Clotheslined by a coach" : "Tackled by a bag", S.W / 2, S.H * 0.2, 0);
            puff(S, this.px(S), S.H * (o.k ? 0.52 : 0.7), 7, "#9a936c", 110, 6, 260);
            sfx("groan");
          }
          if (ok) sfx("tick");
        }
        const n = S.o.filter((o) => o.d).length;
        S.sg = Math.min(2, Math.floor(n / 6));
        if (n === 18 && S.t > S.o[17].t + 0.5)
          end(S, (S.pt - 2.5) / 15.5, ["Ran into a pole", "Tackled by equipment", "Six points", "High-stepped the last ten"]);
      },
      px: (S) => S.W / 2 - Math.min(S.W * 0.2, 180 * S.u),
      bar: (S) => [["To midfield", "Past the coaches", "The last thirty"][S.sg], S.o.filter((o) => o.d).length / 18],
      hop(S, i) {
        if (S.q != null || S.t - Math.max(S.up_, S.dn_) < 0.3) return;
        if (i) S.dn_ = S.t;
        else S.up_ = S.t;
      },
      tap(S, X, Y) {
        this.hop(S, Y > S.H * 0.5 ? 1 : 0);
      },
      key(S, k) {
        if (k === "ArrowUp") this.hop(S, 0);
        if (k === "ArrowDown") this.hop(S, 1);
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * 0.72,
          x0 = this.px(S),
          v = 330 * u;
        wall(S, "dusk", () => {
          shade(0, H * 0.55, "#6f7f93", "#e9b98a");
          oval(W * 0.74, H * 0.44, 40 * u, 40 * u, "#f3d6a0", 0);
          lawn(0, H * 0.55, W, H, 3, 0, "#4b8e34", "#4b8e34");
        });
        // trees, then the sideline, then the grass, each at its own pace
        const far = back(
          S,
          "far6",
          (w, h) => {
            trees(h, w, h * 0.72, "#436a47", 61);
            for (let i = 0; i < 3; i++)
              (line([w * (0.2 + i * 0.3), h, w * (0.2 + i * 0.3), 6], 3 * u, "#454a50"),
                box(w * (0.2 + i * 0.3) - 15 * u, 4, 30 * u, 12 * u, "#e9dfbf", 1.2));
          },
          W,
          120 * u,
          1,
        );
        const f = -((S.dx * 0.16) % W);
        [0, 1, 2].forEach((i) => {
          // every other strip is turned round so the tree line meets itself
          const o = Math.floor((S.dx * 0.16) / W) + i;
          c.save();
          c.translate(f + i * W + (o % 2 ? W : 0), H * 0.55 - 120 * u);
          c.scale(o % 2 ? -1 : 1, 1);
          c.drawImage(far, 0, 0, W + 0.6, 120 * u);
          c.restore();
        });
        const w1 = 1500 * u;
        for (let i = 0; i < 12; i++) {
          const x = (((((i * w1) / 12 - S.dx * 0.5) % w1) + w1) % w1) - 90 * u;
          if (x > W + 60 * u) continue;
          if (i % 4 === 3)
            (box(x, H * 0.575 - 40 * u, 66 * u, 40 * u, "#8a6f4d", 1.4),
              box(x + 8 * u, H * 0.575 - 60 * u, 17 * u, 21 * u, "#c96a2c", 1.3, 3),
              box(x + 32 * u, H * 0.575 - 60 * u, 17 * u, 21 * u, "#c96a2c", 1.3, 3));
          else man(c, x, H * 0.585, 92 * u, { k: S.kt[0], n: 11 + i * 7, sk: SKN[i % 6], p: S.calm || i % 3 ? "stand" : "cheer", a: S.t * 7 + i });
        }
        for (let i = 0; i < 7; i++) {
          const g = 190 * u,
            x = ((((i * g - S.dx) % (7 * g)) + 7 * g) % (7 * g)) - g;
          poly([x + 46 * u, H * 0.6, x + 52 * u, H * 0.6, x + 9 * u, H, x - 5 * u, H], "rgba(232,225,208,.75)", 0);
        }
        line([0, H * 0.6, W, H * 0.6], 3, "rgba(232,225,208,.8)");
        const j = S.t - S.up_,
          d = S.t - S.dn_,
          air = j > 0 && j < 0.55 ? Math.sin((j / 0.55) * Math.PI) : 0,
          duck = d > 0 && d < 0.52,
          stm = S.t - (S.stm || -9) < 0.45;
        const things = (front) =>
          S.o.forEach((o) => {
            const x = x0 + (o.t - S.t) * v + (o.x ? (S.t - o.t) * v * 0.5 : 0);
            if (x < -120 * u || x > W + 120 * u) return;
            if (!o.k) {
              if (!front) return;
              // a red bag on its side, rolled in by somebody out of the picture
              oval(x, gy + 4 * u, 44 * u, 7 * u, "rgba(24,18,10,.3)", 0);
              ball(x, gy - 17 * u, 23 * u, 23 * u, "#a34a38", 2);
              put(
                x,
                gy - 17 * u,
                u,
                S.calm ? 0 : -S.t * 7,
                () => (oval(0, 0, 14, 14, "#8a3c2d", 1.4), line([-14, 0, 14, 0], 2, "#6d2e22"), line([0, -14, 0, 14], 2, "#6d2e22")),
              );
            } else if (!front) {
              // a coach with a foam pole held at the wrong height
              guy(x + 58 * u, gy - 20 * u, 172 * u, {
                ...body(o.t * 9, {}),
                sk: SKN[(o.t * 7) & 3],
                hr: "cap",
                hat: S.mc[0][1],
                top: "polo",
                sh: S.mc[0][0],
                pt: "#8a7b5f",
                hands: [
                  [-19, -76],
                  [-12, -76],
                ],
                look: -1,
                op: o.d ? 0.3 : 0,
              });
            } else {
              line([x + 34 * u, gy - 151 * u, x - 62 * u, gy - 147 * u], 19 * u, "#c9a23f", 2);
              line([x - 36 * u, gy - 156 * u, x - 36 * u, gy - 139 * u], 2, "#8f6f22");
            }
          });
        things(0);
        side(x0, gy, 182 * u, {
          k: S.kt[0],
          sk: msk(S),
          n: mno(S),
          p: air ? "jump" : duck ? "duck" : "run",
          ball: 1,
          up: air * 46,
          a: S.t * (stm ? 7 : 14),
          rot: stm ? 0.22 : 0,
        });
        things(1);
        if (S.t < 1.6 && S.q == null) {
          label(S.keys ? "Up jumps" : "Tap up here to jump", W / 2, H * 0.3, 20 * u);
          label(S.keys ? "Down ducks" : "Tap down here to duck", W / 2, H * 0.87, 20 * u);
        }
      },
      bot(S, p) {
        const o = S.o.find((o) => !o.d);
        if (!o) return;
        const id = "o" + S.o.indexOf(o),
          lead = (o.k ? 0.24 : 0.27) + nz(S, id, p.sd * 2.2) - Math.max(0, p.rt - 0.28) * 0.9;
        if (S.nb["d" + id] || o.t - S.t > lead) return;
        S.nb["d" + id] = 1;
        const k = slip(S, id, p.er * 1.1) ? 1 - o.k : o.k;
        return { x: S.W / 2, y: S.H * (k ? 0.85 : 0.25), k: k ? "ArrowDown" : "ArrowUp" };
      },
    },
  );

  /* ==================== the cartoon games: loud color, fat ink, big heads ==================== */
  const NK = "#17131c",
    CRM = "#fff8e8",
    GLD = "#ffc91f",
    RED = "#f0402c",
    // the bodies and faces are drawn in their own units, so the pen has to be told how big things are
    LWT = () => 3.4 * tu;
  let tu = 1;
  const tf = (px) => `400 ${px}px Lilita, Archivo, Impact, sans-serif`;
  const inky = (f) => /^#.{6}$/.test(f) && lum(f) < 0.16;
  // fat letters with a fat edge
  const slab = (t, x, y, px, fill = "#fff", edge = NK, rot = 0, al = "center", e = 0.24) => {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.font = tf(px);
    c.textAlign = al;
    c.textBaseline = "middle";
    c.lineJoin = "round";
    if (edge) {
      if (edge === NK && inky(fill)) edge = "#fff";
      c.lineWidth = px * e;
      c.strokeStyle = edge;
      c.strokeText(t, 0, 0);
    }
    c.fillStyle = fill;
    c.fillText(t, 0, 0);
    c.restore();
  };
  const twrap = (t, w, px) => {
    c.font = tf(px);
    return wraps(t, w);
  };
  // a speech balloon that fits its words; the tail points at (tx, ty)
  const bub = (t, x, y, w, px, tx, ty, col = "#fff", ink = NK) => {
    const L = twrap(t, w - px * 1.3, px),
      ww = Math.max(...L.map((q) => c.measureText(q).width)) + px * 1.4,
      h = L.length * px * 1.12 + px * 0.95;
    // a mouth off to one side gets the tail off that side
    const sd = tx != null && Math.abs(tx - x) > ww / 2 && Math.abs(ty - y) < h * 1.3 ? Math.sign(tx - x) : 0;
    if (sd) {
      poly([x + sd * ww * 0.44, y - px * 0.45, x + sd * ww * 0.44, y + px * 0.45, tx, ty], col, LWT());
      tx = null;
    }
    if (tx != null) {
      const s = ty > y ? 1 : -1,
        bx = cl(tx, x - ww / 2 + px * 1.4, x + ww / 2 - px * 1.4);
      poly([bx - px * 0.55, y + s * h * 0.42, bx + px * 0.55, y + s * h * 0.42, tx, ty], col, LWT());
    }
    box(x - ww / 2, y - h / 2, ww, h, col, LWT(), px * 0.7);
    if (tx != null) {
      const s = ty > y ? 1 : -1,
        bx = cl(tx, x - ww / 2 + px * 1.4, x + ww / 2 - px * 1.4);
      c.fillStyle = col;
      c.fillRect(bx - px * 0.5, y + s * h * 0.34 - 2, px, 4 + h * 0.05);
    }
    if (sd) {
      c.fillStyle = col;
      c.fillRect(x + sd * ww * 0.5 - px * 0.25, y - px * 0.36, px * 0.5, px * 0.72);
    }
    L.forEach((q, i) => slab(q, x, y + (i - (L.length - 1) / 2) * px * 1.12 + 1, px, ink, 0));
    return h;
  };
  // words that jump out of the picture and are gone
  const pop = (S, t, x, y, ok = 1, big = 1) => {
    if (S.pp) S.pp = S.pp.filter((p) => Math.abs(p.y - y) > 46 * S.u || Math.abs(p.x - x) > 190 * S.u);
    S.pp = (S.pp || []).slice(-3);
    S.pp.push({ t, x, y, ok, b: big, at: S.ct, r: (hsh(S.pp.length + S.ct * 9, 3) - 0.5) * 0.22 });
  };
  const pops = (S) => {
    if (!S.pp) return;
    S.pp = S.pp.filter((p) => S.ct - p.at < 0.95);
    S.pp.forEach((p) => {
      const t = S.ct - p.at,
        k = S.calm ? 1 : t < 0.14 ? 0.4 + (t / 0.14) * 0.85 : 1 + Math.max(0, 0.25 - (t - 0.14) * 2.2);
      c.globalAlpha = t > 0.75 ? (0.95 - t) / 0.2 : 1;
      let px = 34 * S.u * p.b;
      c.font = tf(px);
      const w = c.measureText(p.t).width;
      if (w > S.W - 40) px *= (S.W - 40) / w;
      const hw = Math.min(w, S.W - 40) / 2 + 12;
      slab(p.t, cl(p.x, hw, S.W - hw), p.y - (S.calm ? 0 : t * 24 * S.u), px * k, p.ok ? GLD : "#fff", p.ok ? NK : "#b3160d", S.calm ? 0 : p.r);
      c.globalAlpha = 1;
    });
  };
  // a ring of little stars for anybody who has been hit
  const star = (x, y, r, f = GLD, rot = 0, lw = 1) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + (i * Math.PI) / 5,
        q = i % 2 ? r * 0.46 : r;
      c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    c.closePath();
    pen(f, lw * LWT() * 0.8, NK);
  };
  const dizzy = (S, x, y, r) => {
    for (let i = 0; i < 4; i++) {
      const a = (S.calm ? 0 : S.ct * 5) + (i * TAU) / 4;
      star(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.32, 9 * tu, GLD, a);
    }
  };
  // the jagged thing behind a loud noise
  const bang = (x, y, r, f, n = 12, rot = 0) => {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * Math.PI) / n,
        q = i % 2 ? r * 0.66 : r * (0.9 + hsh(i, 5) * 0.25);
      c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    c.closePath();
    pen(f, LWT(), NK);
  };
  // flat bright backgrounds, painted once
  const flat = (S, id, fn) => c.drawImage(back(S, "t" + id, fn, S.W, S.H, 1), 0, 0, S.W, S.H);
  const cloud = (x, y, s, f = "#fff") => {
    c.beginPath();
    [
      [-34, 0, 20],
      [-10, -13, 26],
      [20, -6, 22],
      [42, 3, 14],
    ].forEach((q) => (c.moveTo(x + (q[0] + q[2]) * s, y + q[1] * s), c.arc(x + q[0] * s, y + q[1] * s, q[2] * s, 0, TAU)));
    c.fillStyle = f;
    c.fill();
    c.fillRect(x - 34 * s, y, 76 * s, 17 * s);
  };
  const sky = (y, a = "#38b6ff", b = "#9be3ff") => {
    c.fillStyle = a;
    c.fillRect(0, 0, 4000, y);
    c.fillStyle = b;
    c.fillRect(0, y * 0.62, 4000, y * 0.38);
  };
  // round cartoon trees along a line
  const bush = (y, w, h, f, sd = 1, lw = 1) => {
    c.beginPath();
    c.moveTo(-20, y + 4);
    for (let x = -20, i = 0; x < w + 30; i++) {
      const s = h * (0.7 + hsh(i, sd) * 0.7);
      c.arc(x + s * 0.5, y - s * 0.35, s * 0.6, Math.PI, 0);
      x += s * 0.95;
    }
    c.lineTo(w + 40, y + 4);
    c.closePath();
    pen(f, lw * LWT(), NK);
  };

  /* A face the size of a dinner plate. Everything is in units of half its width.
     o: sk, hr[fade,afro,locs,flat,bald,bun,cap,cop,gray,wig,bean,short,braids], hc, hat, look [x,y], lid 0 to 1, eye "x"|"shut"|"wide"|"heart",
     br -1 worried to 1 angry, mo[smile,grin,open,oh,flat,frown,wob,chew,snore,puff], op, brd[full,stache,goat], gl, sq (a square lineman's head), old, red, sweat, rot, back */
  function tface(x, y, r, o = {}) {
    const sk = o.sk || SKN[1],
      D = dk(sk, 0.26),
      hc = o.hc || "#221815",
      L = Math.min(0.075, (LWT() * 0.62) / (r * (o.k || 1))),
      // inside the face: thin lines in a deep shade of his own skin, never black, so every face stays a face at any size
      Lf = L * 0.72,
      IK = dk(sk, 0.58),
      ML = o.brd === "full" ? "#21130d" : IK, // a mouth line has to show on a beard
      [lx, ly] = o.look || [0, 0],
      jw = o.sq ? 1.08 : 0.92,
      W = "#fff";
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.scale(r * (o.sx || 1), r * (o.sy || 1));
    const P = (f, l = L) => pen(f, l, NK),
      E = (x, y, a, b, f, l, q) => {
        c.beginPath();
        c.ellipse(x, y, a, b, q || 0, 0, TAU);
        pen(f, l, NK);
      },
      LN = (p, w, col = NK, bd = 1) => line(p, w, col, 0, bd),
      // a helmet: the shell, a stripe over the top, and the cage
      shell = (bk) => {
        c.beginPath();
        c.moveTo(-0.62, 1.02);
        c.bezierCurveTo(-1.5, 0.9, -1.62, -1.62, 0, -1.62);
        c.bezierCurveTo(1.62, -1.62, 1.5, 0.9, 0.62, 1.02);
        if (bk) c.quadraticCurveTo(0, 0.72, -0.62, 1.02);
        else {
          c.lineTo(0.72, 0.5);
          c.bezierCurveTo(1.02, -0.3, 0.8, -0.72, 0, -0.74);
          c.bezierCurveTo(-0.8, -0.72, -1.02, -0.3, -0.72, 0.5);
        }
        c.closePath();
        P(o.hat || RED);
        LN(bk ? [0, -1.56, 0, 0.8] : [0, -1.56, 0, -0.8], 0.26, o.st || "#fff", 0);
        if (bk) return;
        [0.52, 0.86].forEach(
          (y) => (
            LN([-0.98, y - 0.26, -0.5, y + 0.08, 0.5, y + 0.08, 0.98, y - 0.26], 0.16 + L * 1.3, NK, 1),
            LN([-0.98, y - 0.26, -0.5, y + 0.08, 0.5, y + 0.08, 0.98, y - 0.26], 0.13, "#e8ecfa", 1)
          ),
        );
        LN([0, 0.46, 0, 0.98], 0.13, "#e8ecfa");
      };
    if (o.back) {
      // the same head from behind
      if (o.hr === "afro") E(0, -0.42, 1.36, 1.16, hc, L);
      if (o.hr === "wig") E(0, 0.1, 1.42, 1.5, hc, L);
      if (o.hr === "bun") E(0, -1.28, 0.44, 0.4, hc, L);
      [-1, 1].forEach((d) => E(d * (jw + 0.06), 0.06, 0.2, 0.27, sk, L));
      c.beginPath();
      c.moveTo(-0.94, -0.2);
      c.bezierCurveTo(-0.98, o.hr === "flat" ? -1.7 : -1.3, 0.98, o.hr === "flat" ? -1.7 : -1.3, 0.94, -0.2);
      c.bezierCurveTo(jw + 0.06, 0.6, 0.7, 1.12, 0.3, 1.16);
      c.lineTo(-0.3, 1.16);
      c.bezierCurveTo(-0.7, 1.12, -jw - 0.06, 0.6, -0.94, -0.2);
      c.closePath();
      P(sk);
      c.save();
      c.clip();
      const hatd = /cap|bean|shako|cop|helm/.test(o.hr || "");
      c.fillStyle = o.hr === "bald" ? sk : hatd ? dk(sk, 0.3) : hc;
      c.fillRect(-2, -2, 4, hatd ? 2.3 : 2.62);
      c.restore();
      P("");
      if (o.hr === "locs" || o.hr === "braids")
        for (let i = -4; i < 5; i++) line([i * 0.2, -0.5, i * 0.25, 0.4, i * 0.27, 1.25 - Math.abs(i) * 0.05], 0.22, hc, L * 1.7, 1);
      if (o.hr === "cap" || o.hr === "bean" || o.hr === "shako") {
        c.beginPath();
        c.moveTo(-1.02, -0.1);
        c.bezierCurveTo(-1.1, -1.62, 1.1, -1.62, 1.02, -0.1);
        c.quadraticCurveTo(0, 0.12, -1.02, -0.1);
        P(o.hat || RED);
        if (o.hr === "cap") LN([-0.36, -0.06, 0, -0.42, 0.36, -0.06], L * 1.2);
      }
      if (o.hr === "helm") shell(1);
      return c.restore();
    }
    // what hangs behind
    if (o.hr === "afro") E(0, -0.42, 1.36, 1.16, hc, L);
    if (o.hr === "locs" || o.hr === "braids")
      for (let i = -4; i < 5; i++) {
        const a = Math.abs(i) / 4;
        line([i * 0.24, -0.6, i * 0.3, 0.3, i * 0.31, 0.75 + a * 0.5], 0.24, hc, L * 1.9, 1);
      }
    if (o.hr === "wig") E(0, 0.1, 1.42, 1.5, hc, L);
    if (o.hr === "bun") E(0, -1.28, 0.44, 0.4, hc, L);
    [-1, 1].forEach((d) => (E(d * (jw + 0.06), 0.06, 0.2, 0.27, sk, L), E(d * (jw + 0.06), 0.08, 0.09, 0.14, D, 0)));
    const skull = () => {
      c.beginPath();
      c.moveTo(-0.94, -0.2);
      c.bezierCurveTo(-0.98, -1.3, 0.98, -1.3, 0.94, -0.2);
      c.bezierCurveTo(jw + 0.06, 0.5, jw * 0.92, 1.12, o.sq ? 0.55 : 0.3, 1.16);
      c.lineTo(o.sq ? -0.55 : -0.3, 1.16);
      c.bezierCurveTo(-jw * 0.92, 1.12, -jw - 0.06, 0.5, -0.94, -0.2);
      c.closePath();
    };
    skull();
    P(sk);
    c.save();
    c.clip();
    c.beginPath();
    c.ellipse(1.05, 0.35, 0.5, 1.4, 0, 0, TAU);
    c.fillStyle = D;
    c.fill();
    if (o.red) {
      c.globalAlpha = o.red * 0.75;
      c.fillStyle = "#ff2a1c";
      c.fillRect(-1.3, 1.3 - 2.6 * o.red, 2.6, 2.7);
      c.globalAlpha = 1;
    }
    if (o.brd === "full") {
      c.beginPath();
      c.moveTo(-1.2, 0.12);
      c.quadraticCurveTo(-0.72, 0.3, -0.5, 0.44);
      c.quadraticCurveTo(0, 0.24, 0.5, 0.44);
      c.quadraticCurveTo(0.72, 0.3, 1.2, 0.12);
      c.lineTo(1.2, 1.4);
      c.lineTo(-1.2, 1.4);
      c.closePath();
      c.fillStyle = mix(hc, sk, 0.4);
      c.fill();
    }
    if (["fade", "flat", "short", "gray", "locs", "braids", "bun", "wig", "afro"].includes(o.hr)) {
      c.beginPath();
      c.moveTo(-1.3, -0.1);
      c.quadraticCurveTo(-0.78, -0.2, -0.74, -0.58);
      c.quadraticCurveTo(0, -0.76, 0.74, -0.58);
      c.quadraticCurveTo(0.78, -0.2, 1.3, -0.1);
      c.lineTo(1.3, -2);
      c.lineTo(-1.3, -2);
      c.closePath();
      pen(hc, L * 0.7, NK);
    }
    c.restore();
    skull();
    P("");
    if (o.hr === "flat") {
      c.beginPath();
      c.moveTo(-0.92, -0.62);
      c.lineTo(-1.02, -1.42);
      c.lineTo(1.02, -1.42);
      c.lineTo(0.92, -0.62);
      c.quadraticCurveTo(0, -0.86, -0.92, -0.62);
      P(hc);
    }
    if (o.old) [-1, 1].forEach((d) => (LN([d * 0.78, 0.28, d * 0.62, 0.42, d * 0.66, 0.62], L * 0.7), LN([d * 0.2, -0.62, d * 0.5, -0.66], L * 0.6)));
    // eyes, as big as they will go
    [-1, 1].forEach((d) => {
      const ex = d * 0.37,
        ey = -0.1,
        big = o.eye === "wide" ? 1.1 : 1,
        a = 0.27 * big,
        b = 0.3 * big;
      if (o.eye === "x") {
        LN([ex - 0.2, ey - 0.2, ex + 0.2, ey + 0.2], L * 1.5, NK, 0);
        LN([ex + 0.2, ey - 0.2, ex - 0.2, ey + 0.2], L * 1.5, NK, 0);
      } else if (o.eye === "shut") LN([ex - 0.27, ey, ex, ey + 0.17, ex + 0.27, ey], L * 1.4);
      else if (o.eye === "joy") LN([ex - 0.27, ey + 0.1, ex, ey - 0.22, ex + 0.27, ey + 0.1], L * 1.5);
      else {
        const pz = o.eye === "wide" ? 0.96 : 1;
        c.beginPath();
        c.ellipse(ex, ey, a, b, 0, 0, TAU);
        pen("#fffaf2", Lf, IK);
        // a warm brown iris that fills the eye, and an upper lid
        E(ex + lx * 0.1 - d * 0.03, ey + ly * 0.12 + 0.03, 0.165 * pz, 0.19 * pz, "#4a2a18", 0);
        E(ex + lx * 0.1 - d * 0.03, ey + ly * 0.12 + 0.03, 0.095 * pz, 0.115 * pz, "#160d0a", 0);
        E(ex + lx * 0.1 - d * 0.03 - 0.05, ey + ly * 0.12 - 0.05, 0.045, 0.05, W, 0);
        const ld = Math.max(o.eye === "wide" ? 0 : 0.17, Array.isArray(o.lid) ? o.lid[d < 0 ? 0 : 1] : o.lid || 0);
        if (ld > 0.02) {
          c.save();
          c.beginPath();
          c.ellipse(ex, ey, a, b, 0, 0, TAU);
          c.clip();
          c.fillStyle = dk(sk, 0.08);
          c.fillRect(ex - 0.5, ey - b - 0.1, 1, 0.1 + b * 2 * ld);
          c.restore();
          LN([ex - a * 0.94, ey - b + b * 2 * ld, ex + a * 0.94, ey - b + b * 2 * ld], Lf * 1.3, IK, 0);
        }
      }
      const br = o.br || 0,
        by = -0.56 - (o.eye === "wide" ? 0.16 : 0) - (br < 0 ? 0.05 : 0);
      LN(
        [ex - 0.29, by + (d < 0 ? -1 : 1) * br * -0.17, ex + 0.29, by + (d < 0 ? 1 : -1) * br * -0.17].map((v, i) => (i % 2 ? v + 0 : v)),
        0.12,
        o.old || o.hr === "gray" ? "#e6e2ea" : hc,
        0,
      );
    });
    if (o.gl) {
      [-1, 1].forEach((d) => {
        c.beginPath();
        c.roundRect ? c.roundRect(d * 0.41 - 0.37, -0.42, 0.74, 0.62, 0.16) : c.rect(d * 0.41 - 0.37, -0.42, 0.74, 0.62);
        pen(o.gl === "sun" ? "#1c1a2b" : "rgba(160,225,255,.28)", L * 1.2, NK);
        if (o.gl === "sun") LN([d * 0.41 - 0.2, 0.02, d * 0.41, -0.26], L * 0.9, "#8a86c4", 0);
      });
      LN([-0.05, -0.16, 0.05, -0.16], L * 1.5, NK, 0);
    }
    // a big round nose
    c.beginPath();
    c.ellipse(lx * 0.05, 0.26, o.sq ? 0.24 : 0.19, o.sq ? 0.17 : 0.15, 0, 0, TAU);
    pen(lt(sk, 0.08), Lf, IK);
    const m = o.mo || "smile",
      my_ = 0.68,
      op = o.op == null ? 0.6 : o.op,
      hole = (a, b, tg = 1) => {
        c.beginPath();
        c.ellipse(0, my_ + 0.02, a, b, 0, 0, TAU);
        pen("#3d1f1a", Lf, IK);
        c.save();
        c.clip();
        if (tg) E(0, my_ + b * 0.95, a * 0.72, b * 0.62, "#8f5548", 0);
        c.fillStyle = W;
        c.fillRect(-a, my_ - b - 0.1, a * 2, 0.1 + b * 0.42);
        c.restore();
        c.beginPath();
        c.ellipse(0, my_ + 0.02, a, b, 0, 0, TAU);
        pen("", Lf, IK);
      };
    if (o.brd === "stache") blob([-0.5, 0.58, -0.3, 0.38, 0, 0.44, 0.3, 0.38, 0.5, 0.58, 0.2, 0.54, 0, 0.56, -0.2, 0.54], o.old ? "#f2eff5" : hc, L);
    if (o.brd === "goat") blob([-0.18, 0.9, 0.18, 0.9, 0.12, 1.34, 0, 1.5, -0.12, 1.34], hc, L);
    if (m === "smile") LN([-0.42, my_ - 0.06, 0, my_ + 0.24, 0.42, my_ - 0.06], Lf * 2, ML);
    if (m === "flat") LN([-0.34, my_ + 0.03, 0.34, my_ + 0.03], Lf * 2, ML, 0);
    if (m === "frown") LN([-0.38, my_ + 0.16, 0, my_ - 0.14, 0.38, my_ + 0.16], Lf * 2, ML);
    if (m === "wob") LN([-0.42, my_ + 0.06, -0.2, my_ - 0.08, 0, my_ + 0.1, 0.2, my_ - 0.08, 0.42, my_ + 0.06], Lf * 2, ML);
    if (m === "oh") hole(0.17, 0.12 + op * 0.16, 0);
    if (m === "open") hole(0.44, 0.1 + op * 0.36);
    if (m === "grin" || m === "teeth") {
      c.beginPath();
      if (m === "grin") {
        c.moveTo(-0.52, my_ - 0.14);
        c.quadraticCurveTo(0, my_ + 0.02, 0.52, my_ - 0.14);
        c.quadraticCurveTo(0.36, my_ + 0.36, 0, my_ + 0.36);
        c.quadraticCurveTo(-0.36, my_ + 0.36, -0.52, my_ - 0.14);
      } else c.roundRect ? c.roundRect(-0.46, my_ - 0.16, 0.92, 0.38, 0.14) : c.rect(-0.46, my_ - 0.16, 0.92, 0.38);
      c.closePath();
      pen("#fffaf2", Lf * 1.3, IK);
      if (m === "teeth") LN([-0.44, my_ + 0.03, 0.44, my_ + 0.03], Lf * 0.7, "#c9b9aa", 0);
    }
    if (m === "chew" || m === "puff") {
      [-1, 1].forEach((d) => E(d * 0.62, my_ - 0.04, 0.36 + op * 0.12, 0.32 + op * 0.1, m === "puff" ? mix(sk, "#d9705a", 0.2) : sk, L));
      LN([-0.2, my_ + 0.04, 0, my_ - 0.05, 0.2, my_ + 0.04], Lf * 2, IK);
    }
    // hats
    if (o.hr === "cap" || o.hr === "cop") {
      const h = o.hat || RED;
      c.beginPath();
      c.moveTo(-1.02, -0.46);
      c.bezierCurveTo(-1.1, -1.62, 1.1, -1.62, 1.02, -0.46);
      c.quadraticCurveTo(0, -0.74, -1.02, -0.46);
      P(h);
      if (o.hr === "cop") {
        c.beginPath();
        c.moveTo(-1.3, -1.12);
        c.quadraticCurveTo(0, -1.96, 1.3, -1.12);
        c.quadraticCurveTo(1.1, -0.86, 0.98, -0.84);
        c.quadraticCurveTo(0, -1.1, -0.98, -0.84);
        c.quadraticCurveTo(-1.1, -0.86, -1.3, -1.12);
        P(h);
        star(0, -1.24, 0.24, GLD, 0, 1 / r);
      }
      c.beginPath();
      c.moveTo(-0.98, -0.5);
      c.quadraticCurveTo(0, -0.92, 0.98, -0.5);
      c.quadraticCurveTo(0.7, -0.26, 0, -0.36);
      c.quadraticCurveTo(-0.7, -0.26, -0.98, -0.5);
      P(o.hr === "cop" ? NK : dk(h, 0.3));
      if (o.let) {
        c.font = tf(0.56);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = o.lc || "#fff";
        c.fillText(o.let, 0, -1.02);
      }
    }
    if (o.hr === "helm") shell(0);
    if (o.hr === "shako") {
      line([0, -1.9, 0.05, -2.4, 0.2, -2.7], 0.42, o.pl || "#fff", L * 1.8, 1);
      c.beginPath();
      c.moveTo(-0.96, -0.56);
      c.lineTo(-0.86, -1.95);
      c.lineTo(0.86, -1.95);
      c.lineTo(0.96, -0.56);
      c.closePath();
      P(o.hat || RED);
      star(0, -1.24, 0.32, GLD, 0, 1 / r);
      c.beginPath();
      c.roundRect ? c.roundRect(-1.12, -0.74, 2.24, 0.3, 0.14) : c.rect(-1.12, -0.74, 2.24, 0.3);
      P(NK);
    }
    if (o.hr === "bean") {
      c.beginPath();
      c.moveTo(-1, -0.4);
      c.bezierCurveTo(-1.06, -1.6, 1.06, -1.6, 1, -0.4);
      c.closePath();
      P(o.hat || RED);
      c.beginPath();
      c.roundRect ? c.roundRect(-1.08, -0.68, 2.16, 0.4, 0.18) : c.rect(-1.08, -0.68, 2.16, 0.4);
      P(lt(o.hat || RED, 0.35));
      E(0, -1.4, 0.24, 0.24, lt(o.hat || RED, 0.5), L);
    }
    if (o.sweat)
      [
        [-1.16, -0.5],
        [1.2, -0.62],
        [1.06, -1.02],
      ]
        .slice(0, Math.ceil(o.sweat * 3))
        .forEach(([a, b]) => {
          c.beginPath();
          c.moveTo(a, b - 0.26);
          c.quadraticCurveTo(a + 0.2, b + 0.06, a, b + 0.1);
          c.quadraticCurveTo(a - 0.2, b + 0.06, a, b - 0.26);
          P("#5fd0ff", L * 0.8);
        });
    c.restore();
  }
  /* A whole cartoon person, 100 units tall, feet at (x, y), more than a third of it head.
     o: f (the face), hands [[x,y],[x,y]], feet, run (a phase), sh shirt, top[tee,jersey,jacket,cop,bare,suit,gown], pt, num, let, w, q squash, lean, flip, back, held(H), rot */
  function tguy(x, y, h, o = {}) {
    const s = h / 100,
      f = o.f || {},
      sk = f.sk || SKN[1],
      sh = o.sh || RED,
      pt = o.pt || "#2c4a9e",
      w = 17 * (o.w || 1),
      L = LWT() / s,
      a = o.run,
      S1 = a == null ? 0 : Math.sin(a),
      F =
        o.feet ||
        (a == null
          ? [
              [-9, -2],
              [9, -2],
            ]
          : [
              [S1 * 17, -3 - Math.max(0, Math.cos(a)) * 11],
              [-S1 * 17, -3 - Math.max(0, -Math.cos(a)) * 11],
            ]),
      H =
        o.hands ||
        (a == null
          ? [
              [-w - 9, -34],
              [w + 9, -34],
            ]
          : [
              [-w - 3 - S1 * 9, -44 - S1 * 7],
              [w + 3 - S1 * 9, -44 + S1 * 7],
            ]),
      q = o.q || 0,
      bob = a == null ? 0 : -Math.abs(Math.cos(a)) * 4,
      hr = 19 * (o.hd || 1);
    c.save();
    c.translate(x, y);
    if (!o.ns) oval(0, 0, (w + 8) * s, 4.5 * s, "rgba(20,10,40,.28)", 0);
    if (o.rot) c.rotate(o.rot);
    c.scale(s * (o.flip ? -1 : 1) * (1 + q), s * (1 - q));
    if (!o.nolegs)
      F.forEach((p, i) => {
        const hx = (i ? 1 : -1) * w * 0.46;
        line([hx, -25 + bob, (hx + p[0]) / 2 + 2, (-25 + p[1]) / 2, p[0], p[1] - 3], 9.5, pt, L * 1.9, 1);
        blob([p[0] - 6, p[1] - 6, p[0] + 3, p[1] - 6, p[0] + 11, p[1] - 1, p[0] + 11, p[1] + 3, p[0] - 7, p[1] + 3], o.shoe || "#fff", L);
      });
    c.translate(0, bob);
    if (o.lean) c.rotate(o.lean);
    const arm = (i) => {
      const d = i ? 1 : -1,
        sx = d * w * 0.8,
        [X, Y] = H[i],
        ex = (sx + X) / 2 + d * (o.eb == null ? 6 : o.eb),
        ey = (-54 + Y) / 2 + 5,
        long = /hoodie|band|zebra/.test(o.top) || o.top === "jacket" || o.top === "cop" || o.top === "suit" || o.top === "gown",
        sl = o.top === "bare" ? sk : o.sl || sh;
      line([sx, -53, ex, ey, X, Y], 7.6, long ? sl : sk, L * 1.9, 1);
      if (!long && o.top !== "bare") line([sx, -53, (sx + ex) / 2 + d * 0.8, (-53 + ey) / 2 + 0.6], 10, sl, L * 1.6);
      oval(X, Y, 6, 6, o.gl || sk, 0);
      c.beginPath();
      c.arc(X, Y, 6, 0, TAU);
      pen(o.gl || sk, L, NK);
    };
    if (o.behind) o.behind(H);
    if (o.armb) (arm(0), arm(1));
    // the body: a bean
    c.beginPath();
    c.moveTo(-w * 0.72, -60);
    c.quadraticCurveTo(0, -66, w * 0.72, -60);
    c.bezierCurveTo(w * 1.25, -50, w * 1.3, -26, w * 0.7, -21);
    c.quadraticCurveTo(0, -17, -w * 0.7, -21);
    c.bezierCurveTo(-w * 1.3, -26, -w * 1.25, -50, -w * 0.72, -60);
    c.closePath();
    pen(o.top === "bare" ? sk : sh, L, NK);
    c.save();
    c.clip();
    c.fillStyle = "rgba(20,10,50,.2)";
    c.beginPath();
    c.ellipse(w * 1.15, -36, w * 0.62, 34, 0, 0, TAU);
    c.fill();
    if (!o.nolegs && o.top !== "gown") {
      c.fillStyle = pt;
      c.fillRect(-60, -27, 120, 20);
      line([-60, -27, 60, -27], L * 0.9, NK);
    }
    if (o.top === "zebra") for (let i = -3; i < 4; i++) line([i * w * 0.36, -70, i * w * 0.36, -10], w * 0.17, NK);
    if (o.top === "band") (line([-w, -62, w, -24], 5, "#fff", L * 1.6), line([w, -62, -w, -24], 5, "#fff", L * 1.6));
    if (o.top === "hoodie" && !o.bk)
      (line([-6, -62, 0, -52, 6, -62], 2.4, NK, 0, 1), line([-2, -53, -2, -42], 1.8, "#fff"), line([2, -53, 2, -42], 1.8, "#fff"));
    if (o.top === "jacket" && !o.bk) {
      line([0, -70, 0, -10], L, NK);
      box(-60, -29, 120, 6, o.sl || CRM, L * 0.8);
    }
    if (o.top === "suit")
      (poly([-7, -66, 7, -66, 0, -38], "#fff", L * 0.8), poly([-2.4, -60, 2.4, -60, 3, -42, 0, -37, -3, -42], o.tie || RED, L * 0.7));
    if (o.top === "cop") (line([0, -66, 0, -18], L * 0.7, NK), star(w * 0.42, -50, 5, GLD, 0, 1 / s));
    if (o.top === "bare")
      (line([-w * 0.6, -48, -w * 0.2, -45], L * 0.8, dk(sk, 0.4)),
        line([w * 0.6, -48, w * 0.2, -45], L * 0.8, dk(sk, 0.4)),
        oval(0, -30, 1.3, 1.6, dk(sk, 0.5), 0));
    c.restore();
    if (o.num != null || o.let) {
      c.font = tf(o.let && o.let.length > 2 ? 34 / o.let.length + 1.5 : o.let && o.top === "jacket" ? 17 : 21);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = L * 1.3;
      c.strokeStyle = inky(o.nc || "") ? "#fff" : NK;
      const X = o.top === "jacket" ? -w * 0.52 : 0;
      c.strokeText(String(o.let || o.num), X, -43);
      c.fillStyle = o.nc || "#fff";
      c.fillText(String(o.let || o.num), X, -43);
    }
    if (o.body) o.body(w);
    if (!o.nohead) tface((o.hx || 0) * 1, -76 - (hr - 19) * 0.6 + (o.hy || 0), hr, { ...f, k: s, rot: f.rot || o.tilt });
    if (!o.armb) (arm(0), arm(1));
    if (o.held) o.held(H);
    c.restore();
  }
  // a man from the roster as a cartoon
  const HR2 = ["fade", "afro", "locs", "flat", "braids", "short"],
    tman = (p, o = {}) => ({ sk: skn(p), hr: HR2[(p.i || 0) % 6], brd: ["", "", "full", "goat"][(p.i || 0) % 4], ...o });
  const tnum = (p) => 1 + Math.floor(hsh(p.i || 7, 41) * 98);
  // a scene in this style: words pop on top, and the pen knows its size
  const toon = (k, m, M, camp) => {
    const d = M.draw;
    M.draw = function (S) {
      tu = S.u;
      d.call(this, S);
      pops(S);
    };
    M.toon = 1;
    if (camp) M.isC = 1;
    scn(k, m, M, camp);
  };
  const key4 = (S, k, dn) => {
    const v = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1], a: [0, -1], d: [0, 1], w: [1, -1], s: [1, 1] }[k];
    if (!v) return 0;
    if (dn) S.kd[v[0]] = v[1];
    else if (S.kd[v[0]] === v[1]) S.kd[v[0]] = 0;
    return 1;
  };

  // ---- the goat has a jacket, a hat and a story
  const COPQ = [
    ["Name?", "Billy."],
    ["Major?", "Agriculture."],
    ["What position?", "Nose guard."],
    ["Why the beard?", "Playoffs."],
    ["Did he eat my pen?", "He is bulking."],
    ["He got a student ID?", "He ate it."],
    ["Why is he staring?", "Tape study."],
    ["What did he bench?", "The bench."],
    ["Smells like a barn.", "Two-a-days."],
    ["What size shoe?", "All four?"],
  ];
  toon(
    "goat",
    {
      n: "The new transfer",
      go: "Tap what is about to slip. Freeze if he looks",
      on: (x) => (x.riv ? 1.9 : 1.25),
      how: "He is a goat. Tap whatever is about to give him away, but hands off when the officer looks up.",
      win: { mo: 14, fans: 2 },
      ok: { mo: 8 },
      tx: [
        "The goat got a citation for the jacket. It ate the citation.",
        "He let you go, mostly because the goat had started on his hat.",
        "The goat is on campus, enrolled, and undecided.",
        "The officer asked him for an autograph. The goat ate the pen. The student section lost its mind.",
      ],
    },
    {
      init(S) {
        S.T = 18;
        S.sus = 0;
        S.ur = [null, null, null];
        S.nx = 0.7;
        S.n = 0;
        S.ph = "write";
        S.p0 = S.t;
        S.pd = 1.3;
        S.q_ = -1;
        S.od_ = Math.floor(hsh(S.seed, 1) * COPQ.length);
        S.fixed = -9;
      },
      spots(S) {
        const g = this.gp(S);
        return [
          [g.x, g.y - 262 * S.u],
          [g.x - 6 * S.u, g.y - 168 * S.u],
          [g.x + 88 * S.u, g.y - 76 * S.u],
        ];
      },
      gp: (S) => ({ x: S.W / 2 + Math.min(46 * S.u, S.W * 0.12), y: S.H * 0.86 }),
      step(S, dt) {
        const t = S.t - S.p0;
        if (S.q != null) return;
        if (S.ph === "write" && t > S.pd) ((S.ph = "tell"), (S.p0 = S.t), (S.pd = lv(S, 0.42, 0.32, 0.27)));
        else if (S.ph === "tell" && t > S.pd) {
          S.ph = "look";
          S.p0 = S.t;
          S.pd = 0.62 + hsh(S.seed, S.q_ + 30) * 0.42;
          S.q_++;
        } else if (S.ph === "look" && t > S.pd)
          ((S.ph = "write"), (S.p0 = S.t), (S.pd = lv(S, 1.5, 1.15, 0.95) * (0.8 + hsh(S.seed, S.q_ + 60) * 0.5)));
        S.nx -= dt;
        if (S.nx <= 0 && S.t < S.T - 1.6) {
          const fr = [0, 1, 2].filter((i) => !S.ur[i]);
          if (fr.length) {
            const i = fr[Math.floor(hsh(S.seed, S.n + 9) * fr.length)];
            S.ur[i] = { b: S.t, f: lv(S, 2.6, 2.05, 1.9) / deep(S) };
            S.n++;
          }
          S.nx = lv(S, 1.25, 0.92, 0.84) / deep(S);
        }
        S.ur.forEach((g, i) => {
          if (!g || S.t - g.b < g.f) return;
          S.ur[i] = null;
          S.sus += 0.17;
          S.oops = { i, t: S.ct };
          const [x, y] = this.spots(S)[i];
          pop(S, ["Horns!", "Baaaa", "Wag wag wag"][i], x, y - 30 * S.u, 0, 1.15);
          sfx("groan");
        });
        S.sus = Math.max(0, S.sus - dt * 0.004);
        S.hint = S.ph === "look" ? "Act natural" : "";
        if (S.sus >= 0.99) end(S, 0.12, ["The goat got a ticket", "", "", ""]);
        else if (S.t > S.T) end(S, 1 - S.sus * 0.98, ["The goat got a ticket", "He has questions", "Welcome to campus", "He wants an autograph"]);
      },
      bar: (S) => ["Officer is suspicious", S.sus],
      go(S, i) {
        if (S.q != null || S.t < (S.lk || 0)) return;
        S.lk = S.t + 0.16;
        const [x, y] = this.spots(S)[i];
        S.hd_ = { i, t: S.ct };
        if (S.ph === "look" && S.t - S.p0 > 0.13) {
          S.sus += 0.14;
          S.lk = S.t + 0.3;
          pop(S, "He saw that", x, y - 40 * S.u, 0);
          return sfx("cut");
        }
        if (S.ur[i]) {
          S.ur[i] = null;
          pop(S, ["Hat on", "Hush", "Sit"][i], x, y - 40 * S.u, 1, 0.8);
          sfx("tick");
        } else {
          S.sus += 0.035;
          pop(S, "He bit you", x, y - 40 * S.u, 0, 0.7);
          sfx("cut");
        }
      },
      tap(S, X, Y) {
        let b = -1,
          d = 88 * S.u;
        this.spots(S).forEach(([x, y], i) => {
          const q = Math.hypot(X - x, Y - y);
          if (q < d) ((d = q), (b = i));
        });
        if (b >= 0) this.go(S, b);
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          X = W / 2;
        flat(S, "gate", () => {
          sky(H * 0.5);
          cloud(W * 0.2, H * 0.1, 0.8 * u);
          cloud(W * 0.82, H * 0.17, 1 * u);
          bush(H * 0.47, W, 60 * u, "#1fa85a", 4);
          // brick gate
          [-1, 1].forEach((d) => {
            const x = X + d * Math.min(W * 0.44, 250 * u);
            box(x - 38 * u, H * 0.08, 76 * u, H * 0.46, "#e2603a", 3.4 * u);
            for (let j = 0; j < 14; j++) line([x - 36 * u, H * 0.1 + j * 26 * u, x + 36 * u, H * 0.1 + j * 26 * u], 2 * u, "#a93b1d");
            box(x - 46 * u, H * 0.06, 92 * u, 20 * u, "#ffe2a8", 3.4 * u, 4);
          });
          c.fillStyle = "#4fd06a";
          c.fillRect(0, H * 0.47, W, H);
          c.fillStyle = "#36b957";
          for (let i = 0; i < 9; i++) oval(hsh(i, 1) * W, H * (0.5 + hsh(i, 2) * 0.45), 60 * u, 12 * u, "#3bc05c", 0);
          poly([X - 120 * u, H * 0.47, X + 120 * u, H * 0.47, X + 330 * u, H, X - 330 * u, H], "#ffd98f", 3.4 * u);
          line([0, H * 0.47, X - 120 * u, H * 0.47], 3.4 * u, NK);
          line([X + 120 * u, H * 0.47, W, H * 0.47], 3.4 * u, NK);
        });
        // the officer
        const lookin = S.ph === "look",
          tell = S.ph === "tell",
          cx = Math.max(70 * u, X - 135 * u),
          mad = S.sus > 0.55;
        tguy(cx, H * 0.72, 300 * u, {
          top: "cop",
          sh: "#2d58d6",
          sl: "#2d58d6",
          pt: "#1d2f7c",
          w: 1.35,
          lean: lookin ? 0.1 : 0,
          f: {
            sk: SKN[6],
            hr: "cop",
            hat: "#1d2f7c",
            brd: "stache",
            hc: "#7a4a2a",
            look: lookin ? [1, -0.2] : tell ? [0.4, 0.3] : [0.2, 1],
            lid: lookin ? 0 : tell ? 0.2 : 0.45,
            eye: lookin ? "wide" : 0,
            br: lookin ? (mad ? 1 : 0.4) : 0,
            mo: lookin ? (mad ? "teeth" : "flat") : "smile",
          },
          hands: [
            [-6, -34],
            [16, -36 + (S.ph === "write" && !S.calm ? Math.sin(S.ct * 24) * 1.5 : 0)],
          ],
          held: (h) => {
            box(-19, -48, 24, 30, "#c98a3c", LWT() / (3 * u), 2);
            box(-16.5, -44, 19, 24, "#fff", LWT() / (4 * u), 1);
            [0, 1, 2, 3].forEach((i) => line([-13, -39 + i * 5, -2, -39 + i * 5], 1.2, "#8a86a8"));
            line([h[1][0] + 1, h[1][1] + 1, h[1][0] - 8, h[1][1] + 6], 2.4, GLD, 1.4);
          },
        });
        // the goat, upright, in a letterman jacket
        const g = this.gp(S),
          sh = (i) => (S.ur[i] ? (S.t - S.ur[i].b) / S.ur[i].f : 0),
          o0 = S.oops && S.ct - S.oops.t < 0.7 ? S.oops.i : -1,
          j = (k) => (S.calm ? 0 : Math.sin(S.ct * 40) * k),
          FUR = "#fbf4e4",
          G_ = "#d9cbb0",
          ht = sh(0),
          mt = o0 === 1 ? 1.2 : sh(1),
          tt = o0 === 2 ? 1.2 : sh(2);
        c.save();
        c.translate(g.x, g.y);
        c.scale(u, u);
        const L = 3.6;
        oval(4, 0, 84, 13, "rgba(20,10,40,.28)", 0);
        // tail first, it lives in the back
        const w = Math.sin(S.ct * (6 + tt * 30)) * (0.2 + tt * 0.9);
        put(66, -72, 1 + tt * 0.35, 0.5 + (S.calm ? tt * 0.3 : w), () => blob([-6, 6, 6, 8, 28, -10, 40, -34, 22, -30, 6, -20], FUR, L));
        [-24, 24].forEach(
          (x) => (line([x, -34, x + 2, -8], 20, "#2c4a9e", L * 2), blob([x - 13, -10, x + 13, -10, x + 16, 4, x - 14, 4], "#4a3b34", L)),
        );
        blob([-52, -140, 0, -154, 52, -140, 70, -78, 50, -28, -50, -28, -70, -78], A, L);
        line([0, -146, 0, -34], 3, NK);
        [-1, 1].forEach((d) => {
          line([d * 46, -124, d * 78, -92, d * 60, -58], 25, CRM, L * 2, 1);
          blob([d * 60 - 13, -62, d * 60 + 13, -62, d * 60 + 11, -38, d * 60 - 11, -38], "#4a3b34", L);
        });
        slab(T[S.me].n[0], -27, -108, 36, B, NK);
        box(-54, -40, 108, 13, CRM, L, 4);
        // head: long, pleased with itself
        c.translate(j(mt > 0.6 ? 2 : 0), -168);
        [-1, 1].forEach((d) => blob([d * 40, -44, d * 84, -40 + ht * 6, d * 92, -20, d * 60, -14, d * 38, -22], G_, L));
        // horns push the hat up
        const up = o0 === 0 ? 60 : ht * 42;
        [-1, 1].forEach((d) =>
          line([d * 20, -72, d * (28 + up * 0.1), -86 - up * 0.65, d * (44 + up * 0.25), -92 - up * 0.9], 15, "#c9a46a", L * 2, 1),
        );
        blob([-44, -84, 0, -96, 44, -84, 50, -30, 34, 22, 0, 40, -34, 22, -50, -30], FUR, L);
        // beard
        blob([-16, 26, 16, 26, 10, 52, 0, 66, -10, 52], "#fff", L);
        // glasses that fool nobody
        [-1, 1].forEach((d) => {
          oval(d * 23, -42, 20, 21, "#fff", L);
          box(d * 23 - 5 + (lookin ? -9 : 0), -46, 12, 7, NK, 0, 3);
          line([d * 8, -72 - mt * 5, d * 38, -76 + mt * 8], 6, "#8a6a44");
        });
        line([-4, -44, 4, -44], 4, NK);
        // snout and whatever is building up in it
        const ck = 1 + mt * 0.42;
        if (mt > 0.02 && o0 !== 1) [-1, 1].forEach((d) => oval(d * 27, 4, 15 * ck, 14 * ck, mix(FUR, "#ff7a6a", Math.min(1, mt) * 0.7), L));
        oval(0, 2, 30, 23, "#ffd9c4", L);
        [-9, 9].forEach((q) => oval(q, -5, 3.4, 4.6, NK, 0));
        if (o0 === 1) (oval(0, 16, 17, 20, "#3d1f1a", L), oval(0, 26, 11, 8, "#c07a68", 0), box(-10, -3, 20, 8, "#fff", 2, 2));
        else line([-12, 11, 0, 15 + (S.calm ? 0 : Math.sin(S.ct * 9) * 2), 12, 11], 3.6, NK, 0, 1);
        // the hat
        put(0, -84 - up, 1, (o0 === 0 ? 0.5 : ht * 0.24) + (ht > 0.55 ? j(0.05) : 0), () => {
          blob([-46, 8, -42, -32, 0, -48, 42, -32, 46, 8, 0, 0], B === "#ece4d2" ? RED : B, L);
          blob([-54, 8, -20, -2, 34, 0, 62, 12, 20, 16, -30, 16], dk(B === "#ece4d2" ? RED : B, 0.3), L);
        });
        c.restore();
        // your hand, when it is in there
        if (S.hd_ && S.ct - S.hd_.t < 0.24) {
          const [x, y] = this.spots(S)[S.hd_.i],
            k = Math.sin(((S.ct - S.hd_.t) / 0.24) * Math.PI);
          line(
            [W + 30, H + 20, x + 70 * u + (1 - k) * 100 * u, y + 90 * u + (1 - k) * 80 * u, x + (1 - k) * 90 * u, y + (1 - k) * 60 * u],
            26 * u,
            SKN[2],
            7 * u,
            1,
          );
          oval(x + (1 - k) * 90 * u, y + (1 - k) * 60 * u, 23 * u, 21 * u, SKN[2], 3.4 * u);
        }
        // a ring closes around anything about to go off
        this.spots(S).forEach(([x, y], i) => {
          const e = sh(i);
          if (!e || S.q != null) return;
          c.beginPath();
          c.arc(x, y, 50 * u, -Math.PI / 2, -Math.PI / 2 + TAU * e);
          c.lineWidth = 13 * u;
          c.strokeStyle = NK;
          c.stroke();
          c.lineWidth = 7 * u;
          c.strokeStyle = e > 0.62 ? RED : GLD;
          c.stroke();
        });
        // the interview
        if (S.q_ >= 0 && S.q == null) {
          const Q = COPQ[(S.od_ + S.q_) % COPQ.length];
          if (lookin) bub(Q[0], Math.max(cx, 100 * u), H * 0.2, 210 * u, 24 * u, cx + 8 * u, H * 0.29);
          else bub(Q[1], Math.min(W - 86 * u, X + 118 * u), H * 0.2, 190 * u, 22 * u, Math.min(W - 20 * u, X + 215 * u), H * 0.34, GLD);
        }
        if (lookin) slab("!", cx + 58 * u, H * 0.31, 54 * u, RED, "#fff");
      },
      bot(S, p) {
        if (S.t < (S.bz || 0)) return;
        if (S.ph !== "write" && !(S.ph === "tell" && S.t - S.p0 < p.rt * 0.5)) {
          // now and then a hand goes in at the wrong time
          if (S.ph === "look" && S.bw !== S.q_) {
            S.bw = S.q_;
            if (slip(S, "l" + S.q_, p.er * 1.6)) {
              const [x, y] = this.spots(S)[1];
              return { x, y, k: "2" };
            }
          }
          return;
        }
        if (S.ph === "write" && S.t - S.p0 < p.rt) return;
        const i = S.ur
          .map((g, i) => [g, i])
          .filter((a) => a[0] && S.t - a[0].b > p.rt * 1.5)
          .sort((a, b) => a[0].b - b[0].b)[0];
        if (!i) return;
        S.bz = S.t + p.rt * 1.15 + Math.abs(nz(S, "g" + S.n + i[1], p.sd * 4));
        const [x, y] = this.spots(S)[i[1]];
        return { x, y, k: String(i[1] + 1) };
      },
    },
  );

  // ---- three hundred and thirty pounds of asleep
  toon(
    "snor",
    {
      n: "Wake the big man",
      go: "Drag the feather to his nose",
      on: () => 1.2,
      how: "Drag the feather up to his nose and keep it tickling. When a fist comes up, get out of there.",
      pc: "Hold up to bring the feather to his nose and keep it tickling. When a fist comes up, hold down and get out of there.",
      pcgo: "Hold up to tickle, down to hide",
      win: { f: [["ry", 3, "h"]], room: 2 },
      ok: { f: [["ry", 2, "h"]] },
      tx: [
        "{ol} slept through the bus, the alarm and you. The left side of the line is a pillow.",
        "He woke up, ate your alarm clock and went back down.",
        "{ol} is up. He thinks it is Tuesday, but he is up.",
        "One sneeze took the door off and {ol} is wide awake. He would like to hit somebody.",
      ],
    },
    {
      init(S) {
        S.m = guyAt([4], G.w % 3);
        S.T = lv(S, 21, 19, 18);
        S.wk_ = 0;
        S.y = S.ty = 0.92;
        S.f = null;
        S.nf = 2.6;
        S.n = 0;
        S.ow = -9;
        S.kd = [0, 0];
        S.in_ = 0;
      },
      br: (S) => Math.sin(S.t * 1.75 - 0.6),
      nose(S) {
        return [S.W / 2, S.H * 0.415 - this.br(S) * 19 * S.u];
      },
      tip: (S) => S.y * S.H,
      step(S, dt) {
        if (S.q != null) return;
        S.rmp = S.kd[1] ? Math.min(1, (S.rmp || 0) + dt * 5) : 0;
        if (S.kd[1]) S.ty = cl(S.ty + S.kd[1] * dt * (0.12 + S.rmp * 0.62), 0.3, 0.95);
        const v = dt * 1.75;
        S.y += cl(S.ty - S.y, -v, v);
        const d = (this.tip(S) - this.nose(S)[1]) / S.u,
          hurt = S.t - S.ow < 0.9;
        // the tickle zone sits just under his nose and breathes with him
        const w = lv(S, 34, 25, 21) * (S.kz ? 1.5 : 1);
        S.in_ = !hurt && d > 6 && d < 6 + w * 2 ? 1 : 0;
        if (S.in_) S.wk_ += dt / (lv(S, 5.6, 6.7, 7.4) * (1 + S.dep * 0.1));
        else S.wk_ = Math.max(0, S.wk_ - dt * 0.022);
        if (!hurt && d <= 6 && !S.f) {
          S.f = { t: S.t, d: lv(S, 0.62, 0.48, 0.42), s: S.n % 2 ? 1 : -1 };
          S.n++;
          pop(S, "Up his nose", S.W / 2, S.H * 0.22, 0, 0.8);
        }
        S.nf -= dt;
        if (S.nf <= 0 && !S.f) {
          S.f = { t: S.t, d: (lv(S, 0.95, 0.72, 0.65) * (S.kz ? 1.55 : 1)) / deep(S), s: hsh(S.seed, S.n) < 0.5 ? -1 : 1 };
          S.n++;
        }
        if (S.f && S.t - S.f.t > S.f.d && !S.f.h) {
          S.f.h = S.t;
          if (d < 118) {
            S.ow = S.t;
            S.wk_ = Math.max(0, S.wk_ - 0.13);
            S.shake = 0.3;
            pop(S, ["Bonk", "Right in the feather", "He is still asleep"][S.n % 3], S.W / 2, S.H * 0.55, 0, 1.2);
            sfx("hit");
          } else {
            pop(S, "Whiff", S.W / 2, S.H * 0.55, 1, 0.9);
            sfx("cut");
          }
        }
        if (S.f && S.f.h && S.t - S.f.h > 0.3) {
          S.f = null;
          S.nf = lv(S, 2.6, 2, 1.7) * (0.6 + hsh(S.seed, S.n + 40) * 0.9);
        }
        S.hint = S.f && !S.f.h ? "Fist" : S.in_ ? "He is twitching" : "";
        if (S.wk_ >= 1) end(S, 0.72 + 0.28 * cl(((S.T - S.t) / S.T) * 2.4, 0, 1), ["", "", "He is up", "He sneezed the door off"]);
        else if (S.t > S.T) end(S, S.wk_ * 0.58, ["Still snoring", "He rolled over", "", ""]);
      },
      bar: (S) => ["Waking up", S.wk_],
      tap(S, X, Y) {
        S.kz = 0;
        S.ty = cl((Y - (S.keys ? 0 : 78 * S.u)) / S.H, 0.3, 0.95);
      },
      drag(S, X, Y) {
        this.tap(S, X, Y);
      },
      up(S) {
        S.ty = 0.92;
      },
      key(S, k) {
        S.kz = 1;
        key4(S, k, 1);
      },
      keyup(S, k) {
        key4(S, k, 0);
        S.ty = S.y;
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          X = W / 2,
          b = S.q == null || S.q < 0.6 ? this.br(S) : 0,
          [nx, ny] = this.nose(S),
          won = S.q != null && S.q >= 0.6,
          r = 128 * u;
        flat(S, "dorm", () => {
          c.fillStyle = "#4b3fa8";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#5648bd";
          for (let x = 0; x < W; x += 56 * u) c.fillRect(x, 0, 28 * u, H);
          // window, moon, and the alarm clocks that already tried
          box(X + 60 * u, 48 * u, 108 * u, 96 * u, "#101b52", 3.4 * u, 6);
          oval(X + 128 * u, 80 * u, 20 * u, 20 * u, "#fff3b8", 0);
          line([X + 114 * u, 48 * u, X + 114 * u, 130 * u], 3 * u, NK);
          box(X - 178 * u, 50 * u, 112 * u, 38 * u, GLD, 3.4 * u, 4);
          slab("NAP HARD", X - 122 * u, 69 * u, 21 * u, NK, 0);
          c.fillStyle = "#8a4b2a";
          box(-10, H * 0.14, W + 20, H * 0.36, "#b0622f", 3.4 * u, 20 * u);
          box(18 * u, H * 0.17, W - 36 * u, H * 0.3, "#d47c3b", 3 * u, 14 * u);
        });
        // pillow, flattened by his head
        blob(
          [
            X - 205 * u,
            H * 0.42,
            X - 180 * u,
            H * 0.24,
            X,
            H * 0.21 - b * 5 * u,
            X + 180 * u,
            H * 0.24,
            X + 205 * u,
            H * 0.42,
            X + 170 * u,
            H * 0.58,
            X - 170 * u,
            H * 0.58,
          ],
          "#fff",
          3.6 * u,
        );
        const tw = S.in_ && !S.calm ? Math.sin(S.ct * 44) * 3 * u : 0,
          hit = S.t - S.ow < 0.25;
        tface(X + tw, H * 0.36 - b * 16 * u, r, {
          ...tman(S.m, { brd: S.m.i % 2 ? "full" : "goat" }),
          sq: 1,
          sx: 1 + b * 0.035,
          sy: 1 - b * 0.03,
          eye: won ? "wide" : S.in_ && S.wk_ > 0.55 ? 0 : "shut",
          lid: S.wk_ > 0.55 && !won ? 0.86 - S.wk_ * 0.35 : 0,
          br: S.in_ || S.f ? 0.8 : won ? -0.5 : 0,
          mo: won ? "teeth" : S.in_ ? "wob" : "open",
          op: S.in_ ? 0 : 0.25 + (b + 1) * 0.36,
          rot: hit ? 0.08 : 0,
        });
        // Zs, or a bubble
        if (S.q == null && !S.in_) {
          for (let i = 0; i < 3; i++) {
            const t = (S.t * 0.45 + i / 3) % 1;
            c.globalAlpha = 1 - t;
            slab("Z", X + (96 + t * 60 + i * 5) * u, H * 0.3 - t * 130 * u, (24 + t * 30) * u, "#8fe3ff", NK, 0.2);
          }
          c.globalAlpha = 1;
        }
        if (S.in_) {
          const k = 1 + S.wk_ * 0.9;
          [-1, 1].forEach((d) => line([nx + d * 40 * u * k, ny - 8 * u, nx + d * 58 * u * k, ny - 18 * u], 5 * u, "#fff", 5 * u));
        }
        // the blanket mountain
        blob(
          [
            -60,
            H * 1.2,
            -40,
            H * 0.72,
            X - 130 * u,
            H * 0.585 - b * 8 * u,
            X,
            H * 0.56 - b * 13 * u,
            X + 130 * u,
            H * 0.585 - b * 8 * u,
            W + 40,
            H * 0.72,
            W + 60,
            H * 1.2,
          ],
          A,
          3.8 * u,
        );
        for (let i = -2; i < 3; i++) line([X + i * 88 * u, H * (0.63 + Math.abs(i) * 0.02) - b * 9 * u, X + i * 112 * u, H + 10], 9 * u, B);
        // fists the size of hams
        [-1, 1].forEach((d) => {
          const on_ = S.f && S.f.s === d,
            t = on_ ? cl((S.t - S.f.t) / S.f.d, 0, 1) : 0,
            hh = on_ && S.f.h ? cl((S.t - S.f.h) / 0.1, 0, 1) : 0,
            sw = on_ && S.f.h ? 1 - cl((S.t - S.f.h - 0.16) / 0.14, 0, 1) : 0,
            fx = X + d * (150 - (on_ ? t * 8 : 0)) * u - d * hh * sw * 132 * u,
            fy =
              H * 0.6 -
              (on_ ? ease(Math.min(1, t * 2)) * 176 * u : 0) +
              hh * sw * 122 * u +
              (t > 0 && !hh && !S.calm ? Math.sin(S.ct * 50) * 4 * u : 0),
            sk = skn(S.m),
            z = 1 + t * 0.35;
          line([X + d * 190 * u, H * 0.72, X + d * 186 * u, (fy + H * 0.72) / 2, fx, fy + 20 * u], 46 * u, sk, 7 * u, 1);
          put(fx, fy, u * z, 0, () => {
            blob([-38, 30, -42, -10, -24, -34, 18, -34, 40, -14, 38, 28, 0, 40], sk, 3.6);
            [-18, 0, 18].forEach((q) => line([q, -30, q, -6], 3.4, NK));
            line([-d * 34, 6, d * 6, 8], 15, lt(sk, 0.08), 7);
          });
          if (on_ && !S.f.h) slab("!", fx, fy - 74 * u, 56 * u, RED, "#fff");
          if (on_ && S.f.h && sw > 0.2) bang(fx, fy + 6 * u, 74 * u * sw, S.t - S.ow < 0.4 ? RED : "#fff");
        });
        // your feather
        const y = this.tip(S),
          hu = S.t - S.ow < 0.9,
          w_ = S.calm ? 0 : Math.sin(S.ct * (S.in_ ? 34 : 7)) * (S.in_ ? 0.14 : 0.06);
        line([X + 74 * u, H + 40, X + 58 * u, y + 190 * u, X + 10 * u, y + 84 * u], 12 * u, "#a5672f", 7 * u, 1);
        put(X + 8 * u, y + 84 * u, u, (hu ? 1.6 : -0.08) + w_, () => {
          blob([-3, 4, -26, -34, -16, -72, 2, -86, 18, -66, 20, -26], hu ? "#ff9ec4" : "#ff5fa8", 3.6);
          line([0, 4, 0, -40, 2, -76], 4, "#fff", 0, 1);
          [-1, 1].forEach((d) => [18, 36, 52].forEach((q) => line([0, -q, d * 13, -q - 10], 2.6, "#d42d7d")));
        });
        if (hu) dizzy(S, X + 46 * u, y + 60 * u, 44 * u);
        const gx = X + 60 * u,
          gy = Math.min(H - 14 * u, y + 196 * u);
        oval(gx, gy, 27 * u, 24 * u, SKN[2], 3.6 * u);
        [-12, 0, 12].forEach((q) => line([gx + q * u - 6 * u, gy - 18 * u, gx + q * u - 9 * u, gy - 2 * u], 3 * u, NK));
      },
      bot(S, p) {
        if (S.t < (S.bz || p.rt)) return;
        S.bz = S.t + 0.05;
        const id = "f" + S.n,
          run = S.f && !S.f.h && S.t - S.f.t > p.rt * 1.25 + Math.abs(nz(S, id, p.sd * 3)) && !slip(S, id, p.er * 1.2);
        if (run) S.br_ = S.t + 0.35 + p.rt;
        const safe = S.t < (S.br_ || 0),
          nz1 = nz(S, "n" + Math.floor(S.t * 1.4), p.sd * 300) * S.u,
          y = safe ? S.H * 0.92 : this.nose(S)[1] + (30 * S.u + nz1),
          d = y - S.y * S.H;
        return { x: S.W / 2, y: y + (S.keys ? 0 : 78 * S.u), hold: 1, kh: Math.abs(d) < 9 * S.u ? "" : d < 0 ? "ArrowUp" : "ArrowDown" };
      },
    },
  );

  // ---- twelve feet of sandwich, eleven hungry men
  toon(
    "sub",
    {
      n: "Twelve-foot sub",
      go: "Drag the sandwich off the mouths",
      on: () => 1.2,
      how: "Drag the sandwich out from over every open mouth. Watch both ends.",
      pc: "Hold left or right to keep the sandwich away from every open mouth. Watch both ends.",
      pcgo: "Left and right, away from the mouths",
      win: { room: 4, f: [["ry", 2, "h"]] },
      ok: { room: 2 },
      tx: [
        "You delivered a toothpick and an olive. The team thanked the olive.",
        "About half a sandwich made it. The half with the lettuce.",
        "Most of a sandwich reached the meal room. That is a school record.",
        "All twelve feet, not one bite. {ol} cried, then ate four feet of it.",
      ],
    },
    {
      init(S) {
        S.p = S.to = 0;
        S.kd = 0;
        S.n = 0;
        S.all = 13;
        S.nx = 0.9;
        S.b = [];
        S.bt_ = [];
        S.ln = [1, 1];
      },
      hw: (S) => Math.min(S.W * 0.5, 330 * S.u),
      L: 0.4,
      step(S, dt) {
        S.rmp = S.kd ? Math.min(1, (S.rmp || 0) + dt * 5) : 0;
        if (S.kd) S.to = cl(S.p + S.kd * 0.3, -0.58, 0.58);
        const v = (S.kd ? 0.5 + S.rmp * 1.6 : 2.1) * dt,
          o = S.p;
        S.p += cl(S.to - S.p, -v, v);
        S.sw = ((S.p - o) / Math.max(dt, 0.001)) * 0.06 * 0.2 + (S.sw || 0) * 0.8;
        S.nx -= dt;
        if (S.q == null && S.nx <= 0 && S.n < S.all) {
          const h = (k) => hsh(S.seed + S.n * 3, k),
            two = S.n > 2 && h(1) < lv(S, 0.25, 0.5, 0.65),
            C = [-0.86, -0.3, 0.3, 0.86];
          let set;
          if (two)
            set = [
              [1, 3],
              [0, 2],
              [0, 3],
            ][Math.floor(h(2) * 3)];
          else {
            // mostly where the sandwich is
            const a = [0, 1, 2, 3].filter((i) => Math.abs(C[i] - S.p) < this.L + 0.05);
            set = [a.length && h(3) < 0.85 ? a[Math.floor(h(4) * a.length)] : Math.floor(h(4) * 4)];
          }
          const f = (lv(S, 1.25, 1.05, 0.9) * (S.keys ? 1.12 : 1)) / deep(S);
          set.forEach((i, j) => S.b.push({ x: C[i], t: S.t, f, n: S.n * 2 + j, m: (S.n * 5 + j * 3) % 7 }));
          S.n++;
          S.nx = f + lv(S, 0.62, 0.46, 0.4);
        }
        S.b.forEach((q) => {
          if (q.d || S.t - q.t < q.f) return;
          q.d = S.t;
          const at = q.x - S.p;
          if (Math.abs(at) < this.L + 0.035) {
            q.hit = 1;
            S.bt_.push({ x: cl(at, -this.L + 0.03, this.L - 0.03), s: q.n });
            puff(S, S.W / 2 + q.x * this.hw(S), S.H * 0.42, 10, "#8be04e", 150, 6, 500);
            pop(
              S,
              ["Chomp", "He got the ham", "That was the good end", "No napkin either", "One foot gone"][q.n % 5],
              S.W / 2 + q.x * this.hw(S),
              S.H * 0.27,
              0,
              1.1,
            );
            S.shake = 0.12;
            sfx("groan");
          } else {
            if (Math.abs(at) < this.L + 0.2) pop(S, "Clack", S.W / 2 + q.x * this.hw(S), S.H * 0.3, 1, 0.8);
            sfx("tick");
          }
        });
        S.b = S.b.filter((q) => !q.d || S.t - q.d < 0.75);
        if (S.q != null) return;
        S.hint = "";
        if (S.n >= S.all && !S.b.length)
          end(S, 1 - S.bt_.length * lv(S, 0.08, 0.1, 0.115), ["One olive left", "Half a sandwich", "Mostly a sandwich", "All twelve feet"]);
      },
      bar: (S) => ["Meal room", S.n / S.all],
      tap(S, X) {
        S.to = cl((X - S.W / 2) / this.hw(S), -0.58, 0.58);
      },
      drag(S, X) {
        this.tap(S, X);
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.kd = -1;
        if (k === "ArrowRight" || k === "d") S.kd = 1;
      },
      keyup(S, k) {
        if ((/Left|^a$/.test(k) && S.kd < 0) || (/Right|^d$/.test(k) && S.kd > 0)) ((S.kd = 0), (S.to = S.p));
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          X = W / 2,
          hw = this.hw(S),
          run = S.calm ? 0 : S.t * 7;
        flat(S, "quad", () => {
          sky(H * 0.42, "#ff9d3a", "#ffd25e");
          oval(X, H * 0.3, 74 * u, 74 * u, "#fff3b8", 0);
          bush(H * 0.42, W, 74 * u, "#17a06a", 9);
          c.fillStyle = "#46cf62";
          c.fillRect(0, H * 0.42, W, H);
          poly([0, H * 0.56, W, H * 0.56, W, H * 0.68, 0, H * 0.68], "#ffdf9c", 3.4 * u);
          for (let i = 0; i < 12; i++) oval(hsh(i, 3) * W, H * (0.72 + hsh(i, 4) * 0.25), 48 * u, 9 * u, "#2fb850", 0);
        });
        // campus going by
        for (let i = 0; i < 4; i++) {
          const g = 330 * u,
            x = ((((i * g - S.t * 60 * u * (S.calm ? 0.3 : 1)) % (4 * g)) + 4 * g) % (4 * g)) - g * 0.6;
          if (x > W + 90 * u) continue;
          line([x, H * 0.56, x, H * 0.36], 8 * u, "#5a4632", 6 * u);
          box(x - 42 * u, H * 0.33, 84 * u, 34 * u, [A, "#fff", GLD, "#5fd0ff"][i], 3.4 * u, 5);
          slab(["LIBRARY", "NO GOATS", "CLASS?", "KEEP LEFT"][i], x, H * 0.33 + 18 * u, 18 * u, i ? NK : B, i ? 0 : NK);
        }
        // two freshmen who drew the short straw
        const sx = X + S.p * hw,
          sy = H * 0.415,
          tilt = cl(S.sw || 0, -0.16, 0.16),
          Lw = this.L * hw;
        [-1, 1].forEach((d) =>
          tguy(sx + d * Lw * 0.62, H * 0.64, 172 * u, {
            top: "tee",
            sh: A,
            let: "FR",
            nc: B,
            run: run + (d > 0 ? 1.6 : 0),
            hands: [
              [-25, -104],
              [25, -104],
            ],
            eb: 7,
            f: {
              sk: SKN[d < 0 ? 1 : 3],
              hr: d < 0 ? "flat" : "braids",
              eye: S.b.some((q) => !q.d) ? "wide" : 0,
              mo: S.b.some((q) => !q.d) ? "wob" : "teeth",
              br: -0.7,
              look: [0, 0.6],
              sweat: 0.7,
            },
          }),
        );
        // the sandwich, with whatever has happened to it
        put(sx, sy - 8 * u, 1, tilt, () => {
          const t = 25 * u;
          const lay = (y, h, col, wob = 0) => {
            c.beginPath();
            c.moveTo(-Lw, y);
            for (let i = 0; i <= 26; i++) c.lineTo(-Lw + (i / 26) * Lw * 2, y - h + (wob ? (i % 2 ? wob : -wob) : 0));
            c.lineTo(Lw, y);
            for (let i = 26; i >= 0; i--) c.lineTo(-Lw + (i / 26) * Lw * 2, y + (wob ? (i % 2 ? wob * 1.6 : 0) : 0));
            c.closePath();
            pen(col, 3 * u, NK);
          };
          c.save();
          // bites are bites: the picture is cut out of the sandwich
          if (S.bt_.length) {
            c.beginPath();
            c.rect(-Lw - 40, -90 * u, Lw * 2 + 80, 150 * u);
            S.bt_.forEach((b) => {
              c.moveTo(b.x * hw + 27 * u, 14 * u);
              c.arc(b.x * hw, 14 * u, 27 * u, 0, TAU, true);
            });
            c.clip("evenodd");
          }
          box(-Lw - 7 * u, 2 * u, Lw * 2 + 14 * u, 22 * u, "#e59a3c", 3.6 * u, 11 * u);
          lay(4 * u, 7 * u, "#ff8f9a");
          lay(-2 * u, 6 * u, "#ffd23c", 0);
          for (let i = 0; i < 9; i++)
            poly([-Lw + (i + 0.3) * Lw * 0.22, 0, -Lw + (i + 0.9) * Lw * 0.22, 0, -Lw + (i + 0.6) * Lw * 0.22, 11 * u], "#ffd23c", 2.4 * u);
          lay(-7 * u, 7 * u, "#ff4b3a");
          lay(-13 * u, 7 * u, "#6fdc4a", 4 * u);
          c.beginPath();
          c.moveTo(-Lw - 7 * u, -17 * u);
          c.bezierCurveTo(-Lw - 4 * u, -50 * u, -Lw * 0.8, -52 * u, -Lw * 0.6, -52 * u);
          c.lineTo(Lw * 0.6, -52 * u);
          c.bezierCurveTo(Lw * 0.8, -52 * u, Lw + 4 * u, -50 * u, Lw + 7 * u, -17 * u);
          c.closePath();
          pen("#f4b04c", 3.6 * u, NK);
          for (let i = 0; i < 15; i++) oval(-Lw * 0.85 + i * Lw * 0.122, (-36 - (i % 3) * 5) * u, 4 * u, 2.4 * u, "#fff3c9", 0, 0.4);
          c.restore();
          S.bt_.forEach((b) => {
            c.beginPath();
            c.arc(b.x * hw, 14 * u, 27 * u, Math.PI * 1.02, Math.PI * 1.98);
            c.lineWidth = 3.6 * u;
            c.strokeStyle = NK;
            c.stroke();
          });
          [-0.55, 0, 0.55].forEach(
            (q) => (
              line([q * Lw, -78 * u, q * Lw, -46 * u], 4 * u, "#ffe2a8", 3 * u),
              oval(q * Lw, -78 * u, 9 * u, 8 * u, "#3fae3a", 3 * u),
              oval(q * Lw + 2 * u, -78 * u, 3 * u, 3 * u, RED, 0)
            ),
          );
        });
        // mouths, from below
        S.b.forEach((q) => {
          const t = cl((S.t - q.t) / q.f, 0, 1),
            x = X + q.x * hw,
            go = q.d ? 1 : t > 0.84 ? (t - 0.84) / 0.16 : 0,
            back_ = q.d ? cl((S.t - q.d - 0.25) / 0.4, 0, 1) : 0,
            y = H * 0.88 + (1 - Math.min(1, t * 3)) * 190 * u - go * (H * 0.88 - sy - 66 * u) * (1 - back_) + back_ * 150 * u,
            m = guyAt([4, 5], q.m),
            r = 50 * u;
          poly(
            [x - 84 * u, H + 40, x - 78 * u, y + 84 * u, x - 44 * u, y + 50 * u, x + 44 * u, y + 50 * u, x + 78 * u, y + 84 * u, x + 84 * u, H + 40],
            S.kt[0].j,
            3.6 * u,
          );
          slab(String(tnum(m)), x, y + 112 * u, 48 * u, S.kt[0].num, NK);
          tface(x, y, r, {
            ...tman(m),
            sq: 1,
            eye: q.hit ? "joy" : "wide",
            look: [cl((sx - x) / 90, -1, 1), -1],
            mo: q.d ? (q.hit ? "chew" : "teeth") : "open",
            op: 0.35 + t * 1.15,
            br: q.d && !q.hit ? 1 : -0.5,
            sy: 1 + go * (1 - back_) * 0.14,
            sweat: 0,
          });
          if (!q.d) {
            // drool, and an arrow for anybody not looking down
            line([x + 14 * u, y + 46 * u, x + 15 * u, y + (52 + ((S.t * 60) % 26)) * u], 5 * u, "#8fe3ff", 3 * u);
            c.globalAlpha = 0.35 + 0.4 * t;
            poly([x - 20 * u, sy + 70 * u, x + 20 * u, sy + 70 * u, x, sy + 44 * u], RED, 3 * u);
            c.globalAlpha = 1;
          }
        });
      },
      bot(S, p) {
        if (S.t < (S.bz || 0)) return;
        S.bz = S.t + 0.05;
        const a = S.b.filter((q) => !q.d && S.t - q.t > p.rt * 1.15 + Math.abs(nz(S, "a" + (q.n >> 1), p.sd * 3)));
        if (!a.length) return;
        const g = a[0].n >> 1,
          mis = slip(S, "s" + g, p.er * 1.5);
        let best = 0,
          bd = 9;
        for (let x = -0.56; x <= 0.561; x += 0.04) {
          const ok = (mis ? a.slice(0, 1).map((q) => ({ x: -q.x })) : a).every((q) => Math.abs(q.x - x) > this.L + 0.1),
            d = Math.abs(x - S.p) + (ok ? 0 : 5);
          if (d < bd) ((bd = d), (best = x));
        }
        const x = best + nz(S, "x" + g, p.sd * 1.3),
          e = x - S.p;
        return { x: S.W / 2 + x * this.hw(S), y: S.H * 0.6, hold: 1, kh: Math.abs(e) < 0.035 ? "" : e < 0 ? "ArrowLeft" : "ArrowRight" };
      },
    },
  );

  // ---- the bus, the space, and eleven driving instructors
  const YELL = [
    "Cut it!",
    "You good, you good",
    "STOP",
    "Keep coming",
    "My mama parks better",
    "Other left!",
    "Just pull through",
    "Is that smoke?",
    "I can walk",
    "Turn the thing!",
    "That was a curb",
    "Whose car is that?",
  ];
  toon(
    "park",
    {
      n: "Parallel park the bus",
      go: "Drag to steer. Trust the kicker",
      on: (x) => (x.road ? 2 : 0.7),
      how: "It rolls back on its own. Drag to steer it into the space. Everybody is yelling and only the kicker is right.",
      pc: "It rolls back on its own. Hold left or right to steer it into the space. Everybody is yelling and only the kicker is right.",
      pcgo: "Left and right steer. Trust the kicker",
      win: { ball: 1, room: 2 },
      ok: { room: 2 },
      tx: [
        "The bus is parked in three places. You walk the last half mile.",
        "It is parked if you squint. Coach is squinting.",
        "In the space, more or less. The driver would like his seat back.",
        "One move, dead straight. {k} is insufferable now. You get the ball first.",
      ],
    },
    {
      init(S) {
        S.kk = guyAt([9]);
        S.g = { x: -92, y: -118, a: 0 };
        S.wh = S.wt = 0;
        S.kd = 0;
        S.bmp = 0;
        S.lb = -9;
        S.cars = [
          { x: 6, y: -168, w: 70, h: 150, c: "#ff5fa8", vx: 0, vy: 0, a: 0 },
          { x: 6, y: 282, w: 70, h: 130, c: "#7be04a", vx: 0, vy: 0, a: 0 },
        ];
        S.yi = 0;
      },
      LB: 118,
      END: 178,
      at: (S, x, y) => [S.W / 2 + (x + 22) * S.u, S.H * 0.36 + y * S.u],
      // the four corners, rear axle at (g.x, g.y)
      cor(g) {
        const s = Math.sin(g.a),
          k = Math.cos(g.a);
        return [
          [-33, -164],
          [33, -164],
          [33, 46],
          [-33, 46],
          [33, -60],
          [-33, -60],
        ].map(([a, b]) => [g.x + a * k - b * s, g.y + a * s + b * k]);
      },
      want(S) {
        const g = S.g,
          e = 6 - g.x,
          left = this.END - g.y,
          // in at an angle, then straighten before the wheels touch
          a = left < 14 ? 0 : -cl(e / 62, -0.4, 0.66) * cl((g.y + 118) / 26, 0, 1);
        return cl((g.a - a) * 4.2, -1, 1);
      },
      step(S, dt) {
        const g = S.g;
        S.cars.forEach((q) => ((q.wob = Math.max(0, (q.wob || 0) - dt)), 0));
        if (S.q != null) return;
        if (S.kd) S.wt = cl(S.wt + S.kd * dt * 2.6, -1, 1);
        S.wh += cl(S.wt - S.wh, -dt * 3.6, dt * 3.6);
        const v = lv(S, 27, 31, 36) * deep(S) * cl(S.t * 1.2, 0, 1);
        g.a -= (v / this.LB) * Math.tan(S.wh * 0.82) * dt;
        g.a = cl(g.a, -1.1, 1.1);
        g.x -= v * Math.sin(g.a) * dt;
        g.y += v * Math.cos(g.a) * dt;
        // anything in the way gets moved
        S.cars.forEach((q, i) =>
          this.cor(g).forEach(([x, y]) => {
            const px = q.w / 2 + 2 - Math.abs(x - q.x),
              py = q.h / 2 + 2 - Math.abs(y - q.y);
            if (px <= 0 || py <= 0) return;
            if (px < py) q.x += Math.sign(q.x - x || 1) * px;
            else q.y += Math.sign(q.y - y || 1) * py;
            if (S.t - S.lb > 1.1) {
              S.bmp++;
              S.lb = S.t;
              q.wob = 0.5;
              const [X, Y] = this.at(S, x, y);
              pop(S, ["Crunch", "Honk", "That was the dean's"][S.bmp % 3], X, Y - 30 * S.u, 0, 1.1);
              puff(S, X, Y, 9, "#fff", 130, 6);
              S.shake = 0.2;
              sfx("hit");
            }
          }),
        );
        const cb = this.cor(g).some(([x]) => x > 58);
        if (cb && !S.cb_) {
          S.cb_ = 1;
          S.bmp += 0.7;
          const [X, Y] = this.at(S, 40, g.y);
          pop(S, "That was a curb", X, Y, 0, 0.9);
          S.shake = 0.15;
          sfx("cut");
        }
        const wn = this.want(S);
        S.k_ = Math.abs(wn) < 0.22 ? 0 : Math.sign(wn);
        if (S.t > S.yi) {
          S.yi = S.t + 0.95;
          S.yn = (S.yn || 0) + 1;
        }
        if (g.y >= this.END) {
          const e = Math.abs(g.x - 6),
            a = Math.abs(g.a);
          end(S, 1 - Math.max(0, e - 6) * 0.0079 - Math.max(0, a - 0.06) * 1.05 - S.bmp * 0.12, [
            "Parked in three places",
            "Parked, if you squint",
            "In the space",
            "One move, dead straight",
          ]);
        }
      },
      tap(S, X) {
        S.gx = X;
        S.g0 = S.wt;
      },
      drag(S, X) {
        S.wt = cl(S.g0 + (X - S.gx) / (92 * S.u), -1, 1);
      },
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.kd = -1;
        if (k === "ArrowRight" || k === "d") S.kd = 1;
      },
      keyup(S, k) {
        if ((/Left|^a$/.test(k) && S.kd < 0) || (/Right|^d$/.test(k) && S.kd > 0)) S.kd = 0;
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          at = (x, y) => this.at(S, x, y);
        flat(S, "strt", () => {
          c.fillStyle = "#5b5f8a";
          c.fillRect(0, 0, W, H);
          const [cx] = at(58, 0);
          for (let y = -20; y < H; y += 74 * u) box(at(-152, 0)[0] - 5 * u, y, 10 * u, 40 * u, GLD, 0, 3);
          c.fillStyle = "#ffdf9c";
          c.fillRect(cx, 0, W, H);
          for (let y = 0; y < H; y += 62 * u) line([cx + 14 * u, y, W, y], 2.4 * u, "#e0b566");
          box(cx, -10, 15 * u, H + 20, "#fff3d6", 3.4 * u);
          c.fillStyle = "#4fd06a";
          if (W - cx > 90 * u) (box(cx + 74 * u, -10, W, H + 20, "#4fd06a", 3.4 * u), 0);
          // the space
          const [a, b] = at(-34, -88),
            [d, e] = at(48, 214);
          c.setLineDash([16 * u, 10 * u]);
          c.lineWidth = 5 * u;
          c.strokeStyle = "#fff";
          c.strokeRect(a, b, d - a, e - b);
          c.setLineDash([]);
          slab("BUS", (a + d) / 2, (b + e) / 2 - 14 * u, 30 * u, "#8f94c4", 0);
          slab("ONLY", (a + d) / 2, (b + e) / 2 + 16 * u, 24 * u, "#8f94c4", 0);
        });
        S.cars.forEach((q, i) => {
          const [x, y] = at(q.x, q.y),
            j = q.wob && !S.calm ? Math.sin(S.ct * 60) * 5 * u * q.wob * 2 : 0;
          put(x + j, y, u * (1 + (q.wob || 0) * 0.12), 0, () => {
            [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].forEach(([a, b]) => box(a * 33 - 6, b * q.h * 0.3 - 12, 12, 24, NK, 0, 4));
            box(-q.w / 2, -q.h / 2, q.w, q.h, q.c, 3.6, 19);
            box(-q.w / 2 + 8, -q.h * 0.2, q.w - 16, q.h * 0.46, "#2a2450", 3.2, 9);
            if (!i) {
              // the dean, in the dean's convertible
              tface(0, 6, 21, {
                sk: SKN[6],
                hr: "gray",
                hc: "#e6e2ea",
                gl: 1,
                old: 1,
                eye: q.wob ? "wide" : 0,
                br: q.wob ? 1 : 0,
                mo: q.wob ? "open" : "flat",
                look: [-1, 0.6],
              });
              slab("DEAN", 0, 60, 17, "#fff");
            } else {
              slab("HOT", 0, -10, 24, GLD);
              slab("DOGS", 0, 14, 22, GLD);
              slab("$6", 0, -50, 18, "#fff");
            }
          });
        });
        // the bus and everybody in it
        const g = S.g,
          [bx, by] = at(g.x, g.y),
          sm = (k) => (S.calm ? 0 : Math.sin(S.ct * 22 + k) * 1.4);
        c.save();
        c.translate(bx, by);
        c.scale(u, u);
        c.rotate(g.a);
        [
          [-1, 0],
          [1, 0],
        ].forEach(([d]) => (box(d * 31 - 7, -15, 14, 32, NK, 0, 4), put(d * 31, -this.LB, 1, -S.wh * -0.5, () => box(-7, -15, 14, 30, NK, 0, 4))));
        const men = [0, 1, 2, 3, 4, 5, 6];
        men.forEach((i) => {
          const d = i % 2 ? 1 : -1,
            y = -128 + i * 25;
          put(d * 38 + sm(i), y, 1, -g.a, () =>
            tface(0, 0, 13, {
              sk: SKN[(i * 2 + 1) % 6],
              hr: HR2[i % 6],
              mo: "open",
              op: 0.4 + 0.6 * Math.abs(Math.sin(S.t * 7 + i * 2)),
              br: 0.8,
              look: [d, 0],
            }),
          );
        });
        box(-33, -164, 66, 210, A, 3.8, 13);
        box(-25, -158, 50, 20, "#9be3ff", 3.4, 6);
        [-1, 1].forEach(
          (d) => (oval(d * 24, -166, 6, 4, "#fff3b8", 2.6), box(d * 25 - 6, 41, 12, 7, RED, 2.6, 2), box(d * 42 - 5, -150, 10, 14, NK, 0, 3)),
        );
        box(-22, -124, 44, 28, "#fff", 3, 5);
        slab("TEAM", 0, -109, 16, NK, 0);
        for (let i = 0; i < 4; i++) line([-24, -80 + i * 30, 24, -80 + i * 30], 4, B);
        c.restore();
        // backup beeps
        if (S.q == null && Math.sin(S.ct * 9) > 0.2) {
          const q = this.cor(g);
          slab("beep", ...at((q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2 + 20), 17 * u, "#fff");
        }
        // advice
        if (S.q == null) {
          const [lx] = at(-150, 0),
            n = S.yn || 0;
          bub(YELL[((n * 5 + S.seed) % YELL.length) | 0], Math.max(66 * u, lx - 14 * u), by - 60 * u, 124 * u, 17 * u, bx - 44 * u, by - 70 * u);
          bub(YELL[((n * 7 + 3 + S.seed) % YELL.length) | 0], Math.max(66 * u, lx - 6 * u), by + 34 * u, 124 * u, 17 * u, bx - 40 * u, by);
          // {k}, on the sidewalk, in the band jacket he was issued by mistake
          const [kx, ky] = at(100, 70);
          tguy(Math.min(kx, W - 46 * u), ky + 90 * u, 124 * u, {
            top: "tee",
            sh: "#fff",
            num: tnum(S.kk),
            nc: A,
            f: { ...tman(S.kk), look: [-1, -0.3], mo: "open", op: 0.4 },
            hands:
              S.k_ < 0
                ? [
                    [-48, -56],
                    [-34, -48],
                  ]
                : S.k_ > 0
                  ? [
                      [34, -48],
                      [48, -56],
                    ]
                  : [
                      [-22, -84],
                      [22, -84],
                    ],
          });
          bub(
            S.k_ < 0 ? "Left" : S.k_ > 0 ? "Right" : "Straight",
            Math.min(kx, W - 56 * u),
            ky - 66 * u,
            112 * u,
            25 * u,
            Math.min(kx, W - 46 * u),
            ky - 28 * u,
            GLD,
          );
        }
        // the wheel
        const wx_ = W / 2,
          wy = H - 58 * u;
        put(wx_, wy, u, S.wh * 2, () => {
          c.beginPath();
          c.arc(0, 0, 60, 0, TAU);
          c.lineWidth = 27;
          c.strokeStyle = "#fff";
          c.stroke();
          c.lineWidth = 21;
          c.strokeStyle = NK;
          c.stroke();
          c.lineWidth = 11;
          c.strokeStyle = "#e2603a";
          c.stroke();
          line([-54, 0, 54, 0], 13, "#e2603a", 7);
          line([0, 0, 0, 54], 13, "#e2603a", 7);
          oval(0, 0, 21, 21, GLD, 3.6);
          slab("HONK", 0, 1, 12, NK, 0);
          [-1, 1].forEach((d) => (oval(d * 58, 0, 17, 15, SKN[2], 3.6), line([d * 52, -7, d * 63, -7], 2.6, NK)));
        });
      },
      bot(S, p) {
        if (S.t < (S.bz || p.rt)) return;
        S.bz = S.t + p.rt * 0.7;
        const w = cl(this.want(S) + nz(S, "w" + Math.floor(S.t * 0.9), p.sd * 9) + (slip(S, "w" + Math.floor(S.t * 0.8), p.er) ? 0.9 : 0), -1, 1),
          d = w - S.wt;
        if (!S.g_) {
          S.g_ = 1;
          return { x: S.W / 2, y: S.H * 0.8, hold: 1 };
        }
        return {
          x: (S.gx || S.W / 2) + (w - (S.g0 || 0)) * 92 * S.u,
          y: S.H * 0.8,
          hold: 1,
          kh: Math.abs(d) < 0.2 ? "" : d < 0 ? "ArrowLeft" : "ArrowRight",
        };
      },
    },
  );

  // ---- grandma has the floor
  const GRAN = [
    ["I prayed over that offensive line.", "You praying too?", 1],
    ["Your cousin says he taught you to throw.", "That true?", 0],
    ["I made two pans of macaroni.", "You hungry?", 1],
    ["They got a boy over there named Chadwick.", "You scared of Chadwick?", 0],
    ["I told the whole church you start.", "You making me a liar?", 0],
    ["Doctor says I have to quit salt.", "Do I look like I'm quitting?", 0],
    ["That referee has a mama too.", "You gonna be nice?", 1],
    ["Your granddaddy played both ways in church shoes.", "I ever tell you this one?", 0],
    ["I put ten dollars in your card.", "You see it?", 1],
    ["They fed you a salad for dinner.", "You full off that?", 0],
    ["It gets cold in that stadium.", "You wearing the sweater?", 1],
    ["I'm bringing nineteen people Saturday.", "You got the tickets?", 1],
    ["You're a grown man now.", "Too grown to hug me?", 0],
    ["I sat through three hours of that band.", "You know I love you?", 1],
    ["The pastor moved service for kickoff.", "You going to waste that?", 0],
    ["Your mother texts me with her thumbs.", "You think I read those?", 0],
  ];
  toon(
    "gran",
    {
      n: "Grandma's blessing",
      go: "Pull his head: down yes, sideways no",
      on: () => 1.25,
      how: "When she asks, pull his head down for yes ma'am or shake it sideways for no ma'am. Never while she is talking.",
      pc: "When she asks, press down to nod yes ma'am, or left and right to shake no ma'am. Never while she is talking.",
      pcgo: "Down is yes, sideways is no",
      win: {
        f: [
          ["ry", 2],
          ["pd", 2],
        ],
        room: 2,
      },
      ok: { f: [["ry", 2]] },
      tx: [
        "She is praying for the other team. By name.",
        "You got half a blessing and a look.",
        "Blessed, and sent home with macaroni.",
        "She laid hands on the whole roster and the bus. Nobody is touching {qb} today.",
      ],
    },
    {
      init(S) {
        S.m = guyAt([0]);
        const o = GRAN.map((_, i) => i).sort((a, b) => hsh(S.seed, a) - hsh(S.seed, b));
        // never more than two of a kind in a row
        S.o_ = [];
        while (S.o_.length < 7) {
          const n = S.o_.length,
            i = o.findIndex((q) => !(n > 1 && GRAN[S.o_[n - 1]][2] === GRAN[q][2] && GRAN[S.o_[n - 2]][2] === GRAN[q][2]));
          S.o_.push(o.splice(Math.max(0, i), 1)[0]);
        }
        S.i = 0;
        S.b0 = 0.5;
        S.ok_ = 0;
        S.lx = S.ly = 0;
        S.mad = -9;
        S.kiss = -9;
      },
      say_: (S) => GRAN[S.o_[Math.min(6, S.i)]],
      tl(S) {
        const g = this.say_(S);
        return 0.32 + g[0].split(" ").length * lv(S, 0.15, 0.125, 0.11);
      },
      win_: (S) => lv(S, 2.1, 1.6, 1.3) / deep(S),
      asks(S) {
        const t = S.t - S.b0;
        return S.i < 7 && !S.an && t > this.tl(S) && t < this.tl(S) + this.win_(S);
      },
      step(S, dt) {
        if (!S.hd1) ((S.lx *= Math.exp(-dt * 9)), (S.ly *= Math.exp(-dt * 9)));
        if (S.q != null) return;
        const t = S.t - S.b0;
        if (!S.an && t > this.tl(S) + this.win_(S)) this.ans(S, -1);
        if (S.an && S.t - S.an.t > 0.75) {
          S.an = null;
          S.i++;
          S.b0 = S.t + 0.05;
          S.rud = 0;
          if (S.i >= 7) end(S, S.ok_ / 7 - (S.rd || 0) * 0.06, ["Praying for the other team", "Half a blessing", "Blessed", "She blessed the bus"]);
        }
        S.hint = "";
      },
      bar: (S) => ["Blessing", S.ok_ / 7],
      ans(S, v) {
        const g = this.say_(S),
          ok = v === g[2];
        S.an = { t: S.t, v, ok };
        if (ok) {
          S.ok_++;
          S.kiss = S.ct;
          pop(S, v ? "Yes ma'am" : "No ma'am", S.W / 2, S.H * 0.55, 1);
          sfx("cheer");
        } else {
          S.mad = S.ct;
          pop(S, v < 0 ? "Cat got your tongue?" : ["Try that again", "Excuse me?", "I raised your mother"][S.i % 3], S.W / 2, S.H * 0.52, 0);
          S.shake = 0.2;
          sfx("groan");
        }
      },
      move(S, v) {
        if (S.q != null || S.an || S.i > 6) return;
        if (!this.asks(S)) {
          if (!S.rud) {
            S.rud = 1;
            S.rd = (S.rd || 0) + 1;
            S.mad = S.ct;
            pop(S, "I am not finished", S.W / 2, S.H * 0.52, 0, 0.9);
            sfx("cut");
          }
          return;
        }
        this.ans(S, v);
      },
      tap(S, X, Y) {
        S.s0 = [X, Y];
        S.dn = 0;
        S.hd1 = 1;
      },
      drag(S, X, Y) {
        if (!S.s0) return;
        const x = X - S.s0[0],
          y = Y - S.s0[1],
          n = 34 * S.u;
        S.lx = cl(x / (60 * S.u), -1, 1);
        S.ly = cl(y / (60 * S.u), -0.3, 1);
        if (S.dn) return;
        if (y > n && y > Math.abs(x)) ((S.dn = 1), this.move(S, 1));
        else if (Math.abs(x) > n && Math.abs(x) > Math.abs(y)) ((S.dn = 1), this.move(S, 0));
      },
      up(S) {
        S.hd1 = 0;
        S.s0 = null;
      },
      key(S, k) {
        const v = { ArrowDown: 1, s: 1, ArrowLeft: 0, ArrowRight: 0, a: 0, d: 0 }[k];
        if (v == null) return;
        if (v) S.ly = 1;
        else S.lx = /Left|a/.test(k) ? -1 : 1;
        this.move(S, v);
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0],
          X = W / 2,
          g = this.say_(S),
          t = S.t - S.b0,
          mad = S.ct - S.mad < 0.8 || (S.q != null && S.q < 0.35),
          glad = S.ct - S.kiss < 0.7 || (S.q != null && S.q >= 0.6),
          ask = this.asks(S),
          talk = S.q == null && !S.an && t > 0 && t < this.tl(S);
        flat(S, "kit", () => {
          c.fillStyle = "#ffb03a";
          c.fillRect(0, 0, W, H);
          for (let x = 0, i = 0; x < W + 40 * u; x += 44 * u, i++)
            for (let y = 20 * u, j = 0; y < H * 0.62; y += 44 * u, j++)
              if ((i + j) % 2)
                put(x, y, u, 0, () =>
                  [0, 1, 2, 3, 4].forEach((k) => oval(Math.cos((k * TAU) / 5) * 6, Math.sin((k * TAU) / 5) * 6, 4.5, 4.5, "#ff8f2a", 0)),
                );
          // window with a pie in it, wall of cousins
          box(X - 178 * u, H * 0.27, 96 * u, 104 * u, "#7fdcff", 3.6 * u, 6);
          line([X - 130 * u, H * 0.27, X - 130 * u, H * 0.27 + 104 * u], 4 * u, "#fff", 3 * u);
          box(X - 188 * u, H * 0.27 + 98 * u, 116 * u, 13 * u, "#fff", 3.4 * u, 4);
          blob(
            [
              X - 158 * u,
              H * 0.27 + 98 * u,
              X - 150 * u,
              H * 0.27 + 78 * u,
              X - 122 * u,
              H * 0.27 + 72 * u,
              X - 96 * u,
              H * 0.27 + 78 * u,
              X - 90 * u,
              H * 0.27 + 98 * u,
            ],
            "#e59a3c",
            3.4 * u,
          );
          [
            [98, 0.27, 3],
            [150, 0.26, 1],
            [120, 0.37, 5],
          ].forEach(([x, y, i]) => {
            box(X + x * u - 24 * u, H * y, 50 * u, 58 * u, "#fff", 3.4 * u, 3);
            box(X + x * u - 17 * u, H * y + 7 * u, 36 * u, 42 * u, ["#ff5fa8", "#5fd0ff", "#7be04a"][i % 3], 2.6 * u);
            tface(X + (x + 1) * u, H * y + 31 * u, 13 * u, { sk: SKN[i], hr: HR2[i], mo: "grin" });
          });
          box(-10, H * 0.8, W + 20, H, "#e2603a", 3.8 * u);
          for (let x = 0, i = 0; x < W; x += 40 * u, i++)
            for (let j = 0; j < 5; j++) if ((i + j) % 2) box(x, H * 0.8 + j * 40 * u, 40 * u, 40 * u, "#fff3d6", 0);
          line([0, H * 0.8, W, H * 0.8], 4 * u, NK);
        });
        // herself
        const gx = X - 84 * u,
          bob = talk && !S.calm ? Math.sin(S.ct * 13) * 0.02 : 0;
        tguy(gx, H * 0.92, 380 * u, {
          top: "gown",
          sh: "#8b46d8",
          nolegs: 1,
          ns: 1,
          w: 1.45,
          q: glad ? 0.04 * Math.sin(S.ct * 16) : 0,
          lean: ask ? 0.09 : bob,
          f: {
            sk: SKN[2],
            hr: "wig",
            hc: "#cfc9dd",
            old: 1,
            gl: 1,
            look: [0.9, ask ? 0.1 : 0.4],
            eye: mad ? 0 : glad ? "joy" : ask ? "wide" : 0,
            lid: mad ? 0.42 : 0,
            br: mad ? 1 : ask ? -0.6 : 0,
            mo: talk ? "open" : mad ? "flat" : glad ? "grin" : ask ? "flat" : "smile",
            op: talk ? Math.abs(Math.sin(S.ct * 15)) : 0.4,
            red: mad ? 0.3 : 0,
          },
          hands: mad
            ? [
                [-28, -32],
                [34, -92 + (S.calm ? 0 : Math.sin(S.ct * 30) * 5)],
              ]
            : [
                [-28, -30],
                [27, -44 + (talk && !S.calm ? Math.sin(S.ct * 9) * 6 : 0)],
              ],
          body: () => {
            [-9, 0, 9].forEach((q) => oval(q, -57 + (q ? 0 : 2.5), 2.7, 2.7, "#fff", 0.9));
            blob([-20, -22, -17, -42, 17, -42, 20, -22, 22, -8, -22, -8], "#fff3d6", 1);
            slab("BLESS", 0, -29, 7.4, RED, 0);
            slab("THIS MESS", 0, -21, 6, RED, 0);
          },
          held: (h) => {
            const [x, y] = h[1];
            line([x - 1, y + 6, x + 5, y - 24], 3.6, "#c98a3c", 1.8);
            oval(x + 6.5, y - 30, 6, 8, "#c98a3c", 1, 0.2);
          },
        });
        // him: all head, folded onto a kitchen chair
        const hx = X + 92 * u,
          hy = H * 0.7,
          an = S.an && S.ct - S.an.t < 5 ? S.t - S.an.t : 9,
          nd = S.an && an < 0.6 ? Math.sin(an * 21) * (1 - an / 0.6) : 0,
          yes = S.an && S.an.v === 1,
          dy = S.ly * 24 + (yes ? Math.abs(nd) * 22 : 0),
          dx = S.lx * 26 + (S.an && S.an.v === 0 ? nd * 28 : 0);
        poly(
          [
            hx - 96 * u,
            H + 20,
            hx - 86 * u,
            hy + 92 * u,
            hx - 34 * u,
            hy + 60 * u,
            hx + 34 * u,
            hy + 60 * u,
            hx + 86 * u,
            hy + 92 * u,
            hx + 96 * u,
            H + 20,
          ],
          S.kt[0].j,
          3.8 * u,
        );
        slab(String(tnum(S.m)), hx, hy + 128 * u, 56 * u, S.kt[0].num);
        tface(hx + dx * u, hy + dy * u, 62 * u, {
          ...tman(S.m),
          look: [cl(-0.9 + S.lx, -1, 1), cl(-0.5 + S.ly * 1.4, -1, 1)],
          eye: mad ? "wide" : 0,
          br: mad ? -1 : ask ? -0.7 : 0,
          mo: mad ? "wob" : S.an ? "grin" : talk && t > 1.4 ? "flat" : "smile",
          lid: talk && !mad ? 0.25 : 0,
          rot: S.lx * 0.12,
          sweat: ask ? cl((t - this.tl(S)) / this.win_(S), 0.1, 1) : mad ? 1 : 0,
        });
        // which way is which
        if (ask) {
          const k = 1 + (S.calm ? 0 : Math.sin(S.ct * 12) * 0.06);
          slab("YES", hx, hy + 88 * u, 25 * u * k, "#7be04a");
          [-1, 1].forEach((d) => slab("NO", Math.min(hx + d * 82 * u, W - 22 * u), hy + 4 * u, 25 * u * k, "#ff6a55"));
        }
        // her story comes out a word at a time
        if (S.q == null && t > -0.05) {
          const w = g[0].split(" "),
            n = Math.ceil((t / Math.max(0.1, this.tl(S) - 0.32)) * w.length),
            wd = Math.min(W - 24 * u, 380 * u),
            done_ = t > this.tl(S);
          bub(w.slice(0, Math.max(1, n)).join(" "), X, 78 * u, wd, 23 * u, done_ ? null : gx + 20 * u, H * 0.31);
          if (done_ || S.an) {
            const k = S.calm ? 1 : 1 + Math.max(0, 0.3 - (t - this.tl(S)) * 2.4);
            bub(g[1], X, 146 * u, wd, 27 * u * Math.min(1.1, k), gx + 20 * u, H * 0.31, GLD);
          }
          // the spoon is on a clock
          if (ask) {
            const e = 1 - (t - this.tl(S)) / this.win_(S);
            box(X - 90 * u, 178 * u, 180 * u, 13 * u, NK, 0, 6 * u);
            box(X - 87 * u, 181 * u, 174 * u * e, 7 * u, e < 0.35 ? RED : "#7be04a", 0, 3 * u);
          }
        }
        if (glad && S.q == null)
          for (let i = 0; i < 5; i++) {
            const a = (S.ct - S.kiss) * 1.4;
            put(gx + (i * 34 - 60) * u, H * (0.4 - a * 0.16 - (i % 2) * 0.04), u * 0.8, 0, () =>
              blob([0, 10, -13, -2, -8, -13, 0, -6, 8, -13, 13, -2], "#ff5fa8", 3.4),
            );
          }
      },
      bot(S, p) {
        if (S.s0 && !S.hs) return { up: 1 };
        if (S.t < (S.bz || 0)) return;
        const t = S.t - S.b0 - this.tl(S),
          id = "g" + S.i,
          v = this.say_(S)[2];
        // jumps in early now and then
        if (!S.an && S.br_ !== S.i && t > -0.4 && t < -0.1 && slip(S, "e" + S.i, p.er * 0.7)) {
          S.br_ = S.i;
          S.bz = S.t + 0.3;
          return { x: S.W / 2, y: S.H * 0.7, k: "ArrowDown", sw: 1 };
        }
        if (!this.asks(S) || S.bi === S.i) return;
        if (t < p.rt * 3 + Math.abs(nz(S, id, p.sd * 7))) return;
        if (!S.hs) {
          S.hs = 1;
          if (!p.keys) return { x: S.W / 2, y: S.H * 0.65, hold: 1 };
        }
        S.hs = 0;
        S.bi = S.i;
        const a = slip(S, id, p.er * 2) ? 1 - v : v;
        return { x: S.W / 2 + (a ? 0 : 70 * S.u), y: S.H * 0.65 + (a ? 70 * S.u : 0), hold: 1, k: a ? "ArrowDown" : "ArrowRight" };
      },
    },
  );

  // ---- somebody left a present in the locker room
  const PRNK = [
    ["GLITTER", "#ff5fa8"],
    ["AIR HORN", "#ff4b3a"],
    ["ITCH POWDER", "#7be04a"],
    ["FIGHT SONG", "#5fd0ff"],
    ["BEES", "#ffc91f"],
    ["OLD MILK", "#fff"],
  ];
  toon(
    "prnk",
    {
      n: "Defuse the prank",
      go: "Follow the wire, tap its plug",
      on: (x) => (x.riv ? 2.2 : 1),
      how: "Follow the wire from the thing that is ticking down to its plug, then tap that plug. Four of them.",
      win: { mo: 12, room: 3 },
      ok: { mo: 8 },
      tx: [
        "The whole team is pink and sparkling. They will be sparkling in March.",
        "Two went off. {ol} is itching and the bees are loose.",
        "Three out of four. You can live with glitter.",
        "Four clean cuts. You mailed the box back to {opp} with the bees still in it.",
      ],
    },
    {
      init(S) {
        S.r_ = -1;
        S.ok_ = 0;
        S.N = 4;
        S.lab_ = PRNK.map((_, i) => i)
          .sort((a, b) => hsh(S.seed, a + 4) - hsh(S.seed, b + 4))
          .slice(0, 5);
        S.eq = guyAt([4, 5], 1);
        this.deal(S, 0.05);
      },
      deal(S, w) {
        S.r_++;
        S.r0 = S.t + w;
        S.cut = null;
        const h = (k) => hsh(S.seed + S.r_ * 31, k),
          sh = (k) => [0, 1, 2, 3, 4].sort((a, b) => h(a + k) - h(b + k));
        S.w_ = S.r_ ? S.w_ : [];
        const live = [0, 1, 2, 3, 4].filter((i) => !S.w_[i] || !S.w_[i].x);
        S.go = live[Math.floor(h(3) * live.length)];
        const a = sh(10),
          b = sh(20),
          e = sh(30),
          cs = ["#ff4b3a", "#2f8cff", "#ff4b3a", "#2f8cff", "#19b56b"];
        // no straight drops: the wire you want has to go somewhere
        if (e[S.go] === S.go) {
          const j = (S.go + 1 + Math.floor(h(5) * 4)) % 5;
          [e[S.go], e[j]] = [e[j], e[S.go]];
        }
        S.w_ = [0, 1, 2, 3, 4].map((i) => ({
          m: [a[i], S.r_ > 0 || S.diff > 0 ? b[i] : a[i]],
          e: e[i],
          c: cs[(i + S.r_) % 5],
          x: S.w_[i] && S.w_[i].x,
        }));
      },
      geo(S) {
        const g = Math.min(S.W / 5.3, 92 * S.u);
        return { g, x: (i) => S.W / 2 + (i - 2) * g, y0: S.H * 0.35, y1: S.H * 0.79 };
      },
      T_: (S) => lv(S, 6, 3.95, 3.3) / deep(S),
      step(S, dt) {
        if (S.q != null) return;
        if (S.cut) {
          if (S.t - S.cut.t > 0.95) {
            if (S.r_ + 1 >= S.N)
              return end(S, [0.05, 0.25, 0.45, 0.72, 1][S.ok_], [
                "The team is sparkling",
                "The bees are loose",
                "You can live with glitter",
                "Four clean cuts",
              ]);
            this.deal(S, 0.15);
          }
          return;
        }
        if (S.t - S.r0 > this.T_(S)) this.snip(S, -1);
        S.hint = "";
      },
      snip(S, i) {
        if (S.cut || S.q != null || S.t < S.r0) return;
        const w = S.w_[S.go],
          ok = i === w.e,
          g = this.geo(S);
        S.cut = { t: S.t, i, ok };
        w.x = 1;
        if (ok) {
          S.ok_++;
          pop(S, "Snip", g.x(i), g.y1 - 40 * S.u, 1);
          sfx("tick");
        } else {
          S.bad = S.lab_[S.go];
          S.shake = 0.3;
          pop(S, ["Glitter", "BWAAAAAMP", "Itchy", "Oh no, the tuba part", "Bees", "Who saves milk"][S.bad], S.W / 2, S.H * 0.52, 0, 1.4);
          puff(S, S.W / 2, S.H * 0.3, 40, PRNK[S.bad][1], 380, 9, 300);
          sfx("groan");
        }
      },
      bar: (S) => ["Defused", S.ok_ / 4],
      tap(S, X, Y) {
        const g = this.geo(S),
          i = Math.round((X - S.W / 2) / g.g + 2);
        if (Y > g.y1 - 70 * S.u && i >= 0 && i < 5) this.snip(S, i);
      },
      path(S, w, i, g) {
        const xs = [i, ...w.m, w.e].map(g.x),
          ys = [0, 0.36, 0.68, 1].map((q) => g.y0 + (g.y1 - g.y0) * q);
        c.beginPath();
        c.moveTo(xs[0], ys[0]);
        for (let j = 1; j < 4; j++) {
          const h = (ys[j] - ys[j - 1]) * 0.52;
          c.bezierCurveTo(xs[j - 1], ys[j - 1] + h, xs[j], ys[j] - h, xs[j], ys[j]);
        }
      },
      draw(S) {
        const { W, H, u } = S,
          g = this.geo(S),
          X = W / 2,
          [O] = S.mc[1],
          [A] = S.mc[0];
        flat(S, "lock", () => {
          c.fillStyle = "#1fb5b0";
          c.fillRect(0, 0, W, H);
          for (let x = X - 14 * 78 * u, i = 0; x < W; x += 78 * u, i++) {
            box(x, H * 0.02, 74 * u, H * 0.72, i % 2 ? "#ffcf4a" : "#ffbd1f", 3.6 * u, 5);
            [0, 1, 2].forEach((j) => line([x + 20 * u, H * 0.05 + j * 9 * u, x + 54 * u, H * 0.05 + j * 9 * u], 4 * u, "#b87a00"));
            oval(x + 62 * u, H * 0.4, 4 * u, 6 * u, "#fff", 2.6 * u);
          }
          box(-10, H * 0.74, W + 20, H, "#8f5bd8", 3.8 * u);
          box(-10, H * 0.74, W + 20, 16 * u, "#b98bf2", 3.4 * u);
        });
        const wrong = S.cut && !S.cut.ok,
          tk = S.cut ? 0 : cl((S.t - S.r0) / this.T_(S), 0, 1);
        // the lineman who opened it
        tface(Math.min(X + 142 * u, W - 48 * u), H * 0.115, 40 * u, {
          ...tman(S.eq),
          sq: 1,
          eye: "wide",
          mo: wrong ? "open" : S.cut ? "grin" : "wob",
          br: -1,
          look: [-0.8, 0.8],
          sweat: tk,
          sk: wrong ? mix(skn(S.eq), PRNK[S.bad][1], 0.55) : skn(S.eq),
        });
        bub(
          wrong ? "I'm transferring" : S.cut ? "I was never scared" : ["It's ticking", "Do not sneeze", "I have a test", "Tell my mama"][S.r_ % 4],
          X - 40 * u,
          H * 0.085,
          210 * u,
          22 * u,
          Math.min(X + 104 * u, W - 90 * u),
          H * 0.115,
        );
        // the box
        const bx = Math.min(W - 16 * u, g.g * 5 + 14 * u),
          j = tk > 0.6 && !S.calm ? Math.sin(S.ct * 55) * 2 * u : 0;
        box(X - bx / 2 + j, H * 0.205, bx, H * 0.15, O, 3.8 * u, 10 * u);
        slab("FROM " + T[S.op].n.toUpperCase() + ", WITH LOVE", X + j, H * 0.224, Math.min(18 * u, (bx / (T[S.op].n.length + 17)) * 1.6), "#fff");
        S.lab_.forEach((l, i) => {
          const live = i === S.go && !S.cut,
            x = g.x(i) + j,
            y = H * 0.292,
            k = live && !S.calm ? 1 + Math.sin(S.ct * 14) * 0.05 : 1,
            w = g.g * 0.9 * k;
          box(x - w / 2, y - 24 * u * k, w, 48 * u * k, S.w_[i].x && !live ? "#6b6780" : live ? PRNK[l][1] : "#fff", (live ? 5 : 3.2) * u, 7 * u);
          const L = PRNK[l][0].split(" "),
            px = Math.min(17 * u, (w * 0.92) / (Math.max(...L.map((q) => q.length)) * 0.56));
          L.forEach((q, n) => slab(q, x, y + (n - (L.length - 1) / 2) * px * 1.05, px, S.w_[i].x && !live ? "#fff" : NK, 0));
          if (live) poly([x - 10 * u, y - 42 * u, x + 10 * u, y - 42 * u, x, y - 27 * u], GLD, 3 * u);
        });
        // wires, over and under
        if (S.t >= S.r0 || S.cut)
          S.w_.forEach((w, i) => {
            this.path(S, w, i, g);
            c.lineCap = "round";
            c.lineWidth = 15 * u;
            c.strokeStyle = NK;
            c.stroke();
            c.lineWidth = 8.5 * u;
            c.strokeStyle = w.c;
            c.stroke();
            if (S.cut && i === S.go) {
              c.lineWidth = 5 * u;
              c.strokeStyle = "#fff";
              c.stroke();
            }
          });
        [0, 1, 2, 3, 4].forEach((i) => {
          const x = g.x(i),
            y = g.y1 + 12 * u,
            on_ = S.cut && S.cut.i === i;
          box(x - g.g * 0.4, y - 18 * u, g.g * 0.8, 58 * u, on_ ? (S.cut.ok ? "#7be04a" : RED) : "#fff", 3.8 * u, 9 * u);
          [-1, 1].forEach((d) => box(x + d * 9 * u - 3 * u, y + 38 * u, 6 * u, 13 * u, "#c9c4d8", 2.6 * u, 1));
          slab(String(i + 1), x, y + 12 * u, 28 * u, on_ ? "#fff" : NK, on_ ? NK : 0);
        });
        // scissors come in from the bottom
        if (S.cut && S.cut.i >= 0) {
          const t = cl((S.t - S.cut.t) / 0.16, 0, 1),
            o = 0.5 * (1 - t);
          put(g.x(S.cut.i), g.y1 + 34 * u + (1 - t) * 60 * u, u, 0, () =>
            [-1, 1].forEach((d) =>
              put(0, 0, 1, d * (0.1 + o), () => {
                blob([-6, 4, -3, -58, 4, -58, 6, 4], "#dfe6f2", 3.4);
                c.beginPath();
                c.ellipse(d * 9, 24, 13, 19, 0, 0, TAU);
                c.lineWidth = 14;
                c.strokeStyle = NK;
                c.stroke();
                c.lineWidth = 7;
                c.strokeStyle = A;
                c.stroke();
              }),
            ),
          );
        }
        // the clock
        if (!S.cut && S.q == null) {
          const y = H * 0.925;
          box(X - 130 * u, y, 260 * u, 18 * u, NK, 0, 9 * u);
          box(X - 126 * u, y + 4 * u, 252 * u * (1 - tk), 10 * u, tk > 0.65 ? RED : GLD, 0, 5 * u);
        }
      },
      bot(S, p) {
        if (S.cut || S.bi === S.r_) return;
        const id = "p" + S.r_;
        if (S.t - S.r0 < p.rt * 7.6 + nz(S, id, p.sd * 13)) return;
        S.bi = S.r_;
        const g = this.geo(S),
          e = S.w_[S.go].e,
          i = slip(S, id, p.er * 2.2) ? (e + 1 + (S.r_ % 3)) % 5 : e;
        return { x: g.x(i), y: g.y1 + 14 * S.u, k: String(i + 1) };
      },
    },
  );

  // ---- he went up there for his hoodie
  const EXSAY = [
      "You left your hoodie.",
      "You left a poem, too.",
      "Roses are red, defenses are too.",
      "Who rhymes blitz with blitz?",
      "Why is this binder laminated?",
      "What is a gun trey right?",
    ],
    LEDGE = [
      ["#ff5fa8", "cat"],
      ["#5fd0ff", "tuba"],
      ["#7be04a", "wash"],
      ["#ffc91f", "pots"],
    ];
  toon(
    "wndw",
    {
      n: "Out of the ex's window",
      go: "Hold to slide, let go to hang on",
      on: () => 1.2,
      how: "Hold to slide down the bedsheets, let go to hang on. Slip past each balcony while he swings the other way.",
      pc: "Hold the down arrow to slide down the bedsheets, let go to hang on. Slip past each balcony while he swings the other way.",
      pcgo: "Hold down to slide, let go to hang on",
      win: { f: [["px", 3, "h"]], room: 2 },
      ok: { f: [["px", 2, "h"]] },
      tx: [
        "She read the whole playbook aloud from the balcony. {opp} had a chair out.",
        "She got as far as page four. Page four is most of it.",
        "He is down, he has the playbook and he forgot the hoodie.",
        "Down in one breath. She clapped. {qb} says they are not getting back together.",
      ],
    },
    {
      init(S) {
        S.m = guyAt([0]);
        S.d = 0;
        S.on_ = 0;
        S.T = lv(S, 21.5, 20.8, 19.2);
        S.st_ = -9;
        S.hits = 0;
        S.ob = [];
        for (let i = 0, sd = hsh(S.seed, 1) < 0.5 ? -1 : 1; i < 6; i++) {
          S.ob.push({ y: 250 + i * 215 + (hsh(S.seed, i + 3) - 0.5) * 50, s: sd, k: (i + Math.floor(S.seed)) % 4 });
          sd = hsh(S.seed, i + 20) < 0.68 ? -sd : sd;
        }
        S.L = 1590;
        S.a = 0;
      },
      per: (S) => lv(S, 2.7, 2.35, 2.1) / deep(S),
      sx: (S, t = S.t) => 74 * Math.sin(((t * TAU) / lv(S, 2.7, 2.35, 2.1)) * deep(S) + 0.6),
      reach: 12,
      step(S, dt) {
        const st = S.t - S.st_ < 0.75;
        if (S.q != null) {
          S.d = S.q >= 0.6 ? Math.min(S.L, S.d + dt * 200) : S.d;
          return;
        }
        const x = this.sx(S);
        if (S.on_ && !st) S.d += dt * lv(S, 200, 205, 215);
        S.ob.forEach((o, i) => {
          if (st || S.t - S.st_ < 0.8) return;
          // his body is 92 tall and hangs from S.d; the balcony is 46 thick
          const in_ = S.d + 88 > o.y && S.d < o.y + 40,
            hit = in_ && (o.s < 0 ? x - 17 < -this.reach : x + 17 > this.reach);
          if (!hit) return;
          S.st_ = S.t;
          S.hits++;
          // knocked back to whichever side he was closer to
          S.d = S.d + 44 < o.y + 34 ? o.y - 96 : o.y + 48;
          S.shake = 0.25;
          pop(
            S,
            {
              cat: ["Mrrrow", "The cat again"],
              tuba: ["Bwomp", "He was practicing"],
              wash: ["Those are not his", "Socks"],
              pots: ["Crash", "Not the tomatoes"],
            }[LEDGE[o.k][1]][S.hits % 2],
            S.W / 2,
            S.H * 0.36,
            0,
            1.1,
          );
          puff(S, S.W / 2 + x * S.u, S.H * 0.46, 9, "#fff", 150, 6);
          sfx("hit");
        });
        S.pr = cl(S.t / S.T, 0, 1);
        S.hint = "";
        if (S.d >= S.L) end(S, 0.64 + 0.42 * cl((S.T - S.t) / (S.T * 0.42), 0, 1) - S.hits * 0.03, ["", "", "He is down", "Down in one breath"]);
        else if (S.t > S.T) end(S, 0.56 * (S.d / S.L), ["She read it out loud", "She got to page four", "", ""]);
      },
      bar: (S) => ["She finds the playbook", S.pr || 0],
      tap(S) {
        S.on_ = 1;
      },
      drag() {},
      up(S) {
        S.on_ = 0;
      },
      key(S, k) {
        if (k === "ArrowDown") S.on_ = 1;
      },
      keyup(S, k) {
        if (k === "ArrowDown") S.on_ = 0;
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          [A] = S.mc[0],
          y0 = H * 0.4,
          Y = (d) => y0 + (d - S.d) * u,
          won = S.q != null && S.q >= 0.6,
          st = S.t - S.st_ < 0.75;
        // the building scrolls; bricks and windows repeat
        c.fillStyle = "#3a2a86";
        c.fillRect(0, 0, W, H);
        const bw = Math.min(W * 0.5 - 6 * u, 215 * u),
          gd = Y(S.L + 92);
        c.fillStyle = "#ff7a4a";
        c.fillRect(X - bw, 0, bw * 2, H);
        c.fillStyle = "#ef6234";
        const off = (((-S.d * u) % (44 * u)) + 44 * u) % (44 * u);
        for (let y = off - 44 * u, r = Math.round((S.d * u + off) / (44 * u)); y < H; y += 44 * u, r++)
          for (let x = 0; x < bw * 2; x += 88 * u) c.fillRect(X - bw + ((x + (r % 2 ? 44 * u : 0)) % (bw * 2)), y, 26 * u, 11 * u);
        [-1, 1].forEach((d) => line([X + d * bw, -9, X + d * bw, Math.min(H + 9, gd)], 4 * u, NK));
        if (W > bw * 2 + 90 * u)
          for (let i = 0; i < 26; i++) (oval(((hsh(i, 1) * W) | 0) + 0.5, hsh(i, 2) * H, 2.4 * u, 2.4 * u, "#fff3b8", 0), (i = i));
        // her window, at the top
        const wy = Y(-70);
        if (wy > -170 * u) {
          box(X - 92 * u, wy - 150 * u, 184 * u, 168 * u, "#2a2450", 4 * u, 6);
          box(X - 82 * u, wy - 140 * u, 164 * u, 148 * u, "#ffe06b", 3 * u, 4);
          tguy(X - 30 * u, wy + 62 * u, 190 * u, {
            top: "tee",
            sh: "#19b5b0",
            nolegs: 1,
            ns: 1,
            hands: [
              [-10, -40],
              [24, -44],
            ],
            f: { sk: SKN[3], hr: "afro", hc: "#2b1a2e", br: 0.6, eye: 0, lid: 0.3, look: [0.6, 0.7], mo: "open", op: Math.abs(Math.sin(S.ct * 11)) },
            held: (h) => box(h[1][0] - 14, h[1][1] - 17, 28, 20, "#fff", 1.6, 1),
          });
          box(X - 106 * u, wy + 4 * u, 212 * u, 17 * u, "#fff", 4 * u, 4);
        }
        // past the last balcony: the bush
        if (gd < H + 90 * u) {
          c.fillStyle = "#4fd06a";
          c.fillRect(0, gd, W, H);
          line([0, gd, W, gd], 4 * u, NK);
        }
        // the sheets, tied to each other
        const sx = this.sx(S),
          hx = X + sx * u,
          top = Math.max(-20, wy),
          kn = 86;
        for (let k = Math.max(0, Math.floor((S.d - 420) / kn)); k * kn < Math.min(S.L + 20, S.d + 560); k++) {
          const f = (q) => X + sx * u * cl((q * kn + 70) / (S.d + 70), 0, 1) + (q * kn > S.d ? Math.sin(S.ct * 5 + q) * 7 * u * (S.calm ? 0 : 1) : 0),
            a = f(k),
            b = f(k + 1);
          line([a, Y(k * kn), b, Y((k + 1) * kn)], 19 * u, ["#ffffff", "#ffd1e6", "#bfeaff"][k % 3], 7 * u, 1);
          oval(b, Y((k + 1) * kn), 14 * u, 10 * u, "#fff", 3.4 * u);
        }
        // balconies, and who is on them
        S.ob.forEach((o) => {
          const y = Y(o.y);
          if (y < -120 * u || y > H + 150 * u) return;
          const [col, k] = LEDGE[o.k],
            xe = X + o.s * this.reach * u,
            xw = X + o.s * (bw + 4 * u),
            x = Math.min(xe, xw),
            w = Math.abs(xe - xw),
            mx = X + o.s * Math.min(bw * 0.64, 116 * u);
          if (k === "cat")
            put(mx, y, u * 1.1, 0, () => {
              const z = S.ct % 3 < 0.2;
              line([26, -8, 44, -22, 38, -46], 8, "#ff9d3a", 7, 1);
              blob([-24, 0, -26, -30, 0, -40, 26, -28, 26, 0], "#ff9d3a", 3.6);
              blob([-24, -36, -28, -66, -12, -56, 12, -56, 28, -66, 24, -36, 0, -26], "#ff9d3a", 3.6);
              [-1, 1].forEach((d) => (oval(d * 9, -46, 6.5, z ? 1 : 7.5, "#fff", 2.6), z || oval(d * 9 - o.s * 2, -46, 2, 5, NK, 0)));
              line([-6, -36, 0, -33, 6, -36], 3, NK, 0, 1);
            });
          if (k === "tuba") {
            tguy(mx + o.s * 14 * u, y + 34 * u, 112 * u, {
              top: "tee",
              sh: "#fff",
              nolegs: 1,
              ns: 1,
              f: { sk: SKN[4], hr: "short", mo: "puff", op: 0.5 + 0.5 * Math.sin(S.ct * 8), br: 0.4 },
            });
            put(
              mx - o.s * 26 * u,
              y - 24 * u,
              u * (1 + (S.calm ? 0 : 0.06 * Math.sin(S.ct * 8))),
              0,
              () => (oval(0, 0, 24, 27, GLD, 4), oval(0, 0, 12, 14, "#b87a00", 3)),
            );
          }
          if (k === "wash") {
            line([xe, y - 66 * u, xw, y - 74 * u], 3 * u, NK);
            [0, 1, 2].forEach((i) =>
              put(xe + (xw - xe) * (0.2 + i * 0.3), y - 68 * u, u, S.calm ? 0 : Math.sin(S.ct * 3 + i) * 0.1, () =>
                i === 1
                  ? blob([-6, 0, 8, 0, 8, 28, 20, 38, 14, 46, -6, 40], RED, 3.4)
                  : poly([-19, 0, 19, 0, 22, 34, 4, 34, 0, 18, -4, 34, -22, 34], i ? "#fff" : "#ff5fa8", 3.4),
              ),
            );
          }
          if (k === "pots")
            [-34, 6, 44].forEach((q, i) => {
              const px = mx + q * u;
              line([px, y - 20 * u, px + 3 * u, y - 52 * u], 5 * u, "#1fa85a", 3 * u);
              [0, 1, 2, 3, 4].forEach((a) =>
                oval(
                  px + 3 * u + Math.cos(a * 1.256) * 9 * u,
                  y - 56 * u + Math.sin(a * 1.256) * 9 * u,
                  7 * u,
                  7 * u,
                  ["#ff5fa8", "#fff", "#c06bff"][i],
                  2.6 * u,
                ),
              );
              oval(px + 3 * u, y - 56 * u, 5 * u, 5 * u, GLD, 0);
              poly([px - 15 * u, y - 22 * u, px + 15 * u, y - 22 * u, px + 11 * u, y, px - 11 * u, y], "#e2603a", 3.4 * u);
            });
          for (let x_ = x + 12 * u; x_ < x + w; x_ += 21 * u) line([x_, y, x_, y + 26 * u], 5 * u, "#fff", 3.4 * u);
          box(x, y - 5 * u, w, 13 * u, col, 3.8 * u, 4 * u);
          box(x, y + 25 * u, w, 17 * u, col, 3.8 * u, 4 * u);
        });
        // him, in what he left in
        const fall = won ? 1 : 0,
          rot = st ? (S.calm ? 0 : Math.sin((S.t - S.st_) * 22) * 0.35) : (sx / 74) * -0.2;
        put(hx, y0 + 4 * u, 1, rot, () =>
          tguy(0, 96 * u, 128 * u, {
            top: "bare",
            ns: 1,
            pt: "#fff",
            sh: A,
            hands: [
              [-5, -104 + (S.on_ && !S.calm ? Math.sin(S.ct * 26) * 4 : 0)],
              [5, -115],
            ],
            eb: 27,
            armb: 0,
            feet: S.on_
              ? [
                  [-15, -10],
                  [17, -5],
                ]
              : [
                  [-3, -3],
                  [5, -7],
                ],
            f: { ...tman(S.m), eye: st ? "x" : "wide", mo: st ? "open" : S.on_ ? "teeth" : "wob", br: -1, look: [0, S.on_ ? 1 : -1], sweat: 0.7 },
            body: () => {
              [
                [-9, -21],
                [2, -24],
                [11, -20],
              ].forEach(([a, b]) => blob([a, b + 3, a - 3.4, b - 1, a - 2, b - 3.4, a, b - 1.6, a + 2, b - 3.4, a + 3.4, b - 1], RED, 0));
            },
          }),
        );
        if (st) dizzy(S, hx, y0 + 2 * u, 42 * u);
        if (gd < H + 90 * u) bush(gd + 26 * u, W, 70 * u, "#1fa85a", 3);
        // what she has found so far
        if (S.q == null) {
          const i = Math.min(5, Math.floor((S.pr || 0) * 6)),
            fx = X - Math.min(W / 2, 200 * u) + 44 * u;
          if (wy > 60 * u) bub(EXSAY[i], X, wy + 54 * u, Math.min(W - 20 * u, 360 * u), 23 * u, X - 26 * u, wy + 12 * u, "#fff");
          else {
            tface(fx, 88 * u, 34 * u, {
              sk: SKN[3],
              hr: "afro",
              hc: "#2b1a2e",
              br: i > 3 ? 1 : 0.4,
              eye: i > 3 ? "wide" : 0,
              look: [0.5, 0.9],
              mo: "open",
              op: Math.abs(Math.sin(S.ct * 11)),
            });
            bub(EXSAY[i], fx + 194 * u, 86 * u, 268 * u, 22 * u, fx + 42 * u, 98 * u, i > 3 ? GLD : "#fff");
          }
          // how far to the bush
          const bh = H * 0.5,
            bx = Math.min(W - 15 * u, X + bw + 26 * u);
          box(bx - 6 * u, H * 0.32, 12 * u, bh, NK, 0, 6 * u);
          S.ob.forEach((o) => box(bx - 6 * u, H * 0.32 + (o.y / S.L) * bh, 12 * u, 4 * u, "#fff", 0));
          oval(bx, H * 0.32 + (S.d / S.L) * bh, 10 * u, 10 * u, GLD, 3.4 * u);
        }
      },
      bot(S, p) {
        const T_ = 0.05;
        if (S.t < (S.bz || p.rt)) return;
        S.bz = S.t + T_;
        const nx = S.ob.find((o) => S.d < o.y + 40),
          rel = () => (S.on_ ? { up: 1, kh: "" } : null),
          go = () => (S.on_ ? null : { x: S.W / 2, y: S.H * 0.7, hold: 1, kh: "ArrowDown" });
        if (!nx || S.t - S.st_ < 0.75) return nx ? rel() : go();
        const i = S.ob.indexOf(nx),
          v = 205,
          gap = nx.y - 88 - S.d;
        if (gap > 26) return go();
        // is there room on the swing to get all the way by
        const e = nz(S, "o" + i + Math.floor(S.t / 2), p.sd * 4.2) + p.rt * 0.12,
          t1 = (gap + 128) / v,
          m = slip(S, "o" + i + "_" + S.hits, p.er * 1.5) ? 34 : -14;
        if (S.d + 88 > nx.y) return go();
        for (let t = Math.max(0, gap / v); t <= t1 + 0.02; t += 0.05) {
          const x = this.sx(S, S.t + t + e);
          if (nx.s < 0 ? x - 20 < -this.reach - m : x + 20 > this.reach + m) return rel();
        }
        return go();
      },
    },
  );

  // ---- they won in these pants once, in 1994
  toon(
    "pant",
    {
      n: "Coach's lucky pants",
      go: "Drag the iron, never stop",
      on: () => 1.2,
      how: "Drag the iron over every wrinkle and keep it moving. Park it for a second and you burn a hole in them.",
      pc: "Hold the mouse button and drag the iron over every wrinkle. Park it for a second and you burn a hole in them.",
      win: {
        f: [
          ["ry", 2, "h"],
          ["px", 2, "h"],
        ],
        fans: 1,
      },
      ok: { f: [["ry", 2, "h"]] },
      tx: [
        "They are shorts now. Coach is wearing them. Nobody will look at him.",
        "There is an iron on the left cheek. The cameras found it.",
        "Good crease, one brown spot. He will stand with his hand there.",
        "You could cut a sandwich on that crease. Coach has not blinked since.",
      ],
    },
    {
      init(S) {
        S.T = lv(S, 20, 17, 15.5);
        S.x = S.tx_ = 0;
        S.y = S.ty_ = 250;
        S.vx = S.vy = 0;
        S.dn_ = 0;
        S.kd = [0, 0];
        S.ht = 0;
        S.bn = [];
        S.wr = [];
        // wrinkles live on the pants: waist, then two legs
        for (let i = 0; i < 26; i++) {
          const leg = i % 2 ? 1 : -1,
            y = -150 + (i >> 1) * 27 + hsh(S.seed, i) * 12;
          S.wr.push({
            x: leg * (30 + hsh(S.seed, i + 30) * 42 + Math.max(0, y) * 0.13),
            y,
            r: (hsh(S.seed, i + 60) - 0.5) * 2.4,
            v: 1,
            l: 17 + hsh(S.seed, i + 90) * 10,
          });
        }
        S.ax = S.x;
        S.ay = S.y;
      },
      cx_: (S) => S.W / 2,
      cy: (S) => S.H * 0.6,
      on(S, x, y) {
        return y > -196 && y < 196 && Math.abs(x) < (y < -60 ? 104 : 118 + y * 0.06) && !(y > -40 && Math.abs(x) < 9 + (y + 40) * 0.07);
      },
      step(S, dt) {
        if (S.q != null) return;
        if (S.kd[0] || S.kd[1]) {
          S.dn_ = 1;
          S.rmp = Math.min(1, (S.rmp || 0) + dt * 5);
          const v = 150 + S.rmp * 210;
          S.tx_ = cl(S.x + S.kd[0] * v * 0.12, -150, 150);
          S.ty_ = cl(S.y + S.kd[1] * v * 0.12, -215, 235);
        } else if (S.kz) ((S.dn_ = 0), (S.rmp = 0));
        const k = 1 - Math.exp(-dt * 13),
          dx = (S.tx_ - S.x) * k,
          dy = (S.ty_ - S.y) * k,
          sp = Math.hypot(dx, dy) / Math.max(dt, 0.001);
        S.x += dx;
        S.y += dy;
        S.sp_v = (S.sp_v || 0) * 0.8 + sp * 0.2;
        if (S.dn_ && this.on(S, S.x, S.y)) {
          // smoothing needs the iron to be going somewhere
          const f = cl(sp / 130, 0, 1);
          S.wr.forEach((w) => {
            const d = Math.hypot(w.x - S.x, w.y - S.y);
            if (w.v > 0 && d < 36) {
              w.v -= dt * (S.kz ? 2.25 : 2.15) * f * (1 - d / 62);
              if (w.v <= 0.06) {
                w.v = 0;
                if (S.t - (S.ps || -9) > 1.6)
                  ((S.ps = S.t),
                    pop(S, ["Psshhh", "Crisp", "1994", "Flat"][Math.floor(S.t) % 4], S.W / 2 + w.x * S.u, this.cy(S) + w.y * S.u - 40 * S.u, 1, 0.7));
                sfx("tick");
              }
            }
          });
          // hot spot: how long has it been within a palm's width of here
          if (Math.hypot(S.x - S.ax, S.y - S.ay) > 36) ((S.ax = S.x), (S.ay = S.y), (S.ht = Math.max(0, S.ht - 0.4)));
          else S.ht += dt / (lv(S, 0.95, 0.68, 0.6) / deep(S));
          if (S.ht >= 1) {
            S.bn.push({ x: S.x, y: S.y });
            S.ht = 0;
            S.shake = 0.2;
            pop(
              S,
              ["That is a hole", "Smells expensive", "Coach smells it"][S.bn.length % 3],
              S.W / 2 + S.x * S.u,
              this.cy(S) + S.y * S.u - 60 * S.u,
              0,
              1,
            );
            puff(S, S.W / 2 + S.x * S.u, this.cy(S) + S.y * S.u, 16, "#6b6780", 120, 12);
            sfx("groan");
          }
          if (Math.floor(S.t * 9) !== S.pt_ && !S.calm)
            ((S.pt_ = Math.floor(S.t * 9)), puff(S, S.W / 2 + S.x * S.u, this.cy(S) + (S.y + 34) * S.u, 1, "#fff", 60, 11));
        } else S.ht = Math.max(0, S.ht - dt * 2);
        S.dun = 1 - S.wr.reduce((a, w) => a + w.v, 0) / S.wr.length;
        S.hint = S.ht > 0.5 ? "Move it" : "";
        const q = () => cl((S.dun - 0.43) / 0.55, 0, 1) - S.bn.length * 0.12;
        if (S.dun > 0.985)
          end(S, Math.max(0.05, 0.9 + 0.1 * cl(((S.T - S.t) / S.T) * 3, 0, 1) - S.bn.length * 0.12), [
            "They are shorts now",
            "Iron on the cheek",
            "Good crease",
            "You could cut a sandwich",
          ]);
        else if (S.t > S.T) end(S, Math.max(0, q()), ["They are shorts now", "Iron on the cheek", "Good crease", "You could cut a sandwich"]);
      },
      tap(S, X, Y) {
        // picking it up and putting it down irons nothing
        this.drag(S, X, Y);
        S.x = S.ax = S.tx_;
        S.y = S.ay = S.ty_;
      },
      drag(S, X, Y) {
        S.dn_ = 1;
        S.tx_ = cl((X - S.W / 2) / S.u, -150, 150);
        S.ty_ = cl((Y - this.cy(S)) / S.u - 22, -215, 235);
      },
      up(S) {
        S.dn_ = 0;
      },
      shape(S) {
        c.beginPath();
        c.moveTo(-92, -196);
        c.lineTo(92, -196);
        c.bezierCurveTo(116, -120, 122, -20, 130, 196);
        c.lineTo(26, 196);
        c.lineTo(5, -44);
        c.lineTo(-5, -44);
        c.lineTo(-26, 196);
        c.lineTo(-130, 196);
        c.bezierCurveTo(-122, -20, -116, -120, -92, -196);
        c.closePath();
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          cy = this.cy(S),
          left = Math.max(0, S.T - S.t),
          won = S.q != null && S.q >= 0.6;
        flat(S, "lndr", () => {
          c.fillStyle = "#19c2b0";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#14ab9b";
          for (let x = X - 14 * 60 * u, i = 0; x < W; x += 60 * u, i++)
            for (let y = 0, j = 0; y < H * 0.36; y += 60 * u, j++) if ((i + j) % 2) c.fillRect(x, y, 60 * u, 60 * u);
          box(-10, H * 0.31, W + 20, H, "#ff8a3c", 3.8 * u);
          // the board
          c.beginPath();
          c.moveTo(X - 168 * u, H + 20);
          c.lineTo(X - 168 * u, H * 0.42);
          c.bezierCurveTo(X - 160 * u, H * 0.27, X + 160 * u, H * 0.27, X + 168 * u, H * 0.42);
          c.lineTo(X + 168 * u, H + 20);
          pen("#e9f3ff", 4 * u, NK);
          c.save();
          c.clip();
          for (let i = -6; i < 7; i++) line([X + i * 30 * u, H * 0.25, X + i * 30 * u, H + 20], 7 * u, "#cfe2ff");
          c.restore();
        });
        // coach, waiting, in his drawers
        const px_ = X + 92 * u,
          mad = S.bn.length && S.q == null;
        tguy(px_, H * 0.31, 196 * u, {
          top: "tee",
          sh: S.mc[0][0],
          pt: "#fff",
          w: 1.35,
          feet: [
            [-9, -2 - (S.calm ? 0 : Math.max(0, Math.sin(S.ct * 11)) * 6)],
            [9, -2],
          ],
          hands: [
            [-20, -30],
            [14, -52],
          ],
          let: "COACH",
          nc: "#fff",
          f: {
            sk: SKN[2],
            hr: "cap",
            hat: S.mc[0][0],
            let: T[S.me].n[0],
            lc: S.mc[0][1],
            brd: "stache",
            hc: "#8a8496",
            look: [-1, 1],
            eye: won ? "joy" : mad ? "wide" : 0,
            mo: won ? "grin" : mad ? "open" : left < 5 ? "teeth" : "flat",
            br: won ? 0 : mad ? -1 : 0.7,
            sweat: left < 6 ? 1 : 0.3,
          },
          body: () => {
            c.save();
            line([-27, -27, 27, -27], 2, NK);
            [
              [-12, -22],
              [0, -20],
              [12, -22],
            ].forEach(([a, b]) => blob([a, b + 3.4, a - 3.6, b - 1, a - 2, b - 3.4, a, b - 1.6, a + 2, b - 3.4, a + 3.6, b - 1], RED, 0));
            c.restore();
          },
        });
        if (S.q == null) {
          // the countdown is the pants talking
          slab(
            String(Math.ceil(left)),
            X - 118 * u,
            H * 0.14,
            (left < 5 ? 84 + (S.calm ? 0 : Math.sin(S.ct * 16) * 6) : 70) * u,
            left < 5 ? RED : "#fff",
            left < 5 ? "#fff" : NK,
          );
          bub(
            ["We won in those", "It was 1994", "Do not wash them", "Kickoff is soon", "I am cold", "PANTS"][Math.min(5, Math.floor((S.t / S.T) * 6))],
            X - 70 * u,
            H * 0.045,
            200 * u,
            21 * u,
            X + 58 * u,
            H * 0.1,
          );
        }
        c.save();
        c.translate(X, cy);
        c.scale(u, u);
        this.shape(S);
        pen("#f3d08a", 4, NK);
        c.save();
        this.shape(S);
        c.clip();
        c.fillStyle = "#e3b563";
        c.fillRect(74, -200, 80, 420);
        c.fillStyle = "#c98f3a";
        c.fillRect(-200, -200, 400, 27);
        // the crease shows up as you go
        [-1, 1].forEach((d) => ((c.globalAlpha = cl((S.dun || 0) * 1.3, 0, 1)), line([d * 50, -150, d * 72, 200], 4, "#fff6d8")));
        c.globalAlpha = 1;
        S.wr.forEach((w) => {
          if (w.v < 0.04) return;
          const l = w.l,
            h = 9 * w.v;
          put(w.x, w.y, 1, w.r, () => {
            c.globalAlpha = 0.35 + w.v * 0.65;
            line([-l, 0, -l * 0.5, -h, 0, h * 0.4, l * 0.5, -h, l, 0], 5 + 2 * w.v, "#7a4a12", 0, 1);
            line([-l * 0.8, 5, -l * 0.4, 5 - h * 0.8, 0, 5 + h * 0.4, l * 0.5, 5 - h * 0.7, l * 0.9, 5], 3, "#fff3cf", 0, 1);
            c.globalAlpha = 1;
          });
        });
        S.bn.forEach((b) =>
          put(
            b.x,
            b.y,
            1,
            0,
            () => (
              blob([-30, 36, -34, 6, -16, -30, 0, -46, 16, -30, 34, 6, 30, 36], "#5a2a10", 3),
              blob([-18, 28, -21, 6, -9, -18, 0, -30, 9, -18, 21, 6, 18, 28], "#e9f3ff", 3)
            ),
          ),
        );
        c.restore();
        box(-94, -204, 188, 20, "#8a4b2a", 3.6, 3);
        box(-16, -208, 32, 28, GLD, 3.6, 4);
        [-62, 62].forEach((q) => box(q - 5, -210, 10, 32, "#c98f3a", 3, 2));
        // the iron
        const lift = S.dn_ ? 0 : 16,
          hot = S.ht;
        if (!S.dn_) oval(S.x + 8, S.y + 12, 38, 40, "rgba(20,10,40,.25)", 0);
        put(S.x + (hot > 0.45 && !S.calm ? Math.sin(S.ct * 60) * 2.5 : 0), S.y - lift, 1, cl((S.tx_ - S.x) * 0.004, -0.25, 0.25), () => {
          blob([-34, 42, -38, 6, -18, -34, 0, -52, 18, -34, 38, 6, 34, 42], mix("#dfe6f2", "#ff3a1c", cl(hot, 0, 1)), 4);
          blob([-24, 36, -27, 8, -12, -22, 0, -34, 12, -22, 27, 8, 24, 36], RED, 3.6);
          line([0, -16, 0, 34], 17, NK, 0);
          line([0, -14, 0, 32], 11, "#fff");
          line([0, 34, 12, 66, 70, 110], 6, NK, 0, 1);
          oval(3, 14, 19, 15, SKN[2], 3.6);
          [-7, 1, 9].forEach((q) => line([-14, 8 + q, -3, 8 + q], 3, NK));
        });
        c.restore();
        if (hot > 0.45) slab("!", X + (S.x + 50) * u, cy + (S.y - 50) * u, 46 * u, RED, "#fff");
      },
      bot(S, p) {
        if (S.t < (S.bz || p.rt)) return;
        S.bz = S.t + 0.05;
        // a slow hand stops to think now and then
        if (S.t < (S.bw || 0)) return S.bs;
        if (S.bk !== Math.floor(S.t / 2)) {
          S.bk = Math.floor(S.t / 2);
          if (slip(S, "h" + S.bk, p.er * 2.4)) S.bw = S.t + 0.35 + p.rt;
        }
        const L = S.wr.filter((w) => w.v > 0.1);
        if (!S.bt || S.bt.v <= 0.1 || S.t - S.bt0 > 0.9) {
          S.bt = L.sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[slip(S, "t" + S.t, p.er) ? 3 : 0] || L[0];
          S.bt0 = S.t;
        }
        if (!S.bt) return;
        // rubs back and forth across it
        const r = 47 - p.sd * 170,
          a = S.t * (15 - p.rt * 14),
          x = S.bt.x + Math.cos(a) * r + nz(S, "x" + Math.floor(S.t * 1.5), p.sd * 200),
          y = S.bt.y + Math.sin(a) * r + nz(S, "y" + Math.floor(S.t * 1.5), p.sd * 200),
          dx = S.bt.x + nz(S, "kx" + Math.floor(S.t * 2), p.sd * 560) + Math.cos(S.t * 6) * 30 - S.x,
          dy = S.bt.y + nz(S, "ky" + Math.floor(S.t * 2), p.sd * 560) + Math.sin(S.t * 6) * 30 - S.y;
        return (S.bs = {
          x: S.W / 2 + x * S.u,
          y: this.cy(S) + (y + 22) * S.u,
          hold: 1,
          kh: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : dy < 0 ? "ArrowUp" : "ArrowDown",
        });
      },
    },
  );

  // ---- the live mascot is live, and loose
  toon(
    "chkn",
    {
      n: "Chicken on the field",
      go: "Drag the basket, let go to slam",
      on: (x) => (x.home ? 1.6 : 0.9),
      how: "Drag to aim the laundry basket and let go to slam it. She stops to peck, then she is gone.",
      pc: "Click on her to slam the laundry basket down. She stops to peck, then she is gone.",
      pcgo: "Click her when she stops to peck",
      win: { mo: 14, fans: 2 },
      ok: { mo: 8 },
      tx: [
        "The chicken has the ball, the field and the crowd. She is up seven.",
        "You caught her once and she filed a complaint.",
        "Chicken secured. She bit two captains.",
        "Five for five. She rides with the captains to the coin toss now.",
      ],
    },
    {
      init(S) {
        S.T = 19;
        S.x = 0;
        S.y = 0.35;
        S.n = 0;
        S.g = 0;
        S.ax = 0;
        S.ay = 0.1;
        S.aim = 0;
        S.sl = null;
        S.kd = [0, 0];
        S.ph = "peck";
        S.p1 = 0.9;
        S.gx = 0;
        S.gy = 0.35;
        S.hole = null;
        S.eg = [];
      },
      B: (S) => ({ w: Math.min(S.W / 2 - 34 * S.u, 260 * S.u), y0: S.H * 0.36, h: S.H * 0.52 }),
      at(S, x, y) {
        const b = this.B(S);
        return [S.W / 2 + x * b.w * (0.8 + y * 0.2), b.y0 + y * b.h];
      },
      next(S) {
        const h = (k) => hsh(S.seed + S.n++, k),
          b = this.B(S);
        // she would rather not run toward the basket
        let best = null,
          bs = -9;
        for (let i = 0; i < 4; i++) {
          const x = h(i) * 1.8 - 0.9,
            y = h(i + 10),
            d = Math.hypot((x - S.x) * b.w, (y - S.y) * b.h) / S.u,
            e = Math.hypot(x - S.ax, y - S.ay) + (d > 90 && d < 230 ? 1 : 0) + h(i + 20) * 0.5;
          if (e > bs) ((bs = e), (best = [x, y]));
        }
        [S.gx, S.gy] = best;
        S.ph = "run";
      },
      step(S, dt) {
        const b = this.B(S);
        if (S.q != null) return;
        if (S.kd[0] || S.kd[1]) {
          S.rmp = Math.min(1, (S.rmp || 0) + dt * 4);
          const v = (170 + 330 * S.rmp) * S.u * dt;
          S.ax = cl(S.ax + (S.kd[0] * v) / b.w, -1, 1);
          S.ay = cl(S.ay + (S.kd[1] * v) / b.h, 0, 1);
          S.aim = 1;
        } else S.rmp = 0;
        S.eg = S.eg.filter((e) => S.t - e.t < 5);
        if (S.ph === "in") {
          // she digs
          if (S.t > S.p1) {
            const h = (k) => hsh(S.seed + S.n++, k);
            S.x = h(1) * 1.7 - 0.85;
            S.y = h(2);
            S.hole = { x: S.x, y: S.y, t: S.t };
            S.ph = "peck";
            S.p1 = S.t + lv(S, 0.7, 0.5, 0.4);
            S.sl = null;
          }
        } else if (S.ph === "peck") {
          const d = Math.hypot((S.x - S.ax) * b.w, (S.y - S.ay) * b.h) / S.u;
          // a shadow hanging over her for long gets noticed
          if (S.aim && !S.keys && d < 70) S.spk = (S.spk || 0) + dt;
          else S.spk = 0;
          if (S.t > S.p1 || S.spk > lv(S, 0.75, 0.5, 0.42)) ((S.spk = 0), this.next(S));
        } else {
          const dx = (S.gx - S.x) * b.w,
            dy = (S.gy - S.y) * b.h,
            d = Math.hypot(dx, dy),
            v = lv(S, 235, 310, 345) * deep(S) * S.u * dt;
          if (d <= v) {
            S.x = S.gx;
            S.y = S.gy;
            S.ph = "peck";
            S.p1 = S.t + (lv(S, 0.85, 0.52, 0.48) + (S.keys ? 0.05 : 0)) * (0.75 + hsh(S.seed, S.n + 5) * 0.6);
            if (hsh(S.seed, S.n + 7) < 0.3) S.eg.push({ x: S.x, y: S.y + 0.01, t: S.t });
          } else ((S.x += ((dx / d) * v) / b.w), (S.y += ((dy / d) * v) / b.h));
          S.fc = dx < 0 ? -1 : 1;
        }
        if (S.sl && !S.sl.h && S.t - S.sl.t > 0.19) {
          S.sl.h = S.t;
          const d = Math.hypot((S.x - S.sl.x) * b.w, ((S.y - S.sl.y) * b.h) / 0.8) / S.u,
            [X, Y] = this.at(S, S.sl.x, S.sl.y);
          S.shake = 0.12;
          puff(S, X, Y, 9, "#fff", 150, 6);
          if (d < lv(S, 48, 36, 34) * (S.keys ? 0.95 : 1) && S.ph !== "in") {
            S.g++;
            S.sl.ok = 1;
            S.ph = "in";
            S.p1 = S.t + 1.05;
            pop(S, ["Got her", "BAWK", "Rude", "Again", "And stay there"][(S.g - 1) % 5], X, Y - 90 * S.u, 1, 1.1);
            sfx("cheer");
            if (S.g >= 5) return end(S, 0.9 + 0.1 * cl((S.T - S.t) / 5, 0, 1), ["", "", "", "Five for five"]);
          } else {
            pop(
              S,
              ["You caught grass", "That was a cone", "She laughed", "You caught your foot", "Coach is watching"][S.n % 5],
              X,
              Y - 90 * S.u,
              0,
              0.9,
            );
            sfx("cut");
            S.ms = (S.ms || 0) + 1;
            if (S.ph === "peck") this.next(S);
          }
        }
        if (S.sl && S.sl.h && !S.sl.ok && S.t - S.sl.h > lv(S, 0.35, 0.5, 0.6)) S.sl = null;
        S.hint = "";
        if (S.t > S.T)
          end(S, Math.max(0, [0.05, 0.3, 0.48, 0.68, 0.84][S.g] - Math.max(0, (S.ms || 0) - 5) * 0.03), [
            "She is up seven",
            "She filed a complaint",
            "Chicken secured",
            "",
          ]);
      },
      bar: (S) => ["Caught", S.g / 5],
      set(S, X, Y) {
        const b = this.B(S);
        if (!S.keys) Y -= 62 * S.u;
        S.ay = cl((Y - b.y0) / b.h, 0, 1);
        S.ax = cl((X - S.W / 2) / (b.w * (0.8 + S.ay * 0.2)), -1, 1);
        S.aim = 1;
      },
      slam(S) {
        if (S.q != null || S.sl || !S.aim) return;
        S.sl = { t: S.t, x: S.ax, y: S.ay };
        if (!S.keys) S.aim = 0;
      },
      tap(S, X, Y) {
        this.set(S, X, Y);
        // a mouse is already on her: the click is the slam
        if (S.keys) this.slam(S);
      },
      drag(S, X, Y) {
        if (!S.keys) this.set(S, X, Y);
      },
      up(S) {
        if (!S.keys) this.slam(S);
      },
      hen(S, x, y, s, st) {
        const run = st === "run",
          f = S.calm ? 0 : Math.sin(S.ct * 34),
          pk = st === "peck" ? Math.max(0, Math.sin(S.ct * 13)) : 0,
          L = 3.6;
        c.save();
        c.translate(x, y - (run ? Math.abs(f) * 11 * s : 0));
        c.scale(s * -(S.fc || 1), s);
        [-1, 1].forEach((d) => {
          const a = run ? f * d * 14 : d * 6;
          line([d * 5, -18, d * 5 + a * 0.5, -8, d * 4 + a, 0], 5, "#ff9d1e", 3.4, 1);
          line([d * 4 + a, 0, d * 4 + a - 9, 1], 5, "#ff9d1e", 3.4);
        });
        blob([26, -32, 48, -58, 38, -34, 52, -40, 34, -20], "#fff", L);
        blob([-28, -30, -14, -52, 14, -46, 32, -36, 24, -14, -4, -10, -24, -18], "#fff", L);
        // she has a jersey
        blob([-10, -47, 14, -46, 26, -36, 20, -15, -6, -13, -12, -30], S.mc[0][0], L);
        slab("0", 7, -29, 21, "#fff");
        // head
        put(-20, -44, 1, -pk * 1.15 + (run ? f * 0.12 : 0), () => {
          line([0, 4, -4, -14], 15, "#fff", L * 2);
          blob([-12, -38, -14, -52, -5, -45, 0, -56, 5, -45, 12, -50, 8, -34], RED, L);
          oval(-4, -24, 16, 16, "#fff", L);
          poly([-18, -27, -36, -20, -18, -14], "#ff9d1e", L);
          blob([-18, -14, -10, -12, -13, 1, -19, -2], RED, L * 0.8);
          oval(-7, -29, 7, 8, "#fff", 2.8);
          oval(-9, -29, 2.6, run ? 2 : 3.4, NK, 0);
          oval(6, -29, 5, 6.5, "#fff", 2.8);
          oval(5, -29, 2, 2.6, NK, 0);
        });
        put(6, -30, 1, run ? -0.5 + f * 0.9 : 0.15, () => blob([-4, -4, 14, -8, 30, 2, 18, 12, 0, 10], "#fff", L));
        c.restore();
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          b = this.B(S);
        flat(S, "gras", () => {
          sky(H * 0.12);
          // stands full of people pointing
          crowd(-10, H * 0.07, W + 20, H * 0.2, [S.mc[0][0], "#ffffff", "#5fd0ff"], 24 * u, 3);
          box(-10, H * 0.29, W + 20, 26 * u, S.mc[0][0], 3.8 * u);
          slab("PLEASE DO NOT CHASE THE CHICKEN", X, H * 0.29 + 13 * u, Math.min(21 * u, W / 19), "#fff");
          c.fillStyle = "#43cf5b";
          c.fillRect(0, H * 0.29 + 26 * u, W, H);
          c.fillStyle = "#35bd4f";
          for (let i = 0; i < 4; i++) c.fillRect(0, b.y0 + ((i * 2 + 1) * b.h) / 7.2, W, b.h / 7.2);
          for (let i = 0; i < 4; i++) {
            const y = b.y0 + (i + 0.45) * (b.h / 3.4);
            line([0, y, W, y], 6 * u, "#fff");
            slab(["20", "30", "40", "50"][i], X - b.w * 0.86, y + 25 * u, 38 * u, "#fff", 0);
            slab(["20", "30", "40", "50"][i], X + b.w * 0.86, y + 25 * u, 38 * u, "#fff", 0);
          }
        });
        if (S.hole) {
          const [x, y] = this.at(S, S.hole.x, S.hole.y),
            t = Math.min(1, (S.t - S.hole.t) * 6);
          oval(x, y + 3 * u, 34 * u * t, 13 * u * t, "#8a4b2a", 3.6 * u);
          oval(x, y + 3 * u, 21 * u * t, 7 * u * t, "#2b1510", 0);
        }
        S.eg.forEach((e) => {
          const [x, y] = this.at(S, e.x, e.y);
          oval(x + 24 * u, y - 7 * u, 9 * u, 11 * u, "#fff3d6", 3.2 * u);
        });
        const [cx, cy] = this.at(S, S.x, S.y),
          hen = () => S.ph !== "in" && (oval(cx, cy + 1, 30 * u, 8 * u, "rgba(10,60,20,.35)", 0), this.hen(S, cx, cy, u * 1.12, S.ph));
        const [ax, ay] = this.at(S, S.sl ? S.sl.x : S.ax, S.sl ? S.sl.y : S.ay);
        if (cy < ay) hen();
        // where it will land
        if (S.aim && !S.sl) {
          oval(ax, ay, 50 * u, 24 * u, "rgba(10,40,20,.32)", 0);
          c.setLineDash([12 * u, 8 * u]);
          c.beginPath();
          c.ellipse(ax, ay, 50 * u, 24 * u, 0, 0, TAU);
          c.lineWidth = 5 * u;
          c.strokeStyle = "#fff";
          c.stroke();
          c.setLineDash([]);
        }
        // the basket, held up or slammed down
        const k = S.sl ? (S.sl.h ? 1 : Math.pow(cl((S.t - S.sl.t) / 0.19, 0, 1), 2)) : 0,
          by = ay - (1 - k) * 128 * u,
          sq = S.sl && S.sl.h ? Math.max(0, 0.32 - (S.t - S.sl.h) * 2) : 0,
          wob = S.sl && S.sl.ok && !S.calm ? Math.sin(S.ct * 38) * 0.09 : 0;
        if (S.aim || S.sl) {
          put(ax, by, u, wob, () => {
            c.scale(1 + sq, 1 - sq);
            const C = "#5fd0ff";
            poly([-38, -62, 38, -62, 52, 0, -52, 0], C, 4);
            for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) box(-37 + i * 13.4 - j * 1.5, -53 + j * 17, 7, 11, "#1b4f8a", 0, 2);
            box(-57, -8, 114, 15, C, 4, 6);
          });
          if (S.sl && S.sl.ok)
            [0, 1, 2].forEach((i) =>
              oval(
                ax + Math.sin(S.ct * 5 + i * 2) * 62 * u,
                ay - (40 + ((S.ct * 50 + i * 30) % 80)) * u,
                7 * u,
                4 * u,
                "#fff",
                2.6 * u,
                S.ct * 3 + i,
              ),
            );
        }
        if (cy >= ay) hen();
        // the man on the other end of the basket
        const mx = cl(ax + 74 * u, 40 * u, W - 40 * u),
          my_ = Math.min(H - 8 * u, ay + (S.sl ? 40 : 64) * u),
          fell = S.sl && S.sl.h && !S.sl.ok;
        if (S.aim || S.sl)
          tguy(mx, my_, 126 * u, {
            top: "tee",
            sh: "#fff",
            let: "MGR",
            nc: S.mc[0][0],
            flip: 0,
            rot: fell ? -0.5 : S.sl ? -0.28 : 0,
            run: S.sl ? null : S.ct * 13,
            hands: S.sl
              ? [
                  [-42, -30],
                  [-34, -20],
                ]
              : [
                  [-44, -96],
                  [-26, -104],
                ],
            f: {
              sk: SKN[3],
              hr: "flat",
              mo: fell ? "open" : S.sl && S.sl.ok ? "grin" : "teeth",
              br: 0.8,
              look: [-1, S.sl ? 0.8 : -0.2],
              sweat: 0.7,
              eye: fell ? "x" : 0,
            },
          });
        if (S.q == null && S.t < 2.2) bub("There she is", cx < X ? cx + 80 * u : cx - 80 * u, cy - 92 * u, 170 * u, 21 * u, cx, cy - 62 * u);
        if (S.keys && !S.aim) S.aim = 1;
      },
      bot(S, p) {
        if (S.sl) return S.bh ? ((S.bh = 0), { up: 1 }) : null;
        if (S.t < (S.bz || p.rt)) return;
        const b = this.B(S),
          id = "c" + S.n + "_" + S.g + "_" + (S.ms || 0);
        // sees her stop, gets over there, lets go
        if (S.ph === "in") {
          return S.bh ? null : null;
        }
        if (S.bp !== id && S.ph === "peck") {
          S.bp = id;
          S.b0 = S.t;
        }
        const seen = S.ph === "peck" && S.bp === id && S.t - S.b0 > p.rt * (S.bh ? 0.75 : 1) + Math.abs(nz(S, id, p.sd * 1.5)),
          ex = nz(S, id + "x", p.sd * 430) * S.u,
          ey = nz(S, id + "y", p.sd * 330) * S.u,
          [tx, ty] = this.at(S, seen ? S.x : S.gx * 0.5 + S.x * 0.5, seen ? S.y : S.y);
        if (S.keys) {
          // the hand has to get there: she has been still for a look and a reach
          if (!seen || S.t - S.b0 < p.rt + 0.16) return;
          S.bz = S.t + p.rt;
          return { x: tx + ex * 0.8, y: ty + ey * 0.8 };
        }
        if (seen && S.bg === id) {
          S.bh = 0;
          S.bz = S.t + p.rt;
          return { up: 1 };
        }
        S.bz = S.t + 0.06;
        S.bh = 1;
        if (seen) S.bg = id;
        return { x: tx + (seen ? ex : 0), y: ty + (seen ? ey : 0) + 62 * S.u, hold: 1 };
      },
    },
  );

  // ---- a gallon of chocolate milk each, and one new hip
  const EARL = [
    "In my day we chewed it.",
    "I had two for breakfast.",
    "Is that a sip?",
    "My nurse drinks faster.",
    "I played with a broken neck.",
    "You breathe too much.",
  ];
  toon(
    "chug",
    {
      n: "The gallon challenge",
      go: "Hold to fill, let go to swallow",
      on: () => 1.2,
      how: "Chocolate milk, one gallon each. Hold to fill his cheeks, let go to swallow. Bigger gulps win, but too big comes out his nose.",
      pc: "Chocolate milk, one gallon each. Hold the mouse button to fill his cheeks, let go to swallow. Bigger gulps win, but too big comes out his nose.",
      win: { f: [["ry", 3]], fans: 1 },
      ok: { f: [["ry", 2]] },
      tx: [
        "Lost to a man who was on the 1975 team. He did it sitting down.",
        "Earl finished, burped the fight song and asked if you were still going.",
        "You won by a swallow. Earl wants to see your ID.",
        "Gone before Earl's hip stopped clicking. {ol} has not blinked or spoken.",
      ],
    },
    {
      init(S) {
        S.m = guyAt([4, 5], 2);
        S.p = 0;
        S.e = 0;
        S.f = 0;
        S.on_ = 0;
        S.gl_ = null;
        S.sp = null;
        S.n = 0;
        S.hip = null;
        S.ET = lv(S, 19.5, 17.2, 15.8) / (1 + S.dep * 0.08);
        S.nr = 0;
      },
      // every pour comes out at its own speed
      rate: (S) => (0.72 + hsh(S.seed, S.n + 2) * 0.75) * lv(S, 0.85, 1, 1.1),
      step(S, dt) {
        if (S.q != null) return;
        // Earl does not stop, except for the hip
        if (!S.hip && S.e > 0.55) {
          S.hip = { t: S.t };
          pop(S, "Pop", S.W / 2 + 92 * S.u, S.H * 0.72, 1, 1);
          sfx("hit");
        }
        const stuck = S.hip && S.t - S.hip.t < 1.6;
        if (!stuck) S.e = Math.min(1, S.e + dt / (S.ET - 1.6));
        if (S.sp) {
          if (S.t - S.sp.t > 1.15) S.sp = null;
          S.on_ = 0;
        } else if (S.gl_) {
          if (S.t - S.gl_.t > 0.4) ((S.p = Math.min(1, S.p + S.gl_.a)), (S.gl_ = null), S.n++);
        } else if (S.on_) {
          S.f += dt * this.rate(S) * (1 + S.f * 0.5);
          if (S.f >= 1) {
            S.sp = { t: S.t };
            S.f = 0;
            S.n++;
            S.shake = 0.25;
            S.p = Math.max(0, S.p - 0.02);
            pop(S, ["Out his nose", "On the dean", "In his ear, somehow"][S.n % 3], S.W / 2 - 60 * S.u, S.H * 0.26, 0, 1.1);
            sfx("groan");
          }
        } else if (S.wt_) S.on_ = 1;
        else if (S.f > 0.02) {
          // the last fifth of a full cheek is worth the most
          const f = S.f;
          S.gl_ = { t: S.t, a: f * f * 0.156, f };
          S.f = 0;
          if (f > 0.86) pop(S, ["Glug", "Big gulp", "He has a pouch"][S.n % 3], S.W / 2 - 92 * S.u, S.H * 0.3, 1, 0.8);
          sfx("tick");
        }
        S.hint = "";
        if (S.p >= 1) end(S, 0.66 + 0.34 * cl((1 - S.e) / 0.24, 0, 1), ["", "", "Won by a swallow", "Earl wants a rematch"]);
        else if (S.e >= 1) end(S, S.p * 0.6, ["Earl did it sitting down", "Earl burped the fight song", "", ""]);
      },
      tap(S) {
        if (!S.sp && !S.gl_) S.on_ = 1;
        S.wt_ = 1;
      },
      drag() {},
      up(S) {
        S.on_ = 0;
        S.wt_ = 0;
      },
      jug(S, x, y, s, rot, lv_, mine) {
        put(x, y, s, rot, () => {
          const sh = () => {
            c.beginPath();
            c.moveTo(-13, -62);
            c.lineTo(13, -62);
            c.lineTo(14, -48);
            c.bezierCurveTo(40, -40, 42, -20, 40, 0);
            c.lineTo(40, 48);
            c.quadraticCurveTo(40, 58, 30, 58);
            c.lineTo(-30, 58);
            c.quadraticCurveTo(-40, 58, -40, 48);
            c.lineTo(-40, 0);
            c.bezierCurveTo(-42, -20, -40, -40, -14, -48);
            c.closePath();
          };
          sh();
          pen("#e6f4ff", 4, NK);
          c.save();
          sh();
          c.clip();
          c.rotate(-rot);
          c.fillStyle = "#8a4b2a";
          c.fillRect(-120, 62 - lv_ * 118 + (S.calm ? 0 : Math.sin(S.ct * 9 + x) * 2.5), 240, 260);
          c.restore();
          sh();
          pen("", 4, NK);
          c.beginPath();
          c.ellipse(26, -16, 9, 16, 0, 0, TAU);
          c.lineWidth = 5;
          c.strokeStyle = NK;
          c.stroke();
          box(-27, 4, 46, 30, mine ? GLD : "#fff", 3, 4);
          slab("MOO", -4, 20, 19, NK, 0);
        });
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          [A, B] = S.mc[0];
        flat(S, "tail", () => {
          c.fillStyle = "#ff5a4a";
          c.fillRect(0, 0, W, H);
          c.save();
          c.translate(X, H * 0.36);
          for (let i = 0; i < 24; i++) {
            c.rotate(TAU / 24);
            if (i % 2) ((c.fillStyle = "#ff7a4f"), c.beginPath(), c.moveTo(0, 0), c.lineTo(2000, -262), c.lineTo(2000, 262), c.fill());
          }
          c.restore();
          // a tent full of people who should be parking cars
          for (let i = 0, n = Math.ceil(W / (52 * u)) + 1; i < n; i++) {
            const x = i * 52 * u + (hsh(i, 4) - 0.5) * 14 * u;
            tface(x, H * 0.44 + (i % 2) * 24 * u, 21 * u, {
              sk: SKN[Math.floor(hsh(i, 6) * 60) % 6],
              hr: [...HR2, "cap", "bean"][Math.floor(hsh(i, 7) * 8)],
              hat: i % 3 ? A : B,
              mo: ["open", "grin", "oh"][i % 3],
              look: [cl((X - x) / 90, -1, 1), 0.4],
            });
          }
          box(-10, H * 0.52, W + 20, H, "#19c2b0", 3.8 * u);
        });
        const L = X - 92 * u,
          R_ = X + 92 * u,
          puffd = S.gl_ ? S.gl_.f * (1 - (S.t - S.gl_.t) / 0.4) : S.f,
          gulp = S.gl_ ? cl((S.t - S.gl_.t) / 0.4, 0, 1) : 0,
          won = S.q != null && S.q >= 0.6,
          lost = S.q != null && !won,
          hot = puffd > 0.8 && S.on_;
        // him
        tguy(L, H * 0.93 + 58 * u, 330 * u, {
          f: { sk: skn(S.m) },
          top: "jersey",
          sh: S.kt[0].j,
          num: tnum(S.m),
          nc: S.kt[0].num,
          nolegs: 1,
          ns: 1,
          w: 1.75,
          nohead: 1,
          q: gulp ? Math.sin(gulp * Math.PI) * 0.05 : 0,
          hands: won
            ? [
                [-38, -98],
                [38, -98],
              ]
            : [
                [-24, -40],
                [24, -50],
              ],
        });
        const hy = H * 0.93 - 204 * u,
          j = hot && !S.calm ? Math.sin(S.ct * 60) * 3 * u : 0;
        // a lump goes down
        if (gulp) oval(L, hy + (62 + gulp * 46) * u, 25 * u, 20 * u, lt(skn(S.m), 0.08), 3.6 * u);
        tface(L + j, hy, 60 * u, {
          ...tman(S.m, { brd: "" }),
          sq: 1,
          sx: 1 + puffd * 0.1,
          eye: S.sp ? "shut" : won ? "joy" : hot ? "wide" : 0,
          br: hot ? -1 : S.on_ ? 0.6 : lost ? -0.8 : 0,
          look: [S.on_ ? 0.1 : 0.9, S.on_ ? 1 : 0],
          mo: S.sp ? "open" : won ? "grin" : puffd > 0.04 ? "puff" : lost ? "wob" : "flat",
          op: puffd * 3.1,
          red: hot ? (puffd - 0.75) * 1.6 : 0,
          sweat: hot ? 1 : 0,
        });
        // out of the nose
        if (S.sp) {
          const t = (S.t - S.sp.t) / 1.15;
          [-1, 1].forEach((d) => {
            line(
              [L + d * 7 * u, hy + 22 * u, L + d * (44 + t * 30) * u, hy + (46 + t * 20) * u, L + d * (84 + t * 40) * u, hy + (120 + t * 60) * u],
              15 * u * (1 - t * 0.7),
              "#8a4b2a",
              6 * u,
              1.6,
            );
            for (let i = 0; i < 4; i++)
              oval(L + d * (50 + i * 17 + t * 50) * u, hy + (30 + i * 28 + t * 130) * u, (8 - i) * u, (9 - i) * u, "#8a4b2a", 3 * u);
          });
        } else if (S.q == null) {
          const tl = S.on_ ? 1 : 0;
          S.ti = (S.ti || 0) + (tl - (S.ti || 0)) * Math.min(1, (S.dt || 0.016) * 16);
          this.jug(S, L + (66 - S.ti * 40) * u, hy + (120 - S.ti * 66) * u, u * 1.02, 0.12 - S.ti * 0.72 - 0.0, 1 - S.p, 1);
          const hx = L + (92 - S.ti * 40) * u,
            hy2 = hy + (128 - S.ti * 60) * u;
          oval(hx, hy2, 18 * u, 17 * u, skn(S.m), 3.6 * u);
        }
        // Earl
        const stuck = S.hip && S.t - S.hip.t < 1.6 && S.q == null,
          ew = lost,
          g = S.calm ? 0 : Math.max(0, Math.sin(S.t * 9)) * (stuck ? 0 : 1);
        tguy(R_, H * 0.93 + 50 * u, 290 * u, {
          top: "jacket",
          sh: A,
          sl: CRM,
          let: "75",
          nc: "#fff",
          nolegs: 1,
          ns: 1,
          w: 1.25,
          lean: stuck ? 0.3 : 0,
          nohead: 1,
          hands: ew
            ? [
                [-36, -100],
                [36, -100],
              ]
            : stuck
              ? [
                  [-26, -40],
                  [30, -30],
                ]
              : [
                  [-22, -52],
                  [26, -46],
                ],
        });
        const ex = R_ + (stuck ? 62 * u : 0),
          ey = H * 0.93 - 186 * u + (stuck ? 26 * u : 0);
        tface(ex, ey, 52 * u, {
          sk: SKN[1],
          hr: "cap",
          hat: "#fff",
          let: "75",
          lc: RED,
          old: 1,
          brd: "stache",
          gl: 1,
          eye: stuck ? "x" : ew ? "joy" : 0,
          lid: 0.3,
          look: [-1, 0.2],
          br: stuck ? -1 : 0.5,
          mo: stuck ? "open" : ew ? "grin" : "puff",
          op: 0.2 + g * 0.6,
          rot: stuck ? 0.35 : 0,
        });
        if (S.q == null && !stuck) {
          this.jug(S, R_ - 34 * u, ey + 56 * u, u * 0.92, 0.75 + g * 0.05, 1 - S.e, 0);
          oval(R_ - 58 * u, ey + 74 * u, 16 * u, 15 * u, SKN[1], 3.6 * u);
        }
        if (stuck) (bub("My hip", R_ - 10 * u, ey - 92 * u, 150 * u, 26 * u, ex, ey - 56 * u), bang(R_ + 40 * u, H * 0.88, 34 * u, GLD, 9, S.ct * 2));
        else if (S.q == null && S.t % 4 < 2.6)
          bub(EARL[Math.floor(S.t / 4 + (S.seed % 6)) % 6], R_ - 6 * u, ey - 100 * u, 172 * u, 20 * u, R_, ey - 60 * u);
        // table
        box(-10, H * 0.93, W + 20, H * 0.1, "#ffcf4a", 3.8 * u);
        for (let x = X - 13 * 44 * u, i = 0; x < W; x += 44 * u, i++) if (i % 2) box(x, H * 0.93 + 2 * u, 44 * u, H * 0.1, "#fff", 0);
        // the race
        [
          [S.p, tman(S.m), "HIM", GLD],
          [S.e, null, "EARL", "#fff"],
        ].forEach(([p, f, n, col], i) => {
          const y = 26 * u + i * 34 * u,
            x0 = X - Math.min(W / 2 - 12 * u, 190 * u),
            w = Math.min(W - 24 * u, 380 * u);
          box(x0 + 62 * u, y - 10 * u, w - 62 * u, 21 * u, NK, 0, 10 * u);
          if (p > 0.02) box(x0 + 65 * u, y - 7 * u, (w - 68 * u) * p, 15 * u, col, 0, 7 * u);
          slab(n, x0 + 56 * u, y, 21 * u, "#fff", NK, 0, "right");
        });
        // how full the cheeks are, right by the cheeks
        if (S.q == null) {
          const x = Math.max(16 * u, L - 88 * u),
            h = 118 * u;
          box(x - 8 * u, hy - h / 2, 16 * u, h, NK, 0, 8 * u);
          box(x - 5 * u, hy - h / 2 + 3 * u, 10 * u, h * 0.17, RED, 0, 4 * u);
          const f = cl(puffd, 0, 1) * (h - 6 * u);
          if (f > 3) box(x - 5 * u, hy + h / 2 - 3 * u - f, 10 * u, f, puffd > 0.83 ? "#fff" : "#7be04a", 0, 4 * u);
        }
      },
      bot(S, p) {
        if (S.t < (S.bz || p.rt)) return;
        if (S.on_) {
          // aims high in the green and lets go late by its own jitter
          const v = this.rate(S) * (1 + S.f * 0.5),
            aim = 0.86 - p.sd * 1.9 + nz(S, "c" + S.n, p.sd * 1.9) + (slip(S, "c" + S.n, p.er) ? 0.25 : 0);
          return S.f + v * 0.016 >= aim ? { up: 1, kh: "" } : null;
        }
        if (S.sp && S.bu !== S.n) return ((S.bu = S.n), { up: 1, kh: "" });
        if (S.gl_ || S.sp) return;
        S.bz = S.t + 0.05;
        if (S.bn !== S.n) ((S.bn = S.n), (S.bz = S.t + p.rt * 0.4));
        else return { x: S.W / 2, y: S.H * 0.7, hold: 1, kh: " " };
      },
    },
  );

  // ---- three hundred people, one kicker
  const LOST = [
      "I am a dentist",
      "Do I know you?",
      "He owes me $4 too",
      "I'm his aunt",
      "I sell insurance",
      "Wrong guy, nice hands",
      "Sir, I'm eating",
    ],
    KWHY = ["He went for one rib.", "It is Look Like The Kicker Day.", "Now they are dancing."];
  toon(
    "wher",
    {
      n: "Where's the kicker",
      go: "Find this face",
      on: (x) => (x.home ? 1.5 : 0.8),
      how: "He is somewhere in the tailgate. Match the face on the card and tap him. Three times, because he wanders.",
      win: { f: [["pd", 3]], room: 1 },
      ok: { f: [["pd", 2]] },
      tx: [
        "You brought back a dentist. He is 0 for 1.",
        "{k} came back on his own, with a plate, mad that nobody looked.",
        "Found him three times. He has been put on a leash with bells.",
        "You could pick {k} out of a yearbook at night. He is touched and full of ribs.",
      ],
    },
    {
      init(S) {
        S.kk = guyAt([9]);
        S.r_ = -1;
        S.pts = 0;
        S.sel = null;
        // his look, for today
        const h = (k) => hsh(S.seed, k);
        S.me_ = {
          sk: skn(S.kk),
          hr: ["afro", "flat", "braids", "locs"][Math.floor(h(1) * 4)],
          brd: ["", "goat", "stache", "full"][Math.floor(h(2) * 4)],
          gl: h(3) < 0.4 ? 1 : 0,
          sh: ["#ff5fa8", "#19c2b0", "#ff9d1e", "#8b46d8"][Math.floor(h(4) * 4)],
          mo: "chew",
        };
        this.deal(S);
      },
      deal(S) {
        S.r_++;
        S.r0 = S.t + 0.25;
        S.f0 = null;
        S.bad = [];
        S.lck = 0;
        S.cols = S.W > 700 ? 8 : 5;
        S.rows = S.W > 700 ? 4 : 6;
        const n = S.cols * S.rows,
          h = (i, k) => hsh(S.seed + S.r_ * 77 + i * 1.7, k),
          M = S.me_;
        S.who = Math.floor(h(0, 1) * n);
        S.pp_ = [...Array(n)].map((_, i) => {
          if (i === S.who) return { ...M };
          const o = {
            sk: SKN[Math.floor(h(i, 3) * 60) % 6],
            hr: ["afro", "flat", "braids", "locs", "fade", "cap", "bean", "bun", "bald"][Math.floor(h(i, 4) * 9)],
            brd: ["", "goat", "stache", "full"][Math.floor(h(i, 5) * 4)],
            gl: h(i, 6) < 0.35 ? 1 : 0,
            sh: ["#ff5fa8", "#19c2b0", "#ff9d1e", "#8b46d8"][Math.floor(h(i, 7) * 4)],
            hat: ["#f0402c", "#2f8cff", "#ffc91f"][i % 3],
            mo: ["smile", "grin", "open", "chew"][Math.floor(h(i, 8) * 4)],
          };
          // the more rounds, the more of them look like him
          if (S.r_ > 0 || h(i, 9) < 0.25) {
            // same man, one thing off
            const z = { ...M, hat: o.hat },
              w = Math.floor(h(i, 10) * 4);
            if (S.r_ > 0) {
              if (w === 0) z.hr = o.hr === M.hr ? "bald" : o.hr;
              if (w === 1) z.brd = M.brd === "full" ? "" : M.brd ? "full" : "stache";
              if (w === 2) z.gl = M.gl ? 0 : 1;
              if (w === 3)
                z.sh =
                  M.sh === "#ffffff"
                    ? "#ff5fa8"
                    : ["#ff5fa8", "#19c2b0", "#ff9d1e", "#8b46d8"].find((q, j) => q !== M.sh && j >= Math.floor(h(i, 11) * 3)) || "#2f8cff";
            } else ((z.hr = o.hr === M.hr ? "bald" : o.hr), (z.sh = o.sh));
            return z;
          }
          if (o.hr === M.hr && o.brd === M.brd && o.gl === M.gl) o.hr = "bald";
          return o;
        });
      },
      T_: (S) => lv(S, 8, S.keys ? 5 : 5.4, 4.9) / deep(S),
      pos(S, i) {
        const cw = Math.min(S.W / S.cols, 86 * S.u),
          y0 = S.H * (S.rows > 4 ? 0.33 : 0.4),
          rh = (S.H * 0.97 - y0) / S.rows,
          x = i % S.cols,
          r = Math.floor(i / S.cols),
          dn = S.r_ === 2 && !S.calm ? Math.sin(S.t * 4 + r * 1.2) * 13 * S.u : 0;
        return [
          S.W / 2 + (x - (S.cols - 1) / 2) * cw + (r % 2 ? 7 : -7) * S.u + dn,
          y0 + (r + 0.35) * rh + (S.calm ? 0 : Math.abs(Math.sin(S.t * 5 + i * 1.3)) * -5 * S.u),
        ];
      },
      step(S) {
        if (S.q != null) return;
        if (S.f0) {
          if (S.t - S.f0.t > 1) {
            if (S.r_ >= 2) return end(S, S.pts, ["You brought a dentist", "He came back on his own", "Found him three times", "You know that face"]);
            this.deal(S);
          }
          return;
        }
        const e = (S.t - S.r0) / this.T_(S);
        S.hint = "";
        if (e >= 1) {
          S.f0 = { t: S.t, ok: 0 };
          pop(S, "He wandered off", S.W / 2, S.H * 0.5, 0, 1);
          sfx("groan");
        }
      },
      pick_(S, i) {
        if (S.q != null || S.f0 || S.t < S.r0 || S.t < S.lck) return;
        const [x, y] = this.pos(S, i);
        if (i === S.who) {
          const e = cl((S.t - S.r0) / this.T_(S), 0, 1);
          S.pts += (0.2 + 0.134 * cl((1 - e) * 1.9, 0, 1)) * Math.max(0.4, 1 - S.bad.length * 0.25);
          S.f0 = { t: S.t, ok: 1 };
          pop(S, ["I was coming back", "You again", "How?"][S.r_], x, y - 56 * S.u, 1, 0.9);
          sfx("cheer");
        } else if (!S.bad.includes(i)) {
          S.bad.push(i);
          S.lck = S.t + 0.7;
          S.r0 -= lv(S, 0.4, 0.8, 1);
          pop(S, LOST[(i + S.r_) % LOST.length], x, y - 50 * S.u, 0, 0.7);
          sfx("cut");
        }
      },
      tap(S, X, Y) {
        let b = -1,
          bd = 48 * S.u;
        S.pp_.forEach((_, i) => {
          const [x, y] = this.pos(S, i),
            d = Math.hypot(X - x, (Y - y - 8 * S.u) * 0.85);
          if (d < bd) ((bd = d), (b = i));
        });
        if (b >= 0) this.pick_(S, b);
      },
      bust(S, x, y, s, f, o = {}) {
        // shoulders, then the face; a face nobody has touched is painted once
        if (o.id) return stamp(S, "bs" + o.id, x, y, 72 * s, () => this.bust(S, 0, 0, s, f, { ...o, id: 0 }));
        c.beginPath();
        c.moveTo(x - 31 * s, y + 66 * s);
        c.quadraticCurveTo(x - 32 * s, y + 27 * s, x, y + 23 * s);
        c.quadraticCurveTo(x + 32 * s, y + 27 * s, x + 31 * s, y + 66 * s);
        c.closePath();
        pen(f.sh, LWT(), NK);
        tface(x, y, 25 * s, { ...f, op: 0.5, look: o.look || [0, 0], eye: o.eye, mo: o.mo || f.mo, rot: o.rot });
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2;
        flat(S, "lot", () => {
          sky(H * 0.29, "#ffb03a", "#ffd76a");
          [-150, 20, 175].forEach((q, i) => {
            const x = X + q * u,
              y = H * 0.27;
            line([x - 62 * u, y, x - 62 * u, y + 90 * u], 6 * u, "#fff", 4 * u);
            line([x + 62 * u, y, x + 62 * u, y + 90 * u], 6 * u, "#fff", 4 * u);
            poly([x - 78 * u, y, x, y - 52 * u, x + 78 * u, y], [S.mc[0][0], "#ff5fa8", "#5fd0ff"][i], 3.8 * u);
          });
          c.fillStyle = "#5b5f8a";
          c.fillRect(0, H * 0.27, W, H);
          line([0, H * 0.27, W, H * 0.27], 3.8 * u, NK);
        });
        // back row first
        const gone = S.f0;
        S.pp_.forEach((f, i) => {
          const [x, y] = this.pos(S, i),
            bad = S.bad.includes(i),
            me_ = i === S.who && gone;
          if (me_) return;
          c.globalAlpha = gone && S.t - gone.t < 1.2 ? 0.42 : 1;
          const lk = Math.round(Math.sin(i * 2.1 + S.t * 0.4)),
            tl = S.r_ === 2 && !S.calm ? Math.round(Math.sin(S.t * 6 + i) * 2) * 0.06 : 0;
          this.bust(S, x, y, u, f, {
            id: S.r_ + "_" + i + "_" + (bad ? 9 : lk) + "_" + tl,
            look: bad ? [0, 0] : [lk, 0.2],
            mo: bad ? "flat" : 0,
            eye: bad ? "wide" : 0,
            rot: tl,
          });
          c.globalAlpha = 1;
          if (bad)
            (line([x - 20 * u, y - 20 * u, x + 20 * u, y + 24 * u], 8 * u, RED, 5 * u),
              line([x + 20 * u, y - 20 * u, x - 20 * u, y + 24 * u], 8 * u, RED, 5 * u));
        });
        if (gone) {
          const [x, y] = this.pos(S, S.who),
            k = 1 + (S.calm ? 0.25 : 0.25 + 0.12 * Math.sin(S.ct * 14));
          bang(x, y + 6 * u, 62 * u * k, gone.ok ? GLD : "#fff", 12, S.calm ? 0 : S.ct);
          this.bust(S, x, y, u * k, S.me_, { eye: "wide", mo: gone.ok ? "puff" : "grin" });
        }
        // the card with his face
        const cw = Math.min(W - 24 * u, 350 * u),
          x0 = X - cw / 2,
          y0 = 14 * u,
          ch_ = Math.min(H * 0.225, 150 * u);
        box(x0, y0, cw, ch_, "#fff", 4 * u, 12 * u);
        c.save();
        c.beginPath();
        c.rect(x0 + 10 * u, y0 + 10 * u, 108 * u, ch_ - 20 * u);
        c.fillStyle = "#9be3ff";
        c.fill();
        c.clip();
        this.bust(S, x0 + 64 * u, y0 + ch_ * 0.46, u * 1.55, S.me_, { look: [0.6, 0] });
        c.restore();
        box(x0 + 10 * u, y0 + 10 * u, 108 * u, ch_ - 20 * u, "", 3.4 * u);
        const nm = "MISSING";
        slab(nm, x0 + 130 * u, y0 + 30 * u, 33 * u, RED, NK, 0, "left");
        slab(S.kk.n + ", K", x0 + 130 * u, y0 + 60 * u, Math.min(22 * u, (cw - 140 * u) / (S.kk.n.length + 3) / 0.52), NK, 0, 0, "left");
        twrap(KWHY[Math.max(0, S.r_)], cw - 140 * u, 18 * u).forEach((q, i) =>
          slab(q, x0 + 130 * u, y0 + (84 + i * 20) * u, 18 * u, "#5a5270", 0, 0, "left"),
        );
        if (!gone && S.q == null) {
          const e = 1 - cl((S.t - S.r0) / this.T_(S), 0, 1);
          box(x0 + 130 * u, y0 + ch_ - 24 * u, cw - 144 * u, 13 * u, NK, 0, 6 * u);
          if (e > 0.03) box(x0 + 133 * u, y0 + ch_ - 21 * u, (cw - 150 * u) * e, 7 * u, e < 0.3 ? RED : "#19b56b", 0, 3 * u);
        }
      },
      bot(S, p) {
        if (S.f0 || S.t < S.r0 || S.t < (S.bz || 0)) return;
        const id = "w" + S.r_,
          n = S.pp_.length,
          // eyes go across the crowd a face at a time
          scan = ((S.who + 6) / (n + 6)) * (S.r_ ? 13.5 : 10) * p.rt + p.rt * 2 + Math.abs(nz(S, id, p.sd * 14)),
          mis = slip(S, id + "_" + S.bad.length, p.er * 2.4);
        if (S.t - S.r0 < scan * (mis ? 0.6 : 1)) return;
        const i = mis ? (S.who + 7) % n : S.who,
          [x, y] = this.pos(S, i);
        if (p.keys) {
          if (S.sel == null) return ((S.bz = S.t + 0.15), { k: "ArrowDown" });
          S.bz = S.t + 0.14;
          const dx = (i % S.cols) - (S.sel % S.cols),
            dy = Math.floor(i / S.cols) - Math.floor(S.sel / S.cols);
          if (dx) return { k: dx < 0 ? "ArrowLeft" : "ArrowRight" };
          if (dy) return { k: dy < 0 ? "ArrowUp" : "ArrowDown" };
          S.bz = S.t + 0.75;
          return { k: " " };
        }
        S.bz = S.t + 0.75;
        return { x, y: y + 8 * S.u };
      },
    },
  );

  // ---- the fight song, as entered by somebody's nephew
  const SONG = [
    ["March down the field with heads held damp", 7, "high"],
    ["Our colors fly above the oven", 5, "hill"],
    ["We never yield, we never floss", 5, "fall"],
    ["Raise up the flag and beat the eggs", 7, "drum"],
    ["Stand, loyal geese, and sing it loud", 2, "hearts,"],
    ["The landlord trembles at our name", 1, "rival"],
    ["Through wind and snow and taxes too", 5, "thunder"],
    ["Old friends link arms, old ankles cheer", 5, "voices"],
    ["We play until the last burrito", 6, "whistle"],
    ["Hail, alma mater, strong and moist", 5, "true"],
    ["We borrow every yard we need", 1, "earn"],
    ["Victory lasagna, hear us roar", 1, "tonight,"],
    ["Lift every hat and stomp your cousin", 7, "feet"],
    ["Glory to the team that parks", 5, "fights"],
    ["Fight on, fight on, till it is won", -1, ""],
    ["Sing it proud and sing it strong", -1, ""],
  ];
  toon(
    "kara",
    {
      n: "Fight song karaoke",
      go: "Tap the wrong word before the ball",
      on: (x) => (x.home ? 1.5 : 0.9),
      how: "Somebody typed the words in wrong. Tap the wrong word before the ball bounces to it. If the line is right, leave it.",
      win: { mo: 12, fans: 3 },
      ok: { fans: 2 },
      tx: [
        "Seventy thousand people sang about lasagna. The band kept going.",
        "Half the words were food. The old folks sat down in protest.",
        "Mostly the real song. One verse about a landlord.",
        "Every word right. An usher cried on a nacho.",
      ],
    },
    {
      init(S) {
        const o = SONG.map((_, i) => i).sort((a, b) => hsh(S.seed, a + 2) - hsh(S.seed, b + 2)),
          bad = o.filter((i) => SONG[i][1] >= 0).slice(0, 6),
          g = o.find((i) => SONG[i][1] < 0);
        bad.splice(3 + Math.floor(hsh(S.seed, 50) * 3), 0, g);
        S.o_ = bad;
        S.m = guyAt([4, 5], Math.floor(hsh(S.seed, 51) * 5));
        S.i = 0;
        S.ok_ = 0;
        S.b0 = 0.55;
        S.fx_ = null;
        S.boo = S.yay = -9;
      },
      ln(S) {
        const g = SONG[S.o_[Math.min(6, S.i)]];
        return { w: g[0].split(" "), b: g[1], r: g[2] };
      },
      // a beat to read, then the ball starts
      lead: (S) => lv(S, 1.1, 0.95, 0.75),
      bt(S) {
        return lv(S, 0.285, 0.27, 0.235) / deep(S);
      },
      step(S, dt) {
        if (S.q != null) return;
        const L = this.ln(S),
          t = S.t - S.b0 - this.lead(S),
          k = Math.floor(t / this.bt(S));
        S.k_ = t < 0 ? -1 : k;
        // the ball got to it first
        if (!S.fx_ && L.b >= 0 && k >= L.b) {
          S.fx_ = { i: L.b, ok: 0, t: S.t, miss: 1 };
          S.boo = S.ct;
          pop(S, ["They sang it", "Oh no", "On live TV", "The dean sang it"][S.i % 4], S.W / 2, S.H * 0.45, 0, 0.9);
          sfx("groan");
        }
        if (k >= L.w.length + 1.2) {
          if (!S.fx_ && L.b < 0) ((S.ok_ += 1), (S.yay = S.ct));
          S.i++;
          S.fx_ = null;
          S.b0 = S.t;
          if (S.i >= 7) end(S, S.ok_ / 7, ["A song about lasagna", "Half of it was food", "Mostly the real song", "Every word right"]);
        }
        S.hint = "";
      },
      bar: (S) => ["Right words", S.ok_ / 7],
      fix(S, i) {
        const L = this.ln(S);
        if (S.q != null || S.fx_ || i >= L.w.length || S.t < S.b0) return;
        const ok = i === L.b;
        S.fx_ = { i, ok, t: S.t };
        if (ok) {
          S.ok_++;
          S.yay = S.ct;
          sfx("cheer");
        } else {
          S.boo = S.ct;
          pop(S, L.b < 0 ? "That was right" : "Not that one", S.W / 2, S.H * 0.45, 0, 0.8);
          sfx("cut");
        }
      },
      // where each word sits on the board
      lay(S) {
        const L = this.ln(S),
          u = S.u,
          w = Math.min(S.W - 26 * u, 460 * u),
          px = 33 * u,
          rows = [[]];
        if (c) c.font = tf(px);
        const mw = (q) => (c ? c.measureText(q).width : q.length * px * 0.5);
        let x = 0;
        L.w.forEach((q, i) => {
          const t = S.fx_ && S.fx_.ok && S.fx_.i === i ? L.r : q,
            m = Math.max(mw(q), i === L.b ? mw(L.r) : 0);
          if (x + m > w && x) (rows.push([]), (x = 0));
          rows[rows.length - 1].push({ i, t, m, x });
          x += m + 15 * u;
        });
        const out = [];
        rows.forEach((r, n) => {
          const e = r[r.length - 1],
            tw = e.x + e.m;
          r.forEach((q) =>
            out.push({ ...q, cx: S.W / 2 - tw / 2 + q.x + q.m / 2, cy: S.H * 0.17 + (n - (rows.length - 1) / 2) * 62 * u + 10 * u, px }),
          );
        });
        return out;
      },
      tap(S, X, Y) {
        const b = this.lay(S).find((q) => Math.abs(X - q.cx) < q.m / 2 + 8 * S.u && Math.abs(Y - q.cy) < 31 * S.u);
        if (b) this.fix(S, b.i);
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          [A, B] = S.mc[0],
          boo = S.ct - S.boo < 0.9 || (S.q != null && S.q < 0.6),
          yay = S.ct - S.yay < 0.8 || (S.q != null && S.q >= 0.6);
        flat(S, "show", () => {
          c.fillStyle = "#5a2fb8";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#6d3fd0";
          [-1, 0, 1].forEach((d) =>
            poly(
              [
                X + d * 150 * u - 20 * u,
                H * 0.3,
                X + d * 150 * u + 20 * u,
                H * 0.3,
                X + d * 40 * u + 90 * u,
                H * 0.8,
                X + d * 40 * u - 90 * u,
                H * 0.8,
              ],
              ["#ff5fa8", "#ffe06b", "#5fd0ff"][d + 1],
              0,
            ),
          );
          const bw = Math.min(W - 10 * u, 490 * u);
          box(X - bw / 2, 10 * u, bw, H * 0.3, "#1b1440", 5 * u, 14 * u);
          for (let x = X - bw / 2 + 14 * u; x < X + bw / 2 - 8 * u; x += 24 * u)
            [17 * u, H * 0.3 + 3 * u].forEach((y, j) => oval(x, y, 4 * u, 4 * u, GLD, 0));
          [-1, 1].forEach((d) => line([X + d * bw * 0.42, H * 0.3 + 12 * u, X + d * bw * 0.42, H * 0.76], 13 * u, "#c9c4d8", 7 * u));
          oval(X, H * 0.79, 210 * u, 46 * u, "#3b1c86", 0);
          box(X - 190 * u, H * 0.76, 380 * u, H * 0.3, A, 4 * u, 12 * u);
        });
        // the board
        const L = this.ln(S),
          q_ = (S.lay_ = this.lay(S));
        if (S.q == null) {
          q_.forEach((q) => {
            const f = S.fx_ && S.fx_.i === q.i ? S.fx_ : null,
              cur = S.k_ === q.i,
              sung = S.k_ >= q.i,
              hop = cur && !S.calm ? -6 * u : 0;
            if (f) box(q.cx - q.m / 2 - 6 * u, q.cy - 23 * u, q.m + 12 * u, 46 * u, f.ok ? "#19b56b" : RED, 3.4 * u, 8 * u);
            slab(q.t, q.cx, q.cy + hop + 1, q.px, f ? "#fff" : sung ? GLD : "#fff", NK);
          });
          // the bouncing ball is a football
          const t = (S.t - S.b0 - this.lead(S)) / this.bt(S),
            k = Math.floor(t),
            fr = t - k,
            a = k < 0 ? { cx: q_[0].cx - 60 * u, cy: q_[0].cy } : q_[Math.min(k, q_.length - 1)],
            b = q_[Math.min(Math.max(0, k + 1), q_.length - 1)];
          if (t > -1 && k < q_.length) {
            const x = a.cx + (b.cx - a.cx) * fr,
              y = a.cy + (b.cy - a.cy) * fr - (30 + Math.sin(fr * Math.PI) * 26) * u;
            put(x, y, u, t * 2, () => {
              blob([-15, 0, -8, -9, 8, -9, 15, 0, 8, 9, -8, 9], "#c9591f", 3.4);
              line([-5, 0, 5, 0], 2.6, "#fff", 0);
            });
          }
        } else slab(S.q >= 0.6 ? "ENCORE" : "NO REFUNDS", X, H * 0.17, 56 * u, S.q >= 0.6 ? GLD : "#fff");
        // the big man has the mic
        const sing = S.q == null && S.k_ >= 0 && S.k_ < L.w.length,
          mo = sing ? 0.35 + 0.65 * Math.abs(Math.sin(S.ct * 15)) : 0.2,
          sw = S.calm ? 0 : Math.sin(S.ct * 4) * 0.06;
        tguy(X, H * 0.8, 330 * u, {
          top: "jersey",
          sh: S.kt[0].j,
          num: tnum(S.m),
          nc: S.kt[0].num,
          pt: "#fff",
          w: 1.6,
          lean: sw,
          q: sing && !S.calm ? Math.sin(S.ct * 15) * 0.02 : 0,
          hands: [[-9, -57], yay ? [42, -100] : boo ? [36, -62] : [38, -70 + (S.calm ? 0 : Math.sin(S.ct * 7) * 8)]],
          f: {
            ...tman(S.m),
            sq: 1,
            eye: boo ? "wide" : sing && !boo ? "shut" : yay ? "joy" : 0,
            br: boo ? -1 : sing ? -0.7 : 0,
            mo: sing ? "open" : boo ? "wob" : "grin",
            op: mo,
            look: boo ? [0.8, -1] : [0, -1],
            sweat: boo ? 1 : 0,
          },
          held: (h) => {
            line([h[0][0], h[0][1] + 6, h[0][0] + 3, h[0][1] - 7], 4.4, NK, 1);
            oval(h[0][0] + 4, h[0][1] - 9, 5, 5, "#c9c4d8", 1.1);
          },
        });
        if (sing && !S.calm)
          for (let i = 0; i < 4; i++) {
            const t = (S.ct * 0.7 + i / 4) % 1,
              d = i % 2 ? 1 : -1;
            c.globalAlpha = 1 - t;
            put(
              X + d * (86 + t * 70) * u,
              H * (0.52 - t * 0.13),
              u * (0.8 + t * 0.6),
              Math.sin(S.ct * 4 + i) * 0.3,
              () => (
                oval(-4, 12, 8, 6, boo ? "#8f8aa8" : [GLD, "#ff5fa8", "#5fd0ff", "#7be04a"][i], 3.4),
                line([3, 11, 3, -16, 15, -11], 4.6, NK, 0, 0)
              ),
            );
          }
        c.globalAlpha = 1;
        // the student section
        for (let r = 0; r < 2; r++)
          for (let i = 0, n = Math.ceil(W / (62 * u)) + 1; i < n; i++) {
            const k = i + r * 40,
              x = i * 62 * u + (r ? 31 * u : 0),
              y = H * (0.9 + r * 0.075) + (S.calm ? 0 : yay ? -Math.abs(Math.sin(S.ct * 11 + k)) * 15 * u : Math.sin(S.ct * 4 + k) * 2 * u);
            if (yay) line([x + 20 * u, y + 10 * u, x + 30 * u, y - 38 * u], 11 * u, SKN[Math.floor(hsh(k, 6) * 60) % 6], 6 * u, 1);
            const op = Math.round(Math.abs(Math.sin(S.ct * 15 + k)) * 2) / 2,
              st = boo ? "b" : yay || sing ? "o" + op : "s";
            stamp(S, "ks" + k + st, x, y, 44 * u, () =>
              tface(0, 0, 25 * u, {
                sk: SKN[Math.floor(hsh(k, 6) * 60) % 6],
                hr: [...HR2, "cap", "bun"][Math.floor(hsh(k, 7) * 8)],
                hat: B === "#ece4d2" ? RED : B,
                look: [cl((X - x) / 100, -1, 1), -1],
                mo: boo ? ["flat", "frown", "oh"][k % 3] : yay || sing ? "open" : "smile",
                op: 0.3 + 0.5 * op,
                br: boo ? 0.8 : 0,
              }),
            );
          }
        if (boo && S.q == null)
          bub(
            ["Lasagna?", "What did he say", "Is this the song?", "My grandpa wrote that"][S.i % 4],
            X + 96 * u,
            H * 0.79,
            170 * u,
            19 * u,
            X + 60 * u,
            H * 0.87,
          );
      },
      bot(S, p) {
        const L = this.ln(S),
          id = "k" + S.i,
          t = S.t - S.b0;
        if (S.fx_ || t < 0 || S.bi === S.i) return;
        const mis = slip(S, id, p.er * 1.6),
          n = L.b < 0 ? L.w.length : L.b;
        // read to it, frown, reach
        const need = p.rt * 2.3 + n * 0.09 * (p.rt / 0.24) + Math.abs(nz(S, id, p.sd * 7));
        if (t < need) return;
        S.bi = S.i;
        const i = mis ? (L.b + 2) % L.w.length : L.b;
        if (i < 0) return;
        const q = this.lay(S).find((a) => a.i === i);
        return { x: q ? q.cx : 0, y: q ? q.cy : 0, k: String(i + 1) };
      },
    },
  );

  /* ---------- two camps with one verb each ---------- */
  // ---- no fly zone: whatever he throws, it does not land here
  const AIR = [
    // kind, size, seconds up there, seconds until the next one, hits it takes, what you hear, what the other man says
    ["ball", 58, 1.5, 1.15, 1, "Get out of here", "He caught it. He is dancing"],
    ["ball", 58, 1.2, 1.05, 1, "Not today", "First down"],
    ["pizza", 84, 1.45, 1.0, 1, "We did not order this", "Large pepperoni, complete"],
    ["ball", 58, 1.15, 0.36, 1, "One", "Dropped by you"],
    ["ball", 58, 1.2, 1.05, 1, "And two", "There were two"],
    ["chair", 92, 1.35, 0.95, 1, "Have a seat over there", "He is sitting in your zone"],
    ["toast", 78, 1.2, 0.95, 1, "Toast", "Your zone smells like bagels"],
    ["goose", 92, 1.35, 1.0, 1, "HONK", "The goose lives here now"],
    ["shoe", 74, 1.05, 0.38, 1, "Size 14", "He threw his shoe at you"],
    ["shoe2", 74, 1.15, 1.05, 1, "And the other one", "He is barefoot. You still lost"],
    ["tuba", 100, 1.25, 0.95, 1, "Bwomp", "The band wants that back"],
    ["couch", 128, 1.6, 1.25, 2, "No free delivery", "Nice couch. Your zone now"],
    ["man", 118, 1.65, 1.4, 2, "Flag on the entire play", "Technically a catch"],
    ["bus", 200, 2.7, 0, 5, "RETURN TO SENDER", "The bus is parked in your zone"],
  ];
  const AIRQ = {
    0: "Go long!",
    2: "I'm out of footballs",
    5: "Just hand me stuff",
    7: "Sorry, Gary",
    8: "Fine. My shoes",
    11: "Lift with your legs",
    12: "Bro, NO",
    13: "START THE BUS",
  };
  // on a computer he throws faster, in pairs, and now and then a pie that has to land
  const PIE = ["pie", 88, 2, 0.3, 1, "Grandma made that", "The pie is safe"],
    AIRK = AIR.flatMap((a, i) => {
      const b = [...a];
      b[7] = AIRQ[i];
      b[3] *= 0.5;
      if (i === 2) b[3] = 0.42;
      if (i === 5 || i === 7) b[3] = 0.5;
      return i === 1
        ? [
            [...PIE.slice(0, 7), "Grandma sent a pie"],
            b,
            ["shoe", 74, 1.1, 0.4, 1, "Not your size", "He left a shoe"],
            ["ball", 58, 1.2, 0.5, 1, "Nope", "First down"],
          ]
        : i === 4 || i === 10
          ? [b, ["ball", 58, 1.1, 0.35, 1, "Found another one", "He found a football"], ["toast", 78, 1.2, 0.5, 1, "Burnt", "Two slices, your zone"]]
          : i === 3 || i === 5 || i === 7 || i === 9 || i === 11
            ? [PIE, b]
            : [b];
    });
  const thing = (k, S, hot) => {
    // about 100 units wide, middle at 0, 0
    const L = 4.2;
    if (k === "pie") {
      // comes down on a little parachute, so nobody mistakes it for a football
      [-1, 0, 1].forEach((d) => line([d * 40, -64, d * 26, -4], 3, NK));
      blob([-58, -62, -44, -98, 0, -112, 44, -98, 58, -62, 28, -70, 0, -62, -28, -70], "#ff6fc0", L);
      blob([-46, 0, 46, 0, 32, 32, -32, 32], "#cfd8f2", L);
      oval(0, -2, 52, 17, "#f0b04a", L);
      [-22, 0, 22].forEach((x) => line([x - 5, -8, x + 5, 3], 4.4, "#b5432e", 0, 1));
    } else if (k === "ball") {
      blob([-46, 0, -28, -22, 0, -29, 28, -22, 46, 0, 28, 22, 0, 29, -28, 22], "#c4622d", L);
      line([-17, -5, 17, -5], 5, "#fff");
      [-12, 0, 12].forEach((x) => line([x, -12, x, 3], 4.4, "#fff"));
      [-1, 1].forEach((d) => line([d * 33, -15, d * 36, 0, d * 33, 15], 5, "#fff", 0, 1));
    } else if (k === "pizza") {
      box(-50, -32, 100, 64, "#fff3df", L, 6);
      oval(0, 0, 37, 28, "#e08a2c", L);
      oval(0, 0, 30, 22, "#ffd23a", 0);
      [
        [-14, -8],
        [10, -11],
        [16, 6],
        [-8, 9],
        [2, 0],
      ].forEach(([x, y]) => oval(x, y, 6, 5, RED, 2));
    } else if (k === "chair") {
      [-1, 1].forEach((d) => line([d * 34, 44, -d * 30, 2], 7, "#dfe6f5", 7));
      box(-36, -48, 72, 46, "#22c4b8", L, 6);
      [-20, 0, 20].forEach((x) => line([x, -45, x, -5], 8, "#fff"));
      box(-42, -4, 84, 15, "#ff8a2a", L, 6);
    } else if (k === "toast") {
      [-1, 1].forEach((d) => blob([d * 17 - 13, -18, d * 17 - 15, -52, d * 17, -58, d * 17 + 15, -52, d * 17 + 13, -18], "#e9a552", L));
      box(-44, -28, 88, 58, "#cfd8f2", L, 16);
      box(-34, -19, 50, 12, "#fff", 0, 6);
      box(34, -10, 16, 11, NK, 0, 3);
      [-1, 1].forEach((d) => oval(d * 13 - 6, 8, 6, 8, NK, 0));
      line([-14, 21, -6, 24, 3, 21], 3.6, NK, 0, 1);
    } else if (k === "goose") {
      const f = S.calm ? 0.4 : Math.sin(S.ct * 26);
      blob([-8, 0, 20, -14, 46, 4, 58, -8, 52, 22, 10, 32, -18, 20], "#fff", L);
      line([-12, 8, -26, -14, -22, -34], 17, "#fff", L * 2, 1);
      oval(-22, -38, 21, 19, S.mc[1][0], L);
      line([-22, -56, -22, -24], 5, "#fff");
      blob([-38, -36, -62, -28, -60, -22, -36, -24], "#ff9a1f", L);
      if (hot) blob([-38, -22, -58, -12, -36, -16], "#ff9a1f", L);
      oval(-31, -38, 5, 6, "#fff", 2);
      oval(-33, -38, 2.4, 3, NK, 0);
      blob([2, 2, 14, -30 * f - 8, 44, -44 * f, 36, 6], "#e8eefc", L);
    } else if (k === "shoe" || k === "shoe2") {
      c.scale(k === "shoe" ? 1 : -1, 1);
      blob([-44, -28, -14, -30, -4, -10, 34, -2, 46, 16, 44, 24, -44, 24], "#fff", L);
      box(-46, 17, 92, 11, RED, L, 4);
      [-10, 0, 10].forEach((x) => line([x - 8, -14 + x * 0.5, x + 5, -20 + x * 0.6], 4, NK));
      [-36, -18, 0, 18, 36].forEach((x) => box(x - 4, 27, 8, 8, NK, 0, 2));
      [
        [-30, -44],
        [-18, -52],
        [-40, -56],
      ].forEach(([x, y], i) => line([x, y, x + 5, y - 7, x, y - 14, x + 5, y - 21], 3.4, "#8fdd4a", 3, 1));
    } else if (k === "tuba") {
      c.beginPath();
      c.ellipse(4, 8, 30, 36, 0.2, 0, TAU);
      c.lineWidth = 23;
      c.strokeStyle = NK;
      c.stroke();
      c.lineWidth = 15;
      c.strokeStyle = GLD;
      c.stroke();
      line([-14, -18, -22, -44], 15, GLD, L * 2);
      oval(-24, -48, 34, 17, GLD, L, -0.25);
      oval(-24, -49, 24, 10, "#b5700d", 0, -0.25);
      [0, 11, 22].forEach((x) => box(x - 4, -6, 8, 26, "#ffe88a", 2.6, 3));
    } else if (k === "couch") {
      box(-46, -34, 92, 44, "#b04be0", L, 14);
      line([0, -32, 0, 6], 3, NK);
      box(-56, -14, 24, 42, "#c869f2", L, 10);
      box(32, -14, 24, 42, "#c869f2", L, 10);
      box(-34, 2, 68, 18, "#d98bff", L, 6);
      [-46, 46].forEach((x) => box(x - 5, 27, 10, 9, "#7a4a2a", 2.6, 2));
      put(14, -2, 1, -0.4, () => box(-9, -5, 18, 10, "#2b2b3a", 2, 2));
    } else if (k === "man") {
      c.rotate(-0.25);
      const K = S.kt[1];
      tguy(0, 52, 108, {
        ns: 1,
        top: "jersey",
        sh: S.mc[1][0],
        pt: "#fff",
        num: 81,
        nc: "#fff",
        f: { sk: SKN[1], hr: "locs", eye: "wide", mo: "open", op: 1, sweat: 1 },
        hands: [
          [-22, -72],
          [20, -46],
        ],
        feet: [
          [-20, -10],
          [22, -16],
        ],
        held: (h) => put(h[1][0], h[1][1], 0.3, 0.4, () => thing("ball", S)),
      });
      return K;
    } else if (k === "bus") {
      box(-50, -44, 100, 78, GLD, 2.4, 9);
      box(-42, -36, 84, 32, "#aeeaff", 2.2, 5);
      line([0, -36, 0, -4], 2.2, NK);
      box(-30, -43, 60, 8, NK, 0, 3);
      c.font = tf(6.4);
      txt("NOT IN SERVICE", 0, -38.6, 6.8, "#7dff8a");
      tface(-22, -14, 9.5, { sk: SKN[3], hr: "cap", hat: "#2d58d6", eye: "wide", mo: "open", op: 1, k: 1.4 });
      [-1, 1].forEach((d) => (oval(d * 36, 12, 7, 7, "#fff", 2.2), box(d * 33 - 7, 32, 14, 13, NK, 0, 4)));
      box(-22, 5, 44, 15, "#3b3350", 2.2, 3);
      [-14, -5, 5, 14].forEach((x) => line([x, 8, x, 17], 2.4, "#cfd8f2"));
      box(-48, 23, 96, 8, "#fff", 2.2, 3);
      line([-52, -30, -58, -22, -56, -10], 2.4, NK, 0, 1);
      line([52, -30, 58, -22, 56, -10], 2.4, NK, 0, 1);
    }
  };
  toon(
    "zone",
    {
      n: "No fly zone",
      go: "Tap it before it lands",
      pcgo: "Click it before it lands",
      why: "Nothing lands in his zone. Their quarterback has run out of footballs and he is not stopping.",
      pos: [8, 6],
      unit: "pd",
      how: "Tap whatever is about to land in your zone and he swats it back. Big things take more than one.",
      pc: "Click whatever is about to land in your zone and he swats it back. Big things take more than one. Leave the pies alone. His grandma made those.",
      tx: [
        "There is a couch in his zone and he has started paying rent on it.",
        "Most of it went back. The goose stayed.",
        "Nothing landed. Their quarterback went home in socks.",
        "He returned a bus. The city would like a word, and an autograph.",
      ],
    },
    {
      init(S) {
        S.o_ = [];
        S.n = 0;
        S.nx = 0.35;
        S.pt = 0;
        S.air = S.keys ? AIRK : AIR;
        S.max = S.air.reduce((a, b) => a + (b[0] === "pie" ? 0 : Math.min(3, b[4])), 0);
        S.jp = { t: -9, x: 0, y: 0 };
        S.ld = [];
        S.dz = -9;
        S.lk = -9;
        S.sk_ = (lv(S, 1.2, 0.94, 0.86) / (0.75 + deep(S) * 0.25)) * (S.keys ? 0.68 : 1);
      },
      hz: (S) => S.H * 0.36,
      // where a thing is and how big it looks
      at(S, o) {
        const p = o.p,
          hz = this.hz(S),
          x0 = S.W / 2,
          x1 = S.W / 2 + o.x * Math.min(S.W * 0.5 - 52 * S.u, 330 * S.u),
          k = Math.pow(p, 1.5),
          y1 = S.H * 0.8;
        return [
          x0 + (x1 - x0) * k,
          hz - 26 * S.u + (y1 - hz) * p * p - Math.sin(p * Math.PI) * S.H * 0.17,
          (0.16 + 0.84 * Math.pow(p, 1.35)) * S.u * (o.s / 100),
        ];
      },
      step(S, dt) {
        S.ld.forEach((l) => (l.t += dt));
        S.o_ = S.o_.filter((o) => {
          if (o.b != null) return (o.b += dt * 2.1) < 1;
          return 1;
        });
        if (S.q != null) return;
        S.nx -= dt;
        if (S.nx <= 0 && S.n < S.air.length) {
          const [k, s, T, g, hp] = S.air[S.n],
            say = S.keys ? S.air[S.n][7] : AIRQ[S.n],
            h = hsh(S.seed, S.n * 3 + 1),
            sd = (S.n + S.seed) % 2 ? 1 : -1;
          S.o_.push({ k, s, T: T * S.sk_, hp, m: hp, i: S.n, p: 0, x: k === "bus" ? 0 : sd * (0.12 + h * 0.86), r: hsh(S.seed, S.n + 50) * 6 });
          if (say) S.sy = [say, S.ct];
          S.th = S.ct;
          S.n++;
          S.nx = g * S.sk_;
          sfx("cut");
        }
        S.o_.forEach((o) => {
          if (o.b != null) return;
          // a hit on something heavy only slows it down
          o.v = Math.min(1, (o.v == null ? 1 : o.v) + dt * 2.4);
          o.p = Math.max(0, o.p + (dt / o.T) * o.v);
          if (o.p < 1) return;
          o.b = 1;
          const [x, y] = this.at(S, o);
          S.ld.push({ k: o.k, x, y: y + 30 * S.u, s: (o.s / 100) * S.u, t: 0, r: (o.i % 2 ? 1 : -1) * 0.35 });
          if (S.ld.length > 4) S.ld.shift();
          if (o.k === "pie") return pop(S, S.air[o.i][6], S.W / 2, S.H * 0.6, 1, 0.72);
          S.pt += (o.m - o.hp) * 0.4 - (S.keys ? Math.min(3, o.m) / 3 : 0); // on a computer what lands also costs
          pop(S, S.air[o.i][6], S.W / 2, S.H * 0.6, 0, 0.72);
          S.shake = 0.14;
          sfx("groan");
        });
        S.hint = "";
        if (S.n >= S.air.length && !S.o_.length)
          end(S, cl(S.pt / S.max, 0, 1), ["Everything landed", "Some of it stayed out", "Clean air", "He sent back a bus"]);
      },
      bar: (S) => ["Things to throw", 1 - S.n / S.air.length],
      tap(S, X, Y) {
        if (S.q != null || S.t < S.lk) return;
        let b = null,
          bd = 1e9;
        S.o_.forEach((o) => {
          if (o.b != null || o.p < 0.36) return;
          const [x, y, s] = this.at(S, o),
            d = Math.hypot(X - x, Y - y) - Math.max(s * 52, (S.keys ? 38 : 46) * S.u);
          if (d < (S.keys ? 8 : 14) * S.u && d - o.p * 40 < bd) ((bd = d - o.p * 40), (b = o));
        });
        S.jp = { t: S.ct, x: X, y: Y, ok: !!b };
        S.lk = S.t + (b ? 0.05 : 0.3);
        if (!b) {
          pop(S, "Air", X, Y - 20 * S.u, 0, 0.6);
          return sfx("cut");
        }
        const [x, y] = this.at(S, b);
        b.hp--;
        S.bg_ = { x, y, t: S.ct, big: b.k === "bus" ? 1.6 : 1 };
        if (b.k === "pie") {
          S.pt -= 2.4;
          b.b = 0;
          b.f = [x, y];
          S.shake = 0.15;
          sfx("groan");
          return pop(S, S.air[b.i][5], S.W / 2, S.H * 0.6, 0, 0.9);
        }
        S.pt += 1 / Math.max(1, b.m / Math.min(3, b.m));
        S.shake = b.m > 1 ? 0.12 : 0.05;
        sfx("hit");
        if (b.hp > 0) {
          b.v = b.k === "bus" ? -0.25 : -0.5;
          pop(S, b.k === "bus" ? ["Beep", "BEEP", "Not a stop", "Exact change"][b.hp - 1] : ["Again", "Again"][0], x, y - 50 * S.u, 1, 0.8);
        } else {
          b.b = 0;
          b.f = [x, y];
          if (b.i % 3 === 2 || b.k === "bus" || b.k === "goose") S.dz = S.ct + 0.45;
          pop(S, S.air[b.i][5], S.W / 2, S.H * 0.6, 1, b.k === "bus" ? 1.15 : 0.8);
        }
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          hz = this.hz(S),
          [A, B] = S.mc[0];
        flat(S, "nfz", () => {
          sky(hz);
          cloud(W * 0.14, H * 0.07, 0.9 * u);
          cloud(W * 0.88, H * 0.11, 1.1 * u);
          bush(hz, W, 56 * u, "#1fa85a", 6);
          c.fillStyle = "#43cf5b";
          c.fillRect(0, hz, W, H);
          c.fillStyle = "#35bd4f";
          for (let i = 0; i < 6; i += 2)
            c.fillRect(0, hz + (H - hz) * Math.pow(i / 6, 1.6), W, (H - hz) * (Math.pow((i + 1) / 6, 1.6) - Math.pow(i / 6, 1.6)));
          line([0, hz, W, hz], 3.6 * u, NK);
          // his patch of grass, taped off
          const w = Math.min(W * 0.5 - 8 * u, 390 * u),
            q = [X - w * 0.62, H * 0.68, X + w * 0.62, H * 0.68, X + w, H * 0.9, X - w, H * 0.9];
          poly(q, "#8df07a", 0);
          for (let i = 0; i < 4; i++) {
            const a = [q[i * 2], q[i * 2 + 1]],
              b = [q[(i * 2 + 2) % 8], q[(i * 2 + 3) % 8]];
            line([...a, ...b], 13 * u, NK);
            line([...a, ...b], 8 * u, GLD);
            const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (26 * u));
            for (let j = 0; j < n; j++)
              line(
                [
                  a[0] + ((b[0] - a[0]) * (j + 0.3)) / n,
                  a[1] + ((b[1] - a[1]) * (j + 0.3)) / n,
                  a[0] + ((b[0] - a[0]) * (j + 0.65)) / n,
                  a[1] + ((b[1] - a[1]) * (j + 0.65)) / n,
                ],
                8 * u,
                NK,
              );
          }
          slab("NO FLY", X - w * 0.59, H * 0.79, 27 * u, "#fff", NK, -0.06);
          slab("ZONE", X + w * 0.57, H * 0.79, 27 * u, "#fff", NK, 0.06);
        });
        // the man with the arm and his shrinking pile
        const thr = S.ct - (S.th || -9) < 0.25,
          diz = S.ct < S.dz + 0.9 && S.ct > S.dz;
        for (let i = 0; i < Math.max(0, 8 - S.n * 0.6); i++)
          box(
            X + (44 + (i % 3) * 17 - (i > 2 ? -8 : 0) - (i > 5 ? -8 : 0)) * u,
            hz + (14 - Math.floor(i / 3) * 15) * u,
            16 * u,
            15 * u,
            ["#ff8a2a", "#22c4b8", "#b04be0", "#fff"][i % 4],
            2.6 * u,
            3,
          );
        tguy(X, hz + 34 * u, 112 * u, {
          top: "jersey",
          sh: S.mc[1][0],
          pt: "#fff",
          num: 7,
          nc: "#fff",
          rot: diz && !S.calm ? Math.sin(S.ct * 16) * 0.16 : 0,
          shoe: S.n > 9 ? SKN[0] : "#fff",
          hands: thr
            ? [
                [-24, -50],
                [6, -112],
              ]
            : [
                [-20, -34],
                [26, -70 + (S.calm ? 0 : Math.sin(S.ct * 9) * 5)],
              ],
          f: { sk: SKN[0], hr: "fade", br: diz ? -1 : 1, mo: diz ? "wob" : thr ? "teeth" : "open", op: 0.6, sweat: S.n > 7 },
        });
        if (diz) dizzy(S, X, hz - 86 * u, 22 * u);
        if (S.sy && S.ct - S.sy[1] < 1.3 && S.q == null)
          bub(S.sy[0], X - Math.min(108 * u, W * 0.27), H * 0.2, 170 * u, 22 * u, X - 16 * u, hz - 62 * u);
        // what already landed stays landed
        S.ld.forEach((l) => put(l.x, l.y, l.s * 0.9, l.r + (S.calm ? 0 : Math.exp(-l.t * 5) * Math.sin(l.t * 30) * 0.3), () => thing(l.k, S)));
        // him, on a trampoline
        const j = S.ct - S.jp.t,
          k = j < 0.09 ? j / 0.09 : j < 0.36 ? 1 - (j - 0.09) / 0.27 : 0,
          bn = S.calm ? 0 : Math.abs(Math.sin(S.ct * 5)),
          by = H * 0.955,
          h = 210 * u,
          px = X + (S.jp.x - X) * k * 0.82,
          py = by - bn * 16 * u + (Math.min(by, S.jp.y + h * 1.02) - by) * k;
        [-1, 1].forEach((d) => line([X + d * 74 * u, by + 4 * u, X + d * 88 * u, by + 44 * u], 8 * u, "#dfe6f5", 6 * u));
        oval(X, by + 4 * u, 104 * u, 21 * u, "#2d58d6", 3.6 * u);
        oval(X, by + 4 * u + (1 - bn) * 3 * u, 82 * u, 14 * u, NK, 0);
        // everything in the air, far ones first
        const fly = [...S.o_].sort((a, b) => (a.b != null ? 0 : a.p) - (b.b != null ? 0 : b.p));
        fly.forEach((o) => {
          let [x, y, s] = this.at(S, o);
          if (o.b != null && o.f) {
            // on its way back where it came from
            const q = o.b;
            x = o.f[0] + (X - o.f[0]) * q;
            y = o.f[1] + (hz - 20 * u - o.f[1]) * q - Math.sin(q * Math.PI) * 120 * u;
            s *= 1 - q * 0.8;
          } else if (o.b != null) return;
          else {
            // its shadow says where, and turns red when it is time
            const lx = X + o.x * Math.min(W * 0.5 - 52 * u, 330 * u) * Math.pow(o.p, 0.8);
            if (o.p > 0.3)
              oval(
                lx,
                hz + (H * 0.83 - hz) * Math.pow(o.p, 1.2),
                o.s * 0.52 * u * o.p,
                o.s * 0.17 * u * o.p,
                o.k === "pie" ? "rgba(20,90,200,.45)" : o.p > 0.72 ? "rgba(240,40,30,.65)" : "rgba(10,50,20,.4)",
                0,
              );
          }
          const big = /bus|man|couch/.test(o.k);
          put(
            x,
            y,
            s,
            S.calm
              ? 0
              : big
                ? Math.sin(S.ct * 9) * 0.06
                : /goose|pie/.test(o.k)
                  ? Math.sin(S.ct * 7) * 0.12
                  : o.r + S.ct * (o.b != null ? 16 : 4) * (o.i % 2 ? 1 : -1),
            () => thing(o.k, S, o.p > 0.6),
          );
          if (o.m > 1 && o.b == null && o.p > 0.4)
            for (let i = 0; i < o.m; i++) oval(x + (i - (o.m - 1) / 2) * 20 * u, y - s * 62, 7 * u, 7 * u, i < o.hp ? RED : "#fff", 3 * u);
        });
        const up = k > 0.05;
        tguy(px, py, h, {
          bk: 1,
          ns: 1,
          top: "jersey",
          sh: A,
          pt: B === "#ece4d2" ? "#fff" : B,
          num: mno(S),
          nc: S.kt[0].num,
          rot: up ? cl((S.jp.x - X) / W, -0.5, 0.5) * k : 0,
          hands: up
            ? [
                [-24, -58],
                [cl((S.jp.x - px) / (h / 100), -26, 26), -122],
              ]
            : [
                [-29, -66 - bn * 8],
                [29, -66 - bn * 8],
              ],
          feet: up
            ? [
                [-14, -8],
                [12, -16],
              ]
            : null,
          gl: GLD,
          f: { sk: msk(S), hr: "fade", back: 1 },
        });
        if (S.bg_ && S.ct - S.bg_.t < 0.16) {
          const q = (S.ct - S.bg_.t) / 0.16;
          bang(S.bg_.x, S.bg_.y, (44 + q * 46) * u * S.bg_.big, q < 0.5 ? "#fff" : GLD);
        }
      },
      bot(S, p) {
        if (S.t < (S.bz || 0)) return;
        const o = S.o_
          .filter((o) => o.b == null && o.p > 0.5 + p.rt * 0.5 && (o.k !== "pie" || slip(S, "pie" + o.i, p.er * 2)))
          .sort((a, b) => b.p - a.p)[0];
        if (!o) return;
        S.bz = S.t + 0.13 + p.rt * 0.35;
        const [x, y] = this.at(S, o),
          m = slip(S, "z" + o.i + "," + o.hp, p.er * 1.5) ? 130 * S.u : 0;
        return { x: x + (x > S.W / 2 ? -m : m) + nz(S, "zx" + o.i, p.sd * 80), y: y + nz(S, "zy" + o.i, p.sd * 80) };
      },
    },
    1,
  );

  // ---- dummies on springs, and the one man out there who is not a dummy
  // each row: [kind, x, how it moves, what is said when hit, when missed]
  const GRDR = [
    [["d", -0.45, 0, "BOING", "He waved at you"]],
    [["d", 0.5, 0, "Good night", "Swing and a miss"]],
    [["d", 0, "slide", "Hold still. Thanks", "He slid right by you"]],
    [
      ["d", -0.55, 0, "Down he goes", "Still standing"],
      ["c", 0.4, 0, "THAT WAS COACH"],
    ],
    [
      ["d", -0.24, 0, "Twins", "Missed a twin"],
      ["d", 0.24, 0, "Both of them", "Missed a twin"],
    ],
    [["w", 0.6, 0, "Not the hair", "She kept the wig on"]],
    [
      ["d", 0.5, 0, "Nap time", "He is fine back there"],
      ["c", -0.75, "walk", "HE HAD COFFEE"],
    ],
    [["b", -0.5, "juke", "Ankles: intact", "Juked by foam"]],
    [
      ["d", -0.6, 0, "Fore", "Missed the easy one"],
      ["g", 1.5, "cart", "THAT CART IS A RENTAL"],
    ],
    [
      ["h", 0.48, 0, "Just the hat, not the man", "That one was a dummy"],
      ["s", -0.48, 0, "HE IS IN THE SUIT"],
    ],
    [["d", -0.6, 0, "One", "One got away"]],
    [["d", 0, 0, "Two", "Two got away"]],
    [["d", 0.6, 0, "Three. A set", "Three got away"]],
    [["k", 0, "skate", "Kickflip denied", "He landed it"]],
    [
      ["c", -0.62, 0, "WRONG COACH TOO"],
      ["d", 0, 0, "Threaded it", "Right between them"],
      ["c", 0.62, 0, "HIS BROTHER CAME TO VISIT"],
    ],
    [["D", 0, 0, "GOOD NIGHT, DAVE", "Dave wins again"]],
  ];
  const foam = (S, k, o = {}) => {
    // feet at 0, 0, about 100 tall; k is what it is wearing
    const L = 3,
      col = { w: "#ff5fa8", b: "#22c4b8", h: "#ff8a2a", k: "#b04be0", D: RED }[k] || ["#2f7bff", RED, "#ff8a2a"][(o.i || 0) % 3],
      w = o.w || 0;
    if (k === "k") {
      box(-26, -9, 52, 7, "#ffb52e", L, 3);
      [-16, 16].forEach((x) => oval(x, 0, 5, 5, "#fff", L));
    } else oval(0, 0, 25, 7, "#4b4568", L);
    for (let i = 0; i < 4; i++) line([-10 + w * i * 1.5, -5 - i * 5, 10 + w * i * 1.5, -8 - i * 5], 4, "#dfe6f5", 4, 1);
    c.save();
    c.translate(w * 6, -25);
    c.rotate(w * 0.24);
    if (k === "w") blob([-32, -20, -34, -74, 0, -94, 34, -74, 32, -20, 20, -34, -20, -34], GLD, L);
    box(-23, -76, 46, 78, col, L, 17);
    box(-23, -16, 46, 9, "#fff", L * 0.7);
    // the face somebody gave it with a marker
    const hit = o.hit;
    [-1, 1].forEach((d) => {
      if (hit) (line([d * 9 - 5, -58, d * 9 + 5, -48], 3.4, NK), line([d * 9 + 5, -58, d * 9 - 5, -48], 3.4, NK));
      else (oval(d * 9, -53, 7.5, 9, "#fff", L * 0.8), oval(d * 9 + 1, -51, 3, 4, NK, 0));
    });
    if (hit) oval(0, -34, 6, 7, NK, 0);
    else if (k === "D") line([-12, -32, -6, -36, 0, -32, 6, -36, 12, -32], 3.4, NK, 0, 1);
    else (blob([-12, -40, 12, -40, 7, -29, -7, -29], "#fff", L * 0.8), line([0, -40, 0, -29], 2, NK));
    if (k === "D") {
      [-1, 1].forEach((d) => line([d * 17, -68, d * 4, -62], 4.6, NK));
      c.font = tf(11);
      slab("BIG DAVE", 0, -11, 11, "#fff");
    }
    if (k === "w")
      (blob([-26, -62, -22, -84, 0, -90, 22, -84, 26, -62, 8, -72, -8, -72], GLD, L),
        [-1, 1].forEach((d) => line([d * 13, -63, d * 17, -68], 2.6, NK)));
    if (k === "h" || o.hat)
      (blob([-24, -70, -20, -90, 0, -96, 20, -90, 24, -70], S.mc[0][0], L),
        blob([-25, -72, 0, -76, 25, -72, 28, -64, 0, -67, -28, -64], dk(S.mc[0][0], 0.35), L));
    if (k === "b") put(26, -32, 0.34, -0.5, () => thing("ball", S));
    if (k === "k") (box(-19, -58, 38, 12, NK, L, 5), line([-14, -55, -6, -55], 2.4, "#fff"));
    c.restore();
  };
  toon(
    "grd",
    {
      n: "Dummies and one coach",
      go: "Slide into the dummies, not coach",
      pcgo: "Steer into the dummies, not coach",
      why: "The dummies are on springs. The man with the coffee is not.",
      pos: [6],
      unit: "rd",
      how: "He runs by himself. Slide him left and right, flatten every dummy, and go around the coach.",
      pc: "He runs by himself. Steer with left and right, flatten every dummy, and go around the coach.",
      tx: [
        "He hit the coach, the coach's brother and a rental. The dummies are undefeated.",
        "A few dummies got up and took his spot on the depth chart.",
        "Foam everywhere. Coach finished his coffee.",
        "He put Big Dave in the parking lot. Coach is dry and very proud.",
      ],
    },
    {
      init(S) {
        S.x = 0;
        S.tx = 0;
        S.vx = 0;
        S.kd = [0, 0];
        S.z = 0; // rows gone by
        S.m_ = hsh(S.seed, 3) < 0.5 ? -1 : 1;
        S.rw = GRDR.map((r, i) =>
          r.map((d, j) => ({
            k: d[0],
            x0: d[1] * S.m_,
            mv: d[2],
            y: d[3],
            n: d[4],
            i,
            j,
            z: i + 1.55 + (i > 12 ? 0.1 : 0) + (d[0] === "D" ? 0.7 : 0),
            st: 0,
          })),
        );
        S.all = S.rw.flat();
        S.nd = S.all.filter((d) => !/[cgs]/.test(d.k)).length;
        S.hits = S.oops = 0;
        S.v = lv(S, 0.93, 1.1, 1.2) * (0.8 + deep(S) * 0.2);
        S.fy = [];
      },
      // x of a row's man right now, by how far off he is
      wx(S, d) {
        const z = d.z - S.z,
          m = Math.sign(d.x0) || S.m_;
        if (d.mv === "slide") return Math.sin(z * 2.1 + 0.4) * 0.6 * S.m_;
        if (d.mv === "skate") return Math.sin(z * 2.6 + 1) * 0.72 * S.m_;
        if (d.mv === "walk") return d.x0 + S.m_ * cl(3.4 - z, 0, 4) * 0.2;
        if (d.mv === "cart") return d.x0 - m * cl(3.6 - z, 0, 5) * 0.36;
        if (d.mv === "juke") return d.x0 * (1 - 2 * ease(cl((1.9 - z) / 0.55, 0, 1)));
        return d.x0;
      },
      hw: (S) => Math.min(S.W * 0.5 - 34 * S.u, 300 * S.u),
      pr(S, x, z) {
        const k = 1 / (1 + Math.max(-0.7, z) * 0.62),
          hz = S.H * 0.3;
        return [S.W / 2 + x * this.hw(S) * k, hz + (S.H * 0.86 - hz) * k, k];
      },
      step(S, dt) {
        S.fy = S.fy.filter(
          (f) => ((f.vy += 1500 * S.u * dt), (f.x += f.vx * dt), (f.y += f.vy * dt), (f.r += f.vr * dt), (f.s *= 1 - dt * 0.7), f.y < S.H * 1.3),
        );
        if (S.q != null) return;
        const ky = S.kd[1] - S.kd[0],
          x = S.x;
        if (ky) S.tx = cl(S.x + ky * 0.35, -1, 1);
        else if (S.ky) S.tx = S.x;
        S.ky = ky;
        S.x += cl(S.tx - S.x, -2.5 * dt, 2.5 * dt);
        S.vx += ((S.x - x) / Math.max(dt, 0.001) - S.vx) * Math.min(1, dt * 14);
        // the last yard before Dave takes its time
        const D = S.all[S.all.length - 1],
          sl = !S.calm && D.st === 0 && D.z - S.z < 0.5 ? 0.42 : 1;
        S.z += dt * S.v * sl;
        S.all.forEach((d) => {
          if (d.st || d.z > S.z) return;
          const wx = this.wx(S, d),
            e = Math.abs(wx - S.x),
            co = /[cgs]/.test(d.k),
            r = d.k === "D" ? 0.55 : d.k === "g" ? 0.3 : co ? 0.2 : 0.29,
            [px, py] = this.pr(S, wx, 0);
          d.st = e < r ? 1 : 2;
          if (d.st === 1) {
            const dir = Math.sign(wx - S.x) || (d.i % 2 ? 1 : -1);
            S.fy.push({
              k: d.k,
              i: d.i,
              x: px,
              y: py,
              vx: dir * (260 + hsh(d.i, 4) * 200) * S.u,
              vy: (d.k === "D" ? -1050 : -820) * S.u,
              r: 0,
              vr: dir * 9,
              s: d.k === "D" ? 2.3 : 1.35,
            });
            S.bg_ = { x: (px + S.W / 2 + S.x * this.hw(S)) / 2, y: py - 90 * S.u, t: S.ct, c: co };
            pop(S, d.y, S.W / 2, S.H * 0.2, !co, d.k === "D" ? 1.2 : co ? 0.86 : 0.9);
            S.shake = d.k === "D" ? 0.35 : 0.14;
            if (co) S.oops++;
            else S.hits++;
            sfx(co ? "groan" : "hit");
          } else if (!co) {
            pop(S, d.n, S.W / 2, S.H * 0.2, 0, 0.72);
            sfx("cut");
          }
        });
        S.hint = "";
        if (D.st && S.z > D.z + 0.5)
          end(S, cl(S.hits / S.nd - S.oops * 0.13, 0, 1), [
            "The dummies won",
            "Some foam, some coach",
            "Foam everywhere",
            "Dave is in the parking lot",
          ]);
      },
      bar: (S) => ["To Big Dave", cl(S.z / S.all[S.all.length - 1].z, 0, 1)],
      to(S, X) {
        S.tx = cl((X - S.W / 2) / this.hw(S), -1, 1);
      },
      tap(S, X) {
        this.to(S, X);
      },
      drag(S, X) {
        this.to(S, X);
      },
      key(S, k) {
        if (k === "ArrowLeft") S.kd[0] = 1;
        if (k === "ArrowRight") S.kd[1] = 1;
      },
      keyup(S, k) {
        if (k === "ArrowLeft") S.kd[0] = 0;
        if (k === "ArrowRight") S.kd[1] = 0;
      },
      // the man who should not be tackled
      coach(S, d, x, y, h) {
        const near = d.z - S.z < 1.6,
          A = S.mc[0][0],
          f = {
            sk: d.i > 12 && d.j ? SKN[4] : SKN[3],
            hr: "cap",
            hat: A,
            brd: "stache",
            hc: "#e6e2ee",
            br: near ? -1 : 0.6,
            eye: near ? "wide" : 0,
            mo: near ? "open" : "frown",
            op: 1,
            sweat: near,
          };
        if (d.k === "g") {
          put(x, y, h / 100, 0, () => {
            line([-34, -20, -30, -92], 4, "#dfe6f5", 4);
            line([34, -20, 30, -92], 4, "#dfe6f5", 4);
            c.save();
            c.translate(0, -18);
            tguy(0, 6, 92, {
              ns: 1,
              nolegs: 1,
              top: "tee",
              sh: "#fff",
              hands: [
                [-14, -44],
                [12, -44],
              ],
              f,
            });
            c.restore();
            box(-46, -40, 92, 30, "#fff", 3, 8);
            box(-46, -26, 92, 7, A, 0);
            box(-42, -98, 84, 9, A, 3, 4);
            [-30, 30].forEach((q) => (oval(q, -6, 11, 11, NK, 0), oval(q, -6, 5, 5, "#dfe6f5", 0)));
          });
          return;
        }
        if (d.k === "s") {
          // he thought it would be funny
          put(x, y, h / 100, near && !S.calm ? Math.sin(S.ct * 40) * 0.04 : 0, () => {
            [-9, 9].forEach((q) => (line([q, -22, q, -4], 8, SKN[3], 5), blob([q - 7, -6, q + 7, -6, q + 9, 2, q - 8, 2], "#fff", 3)));
            box(-25, -98, 50, 78, "#2f7bff", 3, 17);
            box(-25, -40, 50, 9, "#fff", 2);
            oval(0, -70, 17, 18, NK, 0);
            tface(0, -69, 14, { ...f, hr: "bald", k: h / 100 });
            line([24, -52, 38, -46, 36, -62], 7, SKN[3], 5, 1);
            box(30, -76, 13, 16, "#fff", 2.6, 3);
          });
          return;
        }
        tguy(x, y, h, {
          top: "tee",
          sh: "#fff",
          pt: "#c98a3c",
          w: 1.15,
          run: d.mv === "walk" && !S.calm ? S.ct * 9 : null,
          f,
          hands: near
            ? [
                [-25, -84],
                [25, -70],
              ]
            : [
                [-14, -42],
                [22, -46],
              ],
          held: (q) => {
            box(q[1][0] - 5, q[1][1] - 15, 11, 14, "#fff", 2.4, 2);
            box(q[1][0] - 5, q[1][1] - 10, 11, 5, "#8a4b2a", 0);
            put(q[0][0], q[0][1], 1, near ? -0.5 : 0, () => box(-8, -16, 16, 20, "#c98a3c", 2.4, 2));
          },
          body: () => (line([-5, -60, 0, -47, 5, -60], 1.8, RED), oval(0, -45, 3, 3, GLD, 1.6)),
        });
      },
      draw(S) {
        const { W, H, u } = S,
          X = W / 2,
          [A, B] = S.mc[0],
          hz = H * 0.3;
        flat(S, "dmy", () => {
          sky(hz);
          cloud(W * 0.18, H * 0.07, 0.9 * u);
          cloud(W * 0.8, H * 0.13, 1.1 * u);
          bush(hz, W, 58 * u, "#1fa85a", 9);
          c.fillStyle = "#43cf5b";
          c.fillRect(0, hz, W, H);
          line([0, hz, W, hz], 3.6 * u, NK);
        });
        // the grass comes at you
        for (let i = 14; i >= 0; i--) {
          const z = i - (S.z % 1) * 1 - 0.5,
            a = this.pr(S, 0, z)[1],
            b = this.pr(S, 0, z + 0.5)[1];
          c.fillStyle = "#35bd4f";
          c.fillRect(0, b, W, a - b);
          const [, y, k] = this.pr(S, 0, z);
          [-1, 1].forEach((d) => {
            const x = X + d * (this.hw(S) + 26 * u) * k;
            c.fillStyle = "#fff";
            poly([x - 4 * u * k, y, x + 4 * u * k, y, X + d * (this.hw(S) + 26 * u) * this.pr(S, 0, z + 0.5)[2], b], "#fff", 0);
          });
        }
        const dr = (d) => {
          const z = d.z - S.z;
          if (d.st === 1 || z > 6.5 || z < -0.62) return;
          const [x, y, k] = this.pr(S, this.wx(S, d), z),
            h = (d.k === "D" ? 330 : 172) * u * k,
            pop_ = cl((6.5 - z) * 3, 0, 1);
          if (/[cgs]/.test(d.k)) return this.coach(S, d, x, y, h * 1.06 * pop_);
          oval(x, y, h * 0.3, h * 0.07, "rgba(10,50,20,.35)", 0);
          put(x, y, (h / 100) * pop_, 0, () =>
            foam(S, d.k, { i: d.i, w: S.calm ? 0 : Math.sin(S.ct * (d.st ? 22 : 7) + d.i) * (d.st ? 1.1 : 0.45) }),
          );
        };
        const L = [...S.all].sort((a, b) => b.z - a.z);
        L.filter((d) => d.z >= S.z).forEach(dr);
        // him, all shoulder
        const px = X + S.x * this.hw(S),
          bh = S.bg_ && S.ct - S.bg_.t < 0.2;
        tguy(px, H * 0.93, 236 * u, {
          bk: 1,
          run: S.q != null || S.calm ? (S.calm ? S.ct * 5 : null) : S.ct * 15,
          top: "jersey",
          w: 1.12,
          sh: A,
          pt: B === "#ece4d2" ? "#fff" : B,
          num: mno(S),
          nc: S.kt[0].num,
          rot: cl(S.vx * 0.09, -0.22, 0.22),
          hands:
            S.q != null
              ? [
                  [-28, -96],
                  [28, -96],
                ]
              : bh
                ? [
                    [-32, -70],
                    [32, -70],
                  ]
                : null,
          gl: GLD,
          f: { sk: msk(S), hr: "locs", back: 1 },
        });
        L.filter((d) => d.z < S.z).forEach(dr);
        S.fy.forEach((f) =>
          put(f.x, f.y - 60 * u, f.s * u, S.calm ? 0.4 : f.r, () => {
            c.translate(0, 45);
            if (/[cgs]/.test(f.k)) {
              tguy(0, 0, 100, {
                ns: 1,
                top: "tee",
                sh: "#fff",
                pt: "#c98a3c",
                hands: [
                  [-28, -80],
                  [28, -80],
                ],
                feet: [
                  [-22, -8],
                  [22, -12],
                ],
                f: { sk: SKN[3], hr: "bald", brd: "stache", hc: "#e6e2ee", eye: "wide", mo: "open", op: 1 },
              });
              [
                [40, -90],
                [52, -70],
                [46, -104],
              ].forEach(([x, y]) => oval(x, y, 5, 7, "#8a4b2a", 2));
            } else foam(S, f.k, { i: f.i, hit: 1 });
          }),
        );
        if (S.bg_ && S.ct - S.bg_.t < 0.17) {
          const q = (S.ct - S.bg_.t) / 0.17;
          bang(S.bg_.x, S.bg_.y, (60 + q * 56) * u, S.bg_.c ? RED : q < 0.5 ? "#fff" : GLD);
        }
        if (S.z < 1 && S.q == null) (way(px - 92 * u, H * 0.83, 23 * u, Math.PI, 1), way(px + 92 * u, H * 0.83, 23 * u, 0, 1));
      },
      bot(S, p) {
        // the next row he has seen: the middle of its dummies, or away from its coach
        const r = S.rw.find((r) => r[0].z > S.z + 0.02);
        if (!r || r[0].z - S.z > 2.6 - p.rt * 2) return p.keys ? { kh: "" } : null;
        const D = r.filter((d) => !/[cgs]/.test(d.k)),
          mx = (d) => (p.er > 0.05 && d.mv ? (this.wx(S, d) + d.x0) / 2 : this.wx(S, d)),
          id = "g" + r[0].i;
        let x = D.reduce((a, d) => a + mx(d), 0) / D.length + nz(S, id, p.sd * 2.4);
        if (slip(S, id, p.er * 1.5)) x += x > 0 ? -0.55 : 0.55;
        if (p.keys) return { kh: Math.abs(x - S.x) < 0.09 ? "" : x > S.x ? "ArrowRight" : "ArrowLeft" };
        return { x: S.W / 2 + x * this.hw(S), y: S.H * 0.8, hold: 1 };
      },
    },
    1,
  );

  /* ==================== which one, what it pays, and the cards ==================== */
  const wk = () => G.y * 100 + G.w,
    live = () => ARCADE.lab.S,
    UN = { ry: "Run game", px: "Pass game", rd: "Run defense", pd: "Pass defense" },
    sg = (v) => (v > 0 ? "+" : "-") + Math.abs(v),
    // exactly what an effect is, in words
    tell = (e) =>
      [
        ...(e.f || []).map(([k, v, h]) => `${UN[k]} ${sg(v)}${h ? " until halftime" : " all day"}.`),
        e.mo ? "You kick off with the momentum." : "",
        e.ball ? "You get the ball first." : "",
        e.fans ? `Fans ${sg(e.fans)}.` : "",
        e.room ? `Locker room ${sg(e.room)}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    fill = (t) =>
      t.replace(/\{(\w+)\}/g, (_, k) => {
        const p = { qb: [0], rb: [1], wr: [2], ol: [4], dl: [5], lb: [6], db: [7, 8], k: [9] }[k];
        return p ? sn(guyAt(p, k === "ol" ? G.w % 3 : 0).n) : k === "opp" ? T[opp()].n : k === "us" ? T[G.u].n : "";
      });
  // What kind of Saturday it is.
  function day(g) {
    const later = [];
    for (let w = G.w + 1; w < 15; w++) (G.s[w] || []).forEach((x) => x.h === G.u && !x.n && !x.k && later.push(x));
    const home = g.h === G.u && !g.n;
    return {
      home,
      road: g.a === G.u && !g.n,
      riv: isRiv(G.u, g.h === G.u ? g.a : g.h),
      night: ["day", "dusk", "night", "dusk", "night", "day"][(G.w + G.u) % 6] === "night",
      wx: weekWx(g).k,
      sen: home && G.w > 8 && G.w < 15 && !later.length,
      po: G.w > 13,
    };
  }
  // This week's offer, settled once. Nothing comes back until everything that fits has been offered.
  function offer() {
    const g = G && G.ph === "season" ? myGame() : null;
    if (!g) return null;
    if (G.pg && G.pg.w === wk()) return G.pg;
    const x = day(g),
      a = Object.keys(PRE)
        .map((k, i) => [k, PRE[k].on(x), hsh(G.y * 53 + G.w * 7 + G.u, i)])
        .filter((v) => v[1] > 0);
    // never twice in a season, and not again at all until the rest have had a turn
    if (!G.pgy || G.pgy[0] !== G.y) G.pgy = [G.y];
    const yr = a.filter((v) => !G.pgy.includes(v[0]));
    let f = yr.filter((v) => !(G.pgs || []).includes(v[0]));
    if (!f.length) {
      G.pgs = (G.pgs || []).slice(-4);
      f = yr.length ? yr : a.filter((v) => !G.pgs.includes(v[0]));
    }
    f.sort((p, q) => q[1] + q[2] * 0.8 - p[1] - p[2] * 0.8);
    const n = f.length > Math.max(1, 18 - G.w) ? 2 : 1;
    G.pg = { w: wk(), k: f.slice(0, n).map((v) => v[0]) };
    G.pgs = [...(G.pgs || []), ...G.pg.k].slice(-40);
    G.pgy.push(...G.pg.k);
    return G.pg;
  }
  const cp = () => {
    // filled in place: several hands hold on to it at once
    const d = { b: {}, s: [], g: {}, y: G.y };
    G.cp = G.cp || {};
    for (const k in d) if (G.cp[k] == null) G.cp[k] = d[k];
    return G.cp;
  };
  // Pay out a pregame game. Everything it says is everything it did.
  function settle(k, q, s) {
    const m = PRE[k],
      t = TIER(q),
      e = t > 2 ? m.win : t > 1 ? m.ok : t < 1 ? m.cost || {} : {},
      out = [];
    let won = null;
    if (t > 2) {
      won = ARCADE.give();
      if (!won) out.push("You already hold all the power-ups you can. You still get the rest.");
    }
    if (e.fans || e.room) bump({ fans: e.fans || 0, room: e.room || 0 });
    if (e.cash) G.cash += e.cash;
    const w = t ? tell(e) : "";
    if (w) out.unshift(w);
    if (t === 1) out.push("No gain, no harm.");
    Object.assign(G.pg, {
      d: k,
      r: [
        t,
        [w || (t ? "No gain, no harm." : "No harm on Saturday."), won ? `Power-up: ${ARCADE.PW[won].n}. ${ARCADE.PW[won].x}` : ""]
          .filter(Boolean)
          .join(" "),
      ],
      e: { f: e.f, mo: e.mo, ball: e.ball },
    });
    delete G.pg.st;
    dayC = [];
    if (s) {
      s.won = won;
      s.say = [fill(m.tx[t]), ...out].join(" ");
    }
  }
  const okS = (a) => a && a.w === wk();
  // Saturday effects, laid on with the game plan (applyPlan in game.js) so the odds on the screen already count them.
  const fx_ = (u) =>
    [...((okS(G.pg) && G.pg.e && G.pg.e.f) || []), ...((okS(G.cp) && G.cp.f) || [])].map(([k, v, h]) => (h ? [u, k, v, h] : [u, k, v]));
  function kick(L) {
    const p = okS(G.pg) && G.pg.e;
    if (!p) return;
    if (p.mo) addMo(L.u, p.mo);
    if (p.ball) L.p = L.f = L.u;
  }

  /* camps */
  const DN = { 5: "defensive lineman", 6: "linebacker", 7: "corner", 8: "safety" };
  // the man this camp is about: a defender who plays and still has room, not the same one all fall
  function pupil(k, n = 0) {
    const g = cp();
    if (g.y !== G.y) Object.assign(g, { g: {}, y: G.y });
    const a = CMP[k].pos
      .flatMap((p) => depth(G.u, p).slice(0, START[p] + 1))
      .filter((p) => !p.inj && (g.g[p.i] || 0) < 2 && p.o < 97)
      .sort((x, y) => hsh(x.i, wk()) - hsh(y.i, wk()));
    return a[n] || null;
  }
  function pay(k, q, s) {
    const g = cp(),
      m = CMP[k],
      t = TIER(q),
      off = G.ph === "off",
      best = g.b[k] || 0,
      out = [],
      up = (p) => {
        if (!p) return;
        p.o++;
        if (p.o > p.q) p.q = p.o;
        if (off) p.g = (p.g || 0) + 1;
        g.g[p.i] = (g.g[p.i] || 0) + 1;
        out.push(`${sn(p.n)}, ${DN[p.p]}, goes up a point to ${p.o}.`);
      };
    if (t > 1) {
      const a = pupil(k),
        b = off && t > 2 ? pupil(k, 1) : null;
      if (a) up(a);
      else out.push("Everybody at that spot has had his two points this year.");
      up(b);
      if (!off) {
        g.f = [[m.unit, t > 2 ? 3 : 1.5, ...(t > 2 ? [] : ["h"])]];
        g.w = wk();
        out.push(tell(g));
      }
    } else out.push(t ? "No gain this time." : "No gain. The film has been deleted.");
    if (q > best) g.b[k] = Math.round(q * 100) / 100;
    RC = {};
    LU = null;
    dayC = [];
    delete g.st;
    if (s) {
      s.word = `Grade: ${letter(q)}`;
      s.say = [fill(m.tx[t]), ...out, q > best && best ? `Your best here, up from ${letter(best)}.` : ""].filter(Boolean).join(" ");
    }
  }
  // This week's slot: the camps and the older drills in one rotation.
  function week(guest) {
    const g = cp(),
      w = wk();
    if (g.k && g.k[0] === w && (g.k[1] !== "visit" || guest)) return g.k[1];
    const a = [...Object.keys(CMP), "sled", "film", "gaunt", ...(guest ? ["visit"] : [])];
    if (!g.yk || g.yk[0] !== G.y) g.yk = [G.y];
    const yr = a.filter((k) => !g.yk.includes(k));
    let f = yr.filter((k) => !g.s.includes(k));
    if (!f.length) {
      g.s = g.s.slice(-4);
      f = yr.length ? yr : a.filter((k) => !g.s.includes(k));
    }
    f.sort((x, y) => hsh(a.indexOf(x) + G.y * 3, 77) + (CMP[x] ? 0 : 0.35) - hsh(a.indexOf(y) + G.y * 3, 77) - (CMP[y] ? 0 : 0.35));
    g.k = [w, f[0]];
    g.s = [...g.s, f[0]].slice(-30);
    g.yk.push(f[0]);
    return f[0];
  }
  // three days of spring ball, a different camp each day
  function spring() {
    if (!G || G.ph !== "off" || G.os !== 6 || !enabledA()) return null;
    const g = cp();
    if (!g.sp || g.sp[0] !== G.y) {
      const a = Object.keys(CMP).sort(
        (x, y) =>
          (g.s.lastIndexOf(x) - g.s.lastIndexOf(y)) * 2 + hsh(Object.keys(CMP).indexOf(x) + G.y, 5) - hsh(Object.keys(CMP).indexOf(y) + G.y, 5),
      );
      g.sp = [G.y, 0, a.slice(0, 3)];
    }
    return g.sp[1] < 3 ? g.sp[2][g.sp[1]] : null;
  }
  const enabledA = () => !!G && G.ar_on !== 0;

  // A small plate cut from the real scene, two seconds in.
  const PIC = {};
  function plate(k, w, h) {
    const id = [k, G.u, opp(), w, h].join();
    if (PIC[id]) return PIC[id];
    const cv = document.createElement("canvas"),
      d = Math.min(2, devicePixelRatio || 1),
      M = ARCADE.SC[k],
      S = ARCADE.lab.scene(k, {}),
      z = 330 / Math.min(w, h),
      snd = G.ar_snd;
    G.ar_snd = 0;
    Object.assign(S, { W: w * z, H: h * z, dpr: d / z, calm: true, seed: 11, phase: "live", dt: 0.016 });
    M.init(S);
    for (let i = 0; i < (M.pic || 1.6) * 60 && S.q == null; i++) {
      S.t += 0.0166;
      S.ct += 0.0166;
      M.step(S, 0.0166);
    }
    S.nt = [];
    cv.width = w * d;
    cv.height = h * d;
    const g = cv.getContext("2d");
    g.scale(d / z, d / z);
    M.draw(S, g);
    G.ar_snd = snd;
    return (PIC[id] = cv.toDataURL("image/jpeg", 0.85));
  }
  function preCard() {
    const p = offer(),
      g = myGame();
    if (!p || !enabledA() || (g && g.d)) return "";
    if (p.d) return p.r && p.d !== "no" ? `<section class="cp_pre done"><p><b>${PRE[p.d].n}:</b> ${p.r[1]}</p></section>` : "";
    return `<section class="cp_pre n${p.k.length}" aria-label="Before kickoff">${p.k
      .map(
        (k) =>
          `<button class="cp_t" data-a="cpgo|${k}"><img data-cp="${k}" alt=""><span><small>Before kickoff</small><b>${PRE[k].n}</b></span></button>`,
      )
      .join("")}<button class="cp_no" data-a="cpno" aria-label="Skip the pregame game">Skip</button></section>`;
  }
  const campCard = (k, sp) => {
    const m = CMP[k],
      p = pupil(k),
      b = cp().b[k];
    return `<section class="ar_wk cp_camp"><div class="ar_pic" aria-hidden="true"><img data-cp="${k}" alt=""></div><div><h2>${m.n}</h2><p>${sp ? `Spring ball, day ${cp().sp[1] + 1} of 3. ` : ""}${m.why}${p ? ` ${sn(p.n)} is up first.` : ""}${b ? ` Your best: ${letter(b)}.` : ""}</p><div class="row"><button class="p" data-a="${sp ? "cpsp" : "arwk"}">${sp ? "Run it" : "Run the camp"}</button><button class="q" data-a="${sp ? "cpsn" : "arno"}">${sp ? "Skip this day" : "Skip this week"}</button></div></div></section>`;
  };
  function play(k) {
    const p = offer();
    if (!p || p.d || !p.k.includes(k)) return;
    ARCADE.moment(
      k,
      {},
      ({ q }) => {
        settle(k, q, live());
        saveNow();
        return { good: q >= 0.6 };
      },
      {
        start() {
          Object.assign(G.pg, { d: k, st: 1 });
          saveNow();
        },
        skip: () => acts.cpno(),
        close: () => render(),
      },
    );
  }
  function camp(k, sp) {
    ARCADE.moment(
      k,
      { man: pupil(k) },
      ({ q }) => {
        pay(k, q, live());
        saveNow();
        return { good: q >= 0.6 };
      },
      {
        start() {
          if (sp) cp().sp[1]++;
          else G.ar_w = wk();
          cp().st = k;
          saveNow();
        },
        skip: () => (sp ? acts.cpsn() : A.arno()),
        close: () => render(),
      },
    );
  }
  const acts = {
    cpgo: (k) => play(k),
    cpno() {
      const p = offer();
      if (p && !p.d) p.d = "no";
      render();
      save();
    },
    cpsp() {
      const k = spring();
      if (k) camp(k, 1);
    },
    cpsn() {
      if (spring()) cp().sp[1]++;
      render();
      save();
    },
  };
  // After every render: lay the cards into the page, paint their plates, and settle a game somebody walked out of.
  function sync() {
    if (typeof A !== "undefined" && !A.cpgo) Object.assign(A, acts);
    if (!G) return;
    if (!live() && ((G.pg && G.pg.st) || (G.cp && G.cp.st))) {
      if (G.pg && G.pg.st) {
        delete G.pg.st;
        G.pg.r = [0, "You left in the middle. Nothing gained, nothing lost."];
      }
      if (G.cp) delete G.cp.st;
      saveNow();
      toast("You left in the middle of that one, so it does not count for anything.");
    }
    const at_ = (sel, w) => {
      const e = document.querySelector(sel),
        h = e && preCard();
      document.querySelectorAll(".cp_pre").forEach((x) => x.remove());
      if (h) e.insertAdjacentHTML(w, h);
    };
    if (U.v === "home" && G.ph === "season") at_(".hub .vs", "afterend");
    if (U.v === "game" && G.live && G.live.pre) at_(".sfpre", "afterend");
    if (U.v === "home") {
      const k = spring(),
        e = k && document.querySelector("main.home.off .wrap.stk");
      if (e && !e.querySelector(".cp_camp")) e.insertAdjacentHTML("afterbegin", campCard(k, 1));
    }
    const im = [...document.querySelectorAll("img[data-cp]:not([src])")];
    if (im.length)
      setTimeout(() =>
        im.forEach((i) => {
          if (i.isConnected) i.src = plate(i.dataset.cp, i.closest(".cp_camp") ? 240 : 132, i.closest(".cp_camp") ? 240 : 132);
        }),
      );
  }

  return {
    PRE,
    CMP,
    is: (k) => !!CMP[k],
    week,
    card: (k) => campCard(k),
    pupil,
    camp: (k) => camp(k),
    fx: fx_,
    kick,
    sync,
    offer,
    settle,
    pay,
    spring,
    plate,
    letter,
    day,
  };
})();
