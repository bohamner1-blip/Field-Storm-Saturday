// Five big ones, loaded last: the nemesis, the wall (choices you cannot take back), the scrapbook, a crowd you can hear, and one free Saturday.
// Saved: G.nem {i coach id, k a copy of him, w, l, h meetings, m how he feels -3 to 3, q his last word, nw week of it, s [year, what you said], st recruits taken},
// G.wal {l carved lines, o the open choice, y last year one came, b what came back}, G.scr photos. All missing in old saves.
const bgT = (t) => T[t].n,
  bgWk = () => G.y * 20 + G.w,
  bgF = (s, d = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (d[k] != null ? d[k] : m)),
  // the next line of a list that has not been used in this save
  bgLine = (id, L, d) => {
    const s = (G.bgl = G.bgl || {}),
      u = (s[id] = (s[id] || []).filter((x) => x < L.length));
    if (u.length >= L.length) u.splice(0, Math.ceil(L.length / 2));
    const f = L.map((_, i) => i).filter((i) => !u.includes(i)),
      k = f[Math.floor(R() * f.length)];
    u.push(k);
    return bgF(L[k], d);
  },
  bgPay = (v) => (G.cash = +(G.cash + v).toFixed(1));

/* ---------- the nemesis ---------- */
const NEMQ = {
  first: [
    "Never heard of {me}. I will learn the name if I have to.",
    "{me}? Nice kid. Good handshake. We will be fine.",
    "I watched the tape on {me}. I finished it before my coffee was ready.",
  ],
  won1: ["Good for {me}. Everybody gets one.", "We gave them that one. I would like it back.", "I shook his hand. I did not enjoy the hand."],
  won: [
    "I have {me}'s photo on my fridge. My wife has asked me to take it down.",
    "I am not angry. I am driving home the long way.",
    "He got lucky {n} times. I am told that is not how luck works.",
    "I went back and watched it. Then I went back and watched it without the lights on.",
    "Next question. No, next question. No.",
  ],
  streak: ["I dreamed about {me} again. He was a dentist.", "My mother likes {me}. She told me at breakfast.", "We are {n} in a row the wrong way. I have changed my shoes, my staff and my church."],
  lost: [
    "Tell {me} I left something for him at the front desk. It is the score.",
    "Good effort by those kids. The coaching, I thought, was a choice.",
    "I slept great. How did {me} sleep?",
    "I like coming here. The parking is easy by the fourth quarter.",
    "We ran the same play nine times. I kept waiting for somebody over there to notice.",
  ],
  blow: ["I took the starters out. Then I took the backups out. The mascot asked if he could go in.", "I tried to stop scoring. It is harder than it looks."],
  revenge: ["Last year I smiled for the photo. This year I bought the photo.", "That one was for the last one."],
  close: ["One bounce. I will be thinking about that bounce in the shower until I die.", "Somebody check that clock. Somebody check that man."],
  steal: [
    "Coach {nm} was seen at {r}'s house. He stayed for dinner. He did the dishes.",
    "Coach {nm} drove four hours to watch {r} play. He sat in your seat.",
    "{r}'s grandmother says Coach {nm} fixed her porch. It needed fixing.",
    "Coach {nm} sent {r} a birthday card. It is not his birthday. He called to say thanks anyway.",
    "Coach {nm} told {r} that you are thinking of retiring. You are not. You did sit down twice in practice.",
    "{r} says Coach {nm} knows all the words to his favorite song. Nobody should know all the words to that song.",
    "Coach {nm} landed a helicopter at {r}'s school. It was a small one. It still counted.",
    "Coach {nm} has been texting {r} good morning every day at 6:01. He says 6:00 would look desperate.",
  ],
  got: ["{r} picked {t}. Coach {nm} mailed you a photo of the two of them. It is framed.", "{r} is going to {t}. Coach {nm} left you a voicemail. It is just whistling."],
  kept: ["{r} picked you. Coach {nm} wants his porch wood back.", "{r} picked you over {t}. Coach {nm} says he never wanted him. He said it twice."],
  job: ["{t} just hired {nm}. Asked why he took it, he opened your schedule and pointed.", "{nm} is the new head coach at {t}. He says it was the weather. It was not the weather."],
  yours: ["You have {nm}'s old office now. He left a note in the desk. It says \"Behind you.\""],
};
// what you can say in the week you meet. [label, what it does in words, how he takes it, fans, room, what comes of it]
const NEMS = [
  ["Tell the microphone he peaked in high school", "Fans up. He gets angry, and his team plays 1.5 better on Saturday.", 2, 4, 1, "He printed the quote. It is on every locker, and on his cake."],
  ["Say he is the best coach you will ever face", "He goes soft: his team plays 1 worse. Your locker room hates it.", -2, -1, -3, "He was quiet for eleven seconds. His players said he was nice at practice, and it scared them."],
  ["Send his staff four hundred doughnuts", "Costs $0.1M. He goes soft: his team plays 1 worse.", -2, 1, 1, "Their Wednesday practice was called the slowest in school history. A guard cried when the box was empty.", -0.1],
  ["Say nothing at all", "Nothing changes. It bothers him, though.", 0, 0, 2, "He has asked three reporters what you meant by it."],
  ["Bring up the time he lost to a high school", "Fans up big. He gets angry, and his team plays 1.5 better.", 2, 6, 1, "It was a scrimmage, he says. He says it was a very good high school."],
  ["Ask how his boat is", "Nobody knows what this means. He does. Locker room up. He gets angry: 1.5 better.", 2, 1, 5, "There is no boat anymore. That is all anybody will tell you."],
  ["Promise your players the day off if they win", "Locker room up big. Nothing changes for him.", 0, 0, 6, "Practice was so sharp that two people asked if something was wrong."],
  ["Mail him his own playbook with corrections", "Fans up. He gets angry: 1.5 better. You learn something: +25 coach XP.", 2, 3, 1, "He sent it back with your spelling circled.", 0, 25],
];
const nemC = () => (G.nem ? G.co[G.nem.i] : null),
  nemT = () => {
    const c = nemC();
    return c && c.role === "HC" ? c.t : -1;
  },
  nemL = () => sn(G.nem.k.n).replace(/^\S+\s/, ""),
  nemD = (o) => ({ me: sn(me().n).replace(/^\S+\s/, ""), nm: nemL(), t: nemT() >= 0 ? bgT(nemT()) : "", n: G.nem.w, ...o }),
  nemG = () => {
    const g = G.ph === "season" && G.nem ? myGame() : null,
      t = nemT();
    return g && !g.d && (g.h === t || g.a === t) ? g : null;
  };
const nemSay = (x) => {
  G.nem.q = x;
  G.nem.nw = bgWk();
};
// His games on your schedule. If you would not meet, one non-conference game is traded so that you do.
function nemOnSched(t) {
  const mine = (g) => g.h === G.u || g.a === G.u;
  if (G.s.some((w) => w.some((g) => mine(g) && (g.h === t || g.a === t)))) return true;
  for (let w = 1; w < 14; w++) {
    const W = G.s[w],
      g = W.find(mine);
    if (!g || g.k !== "n" || g.pt) continue;
    const o = g.h === G.u ? g.a : g.h,
      x = W.find((q) => q.h === t || q.a === t);
    if (isRiv(G.u, o) || (x && (x.k !== "n" || x.pt))) continue;
    if (g.h === o) g.h = t;
    else g.a = t;
    if (x) {
      if (x.h === t) x.h = o;
      else x.a = o;
    }
    return true;
  }
  return false;
}
const nemOpp = () =>
  [...new Set(G.s.flat().filter((g) => g.h === G.u || g.a === G.u).map((g) => (g.h === G.u ? g.a : g.h)))].filter((o) => !blz(o) && G.co[G.t[o].hc] && !G.co[G.t[o].hc].me);
