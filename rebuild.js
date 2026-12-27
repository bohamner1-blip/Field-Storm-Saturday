// Rebuild mode. Loaded last. Pick a school, pick what went wrong, get five years.
// G.rb = {k wreck, y first year, h work crews, f {repair: 1}, j {job: year}, d {favor: 1}, o favors owed, end grade}. Missing in every other save.
const RBK = {
  gone: ["Everybody left", "The last coach took a better job and eleven starters went with him. One of them took the ping-pong table.", "Eleven of your best players are gone."],
  ncaa: ["The NCAA moved in", "Your predecessor kept two sets of books, and both were wrong. The investigators have a favorite parking spot now.", "No postseason for two years, fewer scholarships, low trust."],
  poor: ["The money ran out", "Somebody bought a second scoreboard to show replays of the first scoreboard. The first check bounced in March.", "Almost no cash, and every building is falling down."],
  loss: ["Nineteen in a row", "Nineteen straight losses. The student section is a man named Gerald and he brings a book.", "No fans, no belief, and a weaker roster."],
  all: ["All of it at once", "Everything above, in one summer. The athletic director interviewed you by text.", "The hardest job in the game."],
};
// repairs: id, name, what is wrong, what it is like after, crews needed, what it does
const RBF = [
  ["roof", "The weight room roof", "There is a bucket under the squat rack. The bucket has a name.", "The bucket has been retired with full honors.", 3, { fac: "tr" }],
  ["bus", "The team bus", "It is being held by a tow yard in another state.", "It starts on the first try now, and people clap.", 2, { m: { room: 6 }, mood: 4 }],
  ["phone", "The recruiting phone", "The number on every brochure belongs to a pizza place. They have been taking messages.", "The pizza place still calls to ask how the class is looking.", 3, { fac: "rc", ri: 3 }],
  ["paint", "The end zones", "One says your name. The other says somebody else's.", "Both end zones agree on what school this is.", 1, { m: { fans: 6 } }],
  ["film", "The film room", "The projector only plays the 2009 spring game. Nobody can find the remote.", "Twelve seats, one screen, and a remote on a chain.", 2, { up: [4, 6, 7, 8] }],
  ["food", "Training table", "It is a vending machine with one working button. The button is for pretzels.", "The offensive line has gained a combined ninety pounds and seems happy.", 2, { up: [4, 5] }],
  ["band", "The marching band", "They quit in October and took the fight song with them.", "They are back, and they learned a second song.", 2, { m: { fans: 9 } }],
  ["lock", "The locker room", "The showers have two settings: off, and a story you tell your kids.", "Hot water. A senior cried.", 3, { fac: "lk", m: { room: 5 } }],
  ["books", "The academic center", "Eligibility is tracked on a napkin, and the napkin has soup on it.", "Everybody is eligible, and one tackle made the dean's list by accident.", 3, { fac: "ac", m: { integ: 6 } }],
  ["donor", "The donor wall", "Four names are scratched out. One is scratched out twice.", "They came back, and they brought their brothers-in-law.", 2, { m: { boost: 10 }, cash: 1.5 }],
  ["grass", "The practice field", "It is painted dirt. The paint comes off on the freshmen.", "Real grass. The kickers will not get off it.", 2, { up: [1, 2, 3] }],
  ["doc", "The training room", "The whole kit is one roll of tape and a great deal of confidence.", "There is a doctor. He went to a school you have heard of.", 3, { fac: "md" }],
  ["board", "The scoreboard", "It has been stuck on 47-0 since the last coach. You are not the 47.", "It works. For the first week people just watched it count.", 2, { m: { fans: 6, boost: 4 } }],
  ["suit", "The mascot suit", "The head has been missing since a wedding.", "The head came back in the mail. There was no note.", 1, { m: { fans: 4 }, mood: 2 }],
  ["wall", "The trophy case", "It was being used to dry towels.", "One real trophy, one empty shelf, and a light on the empty shelf.", 1, { m: { room: 5 }, ri: 2 }],
  ["stad", "The north stands", "Closed by the fire marshal, who used to have season tickets.", "Open again. The marshal bought four seats.", 4, { fac: "st", cash: 1 }],
];
// jobs by year: id, words, what counts
const RBJ = [
  ["Stop the bleeding", [["w1", "Win a game. Any game."], ["f4", "Fix four things"], ["r45", "End the year with the locker room at 45 or better"]]],
  ["Look like a football team", [["w4", "Win four games in a season"], ["f9", "Fix nine things"], ["up", "Beat a team with more prestige than yours"]]],
  ["Matter again", [["w6", "Win six games in a season"], ["s4", "Sign a four-star recruit"], ["riv", "Beat your rival"]]],
  ["Ruin somebody's season", [["w8", "Win eight games in a season"], ["t25", "Finish in the Top 25"], ["rk", "Beat a ranked team"]]],
  ["Finish it", [["w10", "Win ten games in a season"], ["f16", "Fix every single thing"], ["po", "Win a conference title or a postseason game"]]],
];
// two of three jobs done in a year's list: somebody owes you one. Take one of three, each only once.
const RBP = [
  ["walk", "Open tryouts", "A stranger in the wrong shoes turns out to be good. A strong young player joins at your thinnest spot."],
  ["money", "Call the car dealer", "He sells trucks and he misses winning. Three million dollars."],
  ["dorm", "Move camp to the old dorms", "No air conditioning, four to a room. Nobody will ever forget it. Everybody's mood goes up, and the locker room with it."],
  ["old", "Invite the old captains back", "They talk for an hour about pride and two hours about knees. Your linemen all get a point better."],
  ["tour", "Drive the state in a borrowed van", "Every high school coach gets a handshake and a hat. Every recruit on your board likes you more."],
  ["quiet", "Ask for one quiet year", "The athletic director stops reading the message boards. Job security goes up by 15."],
  ["crew", "Hire the crew full time", "Three extra work crews, right now."],
  ["seat", "Dollar tickets", "The upper deck fills with people who have never been to a game. Fans go up by 15."],
];
const rbOn = () => !!(G && G.rb && !G.rb.end),
  rbYr = () => cl(G.y - G.rb.y, 0, 4),
  rbN = () => Object.keys(G.rb.f).length,
  rbStars = () => Object.keys(G.rb.j).length,
  rbThin = () => need(G.u).map((v, i) => [v + (i === 9 ? -9 : 0), i]).sort((a, b) => b[0] - a[0])[0][1];
