// Pregame games and defensive mini camps. Loaded after arcade.js, before ui.js. Registers scenes with ARCADE.add.
// Every scene is {init, step, draw, tap, key} like the ones in arcade.js, plus bot(S, p), which says what a player would do next:
// {x, y} a tap, {x, y, hold: 1} a thumb kept down there, {up: 1} letting go, {k} a key, {kh} a key held ("" lets go). Tests drive the real page with it.
// Saved: G.pg = {w week, k games on offer, d game taken or "no", r what came of it, f effects for Saturday}, G.pgs games already offered,
// G.cp = {b: {camp: best score}, s: camps seen, g: {player: points gained}, y: season of g, f: Saturday effects, w: their week, sp: spring days used}.
// The look: plates in a printed game-day program. Real proportions, a fine line, muted inks, school colors on top.
const CAMP = (() => {
  const { man, lv, hsh, ease, sfx, saveNow } = ARCADE.kit,
    { pig, font, uni } = ARCADE.more,
    TAU = Math.PI * 2,
    INK = "#211d1a",
    PAPER = "#efe6d2",
    SKN = ["#5b3a26", "#7a4f34", "#9c6b48", "#4c3022", "#6a4530", "#87593b", "#d6a884", "#c08e69"],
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
  const pen = (f, lw = 2, col = INK) => {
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
      c.lineWidth = w + ink;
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
      if (!bare) {
        c.fillStyle = PAPER;
        c.fillRect(0, 0, w, h);
      }
      f(w, h);
      if (!bare) {
        c.fillStyle = "rgba(240,226,190,.10)";
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < (w * h) / 420; i++) {
          c.fillStyle = i % 2 ? "rgba(255,248,226,.10)" : "rgba(40,30,18,.08)";
          c.fillRect(hsh(i, 3) * w, hsh(i, 4) * h, 1.4, 1.4);
        }
        const g = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.75);
        g.addColorStop(0, "rgba(40,28,14,0)");
        g.addColorStop(1, "rgba(40,28,14,.26)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      c = o;
    }
    return v;
  };
  const wall = (S, id, f) => c.drawImage(back(S, id, f), 0, 0, S.W, S.H);
  const txt = (t, x, y, px, col = "#fff", al = "center", w = 800) => {
    c.font = font(px, w);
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
    c.font = font(px, 800);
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
    S.nt.push({ t, x, y, ok, l: 0 });
    if (S.nt.length > 4) S.nt.shift();
  };
  const notes = (S) => {
    S.nt = S.nt.filter((b) => (b.l += S.dt || 0) < 0.95);
    S.nt.forEach((b) => {
      c.globalAlpha = b.l > 0.7 ? (0.95 - b.l) / 0.25 : 1;
      const px = Math.max(17, 20 * S.u);
      c.font = font(px, 800);
      const w = c.measureText(b.t).width / 2 + px * 0.6;
      label(b.t, cl(b.x, w, S.W - w), b.y - (S.calm ? 0 : b.l * 22), px, b.ok ? PAPER : "#8f2f22", b.ok ? INK : "#fff");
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
  function head(x, y, r, o = {}) {
    const sk = o.sk || SKN[1],
      hc = o.hc || "#1b1512",
      hat = o.hat || "#7a2a22",
      h = o.hr || "fade",
      L = Math.max(0.035, 1.3 / r),
      D = dk(sk, 0.24),
      DD = dk(sk, 0.5),
      fine = r > 13,
      lk = o.look || 0;
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.scale(r, r);
    // hair behind the head
    if (h === "afro") ball(0, -0.45, 1.36, 1.18, hc, L);
    if (h === "long") blob([-1.05, -0.9, 0, -1.6, 1.05, -0.9, 1.2, 0.8, 0.95, 1.9, 0.4, 1.7, -0.4, 1.7, -0.95, 1.9, -1.2, 0.8], hc, L);
    if (h === "locs")
      for (let i = -5; i < 6; i++)
        line([i * 0.17, -0.8, i * 0.23, 0.3, i * 0.225, 1.5 - Math.abs(i % 3) * 0.12], 0.19, i % 2 ? hc : lt(hc, 0.1), L, 1);
    if (h === "bun") ball(0, -1.5, 0.42, 0.36, hc, L);
    if (h === "braid") [-1, 1].forEach((d) => line([d * 0.8, 0, d * 0.98, 1, d * 0.85, 2], 0.24, hc, L, 1));
    if (o.back) {
      blob([-1, -0.9, 0, -1.6, 1, -0.9, 1.04, 0.3, 0.7, 1.1, -0.7, 1.1, -1.04, 0.3], h === "bald" ? sk : hc, L);
      hats();
      c.restore();
      return;
    }
    [-1, 1].forEach((d) => (oval(d * 1, 0.12, 0.14, 0.3, d > 0 ? D : sk, L), fine && oval(d * 1.01, 0.12, 0.06, 0.17, DD, 0)));
    const skull = () => {
      c.beginPath();
      c.moveTo(-0.98, -0.3);
      c.bezierCurveTo(-0.98, -1.62, 0.98, -1.62, 0.98, -0.3);
      c.bezierCurveTo(0.99, 0.4, 0.84, 0.78, 0.5, 1.12);
      c.quadraticCurveTo(0.24, 1.3, 0, 1.3);
      c.quadraticCurveTo(-0.24, 1.3, -0.5, 1.12);
      c.bezierCurveTo(-0.84, 0.78, -0.99, 0.4, -0.98, -0.3);
      c.closePath();
    };
    skull();
    pen(sk, L);
    // the shaded side of the face
    c.beginPath();
    c.moveTo(0.5, -1.1);
    c.bezierCurveTo(0.95, -0.9, 0.98, -0.5, 0.97, -0.25);
    c.bezierCurveTo(0.98, 0.4, 0.83, 0.78, 0.5, 1.11);
    c.quadraticCurveTo(0.24, 1.28, 0.02, 1.28);
    c.bezierCurveTo(0.5, 1.02, 0.72, 0.5, 0.62, 0.12);
    c.bezierCurveTo(0.74, -0.3, 0.7, -0.8, 0.5, -1.1);
    c.fillStyle = D;
    c.fill();
    if (o.brd === "full" || o.brd === "stub") {
      c.globalAlpha = o.brd === "stub" ? 0.35 : 1;
      c.beginPath();
      c.moveTo(-0.97, 0.05);
      c.quadraticCurveTo(-0.8, 0.52, -0.36, 0.58);
      c.quadraticCurveTo(0, 0.5, 0.36, 0.58);
      c.quadraticCurveTo(0.8, 0.52, 0.97, 0.05);
      c.bezierCurveTo(0.96, 0.7, 0.8, 1.34, 0, 1.42);
      c.bezierCurveTo(-0.8, 1.34, -0.96, 0.7, -0.97, 0.05);
      c.fillStyle = hc;
      c.fill();
      c.globalAlpha = 1;
    }
    const ld = o.lids || [0, 0],
      br = o.brow || 0;
    [-1, 1].forEach((d, i) => {
      const ex = d * 0.42,
        l = ld[i],
        eh = 0.17 * (1 - l) + 0.001;
      if (fine) {
        // the socket, the white, the iris, then the lid over all of it
        oval(ex, -0.04, 0.32, 0.24, dk(sk, 0.13), 0);
        c.save();
        c.beginPath();
        c.moveTo(ex - 0.25, 0.02);
        c.quadraticCurveTo(ex, -eh * 1.5, ex + 0.25, 0);
        c.quadraticCurveTo(ex, eh * 1.25, ex - 0.25, 0.02);
        c.closePath();
        c.fillStyle = "#ece4d6";
        c.fill();
        c.clip();
        oval(ex + lk * 0.1, 0, 0.115, 0.125, "#3a2417", 0);
        oval(ex + lk * 0.1, 0, 0.055, 0.06, "#0e0a08", 0);
        oval(ex + lk * 0.1 - 0.04, -0.045, 0.026, 0.026, "#fff", 0);
        c.restore();
        line([ex - 0.27, 0.03, ex, -eh * 0.86 + (l > 0.9 ? 0.07 : 0), ex + 0.27, 0.0], L * 1.5, "#1a120e", 0, 1);
        line([ex - 0.2, -0.14 - (1 - l) * 0.06, ex, -0.2 - (1 - l) * 0.05, ex + 0.22, -0.13 - (1 - l) * 0.06], L * 0.7, DD, 0, 1);
      } else if (l > 0.6) line([ex - 0.22, 0.02, ex + 0.22, 0.02], L * 1.2, "#1a120e");
      else {
        oval(ex, 0, 0.2, 0.11, "#e4dac8", 0);
        oval(ex + lk * 0.09, 0, 0.1, 0.12, "#1a120e", 0);
      }
      line(
        [ex - d * 0.24, -0.3 + br * 0.09 - Math.max(0, -br) * 0.12, ex + d * 0.04, -0.4 - br * 0.0, ex + d * 0.32, -0.3 - br * 0.02],
        fine ? 0.1 : 0.13,
        hc === "#1b1512" ? "#19120f" : dk(hc, 0.15),
        0,
        1,
      );
    });
    // nose
    if (fine) {
      c.beginPath();
      c.moveTo(0.08, -0.12);
      c.quadraticCurveTo(0.12, 0.25, 0.27, 0.42);
      c.quadraticCurveTo(0.2, 0.56, 0, 0.55);
      c.quadraticCurveTo(0.1, 0.3, 0.08, -0.12);
      c.fillStyle = D;
      c.fill();
      line([-0.25, 0.42, -0.19, 0.53, 0, 0.55, 0.19, 0.53, 0.25, 0.42], L * 0.9, DD, 0, 1);
      [-0.11, 0.11].forEach((q) => oval(q, 0.51, 0.055, 0.03, dk(sk, 0.7), 0));
    } else line([-0.12, 0.44, 0.05, 0.52, 0.18, 0.44], L * 0.9, DD, 0, 1);
    // mouth
    const mo = o.mo == null ? 0.15 : o.mo,
      op = o.op || 0,
      lip = dk(mix(sk, "#8a3d36", 0.4), 0.12),
      yy = 0.82;
    if (op > 0.08) {
      c.beginPath();
      c.moveTo(-0.36, yy - mo * 0.12);
      c.quadraticCurveTo(0, yy - 0.12, 0.36, yy - mo * 0.12);
      c.quadraticCurveTo(0.24, yy + 0.12 + op * 0.36, 0, yy + 0.12 + op * 0.36);
      c.quadraticCurveTo(-0.24, yy + 0.12 + op * 0.36, -0.36, yy - mo * 0.12);
      pen(o.teeth ? "#ece4d6" : "#35120f", fine ? 0.07 : L, lip);
      if (!o.teeth && fine) {
        c.fillStyle = "#ece4d6";
        c.fillRect(-0.22, yy - 0.06, 0.44, 0.08);
      }
    } else {
      if (fine) blob([-0.34, yy - mo * 0.13, 0, yy - 0.12, 0.34, yy - mo * 0.13, 0.2, yy + 0.18, -0.2, yy + 0.18], lip, 0);
      line([-0.35, yy - mo * 0.13, 0, yy + mo * 0.12 + 0.02, 0.35, yy - mo * 0.13], L, "#2a1210", 0, 1);
    }
    if (o.brd === "stache" || o.brd === "goat") line([-0.33, 0.68, 0, 0.6, 0.33, 0.68], 0.11, hc, 0, 1);
    if (o.brd === "goat") blob([-0.24, 1.02, 0.24, 1.02, 0.18, 1.42, -0.18, 1.42], hc, 0);
    // hair on top
    const cut = (y0, up) => {
      c.beginPath();
      c.moveTo(-1, y0 + 0.42);
      c.bezierCurveTo(-1.08, -0.7 - up, -0.7, -1.42 - up, 0, -1.44 - up);
      c.bezierCurveTo(0.7, -1.42 - up, 1.08, -0.7 - up, 1, y0 + 0.42);
      c.quadraticCurveTo(0.88, y0 + 0.1, 0.72, y0);
      c.quadraticCurveTo(0, y0 - 0.14, -0.72, y0);
      c.quadraticCurveTo(-0.88, y0 + 0.1, -1, y0 + 0.42);
      c.closePath();
      pen(hc, L);
    };
    if (/fade|bun|locs|braid|afro|long/.test(h)) cut(-0.74, h === "fade" ? 0 : 0.06);
    if (h === "flat") cut(-0.74, 0.36);
    if (h === "gray") (cut(-0.8, 0.04), 0);
    if (h === "twist") {
      cut(-0.74, 0);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.08 + i * 0.105);
        line([Math.cos(a) * 0.78, Math.sin(a) * 0.86 - 0.4, Math.cos(a) * 1.02, Math.sin(a) * 1.14 - 0.44], 0.15, i % 2 ? hc : lt(hc, 0.09), L * 0.8);
      }
    }
    if (h === "short")
      blob([-1.02, 0, -1.08, -0.9, -0.5, -1.55, 0.5, -1.55, 1.08, -0.9, 1.02, 0, 0.84, -0.62, 0.3, -0.86, -0.5, -0.7, -0.84, -0.5], hc, L);
    if (h === "band") (cut(-0.74, 0), box(-1.01, -0.74, 2.02, 0.22, hat, L));
    hats();
    if (o.gl === "sun") {
      [-1, 1].forEach((d) => box(d * 0.42 - 0.3, -0.17, 0.6, 0.38, "#16181b", L, 0.12));
      line([-0.14, -0.06, 0.14, -0.06], L * 1.4, "#16181b");
    }
    if (o.gl === "geek") [-1, 1].forEach((d) => oval(d * 0.42, 0, 0.32, 0.29, "", L * 1.2));
    c.restore();
    function hats() {
      if (h === "cap" || h === "visor") {
        if (h === "cap") {
          c.beginPath();
          c.moveTo(-1.03, -0.52);
          c.bezierCurveTo(-1.06, -1.72, 1.06, -1.72, 1.03, -0.52);
          c.closePath();
          pen(hat, L);
          blob([0.45, -1.2, 0.95, -0.9, 1, -0.52, 0.5, -0.52], dk(hat), 0);
        } else box(-1.03, -0.86, 2.06, 0.3, hat, L);
        if (!o.back) blob([-0.98, -0.62, 0, -0.78, 0.98, -0.62, 1.02, -0.34, 0, -0.48, -1.02, -0.34], dk(hat, 0.2), L);
      }
      if (h === "bean") {
        c.beginPath();
        c.moveTo(-1.03, -0.42);
        c.bezierCurveTo(-1.1, -1.85, 1.1, -1.85, 1.03, -0.42);
        c.closePath();
        pen(hat, L);
        box(-1.05, -0.72, 2.1, 0.34, dk(hat, 0.2), L, 0.06);
      }
      if (h === "shako") {
        line([0, -2.35, 0.02, -2.9, 0.16, -3.15], 0.32, o.pl || "#efe9da", L, 1);
        poly([-0.96, -0.6, -0.86, -2.3, 0.86, -2.3, 0.96, -0.6], hat, L);
        poly([0.4, -0.6, 0.36, -2.3, 0.86, -2.3, 0.96, -0.6], dk(hat, 0.3), 0);
        box(-0.97, -0.84, 1.94, 0.16, "#c9a548", L * 0.7);
        oval(0, -1.5, 0.3, 0.36, "#c9a548", L * 0.8);
        blob([-0.95, -0.66, 0, -0.74, 0.95, -0.66, 0.85, -0.42, 0, -0.5, -0.85, -0.42], "#1a1a1c", L);
      }
      if (h === "brim") {
        blob([-0.8, -0.72, -0.72, -1.66, 0, -1.5, 0.72, -1.66, 0.8, -0.72], hat, L);
        oval(0, -0.68, 1.7, 0.24, dk(hat, 0.12), L);
        box(-0.78, -0.98, 1.56, 0.16, dk(hat, 0.55), 0);
      }
    }
  }
  // A person 100 units tall, feet at 0,0, about seven heads. Give the hands and feet; elbows and knees find themselves.
  // o: hands [[x, y], [x, y]], feet [[x, y], [x, y]], eb and kn (which way they bend), top, sh its color, pt trousers, shorts, w width,
  // fat, sit, back, flip, rot, up, num, body(w) extra drawing on the chest, held() drawn last, and everything head() takes.
  function guy(x, y, h, o = {}) {
    const s = h / 100,
      sk = o.sk || SKN[1],
      top = o.top || "tee",
      sh = o.sh || "#d8d0bd",
      pt = o.pt || "#3b4250",
      w = 11.2 * (o.w || 1),
      dr = o.sit ? 24 : 0,
      hy = -50 + dr,
      sy = -80 + dr + (o.sy || 0),
      ox = o.sx || 0,
      H = o.hands || [
        [-w - 3, -49 + dr],
        [w + 3, -49 + dr],
      ],
      F = o.feet || [
        [-6, 0],
        [6, 0],
      ],
      eb = o.eb || [1, -1],
      kn = o.kn || [1, -1],
      bare = top === "bare",
      LW = Math.max(1.1, 1.1 / s);
    c.save();
    c.translate(x, y);
    if (!o.ns) {
      c.fillStyle = "rgba(24,18,10,.26)";
      c.beginPath();
      c.ellipse(3 * s, 0, (w + 6) * s, 3.4 * s, 0, 0, TAU);
      c.fill();
    }
    c.translate(0, -(o.up || 0) * s);
    c.scale(s * (o.flip ? -1 : 1), s);
    if (o.rot) c.rotate(o.rot);
    if (o.behind) o.behind();
    const arm = (i) => {
      const d = i ? 1 : -1,
        a = bend(ox + d * (w - 1.6), sy + 3, H[i][0], H[i][1], 16.5, 15.5, eb[i]);
      limb(a[0], a[1], a[2], a[3], 2.7, 2, top === "tee" || bare || top === "polo" || top === "jersey" ? sk : sh, LW);
      limb(ox + d * (w - 1.6), sy + 3, a[0], a[1], 3.9, 3, bare ? sk : top === "jersey" || top === "tee" || top === "polo" ? sk : sh, LW);
      if (!bare && /tee|polo|jersey/.test(top))
        limb(ox + d * (w - 1.6), sy + 3, ox + d * (w - 1.6) + (a[0] - ox - d * (w - 1.6)) * 0.6, sy + 3 + (a[1] - sy - 3) * 0.6, 4.7, 4.4, sh, LW);
      const t = Math.atan2(a[3] - a[1], a[2] - a[0]);
      oval(a[2] + Math.cos(t) * 2.2, a[3] + Math.sin(t) * 2.2, 3.1, 2.4, o.glv || sk, LW, t);
    };
    const far = o.far || [0, 0];
    [0, 1].forEach((i) => far[i] && arm(i));
    if (!o.nolegs)
      [0, 1].forEach((i) => {
        const d = i ? 1 : -1,
          a = bend(d * 4.6 + ox * 0.4, hy, F[i][0], F[i][1] - 4, 24, 23.5, kn[i]),
          q = i ? dk(pt, 0.14) : pt;
        limb(a[0], a[1], a[2], a[3], 4, 2.9, o.shorts ? sk : q, LW);
        limb(d * 4.6 + ox * 0.4, hy, a[0], a[1], 5.8, 4.3, q, LW);
        blob([a[2] - 3.6, a[3] - 1, a[2] + 3 + d, a[3] - 1, a[2] + 4 + d * 3, a[3] + 4.4, a[2] - 4 + d * 3, a[3] + 4.4], o.shoe || "#e6dfd0", LW);
      });
    // trunk
    const wa = (o.fat ? 1.18 : 0.72) * w,
      Q = bare ? sk : sh;
    c.beginPath();
    c.moveTo(ox - w, sy + 2);
    c.quadraticCurveTo(ox - w * 0.5, sy - 2.4, ox - 2.6, sy - 3.4);
    c.lineTo(ox + 2.6, sy - 3.4);
    c.quadraticCurveTo(ox + w * 0.5, sy - 2.4, ox + w, sy + 2);
    c.bezierCurveTo(ox + w * (o.fat ? 1.25 : 0.98), sy + 14, wa + ox * 0.5, hy - 8, wa * 0.98 + ox * 0.4, hy + 3);
    c.lineTo(-wa * 0.98 + ox * 0.4, hy + 3);
    c.bezierCurveTo(-wa + ox * 0.5, hy - 8, ox - w * (o.fat ? 1.25 : 0.98), sy + 14, ox - w, sy + 2);
    c.closePath();
    pen(Q, LW);
    c.save();
    c.clip();
    c.fillStyle = dk(Q, 0.24);
    c.beginPath();
    c.moveTo(ox + w * 0.42, sy - 6);
    c.quadraticCurveTo(ox + w * 0.72, sy + 14, w * 0.25, hy + 6);
    c.lineTo(w * 2, hy + 6);
    c.lineTo(w * 2, sy - 6);
    c.fill();
    c.restore();
    if (bare && !o.back)
      line(
        [ox - w * 0.7, sy + 10, ox - w * 0.35, sy + 12, ox - 0.5, sy + 10, ox + w * 0.35, sy + 12, ox + w * 0.7, sy + 10],
        0.8,
        dk(sk, 0.42),
        0,
        1,
      );
    if (top === "polo" && !o.back)
      (line([ox - 3, sy - 3, ox, sy + 1, ox + 3, sy - 3], 1.3, lt(sh, 0.5)), line([ox, sy + 1, ox, sy + 7], 0.8, dk(sh, 0.5)));
    if (top === "jacket" && !o.back)
      (line([ox, sy - 2, ox * 0.6, hy + 2], 0.9, dk(sh, 0.6)),
        line([ox - 4, sy - 3, ox - 1, sy + 4], 1.2, dk(sh, 0.5)),
        line([ox + 4, sy - 3, ox + 1, sy + 4], 1.2, dk(sh, 0.5)));
    if (top === "hoodie" && !o.back)
      (line([ox - 5, sy - 1, ox, sy + 4, ox + 5, sy - 1], 1.6, dk(sh, 0.35), 0, 1),
        line([-6, hy - 4, -4, hy - 11, 4, hy - 11, 6, hy - 4], 0.8, dk(sh, 0.5)));
    if (top === "zebra") for (let i = -3; i < 4; i++) line([ox + i * 3, sy - 1 + Math.abs(i) * 0.7, i * 2.4, hy + 2], 1.5, "#1c1a19");
    if (top === "band" && !o.back)
      (line([ox - w * 0.7, sy + 1, wa * 0.6, hy], 2.4, "#e9e2d1", 0.8), line([ox + w * 0.7, sy + 1, -wa * 0.6, hy], 2.4, "#e9e2d1", 0.8));
    if (o.body) o.body(w, sy, hy, ox);
    if (o.num != null && !o.flip) txt(String(o.num), ox, sy + 12, 13, o.nc || "#fff");
    if (!o.nohead) {
      const nx = ox + (o.hx || 0) * 0.5;
      limb(nx, sy - 1, ox + (o.hx || 0), sy - 6, 3, 2.8, o.back && /long|locs/.test(o.hr) ? o.hc || "#1b1512" : sk, LW);
      head(ox + (o.hx || 0), sy - 13.4 + (o.hy || 0), 5.5, { ...o, rot: o.tilt });
    }
    [0, 1].forEach((i) => !far[i] && arm(i));
    if (o.held) o.held(H);
    c.restore();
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
        dk(f, 0.45),
        0,
        1,
      );
      line([ex - d * 0.2, ey - 0.16, ex + d * 0.04, ey - 0.25, ex + d * 0.26, ey - 0.18], 0.07, D, 0, 1);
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
  const crowd = (x, y, w, h, cols, st, seed = 1) => {
    let r = 0;
    for (let q = y; q < y + h; q += st * 0.95, r++) {
      for (let p = x + (r % 2 ? st * 0.5 : 0), i = 0; p < x + w; p += st, i++) {
        const v = hsh(i * 31 + r * 7 + seed, 5),
          b = pr(cols[Math.floor(hsh(i + r * 57 + seed, 9) * cols.length)]),
          j = (v - 0.5) * st * 0.35,
          sk = SKN[Math.floor(v * 97) % 8];
        if (v > 0.8) line([p + st * 0.26 + j, q + st * 0.2, p + st * 0.3 + j, q - st * 0.34], st * 0.1, sk);
        blob(
          [p - st * 0.38 + j, q + st * 0.8, p - st * 0.3 + j, q + st * 0.12, p + st * 0.3 + j, q + st * 0.12, p + st * 0.38 + j, q + st * 0.8],
          v > 0.5 ? b : dk(b, 0.14),
          0,
        );
        oval(p + j, q - st * 0.05, st * 0.15, st * 0.2, sk, 0);
        c.beginPath();
        c.arc(p + j, q - st * 0.1, st * 0.16, Math.PI, 0);
        c.fillStyle = v < 0.3 ? dk(b, 0.1) : v < 0.86 ? "#1d1613" : "#76583a";
        c.fill();
      }
      c.fillStyle = "rgba(30,24,18,.10)";
      c.fillRect(x, q + st * 0.62, w, st * 0.2);
    }
  };
  // Mown grass seen flat. n stripes; vertical when v is set.
  const lawn = (x, y, w, h, n, v, a = "#469d32", b = "#3d902a") => {
    c.fillStyle = a;
    c.fillRect(x, y, w, h);
    c.fillStyle = b;
    for (let i = 0; i < n; i += 2) v ? c.fillRect(x + (i * w) / n, y, w / n, h) : c.fillRect(x, y + (i * h) / n, w, h / n);
  };
  const shade = (y0, y1, a, b, w = 4000) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.fillStyle = g;
    c.fillRect(0, y0, w, y1 - y0);
  };
  // a line of trees far off
  const trees = (y, w, h, col, seed = 1) => {
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0, i = 0; x < w + h; x += h * 0.55, i++)
      c.arc(x, y - h * (0.35 + hsh(i, seed) * 0.4), h * (0.34 + hsh(i, seed + 1) * 0.2), Math.PI, 0);
    c.lineTo(w, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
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
    const hx = sh[0] + 5,
      hy = sh[1] - 11;
    blob([hx + 2, hy - 5, hx + 8, hy - 2, hx + 8, hy + 6, hx + 1, hy + 6], sk, LW * 0.7);
    ball(hx - 1, hy, 8.6, 8.4, k.h, LW);
    c.beginPath();
    c.arc(hx - 1, hy, 8.2, -2.3, -0.9);
    c.lineWidth = 2;
    c.strokeStyle = k.st;
    c.stroke();
    line([hx + 6, hy + 0.5, hx + 11, hy + 1.5, hx + 10, hy + 7, hx + 3, hy + 7.4], 1.3, k.st === k.h ? "#c9ccd0" : k.st, 1);
    arm(S1, 1);
    c.restore();
  }
  // an arrow that says which way, in a flat round of paper
  const way = (x, y, r, a, on, t) => {
    oval(x, y, r, r, on ? PAPER : "rgba(239,230,210,.82)", 2);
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
  function scn(k, m, M, camp) {
    const init = M.init,
      draw = M.draw,
      fit = (S) => (S.u = cl(Math.min(S.W / 390, S.H / 720), 0.5, 1.35));
    Object.assign(M, {
      flat: 1,
      h: m.n,
      how: m.how,
      keys: m.keys,
      tap: M.tap || (() => {}),
      key: M.key || (() => {}),
      fin: M.fin || (() => 0.8),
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
        fit(S);
        init.call(M, S);
      },
      draw(S, q) {
        c = q;
        fit(S);
        c.save();
        draw.call(M, S);
        c.restore();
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
    skn = (p) => (typeof fskinOf === "function" && p.i ? [].concat(fskinOf(frace(p), fseed(p)))[0] : SKN[(p.i || 0) % 6]);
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
      on: (x) => (x.home ? 1.5 : 1),
      how: "Tap a burger when it steams to flip it, and again to serve it. Too soon is raw, too late is charcoal.",
      keys: "Keys 1 to 6 pick a burger",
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
        S.p = [0, 1, 2, 3, 4, 5].map((i) => this.raw(S, i, i * 0.55));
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
      key(S, k) {
        if (k >= "1" && k <= "6") this.go(S, k - 1);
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
          if (S.keys) label(String(i + 1), x - r * 0.95, Y - r * 0.55, 15);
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

  // ---- letters on chests: the school's own name, one letter at a time
  scn(
    "paint",
    {
      n: "Paint the front row",
      on: (x) => (x.home ? 2 : 0),
      how: "Put each letter on the chest where it belongs. If it is not ours, send it back.",
      keys: "Arrows and space choose a chest, 0 sends a letter back",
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
          fit = (a) => a.map((w) => w.toUpperCase().replace(/[^A-Z]/g, "")).filter((w) => w.length > 2 && w.length < 9),
          a = fit([t.n.replace(/\W/g, "")])[0] || fit(t.n.split(" ")).sort((p, q) => q.length - p.length)[0] || t.a.replace(/\W/g, ""),
          b = fit([t.k.replace(/\W/g, "")])[0] || fit(t.k.split(" ")).sort((p, q) => q.length - p.length)[0] || "GO" + t.a.replace(/\W/g, "");
        S.rw = [a, b];
        S.mn_ = [...a].map((l) => ({ l, r: 0 })).concat([...b].map((l) => ({ l, r: 1 })));
        let q = S.mn_.map((x, i) => [x.l, hsh(S.seed, i + 5)]);
        q = q.sort((x, y) => x[1] - y[1]).slice(0, 12);
        const bad = [..."ZQXJVWFKPYUGB"].filter((l) => !(a + b).includes(l)),
          n = lv(S, 1, 2, 3);
        for (let i = 0; i < n; i++)
          q.splice(2 + Math.floor(hsh(S.seed, 40 + i) * (q.length - 2)), 0, [bad[Math.floor(hsh(S.seed, 50 + i) * bad.length)], 0]);
        S.qu = q.map((x) => x[0]);
        S.i = 0;
        S.ok = 0;
        S.cur = 0;
        S.per = lv(S, 2.7, 1.5, 1.28) / deep(S);
        S.t1 = 0.5;
      },
      spot(S, i) {
        const p = S.mn_[i],
          row = S.mn_.filter((x) => x.r === p.r).length,
          j = p.r ? i - S.rw[0].length : i,
          w = Math.min((S.W - 16) / row, 92 * S.u);
        return [S.W / 2 + (j - (row - 1) / 2) * w, S.H * (p.r ? 0.72 : 0.42), Math.min(w, 60 * S.u)];
      },
      // whichever school color shows up on him
      pt_(A, B, i, S) {
        const k = body(i * 3 + (S.seed % 40), {}).sk,
          [a, b] = [cr(A, k), cr(B, k)];
        return Math.max(a, b) < 2 ? "#f3ead8" : a > b ? A : B;
      },
      bin: (S) => [S.W / 2, S.H - 82 * S.u, Math.min(S.W - 60, 250 * S.u), 48],
      put(S, i) {
        if (S.q != null || S.t < S.t1) return;
        const l = S.qu[S.i],
          p = S.mn_[i],
          ours_ = S.mn_.some((x) => x.l === l && !x.d);
        let ok = 0,
          [x, y] = i < 0 ? this.bin(S) : this.spot(S, i);
        if (i < 0) ok = !ours_;
        else if (p.d) return;
        else if (p.l === l) {
          ok = 1;
          p.d = 1;
          p.dt = S.ct;
        } else p.smr = S.ct;
        S.ok += ok;
        note(S, ok ? (i < 0 ? "Sent back" : "Good") : i < 0 ? "That was ours" : "Not him", x, y - 40 * S.u, ok);
        sfx(ok ? "tick" : "cut");
        this.next(S);
      },
      next(S) {
        S.i++;
        S.t1 = S.t + 0.12;
        if (S.i >= S.qu.length)
          end(S, (S.ok / S.qu.length - 0.25) / 0.72, ["Spells trouble", "Close enough", "Front row ready", "Made the broadcast"]);
      },
      step(S) {
        if (S.q != null) return;
        S.hint = `Letter ${S.i + 1} of ${S.qu.length}`;
        if (S.t - S.t1 > S.per * (S.keys ? 1.45 : 1)) {
          note(S, "Paint dried", S.W / 2, S.H * 0.2, 0);
          this.next(S);
        }
      },
      bar: (S) => ["Wet paint", 1 - (S.t - S.t1) / (S.per * (S.keys ? 1.45 : 1))],
      tap(S, X, Y) {
        const b = this.bin(S);
        if (Math.abs(X - b[0]) < b[2] / 2 + 8 && Math.abs(Y - b[1]) < b[3] / 2 + 8) return this.put(S, -1);
        let m = -1,
          d = 1e9;
        S.mn_.forEach((p, i) => {
          const [x, y, w] = this.spot(S, i),
            q = Math.abs(X - x) + Math.abs(Y - (y - 10)) * 0.35;
          if (q < d && Math.abs(X - x) < Math.max(24, w * 0.65) && Math.abs(Y - y) < S.H * 0.14) ((d = q), (m = i));
        });
        if (m >= 0) this.put(S, m);
      },
      key(S, k) {
        const n = S.mn_.length,
          a = S.rw[0].length;
        if (k === "0" || k === "Backspace") return this.put(S, -1);
        if (k === "ArrowRight") S.cur = (S.cur + 1) % n;
        if (k === "ArrowLeft") S.cur = (S.cur + n - 1) % n;
        if (k === "ArrowDown" && S.cur < a) S.cur = Math.min(n - 1, a + S.cur);
        if (k === "ArrowUp" && S.cur >= a) S.cur = Math.min(a - 1, S.cur - a);
        if (k === " " || k === "Enter") this.put(S, S.cur);
      },
      draw(S) {
        const { W, H, u } = S,
          [A, B] = S.mc[0];
        wall(S, "std", () => {
          c.fillStyle = "#6b6259";
          c.fillRect(0, 0, W, H);
          crowd(0, 6, W, H * 0.86, [A, B, A, "#cfc5b0"], 25 * u, S.seed % 50);
          c.fillStyle = "rgba(38,28,20,.32)";
          c.fillRect(0, 0, W, H);
        });
        const rail = (y) => {
          c.fillStyle = dk(A, 0.12);
          c.fillRect(0, y, W, 30 * u);
          c.fillStyle = "rgba(0,0,0,.16)";
          c.fillRect(0, y + 20 * u, W, 10 * u);
          line([0, y, W, y], 5 * u, "#b8b0a2", 1.6);
        };
        [0, 1].forEach((r) => {
          S.mn_.forEach((p, i) => {
            if (p.r !== r) return;
            const [x, y, w] = this.spot(S, i),
              h = Math.min(w * 4.1, 218 * u),
              cheer = p.d && !S.calm ? Math.sin(S.ct * 9 + i) : 0,
              up = p.d && S.ct - p.dt < 1.4;
            guy(x, y + h * 0.47, h, {
              ...body(i * 3 + (S.seed % 40), {}),
              top: "bare",
              nolegs: 1,
              ns: 1,
              w: 1.08 + hsh(i, 71) * 0.2,
              fat: hsh(i, 72) < 0.35,
              hands: up
                ? [
                    [-13, -108 + cheer * 2],
                    [13, -108 - cheer * 2],
                  ]
                : [
                    [-(w < 56 * u ? 10 : 14 + hsh(i, 5) * 3), -50],
                    [w < 56 * u ? 10 : 14, -50],
                  ],
              op: up ? 0.6 : 0,
              look: hsh(i, 9) - 0.5,
              mo: p.smr && S.ct - p.smr < 0.8 ? -0.8 : 0.4,
              brow: p.smr && S.ct - p.smr < 0.8 ? 0.8 : 0,
              body(ww, sy) {
                if (!p.d && p.smr && S.ct - p.smr < 1) line([-6, sy + 10, 0, sy + 15, 6, sy + 9], 4, A, 0, 1);
              },
            });
            if (S.keys && S.cur === i) poly([x - 9, y - h * 0.5 - 14, x + 9, y - h * 0.5 - 14, x, y - h * 0.5 - 2], "#e8c46a", 1.6);
          });
          // letters last, so nobody's elbow is in the way
          S.mn_.forEach((p, i) => {
            if (p.r !== r || !p.d) return;
            const [x, y, w] = this.spot(S, i),
              h = Math.min(w * 4.1, 218 * u);
            txt(p.l, x, y - h * 0.19, h * 0.2, this.pt_(A, B, i, S), "center", 900);
          });
          rail(H * (r ? 0.72 : 0.42) + 26 * u);
          const w = S.rw[r];
          txt(w, W / 2, H * (r ? 0.72 : 0.42) + 41 * u, 21 * u, on(A) === "#ffffff" ? "#f3ead8" : INK);
        });
        // the stencil in your hand
        const l = S.qu[Math.min(S.i, S.qu.length - 1)],
          y = H * 0.155;
        if (S.q == null) {
          box(W / 2 - 39 * u, y - 42 * u, 78 * u, 84 * u, PAPER, 2);
          txt(l, W / 2, y + 3, 74 * u, A === PAPER ? INK : dk(A, 0.1), "center", 900);
        }
        const b = this.bin(S);
        box(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3], "#2b2622", 1.6, 3);
        txt(S.keys ? "Not ours (0)" : "Not ours", b[0], b[1] + 1, 21, PAPER);
      },
      bot(S, p) {
        if (S.t < S.t1 + p.rt * 2.1 + Math.abs(nz(S, S.i, p.sd * 5))) return;
        const l = S.qu[S.i],
          bad = slip(S, S.i, p.er);
        let i = S.mn_.findIndex((x) => x.l === l && !x.d);
        if (bad) i = S.mn_.findIndex((x) => x.l !== l && !x.d);
        if (i < 0) {
          const b = this.bin(S);
          return { x: b[0], y: b[1], k: "0" };
        }
        const [x, y] = this.spot(S, i);
        if (p.keys)
          return S.cur === i
            ? { k: " " }
            : {
                k:
                  S.cur < S.rw[0].length && i >= S.rw[0].length
                    ? "ArrowDown"
                    : S.cur >= S.rw[0].length && i < S.rw[0].length
                      ? "ArrowUp"
                      : i > S.cur
                        ? "ArrowRight"
                        : "ArrowLeft",
              };
        return { x, y };
      },
    },
  );

  // ---- through the marching band with the kicking tee
  scn(
    "band",
    {
      n: "Wrong side of the band",
      on: (x) => (x.home ? 1.6 : 1),
      how: "You forgot the kicking tee. Tap above you to step up, or beside you to step over. Do not touch the band.",
      keys: "Arrow keys step",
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
        S.T = 15;
        S.stun = 0;
        S.rows = [];
        const k = lv(S, 0.8, 1, 1.18) * deep(S);
        for (let r = 1; r < 8; r++)
          S.rows.push({
            d: (r + (S.seed % 2)) % 2 ? 1 : -1,
            v: (58 + hsh(S.seed, r) * 44) * k,
            g: 118 + hsh(S.seed, r + 20) * 44,
            o: hsh(S.seed, r + 40) * 200,
            k: (r + S.seed) % 5,
          });
      },
      gy: (S, r) => S.H - 104 * S.u - r * ((S.H - 254 * S.u) / 8),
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
        S.px = S.x;
        S.pr_ = S.r;
        S.mt = S.ct;
        const w = S.W / S.u / 2 - 26;
        S.x = cl(S.x + dx * 46, -w, w);
        S.r = cl(S.r + dr, 0, 8);
        sfx("cut");
      },
      step(S) {
        if (S.q != null) return;
        S.hint = S.r ? "" : "Far sideline, the man with one bare foot";
        if (S.stun < S.t && S.r > 0 && S.r < 8 && this.near(S, S.r, S.x) < 25) {
          S.hits++;
          S.stun = S.t + 0.55;
          note(S, ["That was a clarinet", "Trombone", "Excuse me", "Sorry, sorry"][S.hits % 4], S.W / 2 + S.x * S.u, this.gy(S, S.r) - 90 * S.u, 0);
          S.shake = 0.15;
          sfx("hit");
          S.px = S.x;
          S.pr_ = S.r;
          S.mt = S.ct;
          S.r--;
        }
        if (S.r >= 8)
          end(S, 1 - S.hits * 0.12 - Math.max(0, S.t - 6.5) * 0.035, [
            "Lost in the brass",
            "Bruised, but there",
            "Tee delivered",
            "Not a wrong step",
          ]);
        else if (S.t > S.T) end(S, (S.r / 8) * 0.5, ["Lost in the brass", "Still out there", "", ""]);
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
          fy = this.gy(S, 8);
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
          c.fillStyle = "#8d8474";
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
        for (let r = 7; r >= 0; r--) {
          const y = this.gy(S, r);
          if (S.r === r || (S.r === 8 && r === 7)) {
            const k = cl((S.ct - (S.mt || -9)) / 0.13, 0, 1),
              px = S.px == null ? S.x : S.px + (S.x - S.px) * k,
              y0 = S.pr_ == null ? this.gy(S, S.r) : this.gy(S, S.pr_ + (S.r - S.pr_) * k);
            guy(W / 2 + px * u, y0, 92 * u, {
              back: 1,
              sk: SKN[0],
              hr: "cap",
              hat: B,
              top: "polo",
              sh: A,
              pt: "#8a7b5f",
              ...walk(k < 1 ? S.ct * 26 : 0, k < 1 ? 1 : 0),
              rot: S.stun > S.t && !S.calm ? Math.sin(S.ct * 30) * 0.07 : 0,
              hands: [
                [-12, -52],
                [15, -90],
              ],
              held: () => poly([11, -96, 19, -96, 21, -91, 9, -91], "#c9772c", 1),
            });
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
      },
      bot(S, p) {
        if (S.stun > S.t || S.t < (S.bz || 0)) return;
        if (!S.r && S.t < p.rt) return;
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
  const CRATES = [
    ["GAME BALLS", 150, 46, "#8a6a42"],
    ["ICE", 138, 44, "#5d7f92"],
    ["TAPE, 900 ROLLS", 128, 40, "#a48255"],
    ["CHIN STRAPS", 112, 38, "#7b5a3a"],
    ["LOST AND FOUND", 104, 40, "#598440"],
    ["DO NOT STACK", 94, 36, "#9b4a35"],
    ["COACH'S SNACKS", 84, 36, "#8a6a42"],
    ["FRAGILE", 74, 34, "#b0a184"],
    ["PYLON", 34, 58, "#cf6d2c"],
  ];
  scn(
    "stack",
    {
      n: "Unload the truck",
      on: () => 1,
      how: "The crane swings, you tap to let go. Nine pieces, and the box that says do not stack is one of them.",
      keys: "Space lets go",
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
        "Nine high and straight as a goalpost. He asked if you want his job.",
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
      },
      top: (S) => S.tw.reduce((a, b) => a + b.h, 0),
      sw(S) {
        const t = S.t - S.t0,
          A = Math.min(S.W / S.u / 2 - 40, 150);
        return Math.sin(t * S.w * (1 + S.i * 0.035) + (S.i % 2 ? 0 : Math.PI) + 1.2) * A + Math.sin(t * 5.1) * 8 * S.dep;
      },
      drop(S) {
        if (S.q != null || S.dr || S.i > 8 || S.t - S.t0 < 0.15) return;
        const [n, w, h, col] = CRATES[S.i];
        S.dr = { n, w, h, col, x: this.sw(S), y: 330, v: 0 };
        sfx("cut");
      },
      step(S, dt) {
        S.tw.forEach((b) => b.out && ((b.vy += 900 * dt), (b.y -= b.vy * dt), (b.r += b.vr * dt), (b.x += b.vx * dt)));
        S.fall = S.fall.filter((b) => ((b.vy += 900 * dt), (b.y -= b.vy * dt), (b.r += b.vr * dt), (b.x += b.vx * dt), b.y > -400));
        const h = this.top(S);
        S.cy += (Math.max(0, h - 170) - S.cy) * Math.min(1, dt * 5);
        if (S.q != null) return;
        S.hint = S.i < 9 ? CRATES[S.i][0].charAt(0) + CRATES[S.i][0].slice(1).toLowerCase() : "";
        if (!S.dr) {
          if (S.t - S.t0 > 3.6) this.drop(S);
          return;
        }
        const d = S.dr;
        d.v += 1900 * dt;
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
            S.tw.push({ ...d, y: 0 });
            puff(S, X, Y, 6, "#cbbfa6", 60, 6);
            if (t && e < 0.1) note(S, "Square", X, Y - 40 * S.u);
            sfx("hit");
          } else {
            S.fall.push({ ...d, y: base, vy: -120, vx: Math.sign(off) * 110, r: 0, vr: Math.sign(off) * 3 });
            note(S, "In the gravel", X, Y - 30 * S.u, 0);
            sfx("groan");
          }
          S.dr = null;
          S.i++;
          S.t0 = S.t;
          if (S.i > 8) end(S, S.pt / 8.7, ["Mostly gravel", "It stands, sort of", "Good stack", "Straight as a goalpost"]);
        }
      },
      fl: (S) => S.H - 96 * S.u,
      tap(S) {
        this.drop(S);
      },
      key(S, k) {
        if (k === " " || k === "Enter" || k === "ArrowDown") this.drop(S);
      },
      crate(x, y, u, b, r = 0) {
        // x, y is the middle of its underside
        put(x, y, u, r, () => {
          const { w, h, col } = b;
          if (b.n === "PYLON") {
            poly([-w / 2, 0, w / 2, 0, w / 2 - 5, -h, -w / 2 + 5, -h], col, 1.6);
            poly([w * 0.12, 0, w / 2, 0, w / 2 - 5, -h, w * 0.08, -h], dk(col), 0);
            box(-w / 2 + 3, -h * 0.72, w - 6, 9, PAPER, 0);
            return;
          }
          box(-w / 2, -h, w, h, col, 1.6, 2);
          c.fillStyle = dk(col, 0.2);
          c.fillRect(-w / 2 + 1, -h * 0.24, w - 2, h * 0.24 - 1);
          line([-w / 2 + 1, -h * 0.66, w / 2 - 1, -h * 0.66], 0.8, dk(col, 0.42));
          [-1, 1].forEach((d) => box(d * (w / 2 - 6) - 3, -h, 6, h, dk(col, 0.34), 0));
          c.font = font(14, 800);
          const q = Math.min(1, (w - 20) / c.measureText(b.n).width);
          put(0, -h * 0.48, q, 0, () => txt(b.n, 0, 0, 14, "#f3ead8"));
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
          box(x, fy - 330 * u, w, 300 * u, "#c9c1b0", 2);
          box(x, fy - 330 * u, 26 * u, 300 * u, "#2c2926", 1.6);
          c.fillStyle = S.mc[0][0];
          c.fillRect(x + 27 * u, fy - 214 * u, w, 64 * u);
          txt(T[S.me].n.toUpperCase(), x + 40 * u, fy - 180 * u, 42 * u, on(S.mc[0][0]) === "#ffffff" ? "#f3ead8" : INK, "left", 900);
          hatch(x + 27 * u, fy - 60 * u, w, 30 * u, "rgba(40,30,20,.35)", 5);
          [90, 200].forEach(
            (q) => (oval(x + q * u, fy - 10 * u, 32 * u, 32 * u, "#24211f", 1.6), oval(x + q * u, fy - 10 * u, 14 * u, 14 * u, "#9a948a", 1)),
          );
          c.fillStyle = "#77706a";
          c.fillRect(0, fy, W, H);
          hatch(0, fy, W, H - fy, "rgba(30,24,18,.25)", 6);
          box(W / 2 - 122 * u, fy - 4 * u, 244 * u, 12 * u, "#7c5f3f", 1.6);
          // one flood light
          const g = c.createRadialGradient(W * 0.2, H * 0.08, 6, W * 0.2, H * 0.08, H * 0.55);
          g.addColorStop(0, "rgba(255,236,186,.55)");
          g.addColorStop(1, "rgba(255,236,186,0)");
          c.fillStyle = g;
          c.fillRect(0, 0, W, H);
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
          hc: "#8d8a84",
          brd: "full",
          top: "jacket",
          sh: "#4d6f42",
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
        if (S.q == null && S.i < 9) {
          const d = S.dr,
            x = d ? d.x : this.sw(S),
            [n, w, h, col] = CRATES[S.i],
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
          this.crate(X, Y, u, { n, w, h, col });
        }
      },
      bot(S, p) {
        if (S.dr || S.i > 8) return;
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
      on: () => 1,
      how: "This referee does not flip coins. He puts it under a cap. Watch it, then tap the cap.",
      keys: "Keys 1 to 4 pick a cap",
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
        if (S.ph === "show" && t > 1.1) {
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
        else if (S.ph === "tell" && t > 0.95) {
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
      key(S, k) {
        if (k >= "1" && k <= "4") this.go(S, k - 1);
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
            if (S.keys && S.ph === "ask") label(String(sl + 1), x, y + 56 * u, 18);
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

  // ---- the live mascot has to be somewhere else by morning
  scn(
    "hide",
    {
      n: "Move the live mascot",
      on: (x) => (x.riv ? 3 : 0.9),
      how: "Hold to pull the wagon. Let go before the guard turns around. He gives a little warning.",
      keys: "Hold space to pull",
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
        S.T = 17;
        S.g = 0; // 0 back turned, 1 about to turn, 2 looking
        S.gt = 1.3;
        S.k = 0;
        S.pull = 0;
        S.v = 0;
        S.got = 0;
      },
      step(S, dt) {
        if (S.q != null) return;
        S.hint = S.g === 2 ? "Laundry. Just laundry" : S.g ? "He heard something" : S.d < 0.02 ? "Hold to pull" : "";
        S.gt -= dt;
        if (S.gt <= 0) {
          S.g = (S.g + 1) % 3;
          S.k++;
          const h = hsh(S.seed, S.k);
          S.gt = S.g === 0 ? (0.75 + h * 1.5) / deep(S) : S.g === 1 ? lv(S, 0.7, 0.61, 0.54) / deep(S) : 0.65 + h * 0.75;
          if (S.g === 1 && hsh(S.seed, S.k + 90) < lv(S, 0, 0.16, 0.25)) S.fake = 1;
          if (S.g === 2 && S.fake) {
            // he only scratched his neck
            S.g = 0;
            S.fake = 0;
            S.gt = 0.6 + h;
          }
        }
        S.v += ((S.pull ? 1 : 0) - S.v) * Math.min(1, dt * 11);
        S.d += S.v * dt * lv(S, 0.14, 0.136, 0.124);
        if (S.g === 2 && S.v > 0.32 && !(S.safe > S.t)) {
          S.got++;
          S.d = Math.max(0, S.d - 0.14);
          S.safe = S.t + 1.3;
          S.v = 0;
          S.pull = 0;
          S.hold = null;
          S.shake = 0.12;
          note(S, ["What is in the wagon?", "Does laundry have hooves?", "Step away from the laundry"][S.got % 3], S.W * 0.5, S.H * 0.3, 0);
          sfx("groan");
        }
        if (S.d >= 1) end(S, 0.72 + 0.28 * cl((S.T - S.t) / 5.5, 0, 1) - S.got * 0.07, ["", "Barely", "Safe and sound", "Nobody saw a thing"]);
        else if (S.t > S.T) end(S, S.d * 0.55, ["Caught in the open", "Halfway hidden", "", ""]);
      },
      bar: (S) => ["Sunrise", 1 - S.t / S.T],
      tap(S) {
        if (!(S.safe - 0.8 > S.t)) S.pull = 1;
      },
      drag() {},
      up(S) {
        S.pull = 0;
      },
      key(S, k) {
        if (k === " " || k === "ArrowRight" || k === "d") this.tap(S);
      },
      keyup(S) {
        S.pull = 0;
      },
      draw(S) {
        const { W, H, u } = S,
          gy = H * 0.72,
          look = S.g === 2;
        wall(S, "quad", () => {
          shade(0, H * 0.6, "#26324a", "#56606c");
          oval(W * 0.78, H * 0.14, 21 * u, 21 * u, "#d9d2b6", 0);
          oval(W * 0.78 - 7 * u, H * 0.135, 5 * u, 4 * u, "#c5bd9f", 0);
          for (let i = 0; i < 60; i++) oval(hsh(i, 1) * W, hsh(i, 2) * H * 0.4, 0.9, 0.9, "#cfd0c4", 0);
          // old campus: a bell tower and a hall with lit windows
          const b = (x, w, h, col) => {
            box(x, H * 0.6 - h, w, h, col, 1.4);
            hatch(x + w * 0.6, H * 0.6 - h, w * 0.4, h, "rgba(10,12,24,.35)", 5);
            for (let i = 0; i < w / (22 * u) - 1; i++)
              for (let j = 0; j < h / (34 * u) - 1; j++)
                box(x + (10 + i * 22) * u, H * 0.6 - h + (14 + j * 34) * u, 10 * u, 17 * u, hsh(i * 9 + j, x | 0) < 0.3 ? "#d8b86a" : "#2c3242", 0.8);
          };
          b(W * 0.05, 190 * u, 150 * u, "#5b4f4b");
          b(W * 0.05 + 210 * u, 44 * u, 250 * u, "#665853");
          poly([W * 0.05 + 206 * u, H * 0.6 - 250 * u, W * 0.05 + 258 * u, H * 0.6 - 250 * u, W * 0.05 + 232 * u, H * 0.6 - 305 * u], "#43393a", 1.4);
          for (let x = W * 0.05 + 280 * u; x < W; x += 230 * u) b(x, 200 * u, (110 + hsh(x | 0, 3) * 60) * u, "#564b49");
          trees(H * 0.62, W, 46 * u, "#1e4322", 6);
          c.fillStyle = "#31592e";
          c.fillRect(0, H * 0.6, W, H);
          hatch(0, H * 0.6, W, H * 0.4, "rgba(10,20,14,.35)", 6);
          poly([0, gy - 6 * u, W, gy - 6 * u, W, gy + 50 * u, 0, gy + 50 * u], "#8b7a68", 1.4);
          for (let x = 0; x < W; x += 26 * u) line([x, gy - 6 * u, x - 14 * u, gy + 50 * u], 0.8, "#6e5f50");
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
            blob([x - 50 * u, gy - 4 * u, x - 44 * u, gy - 42 * u, x, gy - 60 * u, x + 44 * u, gy - 40 * u, x + 52 * u, gy - 4 * u], "#1b501c", 1.4);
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
          c.moveTo(gx - 20 * u, gy - 92 * u);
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
                [-19, -61],
                [13, -52],
              ]
            : [
                [-13, -50],
                [S.g === 1 ? 9 : 13, S.g === 1 ? -88 : -50],
              ],
          held: () => look && line([-20, -62, -30, -61], 4, "#1d1d20", 1),
        });
        if (S.g === 1) label("Hm?", gx - 34 * u, gy - 196 * u, 20);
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
        const y = H - 76 * u,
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
          return S.t > (S.ht = S.hk === id ? S.ht : ((S.hk = id), S.t + p.rt)) ? { x: S.W * 0.5, y: S.H * 0.7, hold: 1, kh: " " } : null;
      },
    },
  );

  // ---- the bus bathroom door
  scn(
    "bus",
    {
      n: "The bus bathroom",
      on: (x) => (x.road ? 3 : 0),
      how: "A freshman wants to ride to the stadium in there. Tap left, right, left, right to pull. Rest when he pulls back.",
      keys: "Left and right arrows, in turn",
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
      on: () => 1,
      how: "He was up late. Bring five coffees down the hall. Slide your thumb away from the side that dips.",
      keys: "Hold left or right to level the tray",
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
          S.va += S.kd * lv(S, 0.44, 0.8, 0.92) * (0.7 + hsh(S.seed, S.k + 30) * 0.6);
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
        S.hint = S.crk && S.ct - S.crk < 0.6 ? "The floor creaks" : "";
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
      on: () => 1.1,
      how: "Their drumline plays a bar. Play it back on the same drums, in time.",
      keys: "Keys 1, 2, 3 are the drums",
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
        const d = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2 }[k];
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
          oval(x, y, 8.4 * u, 6.4 * u, n.v == null ? INK : n.v > 0.6 ? "#207c22" : n.v > 0 ? "#b07a1e" : "#a33326", 0, -0.35);
          line([x + 7 * u, y, x + 7 * u, y - 24 * u], 1.7 * u, INK);
          c.globalAlpha = 1;
        });
        const b = (S.t - S.t0) / S.sl;
        if (b > -2 && b < 8.6 && S.q == null) {
          const x = X(Math.max(-0.6, b));
          line([x, sy - 5, x, sy + sh + 5], 2.4, S.ph === "ans" ? "#a33326" : "#8a7d66");
        }
        if (S.ph === "ans" && b < 0) label("Yours", W / 2, sy + sh / 2, 26 * u);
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
          const q = (1 - h) * 26 * u;
          line([x + r * 0.9, y + r * 0.95, x + r * 0.14, y - q * 0.7], 5.4 * u, "#a57f4e", 1.4);
          oval(x + r * 0.1, y - q * 0.75, 5 * u, 4 * u, "#c9a77a", 1.2);
          txt(["Snare", "Tenors", "Bass"][d] + (S.keys ? `  ${d + 1}` : ""), x, y + r * 0.43, 17 * u, "#5c4c36");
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
          return { x, y, k: String(d + 1) };
        }
      },
    },
  );

  // ---- the flag, the tunnel, and a great deal of smoke
  scn(
    "flag",
    {
      n: "Run the flag out",
      on: (x) => (x.home ? 1.8 : 0.4),
      how: "You are in front with the flag and the smoke machine is winning. Slide to steer around people.",
      keys: "Hold left or right",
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
        S.nx = 0.9;
        S.n = 0;
        S.ok = 0;
        S.T = 14;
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
          S.ob.push({ x: a, z: 15, k: Math.floor(h * 5), n: S.n });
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
        S.hint = S.t < 1.6 ? "Slide to steer" : "";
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
      on: () => 1,
      how: "Three of their signals matter today. Slide the binoculars onto those boards and hold still to read them.",
      keys: "Hold the arrow keys to look around",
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
        S.men.forEach((m) => (m.p = [((m.g % 5) + 0.5) / 5 - 0.5 + (h(m.g + 70) - 0.5) * 0.05, m.g < 5 ? 0.3 : 0.49]));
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
            note(S, y ? "Got it" : "Means nothing", X, Y - 120 * S.u, y);
            sfx(y ? "tick" : "cut");
          }
        }
        S.hint = S.t < 2 ? "Hold steady on a board" : "";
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
        const w = 172 * u,
          y = H - 128 * u;
        box(W / 2 - w / 2, y, w, 62 * u, PAPER, 1.6);
        S.want.forEach((s, i) =>
          put(W / 2 + (i - 1) * 54 * u, y + 31 * u, u * 1.05, 0, () => {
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
      on: (x) => (x.home ? 1.3 : 0),
      how: "Pull back, aim, let go. The people waving want one, and they will not stand still.",
      keys: "Hold left or right to aim, hold space for power, let go to fire",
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
        if (S.q != null || S.n < 1 || S.pwr < 0.06) return ((S.pwr = 0), void (S.ox = null));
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
          const ok = bd < lv(S, 42, 31, 27) * S.u * room(S, this.hw(S)) * (S.keys ? 1.25 : 1);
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
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.kd = -1;
        if (k === "ArrowRight" || k === "d") S.kd = 1;
        if (k === " ") S.pmp = 1;
      },
      keyup(S, k) {
        if (/Left|^a$/.test(k) && S.kd < 0) S.kd = 0;
        if (/Right|^d$/.test(k) && S.kd > 0) S.kd = 0;
        if (k === " " && S.pmp) {
          S.pmp = 0;
          this.fire(S);
        }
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
          pw = (f.r + 0.2) / 3.4 + nz(S, id + "p", e * 0.7);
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
      on: (x) => (x.wx === "wind" ? 2 : 1),
      how: "Tap the ball where your foot should meet it: low, and on the side the wind is blowing to. One line for every 5 mph.",
      keys: "Left and right move the mark, space kicks",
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
      next(S) {
        const h = hsh(S.seed, S.i + 2),
          m = lv(S, 2, 3, 4);
        S.w = (h < 0.5 ? -1 : 1) * (1 + Math.floor(hsh(S.seed, S.i + 20) * m)) * 5;
        if (S.i && S.w === S.lw) S.w = -S.w;
        S.lw = S.w;
        // late in the swing the flag can turn
        S.gu = S.i > 0 && hsh(S.seed, S.i + 30) < lv(S, 0, 0.65, 0.85) ? (S.w > 0 ? -1 : 1) * (S.i % 2 ? 10 : 5) : 0;
        S.t0 = S.t;
        S.sw = lv(S, 2.4, 1.6, 1.4) / deep(S);
        S.fl_ = null;
        S.cur = 0;
      },
      wind(S) {
        return S.w + (S.gu && S.t - S.t0 > S.sw * 0.42 ? S.gu : 0);
      },
      by: (S) => [S.W / 2, S.H * 0.68, 78 * S.u],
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
        S.hint = S.fl_ ? "" : `Wind ${Math.abs(w)} mph to the ${w > 0 ? "right" : "left"}`;
        if (S.fl_) {
          if (S.t - S.fl_.t > 1.05) {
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
      key(S, k) {
        if (k === "ArrowLeft" || k === "a") S.cur = Math.max(-5, S.cur - 1);
        if (k === "ArrowRight" || k === "d") S.cur = Math.min(5, S.cur + 1);
        if (k === " " || k === "Enter") this.go(S, S.cur, 0.3);
      },
      draw(S) {
        const { W, H, u } = S,
          [bx, by, r] = this.by(S),
          w = this.wind(S),
          hz = H * 0.42,
          far = 1 - S.i * 0.11;
        wall(S, "end", () => {
          shade(0, hz, "#b9c3c0", "#ead9b6");
          for (let i = 0; i < 5; i++) {
            c.globalAlpha = 0.35;
            blob(
              [
                W * (i * 0.27 - 0.1),
                H * (0.09 + (i % 3) * 0.05),
                W * (i * 0.27 + 0.05),
                H * (0.07 + (i % 3) * 0.05),
                W * (i * 0.27 + 0.22),
                H * (0.09 + (i % 3) * 0.05),
                W * (i * 0.27 + 0.06),
                H * (0.11 + (i % 3) * 0.05),
              ],
              "#f3ead8",
              0,
            );
            c.globalAlpha = 1;
          }
          // empty seats, two hours early
          poly([0, hz, 0, hz - 74 * u, W, hz - 74 * u, W, hz], "#9d9482", 1.4);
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
        const f = S.fl_;
        if (!f || f.x == null) {
          poly([bx - 40 * u, by + r * 1.62, bx + 40 * u, by + r * 1.62, bx + 22 * u, by + r * 1.3, bx - 22 * u, by + r * 1.3], "#2b2622", 1.6);
          c.save();
          c.beginPath();
          c.moveTo(bx, by - r * 1.5);
          c.quadraticCurveTo(bx + r * 1.75, by, bx, by + r * 1.5);
          c.quadraticCurveTo(bx - r * 1.75, by, bx, by - r * 1.5);
          c.closePath();
          pen("#87512f", 2.4);
          c.clip();
          c.fillStyle = "#6b3d22";
          c.beginPath();
          c.ellipse(bx + r * 0.75, by + r * 0.1, r * 0.7, r * 1.7, 0, 0, TAU);
          c.fill();
          for (let i = 0; i < 90; i++) oval(bx + (hsh(i, 1) - 0.5) * r * 1.9, by + (hsh(i, 2) - 0.5) * r * 2.9, 1.1, 1.1, "rgba(40,20,10,.35)", 0);
          c.restore();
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
          if (S.keys) {
            const x = bx + S.cur * r * 0.2;
            poly([x - 9, by + r * 0.42 + 34 * u, x + 9, by + r * 0.42 + 34 * u, x, by + r * 0.42 + 19 * u], "#e8c46a", 1.4);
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
          pig(c, x, y, Math.max(4, r * 0.82 * Math.pow(1 - t, 1.6) + 5 * u), S.t * 14);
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
      on: () => 1,
      how: "Follow the dots around the ankle without lifting your finger. Lift early and it peels.",
      keys: "Press the arrow that points to the next dot",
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
        S.T = lv(S, 16, 9.5, 8) / (1 + S.dep * 0.1);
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
          S.hold = null;
          if (S.i > 2) end(S, 0.72 + 0.3 * cl((S.T - S.t) / 5, 0, 1) - S.err * 0.035, ["", "", "Good tape", "Not one wrinkle"]);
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
        if (S.t > S.T * (S.keys ? 1.5 : 1)) end(S, (S.done_ / 31) * 0.62 - S.err * 0.02, ["Feet taped together", "It holds, for now", "", ""]);
      },
      bar: (S) => ["Bus is running", 1 - S.t / (S.T * (S.keys ? 1.5 : 1))],
      tap(S, X, Y) {
        const [x, y] = this.spot(S, Math.max(0, S.k - (S.k ? 1 : 0)));
        S.on_ = Math.hypot(X - x, Y - y) < 56;
        S.lx = X;
        S.ly = Y;
        this.drag(S, X, Y);
      },
      drag(S, X, Y) {
        if (S.q != null || !S.on_) return;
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
      key(S, k) {
        if (S.q != null || !/^Arrow/.test(k) || S.t < (S.kl || 0)) return;
        if (k === this.dir(S)) {
          S.kl = S.t + 0.09;
          this.hitd(S);
        } else {
          S.kl = S.t + 0.3;
          this.rip(S);
        }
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
            oval(x, y, me_ ? 19 : 9, me_ ? 19 : 9, me_ ? "#e8c46a" : "rgba(239,230,210,.7)", me_ ? 2 : 1.2);
            if (me_)
              txt(
                S.keys ? { ArrowUp: "\u2191", ArrowDown: "\u2193", ArrowLeft: "\u2190", ArrowRight: "\u2192" }[this.dir(S)] : String(i + 1),
                x,
                y + 1,
                21,
                INK,
              );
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
      on: () => 1.1,
      how: "Words are coming out of your mouth. Tap the ones worth saying. Let the rest go by.",
      keys: "Keys 1, 2, 3 for left, middle, right",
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
        S.nx = 0.5;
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
          .filter((a) => Math.abs(a[1] - X) < a[3] * 0.55 && Math.abs(a[2] - Y) < 46 * S.u)
          .sort((a, b) => Math.abs(a[2] - Y) - Math.abs(b[2] - Y))[0];
        if (w) this.hit(S, w[0]);
      },
      key(S, k) {
        const l = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 }[k];
        const w = S.wd.find((w) => !w.d && w.l === l);
        if (w) this.hit(S, w);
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
          // light from above
          const g = c.createRadialGradient(W / 2, 0, 10, W / 2, 0, H * 0.7);
          g.addColorStop(0, "rgba(255,240,205,.32)");
          g.addColorStop(1, "rgba(255,240,205,0)");
          c.fillStyle = g;
          c.fillRect(0, 0, W, H);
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
          c.font = font(24 * u, 850);
          let px = 24 * u;
          const mw = c.measureText(w.t).width;
          if (mw > g_ * 0.92 - 14) px *= (g_ * 0.92 - 14) / mw;
          px = Math.max(14, px);
          c.font = font(px, 850);
          const ww = Math.max(74 * u, c.measureText(w.t).width + 18);
          box(x - ww / 2, y - 23 * u, ww, 46 * u, w.k === "yes" ? "#207c22" : w.k === "no" ? "#8f2f22" : PAPER, 1.8, 2);
          txt(w.t, x, y + 1, px, w.k === "yes" || w.k === "no" ? "#fff" : INK, "center", 850);
          c.globalAlpha = 1;
        });
        if (S.keys)
          [0, 1, 2].forEach((l) => txt(String(l + 1), W / 2 + (l - 1) * Math.min(W / 3, 250 * u) * 0.8, H * 0.53, 20, "rgba(243,234,216,.8)"));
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
      on: (x) => (x.road ? 0.4 : 1.1),
      how: "Sixteen people, one gate. Sign what needs signing, pose for the phones, slap the hands.",
      keys: "Keys 1 sign, 2 photo, 3 high five",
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
        const b = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 }[k];
        if (b != null) this.go(S, b);
      },
      thing(S, k, x, y) {
        const [A, B] = S.mc[0];
        put(x, y, 1, 0, () => {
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
            (blob([-9, 14, -10, -4, -3, -6, -3, -25, 4, -25, 4, -6, 10, -4, 10, 14], B === "#ece4d2" ? A : B, 1.3), txt("1", 0, 5, 11, INK));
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
          txt(["Sign", "Photo", "High five"][b] + (S.keys ? `  ${b + 1}` : ""), x, y + 31 * u, 19 * u, INK);
        });
      },
      bot(S, p) {
        if (S.i > 15 || S.t < S.t0 + p.rt * 1.8 + Math.abs(nz(S, S.i, p.sd * 5))) return;
        const w = this.want(S.q_[S.i]),
          b = slip(S, S.i, p.er * 1.3) ? (w + 1) % 3 : w,
          [x, y] = this.btn(S, b);
        return { x, y, k: String(b + 1) };
      },
    },
  );

  // ---- their walk-through, our sprinklers
  scn(
    "spri",
    {
      n: "Water the grass",
      on: (x) => (x.home ? (x.wx === "rain" || x.wx === "snow" ? 0 : 1.2) : 0),
      how: "They are walking through plays on your field. Tap a sprinkler as they step over it. It takes a beat to come on.",
      keys: "Keys 1 to 6 are the valves",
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
        S.w_ = lv(S, 11, 8, 8);
        S.all = 8;
      },
      head(S, i) {
        const w = Math.min(S.W, 700 * S.u);
        return [S.W / 2 + (i % 2 ? 1 : -1) * w * 0.23, S.H * (0.3 + Math.floor(i / 2) * 0.2)];
      },
      R: (S) => 40 * S.u,
      px(S, g, j) {
        return S.W / 2 + g.d * (-S.W / 2 - 60 * S.u + (S.t - g.t) * g.v * S.u - j * 40 * S.u);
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
            r: (S.n + Math.floor(h * 2)) % 3,
            d: hsh(S.seed, S.n + 20) < 0.5 ? 1 : -1,
            v: (92 + h * 62) * lv(S, 0.85, 1.05, 1.25) * deep(S),
            t: S.t,
            m: [0, 0, 0],
            n: S.n,
          });
          S.n++;
          S.nx = lv(S, 1.65, 1.4, 1.25);
        }
        S.sp.forEach((t0, i) => {
          const a = S.t - t0;
          if (a < 0.24 || a > 0.75) return;
          const [x] = this.head(S, i);
          S.g.forEach((g) => {
            if (g.r !== Math.floor(i / 2)) return;
            g.m.forEach((m, j) => {
              if (m || Math.abs(this.px(S, g, j) - x) > this.R(S)) return;
              g.m[j] = S.ct;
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
          end(S, S.wet / lv(S, 19.5, 25.5, 28), ["You watered the logo", "A few wet socks", "Squeaking all day", "Soaked"]);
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
      key(S, k) {
        if (k >= "1" && k <= "6") this.go(S, k - 1);
      },
      draw(S) {
        const { W, H, u } = S;
        wall(S, "prac", () => {
          shade(0, H * 0.14, "#d3cfb9", "#efe0bb");
          trees(H * 0.12, W, 34 * u, "#7db066", 8);
          lawn(0, H * 0.13, W, H, 10, 0, "#4da235", "#42962b");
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
              on_ = a > 0.24 && a < 0.8;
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
            const up = a < 0.95 ? Math.min(1, a * 6) : 0;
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
                  k: S.kt[1],
                  n: [12, 54, 88, 7, 71, 33][(g.n + j * 2) % 6],
                  sk: SKN[(g.n * 3 + j) % 7],
                  p: m ? (w < 0.5 ? "cheer" : "run") : "run",
                  a: S.t * (m ? 17 : 7) + j,
                  bd: [0.1, 1, 0.3][j],
                });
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
            if (a > 0.24 && a < 0.8) {
              const z = Math.min(1, (a - 0.24) * 6);
              for (let q = -3; q < 4; q++)
                line(
                  [x, y - 13 * u, x + q * 11 * u * z, y - (74 - Math.abs(q) * 8) * u * z, x + q * 22 * u * z, y + 10 * u],
                  2.2,
                  q % 2 ? "rgba(214,232,236,.95)" : "rgba(180,206,214,.9)",
                  0,
                  1,
                );
            }
            if (S.keys) label(String(i + 1), x, y + 30 * u, 16);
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
            if (S.nb["done" + g.n]) continue;
            // aims to have the middle man over the head when the water comes
            const lead = 0.42,
              m = (this.px(S, g, 1) - x) * g.d + g.v * S.u * (lead + nz(S, id, p.sd * 3.4));
            if (m >= 0 && m < 30 * S.u && !slip(S, id, p.er * 2.2) && S.w_ > 0) {
              S.nb["done" + g.n] = 1;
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
      on: () => 1,
      how: "Their captain is in the other tub. Tap the moment he blinks. Both eyes. Nothing else counts.",
      keys: "Space when he blinks",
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
          S.nx = d + 0.62 + hsh(S.seed, S.i + 60) * 0.85;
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
      key(S, k) {
        if (k === " " || k === "Enter") this.go(S);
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
      on: (x) => (x.riv ? 2.2 : 1),
      how: "He talks, you answer. Pick the comeback that rhymes with his last word, before he walks off.",
      keys: "Keys 1, 2, 3 pick an answer",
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
      key(S, k) {
        if (k >= "1" && k <= "3") this.go(S, k - 1);
      },
      draw(S) {
        const { W, H, u } = S,
          fy = H * 0.66;
        wall(S, "fifty", () => {
          shade(0, H * 0.3, "#4b5564", "#8b8478");
          crowd(-6, H * 0.05, W + 12, H * 0.27, [S.mc[0][0], S.mc[1][0], "#b9ad97", S.mc[0][0]], 19 * u, 3);
          c.fillStyle = "rgba(24,22,30,.35)";
          c.fillRect(0, 0, W, H * 0.34);
          lawn(0, H * 0.335, W, H, 8);
          for (let i = 0; i < 5; i++) {
            c.fillStyle = "rgba(232,225,208,.75)";
            c.fillRect(0, H * (0.37 + i * i * 0.026), W, 1.4 + i);
          }
          [0.06, 0.94].forEach((q) => {
            const g = c.createRadialGradient(W * q, 8, 3, W * q, 8, 170 * u);
            g.addColorStop(0, "rgba(255,244,214,.8)");
            g.addColorStop(1, "rgba(255,244,214,0)");
            c.fillStyle = g;
            c.fillRect(0, 0, W, H * 0.4);
          });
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
        c.font = font(px, 800);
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
            c.font = font(px, 800);
            const a = r.slice(0, r.length - lastw.length),
              tw = c.measureText(r).width,
              aw = c.measureText(a).width;
            txt(a, W / 2 - tw / 2, yy, px, INK, "left");
            txt(lastw, W / 2 - tw / 2 + aw, yy, px, "#a33326", "left", 900);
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
          const r = wraps(o[0], ww - 58 * u);
          c.textAlign = "left";
          c.textBaseline = "middle";
          c.fillStyle = INK;
          r.forEach((t, j) => c.fillText(t, x - ww / 2 + 46 * u, yy + (j - (r.length - 1) / 2) * q * 1.24));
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
      on: (x) => (x.home ? (x.night ? 2 : 1.2) : 0),
      how: "The panels came back from repair the wrong way up. Tap one to turn it until the picture is right.",
      keys: "Keys 1 to 9 turn a panel",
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
      key(S, k) {
        if (k >= "1" && k <= "9") this.go(S, k - 1);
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
          if (S.keys && S.q == null) label(String(i + 1), x - s / 2 + 15, y - s / 2 + 17, 15);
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
      on: (x) => (x.wx === "snow" ? 9 : x.wx === "cold" ? 1.6 : 0),
      how: "Clear the yard lines and the numbers. Somebody is making a snow angel out there. Go around him.",
      keys: "Hold the arrow keys to push the shovel",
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
        // yard lines every 0.2 of the width and one row of numbers, as cells to be cleared
        S.c_ = [];
        for (let l = 0; l < 4; l++) for (let y = 0; y < 13; y++) S.c_.push({ x: -0.72 + l * 0.48, y: 0.14 + y * 0.052, d: 0 });
        for (let g = 0; g < 3; g++) for (let k = 0; k < 4; k++) S.c_.push({ x: -0.48 + g * 0.48 + (k - 1.5) * 0.1, y: 0.6, d: 0, b: 1 });
        S.a = { x: hsh(S.seed, 1) < 0.5 ? -0.24 : 0.24, y: 0.3 };
        S.x = S.tx = 0;
        S.y = S.ty = 0.84;
        S.T = (lv(S, 11, 7.6, 7) / (1 + S.dep * 0.12)) * cl(this.hw(S) / (203 * S.u), 1, 1.5);
        S.kd = [0, 0];
        S.path = [];
        S.dn = 0;
        S.ow = 0;
      },
      hw: (S) => Math.min(S.W * 0.52, 400 * S.u),
      step(S, dt) {
        if (S.q != null) return;
        const sp = lv(S, 1.35, 1.25, 1.2) * dt;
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
        if (Math.hypot((S.a.x - S.x) * this.hw(S), (S.a.y - S.y) * S.H) < 44 * S.u && !(S.at_ > S.t)) {
          S.ow++;
          S.at_ = S.t + 1.4;
          note(S, ["That is a guard", "He was almost done"][S.ow % 2], S.W / 2 + S.a.x * this.hw(S), S.a.y * S.H - 60 * S.u, 0);
          sfx("groan");
        }
        const k = S.dn / S.c_.length;
        S.hint = `${Math.round(k * 100)}% clear`;
        if (k >= 0.97) end(S, 0.78 + 0.22 * cl((S.T - S.t) / 3, 0, 1) - S.ow * 0.08, ["", "", "You can read it", "Every line"]);
        else if (S.t > S.T) end(S, k - 0.32 - S.ow * 0.08, ["A path to nowhere", "Some of the lines", "You can read it", "Every line"]);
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
        c.drawImage(S.sn, 0, 0, W, H);
        // the snow angel, a guard in full pads
        const ax = X(S.a.x),
          ay = S.a.y * H,
          f = S.calm ? 0.5 : 0.5 + Math.sin(S.ct * 4) * 0.5;
        [-1, 1].forEach(
          (d) => (
            oval(ax + d * 25 * u, ay - 12 * u, 24 * u, 22 * u, "rgba(120,136,150,.35)", 0),
            oval(ax + d * 13 * u, ay + 34 * u, 15 * u, 21 * u, "rgba(120,136,150,.35)", 0)
          ),
        );
        put(ax, ay + 58 * u, u * 1.18, 0, () =>
          guy(0, 0, 100, {
            ns: 1,
            sk: SKN[1],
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
        // still coming down
        if (!S.calm) {
          c.fillStyle = "rgba(255,255,255,.9)";
          for (let i = 0; i < 46; i++) {
            const y = ((hsh(i, 5) + S.ct * (0.07 + hsh(i, 6) * 0.08)) % 1) * H;
            c.fillRect(((((hsh(i, 7) + Math.sin(S.ct * 0.7 + i) * 0.012) % 1) + 1) % 1) * W, y, 2.6, 2.6);
          }
        }
      },
      bot(S, p) {
        if (S.t < p.rt + 0.1) return;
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
      on: (x) => (x.wx === "rain" ? 9 : x.home ? 0.8 : 0.4),
      how: "The roof leaks in eleven places and you have one bucket. Watch where the ceiling swells, and be there.",
      keys: "Hold left or right",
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
          oval(x, top, (9 + s * 13) * u, (4 + s * 8) * u, "#9fb6b9", 1.4);
          if (a > 0.42) {
            const t = Math.pow((a - 0.42) / d.f, 1.5),
              y = top + 10 * u + (H * 0.745 - top) * t;
            c.beginPath();
            c.moveTo(x, y - 19 * u);
            c.quadraticCurveTo(x + 11 * u, y + 2 * u, x, y + 9 * u);
            c.quadraticCurveTo(x - 11 * u, y + 2 * u, x, y - 19 * u);
            pen("#b7d0d6", 1.6);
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
      on: (x) => (x.sen ? 12 : 0),
      how: "Remember who holds which number. Then the signs come down, and each senior needs his own family.",
      keys: "Keys 1 to 5 pick a family",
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
          S.p0 = S.t + 0.35;
          S.hint = "Whose family?";
        } else if (S.ph === "ask" && t > lv(S, 4.4, 3.6, 3)) this.go(S, -1);
        else if (S.ph === "hug" && t > 0.85) {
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
      key(S, k) {
        if (k >= "1" && k <= "5") this.go(S, k - 1);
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
          if (S.keys) label(String(i + 1), x, y + 26 * u, 17);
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
      on: (x) => (x.po ? 9 : 0.8),
      how: "Four shots. Take the picture when all eight look at the camera with their eyes open. It never lasts.",
      keys: "Space takes the picture",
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
        S.nx = 1;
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
      key(S, k) {
        if (k === " " || k === "Enter") this.go(S);
      },
      draw(S) {
        const { W, H, u } = S,
          [A] = S.mc[0];
        wall(S, "hallw", () => {
          c.fillStyle = "#77604a";
          c.fillRect(0, 0, W, H);
          // paneled wall and a painted portrait of somebody important
          for (let x = (W / 2) % (90 * u); x < W; x += 90 * u)
            (box(x + 8 * u, 40 * u, 74 * u, H * 0.55, "", 1.2), line([x, 0, x, H * 0.62], 1.4, "#5b4735"));
          c.fillStyle = "#5b4735";
          c.fillRect(0, H * 0.6, W, 12 * u);
          c.fillStyle = "#8a4a3c";
          c.fillRect(0, H * 0.6 + 12 * u, W, H);
          hatch(0, H * 0.6 + 12 * u, W, H * 0.4, "rgba(50,20,14,.2)", 6);
          const cx_ = W / 2;
          box(cx_ - 64 * u, 26 * u, 128 * u, 78 * u, "#b8912f", 1.8);
          box(cx_ - 56 * u, 34 * u, 112 * u, 62 * u, A, 1.4);
          txt(`${G.y}`, cx_, 66 * u, 44 * u, on(A) === "#ffffff" ? "#f3ead8" : INK, "center", 900);
        });
        const one = (i, x, y, h) => {
          const f = S.f[i],
            m = S.men[i],
            b = f.b;
          guy(x, y, h, {
            ...body(i * 9 + (m.i || 0), { sk: skn(m) }),
            top: "jacket",
            sh: i % 2 ? "#33383f" : "#3a3f48",
            pt: "#2c3036",
            w: i < 4 ? 1.35 : 1.12,
            nolegs: 1,
            ns: 1,
            sx: 0,
            lids: b === 1 ? [1, 1] : [0, 0],
            look: b === 2 ? 1.2 : 0,
            tilt: b === 2 ? 0.16 : 0,
            op: b === 3 ? 0.7 : 0,
            mo: b ? 0 : 0.55,
            hy: b === 2 ? -0.4 : 0,
            hands:
              b === 4
                ? [
                    [-12, -52],
                    [10, -92],
                  ]
                : [
                    [-10, -50],
                    [10, -50],
                  ],
            body(w, sy) {
              poly([-3.4, sy - 3, 3.4, sy - 3, 0, sy + 13], "#efe7d4", 0.8);
              poly([-1.3, sy - 1, 1.3, sy - 1, 2, sy + 11, 0, sy + 14, -2, sy + 11], A, 0.7);
            },
          });
        };
        const g = Math.min(W / 4.1, 132 * u);
        for (let i = 0; i < 4; i++) one(i, W / 2 + (i - 1.5) * g, H * 0.575, 262 * u);
        box(-8, H * 0.52, W + 16, 14 * u, "#9a7650", 1.6);
        c.fillStyle = "#7c5f3f";
        c.fillRect(0, H * 0.52 + 14 * u, W, 30 * u);
        for (let i = 4; i < 8; i++) one(i, W / 2 + (i - 5.5) * g, H * 0.775, 278 * u);
        box(-8, H * 0.715, W + 16, 14 * u, "#9a7650", 1.6);
        c.fillStyle = "#7c5f3f";
        c.fillRect(0, H * 0.715 + 14 * u, W, 40 * u);
        // the frame lines in the finder
        c.strokeStyle = "rgba(239,230,210,.9)";
        c.lineWidth = 2.4;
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
        oval(W / 2, by, 42 * u, 42 * u, "#2b2622", 2);
        oval(W / 2, by, 34 * u, 34 * u, S.ct - (S.fl2 || -9) < 0.15 ? "#fff" : "#b8412f", 1.6);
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
      on: (x) => (x.riv ? 2.6 : 1.1),
      how: "He swings a foam finger. See which arm goes up, tap the other side to lean away, then shove him while he wobbles.",
      keys: "Left and right arrows lean, space shoves",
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
        if (S.q != null || S.t - S.lt < 0.62) return;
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
        if (k === "ArrowLeft" || k === "a") this.lean(S, -1);
        if (k === "ArrowRight" || k === "d") this.lean(S, 1);
        if (k === " " || k === "ArrowUp" || k === "Enter") this.shove(S);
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
            [-6, -88],
            [8, -88],
          ],
          op: 0.4,
          held: (q) => q.forEach((z) => oval(z[0], z[1], 6, 6, S.mc[0][1], 1.1)),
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
          return { x: S.W / 2, y: S.H * 0.5, k: " " };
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
      S.sck || (S.sck = { ...S.kt[0], j: "#cfc7b4", num: "#46423b", h: "#b5ad9a", st: "#8a8271", p: "#bdb5a3", sock: "#8a8577", trim: "#77705f" }),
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
        S.r0 = S.t + 0.25;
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
          if (S.t - S.res.st < (M.gap || 0.8)) return;
          const was = S.res;
          S.res = null;
          S.rp++;
          let wait = 0;
          if (S.rp >= rep) {
            S.rp = 0;
            S.sg++;
            if (S.sg > 2) return ((S.res = was), end(S, S.pt / (rep * 3), m.end));
            wait = 0.75;
            note(S, m.st[S.sg], S.W / 2, S.H * 0.3);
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
    lawn(0, H * hz, W, H, o.n || 9, 0, o.g1 || "#56a634", o.g2 || "#4d9d2c");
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
      why: "Three cones, one runner, no arm tackles.",
      pos: [6, 8],
      unit: "rd",
      st: ["Straight ahead", "One fake", "Full speed"],
      end: ["Arm tackles", "Late to the party", "Wrapped up", "Clean and square"],
      how: "Tap the cone he is running to, then tap it again just as he gets there.",
      keys: "Keys 1, 2, 3 pick a cone, space wraps him up",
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
      key(S, k) {
        if (k >= "1" && k <= "3") this.go(S, k - 1);
        else if (k === " " || k === "Enter") this.go(S, S.ln);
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
      why: "He carries it like a grocery bag. Go get it.",
      pos: [5, 6],
      unit: "pd",
      st: ["Loose arm", "Switches hands", "Covers it up"],
      end: ["He still has it", "One came loose", "Ball is out", "Took everything"],
      how: "Punch the ball when it swings away from his ribs. One punch a rep.",
      keys: "Space throws the punch",
      tx: [
        "He punched a man in the hip nine times. The hip is fine.",
        "A couple came out. One of those was dropped before he got there.",
        "The ball came out and he knew which way it would bounce.",
        "The backs have started carrying it with both hands at dinner.",
      ],
    },
    {
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 7 + S.rp * 3, i);
        S.f0 = h(1) * 6;
        S.w = lv(S, 3.3, 4.5, 5.1) * hd(S);
        S.sd = h(2) < 0.5 ? -1 : 1;
        S.sw = S.sg ? 0.7 + h(3) * 0.8 : 99;
        S.cv = S.sg > 1 ? 0.5 + h(4) * 0.8 : 99;
        S.lim = 3.1;
        S.pn = null;
      },
      // how far off his ribs the ball is, -1 to 1, and which arm has it
      at_(S, t) {
        t = Math.max(0, t);
        const cv = t > S.cv && t < S.cv + 0.8,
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
          far = X == null ? 0 : Math.hypot(X - x, Y - y) / S.u,
          v = far > 62 ? 0 : a.o > 0.66 ? 1 : a.o > 0.35 ? 0.7 : a.o > 0 ? 0.25 : 0;
        S.pn = { x: X == null ? x : X, y: Y == null ? y : Y, a, v };
        this.score(
          S,
          v,
          far > 62 ? "All hip" : v === 1 ? "Ball is out" : v > 0.6 ? "It came loose" : a.cv ? "Two hands on it" : "Tucked tight",
          S.W / 2,
        );
      },
      tap(S, X, Y) {
        this.go(S, X, Y);
      },
      key(S, k) {
        if (k === " " || k === "Enter") this.go(S);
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
        if (front && !loose) pig(c, bx, by, 34 * u, 1.2);
        arm(-a.d, X - a.d * (a.cv ? -10 : 104) * u, H * (a.cv ? 0.57 : 0.6), 0);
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
        ball(X, H * 0.265, 52 * u, 56 * u, K.h, 2.2);
        line([X, H * 0.265 - 55 * u, X, H * 0.265 + 38 * u], 11 * u, K.st);
        blob(
          [X - 30 * u, H * 0.265 + 42 * u, X + 30 * u, H * 0.265 + 42 * u, X + 25 * u, H * 0.265 + 58 * u, X - 25 * u, H * 0.265 + 58 * u],
          SKN[2],
          1.6,
        );
        if (!front && !loose) {
          pig(c, bx, by, 36 * u, 1.35);
          oval(bx - a.d * 20 * u, by + 4 * u, 13 * u, 17 * u, SKN[2], 1.6);
        }
        c.restore();
        if (loose) {
          const q = S.t - S.res.st;
          pig(c, bx + a.d * q * 150 * u, by - q * 240 * u + q * q * 620 * u, 34 * u, q * 12);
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
      why: "Run backwards. Then stop doing that, fast.",
      pos: [7],
      unit: "pd",
      st: ["Honest routes", "Head fakes", "Double moves"],
      end: ["Turned around", "A step behind", "In his pocket", "Ran his route for him"],
      how: "Stay low until he breaks. The moment he goes, tap the way he went: left, right, down past you, or up where he came from.",
      keys: "Arrow keys, the way he breaks",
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
        S.tb = 0.75 + h(2) * 1.05;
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
  drill(
    "grd",
    {
      n: "Read the guards",
      why: "The guards always know the play, and they cannot keep a secret.",
      pos: [6],
      unit: "rd",
      st: ["Watch the guards", "Quicker snap", "Everybody lies"],
      end: ["Read the wrong book", "Read it slowly", "First to the hole", "Called their play out loud"],
      how: "Watch the two guards. One pulls: scrape that way. Both fire out: fill. Both sit back: drop.",
      keys: "Left scrapes left, up fills, right scrapes right, down drops",
      tx: [
        "He filled a hole that was not there. It is there now.",
        "He got it right, about when the runner scored.",
        "He was in the gap before the back was.",
        "He pointed at the hole before the snap. The guard apologized to his coach.",
      ],
    },
    {
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 13 + S.rp * 5, i);
        S.d = Math.floor(h(1) * 4);
        if (S.d === S.ld) S.d = (S.d + 1 + Math.floor(h(5) * 3)) % 4;
        S.ld = S.d;
        S.tb = 0.7 + h(2) * 0.9;
        S.ly = S.sg > 1 ? (S.d + 1 + Math.floor(h(3) * 3)) % 4 : -1;
        S.my_ = -1;
      },
      live(S, dt, t) {
        S.hint = t < S.tb ? "Guards: the two men with towels" : "";
        if (t > S.tb + lv(S, 1.65, 1.36, 1.2) / deep(S)) this.score(S, 0, "Still reading");
      },
      go(S, i) {
        if (!this.open(S)) return;
        const r = S.t - S.r0 - S.tb;
        S.my_ = i;
        const v = r < 0.05 ? 0 : i !== S.d ? 0 : quick(S, r, 0.52 - S.sg * 0.03);
        this.score(
          S,
          v,
          r < 0.05
            ? "Before the snap"
            : i !== S.d
              ? ["That was a pull left", "They fired out", "That was a pull right", "That was a pass"][S.d]
              : v === 1
                ? "In the gap"
                : v > 0.6
                  ? "Got there"
                  : "A step late",
        );
      },
      btn(S, i) {
        const w = Math.min((S.W - 16) / 4, 170 * S.u);
        return [S.W / 2 + (i - 1.5) * w, S.H - 104 * S.u, w - 6, 70 * S.u];
      },
      tap(S, X, Y) {
        if (Y < S.H * 0.7) return;
        const w = Math.min((S.W - 16) / 4, 170 * S.u),
          i = Math.floor((X - S.W / 2) / w + 2);
        if (i >= 0 && i < 4) this.go(S, i);
      },
      key(S, k) {
        if (DIRK[k] != null) this.go(S, DIRK[k]);
      },
      draw(S) {
        const { W, H, u } = S,
          t = Math.max(0, S.t - S.r0 - S.tb),
          pre = S.t - S.r0 < S.tb,
          g = Math.min(W / 5.3, 118 * u),
          K = scout(S);
        wall(S, "los", () => {
          yard(S, 0.27, { tower: 0.5, seed: 20, sky: "#62bcf3" });
          c.fillStyle = "rgba(232,225,208,.7)";
          c.fillRect(0, H * 0.585, W, 5);
          c.fillRect(0, H * 0.36, W, 2);
          c.fillRect(0, H * 0.75, W, 8);
        });
        const q = Math.min(1, t / 0.75);
        // passer and back
        man(c, W / 2, H * (0.435 - (S.d === 3 ? q * 0.03 : 0)), 150 * u, { k: K, n: 11, sk: SKN[4], p: "stand" });
        const bx = S.d === 0 ? -1 : S.d === 2 ? 1 : 0;
        man(c, W / 2 + (g * 0.7 + bx * q * g * 1.6) * (S.d === 3 ? 1 : 1), H * 0.415 + (S.d === 1 ? q * 0.05 * H : 0), 140 * u, {
          k: K,
          n: 24,
          sk: SKN[1],
          p: pre || S.d === 3 ? "stand" : "run",
          a: S.t * 13,
        });
        const guy_ = (i) => {
          const isG = i === 1 || i === 3,
            d = isG ? S.d : S.ly >= 0 ? S.ly : -1;
          let x = (i - 2) * g,
            y = 0.56,
            h = 185,
            p = "set",
            lean = 0;
          if (!pre) {
            const e = Math.min(1, t / 0.55);
            if (isG) {
              const pull = (d === 0 && i === 3) || (d === 2 && i === 1);
              if (pull) ((x += (d - 1) * e * g * 2.6), (y -= 0.035 * Math.min(1, e * 3)), (h -= 14), (p = "run"), (lean = (d - 1) * 0.2));
              else if (d === 1) ((y += e * 0.06), (h += e * 46), (p = "block"));
              else if (d === 3) ((y -= e * 0.04), (h -= e * 6), (p = "block"));
              else ((x += (d - 1) * e * 12 * u), (p = "block"));
            } else {
              // center and tackles: honest until the last stage
              p = "block";
              if (d === 3 || (S.ly < 0 && S.d === 3)) y -= e * 0.03;
              else if (d === 1) ((y += e * 0.03), (h += e * 18));
              else if (d === 0 || d === 2) x += (d - 1) * e * 20 * u;
            }
          }
          man(c, W / 2 + x, H * y, h * u, { k: K, n: [74, 66, 55, 68, 77][i], sk: SKN[(i * 2) % 6], p, lean, a: S.t * 14, bd: 1 });
          if (isG && !(p === "run")) box(W / 2 + x - 5 * u, H * y - h * 0.42 * u, 11 * u, 27 * u, "#e8c46a", 1.2, 1);
        };
        const pullers = S.d === 0 ? 3 : S.d === 2 ? 1 : -1;
        if (pullers > 0) guy_(pullers);
        [0, 4, 1, 3, 2].forEach((i) => i !== pullers && guy_(i));
        if (pre) pig(c, W / 2, H * 0.572, 10 * u, 0.2);
        // the inside of the helmet
        c.lineCap = "round";
        const bar = (a) => {
          line(a, 17 * u, "#2a2c30", 0, 1);
          line(
            a.map((v, i) => (i % 2 ? v - 4 * u : v)),
            4 * u,
            "#6b6f75",
            0,
            1,
          );
        };
        const f = Math.min(W * 0.5, 360 * u);
        bar([W / 2 - f - 30, H * 0.13, W / 2, H * 0.095, W / 2 + f + 30, H * 0.13]);
        bar([W / 2 - f - 30, H * 0.665, W / 2, H * 0.715, W / 2 + f + 30, H * 0.665]);
        bar([W / 2, H * 0.71, W / 2, H * 0.83, W / 2, H + 20]);
        [-1, 1].forEach((d) => {
          c.beginPath();
          c.moveTo(W / 2 + d * (f + 6), 0);
          c.quadraticCurveTo(W / 2 + d * (f - 34 * u), H * 0.4, W / 2 + d * (f + 6), H);
          c.lineTo(W / 2 + d * (W + f), H);
          c.lineTo(W / 2 + d * (W + f), 0);
          c.closePath();
          c.fillStyle = "#1f2023";
          c.fill();
        });
        RD.forEach((n, i) => {
          const [x, y, w, h] = this.btn(S, i),
            on_ = S.res && S.d === i;
          box(x - w / 2, y - h / 2, w, h, on_ ? "#cfe0c2" : S.res && S.my_ === i ? "#e3b4a6" : PAPER, 1.8, 3);
          put(x, y - 13 * u, 21 * u, [Math.PI, -Math.PI / 2, 0, Math.PI / 2][i], () => {
            line([-0.5, 0, 0.5, 0], 0.17, INK);
            line([0.12, -0.38, 0.5, 0, 0.12, 0.38], 0.17, INK);
          });
          txt(n, x, y + 20 * u, Math.min(17 * u, w / 5.4), INK);
        });
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const id = S.sg + "_" + S.rp,
          t = S.t - S.r0 - S.tb;
        if (t < p.rt * 1.55 + Math.abs(nz(S, id, p.sd * 3))) return;
        let d = S.d;
        if (slip(S, id, p.er * (S.sg > 1 ? 2.6 : 1.2))) d = S.ly >= 0 ? S.ly : (d + 1) % 4;
        const [x, y] = this.btn(S, d);
        return { x, y, k: KDIR[d] };
      },
    },
  );

  // ---- he sets, you answer
  const MV = ["Club left", "Bull rush", "Club right", "Rip under"];
  drill(
    "rush",
    {
      n: "Pass-rush moves",
      why: "Every tackle leaves a door open. Pick the right door.",
      pos: [5],
      unit: "pd",
      rep: 2,
      st: ["One move", "Move and counter", "Three in a row"],
      end: ["Stoned", "Got a hand on him", "Around the edge", "Lived in the backfield"],
      how: "Swipe the open way. He leans right: go left. He leans left: go right. Up on his heels: up. Hands too high: down.",
      keys: "Arrow keys, the open way",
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
        S.tb = S.t + (S.i ? 0.22 : 0.85 + hsh(S.seed, S.sg + S.rp * 5) * 0.6);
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
        if (S.hit_ && S.hit_.v >= 0.6) label(MV[S.hit_.i], X, H * 0.17, 21 * u);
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
      why: "It comes off somebody's helmet. It belongs to whoever wants it.",
      pos: [7, 8],
      unit: "pd",
      st: ["One tip", "A long way off", "Tipped twice"],
      end: ["Off the facemask", "Fingertips", "Two hands", "Everything in the air"],
      how: "Drag your man under the ball. The shadow is honest. The ball is not.",
      keys: "Hold the arrow keys to run",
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
          const r = (24 - Math.min(1, bz) * 11) * u;
          oval(X, Y + 5 * u, r, r * 0.42, `rgba(20,24,14,${0.55 - Math.min(1, bz) * 0.25})`, 0);
          if (!S.res && t > S.t1) {
            c.beginPath();
            c.ellipse(X, Y + 5 * u, 34 * u, 14 * u, 0, 0, TAU);
            c.lineWidth = 2;
            c.strokeStyle = "rgba(239,230,210,.75)";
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
      why: "He wants to hold on to you. Decline.",
      pos: [5, 6],
      unit: "rd",
      rep: 2,
      st: ["Two grabs", "Three grabs", "Four grabs"],
      end: ["Held all day", "One arm free", "Off the block", "Nobody can hold him"],
      how: "Tap the hand that grabs you, both means the middle. When he is off you, tap the side the runner is on.",
      keys: "Left, up for both, right",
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
        S.tb = S.t + (S.i ? (run ? 0.3 : 0.2) : 0.75 + hsh(S.seed, S.rp + S.sg * 3) * 0.5);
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
        const i = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, a: 0, w: 1, d: 2, " ": 1 }[k];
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
          c.fillStyle = "#74684c";
          c.fillRect(0, H * 0.4, W, H);
          for (let i = 0; i < 60; i++)
            oval(
              hsh(i, 1) * W,
              H * (0.41 + hsh(i, 2) * 0.6),
              (14 + hsh(i, 3) * 34) * u,
              (3 + hsh(i, 4) * 7) * u,
              i % 2 ? "rgba(96,116,70,.7)" : "rgba(70,58,38,.5)",
              0,
            );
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
        ball(lx, y0 - 26 * u, 72 * u, 78 * u, K.h, 2.4);
        blob(
          [lx - 46 * u, y0 - 38 * u, lx, y0 - 50 * u, lx + 46 * u, y0 - 38 * u, lx + 41 * u, y0 + 24 * u, lx, y0 + 44 * u, lx - 41 * u, y0 + 24 * u],
          sk,
          1.8,
        );
        [-1, 1].forEach((d) => {
          oval(lx + d * 19 * u, y0 - 12 * u, 11 * u, 6 * u, "#efe8da", 1.3);
          oval(lx + d * 19 * u, y0 - 11 * u, 4.6 * u, 5 * u, "#2a1a10", 0);
          line([lx + d * 32 * u, y0 - 26 * u, lx + d * 8 * u, y0 - 21 * u], 6 * u, "#1b1512");
        });
        line([lx - 14 * u, y0 + 20 * u, lx, y0 + 17 * u, lx + 14 * u, y0 + 20 * u], 3.4 * u, dk(sk, 0.55), 0, 1);
        [6, 26, 42].forEach((q) =>
          line(
            [lx - 58 * u + q * 0.3 * u, y0 + (q - 6) * u, lx, y0 + (q + 4) * u, lx + 58 * u - q * 0.3 * u, y0 + (q - 6) * u],
            6.4 * u,
            "#c4bfb2",
            1.4,
            1,
          ),
        );
        line([lx, y0 + 6 * u, lx, y0 + 46 * u], 6 * u, "#c4bfb2", 1.4);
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

  // ---- chalk talk
  drill(
    "zone",
    {
      n: "Two men, one zone",
      why: "Two receivers, one of him. It is a math problem.",
      pos: [8, 6],
      unit: "pd",
      st: ["Two routes", "Longer throws", "Pump fakes"],
      end: ["Covered the grass", "Close enough to watch", "Under it", "Every throw was his"],
      how: "Drag the gold X between the two routes. When the chalk arrow shows where he is looking, go there.",
      keys: "Hold the arrow keys to move the X",
      tx: [
        "He covered an area where nobody was. It was very well covered.",
        "He arrived to see it caught, from close up.",
        "In the middle, then on the ball.",
        "The coordinator put the chalk down and just nodded.",
      ],
    },
    {
      set(S) {
        S.x = S.tx = 0;
        S.y = S.ty = 0.42;
        S.kd = [0, 0];
      },
      hw: (S) => Math.min(S.W * 0.44, 380 * S.u),
      next(S) {
        const h = (i) => hsh(S.seed + S.sg * 29 + S.rp * 5, i),
          w = [0.42, 0.52, 0.48][S.sg];
        const m = (h(1) - 0.5) * 0.4,
          y = 0.27 + h(2) * 0.1;
        // each route: from, corner, to
        S.rt = [
          [
            [-0.8, 0.62],
            [m - w - 0.12, 0.5],
            [m - w, y + (h(3) - 0.5) * 0.12],
          ],
          [
            [0.8, 0.62],
            [m + w + 0.12, 0.5],
            [m + w, y + (h(4) - 0.5) * 0.12],
          ],
        ];
        if (h(7) < 0.5) S.rt.forEach((r, i) => (r[1] = [r[1][0] * 0.55, r[1][1] - 0.05]));
        S.j = h(5) < 0.5 ? 0 : 1;
        S.lk = 1.05 + h(6) * 0.8;
        S.pf_ = S.sg > 1 ? 0.5 : 0;
        S.gt = S.lk + S.pf_ + lv(S, 0.52, 0.46, 0.38) / deep(S);
        S.fl = lv(S, 0.62, 0.56, 0.5) / Math.sqrt(hd(S)) + (S.sg === 1 ? 0.04 : 0);
      },
      rec(S, j, t) {
        const [a, b, d] = S.rt[j],
          q = cl(t / (S.lk + 0.55), 0, 1);
        const f = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
        return q < 0.45 ? f(a, b, q / 0.45) : f(b, d, (q - 0.45) / 0.55);
      },
      look(S, t) {
        return t < S.lk ? -1 : t < S.lk + S.pf_ ? 1 - S.j : S.j;
      },
      anim(S, dt) {
        if (S.kd[0] || S.kd[1]) {
          S.tx = cl(S.x + S.kd[0] * 0.3, -1, 1);
          S.ty = cl(S.y + S.kd[1] * 0.1, 0.16, 0.66);
        }
        if (S.res) return;
        const hw = this.hw(S),
          dx = (S.tx - S.x) * hw,
          dy = (S.ty - S.y) * S.H,
          d = Math.hypot(dx, dy),
          m = Math.min(d, 1.3 * hw * dt);
        if (d > 0.5) {
          S.x += ((dx / d) * m) / hw;
          S.y += ((dy / d) * m) / S.H;
        }
      },
      live(S, dt, t) {
        S.hint = t < S.lk ? "Stay between them" : "";
        if (t < S.gt + S.fl) return;
        const [x, y] = this.rec(S, S.j, 99),
          d = Math.hypot((x - S.x) * this.hw(S), (y - S.y) * S.H) / S.u,
          w = lv(S, 1.3, 1, 0.88) * room(S, this.hw(S)),
          v = d < 36 * w ? 1 : d < 62 * w ? 0.7 : d < 88 * w ? 0.25 : 0;
        this.score(S, v, v === 1 ? "Picked" : v > 0.6 ? "Knocked down" : v ? "Got a hand near it" : "Wide open", S.W / 2, S.H * 0.13);
      },
      tap(S, X, Y) {
        S.tx = cl((X - S.W / 2) / this.hw(S), -1, 1);
        S.ty = cl((Y - (S.keys ? 0 : 34 * S.u)) / S.H, 0.16, 0.66);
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
          P = ([x, y]) => [W / 2 + x * hw, y * H],
          CH = "#e9e6d8";
        wall(S, "board", () => {
          c.fillStyle = "#7d6446";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#2b542e";
          c.fillRect(9 * u, 9 * u, W - 18 * u, H * 0.8);
          // years of erased plays
          for (let i = 0; i < 26; i++) {
            c.globalAlpha = 0.05 + hsh(i, 5) * 0.05;
            put(hsh(i, 1) * W, H * (0.05 + hsh(i, 2) * 0.7), u, hsh(i, 3) * 3, () => oval(0, 0, 110, 17, CH, 0));
          }
          c.globalAlpha = 0.16;
          line([W * 0.2, H * 0.2, W * 0.34, H * 0.11, W * 0.6, H * 0.12], 3, CH, 0, 1);
          txt("DO NOT ERASE", W * 0.76, H * 0.755, 19 * u, CH);
          c.globalAlpha = 0.42;
          for (let i = 0; i < 6; i++) line([22 * u, H * (0.16 + i * 0.1), W - 22 * u, H * (0.16 + i * 0.1)], 1.6, CH);
          c.globalAlpha = 1;
          box(4 * u, 4 * u, W - 8 * u, H * 0.8 + 10 * u, "", 1.6);
          c.lineWidth = 10 * u;
          c.strokeStyle = "#a08058";
          c.strokeRect(5 * u, 5 * u, W - 10 * u, H * 0.8 + 8 * u);
          // the tray, the eraser, a cold coffee
          box(0, H * 0.8 + 14 * u, W, 16 * u, "#a08058", 1.6);
          [0.2, 0.31, 0.38].forEach((q, i) => box(W * q, H * 0.8 + 8 * u, 24 * u, 7 * u, i === 1 ? "#d9bf66" : CH, 1, 3));
          box(W * 0.62, H * 0.8 - 2 * u, 58 * u, 17 * u, "#4a4a50", 1.4, 2);
          box(W * 0.62, H * 0.8 + 9 * u, 58 * u, 6 * u, "#c9bfa6", 1);
          hatch(0, H * 0.84, W, H * 0.16, "rgba(50,34,18,.2)", 6);
          for (let i = 0; i < 6; i++) line([0, H * (0.86 + i * 0.027), W, H * (0.86 + i * 0.027)], 1, "#67513a");
        });
        const t = Math.max(0, S.res ? S.res.st - S.r0 : S.t - S.r0),
          chalk = (pts, w, a = 1) => {
            c.globalAlpha = a * 0.4;
            line(pts, w * 1.9, CH, 0, 1);
            c.globalAlpha = a;
            line(pts, w, CH, 0, 1);
            c.globalAlpha = 1;
          },
          O = (x, y, s) => {
            c.beginPath();
            c.arc(x, y, s, 0.2, TAU + 0.1);
            c.lineWidth = 4.4 * u;
            c.strokeStyle = CH;
            c.stroke();
          };
        // the line and the passer
        const qb = [W / 2, H * 0.735];
        [-2, -1, 0, 1, 2].forEach((i) => O(W / 2 + i * 36 * u, H * 0.665, 11 * u));
        O(qb[0], qb[1], 14 * u);
        S.rt.forEach((r, j) => {
          const n = 16,
            pts = [];
          for (let i = 0; i <= n; i++) {
            const q = (Math.min(t, S.lk + 0.55) * i) / n;
            pts.push(...P(this.rec(S, j, q)));
          }
          chalk(pts, 3.2 * u, 0.55);
          const e = P(r[2]);
          if (S.diff < 2) {
            c.setLineDash([3, 8]);
            const s = P(this.rec(S, j, t));
            chalk([...s, ...e], 2 * u, 0.32);
            c.setLineDash([]);
          }
          const [x, y] = P(this.rec(S, j, t));
          O(x, y, 15 * u);
          txt("XZ"[j], x, y + 1, 17 * u, CH);
        });
        // his eyes
        const l = this.look(S, t);
        if (l >= 0 && S.q == null) {
          const [x, y] = P(this.rec(S, l, t)),
            a = Math.atan2(y - qb[1], x - qb[0]),
            L = 86 * u;
          line([qb[0] + Math.cos(a) * 20 * u, qb[1] + Math.sin(a) * 20 * u, qb[0] + Math.cos(a) * L, qb[1] + Math.sin(a) * L], 6 * u, "#d9bf66");
          line(
            [
              qb[0] + Math.cos(a - 0.2) * (L - 18 * u),
              qb[1] + Math.sin(a - 0.2) * (L - 18 * u),
              qb[0] + Math.cos(a) * (L + 4 * u),
              qb[1] + Math.sin(a) * (L + 4 * u),
              qb[0] + Math.cos(a + 0.2) * (L - 18 * u),
              qb[1] + Math.sin(a + 0.2) * (L - 18 * u),
            ],
            6 * u,
            "#d9bf66",
          );
        }
        if (t > S.gt) {
          const q = cl((t - S.gt) / S.fl, 0, 1),
            [x, y] = P(S.rt[S.j][2]),
            bx = qb[0] + (x - qb[0]) * q,
            by = qb[1] + (y - qb[1]) * q;
          c.setLineDash([9, 8]);
          chalk([qb[0], qb[1], bx, by], 2.6 * u, 0.8);
          c.setLineDash([]);
          pig(c, bx, by, 13 * u, Math.atan2(y - qb[1], x - qb[0]) + Math.PI / 2);
        }
        // him: a gold X and the ground he can reach
        const [mx, my_] = P([S.x, S.y]);
        c.beginPath();
        c.arc(mx, my_, 40 * room(S, hw) * u, 0, TAU);
        c.lineWidth = 2;
        c.strokeStyle = "rgba(232,196,106,.55)";
        c.stroke();
        [-1, 1].forEach((d) => {
          c.globalAlpha = 0.4;
          line([mx - 14 * u, my_ - d * 14 * u, mx + 14 * u, my_ + d * 14 * u], 11 * u, "#e8c46a");
          c.globalAlpha = 1;
          line([mx - 14 * u, my_ - d * 14 * u, mx + 14 * u, my_ + d * 14 * u], 6 * u, "#e8c46a");
        });
        if (S.man) txt(sn(S.man.n).toUpperCase(), mx, my_ + 33 * u, 15 * u, "#e8c46a");
        // the coach's arm, for size
        const q = S.calm ? 0 : Math.sin(S.t * 2) * 5 * u;
        limb(W * 0.99, H * 1.05, W * 0.86, H * 0.93 + q, 40 * u, 22 * u, S.mc[0][0], 2);
        blob(
          [
            W * 0.86 - 25 * u,
            H * 0.93 - 9 * u + q,
            W * 0.86 - 9 * u,
            H * 0.93 - 25 * u + q,
            W * 0.86 + 17 * u,
            H * 0.93 - 14 * u + q,
            W * 0.86 + 14 * u,
            H * 0.93 + 14 * u + q,
            W * 0.86 - 13 * u,
            H * 0.93 + 14 * u + q,
          ],
          SKN[1],
          1.8,
        );
        line([W * 0.86 - 22 * u, H * 0.93 - 8 * u + q, W * 0.86 - 42 * u, H * 0.93 - 21 * u + q], 8 * u, CH, 1.4);
      },
      bot(S, p) {
        if (!this.open(S)) return;
        const t = S.t - S.r0,
          id = S.sg + "_" + S.rp,
          fool = S.pf_ && slip(S, id, p.er * 4),
          see = S.lk + (fool ? 0 : S.pf_) + p.rt * 1.25 + Math.abs(nz(S, id, p.sd * 2)),
          a = S.rt[0][2],
          b = S.rt[1][2];
        let g = [(a[0] + b[0]) / 2 + nz(S, id + "m", p.sd * 1.8), (a[1] + b[1]) / 2 + 0.03];
        if (t > see) {
          const k = fool && t < S.gt + p.rt * 1.3 ? 1 - S.j : S.j,
            r = S.rt[k][2];
          g = [r[0] + nz(S, id + "x", p.sd * 0.9), r[1] + nz(S, id + "y", p.sd * 0.4)];
        } else if (t < p.rt) return;
        const dx = (g[0] - S.x) * this.hw(S),
          dy = (g[1] - S.y) * S.H;
        return {
          x: S.W / 2 + g[0] * this.hw(S),
          y: g[1] * S.H + (S.keys ? 0 : 34 * S.u),
          hold: 1,
          kh: Math.abs(dx) > 12 * S.u ? (dx < 0 ? "ArrowLeft" : "ArrowRight") : Math.abs(dy) > 12 * S.u ? (dy < 0 ? "ArrowUp" : "ArrowDown") : "",
        };
      },
    },
  );

  // ---- one yard, all mud
  drill(
    "goal",
    {
      n: "Goal-line shoving",
      why: "One yard, eleven large men, no secrets.",
      pos: [5],
      unit: "rd",
      st: ["On the snap", "Hard counts", "And the leaper"],
      end: ["In the end zone", "Gave a yard", "Not today", "Moved them back a zip code"],
      how: "Hold to dig in. Let go the instant the ball moves. If the back leaps, tap to meet him.",
      keys: "Hold space, let go on the snap, tap it for the leaper",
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
        S.ts = 1.35 + h(1) * 1.5;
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
      key(S, k) {
        if (k === " " || k === "Enter") this.tap(S);
      },
      keyup(S, k) {
        if (k === " " || k === "Enter") this.up(S);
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
          shade(0, H * 0.46, "#7f898d", "#aeb0a5");
          trees(H * 0.42, W, 52 * u, "#5f6b5f", 41);
          // the stands behind the end zone, wet and empty
          poly([0, H * 0.46, 0, H * 0.35, W, H * 0.35, W, H * 0.46], "#857f72", 1.4);
          for (let i = 1; i < 6; i++) line([0, H * (0.35 + i * 0.018), W, H * (0.35 + i * 0.018)], 1, "#6a655a");
          c.fillStyle = "#66613f";
          c.fillRect(0, H * 0.46, W, H);
          for (let i = 0; i < 90; i++)
            oval(
              hsh(i, 1) * W,
              H * (0.47 + hsh(i, 2) * 0.55),
              (12 + hsh(i, 3) * 40) * u,
              (3 + hsh(i, 4) * 6) * u,
              ["rgba(84,102,62,.8)", "rgba(74,60,38,.7)", "rgba(110,92,62,.5)"][i % 3],
              0,
            );
          // goal line on the left, his to defend
          poly([X - 92 * u, H * 0.46, X - 84 * u, H * 0.46, X - 128 * u, H, X - 158 * u, H], "rgba(232,225,208,.85)", 0);
          poly([0, H * 0.46, X - 92 * u, H * 0.46, X - 158 * u, H, 0, H], pr(S.mc[0][0]), 0);
          c.globalAlpha = 0.5;
          c.fillStyle = "#5a5236";
          c.fillRect(0, H * 0.46, X - 100 * u, H);
          c.globalAlpha = 1;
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
        if (cnt) label(["Hut", "Blue 80", "Set"][S.rp % 3], Math.min(W - 60 * u, X + 128 * u), gy - 172 * u, 19 * u);
        // how low he is
        box(X - 70 * u, H - 104 * u, 140 * u, 46 * u, S.dg ? "#e8c46a" : PAPER, 2, 4);
        txt(S.go_ ? (S.lp && !S.lv_ ? "Tap for the leaper" : "Drive") : S.dg ? "Dug in" : "Hold", X, H - 80 * u, 19 * u, INK);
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
      why: "He has the ball now. He has never had the ball.",
      pos: [8, 7],
      unit: "pd",
      st: ["To midfield", "Past the coaches", "The last thirty"],
      end: ["Ran into a pole", "Tackled by equipment", "Six points", "High-stepped the last ten"],
      how: "Jump the rolling bags, duck the padded poles. Tap high on the screen to jump, low to duck.",
      keys: "Up jumps, down ducks",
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
        let t = 1.3;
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
        if (k === "ArrowUp" || k === "w" || k === " ") this.hop(S, 0);
        if (k === "ArrowDown" || k === "s") this.hop(S, 1);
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
      if (!won) out.push("Your bag of power-ups is full, so the edge is all of it.");
    }
    if (e.fans || e.room) bump({ fans: e.fans || 0, room: e.room || 0 });
    if (e.cash) G.cash += e.cash;
    const w = t ? tell(e) : "";
    if (w) out.unshift(w);
    if (t === 1) out.push("No gain, no harm.");
    Object.assign(G.pg, {
      d: k,
      r: [t, [w || (t ? "No gain, no harm." : "No harm on Saturday."), won ? `Power-up: ${ARCADE.PW[won].n}.` : ""].filter(Boolean).join(" ")],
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