function nemSeason() {
  if (!G.nem) {
    const L = nemOpp();
    if (!L.length) return;
    const v = (o) => (isRiv(G.u, o) ? 30 : 0) + (G.t[o].c === my().c ? 12 : 0) - Math.abs(G.t[o].p - my().p) * 0.5 + (G.co[G.t[o].hc].br ? 25 : 0) + R() * 8,
      o = L.map((i) => [v(i), i]).sort((a, b) => b[0] - a[0])[0][1],
      c = G.co[G.t[o].hc];
    G.nem = { i: c.i, k: { n: c.n }, w: 0, l: 0, h: [], m: 0, st: 0, y: G.y };
    nemSay(bgLine("nf", NEMQ.first, nemD()));
  }
  const N = G.nem;
  let c = nemC();
  if (!c) {
    // coaches out of work can drop out of the game's books. This one does not go away.
    c = mkC("HC", 74);
    Object.assign(c, N.k, { i: c.i, t: -1, role: "Free agent" });
    N.i = c.i;
  }
  c.age = Math.min(c.age, 61);
  if (c.t >= 0 && c.t !== G.u && c.role === "HC" && nemOnSched(c.t)) return nemKeep();
  const L = nemOpp().sort((a, b) => Math.abs(G.t[a].p - my().p - 4) - Math.abs(G.t[b].p - my().p - 4));
  if (!L.length) return;
  const t = L[ri(0, Math.min(2, L.length - 1))],
    old = G.co[G.t[t].hc],
    was = c.t;
  old.t = -1;
  old.role = "Free agent";
  G.t[t].hc = -1;
  appoint(c, t, "HC");
  if (was >= 0 && was !== G.u && G.t[was].hc < 0) appoint(old, was, "HC");
  RC = {};
  const x = bgLine("nj", NEMQ.job, nemD());
  news(x, "you");
  nemSay(x);
  nemKeep();
}
const nemKeep = () => {
  const c = nemC();
  if (c) G.nem.k = { n: c.n, age: c.age, off: c.off, def: c.def, rec: c.rec, dev: c.dev, w: c.w, l: c.l, ti: c.ti, ...(c.lk ? { lk: c.lk } : {}) };
};
// The recruits he went after, once they have picked.
function nemTally() {
  const N = G.nem,
    t = nemT();
  if (!N || t < 0 || t === G.u) return;
  G.rec.forEach((r) => {
    if (!r.nm || r.nm > 1 || r.c < 0) return;
    r.nm = 2;
    if (r.c === t) {
      N.st++;
      N.m = cl(N.m - 1, -3, 3);
      const x = bgLine("ng", NEMQ.got, nemD({ r: r.n }));
      news(x, "lost");
      nemSay(x);
    } else if (r.c === G.u) {
      const x = bgLine("nk", NEMQ.kept, nemD({ r: r.n }));
      news(x, "you");
      nemSay(x);
      bump({ fans: 2 });
    }
  });
}
// He works the phones too.
function nemWeek() {
  const N = G.nem,
    t = nemT();
  if (!N || t < 0 || t === G.u || G.ph !== "season") return;
  nemTally();
  if (G.w < 3 || G.w > 12 || R() > 0.6 * dl("late") || G.rec.filter((r) => r.nm === 1 && r.c < 0).length > 1) return;
  const L = G.rec.filter((r) => r.u && r.c < 0 && !r.nm && r.s > 2 && (r.I[G.u] || 0) > 6).sort((a, b) => b.s - a.s || (b.I[G.u] || 0) - (a.I[G.u] || 0));
  if (!L.length) return;
  const r = L[ri(0, Math.min(3, L.length - 1))],
    to = Math.min((r.I[G.u] || 0) + 9, Math.max(r.I[t] || 0, (r.I[G.u] || 0) * 0.8) + ri(10, 20));
  r.I[t] = Math.round(Math.max(r.I[t] || 0, to) * 10) / 10;
  r.nm = 1;
  const x = bgLine("ns", NEMQ.steal, nemD({ r: r.n })),
    d = Math.round((r.I[G.u] || 0) - r.I[t]);
  N.r = r.i;
  N.tr = (N.tr || 0) + 1;
  news(x, "you");
  nemSay(`${x} ${d > 0 ? `You lead ${bgT(t)} by ${d}.` : `${bgT(t)} leads now.`}`);
}
function nemResult(g, won, m) {
  const N = G.nem,
    us = g.h === G.u ? g.hs : g.as,
    th = g.h === G.u ? g.as : g.hs,
    last = N.h[0];
  N[won ? "w" : "l"]++;
  let run = 1;
  for (const h of N.h) {
    if (!h[3] === !won) run++;
    else break;
  }
  const d = nemD({ n: won ? (run > 1 ? run : N.w) : N.l }),
    x = won
      ? m < 4
        ? bgLine("nc", NEMQ.close, d)
        : run > 2
          ? bgLine("nr", NEMQ.streak, d)
          : N.w < 2
            ? bgLine("n1", NEMQ.won1, d)
            : bgLine("nw", NEMQ.won, d)
      : m > 24
        ? bgLine("nb", NEMQ.blow, d)
        : last && last[3]
          ? bgLine("nv", NEMQ.revenge, d)
          : bgLine("nl", NEMQ.lost, d);
  N.h.unshift([G.y, us, th, won ? 1 : 0, x]);
  N.h = N.h.slice(0, 14);
  N.m = cl(N.m + (won ? 1 : -1), -3, 3);
  bump(won ? { fans: 3, room: 2, boost: 2 } : { fans: -2, room: -1 });
  if (won) G.xp += 25;
  nemSay(x);
  news(`Coach ${nemL()}: "${x}"`, "you");
}
const nemRec = () => (G.nem.w + G.nem.l ? `You are ${G.nem.w}-${G.nem.l} against him.` : "You have never met."),
  nemPic = (s) => {
    const c = nemC() || { ...G.nem.k, i: G.nem.i, t: -1 };
    return `<span class="ph">${coachFace(c, nemT() >= 0 ? nemT() : null, s)}</span>`;
  },
  // three things to say, never the ones from the last meeting
  nemOpts = () => {
    const u = G.nem.sd || [];
    return NEMS.map((x, i) => i).filter((i) => !u.includes(i)).sort((a, b) => ((a * 7 + G.y * 5 + G.u) % 8) - ((b * 7 + G.y * 5 + G.u) % 8)).slice(0, 3);
  };
function nemHome() {
  if (!G.nem || nemT() < 0) return "";
  const g = nemG(),
    N = G.nem,
    fresh = N.nw === bgWk() && N.q,
    last = N.h[0];
  if (!g && !fresh) return "";
  const said = N.s && N.s[0] === G.y,
    r = N.r != null && G.rec.find((x) => x.i === N.r && x.c < 0 && x.nm === 1);
  return `<section class="nem"><div class="nemh">${nemPic(108)}<div><p>${g ? (g.h === G.u ? "He is coming here" : "You are going to his place") : "Your least favorite person"}</p><h2>${N.k.n}</h2><p class="m">Head coach, ${bgT(nemT())}. ${nemRec()}${last && g ? ` Last time it was ${last[1]}-${last[2]}.` : ""}</p></div></div>${
    N.q && !(g && said) ? `<blockquote>${N.q}</blockquote>` : ""
  }${
    g && !said
      ? `<p class="b">A microphone is in your face. What do you say about him?</p><div class="chk">${nemOpts().map((i) => `<button data-a="nems|${i}"><b>${NEMS[i][0]}</b><small>${NEMS[i][1]}</small></button>`).join("")}</div>`
      : g
        ? `<blockquote>${NEMS[N.s[1]][5]}</blockquote>`
        : ""
  }<div class="row">${r && !g ? `<button data-a="nemr">Go and see ${sn(r.n)}</button>` : ""}<button class="q" data-a="nemf">Your history with him</button></div></section>`;
}
const nemFile = () =>
  modal(
    `<div class="nemh">${nemPic(108)}<div><h2>${G.nem.k.n}</h2><p>${nemT() >= 0 ? `Head coach, ${bgT(nemT())}` : "Between jobs, and thinking about you"}. ${nemRec()} He has taken ${plural(G.nem.st, "recruit")} from you.</p></div></div>`,
    `<div class="wl">${G.nem.h.length ? G.nem.h.map((h) => `<div><b class="${h[3] ? "good" : "bad"}">${h[0]}: ${h[3] ? "won" : "lost"} ${h[1]}-${h[2]}</b><p>"${h[4]}"</p></div>`).join("") : `<p>Nothing yet. He keeps a list. You are on it.</p>`}</div>`,
  );

/* ---------- the wall: choices you cannot take back ---------- */
// id, headline, setup, [label, what it does now, how it is carved, effect, years until it comes back, what comes back (returns the words)] twice, who it is about, the staff's pick
const wlDepth = () => my().r.filter((p) => p.y < 3 && p.y > 0 && depth(G.u, p.p).indexOf(p) >= START[p.p] + 1).sort((a, b) => a.o - b.o)[0],
  wlStar = () => [...my().r].filter((p) => p.y > 2).sort((a, b) => b.o - a.o)[0],
  wlFoe = () => (nemT() >= 0 && nemT() !== G.u ? nemT() : (rivMap[G.u] || [])[0] ?? nemOpp()[0]),
  wlMine = (d) => my().r.find((p) => p.i === d.i),
  wlAll = (v) => G.rec.filter((r) => r.u && r.c < 0).forEach((r) => (r.I[G.u] = Math.max(0, Math.round(((r.I[G.u] || 0) + v) * 10) / 10))),
  wlTop = () => G.rec.filter((r) => r.u && r.c < 0).sort((a, b) => b.s - a.s || (b.I[G.u] || 0) - (a.I[G.u] || 0))[0];