function rbStart(k) {
  if (!RBK[k]) return;
  const x = my(),
    has = (w) => k === w || k === "all",
    c0 = Array(10).fill(0);
  G.rb = { k, y: G.y, h: 3, f: {}, j: {}, d: {}, o: 0 };
  x.r.forEach((p) => c0[p.p]++);
  if (has("gone")) {
    let n = 0;
    [...x.r].sort((a, b) => b.o - a.o).forEach((p) => {
      if (n < 11 && p.p !== 9 && c0[p.p] > START[p.p] + 1) {
        c0[p.p]--;
        n++;
        x.r = x.r.filter((q) => q !== p);
      }
    });
  }
  if (has("loss")) x.r.forEach((p) => (p.o = Math.max(40, p.o - ri(1, 4))));
  if (has("ncaa")) setPb({ ban: [G.y, G.y + 1], sp: 6, spy: 2, y: G.y + 1 });
  FAC.forEach((f) => (G.f[f[0]] = has("poor") ? ri(1, 2) : Math.max(1, Math.min(G.f[f[0]], 4))));
  G.cash = has("poor") ? 1.2 : Math.min(G.cash, 6);
  x.p = Math.max(12, Math.round(x.p * (k === "all" ? 0.62 : 0.76)));
  x.rk = Math.max(x.rk, 90);
  G.m = { ad: 55, fans: has("loss") ? 12 : 30, room: has("gone") ? 26 : 38, integ: has("ncaa") ? 30 : 70, boost: has("poor") ? 15 : 34 };
  x.r.forEach((p) => (p.m = cl(p.m - 22, 25, 60)));
  G.goal = Math.max(1, Math.min(G.goal, k === "all" ? 2 : 3));
  G.con.y = 5;
  RC = {};
  LU = null;
  news(`${T[G.u].n} hands ${me().n} the keys, a flashlight and five years.`, "you");
}
// put the work in: what a repair does, for real
const RBU = { tr: "Training center", rc: "Recruiting office", lk: "Player lounge", ac: "Academic center", md: "Sports medicine", st: "Stadium" };
const rbFx = (e) =>
  [
    e.fac && `${RBU[e.fac]} up a level`,
    e.m && Object.entries(e.m).map(([k, v]) => `${MN[k] || k} +${v}`).join(", "),
    e.up && `your ${e.up.length > 2 && e.up.includes(4) ? "line and defense" : e.up.includes(5) ? "linemen" : "backs, receivers and tight ends"} each get a point better`,
    e.mood && `every player's mood +${e.mood}`,
    e.ri && `every recruit on your board +${e.ri}`,
    e.cash && `$${e.cash}M`,
  ].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase());
