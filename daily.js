// The Campus Daily is run by students who have never been told no. Headlines, who gets the blame, corrections, letters, classifieds, the blotter.
// Saved with the game being played: G.live.dy. Used lines go in G.bgl like the rest, so nothing comes back until its list runs out.
// {P} full name, {p} last name, {q} our quarterback, {k} our kicker, {o} them, {u} us, {c} you, {s} the score, {n} the margin, {g} a big man on our line
const DLY = {
  // losses: how the player explains it
  blame: [
    `{P} blamed Saturday's loss on his ex. "She knows what she did," he said. Reached for comment, she said she was at a wedding in Ohio and did not know there was a game.`,
    `{p} says his ex was sitting on the 40 in somebody else's jersey. "I looked over once," he said. The film shows 31 times.`,
    `{P} told reporters his ex put "a real curse" on the team. She confirmed it. "It was for the whole month," she said. "You have three weeks left."`,
    `Asked what went wrong, {p} said, "Mercury." Asked which Mercury, he said there was more than one and that this was the problem.`,
    `{P} blames the hotel breakfast. "Those were not eggs," he said. The hotel has confirmed that they were not eggs.`,
    `{p} said he played the whole game with a song stuck in his head. He would not say which song. A teammate said it was the one from the mattress commercial.`,
    `{P} pointed to the sun. It was pointed out that the sun was behind him. "Exactly," he said. "Sneaking."`,
    `According to {p}, a pigeon made eye contact with him before kickoff. "I was never right after that," he said. The pigeon was unavailable.`,
    `{P} blamed his roommate, who ate his leftover wings on Friday night. "They were labeled," he said, and had to stop for a moment.`,
    `{p} said the loss was his mother's fault for not calling. His mother says she called four times. He would like that taken out of the story.`,
    `{P} blames his haircut. "I sat down and said a little off the top," he said, removing his hat. The room was quiet for some time.`,
    `{p} says he got a text from his ex at halftime. It said "good luck." "What does that MEAN," he asked this reporter, twice.`,
    `{P} put the loss on a horoscope that told him to "let others lead." He let them lead by {n}.`,
    `{p} blamed the new cleats, then the old cleats, then a man named Terrence. Nobody on either sideline is named Terrence.`,
    `"We beat ourselves," said {P}. A review of the scoreboard shows that {o} also helped.`,
    `{P} says he was thinking about his ex's dog the entire second half. "I raised that dog," he said. "He does not even know the score."`,
    `{p} said the crowd was too loud, the ball was too oval and the grass was "giving him a look."`,
    `{P} has blamed a group chat. He was removed from it at 11:40 a.m. Saturday and has asked us to print that he wants back in.`,
    `"I left my good socks in my girlfriend's car," said {p}. "She is not my girlfriend now. So those are just gone."`,
    `{P} said the other team "had the plays written down," and asked whether that was allowed.`,
    `{p} blamed the tuba. "It gets in your chest," he said. The tuba section has hired a lawyer, who is also a tuba.`,
    `{P} said he had a bad feeling when his lucky towel came out of the wash pink. He then blamed his ex, who has not had access to the towel since June.`,
    `Asked about the final drive, {p} talked for six minutes about a smoothie. By the end, two reporters were crying.`,
    `{P} blames parking. He circled the lot for 50 minutes and played the first quarter with his hazards on.`,
    `"The wind," said {p}. The game had no wind. "Right," he said. "And I had prepared for wind."`,
    `{P} said {o} "wanted it more." He was asked what he wanted. "Honestly? Soup."`,
    `{p} says his ex told {o} the signals. She was a chemistry major and does not know the signals. She did send them a fruit basket.`,
    `{P} believes the game turned when a kid in row two booed him. "He was about six," said {p}. "He was right, but he was about six."`,
    `{p} blamed the horoscope, the turf, daylight saving and, briefly, himself. He then took back the last one.`,
    `{P} says a man at the hotel told him "you will lose today" and got off on the ninth floor. The hotel has six floors.`,
    `"I do not want to make excuses," said {P}, unfolding a sheet of paper. There were fourteen. Number nine was his ex. So were ten through twelve.`,
    `{p} said he had been told the game was Sunday. He was in uniform. He was on the field. He stands by it.`,
    `{P} blames his fantasy team, which won. "I used it all up," he said.`,
    `{p} said he was distracted by a really good cloud.`,
    `{P} asked that the blame be spread evenly. He had made a chart. His own slice was the color of the paper.`,
    `{p} says his girlfriend broke up with him in the tunnel. She says it was a break. The two of them were still working on the wording when {o} scored.`,
  ],
  qb: [
    `{P} explained the overthrows by saying he had been picturing his ex in the end zone. The underthrows, he said, were also her.`,
    `Quarterback {P} said he saw the open man every time. "I just did not trust him," he said. "He still owes me 40 dollars."`,
    `{P} says he could not hear the plays. His helmet radio was picking up a call-in show about gutters. "I learned a lot," he said.`,
    `Asked to explain the pass into triple coverage, {P} said, "I believed in it." Asked if he still did, he looked out of the window.`,
    `{P} blamed his throwing hand, which he says slept wrong.`,
  ],
  kick: [
    `The kicker, {P}, was not asked a question. He answered anyway. "Everyone always looks at me," he said. Everyone was then looking at him.`,
    `Kicker {P} has blamed the goalposts for "standing like that."`,
    `Kicker {P} spent the postgame explaining the laces to a vending machine.`,
  ],
  // wins: who gets the credit
  credit: [
    `{P} thanked his ex for the win. "Every hit, I thought of her new boyfriend," he said. "He is a very nice guy. That is what makes it so hard."`,
    `{P} dedicated the game to his ex. "She said I would never amount to anything," he said. She said that what she had told him was that he would never clean the microwave. He has not.`,
    `{p} credits a gas station burrito he describes as "a gamble." He had another one after. That one was a loss.`,
    `Asked about his preparation, {P} said he had slept eleven hours and only woke up for the second quarter.`,
    `{P} says he played angry because somebody took his parking spot. It was his own car. He had forgotten.`,
    `"I told my grandmother I would win it for her," said {P}. She had {o} and the points.`,
    `{p} said he owes it all to a candle. He would not say more about the candle. The athletic department has asked to see the candle.`,
    `{P} gave the game ball to his ex's father, who is, he said, "still my guy."`,
    `{p} says the difference was belief. Also, {o} dropped four passes. "But they dropped them because of the belief," he said.`,
    `{P} finally got a text back. "That is the real win," he said, holding up the phone. It said "who is this."`,
    `After the game {p} proposed to his girlfriend at midfield. She said they would talk about it in the car.`,
    `{P} was asked how it felt. He made a noise. The noise ran for nine seconds and will be the headline in Spanish.`,
    `{p} says he has worn the same undershirt for every win. His teammates have asked, respectfully, for one loss.`,
    `"I knew we would win when their bus got lost," said {P}. He would not say how he knew that the bus had got lost.`,
    `{P} thanked God, his mother, his line, and a woman named Destiny he met on Thursday. Destiny was in the stands. So was Thursday's other guy.`,
    `{p} said the plan was simple: score more than them. He had written it on his arm. He had spelled "score" wrong and played through it.`,
    `Asked for the key to the win, {P} produced a real key. Nobody knows what it opens. He says we will find out in November.`,
    `{P} signed autographs for an hour. At one point he signed a lease.`,
    `{p} called it the second best day of his life. The best was a buffet.`,
    `{P}'s ex texted "proud of you." He has read it to the team, the bus driver and a toll booth.`,
    `"They said we were too small, too slow and too young," said {P}. Nobody could find who said that. {p} later admitted it was his uncle.`,
    `{p} said he blacked out in the third quarter and "came to" doing a dance he does not know.`,
    `{P} says a psychic told him he would win. The psychic is his roommate. The roommate says he was talking in his sleep.`,
    `{P} was too emotional to talk, and then talked for 25 minutes, mostly about a boat.`,
    `{p} has now beaten {o} and says they should "seek a hobby." He suggested pottery. He has a guy.`,
  ],
  hl: [
    `{o} by {n}. We would rather not talk about it, but here are 900 words`,
    `Local team loses football game, also its dignity`,
    `{q} says his ex had nothing to do with this. Nobody had asked`,
    `Coach {c} "proud of the effort," refuses to say whose`,
    `Loss to {o} blamed on moon`,
    `{u} finds new way to do this to you`,
    `Area dads knew what play to call the entire time`,
    `{o} wins {s}, takes the good towels too`,
    `Offensive line apologizes to {q}, sends flowers`,
    `Fans leave early to beat traffic, are traffic`,
    `Team bus pulls away without anyone saying a word, or {k}`,
    `Coach {c} seen talking to a headset that was not plugged in`,
    `We watched it so you did not have to. You are welcome`,
    `"It is only a game," says man lying on floor`,
    `Marching band wins halftime, asks that this be reported`,
    `{u} scores fewer points than {o}, experts say`,
  ],
  hc: [
    `{o} wins by {n}. {k} has moved to another state`,
    `So close that your uncle threw a boot at the TV`,
    `{u} loses {s}, entire town claims it "never cared"`,
    `Heartbreak by {n}. Heartburn by the nachos`,
    `One play away, for the fifth time, on five different plays`,
    `{q} had them right where he wanted them, which was ahead`,
  ],
  hb: [
    `{s}. We checked it twice`,
    `Mercy rule proposed, seconded, and passed by our own sideline`,
    `{o} puts in its backups, then its backups' roommates`,
    `Game over by halftime. So was the relationship of the couple in row nine`,
    `Scoreboard operator asks for a raise, and a hug`,
  ],
  hw: [
    `{u} wins {s}. Classes canceled, according to one guy`,
    `{o} came all this way for that`,
    `Coach {c} a genius again, pending next Saturday`,
    `{q} asks that his ex be sent a copy of this newspaper`,
    `{u} beats {o}, statue of founder found wearing a cone`,
    `Win over {o} heals man's knee, he says`,
    `Local grandmother called it: "{s}, and their left tackle is soft"`,
    `{o} loses {s}, blames everybody listed in the program`,
    `Linemen promised steak, are given steak, weep`,
    `Fans storm dining hall`,
    `{u} wins. Couch burned out of habit, owner still on it`,
    `Dean dances. Video attached. Dean has asked us to unattach it`,
    `{o} coach calls loss "a learning experience," learns that he is on page one`,
    `Professor moves exam, cites "vibes"`,
    `Win Saturday, test Monday: {q} says one of these went well`,
  ],
  hwc: [
    `{u} survives by {n}. Your blood pressure did not`,
    `{u} wins {s}. Four people in section 12 are now religious`,
    `Too close. We have had to lie down. {u} by {n}`,
    `{k} buys own drinks for last time in his life`,
    `Won it by {n}, aged by ten years`,
  ],
  hwb: [
    `{s}. Somebody please check on {o}`,
    `{u} by {n}. Third string asks to be taken out`,
    `{o} files a noise complaint about the scoreboard`,
    `Equipment manager's cousin gets a carry in win by {n}`,
    `{o} last seen asking a flight attendant to "just keep going"`,
  ],
  hr: [
    `Bragging rights are ours for a year. We have made a schedule`,
    `{o} loses {s}. Please be cruel but tidy`,
    `Beat {o}. Family dinner will be a delight`,
    `Man who married into {o} family sleeps in his car, smiling`,
  ],
  hrl: [`Lost to {o}. Cousins are already typing`, `{o} wins {s}. This newspaper will print no picture of it`, `We have to live next to these people. {o} by {n}`],
  cor: [
    `Last week this paper said {p} "could not catch a cold." {p} has a cold. We regret the error.`,
    `We called Coach {c} "a legend." A letter was dropped. It was "a legend in his own office."`,
    `Sunday's crossword had no answer to 14 across. It was a cry for help from the crossword editor, who is fine now.`,
    `A photo on page two was labeled "{q}." It was a coat rack. The coat rack has more offers.`,
    `We said the statue on the quad was of our founder. It is of a man who asked to be a statue. Nobody checked.`,
    `Our recipe for game-day chili said "one cup of cayenne." It should have said "teaspoon." We are thinking of the Kappa Rho house.`,
    `Friday's weather called for sun. The weather desk is one sophomore and a window. The window faces a wall.`,
    `This paper called {g} "a big teddy bear." He has asked for "medium grizzly." So printed.`,
    `We wrote that {k} "never misses." We were talking about brunch.`,
    `An obituary ran for the vending machine in the library. It has pulled through.`,
    `We printed that {p} is single. {p}'s girlfriend would like the name of the reporter. The reporter has transferred.`,
    `Last week's horoscope told Leos to "take the leap." We meant socially.`,
    `The mascot is not "a man in a suit." There is no man. We have been told to say there is no man.`,
    `We said the new practice field cost four million dollars. That was the grass. The dirt was extra.`,
  ],
  cls: [
    `FOR SALE: Engagement ring. Never worn. See {q}'s ex. Will trade for a grill.`,
    `LOST: One playbook, blue cover, coffee ring. If found, do not run the third one. It does not work.`,
    `WANTED: Roommate. Must be quiet, clean, and willing to hear about my fantasy team. Must not be Kyle.`,
    `FREE: Couch. Slightly on fire.`,
    `FOR SALE: {o} jersey. Owner has "seen some things."`,
    `HELP WANTED: Somebody to tell {g} that the buffet closes. Hazard pay.`,
    `FOUND: Dentures, section 114. Please describe your bite.`,
    `FOR RENT: Room over the bar. Wakes at 2 a.m. nightly whether you do or not.`,
    `TUTOR NEEDED: Intro to Shapes. Offensive lineman. Triangles are going badly.`,
    `FOR SALE: Lucky socks. 0-4 in them. I see that now.`,
    `MISSED CONNECTION: You, yelling at a referee. Me, the referee.`,
    `LOST: My dignity, tailgate, Lot C, about 11:30 a.m. No reward.`,
    `FOR SALE: Tuba. Reason for selling: neighbors.`,
    `WANTED: Date for the banquet. I am the backup long snapper. I will not lead with that.`,
    `YARD SALE: Everything {p} left at my place. Come early. I may set some of it on fire at noon.`,
    `WILL TRADE: Two season tickets for one good night of sleep. {u} fan since 1988.`,
  ],
  let: [
    `"Throw it to the tall one. Why does nobody throw it to the tall one." Dale, class of 1974`,
    `"I have had seats in this stadium for 40 years and I have never once been warm." Barbara`,
    `"My son is the punter. Please go for it less. He has relatives in." A mother`,
    `"I could have made that tackle, and I am 71 with a plastic hip and a warrant." Earl`,
    `"Coach {c} did not wave back at the grocery store. I had his cart. I want him to know I had his cart." Janet`,
    `"In my day we did not have a forward pass and we were all miserable, and it was better." Walter, 94`,
    `"{q} dated my niece. That is all I will say. {o} by 10." Name withheld`,
    `"Please stop playing that song on third down. I have it as my alarm. I tackled my nightstand." Greg`,
    `"I sent in a trick play in August. It has a horse in it. I have not heard back." Dale, again`,
    `"I came for the band. Who are the men in the hats running about?" Professor Lind, Music`,
    `"My husband has worn the same underwear since the opener. I am asking the team to lose. Please." Desperate, Lot B`,
    `"The hot dogs taste different. I am not complaining. I would just like to know who I am eating." Marcus`,
    `"I am the ex. I did not curse anybody. I said 'I hope it is a long season.' It is called manners." Anonymous`,
    `"I named my dog after Coach {c}. Now he will not come when I call and he is bad on fourth down." Trish`,
  ],
  blo: [
    `2:14 a.m., stadium: Man found asleep in the end zone. Said he had "finally got there." Released.`,
    `11:05 p.m., dining hall: Reports of a large male eating directly from the pan. It was {g}. The pan was his.`,
    `9:30 a.m., Lot C: Two fathers fought over how to light a grill. The grill lit itself. All three are banned.`,
    `Midnight, quad: Goat reported. Goat questioned. Goat enrolled.`,
    `4:40 p.m., library: Noise complaint. It was a freshman opening a bag of chips for 25 minutes.`,
    `1:20 a.m., Main Street: Subject told officers he was {q}. He was 58. He was asked to throw something. He was let go with a compliment.`,
    `7:15 p.m., gym: {p} stuck in vending machine to the shoulder. Refused to let go of the pretzels. Freed. Kept pretzels.`,
    `3:00 a.m., Kappa Rho house: Officers called about a live band. The band was one man. He was very good.`,
    `6:50 a.m., track: Coach {c} seen shouting at a cone. The cone had moved, he said.`,
    `10:10 p.m., parking garage: {o} fan stuck on level 3 since Saturday. Offered water. Asked who won. Officers did not have the heart.`,
    `8:25 p.m., stadium gate: Man tried to enter with a turkey. Said it was a guest. It had a ticket.`,
    `12:30 a.m., fountain: Eleven linemen in the fountain. Fountain is now a puddle.`,
  ],
  hor: [
    `Quarterbacks: A person from your past will be in the stands. Do not wave. You will throw it to them.`,
    `Kickers: The stars are to the left. Aim right.`,
    `Coaches: Money troubles ease when you stop reading the comments. Lucky number: fourth and one.`,
    `Linemen: Love finds you near the gravy. It is the gravy.`,
    `Freshmen: You will be told to go get the "left-handed footballs." There are none. Go anyway. It is nice out.`,
    `Fans: You will say "I am done with this team" on Saturday. You will say it again the Saturday after.`,
    `Transfers: Do not unpack.`,
    `Referees: Travel is favored. Leave by the side door.`,
  ],
  ovr: [
    `"I am not saying he is slow. I am saying the pizza guy asked if he was all right." (weight room)`,
    `"He has my hoodie, my charger and my ex. In that order I want them back." (dining hall)`,
    `"I told her I play football and she said 'for who.' I play for US. We were at the GAME." (bus)`,
    `"Is it a concussion if I never knew the answer?" (trainer's room)`,
    `"My dad says I should be starting. My dad also got lost in this building." (tunnel)`,
    `"I would run through a wall for that man. I would like the wall to be thin." (team meeting)`,
    `"She said it was not me, it was the 3-4 defense." (laundry)`,
    `"I did study. I studied the wrong week. I am an expert on that week." (library)`,
    `"If we lose I am going to be a dentist. If we win I am going to be a dentist with a ring." (stretch line)`,
    `"He proposed on the jumbotron. To the wrong section." Overheard, Lot A`,
  ],
  // how he really got hurt. {t} the time he misses
  inj: [
    `{P} ({x}) is out {t} after losing a fight with a folding chair. The chair is day to day.`,
    `{P} ({x}) is out {t}. He pulled a hamstring running to the last taco.`,
    `{P} ({x}) will miss {t}. He slept on it wrong. He will not say what "it" is.`,
    `{P} ({x}) is out {t} after trying to show his girlfriend a backflip. She had asked him not to. She filmed it.`,
    `{P} ({x}) misses {t}. He fell off a scooter that was parked.`,
    `{P} ({x}) is out {t}. He texted his ex, dropped the phone and dove for it.`,
    `{P} ({x}) is out {t} with what doctors are calling "a dance injury."`,
    `{P} ({x}) will miss {t}. He tried to jump over a mascot. The mascot stood up.`,
    `{P} ({x}) is out {t} after a disagreement with a revolving door.`,
    `{P} ({x}) misses {t}. He sneezed while tying his shoe. Two trainers have quit over the paperwork.`,
    `{P} ({x}) is out {t}. He arm-wrestled his grandmother and would like privacy.`,
    `{P} ({x}) will miss {t} after celebrating a touchdown in a video game.`,
    `{P} ({x}) is out {t}. It was an ordinary football injury. He has asked us to say it was a bear.`,
    `{P} ({x}) will miss {t}. The hot tub was not a hot tub.`,
    `{P} ({x}) is out {t} after trying to carry all the groceries in one trip. He made it to the door.`,
    `{P} ({x}) misses {t}. He was hit by a golf cart. He was driving the golf cart.`,
  ],
  fire: [
    `He was told by a cake.`,
    `He is said to be "relieved," and also in the parking lot with a bat.`,
    `The buyout is large enough that he waved at the bus.`,
    `He found out when his key card opened the wrong building.`,
    `The announcement misspelled his name, then his first name.`,
    `Boosters called it a hard decision and then honked for an hour.`,
    `He has asked for his plant back.`,
    `His radio show will go on as a cooking show.`,
    `He left a note for the next man. It says "Run."`,
    `He blamed the previous staff, which was also him.`,
  ],
  hire: [
    `He won the press conference 3-0.`,
    `He promised to "change the culture" and has started with the snacks.`,
    `He got the fight song wrong with real confidence.`,
    `He said this was his dream job, reading the school's name off a card.`,
    `He has already asked where the good parking is.`,
    `His wife was told on Tuesday. She has found an apartment for one.`,
    `He opened with a joke. It was the depth chart.`,
    `He wore the wrong orange. There is always a wrong orange, even here.`,
  ],
  brief: [
    `Dining hall runs out of forks; offensive line says it had not noticed.`,
    `{p} walks his ex's dog to stay close to the dog.`,
    `Fight song voted "too long" in student poll that ran nine pages.`,
    `Mascot fails eye test, will keep driving the cart.`,
    `{q} breaks up with girlfriend in the third row of Econ; both still sit in the third row of Econ.`,
    `Statue of former coach found facing the other way. No one saw it turn.`,
    `Weather machine bought by boosters turns out to be a fan.`,
    `Team chaplain asked to pray for {k} "at length."`,
    `Coach {c}'s parking spot repainted one inch smaller each week. Facilities will not discuss it.`,
    `{g} eats 72-ounce steak in 11 minutes, asks what is for dinner.`,
    `Student section to be moved closer. Visiting teams to be moved further, emotionally.`,
    `{p} gets a tattoo of the schedule. The schedule changes.`,
    `Marching band loses a trombone. Not the instrument. The guy.`,
    `Professor who gave {q} a B asked to "think about Saturday."`,
    `{p} says he is over his ex in a 40-minute interview about his ex.`,
    `Third-string holder signs a deal with a local pillow store. It is the best deal on the team.`,
    `Campus squirrel up to nine pounds. Recruited by the line.`,
    `Alumnus gives a million dollars for a bench. It must face away from {o}.`,
    `{g} breaks weight room record, floor.`,
    `Rumor that Coach {c} smiled is denied by his office.`,
    `Freshman tackles the campus tour by mistake. Four commit.`,
    `Kappa Rho house on fire again, brothers describe it as "contained."`,
    `{q}'s ex starts dating the {o} mascot. "He listens," she said.`,
    `Stadium organist arrested for what he played after the fumble. Released as a hero.`,
    `{k} hires a therapist. The therapist now also kicks.`,
    `Players' group chat leaks. It is mostly {g} asking who took his chicken.`,
  ],
};
const dyL = (n) => n.replace(/^\S+\s+/, "");
const dyD = (L) => {
  const Q = my().r.filter((p) => !p.red),
    at = (k) => Q.filter((p) => p.p === k).sort((a, b) => b.o - a.o)[0] || Q[0],
    d = { q: at(0).n, k: at(PA.indexOf("K") >= 0 ? PA.indexOf("K") : 9).n, g: at(4).n, u: T[G.u].n, c: dyL(me().n) };
  if (L) {
    const a = L.s[L.u],
      b = L.s[1 - L.u];
    Object.assign(d, { o: T[L.t[1 - L.u]].n, s: `${Math.max(a, b)}-${Math.min(a, b)}`, n: Math.abs(a - b) });
  } else {
    const g = myGame();
    d.o = T[g ? (g.h === G.u ? g.a : g.h) : (G.u + 7 + G.w) % T.length].n;
  }
  return d;
};
const dyP = (d, p) => Object.assign({}, d, { P: p.n, p: dyL(p.n) });
// a man who played, not the same one twice in a page
const dyMan = (no, k) => {
  const Q = my().r.filter((p) => !p.red && !p.inj && !no.includes(p.i) && (k == null || p.p === k)).sort((a, b) => b.o - a.o),
    p = Q[Math.floor(R() * R() * Math.min(Q.length, 40))] || my().r[0];
  no.push(p.i);
  return p;
};
const dyCap = (s) => s.replace(/^[a-z]/, (x) => x.toUpperCase());
// one page per game, made once and kept with the game
function dyMake() {
  const L = G.live,
    us = L.s[L.u],
    th = L.s[1 - L.u],
    m = Math.abs(us - th),
    w = us > th,
    riv = isRiv(G.u, L.t[1 - L.u]),
    d = dyD(L),
    no = [],
    big = L.fin && L.fin.pg && L.fin.pg.t === G.u ? L.fin.pg.p : null,
    hk = w ? (riv && R() < 0.6 ? "hr" : m > 24 && R() < 0.6 ? "hwb" : m < 8 && R() < 0.6 ? "hwc" : "hw") : riv && R() < 0.6 ? "hrl" : m > 24 && R() < 0.6 ? "hb" : m < 8 && R() < 0.6 ? "hc" : "hl",
    y = { h: dyCap(bgLine("y" + hk, DLY[hk], d)), q: [], b: [] };
  if (w) {
    const a = big && R() < 0.6 ? big : dyMan(no);
    no.push(a.i);
    y.q.push(bgLine("ycr", DLY.credit, dyP(d, a)));
    y.q.push(bgLine("ycr", DLY.credit, dyP(d, dyMan(no))));
  } else {
    const r = R();
    y.q.push(bgLine("ybl", DLY.blame, dyP(d, dyMan(no))));
    if (r < 0.3) y.q.push(bgLine("yqb", DLY.qb, dyP(d, dyMan(no, 0))));
    else if (r < 0.45 && m < 11) y.q.push(bgLine("yki", DLY.kick, dyP(d, dyMan(no, PA.indexOf("K") >= 0 ? PA.indexOf("K") : 9))));
    else y.q.push(bgLine("ybl", DLY.blame, dyP(d, dyMan(no))));
  }
  const S = [
    ["cor", "Corrections"],
    ["cls", "Classifieds"],
    ["let", "Letters"],
    ["blo", "Campus police log"],
    ["hor", "Horoscope"],
    ["ovr", "Overheard"],
  ].filter((x) => x[0] !== G.dyl);
  for (let i = 0; i < 2; i++) {
    const [[k, n]] = S.splice(Math.floor(R() * S.length), 1),
      two = /cls|let|blo/.test(k),
      X = dyP(d, dyMan(no));
    y.b.push([n, bgLine("y" + k, DLY[k], X)]);
    if (two) y.b[i].push(bgLine("y" + k, DLY[k], dyP(d, dyMan(no))));
    if (!i) G.dyl = k;
  }
  return y;
}
function dyNow() {
  const L = G.live;
  if (!L || !L.over) return null;
  if (!L.dy) L.dy = dyMake();
  return L.dy;
}
const dyHead = (h) => {
  const y = dyNow();
  return y ? y.h : h;
};
let dyStory = () => {
  const y = dyNow(),
    w = G.live.s[G.live.u] > G.live.s[1 - G.live.u];
  return y ? `<h2>${w ? "In their own words" : "Whose fault was it?"}</h2>${y.q.map((x) => `<p>${x}</p>`).join("")}` : "";
};
let dyBack = () => {
  const y = dyNow();
  return y ? `<div class="dyb">${y.b.map(([n, ...t]) => `<section><h2>${n}</h2>${t.map((x) => `<p>${x}</p>`).join("")}</section>`).join("")}</div>` : "";
};
// the wire: how he got hurt, how the coach heard, what the new one said
const dyNews = news;
news = function (t, k) {
  try {
    const j = t.match(/^(.+) \((\w+)\) out (.+) with an injury\.$/);
    if (j) t = bgLine("yin", DLY.inj, { P: j[1], x: j[2], t: j[3] });
    else if (/ fires head coach /.test(t)) t += " " + bgLine("yfi", DLY.fire, {});
    else if (/ hires /.test(t) && k !== "you" && R() < 0.6) t += " " + bgLine("yhi", DLY.hire, {});
  } catch (e) {}
  return dyNews(t, k);
};
// and one small item a week that has nothing to do with football
const dyAdv = advance;
advance = function () {
  const r = dyAdv();
  if (!r && G && !G.tmp && G.ph === "season" && my()) dyNews(bgLine("ywk", DLY.brief, dyP(dyD(), dyMan([]))), "fun");
  return r;
};
if (!G) render();