const WAL = [
  {
    id: "cut", h: "{p} is not good enough", x: "He is your worst scholarship player. He is also first in the building every day, and he brings a snack for the custodian.", who: wlDepth, sf: 1,
    a: ["Cut him", "You get 15 recruiting hours and $0.5M back. The locker room goes down.", "Cut {p}. He was holding a snack.", (d) => {
      const x = my(), p = wlMine(d), f = wlFoe();
      if (p) {
        x.r = x.r.filter((q) => q !== p);
        d.f = f;
        delete p.fno;
        G.t[f].r.push(p);
      }
      G.hrs += 15;
      bgPay(0.5);
      bump({ room: -6 });
    }, 1, (d) => {
      const p = G.t[d.f].r.find((q) => q.i === d.i);
      bump({ fans: -4 });
      if (!p) return `${d.p} left football. He opened a snack company. It sponsors ${bgT(d.f)}.`;
      p.q = Math.max(p.q, 91);
      p.o = Math.max(p.o, 88);
      RC = {};
      return `${d.p} is starting at ${bgT(d.f)}. He is an 88 now. He wrote your name on his tape, and it is spelled right.`;
    }],
    b: ["Keep him", "You lose the scholarship. The locker room goes up.", "Kept {p}, who was not good enough.", () => bump({ room: 5 }), 1, (d) => {
      const p = wlMine(d);
      bump({ room: 5 });
      if (!p) return `${d.p} has graduated. The custodian went to the ceremony. He brought a snack.`;
      p.q = Math.min(96, Math.max(p.q, p.o + 14));
      p.o = Math.min(p.q, p.o + 14);
      RC = {};
      return `${d.p} grew two inches and learned to be mean, but only on the field. He is ${an(p.o)} now.`;
    }],
  },
  {
    id: "name", h: "Somebody wants to buy the stadium's name", x: "It is a mattress company. The offer is real, and the check is the size of a door.", sf: 1,
    a: ["Sell the name", "$9M today. Fans go down.", "Sold the name of the stadium to a mattress company.", () => (bgPay(9), bump({ fans: -7 })), 2, () => {
      bgPay(-3);
      bump({ fans: -6, boost: -6 });
      return "The mattress company was selling the same mattress over and over. A crane took the name down on a Tuesday, during class. Getting out of the contract cost you $3M.";
    }],
    b: ["Keep the name", "Fans and boosters go up.", "Would not sell the name of the stadium.", () => bump({ fans: 6, boost: 3 }), 2, () => {
      const f = wlFoe();
      G.t[f].p = Math.max(20, G.t[f].p - 3);
      bump({ fans: 6 });
      return `${bgT(f)} took the mattress money instead. Federal agents are in their end zone today. Your fans have hung a sheet that says "Sleep well."`;
    }],
  },
  {
    id: "num", h: "Retire {p}'s number?", x: "He is the best senior you have. If you do it, nobody here wears that number again. Not even if they ask nicely.", who: wlStar, sf: 0,
    a: ["Retire it", "Fans and locker room go up.", "Retired {p}'s number for good.", (d) => {
      const p = wlMine(d);
      if (p) p.m = 99;
      bump({ fans: 7, room: 5 });
    }, 2, (d) => {
      const r = wlTop();
      if (!r) return `Somebody asked for ${d.p}'s number. You pointed at the wall. He pointed at the door.`;
      r.I[G.u] = Math.max(0, Math.round(((r.I[G.u] || 0) - 14) * 10) / 10);
      return `${r.n}, the best recruit on your board, has worn that number since he was six. It was also his grandfather's. He just became a lot harder to sign.`;
    }],
    b: ["Leave it in the drawer", "{l} is hurt by it. Nothing else changes.", "Did not retire {p}'s number.", (d) => {
      const p = wlMine(d);
      if (p) p.m = Math.max(5, p.m - 25);
      bump({ room: -2 });
    }, 2, (d) => {
      const r = wlTop();
      bump({ fans: -3 });
      if (r) r.I[G.u] = Math.round(((r.I[G.u] || 0) + 14) * 10) / 10;
      return `${d.p} does the games on the radio now, and he is not kind to you.${r ? ` But ${r.n} asked for that number this morning, and you had it. He likes you a lot more.` : ""}`;
    }],
  },
  {
    id: "tree", h: "The oak is in the way", x: "Your indoor field needs forty more yards. The oak in front of Old Main was planted in 1903, and people have been married under it.", sf: 1,
    a: ["Cut it down", "Training center goes up a level. Fans go down big.", "Cut down the 1903 oak.", () => {
      G.f.tr = Math.min(10, G.f.tr + 1);
      bump({ fans: -9 });
    }, 2, () => {
      bump({ fans: -5, boost: -3 });
      my().r.filter((p) => p.p === 4 || p.p === 5).forEach((p) => (p.o = Math.min(99, p.o + 1)));
      RC = {};
      return "The student section still brings one branch to every game and passes it around in silence. Your linemen, who practice where it stood, are all a point better. Nobody will say it out loud.";
    }],
    b: ["Leave the tree", "No indoor field. Fans go up.", "Left the 1903 oak alone.", () => bump({ fans: 6 }), 2, () => {
      bump({ fans: 6, room: 3 });
      return "Lightning hit the oak on Friday night. It fell on the visitors' equipment truck. Nobody was hurt. People are bringing it flowers.";
    }],
  },
  {
    id: "tape", h: "An envelope with no name on it", x: "Inside is a tape of Saturday's opponent practicing. All of it. Someone has drawn a smiley face on the label.", sf: 1, need: () => { const g = myGame(); return g && !g.d && !blz(g.h === G.u ? g.a : g.h); },
    a: ["Watch it", "Your offense and defense play 3 better this Saturday. Integrity goes down.", "Watched the tape.", () => {
      G.wal.tp = bgWk();
      bump({ integ: -8 });
    }, 1, () => {
      bgPay(-2);
      bump({ integ: -14, fans: -4 });
      return "The person who drew the smiley face has written a book. You are chapter one. It cost $2M in lawyers and most of your good name.";
    }],
    b: ["Burn it", "Integrity goes up.", "Burned the tape without watching it.", () => bump({ integ: 7 }), 1, () => {
      wlAll(4);
      bump({ integ: 5 });
      return "It was a test. A reporter sent the same tape to nine coaches, and you are the only one who burned it. Every recruit on your board likes you more.";
    }],
  },
  {
    id: "heir", h: "{c} wants it in writing", x: "Your coordinator will stay as long as you do, if you sign a paper that says he gets your job when you are done.", who: () => { const c = G.co[my().oc] || G.co[my().dc]; return c && !c.me ? { i: c.i, n: c.n } : null; }, sf: 1,
    a: ["Sign the paper", "He will not take another job while you are here.", "Promised {c} this job in writing.", (d) => {
      const c = G.co[d.i];
      if (c) {
        c.hold = G.y;
        G.wal.hold = c.i;
      }
      bump({ room: 2 });
    }, 3, (d) => {
      bump({ ad: -10 });
      return `${d.c} showed the paper to the athletic director, to ask how you have been feeling. He also measured your office. Your job security is down.`;
    }],
    b: ["Tell him no", "He starts looking around.", "Told {c} no.", (d) => {
      const c = G.co[d.i];
      if (c) c.up = G.y;
      bump({ ad: 3 });
    }, 1, (d) => {
      bump({ ad: 6 });
      return `The athletic director heard what ${d.c} asked for, and what you said. "Good," was the whole email.`;
    }],
  },
  {
    id: "field", h: "They want to paint a name on the field", x: "It can be yours. It can also be Walt's. Walt has washed the uniforms for forty-one years and has never seen a kickoff.", sf: 1,
    a: ["Put your name on it", "Job security goes up, +60 coach XP. Fans go down.", "Named the field after yourself.", () => {
      G.xp += 60;
      lvl();
      bump({ ad: 5, fans: -4 });
    }, 2, () => {
      const w = ((G.hist || [])[0] || {}).w || 0;
      if (w > 8) {
        bump({ fans: 9, boost: 5 });
        return `You won ${w} last year. People now touch your name for luck on the way in. One man kissed it. He was asked to leave.`;
      }
      bump({ fans: -5, ad: -5 });
      return `You won ${w} last year. In the night somebody changed two letters of your name on the field. It is worse now, and it is very well painted.`;
    }],
    b: ["Name it after Walt", "The locker room goes up big.", "Named the field after Walt, who does the laundry.", () => bump({ room: 9 }), 2, () => {
      bump({ room: 6, fans: 5 });
      my().r.forEach((p) => (p.m = Math.min(99, p.m + 5)));
      return "Walt saw his first kickoff on Saturday, from the fifty, in a folding chair. He said the pants looked clean. Your whole team is in a better mood.";
    }],
  },
  {
    id: "sell", h: "Six million dollars for one home game", x: "A giant stadium three states away wants to host your biggest home game next season. The money is good. The seats are not near anything.", sf: 1,
    a: ["Take the money", "$6M today. Next season your toughest home game is not at home.", "Sold a home game for six million dollars.", () => {
      bgPay(6);
      G.wal.nt = G.y + 1;
      bump({ fans: -3 });
    }, 1, () => {
      bump({ fans: -6 });
      return "They brought forty thousand people. You brought a bus. The bus was quite loud.";
    }],
    b: ["Play it at home", "Fans and boosters go up.", "Kept every home game at home.", () => bump({ fans: 5, boost: 4 }), 1, () => {
      bgPay(2);
      bump({ fans: 5 });
      return "The town sold out of everything on Saturday, including ladders. Local shops sent you $2M and a ladder.";
    }],
  },
  {
    id: "kid", h: "A letter from a fourteen-year-old", x: "His name is {k}. He would like a scholarship, and he has included a drawing of himself being tall.", who: () => { const n = name(); return { i: 0, n }; }, sf: 0,
    a: ["Offer him", "Fans go up. You just offered a fourteen-year-old, so integrity goes down a little.", "Offered {k} a scholarship. He was fourteen.", () => bump({ fans: 6, integ: -2 }), 3, (d) => {
      const pos = wlThin(),
        p = mkP(pos, 0, 80, 95);
      p.n = d.k;
      my().r.push(p);
      RC = {};
      bump({ fans: 6 });
      return `${d.k} is here. He is tall. He is a freshman ${POSN[pos].toLowerCase()}, he is already an 80, and he still has the letter.`;
    }],
    b: ["Write back something nice", "Fans go up a little.", "Told {k} to try again in a few years.", () => bump({ fans: 2 }), 3, (d) => {
      const f = wlFoe(),
        p = mkP(0, 0, 88, 97);
      p.n = d.k;
      G.t[f].r.push(p);
      RC = {};
      return `${d.k} is tall now, and he signed with ${bgT(f)}. He is an 88 as a freshman. They framed your letter. It hangs in their lobby, near the snacks.`;
    }],
  },
  {
    id: "bet", h: "{o} wants to make it official", x: "Three years from now, whoever has won more of your games gets the other man's parking spot, his boosters' dinner, and a song at midfield.", who: () => (nemT() >= 0 && nemT() !== G.u ? { i: G.nem.i, n: G.nem.k.n } : null), sf: 1,
    a: ["Sign it", "Fans go up. It is settled in three years.", "Signed the bet with {o}.", (d) => {
      d.r0 = [G.nem.w, G.nem.l];
      bump({ fans: 5 });
    }, 3, (d) => {
      const w = G.nem.w - d.r0[0],
        l = G.nem.l - d.r0[1];
      if (w > l) {
        bgPay(3);
        bump({ fans: 12, boost: 10 });
        return `You took it, ${w}-${l}. ${d.o} sang your fight song at midfield. He knew every word, and that was the sad part. His boosters bought dinner: $3M.`;
      }
      bump({ fans: -9, boost: -5 });
      return `He took it, ${l}-${w}. You sang their fight song at midfield, in the rain, in his hat. Somebody has made it a ringtone.`;
    }],
    b: ["Do not sign it", "He tells everyone. Fans go down.", "Would not sign the bet with {o}.", () => bump({ fans: -4, integ: 2 }), 2, (d) => {
      bump({ integ: 3, boost: 3 });
      return `${d.o} framed the paper you did not sign. Then the auditors saw it on his wall. He has asked everybody to stop bringing it up.`;
    }],
  },
];
const wlThin = () => need(G.u).map((v, i) => [v + (i === 9 ? -9 : 0), i]).sort((a, b) => b[0] - a[0])[0][1],
  wlOf = (id) => WAL.find((w) => w.id === id),
  wlTx = (s, d) => bgF(s, { ...d, l: d.p ? sn(d.p) : "" });