function rbDo(e) {
  if (e.fac) G.f[e.fac] = Math.min(10, G.f[e.fac] + 1);
  if (e.m) bump(e.m);
  if (e.up) my().r.forEach((p) => e.up.includes(p.p) && (p.o = Math.min(p.q, p.o + 1)));
  if (e.mood) my().r.forEach((p) => (p.m = cl(p.m + e.mood, 0, 100)));
  if (e.ri) G.rec.forEach((r) => r.u && r.c === -1 && r.I[G.u] != null && (r.I[G.u] += e.ri));
  if (e.cash) G.cash = +(G.cash + e.cash).toFixed(1);
  RC = {};
  LU = null;
}
function rbJob(id) {
  if (!rbOn() || G.rb.j[id]) return;
  G.rb.j[id] = G.y;
  G.rb.h++;
  my().p = Math.min(92, my().p + 1);
  const i = RBJ.findIndex((c) => c[1].some((x) => x[0] === id)),
    n = RBJ[i][1].filter((x) => G.rb.j[x[0]]).length;
  G.rb.nw = [...(G.rb.nw || []), RBJ[i][1].find((x) => x[0] === id)[1]].slice(-4);
  if (n === 2) G.rb.o++;
}
function rbCheck() {
  if (!rbOn()) return;
  const x = my(),
    n = rbN();
  [1, 4, 6, 8, 10].forEach((w) => x.w >= w && rbJob("w" + w));
  [4, 9, 16].forEach((w) => n >= w && rbJob("f" + w));
}
// after every game of yours, played or simmed
const rbUR = userResult;
userResult = function (g, won, m, o) {
  if (rbOn()) {
    const rk = G.t[o].rk;
    if (won) {
      G.rb.h += 1 + (isRiv(G.u, o) || rk <= 25 ? 1 : 0);
      if (G.t[o].p > my().p) rbJob("up");
      if (isRiv(G.u, o)) rbJob("riv");
      if (rk <= 25) rbJob("rk");
      if (g.k === "cc" || g.k === "b" || g.k === "p") rbJob("po");
    }
  }
  const r = rbUR(g, won, m, o);
  rbCheck();
  return r;
};
const rbAD = advance;
advance = function () {
  const w = G.w,
    r = rbAD();
  if (rbOn() && r !== "play" && G.w % 2) G.rb.h++;
  return r;
};
const rbES = endSeason;
endSeason = function () {
  if (!rbOn()) return rbES();
  rbCheck();
  if (G.m.room >= 45) rbJob("r45");
  if (my().rk <= 25) rbJob("t25");
  // nobody fires the person holding the flashlight before the five years are up
  const safe = G.y - G.rb.y < 4;
  // the ones who stayed get better together, more so when there is a roof over the weights
  const up = 2 + (my().p < 45 ? 2 : 0) + (G.rb.f.roof ? 1 : 0) + (G.rb.f.food ? 1 : 0);
  my().r.forEach((p) => {
    p.q = Math.min(96, p.q + (my().p < 45 ? 3 : 1));
    p.o = Math.min(p.q, p.o + ri(1, up));
  });
  const r = rbES();
  if (safe && G.fired) {
    G.fired = false;
    G.m.ad = Math.max(G.m.ad, 32);
    news("The athletic director promised you five full seasons, and he is keeping his word.", "you");
  }
  if (G.fired) rbEnd("You ran out of time.");
  else if (G.y - G.rb.y >= 4) rbEnd("");
  return r;
};
const rbSS = startSeason;
startSeason = function () {
  const r = rbSS();
  if (rbOn()) G.goal = Math.min(G.goal, [2, 3, 5, 6, 7][rbYr()]);
  return r;
};
const rbTJ = takeJob;
takeJob = function (k) {
  if (rbOn()) rbEnd("You took another job with paint still on your hands.");
  return rbTJ(k);
};
const RBG = [[15, "A+", "They are going to name something after you. Probably the bucket."], [13, "A", "People drive past the stadium on purpose now."], [10, "B", "You left it better than you found it, and that was not a low bar by the end."], [7, "C", "It stands up. It leans a little."], [4, "D", "The lights are on. The bill is late."], [0, "F", "Gerald has moved to a different school's student section."]];
function rbEnd(why) {
  const n = rbStars(),
    g = RBG.find((x) => n >= x[0]);
  G.rb.end = { g: g[1], n, y: G.y, t: G.u, why };
  G.rb.sh = 1;
  news(`The rebuild at ${T[G.u].n} is graded: ${g[1]}. ${n} of 15 jobs done, ${rbN()} of 16 things fixed.`, "you");
}
// a signing class counts the moment it is in
const rbSg = () => rbOn() && (G.sgn || []).some((r) => r.s >= 4) && rbJob("s4");

