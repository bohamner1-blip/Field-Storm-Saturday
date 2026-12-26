// Make your own: a school, the look of your coach, and one player a season.
// Each is one dialog (U.mk holds the draft). Typing only redraws the preview, so the keyboard never closes.
const MKSK = [["w", 0], ["w", 2], ["s", 0], ["s", 2], ["b", 0], ["b", 2], ["b", 4], ["b", 6]];
const mkEsc = (s) => String(s ?? "").replace(/[<>&"`]/g, "");
const mkIn = (id, l, v, n) =>
  `<label class="mkf" for="mk_${id}"><span>${l}</span><input type="text" id="mk_${id}" data-mk="${id}" maxlength="${n}" value="${mkEsc(v)}" autocomplete="off"></label>`;
const mkSel = (id, l, v, o) =>
  `<label class="mkf" for="mk_${id}"><span>${l}</span><select id="mk_${id}" data-mk="${id}">${o.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
const mkSkin = (v) =>
  `<div class="mkf"><span>Skin tone</span><div class="mksk">${MKSK.map((x, i) => `<button data-a="mkset|sk|${i}" aria-label="Skin tone ${i + 1}" aria-pressed="${v === i}" style="background:${FSKIN[x[0]][x[1]]}"></button>`).join("")}</div></div>`;
const MKST = Object.keys(ST).sort().map((k) => [k, k]);
const mkOpen = (t, b, go) =>
  modal(
    `<h2>${t}</h2>`,
    `<div class="mkw"><div class="mkp" id="mkp">${mkPrev()}</div><div class="mkg">${b}</div></div><p class="mke" id="mke" role="status"></p><div class="row"><button class="p" data-a="mkgo">${go}</button><button class="q" data-a="x">Cancel</button></div>`,
  );
const mkErr = (m) => (($("#mke").textContent = m), 0);
const mkDraw = () => {
  const e = $("#mkp");
  if (e) e.innerHTML = mkPrev();
};

/* ---------- the school ---------- */
const MKLV = [["34", "Long climb"], ["52", "Building"], ["66", "Solid"], ["80", "Contender"], ["92", "Powerhouse"]];
const mkSeats = (c) =>
  T0.map((t, i) => [i, t]).filter((x) => x[1].c === c).sort((a, b) => a[1].p - b[1].p).map(([i, t]) => [i, t.n]);
const mkAb = (n) => {
  const w = n.toUpperCase().replace(/[^A-Z ]/g, "").split(" ").filter(Boolean);
  return (w.length > 2 ? w.map((x) => x[0]).join("") : (w[0] || "").slice(0, 4)).slice(0, 4);
};
// The first free set of helmet letters for a name, leaving out the school whose seat this one takes.
const mkFree = (n, i) => {
  const used = new Set(T0.filter((t, j) => j !== +i).map((t) => t.a)),
    b = mkAb(n),
    L = n.toUpperCase().replace(/[^A-Z]/g, "");
  if (b.length > 1 && !used.has(b)) return b;
  const o = [L.slice(0, 4), L.slice(0, 3), ...[...L.slice(1)].map((x) => b.slice(0, 3) + x), ...[..."UXZQJ"].map((x) => b.slice(0, 3) + x)];
  return o.find((x) => x.length > 1 && !used.has(x)) || b;
};
const mkTeam = (m) => ({ ...T0[m.i], n: mkEsc(m.n) || "Your school", k: mkEsc(m.k), a: mkEsc(m.a).toUpperCase() || "NEW", c1: m.c1, c2: m.c2 });
// Draws with the draft school in its seat, then puts the seat back.
const mkWith = (i, t, f) => {
  const old = { ...T[i] };
  Object.assign(T[i], t);
  try {
    return f();
  } finally {
    Object.assign(T[i], old);
  }
};
function mkPrev() {
  const m = U.mk;
  if (m.k0 === "s") {
    const t = mkTeam(m);
    return mkWith(
      m.i,
      t,
      () =>
        `<div class="mkban" style="background:${t.c1};color:${onT(t.c1)};border-color:${t.c2}">${helm(m.i, 130)}<b class="h">${t.n}</b><span class="br">${t.k}</span></div>${face({ i: 1, fs: 41, n: "A Player", p: 0, a: 0, o: 80, q: 85, y: 2, s: 4, fno: 1 }, m.i, 200)}`,
    );
  }
  const u = G ? G.u : U.wz.t ?? 0;
  if (m.k0 === "c") return `${coachFace(mkCo(m), u, 240)}<b class="h">${mkEsc(m.n) || "Coach"}</b><button data-a="mkset|new|1">New face</button>`;
  const p = mkPl(m);
  return `${face(p, u, 240)}<b class="h">${p.n}</b><p>${POSN[p.p]}, ${p.o} now, ${p.q} ceiling</p><button data-a="mkset|new|1">New face</button>`;
}
function mkSchool() {
  const m = U.mk;
  mkOpen(
    "Create a school",
    `${mkIn("n", "School name", m.n, 20)}${mkIn("k", "Team name", m.k, 18)}${mkIn("a", "Helmet letters", m.a, 4)}${mkIn("sd", "Stadium", m.sd, 28)}
<label class="mkf" for="mk_c1"><span>Main color</span><input type="color" id="mk_c1" data-mk="c1" value="${m.c1}"></label><label class="mkf" for="mk_c2"><span>Second color</span><input type="color" id="mk_c2" data-mk="c2" value="${m.c2}"></label>
${mkSel("st", "State", m.st, MKST)}${mkSel("p", "Program", m.p, MKLV)}${mkSel("c", "Conference", m.c, CONFS.map((c, i) => [i, c.n]).filter((x) => CONFS[x[0]].ab !== "IND"))}${mkSel("i", "Takes the place of", m.i, mkSeats(+m.c))}`,
    "Use this school",
  );
}

/* ---------- the coach ---------- */
const MKH = [["buzz", "Buzz cut"], ["waves", "Waves"], ["crew", "Crew cut"], ["side", "Side part"], ["crop", "Textured crop"], ["curls", "Curls"], ["rows", "Cornrows"], ["dreads", "Dreads"], ["flow", "Long"], ["ring", "Thin on top"], ["bald", "Bald"]],
  MKB = [["", "Clean shaven"], ["stubble", "Stubble"], ["mous", "Mustache"], ["goatee", "Goatee"], ["full", "Full beard"]],
  MKHT = [["", "None"], ["ball", "Ball cap"], ["visor", "Visor"]],
  MKG = [["", "None"], ["sq", "Square"], ["round", "Round"]],
  MKT = [["polo", "Polo"], ["zip", "Quarter zip"], ["jacket", "Jacket"], ["hood", "Hoodie"]];
const mkCo = (m) => ({ i: 0, role: "HC", n: mkEsc(m.n) || "Coach", age: +m.age, fs: m.fs, lk: { sk: MKSK[m.sk], hair: m.hair, beard: m.beard, hat: m.hat, glass: m.glass, top: m.top } });
function mkCoach() {
  const m = U.mk;
  mkOpen(
    "Edit your coach",
    `${mkIn("n", "Name", m.n, 28)}${G ? "" : mkSel("age", "Age", m.age, [28, 32, 38, 44, 50, 56, 62].map((a) => [a, a]))}${mkSkin(m.sk)}${mkSel("hair", "Hair", m.hair, MKH)}${mkSel("beard", "Facial hair", m.beard, MKB)}${mkSel("hat", "Hat", m.hat, MKHT)}${mkSel("glass", "Glasses", m.glass, MKG)}${mkSel("top", "Sideline look", m.top, MKT)}`,
    "Save coach",
  );
}

/* ---------- the player ---------- */
// One a season. A star costs the same as a walk-on, so the choice is how easy you want it.
const MKTL = [["0", "Walk-on with a chip"], ["1", "Four-star talent"], ["2", "Star from day one"]],
  MKO = [[62, 82], [72, 90], [86, 97]];
const mkCan = () => G.mky !== G.y && !(G.live && !G.live.over);
const mkpBtn = () => (mkCan() ? '<button data-a="mkpl">Create a player</button>' : "");
const mkPl = (m) => {
  const [o, q] = MKO[m.tl];
  return { i: -1, fs: m.fs, n: mkEsc(m.n).trim() || "New Player", p: +m.p, a: +m.a, y: +m.y, o: o + (m.tl < 2 ? +m.y * 2 : 0), q, t: +m.t, h: m.h, s: [2, 4, 5][m.tl], m: 82, fno: +m.no || 0 };
};
// Finds a face with the skin tone picked, so the man in the mini-games always matches the portrait.
const mkFace = (m) => {
  const [r, k] = MKSK[m.sk];
  for (let i = 0; i < 4000; i++) {
    const fs = 1000 + Math.floor(Math.random() * 9e6),
      p = { ...mkPl(m), fs };
    if (frace(p) === r && fskinOf(r, fs) === FSKIN[r][k]) return fs;
  }
  return m.fs;
};
function mkPlayer() {
  const m = U.mk;
  mkOpen(
    "Create a player",
    `${mkIn("n", "Name", m.n, 24)}${mkIn("no", "Number", m.no, 2)}${mkSel("p", "Position", m.p, POSN.map((x, i) => [i, x]))}${mkSel("a", "Style", m.a, ARCH[m.p].map((x, i) => [i, x]))}${mkSel("tl", "Talent", m.tl, MKTL)}${mkSel("y", "Class", m.y, [[0, "Freshman"], [1, "Sophomore"], [2, "Junior"], [3, "Senior"]])}${mkSel("h", "Home state", m.h, MKST)}${mkSel("t", "Makeup", m.t, TRAIT.map((x, i) => [i, x]))}${mkSkin(m.sk)}`,
    "Add to the roster",
  );
}
const mkShow = () => ({ s: mkSchool, c: mkCoach, p: mkPlayer })[U.mk.k0]();
Object.assign(A, {
  mks() {
    const c = CONFS[U.wz.c].ab === "IND" ? 0 : U.wz.c,
      o = U.wz.cs;
    U.mk = o ? { ...o, k0: "s", c: T0[o.i].c, at: 1 } : { k0: "s", n: "", k: "", a: "", sd: "", c1: "#5b1fa6", c2: "#ffc72c", st: "TX", p: 66, c, i: mkSeats(c)[0][0] };
    mkShow();
  },
  mkc() {
    const c = G ? me() : { n: U.wz.n, age: 38, ...(U.wz.look || {}) },
      l = c.lk || {};
    U.mk = {
      k0: "c", n: c.n, age: c.age, fs: c.fs ?? fseed({ n: c.n, role: "HC" }),
      sk: l.sk ? MKSK.findIndex((x) => x[0] === l.sk[0] && x[1] === l.sk[1]) : 5,
      hair: l.hair || "waves", beard: l.beard ?? "goatee", hat: l.hat ?? "", glass: l.glass ?? "", top: l.top || "polo",
    };
    mkShow();
  },
  mkpl() {
    if (!mkCan()) return toast(G.mky === G.y ? "One created player a season. Come back next year." : "Finish the game first.");
    U.mk = { k0: "p", n: "", no: "", p: 0, a: 0, tl: 1, y: 0, h: T[G.u].st in ST ? T[G.u].st : "TX", t: 0, sk: 5, fs: 0 };
    U.mk.fs = mkFace(U.mk);
    mkShow();
  },
  mkset(k, v) {
    const m = U.mk;
    if (k === "sk") m.sk = +v;
    if (m.k0 === "p") m.fs = mkFace(m);
    else if (k === "new") m.fs = Math.floor(Math.random() * 9e6);
    document.querySelectorAll(".mksk button").forEach((b, i) => b.setAttribute("aria-pressed", i === m.sk));
    mkDraw();
  },
  mkgo() {
    const m = U.mk;
    if (m.k0 === "s") {
      const n = mkEsc(m.n).trim(),
        a = mkEsc(m.a).toUpperCase().replace(/[^A-Z0-9&-]/g, "");
      if (n.length < 3) return mkErr("Give the school a name.");
      if (!mkEsc(m.k).trim()) return mkErr("Give the team a name, like Tigers.");
      if (a.length < 2) return mkErr("Pick two to four helmet letters.");
      const clash = (f) => T0.find((t, i) => i !== +m.i && f(t));
      if (clash((t) => t.n.toLowerCase() === n.toLowerCase())) return mkErr("A real school already has that name. Change the name.");
      const cl_ = clash((t) => t.a === a);
      if (cl_) return mkErr(`${cl_.n} already wears ${a}. Change the helmet letters.`);
      if (cr(m.c1, m.c2) < 1.35) return mkErr("Those two colors are too close. Change one.");
      U.wz.cs = { i: +m.i, n, k: mkEsc(m.k).trim(), a, c1: m.c1, c2: m.c2, st: m.st, sd: mkEsc(m.sd).trim() || "Memorial Stadium", p: +m.p, ac: 62 };
      U.wz.t = +m.i;
      U.wz.c = +m.c;
      U.wz.s = 1;
      A.x();
      return render(1);
    }
    if (m.k0 === "c") {
      const c = mkCo(m);
      if (!mkEsc(m.n).trim()) return mkErr("Your coach needs a name.");
      if (G) Object.assign(me(), { n: c.n.trim(), fs: c.fs, lk: c.lk });
      else {
        U.wz.n = c.n.trim();
        U.wz.look = { age: c.age, fs: c.fs, lk: c.lk };
      }
      A.x();
      render();
      if (G) save();
      return toast("Coach saved.");
    }
    if (!mkCan()) return mkErr("You already added a player this season.");
    if (!mkEsc(m.n).trim()) return mkErr("Your player needs a name.");
    const p = mkPl(m);
    // whoever had the number gives it up
    if (p.fno) my().r.forEach((x) => x.fno === p.fno && (x.fno = 0));
    p.i = nid();
    p.mk = 1;
    if (G.rules.nil) p.nil = 0;
    if (!p.fno) delete p.fno;
    my().r.push(p);
    G.mky = G.y;
    RC = {};
    news(`${p.n}, a ${POSN[p.p].toLowerCase()} from ${p.h}, joins ${T[G.u].n}.`, "you");
    A.x();
    render();
    save();
    toast(`${p.n} is on the roster.`);
  },
});
document.addEventListener("input", (e) => {
  const k = e.target.dataset && e.target.dataset.mk,
    m = U.mk;
  if (!k || !m || !$("#mke")) return;
  $("#mke").textContent = "";
  m[k] = e.target.value;
  if (k === "no") m.no = e.target.value = e.target.value.replace(/\D/g, "");
  if (k === "a" && m.k0 === "s") m.at = 1;
  if (k === "n" && m.k0 === "s" && !m.at) $("#mk_a").value = m.a = mkFree(m.n, m.i);
  if (m.k0 === "s" && k === "c") {
    m.i = mkSeats(+m.c)[0][0];
    $("#mk_i").innerHTML = mkSeats(+m.c).map(([i, n]) => `<option value="${i}">${n}</option>`).join("");
  }
  if (m.k0 === "p" && k === "p") {
    m.a = 0;
    $("#mk_a").innerHTML = ARCH[m.p].map((x, i) => `<option value="${i}">${x}</option>`).join("");
  }
  if (m.k0 === "p" && k === "n") {
    // a new surname can change the family the face comes from, so check it still matches
    const [r] = MKSK[m.sk];
    if (frace(mkPl(m)) !== r) m.fs = mkFace(m);
  }
  mkDraw();
});