// at most one a season, somewhere in weeks 3 to 9, and never the same one twice in a career
function walWeek() {
  const W = (G.wal = G.wal || { l: [], y: 0 });
  if (G.ph !== "season") return;
  const at = bgWk();
  const e = W.l.find((x) => !x.b && x.at <= at);
  if (e && !W.b) {
    const w = wlOf(e.id);
    e.b = w[e.k][5](e.d);
    e.by = G.y;
    W.b = { id: e.id, y: e.y, c: e.c, t: e.b, w: at };
    news(e.b, "you");
  }
  if (W.b && at - W.b.w > 2) delete W.b;
  if (W.o) {
    if (G.w > 13) walDo("ab"[wlOf(W.o.id).sf], 1);
    return;
  }
  if (W.y === G.y || G.w < 3 || G.w > 9 || (G.w < 9 && (nemG() || R() > 0.26))) return;
  const L = WAL.filter((w) => !W.l.some((x) => x.id === w.id) && (!w.need || w.need()));
  while (L.length) {
    const w = L.splice(ri(0, L.length - 1), 1)[0],
      p = w.who ? w.who() : null;
    if (w.who && !p) continue;
    W.o = { id: w.id, d: p ? { i: p.i, p: p.n, c: p.n, k: p.n, o: p.n } : {} };
    W.y = G.y;
    return;
  }
}
function walDo(k, by) {
  const W = G.wal,
    o = W.o;
  if (!o) return;
  const w = wlOf(o.id),
    c = w[k],
    x = wlTx(c[2], o.d);
  delete W.o;
  c[3](o.d);
  W.l.unshift({ y: G.y, id: o.id, k, c: x, d: o.d, at: (G.y + c[4]) * 20 + ri(3, 10) });
  news(`Carved in the wall: ${x}`, "you");
  if (by) news("You never answered, so your staff did.", "you");
}
function walHome() {
  const W = G.wal;
  if (!W) return "";
  let s = "";
  if (W.b) s += `<section class="wal wbk"><p>It came back</p><h2>${W.b.c}</h2><p class="m">You did that in ${W.b.y}.</p><p>${W.b.t}</p><div class="row"><button data-a="walx">All right</button><button class="q" data-a="wall">See the wall</button></div></section>`;
  if (W.o) {
    const w = wlOf(W.o.id),
      d = W.o.d,
      p = d.p && w.id !== "heir" && w.id !== "kid" && w.id !== "bet" ? wlMine(d) : null;
    s += `<section class="wal"><p>This one is permanent. No taking it back.</p><div class="walh">${p ? ph(p, G.u, 92) : ""}<h2>${wlTx(w.h, d)}</h2></div><p>${wlTx(w.x, d)}</p><div class="chk">${["a", "b"]
      .map((k) =>
        U.wlk === k
          ? `<div class="wlc"><b>${w[k][0]}</b><p>The wall will say: "${G.y}. ${wlTx(w[k][2], d)}"</p><div class="row"><button class="p" data-a="wald|${k}">Carve it</button><button class="q" data-a="walk|">Not yet</button></div></div>`
          : `<button data-a="walk|${k}"><b>${w[k][0]}</b><small>${wlTx(w[k][1], d)}</small></button>`,
      )
      .join("")}</div></section>`;
  }
  return s;
}
const walView = () =>
  modal(
    "<h2>The wall</h2><p>Everything here is permanent. Most of it comes back.</p>",
    `<div class="wl st">${(G.wal && G.wal.l.length ? G.wal.l : []).map((e) => `<div><b>${e.y}</b><p>${e.c}</p>${e.b ? `<p class="m">${e.by}: ${e.b}</p>` : '<p class="m">Not heard from yet.</p>'}</div>`).join("") || "<p>Nothing on it yet. Clean stone, and a chisel somebody left out on purpose.</p>"}</div>`,
  );