/* ---------- screens ---------- */
const rbPick = (w) =>
  `<section class="rbp"><h2>What are you walking into?</h2><div class="rbm" role="group" aria-label="Kind of start"><button data-a="rbm|0" aria-pressed="${!w.rb}"><b>A normal job</b><span>The school as it is today.</span></button><button data-a="rbm|1" aria-pressed="${!!w.rb}"><b>Rebuild mode</b><span>Somebody wrecked it. You get five years to fix it.</span></button></div>${
    w.rb ? `<div class="rbw" role="group" aria-label="What went wrong">${Object.entries(RBK).map(([k, x]) => `<button data-a="rbk|${k}" aria-pressed="${w.rb === k}"><b>${x[0]}</b><span>${w.rb === k ? x[1] + " <i>" + x[2] + "</i>" : x[2]}</span></button>`).join("")}</div>` : ""
  }</section>`;
const rbPips = (n, t) => `<span class="rbx" role="img" aria-label="${n} of ${t}">${Array.from({ length: t }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
const rbRow = (r, k) => {
  const ok = G.rb.h >= r[4];
  return `<div class="rbr"><div><h3>${r[1]}</h3><p>${r[2]}</p><small>${rbFx(r[5])}</small></div><button data-a="rbf|${r[0]}|${k || 0}" ${ok ? "" : "disabled"}>Fix it<small>${plural(r[4], "crew")}</small></button></div>`;
};
function rbHome() {
  if (!G.rb) return "";
  if (G.rb.end) return "";
  const b = G.rb,
    [t, js] = RBJ[rbYr()],
    todo = RBF.filter((r) => !b.f[r[0]]),
    nx = todo.filter((r) => r[4] <= b.h).concat(todo.filter((r) => r[4] > b.h).sort((p, q) => p[4] - q[4]))[0];
  return `<section class="rb"><header><p>The rebuild, year ${rbYr() + 1} of 5</p><h2>${t}</h2></header><ul>${js.map((j) => `<li class="${b.j[j[0]] ? "on" : ""}">${j[1]}</li>`).join("")}</ul>${
    b.o ? `<div class="rbo"><p>You have done enough that somebody owes you one.</p><button class="p" data-a="rbv">Call in the favor</button></div>` : nx ? rbRow(nx) : "<p class=\"m\">Every last thing is fixed. Go win something.</p>"
  }<div class="rbt">${rbPips(rbN(), 16)}<span>${rbN()} of 16 fixed, ${plural(b.h, "work crew")} ready</span><button class="q" data-a="rbl">See the whole list</button></div></section>`;
}
function rbList() {
  const b = G.rb;
  modal(
    `<h2>The list</h2><p>${rbN()} of 16 fixed. ${plural(b.h, "work crew")} ready. You get one every other week, one for a win, two for a win that matters, and one for every job done. Every fix and every job makes recruits take the school more seriously.</p>`,
    `<div class="rbl">${RBF.filter((r) => !b.f[r[0]]).map((r) => rbRow(r, 1)).join("")}${RBF.filter((r) => b.f[r[0]]).map((r) => `<div class="rbr dn"><div><h3>${r[1]}</h3><p>${r[3]}</p></div></div>`).join("")}</div><h3 class="rbh">Five years, fifteen jobs</h3>${RBJ.map((c, i) => `<div class="rby"><b>Year ${i + 1}. ${c[0]}</b><ul>${c[1].map((j) => `<li class="${b.j[j[0]] ? "on" : ""}">${j[1]}</li>`).join("")}</ul></div>`).join("")}`,
  );
}
const rbThree = () => {
  const l = RBP.filter((p) => !G.rb.d[p[0]]),
    n = Object.keys(G.rb.d).length;
  return [0, 1, 2].map((i) => l[(n * 3 + i + G.u) % l.length]).filter((x, i, a) => x && a.indexOf(x) === i);
};
function rbFavor(k) {
  const x = my();
  if (k === "walk") {
    const p = rbThin(),
      top = Math.max(60, ...x.r.filter((q) => q.p === p).map((q) => q.o)),
      q = mkP(p, 0, cl(top - 1, 58, 80), cl(top + 12, 72, 94));
    x.r.push(q);
    return `${q.n}, a ${POS[p]} nobody recruited, joins the team. He is a ${q.o} and he will be better.`;
  }
  if (k === "money") G.cash = +(G.cash + 3).toFixed(1);
  if (k === "dorm") rbDo({ m: { room: 12 }, mood: 10 });
  if (k === "old") rbDo({ up: [4, 5] });
  if (k === "tour") rbDo({ ri: 6 });
  if (k === "quiet") bump({ ad: 15 });
  if (k === "crew") G.rb.h += 3;
  if (k === "seat") bump({ fans: 15 });
  return "";
}
function rbFinal() {
  const e = G.rb.end,
    g = RBG.find((x) => x[1] === e.g);
  modal(
    `<h2>The rebuild is over</h2>`,
    `<div class="rbe"><p class="big">${e.g}</p><div><p class="lede">${e.why || g[2]}</p><p>${plural(e.n, "job")} of 15 done and ${rbN()} of 16 things fixed at ${T[e.t].n}. ${RBK[G.rb.k][0]}: that was the job. The career goes on from here.</p></div></div>${RBJ.map((c, i) => `<div class="rby"><b>Year ${i + 1}. ${c[0]}</b><ul>${c[1].map((j) => `<li class="${G.rb.j[j[0]] ? "on" : ""}">${j[1].replace(/\.$/, "")}${G.rb.j[j[0]] ? ` (${G.rb.j[j[0]]})` : ""}</li>`).join("")}</ul></div>`).join("")}<div class="row"><button class="p" data-a="x">Keep going</button></div>`,
  );
}
Object.assign(A, {
  rbm(v) {
    U.wz.rb = +v ? U.wz.rb || "gone" : "";
    render();
  },
  rbk(k) {
    U.wz.rb = k;
    render();
  },
  rbl: () => rbList(),
  rbf(id, m) {
    const r = RBF.find((x) => x[0] === id);
    if (!rbOn() || !r || G.rb.f[id] || G.rb.h < r[4]) return;
    G.rb.h -= r[4];
    G.rb.f[id] = 1;
    rbDo(r[5]);
    my().p = Math.min(92, my().p + 1);
    rbCheck();
    render();
    toast(r[3]);
    if (+m) rbList();
    save();
  },
  rbv() {
    if (!G.rb.o) return;
    modal(`<h2>Somebody owes you one</h2><p>Pick one. The others stay on the list.</p>`, `<div class="rbl">${rbThree().map((p) => `<button class="rbc" data-a="rbg|${p[0]}"><b>${p[1]}</b><span>${p[2]}</span></button>`).join("")}</div>`);
  },
  rbg(k) {
    if (!rbOn() || !G.rb.o || G.rb.d[k] || !rbThree().some((p) => p[0] === k)) return;
    G.rb.o--;
    G.rb.d[k] = 1;
    const s = rbFavor(k);
    RC = {};
    LU = null;
    A.x();
    render();
    toast(s || RBP.find((p) => p[0] === k)[1] + ". Done.");
    save();
  },
});
// news about the rebuild, told once, when the player is back on campus
function rbTell() {
  if (!G || !G.rb || $("#modal").innerHTML || G.live) return;
  rbSg();
  if (G.rb.end && G.rb.sh) {
    delete G.rb.sh;
    rbFinal();
    save();
  } else if (G.rb.nw && G.rb.nw.length) {
    toast("Rebuild job done: " + G.rb.nw.pop().replace(/\.$/, "") + ". One more crew.");
    G.rb.nw = [];
    save();
  }
}