/* ---------- the scrapbook: big plays become newspaper photos ---------- */
// One photo: [year, week, opponent, 1 if home, kind, man, yards, quarter, clock, us, them (before the play), 1 ours, final us, final them, headline, bad weather]
const SCH = {
  run: ["{P} RUNS OUT OF FIELD", "{P} WAS LAST SEEN HEADING EAST", "NOBODY TOLD {P} TO STOP", "{P} HAS SOMEWHERE TO BE", "LOCAL MAN LATE FOR SOMETHING", "ELEVEN MEN MISS SAME BUS", "{P} FINDS THE GOOD GRASS", "TACKLING REMAINS OPTIONAL"],
  short: ["{P} INSISTS", "THREE YARDS, FOUR MEN, ONE {P}", "{P} FALLS FORWARD IN LIFE", "PILE CONTAINS TOUCHDOWN", "{P} ARRIVES, WITH FRIENDS", "SHORT TRIP, GOOD VIEW"],
  catch: ["{P} CATCHES EVERYTHING BUT A BREAK", "WHAT GOES UP COMES DOWN TO {P}", "{P} OPEN, SAYS EVERYONE", "SECONDARY STILL LOOKING FOR {P}", "{P} HAS HANDS, AND A DAY", "THEY THREW IT. HE KEPT IT.", "{P} BORROWS BALL, KEEPS IT"],
  fg: ["{P} DOES HIS ONE JOB", "SMALL MAN, LARGE MOMENT", "{P} KICKS IT WHERE IT GOES", "THE FOOT OF {P}"],
  def: ["{P} INTERCEPTS SOMEONE ELSE'S MAIL", "THAT WAS NOT FOR {P}", "{P} READS IT AND LEAVES", "WRONG MAN, RIGHT WAY"],
  ret: ["THEY KICKED IT TO {P}. WHY?", "{P} TAKES THE SCENIC ROUTE", "KICK RETURNED, NO QUESTIONS ASKED", "{P} BRINGS IT ALL THE WAY BACK"],
  bad: ["WE WOULD RATHER NOT TALK ABOUT IT", "THIS IS A PHOTO OF HIS BACK", "HE WENT THAT WAY", "DEFENSE POSES FOR PICTURE", "SOMEBODY HAD HIM, REPORTEDLY", "A LOVELY DAY, OTHERWISE"],
};
const scKind = (h) => (/^Touchdown/.test(h) ? "td" : /^Field goal/.test(h) ? "fg" : /^Kick return/.test(h) ? "ret" : /^Interception, touchdown/.test(h) ? "def" : "");
function scSee(h, s) {
  const L = G.live,
    k = scKind(h);
  if (!k || !L || G.tmp) return;
  const Q = lineup(),
    side = k === "td" || k === "fg" ? L.t.findIndex((t) => h.endsWith(" " + T[t].n) || (h.startsWith("Touchdown on") && T[t].n === s)) : L.t.findIndex((t) => T[t].n === s);
  if (side < 0) return;
  const all = Q[side].flat(),
    txt = (L.log[L.log.length - 1] || {}).t || "",
    nm = k === "td" || k === "fg" ? String(s).split(",")[0] : "",
    by = (n) => all.find((p) => sn(p.n) === n),
    p = by(nm) || all.find((p) => txt.includes(sn(p.n)) && (k !== "def" || p.p > 4)),
    yd = +(String(s).match(/(\d+) yard/) || [0, 0])[1],
    ours = side === L.u;
  if (!p) return;
  const qb = Q[side][0][0],
    ps = k === "td" && p !== qb && p.p !== 0 && !!qb && txt.includes(sn(qb.n)),
    kd = k === "td" ? (ps ? "catch" : yd > 9 ? "run" : "short") : k,
    pt = k === "fg" ? 3 : 6,
    us = L.s[L.u] - (ours ? pt : 0),
    th = L.s[1 - L.u] - (ours ? 0 : pt),
    late = L.q > 3 ? 1 - Math.min(1, L.c / 900) : 0,
    flip = ours && us <= th && us + pt >= th;
  const w = (k === "fg" ? 0 : k === "td" ? yd * 0.55 : 46) + (L.q > 3 && Math.abs(us - th) < 9 ? 12 + late * 34 : 0) + (flip ? 14 : 0) - (ours ? 0 : 26);
  (L.sc = L.sc || []).push([w, kd, { i: p.i, n: p.n, p: p.p, o: p.o, y: p.y, a: p.a, fno: pnum(p), ...(p.hs ? { hs: p.hs } : {}), ...(p.fr != null ? { fr: p.fr } : {}) }, yd, L.q, Math.round(L.c), us, th, ours ? 1 : 0]);
  if (L.sc.length > 8) L.sc.sort((a, b) => b[0] - a[0]).pop();
}
// After the game the best picture goes in the book, if it was any good. A bad day leaves a bad picture once in a while.
function scKeep() {
  const L = G.live;
  if (!L || !L.sc || G.tmp) return;
  const won = L.s[L.u] > L.s[1 - L.u],
    b = L.sc.filter((x) => (x[8] ? 1 : !won && L.s[1 - L.u] - L.s[L.u] > 16)).sort((a, b) => b[0] - a[0])[0];
  delete L.sc;
  if (!b || (b[0] < 17 && b[8]) || (!b[8] && R() < 0.5)) return;
  const [, kd, p, yd, q, c, us, th, ours] = b,
    o = L.t[1 - L.u];
  G.scr = G.scr || [];
  const x = [G.y, G.w, o, L.u === 0 && !(myGame() || {}).n ? 1 : 0, kd, p, yd, q, c, us, th, ours, L.s[L.u], L.s[1 - L.u], bgLine("sc" + (ours ? kd : "bad"), SCH[ours ? kd : "bad"], { P: sn(p.n).replace(/^\S+\s/, "").toUpperCase() }), G.u];
  G.scr.unshift(x);
  if (G.scr.length > 60) G.scr.splice(G.scr.findIndex((_, i) => i > 30) + 20, 1);
  L.sci = 1;
}
const scCap = (x) =>
  `${x[5].n}, ${x[5].p === 9 ? "kicker" : POSN[x[5].p].toLowerCase()}, ${{ run: `${x[6]} yards`, short: `from ${plural(x[6] || 1, "yard")} out`, catch: `${an(x[6])}-yard catch`, fg: `${an(x[6])}-yard field goal`, def: "an interception, all the way back", ret: "a kick, all the way back" }[x[4]]}, ${x[7] > 4 ? "overtime" : `${ordn(x[7])} quarter, ${clk(x[8])} left`}, ${x[11] ? "" : "against you, "}${x[9] === x[10] ? `tied at ${x[9]}` : x[9] > x[10] ? `ahead ${x[9]}-${x[10]}` : `behind ${x[9]}-${x[10]}`}. ${x[3] ? `${bgT(x[2])} at ${bgT(x[15])}` : `${bgT(x[15])} at ${bgT(x[2])}`}, ${x[0]}. Final: ${x[12] > x[13] ? "won" : "lost"} ${x[12]}-${x[13]}.`;
const SCP = new Map();
// The picture. The same men as on the field, from ground level, printed in one ink.
function scDraw(x) {
  const id = JSON.stringify([x[0], x[1], x[2], x[4], x[5].i, x[8]]);
  if (SCP.has(id)) return SCP.get(id);
  const W = 720, H = 500, K = ARCADE.kit,
    c0 = document.createElement("canvas");
  c0.width = W;
  c0.height = H;
  const c = c0.getContext("2d", { willReadFrequently: true });
  if (!c) return "";
  let sd = x[5].i * 31 + x[8] + x[0];
  const rnd = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647;
  const mine = x[11] ? x[15] : x[2],
    foe = x[11] ? x[2] : x[15],
    homeT = x[3] ? x[15] : x[2],
    uni = (t) => K.uni(t, t === homeT),
    A1 = uni(mine), B1 = uni(foe);
  // stands: far out of focus, darker toward the top
  let g = c.createLinearGradient(0, 0, 0, H * 0.56);
  g.addColorStop(0, "#1c1e22");
  g.addColorStop(1, "#4c4f55");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const y = rnd() * H * 0.5, r = 2.5 + rnd() * 3 + y * 0.008;
    c.fillStyle = rnd() < 0.42 ? T[homeT].c1 : ["#d9d2c4", "#8b8274", "#2a2a2e", "#b98f6b", "#f1ece0"][Math.floor(rnd() * 5)];
    c.globalAlpha = 0.28 + rnd() * 0.4;
    c.beginPath();
    c.arc(rnd() * W, y, r, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  // the wall and the men along the sideline
  c.fillStyle = "#23262b";
  c.fillRect(0, H * 0.49, W, H * 0.07);
  for (let i = 0; i < 17; i++) K.man(c, 20 + i * 43 + rnd() * 16, H * 0.585, 62 + rnd() * 10, { k: i % 7 ? B1 : A1, n: 10 + Math.floor(rnd() * 80), sk: K.SK[Math.floor(rnd() * 6)], p: "stand", ns: 1 });
  // grass
  g = c.createLinearGradient(0, H * 0.56, 0, H);
  g.addColorStop(0, "#7d9a63");
  g.addColorStop(1, "#4d6b3c");
  c.fillStyle = g;
  c.fillRect(0, H * 0.57, W, H * 0.43);
  c.strokeStyle = "#f4f1e6";
  for (let i = -3; i < 6; i++) {
    const a = W * 0.5 + (i - 1 + rnd() * 0.02) * 150;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(a + (a - W / 2) * 0.1, H * 0.575);
    c.lineTo(a + (a - W / 2) * 1.6, H);
    c.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const y = H * (0.58 + rnd() * 0.42);
    c.strokeStyle = rnd() < 0.5 ? "#36502a" : "#9ab57c";
    c.globalAlpha = 0.35;
    c.lineWidth = 1.4;
    const a = rnd() * W;
    c.beginPath();
    c.moveTo(a, y);
    c.lineTo(a + rnd() * 4 - 2, y - 4 - (y / H) * 6);
    c.stroke();
  }
  c.globalAlpha = 1;
  // everybody behind him goes a little soft
  const soft = (f) => {
    c.filter = "blur(2.2px)";
    f();
    c.filter = "none";
  };
  soft(() => c.drawImage(c0, 0, 0));
  const man = (X, Y, h, k, o) => K.man(c, X, Y, h, { k, n: 20 + Math.floor(rnd() * 70), sk: K.SK[Math.floor(rnd() * 6)], ...o }),
    p = x[5],
    st = { n: p.fno || 7, sk: K.skin(p, p.i), bd: p.p === 4 || p.p === 5 ? 1 : p.p === 1 || p.p === 6 ? 0.45 : 0.15 },
    f = x[4],
    b = x[11] ? {} : { b: 1 },
    r0 = rnd() < 0.5 ? 1 : -1;
  if (f === "run" || f === "def" || f === "ret") {
    man(W / 2 - r0 * 235, H * 0.79, 205, B1, { p: "reach", a: 1.1, lean: r0 * 0.16, ...b });
    man(W / 2 + r0 * 245, H * 0.72, 150, B1, { p: "run", a: 2.4, ...b });
    if (f !== "run" || x[6] > 40) man(W / 2 - r0 * 90, H * 0.71, 140, B1, { p: "down", d: r0 });
    if (f === "ret") man(W / 2 + r0 * 140, H * 0.69, 125, A1, { p: "block" });
    man(W / 2 + r0 * 42, H * 0.95, 372, A1, { p: "carry", a: 0.95 + rnd() * 0.5, lean: r0 * 0.07, ball: 1, ...st, ...b });
  } else if (f === "catch") {
    man(W / 2 + r0 * 150, H * 0.93, 320, B1, { p: "reach", a: 1, lean: -r0 * 0.12 });
    man(W / 2 - r0 * 280, H * 0.73, 150, B1, { p: "run", a: 2 });
    man(W / 2 - r0 * 52, H * 0.95, 362, A1, { p: "carry", a: 1.25, up: 9, lean: -r0 * 0.1, ball: 1, ...st, ...b });
  } else if (f === "short") {
    man(W / 2 - 210, H * 0.8, 215, A1, { p: "block", bd: 1 });
    man(W / 2 + 215, H * 0.81, 220, B1, { p: "block", bd: 1 });
    man(W / 2 + r0 * 105, H * 0.86, 210, B1, { p: "down", d: r0 });
    man(W / 2 - r0 * 118, H * 0.88, 268, B1, { p: "reach", lean: r0 * 0.2, bd: 0.8 });
    man(W / 2, H * 0.95, 352, A1, { p: "carry", a: 1.5, lean: r0 * 0.16, ball: 1, ...st, ...b });
  } else {
    c.strokeStyle = "#f2efe4";
    c.lineCap = "round";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(W * 0.72, H * 0.02);
    c.lineTo(W * 0.72, H * 0.4);
    c.lineTo(W * 0.92, H * 0.4);
    c.lineTo(W * 0.92, H * 0.02);
    c.moveTo(W * 0.82, H * 0.4);
    c.lineTo(W * 0.82, H * 0.6);
    c.stroke();
    c.fillStyle = "#6d3f22";
    c.beginPath();
    c.ellipse(W * 0.8, H * 0.17, 13, 8, 0.7, 0, 7);
    c.fill();
    man(W * 0.6, H * 0.74, 165, B1, { p: "cheer", b: 1 });
    man(W * 0.16, H * 0.82, 220, A1, { p: "block", b: 1, bd: 1 });
    man(W * 0.4, H * 0.95, 350, A1, { p: "kick", lean: -0.05, ...st });
  }
  // one ink on newsprint: gray, a hard curve, grain, and a fine dot
  const im = c.getImageData(0, 0, W, H),
    d = im.data;
  for (let y = 0, i = 0; y < H; y++)
    for (let a = 0; a < W; a++, i += 4) {
      let v = (d[i] * 0.34 + d[i + 1] * 0.52 + d[i + 2] * 0.14) / 255;
      const e = Math.hypot((a / W - 0.5) * 1.15, y / H - 0.52);
      v = v * v * (3 - 2 * v) * 0.62 + v * 0.38;
      v *= 1.08 - e * e * 0.95;
      v += (rnd() - 0.5) * 0.1 + Math.sin((a + y) * 1.05) * Math.sin((a - y) * 1.05) * 0.055;
      v = Math.max(0, Math.min(1, v));
      d[i] = 26 + v * 212;
      d[i + 1] = 23 + v * 206;
      d[i + 2] = 20 + v * 188;
    }
  c.putImageData(im, 0, 0);
  const u = c0.toDataURL("image/jpeg", 0.84);
  if (SCP.size > 40) SCP.delete(SCP.keys().next().value);
  SCP.set(id, u);
  return u;
}
const scPic = (x, i) => `<figure class="scr"><p class="schd">${x[14]}</p><img data-sci="${i}" width="720" height="500" alt="Newspaper photo. ${scCap(x).replace(/"/g, "")}"><figcaption>${scCap(x)}</figcaption></figure>`;
// pictures are drawn once they are on the page, one at a time
function scFill() {
  const e = document.querySelector("img[data-sci]");
  if (!e || !G || !G.scr) return;
  const x = G.scr[+e.dataset.sci];
  e.removeAttribute("data-sci");
  if (x)
    try {
      e.src = scDraw(x);
    } catch (q) {
      e.remove();
    }
  if (document.querySelector("img[data-sci]")) setTimeout(scFill, 16);
}
const scPost = () => (G.live && G.live.sci && G.scr && G.scr[0] ? `<section class="scw"><h2>One for the scrapbook</h2>${scPic(G.scr[0], 0)}</section>` : "");
const scView = (n = 6) =>
  modal(
    "<h2>The scrapbook</h2><p>The pictures the paper ran. Press and hold one to save it.</p>",
    `<div class="scl">${(G.scr || []).slice(0, n).map(scPic).join("") || "<p>Empty so far. Do something worth printing.</p>"}</div>${(G.scr || []).length > n ? `<div class="row"><button data-a="scrap|${n + 6}">Older pictures</button></div>` : ""}`,
  );
// the three books, on the Program page
const bgShelf = () =>
  `<section class="card"><header><h2>Your history here</h2></header><div class="bd shelf">${G.nem ? `<button data-a="nemf"><b>${G.nem.k.n}</b><span>${G.nem.w}-${G.nem.l} against your nemesis</span></button>` : ""}<button data-a="wall"><b>The wall</b><span>${plural(G.wal ? G.wal.l.length : 0, "choice")} you cannot take back</span></button><button data-a="scrap"><b>The scrapbook</b><span>${plural((G.scr || []).length, "picture")}</span></button></div></section>`;

/* ---------- the crowd ---------- */
// Thousands of people made of single voices added together. It follows the game: loud on their third down, a groan
// when you lose yards at home, near silence when you score on the road, and thinner every minute of a blowout.
let CW = null,
  cwK = "",
  cwT = 0,
  cwL = "",
  cwN = -1;
const cwOn = () => !!(G && G.ar_snd && typeof AudioContext !== "undefined");
// A crowd is people. Each buffer is a hundred and some single voices, every one with its own pitch, size of mouth and moment.
const CWV = { a: [780, 1220, 2550], o: [520, 880, 2450], u: [340, 760, 2300], e: [560, 1750, 2500], y: [330, 2100, 2800] };
// kind: murmur (talk), cheer (a rising yeah), groan (a falling oh), boo
function cwVoices(sr, kind, secs, n, into) {
  const N = Math.floor(sr * secs),
    out = into || new Float32Array(N),
    rn = Math.random;
  for (let v = 0; v < n; v++) {
    const hi = rn() < 0.4,
      base = (hi ? 195 : 112) * (0.85 + rn() * 0.45) * (kind === "cheer" ? 1.5 : 1),
      size = (hi ? 1.14 : 0.98) * (0.94 + rn() * 0.12),
      far = 0.25 + rn() * rn() * 1.6,
      word = kind === "murmur" ? 0.12 + rn() * 0.2 : kind === "cheer" ? 0.7 + rn() * 1.8 : 0.9 + rn() * 1.2,
      len = Math.floor(sr * word),
      st0 = kind === "groan" ? rn() * 0.35 : kind === "murmur" || kind === "boo" ? rn() * secs : rn() * rn() * (secs - 1),
      k = { murmur: "aoeuy"[Math.floor(rn() * 5)], cheer: "yaaea"[Math.floor(rn() * 5)], groan: "oao"[Math.floor(rn() * 3)], boo: "u" }[kind],
      k2 = kind === "murmur" ? "aoeuy"[Math.floor(rn() * 5)] : kind === "cheer" ? "a" : kind === "groan" ? "o" : "u",
      vib = 4.5 + rn() * 2,
      st = [0, 0, 0, 0, 0, 0];
    let ph = rn(), c = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < len; i++) {
      const x = i / len;
      if (i % 64 === 0)
        for (let f = 0; f < 3; f++) {
          const fr = (CWV[k][f] + (CWV[k2][f] - CWV[k][f]) * Math.min(1, x * 2.5)) * size,
            r = Math.exp((-Math.PI * (70 + f * 45)) / sr);
          c[f * 2] = 2 * r * Math.cos((2 * Math.PI * Math.min(fr, sr * 0.45)) / sr);
          c[f * 2 + 1] = r * r;
        }
      const g = kind === "cheer" ? 0.85 + 0.5 * Math.sin(Math.PI * Math.min(1, x * 1.25)) : kind === "groan" ? 1.25 - 0.55 * x : kind === "boo" ? 1.04 - 0.1 * x : 1.1 - 0.2 * x;
      ph += (base * g * (1 + 0.018 * Math.sin((2 * Math.PI * vib * i) / sr))) / sr;
      ph -= Math.floor(ph);
      // a rough throat: a soft pulse and some breath
      let q = (ph < 0.55 ? ph / 0.55 : (1 - ph) / 0.45) * 2 - 1;
      q = q * q * q + (rn() - 0.5) * (kind === "cheer" ? 0.5 : 0.25);
      let y = 0;
      for (let f = 0; f < 3; f++) {
        const z = q * (1 - c[f * 2 + 1]) + c[f * 2] * st[f * 2] - c[f * 2 + 1] * st[f * 2 + 1];
        st[f * 2 + 1] = st[f * 2];
        st[f * 2] = z;
        y += z * [1, 0.75, 0.3][f];
      }
      const e = Math.min(1, x / (kind === "murmur" ? 0.15 : 0.1)) * Math.min(1, (1 - x) / 0.35);
      out[(Math.floor(st0 * sr) + i) % N] += y * e * far;
    }
  }
  return out;
}
const cwNorm = (d) => {
  let m = 0;
  for (const x of d) m = Math.max(m, Math.abs(x));
  return d.map((x) => (x * 0.9) / (m || 1));
};
function cwBuild(ac) {
  const out = ac.createGain(),
    bed = ac.createGain(),
    comp = ac.createDynamicsCompressor(),
    air = ac.createConvolver(),
    wet = ac.createGain(),
    sr = 22050,
    // the bowl: two seconds of open-air echo
    ir = ac.createBuffer(2, Math.floor(ac.sampleRate * 1.7), ac.sampleRate),
    lib = {};
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      lp += (Math.random() * 2 - 1 - lp) * 0.35;
      d[i] = lp * Math.pow(1 - i / d.length, 2.6);
    }
  }
  air.buffer = ir;
  wet.gain.value = 0.55;
  out.gain.value = 0.78;
  comp.threshold.value = -9;
  comp.ratio.value = 6;
  out.connect(comp);
  out.connect(air).connect(wet).connect(comp);
  comp.connect(ac.destination);
  bed.gain.value = 0;
  bed.connect(out);
  const live = !(typeof OfflineAudioContext !== "undefined" && ac instanceof OfflineAudioContext),
    put = (k, d) => {
      const b = lib[k] || ac.createBuffer(1, d.length, sr);
      b.copyToChannel(cwNorm(d), 0);
      return (lib[k] = b);
    };
  const nz = (lib.nz = ac.createBuffer(1, sr * 2, sr)).getChannelData(0);
  for (let i = 0; i < nz.length; i++) nz[i] = Math.random() * 2 - 1;
  const me = { ac, out, bed, lib, v: 0 };
  // talk, twice, at different speeds and on different sides, so it never lines up with itself
  lib.murmur = ac.createBuffer(1, sr * 5, sr);
  const talk = () => [[0.93, -0.6, 0], [1.06, 0.6, 1.9], [0.8, 0, 3.1]].forEach(([r, pan, at]) => {
    const s = ac.createBufferSource(),
      p = ac.createStereoPanner(),
      g = ac.createGain(),
      l = ac.createOscillator(),
      a = ac.createGain();
    s.buffer = lib.murmur;
    s.loop = true;
    s.playbackRate.value = r;
    p.pan.value = pan;
    g.gain.value = 0.5;
    l.frequency.value = 0.09 + Math.random() * 0.1;
    a.gain.value = 0.14;
    l.connect(a).connect(g.gain);
    l.start();
    s.connect(g).connect(p).connect(bed);
    s.start(0, at);
  });
  // a few voices at a time, so the game never stutters while people take their seats
  const todo = [["murmur", 5, 420, 12], ["cheer", 4, 170, 2], ["groan", 2.6, 100, 2], ["boo", 3.4, 100, 2]].map((x) => [...x, new Float32Array(Math.floor(sr * x[1]))]);
  const step = () => {
    const x = todo[0];
    if (!x) return;
    cwVoices(sr, x[0], x[1], x[3], x[4]);
    x[2] -= x[3];
    if (x[2] <= 0) {
      put(x[0], x[4]);
      if (x[0] === "murmur" && live) me.talk();
      todo.shift();
    }
    if (live) setTimeout(step, 30);
    else step();
  };
  me.talk = talk;
  step();
  if (!live) talk();
  return me;
}
const cwTo = (p, v, s) => {
  const t = CW.ac.currentTime;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(v, t, s);
};
function cwStart() {
  if (!CW) {
    const AC = new AudioContext();
    CW = cwBuild(AC);
  }
  if (CW.ac.state === "suspended") CW.ac.resume().catch(() => {});
}
// where the noise settles, 0 to 1
function cwBed(v, s = 0.7) {
  if (!CW) return;
  CW.v = v;
  cwTo(CW.bed.gain, v * 0.8, s);
}
// one reaction over the bed. k: roar, groan, boo, hush; v 0 to 1 how many people are doing it
function cwHit(k, v) {
  if (!CW) return;
  const a = CW,
    t = a.ac.currentTime,
    b = a.v * 0.8,
    env = (L) => {
      const p = a.bed.gain;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      L.forEach(([x, d]) => p.linearRampToValueAtTime(x, t + d));
    },
    play = (n, amp, rate, at, pan, hold) => {
      if (!a.lib[n]) return;
      const s = a.ac.createBufferSource(),
        g = a.ac.createGain(),
        p = a.ac.createStereoPanner();
      s.buffer = a.lib[n];
      s.playbackRate.value = rate;
      p.pan.value = pan;
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(amp, t + at + 0.09);
      g.gain.setValueAtTime(amp, t + at + hold * 0.45);
      g.gain.linearRampToValueAtTime(0, t + at + hold);
      s.connect(g).connect(p).connect(a.out);
      s.start(t + at);
      s.stop(t + at + hold + 0.05);
    };
  if (k === "roar") {
    play("cheer", 0.95 * v, 1, 0, -0.45, 3.9);
    play("cheer", 0.95 * v, 0.88, 0.12, 0.45, 4.4);
    play("cheer", 0.6 * v, 1.12, 1.5, 0, 3.4);
    env([[Math.min(1.1, b + 0.5), 0.3], [b + 0.25, 3], [b, 6]]);
  } else if (k === "groan") {
    play("groan", 0.9 * v, 1, 0, -0.35, 2.5);
    play("groan", 0.8 * v, 0.9, 0.07, 0.4, 2.7);
    env([[b * 0.25, 1.4], [b * 0.35, 2.6], [b, 6]]);
  } else if (k === "boo") {
    play("boo", 0.8 * v, 1, 0, -0.4, 3.3);
    play("boo", 0.8 * v, 0.93, 0.2, 0.4, 3.5);
  } else if (k === "hush") env([[0.03, 0.4], [0.03, 3], [b, 7]]);
}
// Stomp, stomp, clap. Only a full house bothers.
function cwStomp(v) {
  if (!CW) return;
  const a = CW,
    t0 = a.ac.currentTime + 0.1;
  for (let r = 0; r < 4; r++)
    [0, 0.34, 0.68].forEach((d, i) => {
      const s = a.ac.createBufferSource(),
        f = a.ac.createBiquadFilter(),
        g = a.ac.createGain(),
        t = t0 + r * 1.36 + d;
      s.buffer = a.lib.nz;
      f.type = i < 2 ? "lowpass" : "bandpass";
      f.frequency.value = i < 2 ? 130 : 1500;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime((i < 2 ? 1.5 : 0.5) * v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + (i < 2 ? 0.2 : 0.13));
      s.connect(f).connect(g).connect(a.out);
      s.start(t, (r + i) * 0.3);
      s.stop(t + 0.25);
    });
}
const CWX = {
  leave: ["The upper deck is leaving. It is orderly, and that hurts more.", "Somebody in row twelve is doing a crossword. It is a hard one.", "The parking lot is winning.", "You can hear one man. He is asking for his hat back.", "A family of five has stood up at the same time. They are not cheering."],
  empty: ["You can hear the hot dog man. He sounds sorry.", "The band is playing to the other band.", "There are more birds than people in the north stands, and the birds look disappointed."],
  third: ["Nobody can hear anything. A baby is asleep in all of it.", "The press box is shaking. Somebody's soup is moving.", "They have their keys out. It is a lot of keys."],
  hush: ["It got so quiet that you heard your own headset.", "Sixty thousand people just remembered they have work on Monday.", "Someone dropped a nacho. Everybody heard it."],
  roar: ["Strangers are hugging. One of them is a police officer.", "A man has thrown his own shoe.", "The student section is no longer in order of height."],
  boo: ["They are booing. One lady is booing in harmony.", "That is a lot of booing for people who parked for free."],
  tense: ["Nobody is sitting. Nobody is breathing, much.", "An entire section is holding hands. Not all of them know each other."],
};
function cwRead() {
  const L = G && G.live;
  if (!L || U.v !== "game" || L.pre) return { v: L && L.pre && U.v === "game" ? 0.3 : 0, s: "" };
  const home = 0,
    gap = L.s[home] - L.s[1],
    ln = L.log[L.log.length - 1] || {},
    left = (4 - Math.min(4, L.q)) * 900 + (L.q > 4 ? 0 : L.c),
    lost = gap < -16 && L.q > 2 ? cl((-gap - 16) / 26 + (1 - left / 1800) * 0.7, 0.15, 0.95) : 0,
    late = L.q > 3 && left < 420 && Math.abs(gap) < 9,
    third = L.p === 1 && L.dn === 3 && !L.k2 && L.ko == null && !lost;
  if (L.over) return { v: gap > 0 ? 0.8 : 0.12, s: gap > 0 ? "roar" : "empty", ln };
  let v = 0.36 + cl(gap, -20, 20) * 0.004 + (late ? 0.2 : 0) + (third ? 0.34 : 0);
  if (L.p === 0 && L.dn === 3) v -= 0.1; // the home crowd hushes for its own quarterback
  return { v: cl(v * (1 - lost), 0.03, 1), s: lost > 0.65 ? "empty" : lost > 0.25 ? "leave" : late ? "tense" : third ? "third" : "", ln, third };
}
// Called after every draw of the game screen.
function cwTick() {
  const L = G && G.live,
    game = !!L && U.v === "game";
  if (!game) {
    if (CW && CW.v) cwBed(0, 0.5);
    cwN = -1;
    cwK = cwL = "";
    return;
  }
  const r = cwRead(),
    b = L.bn && L.ln - L.bn.n <= 1 && L.bn.n !== cwN ? L.bn : null;
  let hit = "";
  if (b) {
    cwN = L.bn.n;
    const ht = T[L.t[0]].n,
      at = T[L.t[1]].n,
      who = b.k === "s" || b.k === "t" || b.k === "g" ? ((b.h + " " + b.s).includes(at) && !((b.h + " " + b.s).includes(ht) && ht.length > at.length) ? 1 : 0) : -1;
    if (b.k === "s") hit = who === 0 ? "roar" : "hush";
    else if (b.k === "t") hit = /No good/.test(b.h) ? (L.p === 0 ? "roar" : "groan") : who === 0 ? "roar" : "groan";
  }
  if (r.s === "leave" && L.p === 0 && L.dn > 3) hit = hit || "boo";
  // one line about them when their mood changes, not on every snap
  const k = hit === "roar" || hit === "hush" || hit === "boo" ? hit : r.s;
  if (k !== cwK) {
    cwK = k;
    if (k && CWX[k] && (hit || L.ln - cwT > 9 || cwT > L.ln)) {
      cwL = bgLine("cw" + k, CWX[k]);
      cwT = L.ln;
    } else if (!k) cwL = "";
  }
  const e = document.querySelector(".game .bc > p");
  if (e && cwL && !document.querySelector(".cwl")) e.insertAdjacentHTML("beforeend", `<span class="cwl">${cwL}</span>`);
  if (!cwOn()) {
    if (CW && CW.v) cwBed(0, 0.1);
    return;
  }
  try {
    cwStart();
    const n = cl(r.v / 0.5, 0.25, 1);
    if (!hit) cwBed(r.v, r.third ? 1.4 : 0.8);
    else {
      CW.v = r.v;
      cwHit(hit, n);
    }
    if (r.third && r.v > 0.6 && !hit && cwT !== -L.ln && R() < 0.4) cwStomp(0.7);
  } catch (e) {
    CW = null;
  }
}
document.addEventListener("visibilitychange", () => {
  if (CW) document.hidden ? CW.ac.suspend() : cwOn() && U.v === "game" && CW.ac.resume();
});

/* ---------- just play a Saturday ---------- */
// One fourth quarter, no career, nothing saved. G.tmp marks it, and doSave() leaves it alone.
function satPick() {
  const ok = (i) => T[i].p >= 70 && !blz(i),
    L = T.map((t, i) => i).filter((i) => ok(i) && (rivMap[i] || []).some(ok)),
    u = pick(L.filter((i) => !U.sat || i !== U.sat.u)),
    d = pick([1, 2, 3, 4, 4, 5, 6]);
  return { u, o: pick(rivMap[u].filter(ok)), h: R() < 0.5 ? 1 : 0, d, c: ri(24, 38) * 5, y: ri(22, 38), s: pick([13, 17, 20, 21, 24]) };
}
function satTx(z) {
  return `${T[z.u].n} ${z.h ? "against" : "at"} ${T[z.o].n}. Fourth quarter, down ${z.d}, ${clk(z.c)} left, ball on your own ${z.y}.`;
}
function satHome() {
  if (!U.sat) U.sat = satPick();
  return `<section class="sat"><div><h2>Just play a Saturday</h2><p>${satTx(U.sat)}</p></div><div class="row"><button class="gold" data-a="sat">Go win it</button><button class="q" data-a="sato">Different game</button></div></section>`;
}
function satGo() {
  const z = U.sat || (U.sat = satPick());
  U.wz = null;
  U.slot = -1;
  newGame({ team: z.u, coach: "Coach", rules: { nil: 1, portal: 1, re: 0, diff: 1 }, back: {}, mentor: 0 });
  Object.assign(G, { tmp: 1, ev: null, nem: null, wal: null, ar_on: 1, ar_m: 1, ar_snd: 1, big: 0, gd_tip: 0 });
  if (G.ph !== "season") startSeason();
  G.ev = null;
  G.s[G.w] = G.s[G.w].filter((g) => ![g.h, g.a].some((t) => t === z.u || t === z.o));
  G.s[G.w].push({ h: z.h ? z.u : z.o, a: z.h ? z.o : z.u, k: "n" });
  RC = {};
  U.run = 0;
  U.pc = "one";
  gdPre();
  startGame();
  usePlan();
  kickoff();
  const L = G.live,
    u = L.u,
    s = [0, 0],
    q = [[0, 0], [0, 0], [0, 0], [0, 0]];
  s[u] = z.s;
  s[1 - u] = z.s + z.d;
  [0, 1].forEach((i) => {
    let v = s[i];
    for (let k = 0; v > 0; k = (k + 1) % 3) {
      const n = v === 3 || v === 6 ? 3 : Math.min(v, v % 7 === 0 || v > 9 ? 7 : 3);
      q[k][i] += n;
      v -= n;
    }
  });
  Object.assign(L, { s, qs: q, q: 4, c: z.c, p: u, y: z.y, dn: 1, ds: 10, ko: null, k2: 0, log: [], ln: 0 });
  delete L.bn;
  LU = null;
  say(`${T[z.u].n} ball on its own ${z.y}, ${clk(z.c)} left. Everybody in the building is standing.`, "q");
  newDrive();
  L.w = [wpNow()];
  L.lw = 0;
  U.v = "game";
  render(1);
}
function satEnd() {
  const z = U.sat,
    L = G && G.live,
    w = L && L.over && L.s[L.u] > L.s[1 - L.u],
    t = z.u,
    tie = L && L.over ? `${L.s[L.u]}-${L.s[1 - L.u]}` : "";
  G = null;
  U.sat = null;
  U.sat = satPick();
  U.v = "home";
  U.slot = 0;
  render(1);
  if (!tie) return;
  modal(
    `<h2>${w ? `You won it, ${tie}` : `You lost it, ${tie}`}</h2><p>${w ? `That was one Saturday. ${T[t].n} would like you to do it twelve more times, and also recruit, and also find the mascot's head.` : `That was one Saturday. ${T[t].n} has fired people for less, and hired people for less.`}</p>`,
    `<div class="row"><button class="p" data-a="satj|${t}">Take the ${T[t].n} job</button><button data-a="sat">Another Saturday</button><button class="q" data-a="x">Back to the start</button></div>`,
    t,
  );
}

/* ---------- hooks ---------- */
const bgSS = startSeason;
startSeason = function () {
  const r = bgSS();
  if (G.tmp) return r;
  nemSeason();
  const W = G.wal;
  if (W && W.nt === G.y) {
    const g = G.s.flat().filter((x) => x.h === G.u && !x.n).sort((a, b) => G.t[b.a].p - G.t[a.a].p)[0];
    if (g) g.n = 1;
    delete W.nt;
  }
  if (W && W.hold != null && G.co[W.hold]) G.co[W.hold].hold = G.y;
  RC = {};
  return r;
};
const bgAdv = advance;
advance = function () {
  const r = bgAdv();
  if (r || !G || G.tmp) return r;
  if (!G.nem && G.ph === "season") nemSeason();
  nemWeek();
  walWeek();
  if (G.ph === "off" && G.wal && G.wal.hold != null && G.co[G.wal.hold]) G.co[G.wal.hold].hold = G.y;
  return r;
};
const bgUR = userResult;
userResult = function (g, won, m, o) {
  const r = bgUR(g, won, m, o);
  if (G.nem && !G.tmp && o === nemT()) nemResult(g, won, m);
  return r;
};
const bgMk = mkLive;
mkLive = function (g) {
  const L = bgMk(g),
    N = G.nem,
    add = (i, v) => {
      L.ob[i] += v;
      L.db[i] += v;
    };
  if (N && N.s && N.s[0] === G.y && nemT() === L.t[1 - L.u]) add(1 - L.u, NEMS[N.s[1]][2] > 0 ? 1.5 : NEMS[N.s[1]][2] < 0 ? -1 : 0);
  if (G.wal && G.wal.tp === bgWk()) add(L.u, 3);
  return L;
};
const bgBn = banner;
banner = function (h, k, s) {
  bgBn(h, k, s);
  try {
    scSee(h, s || "");
  } catch (e) {}
};
const bgOver = over;
over = function () {
  const r = bgOver();
  try {
    scKeep();
  } catch (e) {}
  return r;
};
const bgNS = nextStage;
nextStage = function () {
  if (!G.tmp && G.rec) nemTally();
  return bgNS();
};
const bgTJ = takeJob;
takeJob = function (k) {
  const t = nemT(),
    r = bgTJ(k);
  if (G.nem && t >= 0 && G.u === t) nemSay(bgLine("ny", NEMQ.yours, nemD()));
  return r;
};
const bgDraw = draw;
draw = function (top) {
  bgDraw(top);
  cwTick();
  scFill();
};
// a free Saturday has no campus to go back to
["adv", "done", "go", "exit"].forEach((k) => {
  const f = A[k];
  A[k] = (...a) => (G && G.tmp ? satEnd() : f(...a));
});
Object.assign(A, {
  nems(i) {
    const N = G.nem,
      x = NEMS[+i];
    if (!N || !x || !nemG() || (N.s && N.s[0] === G.y)) return;
    if (x[6] && G.cash < -x[6]) return toast("You cannot afford the doughnuts.");
    N.s = [G.y, +i];
    N.sd = nemOpts();
    N.m = cl(N.m + (x[2] > 0 ? 1 : x[2] < 0 ? -1 : 0), -3, 3);
    bump({ fans: x[3], room: x[4] });
    if (x[6]) bgPay(x[6]);
    if (x[7]) {
      G.xp += x[7];
      lvl();
    }
    render();
    save();
  },
  nemf: () => nemFile(),
  nemr() {
    if (G.nem && G.nem.r != null) recruitM(G.nem.r);
  },
  wall: () => walView(),
  walk(k) {
    U.wlk = k;
    render();
  },
  wald(k) {
    U.wlk = "";
    if (G.wal && G.wal.o && /^[ab]$/.test(k)) {
      walDo(k);
      toast("Carved.");
    }
    render();
    save();
  },
  walx() {
    if (G.wal) delete G.wal.b;
    render();
    save();
  },
  scrap(n) {
    scView(+n || 6);
    scFill();
  },
  sat() {
    A.x();
    satGo();
  },
  sato() {
    U.sat = satPick();
    render();
  },
  satj(t) {
    A.x();
    const m = mts(),
      i = [0, 1, 2].find((i) => !m[i] && !cloudM[i]);
    if (i == null) return toast("All three offices are full. Erase one first.");
    A.new(i);
    A.wt(t);
  },
});
if (!G) render();
