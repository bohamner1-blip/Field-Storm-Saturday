// Storylines. Loaded after events.js, before ui.js.
// 1 heard around campus: one line that just happens. 2 more situations. 3 running stories. 4 sideline decisions (asked from situations() in game.js).
/* ---------- heard around campus ---------- */
// One a line: id|who it is about and when|what it does|text. Tokens in the second field must all hold.
// who: a position, a class, a trait, star bench cap hurt mk (made by you) tr (came through the portal) paid (top three deals), any. The rest is COND in events.js and HW below.
// does: pm his morale, sat his rating this Saturday only, rt your top target, wm the morale of {w}; the others as in events.js. Every number is applied and the tag shows what really moved.
const HTR = { leader: 0, work: 1, clutch: 2, loyal: 3, flash: 4, hot: 5, quiet: 6, glass: 7, scholar: 8, home: 9 },
  HPO = ["qb", "rb", "wr", "te", "ol", "dl", "lb", "cb", "sf", "k"],
  HCL = ["fr", "so", "jr", "sr"],
  HST = ["star", "bench", "cap", "hurt", "mk", "tr", "paid"];
// your last n results this season, newest first: [won, margin, opponent]
const res_ = (n) => {
  const a = [];
  for (let w = G.w - 1; w > 0 && a.length < n; w--) {
    const g = myGame(w);
    if (!g || !g.d) continue;
    const h = g.h === G.u,
      m = h ? g.hs - g.as : g.as - g.hs;
    a.push([m > 0 ? 1 : 0, m, h ? g.a : g.h]);
  }
  return a;
};
const HW = {
  any: () => 1,
  global: () => 1,
  rec: () => evBoard().length > 0,
  w3: () => res_(3).length === 3 && res_(3).every((r) => r[0]),
  l2: () => res_(2).length === 2 && res_(2).every((r) => !r[0]),
  blow: () => (res_(1)[0] || [0, 0])[1] >= 22,
  blown: () => (res_(1)[0] || [0, 0])[1] <= -21,
  close: () => !!res_(1)[0] && Math.abs(res_(1)[0][1]) <= 7,
  bye: () => G.w > 1 && G.w <= 13 && !myGame(),
  bowl: () => G.w > 14 && !!myGame(),
  late: () => G.w >= 10,
  rich: () => G.cash >= 12,
  broke: () => G.cash < 2,
  clean: () => G.m.integ >= 75,
  dirty: () => G.m.integ < 45,
  loved: () => G.m.fans >= 78,
  tight: () => G.m.room >= 72,
  uabl: () => !!res_(1)[0] && !res_(1)[0][0] && T[res_(1)[0][2]].a === "UAB",
  uabn: () => {
    const g = myGame();
    return !!g && [g.h, g.a].some((i) => T[i].a === "UAB" && i !== G.u);
  },
  cold: () => G.w >= 9 && ST[T[G.u].st][0] > 37,
  heat: () => G.w <= 5 && ST[T[G.u].st][0] < 37,
};
const starts = (p) => depth(G.u, p.p).indexOf(p) < START[p.p];
// one word about one player
function whoIs(p, k) {
  if (HTR[k] != null) return p.t === HTR[k];
  if (HPO.includes(k)) return p.p === HPO.indexOf(k);
  if (HCL.includes(k)) return p.y === HCL.indexOf(k) && (k !== "fr" || !p.rs);
  if (k === "star") return starts(p) && p.o >= rate(G.u).v - 1;
  if (k === "bench") return !starts(p) && !p.wo;
  if (k === "cap") return isCap(p);
  if (k === "hurt") return p.inj > 1;
  if (k === "mk") return !!p.mk;
  if (k === "tr") return (G.pin || []).some((x) => x.n === p.n && x.p === p.p);
  if (k === "paid") return !!p.nil && my().r.filter((q) => (q.nil || 0) > p.nil).length < 3;
  return false;
}
const isWho = (k) => HTR[k] != null || HPO.includes(k) || HCL.includes(k) || HST.includes(k);
const when_ = (k) => (k[0] === "!" ? !when_(k.slice(1)) : HW[k] ? !!HW[k]() : COND[k] ? !!COND[k]() : false);
const HEARD = `
kappa|qb|pm-6|{p} was at the Kappa Rho house and saw his girl getting cozy with a pledge. The pledge was wearing {l}'s hoodie.
kappa2|qb|pm-5 sat-1|{p}'s girlfriend posted a soft launch. It is a man's elbow. It is not {l}'s elbow.
kappa3|qb hot|pm-4 integ-1|{p} got thrown out of the Kappa Rho house for reviewing their pledge class out loud, by name.
ditch|qb|pm4|A girl in {p}'s statistics section asked for his number. He gave her his completion percentage. She called.
mother|qb|pm3 fans1|{p}'s mother commented "stand up straight in the pocket" on a photo of him at a wedding.
tarp|qb|pm-3 fans2|{p} waved at a girl from the team bus for a full minute. It was a cardboard cutout of {p}.
smoothie|qb star|pm3 room-1|The dining hall named a smoothie after {p}. It separates under pressure. The offensive line has bought every one.
cadence|qb|room1|{p} says his cadence in his sleep. His roommate, a walk-on, has started jumping offside.
halfzip|qb sr|pm2|{p} has been here so long that he wore a half-zip to class and somebody handed him their paper.
qbdate|qb quiet|pm5|{p} finally spoke to the girl from the library. She said he talks a lot. We are all still processing it.
wristq|qb fr|pm-3|{p} wore his play-call wristband on a first date. He asked for the check with a red-zone concept.
breakupqb|qb loss|pm-7|{p} got dumped by text at 9:14 a.m. Sunday. The text included his passer rating.
marry|qb win|pm4 fans1|A sorority hung a bedsheet that says MARRY US {L}. He asked compliance if that counts as a benefit.
jv|qb bench|pm-5|{p} told a girl he plays quarterback here. She looked it up at the table.
stepladder|qb star|sat1|{p} stayed after practice throwing footballs into a trash can from fifty yards. The trash can has asked to enter the portal.
bbqqb|qb|room2|{p} bought the offensive line ribs. The receipt is four feet long and is being framed.
oc1|qb|xp10|{p} drew a play on a girl's forearm at a party. She ran it back to {oc} on Monday with corrections. It is in for Saturday.
glove|qb cold home|pm3|{p}'s grandmother knitted him a throwing glove. It has six fingers. "Grow into it," says the note.
ghost|qb l2|pm-5|{p} got left on read by his own group chat, which he started, and which is called "{L} and the Boys."
kneel|qb blow|pm4|{p} took a knee three times to end last week's game and has described it to his date as "the winning drive."
rbscoot|rb|sat-1|{p} hit a duck with an electric scooter. The duck is fine. {p} is listed as day to day.
rbmom|rb|pm4|{p}'s mom counts his carries from the stands, out loud. Section 118 has started counting with her.
rbdog|rb|pm5 fans1|{p} walked a shelter dog and it outran him. He adopted it. "I respect the burst," he said.
rbpush|rb bench|pm-4|{p} framed the ball from his only carry. It was a loss of two. The frame is lovely.
rbham|rb hurt|pm-4|{p} got a get-well card from the running back who has his job. It has confetti in it.
rbstairs|rb star|fans2|{p} raced the campus bus to the stadium on foot and won. His backpack was on the bus. So was his helmet. So was the race's only witness.
fumb|rb loss|pm-3 room1|Somebody superglued a football to {p}'s hand while he was asleep. He took notes with the other one.
rbname|rb flash|fans2 room-1|{p} has asked the band to play something when he enters the dining hall. The band has quoted him a price.
rbhip|rb jr|pm3|{p} told his advisor he wants a job with less tackling. She said accounting. He asked, "How much less?"
shoesrb|rb|pm-4|A sophomore stepped on {p}'s new white shoes at the crosswalk. The moment of silence ran eleven minutes.
wrvid|wr flash|pm5 room-2|{p} hired a film crew for the two-minute drill. It ran four. There was a costume change.
wrdrop|wr loss|pm-4|{p} dropped his phone in the dining hall and the whole room said "again?"
wrumb|wr|pm3|{p} caught a falling baby at the farmers market. One hand. The mother asked for the ball back.
wrtwo|wr|pm-6|{p} has been seeing two girls who turned out to be lab partners. The lab report was about him.
wrcall|wr hot|room-2|{p} told a professor he was open. The professor had asked him what year it was.
wrsub|wr bench|pm-5|{p} changed his bio to "decoy."
wrring|wr star|pm-3|{p} got down on one knee to tie his shoe next to his girlfriend. She said yes. Her mother is on a plane.
wrant|wr fr|pm4|{p}'s mother drove nine hours to bring him his good pillow, then slept on the floor for two nights to see if he was using it right.
wrsnap|wr|room-1 fans1|{p} ran a perfect route while finishing a phone call. It was his landlord. He won both.
wralph|wr scholar|integ1 pm3|{p} corrected a campus tour guide, then took over the tour. Eleven families followed him into organic chemistry.
gloves|wr cold|sat-1|{p} lost his gloves and refuses to say where. Somebody at Kappa Rho cannot let go of a doorknob.
tedate|te|pm5|{p} took a girl to the all-you-can-eat place. She beat him by two plates. He called his dad from the parking lot, whispering.
tebath|te|room1|{p} got stuck in a dorm bathtub and missed breakfast. Four linemen got him out with cooking spray.
teblock|te|pm3|{p} opened a door for a professor and it came off. He carried it to her office. She has asked for him in every section.
teface|te|fans2|Someone made an account that is only pictures of {p} next to normal-size objects. It has nine thousand followers.
tenobody|te bench|pm-3|{p} was introduced on the radio as "a tight end." He called in to say it was accurate.
olbuffet|ol|room2|The buffet on Third Street has put up a photo of {p}. It is not an honor. It is a warning.
olgirl|ol|pm6 sat1|{p}'s girlfriend came to the line meeting with eleven pizzas and one question about their pad level. She runs the meeting now.
olscooter|ol|pm-2|{p} and {w} tried to share one scooter. The scooter company sent an engineer.
olchair|ol|cash-0.1|{p} broke a chair in English, a chair in history and a chair in a seminar about chairs.
olchoir|ol|fans2 pm3|{p} joined the choir as a favor to a girl. She quit. He has a solo.
olnap|ol|pm2|{p} fell asleep in the hammock on the quad. The two trees now lean toward each other, and a wedding has been booked under them.
olknit|ol quiet|room2|{p} has been knitting on the bus. Nobody said a word until he finished. Now eleven men want hats.
olanon|ol sr|pm-3|{p} started forty games here and a ticket usher asked him for a ticket.
olgrill|ol home|boost2|{p} went to grill one burger outside the stadium at 5 a.m. By eight there was a line, a tip jar and a health inspector on his third plate.
olsnore|ol|sat-1|{p}'s snoring set off a carbon monoxide detector. {w} has not slept since Tuesday.
olpush|ol work|fans2|{p} pushed a stalled city bus two blocks to the stop. Four people got on. One tried to pay him.
dlsing|dl|pm3|{p} cried at a pet food commercial and dared the room to say something. Somebody passed him the remote so he could see it again.
dltub|dl|room1|Either {p} fits in the ice tub or the water does. The training staff mops, and does not raise its voice.
dldoor|dl hot|pm-3 cash-0.1|{p} lost an argument with a vending machine. The vending machine lost worse.
dldate|dl|pm-5|{p}'s date asked what he does on the line. He showed her. The restaurant has asked him not to return.
dlcat|dl star|pm4 fans1|{p} has a cat named Deborah. Deborah sleeps on the playbook. Nobody moves Deborah.
dlspin|dl fr|pm-3|{p} tried his new spin move in the dining hall and took out the soup.
dlweigh|dl|pm3|{p} weighed in at 299 all month. Tonight he took his keys, phone and a hoagie out of his shorts.
dltwo|dl|room-1|{p} parked his truck across three spaces. Campus parking put the ticket on with a ladder. He tipped them.
dlnice|dl quiet|integ1 fans1|{p} has been shoveling the walk for the old couple by the stadium. They thought he was the city.
lbstare|lb|pm3|{p} won a staring contest with the statue of the founder. The statue's people are asking for a rematch.
lbclass|lb scholar|integ1 pm2|{p} wrote twelve pages on tackling for a philosophy class. The professor wrote "but why?" He has not slept.
lbmic|lb|fans-1|{p} wore a microphone at practice. The network used four seconds, and those are mostly a whistle.
lbgirl|lb|pm-6|{p}'s girl says he never listens. He read the whole thing wrong and dropped into coverage.
lbhelmet|lb hot|pm-2 room-1|{p} wore his helmet to a breakup "for the footage."
lbbed|lb|sat-1|{p} built his own bunk bed and had nineteen screws left over. He took the bottom. {w} had taken the top.
lbread|lb sr|room2|{p} reads to second graders on Tuesdays. This week he did all the voices. {w} cried at the bear.
cbislands|cb|pm3|{p} calls his side of the dorm room The Island. His roommate needs a passport to reach the microwave.
cbtalk|cb hot|pm3 integ-1|{p} talked trash at an intramural badminton final. He was in the crowd.
cbex|cb|sat1|{p}'s ex is dating a receiver at {o}. He has asked to follow that man everywhere on Saturday. He was already going to.
cbburn|cb loss|pm-5|{p} got beat deep on Saturday and again on Sunday, by a seven-year-old, at a birthday party.
cbmirror|cb flash|room-1 pm3|{p} bought a mirror for his locker, and then a second mirror to see the first one.
cbsoccer|cb|fans1|{p} joined an intramural soccer team and covered one man so well the man transferred.
sfglass|sf|pm-2|{p} walked into a glass door at the student union, took a good angle, and wrapped up.
sfprof|sf|pm3|{p} saw a pop quiz coming from the way the professor set down her coffee. He studied in the hallway. Ninety-four.
sflast|sf|room1|{p} is the last man out of every party. "I'm deep middle," he says, from beside the snacks.
sfcat|sf|fans2|{p} caught a cat falling from a third-floor window. The cat spiked itself.
kgirl|k|pm5 sat1|{p}'s girlfriend holds for him on Sundays. The real holder has written her a letter.
kwind|k|pm-3|{p} tossed grass in the air to check the wind. He was in a job interview. He had brought the grass.
kidea|k|room-1|{p} told {dl} that he "also plays football." It got very quiet, and then it got very loud.
kmiss|k loss|pm-6|Someone taped two pool noodles to {p}'s door, five feet apart, and a sign that says EVEN HERE.
kmake|k win|pm5|{p} was recognized at the grocery store for the first time in his life. The man thought he was somebody named Dennis. {p} signed it "Dennis."
kroom|k|pm2|{p} kicked a balled-up sock into a ceiling fan from the hallway and has been unbearable ever since.
kdad|k|pm-3|{p}'s father still asks when he is going to try out for a real position. His father is a mime.
ktoe|k cold|sat-1|{p} stubbed his kicking toe on a decorative pumpkin. It is a trophy pumpkin. It had to be.
laundry|fr|pm-4|{p} did his first load of laundry. Everything he owns is pink now, and so is his roommate's lizard.
frmom|fr|pm5|{p}'s mother still orders his groceries. This week's bag had a night-light in it. He is using it.
frmap|fr|pm-2|{p} has gone to the wrong biology class for eight weeks. He has the highest grade in it.
frtray|fr|pm-5|{p} dropped a full tray at lunch. The applause ran longer than his recruiting video.
frsenior|fr|pm4|{p} called a senior "sir" and then called the senior's girlfriend "sir." He is hiding in the equipment room.
frkey|fr|pm-3 sat-1|{p} locked himself out in a towel at 6 a.m. The fire drill was at 6:04.
frcar|fr star|fans1 pm3|{p} was given a parking space. He does not drive. He has put out a chair, and people visit.
frfake|fr flash|integ-1|{p} told a girl he is a senior. She asked what he is writing his thesis on. He said "football stuff."
frhome|fr home|pm-5|{p} drove home for a sandwich. Seven hours each way. He says it was the right sandwich.
sosurf|so|sat-1|{p} surfed a mattress down the dorm stairs and won. The mattress has a concussion.
somajor|so|pm3|{p} has changed majors nine times and is now, by accident, one class away from a degree in Portuguese.
sobeard|so|room1|{p} grew a mustache over the weekend. The team voted. The mustache stays and {p} is under review.
soapt|so|pm-4|{p} signed a lease on an apartment that turned out to be a parking space with a futon.
soex|so|pm-5|{p} and his ex got assigned the same group project. The topic is conflict resolution.
jrsuit|jr|pm3|{p} bought his first suit and has worn it to breakfast, to practice, and through a car wash.
jrjob|jr scholar|pm3 boost1|{p} went to the career fair to be polite. He left with three offers and somebody's stapler.
jrring|jr|pm6|{p} bought a ring. He showed all eighty-five teammates. The only person who has not heard is her.
jrtax|jr|cash-0.1 integ1|{p} filed his taxes early, found a mistake in the athletic department's, and has been given a parking space and a nondisclosure form.
srcry|sr|room2|{p} teared up over the last Tuesday meatloaf of his career. It has never once been good. He asked to be alone with it.
srlock|sr|pm3|{p} gives freshmen life advice from a folding chair by the showers. There is a line. He validates parking.
srclass|sr|pm-3|{p} needs one credit to graduate and it is swimming. {p} sinks.
srlast|sr late|pm4 room1|{p} walked to the stadium at midnight and sat in every section. Security brought him a coffee around 200.
srkid|sr|room1|{p} has eaten at the same dining hall table for four years. This week he found out it is the lost and found.
ldnote|leader|room2|{p} leaves handwritten notes in lockers. {w}'s said, "You were better Tuesday." It is on his ceiling.
ldparty|leader|room2 pm-2|{p} ended a party by standing in the doorway and looking disappointed. The band packed up.
ldmom|leader|room2|{p} has every teammate's mother in one group chat. He has never had to use it. He has only had to hold up the phone.
ldref|leader|pm2 fans1|{p} refereed a snowball fight and called holding on a dean.
wkdawn|work|sat1|{p} was lifting at 4:40 a.m. The janitor thought it was a break-in. It was a deadlift.
wkdate|work|pm-4 sat1|{p} took a girl to watch film. Not a film. Film.
wkhill|work|sat1|{p} pushes his roommate's car up the hill every morning. The car runs fine. The roommate is in it, eating.
clbowl|clutch|fans1 pm2|{p} needed a strike in the last frame of charity bowling to beat a nun by one pin. He got it. He has written to her.
clexam|clutch|integ1 pm3|{p} started a ten-page paper at 11 p.m. and turned it in with one second left. He had asked the librarian to count it down.
cltip|clutch|sat1|{p} hit a half-court shot for free tuition. He is on scholarship. He gave it to the student who missed.
lychain|loyal|room1 pm2|{p} got the school logo shaved into his head. The barber is new. It is a kind of lamp.
lytat|loyal|fans2 pm3|{p} got a {m} tattoo on his calf. It is facing backward "so they know who just passed them."
lyshirt|loyal riv|room1 fans1|{p} saw a man in a {rv} shirt and bought him a different shirt.
flcar|flash|room-2|{p} drove up to practice in a rented sports car. It was due back at noon. He jogged home in the driving gloves.
flsun|flash|pm2 room-1|{p} wore sunglasses to a night meeting, took all his notes on the table, and walked into the coat closet on his way out. He stayed in there.
flcam|flash|fans3 room-2|{p} released a trailer for his interview. The interview is four minutes. The trailer is six and has a sequel.
flcape|flash win|fans2 integ-1|{p} wore a cape to brunch. When asked about it he said, "What cape?"
flbar|flash|pm-3|{p} got a lightning bolt shaved into his head. It points at his ear, as if to say, this is the problem.
horef|hot|room-1|{p} got ejected from intramural kickball. He was the scorekeeper.
hogoose|hot|pm-3|{p} got into it with a campus goose. The goose has friends. {p} is taking the long way to class.
hopark|hot|integ-1|{p} fought a parking ticket for an hour and won. Then he found out it was not his car. He has asked for the hour back.
hodoor|hot loss|room-2|{p} punched a locker after the game. It was open. He got a sandwich, the sandwich's owner, and a meeting.
hoyoga|hot|room1 pm2|{p} was sent to yoga to calm down. The instructor says there are no winners in yoga. {p} has a photo of the scoreboard he made.
qtword|quiet|pm3 room1|{p} said a full sentence at team dinner. {w} wrote it down and dated it.
qtkara|quiet|room2 fans1|{p} had not said a word since August. Tonight he sang both halves of a duet at karaoke, bowed, and sat back down.
glsnee|glass|sat-1|{p} pulled something sneezing. The trainer needs to know what, and also how loud.
glpillow|glass|pm-3|{p} is day to day after a nap.
glice|glass cold|pm-3|{p} slipped on the only ice in town. It was his ice bag.
sclab|scholar|integ2|{p} got published. The paper is about beetles. The defensive line wants a signed copy.
scpro|scholar|pm3 xp5|{p} found one mistake in the midterm and three in your playbook. He was right about the midterm, too.
scchess|scholar|room1|{p} coached the chess club at halftime. Chess does not have a halftime. They came out much more physical.
hbpie|home|pm5|{p}'s family tailgates in the visitors' lot because it is closer to his window. They have started waving on Wednesdays.
hbdog|home|pm-4|{p}'s dog back home "is doing great" without him, says his mother, with photos. There is another boy in the photos.
hbcall|home|pm3|{p} calls his grandmother at halftime of other people's games. She has notes on his footwork, and lately on yours.
stbob|star|fans2 boost1|A town forty miles away elected {p} mayor by write-in. He has asked about the salary.
stcook|star|fans1|A bakery sells a cookie with {p}'s face on it. {w} bit the face off first and kept eye contact.
stauto|star|integ-1 cash0.1|{p}'s autograph is going for forty dollars. {p}'s sociology notes are going for sixty.
stbaby|star win|fans2|The hospital reports four babies named {L} since Saturday. One is a girl. One is a cat.
bnhold|bench|pm4|{p} has mastered the sideline clipboard. There is nothing on it. There has never been anything on it.
bnband|bench|pm-3 fans1|{p} knows all the band's halftime steps now. He did them. Television found him.
bncard|bench|pm-5|{p}'s trading card came out. It is a photograph of the bench. You can see one of his shoes.
capwm|cap|room2|{p} fined himself for being late, filed an appeal, and turned himself down.
capcoin|cap win|pm2|{p} practices the coin toss alone, at night, in the mirror. He is zero for four this year. The mirror is up two.
hucrut|hurt|pm-4|A child asked {p} if the crutches mean he is a pirate. He thought about it too long and now he is one.
huscoot|hurt|pm3 fans1|{p} is racing his knee scooter against {w}'s good legs, best of nine. {p} leads. The hallway is downhill.
hutv|hurt|pm-5|{p} has watched so much daytime television in the training room that he filed a lawsuit.
mkmyth|mk|pm4 fans1|Nobody can find a single person who knew {p} before this year. "He just sort of loaded in," says {w}.
mkface|mk|fans2|An art student told {p} that he looks "designed." He has been standing near the mirror since.
mkpow|mk|sat1 fans1|The student paper asked {p} for his origin story. He said "Tuesday."
trpack|tr|pm3|{p} transferred in with one bag and a rice cooker. He has eleven best friends.
trold|tr|pm-4|{p} called this place by his old school's name in a meeting. There is a jar now. He owes it nine dollars, and {oc} owes it four.
trboot|tr|room1|{p}'s old school still mails him parking tickets. He has papered the bathroom, and is starting on the hall.
nilpizza|nil paid|pm4 room-1|{p} signed with a pizza place that named a slice after him. It is the plain one. He has asked to see the other slices.
nilcar|nil paid|room-2 pm4|{p}'s new deal came with a truck. The truck came with a man named Rick who will not leave.
niltax|nil paid|pm-6|{p} learned what taxes are. He asked to speak to whoever is in charge of them.
nilgift|nil paid|room3 pm3|{p} spent his first check on extra-long beds for the offensive line. For the first time in four years their feet are indoors.
nildog|nil star|fans2|{p} is the new face of a dog food. Asked if he believes in the product, he said "I finished the bag."
nilcoin|nil|pm-4|{p} invested in his roommate's app. It tells you if you have the app.
nilsock|nil star|fans1 room-1|{p} is in a sock ad. He is wearing them on his hands. The company is thrilled, and is now a mitten company.
portfr|portal star|pm-4|Three schools liked {p}'s post about soup. Nobody likes soup that much.
portbag|portal bench|pm-3|{p} was seen looking at apartments two states away. He says he likes other people's kitchens. He had a tape measure.
portlate|portal|room-1|Somebody typed "goodbye" in the team chat. It was {w}, leaving the dentist.
oc_nap|global|xp5|{oc} was found asleep in the laundry cart. He had written a screen pass on the inside of it.
oc_tie|w3|room1|{oc} has worn the same tie since the winning started. On Thursday it stood up by itself.
oc_wife|global|room1|{oc}'s wife ran the scout team for a period. She completed all six. He has not brought it up.
oc_wing|loss|fans-2|{oc} was asked about Saturday's third-down call at a chicken place. By the chicken.
oc_white|global|hrs3|{oc} ran out of whiteboard and finished the drive on the window. The window washer has it down cold and has questions about the tight end.
oc_kid|global|room2|{oc}'s daughter, age six, told the quarterbacks to "just throw it to the guy." They have added it to the board.
dc_lawn|global|room1|{dc} yelled "gap!" at his neighbor's fence. The neighbor fixed the gap.
dc_dent|global|xp5|{dc} drew up a blitz in the dentist's chair with his finger. The hygienist asked who has the back.
dc_movie|global|room1 fans-1|{dc} was asked to leave a movie for calling out what the villain would do next. He was right every time. It was a children's movie.
dc_boat|bye|room-1|{dc} took the bye week off and bought a boat. {dc} does not live near water.
dc_text|loss|room-2|{dc} texted the whole defense one word at 3 a.m. The word was "angles."
dc_plate|win|room2|{dc} smiled on Sunday. Two players reported it to the trainer.
cobet|global|room2|{oc} and {dc} bet on every practice. The loser has to say something nice about the other one. It has been silent for a month.
gahair|global|room1|A graduate assistant slept in the film room so long that the motion lights no longer count him as a person.
strength|global|room1 fans1|The strength coach got into a shoving match with a revolving door. It is going into its second day.
stcoach|global|room1|The special teams coach threw himself a surprise party to see who would cover it. Everybody stayed in his lane.
trainer|global|room2|The trainer has started grading excuses. {w} got a B-plus for "my hamstring had a dream."
nutri|global|room-1|The nutritionist replaced the cookies with dates. {ol} got his hopes up, put on a clean shirt, and cried.
equip|global|room1|The equipment manager found a sandwich from 2019 in a shoulder pad. It has been given a number.
video|global|xp5|The video intern has labeled every folder. You found one called "Coach yelling (happy)." It is short.
bus|away|room1|The bus driver has a song for wins, a song for losses, and one song he will not explain. He played it at the state line.
sec|global|hrs3|Your secretary told a five-star's father you were "in prayer." You were in the vending machine up to the elbow.
rec_dm|rec|rt4|{rec}, the {rp} at the top of your board, painted your logo on his ceiling. His family rents. They live under a dentist.
rec_mom|rec|rt5|{rec}'s mother called to ask what the team eats. You talked for an hour. She did most of the coaching.
rec_cat|rec|rt-4|{rec} named his cat after another school's coach. He says it is not a sign. The cat says nothing.
rec_hat|rec|rt3|{rec} was seen at the mall trying on your hat. He looked left, looked right and put it back. Then he did that six more times.
rec_gm|rec|rt4|{rec}'s grandmother has decided he is coming here. She has not told him. She told the mailman.
rec_fax|rec|rt-3|{rec} dreamed that he committed somewhere else. He woke up and felt weird about it and posted that.
rec_girl|rec|rt-5|{rec} has a girlfriend and she is going to {rv}. She has a very organized binder about it.
rec_bro|rec|rt4|{rec}'s little brother asked if he could come too. He is seven. He has film.
rec_visit|rec home|rt4 fans1|{rec} is coming on Saturday with nine relatives and an air horn. The air horn has its own seat.
rec_ball|rec|rt3|{rec} asked if the waffle iron really prints your logo. It does now. Do not touch it, it is still very new and was a branding iron.
rec_math|rec|integ1 rt3|{rec} asked about the engineering program. {oc} said "love it" and is now reading about bridges.
rec_ph|rec|rt-3|{oc} meant to text {rec} "big fan." He texted "big fan" to {rec} with a picture of an actual fan. It was in his cart.
bo_pool|global|boost3|A booster named his new boat after you. It sank. He says that is not a comment.
bo_golf|win|boost3|A booster made a hole in one on Sunday and gives you full credit. His wife was the witness. She gives you none.
bo_ham|win|boost2 cash0.1|One donor sends you a ham for every win. You have had to buy a second refrigerator, and you have named it.
bo_play|loss|boost-3|A booster mailed you a napkin with a play on it. Then a second napkin, correcting the first.
bo_wine|global|boost-2|You called a donor's wife by his first wife's name. The table went quiet. The first wife was also at the table.
bo_dog|global|boost2|A booster's dog ran onto the practice field and took a handoff. {oc} wants to see it again on tape.
bo_paint|global|cash0.2 boost1|A donor paid to repaint the end zone and asked for "a tasteful amount" of his own face. The runner-up design has nostrils you could punt into.
bo_radio|l2|boost-3 fans-1|A booster bought a billboard that says PLEASE.
bo_stat|w3|boost3|A donor asked the art department what a statue costs, "just in case." In case of what, they asked. He measured you with his eyes.
rv_goat|riv|fans3 integ-1|{rv} is missing a goat. Unrelated: there is a goat in your library, and it has a study room until nine.
rv_paint|riv|fans2 room1|Someone painted the campus rock in {rv} colors. By 6 a.m. it had been painted back nine times and is now slightly larger.
rv_pizza|riv|room2|A {rv} fan sent forty pizzas to your line to slow them down. They would like to thank him and ask about Thursday.
rv_plane|riv|fans-1 room2|A plane flew over with a banner from {rv}. It said YOUR STINK. {w} has corrected it on the roof.
rv_wed|riv|fans1|Two people were married on the quad, his side in your colors and hers in {rv}'s. It was beautiful until the cake was fumbled.
rv_alum|riv|ad-1 fans1|Your athletic director's own mother is wearing {rv} colors this week. She will not be taking questions.
op_app|game|room1|{o}'s student paper called your team "a nice story." It is taped inside every locker. Someone has eaten a corner.
op_bus|home|fans2|{o}'s team hotel is between a train crossing and a rooster. Nobody here arranged it. The rooster is new.
op_star|game|room1|{o}'s {opos}, {os}, said he does not know anyone on your team. {w} has mailed him a photo of himself.
op_menu|game|fans2|The diner on Main has named its lunch special after {o}. It is cold and it falls apart.
op_fan|away|room-1|{o} fans have the team hotel's address and a trumpet. One trumpet. He only knows the one song.
op_kid|game|room2|A boy at the children's hospital picked {o} to win. {w} went back with a checkerboard to settle it. {w} lost.
op_wx|cold game|room1|The heat is out in the visitors' tunnel. The groundskeeper is so sorry about it that he has to keep turning away.
pf_eye|global|integ1|A professor gave the entire defensive line an A and called you, suspicious. They had done the reading. They would like to talk about it.
pf_sun|global|integ-1|{w} submitted a paper with "as an elite defender" in the first line. It was about soil.
pf_bird|global|fans1|The ornithology department says practice whistles are causing two hawks to date.
pf_law|global|ad1|The law school held a mock trial on your fourth-down call. You were acquitted, five to four.
pf_hist|loss|fans-1|A history professor used Saturday's third quarter to explain the fall of Rome. Rome had better tackling.
pf_math|global|xp10|A statistics class is grading your decisions for credit. You have a C-plus. There is a curve.
din_egg|global|room1|The dining hall ran out of eggs at 7:10. {ol} had arrived at 7:04.
din_soup|global|room-1|The Wednesday soup is back. {w} is not.
din_taco|global|room2|Taco Tuesday was moved to Thursday. {lb} called a players-only meeting with the calendar. It has been moved back.
din_lady|global|room2|Miss Bev at the dining hall gives an extra scoop to anyone who made a tackle. Your punter tackled a man to get one.
mas_head|global|fans-1|The mascot has lost his head. If you find it, please walk, do not run, and do not let the kindergarten see.
mas_fight|win|fans3|The mascot did one push-up for every point on Saturday and is now in the ice tub, in costume.
mas_date|global|fans1|The mascot is dating another school's mascot. It is long distance, and neither of them is allowed to talk.
mas_exam|global|integ1 fans1|The mascot took a midterm in costume and was asked to remove his head. There was a smaller head under it. He got a ninety-one.
mas_stair|loss|fans-2|The mascot fell down eleven rows and the crowd rated it the best drive of the day.
wx_rain|global|room-1|It has rained for four days. There is a duck in the long jump pit. He is averaging eleven feet.
wx_wind|global|fans1|Wind took a tailgate tent from Lot B to the chapel roof. The ribs were still good.
wx_snow|cold|fans2 room1|First snow. Forty-one snowmen on the quad, all in a goal-line formation. One of them is offside.
wx_heat|heat|room-1|It is so hot that {ol} fried an egg on {dl}'s helmet, with {dl} in it.
wx_fog|global|room1|Practice was in heavy fog. {qb} threw a perfect spiral to a mailbox. The mailbox held on.
win_mail|win|fans2|The post office stamped every letter with Saturday's score. The postmaster will accept his punishment.
win_nap|win|room1 xp5|The whole team slept until noon after beating {lo}. {dc} went door to door with a mirror to check for breathing.
win_tree|win|fans3|Students climbed the big oak after {lo}. One is still up there. He says he can see the playoffs.
win_mom|win|room1|{w}'s mother put the whole box score on a cake. {k} got the corner with his name and has not cut it.
win_close|close win|fans2 ad1|A cardiologist at the university hospital has written to thank you for Saturday, and to ask you to stop.
win_blow|blow|fans2 room-1|You beat {lo} so badly that the band ran out of songs and played the weather.
loss_mail|loss|fans-2|A man in Section 212 is asking for a refund on his Saturday, his Sunday and his marriage.
loss_dog|loss|fans-2 room1|A dog in a {m} sweater got up in the third quarter on Saturday and walked home alone. Nobody stopped him.
loss_bus|loss|room-1|Nobody spoke on the way back except the driver, who said "well," and then said it again at a red light.
loss_cl|close loss|room-1 xp10|You have watched the last play against {lo} sixty times. On the forty-first you thought it was going to work.
loss_bl|blown|fans-3 room-2|By the fourth quarter against {lo} the student section was cheering for the clock. The clock got a standing ovation.
stk_w|w3|fans3|The barbershop on College Street is giving out free fades until you lose. The line has reached another barbershop.
stk_w2|w3|room-1 fans2|The team has won so many in a row that nobody will change socks. The Health Department has a question.
stk_beard|w3|room1|{w} will not shave until the team loses. His girlfriend has started asking about {o}'s pass rush.
stk_l|l2|fans-3|The campus store has marked down the hats, then the shirts, then the clerk.
stk_l2|l2|room-2|Someone rearranged the letters on the team room sign. It is a real word. {dc} looked it up and agreed.
stk_l3|l2|room2 ad-1|The seniors burned their losing-streak shoes behind the gym. The gym has asked for a word.
stk_ch|l2|fans1 room1|The chapel added you to the list, between "the harvest" and "Mrs. Dunn's hip."
by_moat|bye|room1 hrs3|No game this week, so {ol} has organized a nap. There are assigned mats and a depth chart.
by_gold|bye|room2|The team went to a petting zoo on the bye. The llama spit on {qb} and got a scholarship offer from {o2}.
by_lake|bye|room1 fans1|{w} went fishing on his day off and caught a boot, a chair, and the trophy from the 1974 intramurals.
by_home|bye|room2|Everybody went home for the bye. Sixty-five mothers sent leftovers. The bus back smelled like nine states and one casserole.
bw_shirt|bowl|room2|The bowl gift is a recliner. {dl} wore his through the airport.
bw_buffet|bowl|room1 fans1|At the bowl's steak-eating contest, {ol} asked the judges whether the other team was all right.
bw_beach|bowl|room1|{w} got sunburned in the exact shape of a football he fell asleep holding.
bw_mayor|bowl|fans2|The bowl city gave you a key. {qb} has been trying it on doors.
bw_park|bowl|room2|The team rode the teacups for two hours. {dc} threw up and then graded their technique.
ua_1|uabl|room-2 fans-1|You lost to UAB. The locker room has agreed it was a dragon and will not be discussing it.
ua_2|uabl|xp10|{oc} has watched the end of the UAB game forty times. "There are twelve of them," he says. "One of them is on fire."
ua_3|uabl|fans-2 boost1|A donor will pay for an investigation into what happens at the end of UAB games. Three investigators have quit. One went to Birmingham and is happy there.
ua_4|uabl|integ1 room-1|Your complaint about UAB came back from the league office. Somebody had written "we know" on it.
ua_5|uabn|room-1|It is UAB week. {w} asked what the plan is for the last six seconds. {oc} looked out the window for some time.
ua_6|uabn|fans1|It is UAB week. The chapel is full, the bookstore is out of salt, and the marching band has asked to be paid in advance.
ua_7|uabn|room1|Your players voted on whether UAB is real. It passed, forty-four to forty-one.
bandt|global|fans2|The tuba section picked up a car and moved it. It was not in the way. They had wondered.
bandl|home|fans2|The band has learned a new song. It is one note. It is somehow about {o}.
cheer|global|fans2|The cheer captain benched two of your linebackers in an arm-wrestling bracket and has asked for a tryout.
roomie|any|pm-4|{p}'s roommate labeled every item in the fridge. One label is on {p}. It says "until Friday."
gchat|any|room1 pm2|{p} renamed the team group chat "Physics 204" so nobody's girlfriend would open it. Two girlfriends are now in Physics 204.
gchat2|global|room-1|The defensive backs' group chat leaked. It is four hundred messages ranking each other's eyebrows. {cb} has asked for a recount.
scoot2|any|pm-3|{p} got a speeding ticket on a scooter, in the library.
scoot3|global|room1 fans1|Eleven players were seen on two scooters. The physics department has asked for the footage, and for the scooters, and for a moment.
intra|any|pm4 integ-1|{p} was caught playing intramural volleyball under the name "Greg." Greg is the league's leading scorer.
intra2|global|fans1|The accounting club beat a team of your scout players at flag football, then sent an invoice.
dorm|any|pm-3 sat-1|{p}'s fire alarm went off at 3 a.m. It was a grilled cheese. It was not even his grilled cheese.
barber|any|pm-5|{p} let {w} cut his hair. {p} is wearing his helmet to class.
cook|any|pm4|{p} learned to cook one thing. It is chili. This is day eleven of chili.
twin|any|fans1 pm-2|A mannequin in the bookstore is wearing {p}'s jersey. It has gotten two phone numbers. He has gotten none.
spell|any|pm-3|The program misspelled {p}'s name, then printed a correction, then misspelled the correction.
hotdog|any|sat-1 fans2|{p} entered a hot dog contest as a joke. He is in the state final. He has a trainer, a robe and a nickname he will not explain.
elev|any|pm5|{p} was stuck in an elevator for two hours with a girl from the debate team. He lost every topic. They have a date Friday.
elev2|any|pm-4|{p} took a girl home to meet his parents. They kept her number and are "still deciding" about him.
dadjok|any|pm-2|{p}'s father came to practice in cleats, stretched for forty minutes, and waited to be asked.
tooth|any|pm-3|{p} lost a front tooth in practice and {w} put it under his pillow. There was a dollar. Nobody has admitted to it.
bee|any|fans1|{p} won an elementary school spelling bee. He was there as the guest speaker. The word was "accommodate." The boy is still crying.
plant|any quiet|pm-4|{p}'s plant died. He asked for a personal day. {dc}, to everyone's surprise, sent flowers.
hoa|star|pm2|{p} helped an old woman carry her groceries and she told him he was too thin. He is a {pos}. He has told everyone.
`
  .trim()
  .split("\n")
  .map((l) => {
    const [id, c, e, x] = l.split("|"),
      E = {};
    e.split(" ").forEach((v) => {
      const m = /^([a-z]+)([-+]?[\d.]+)$/.exec(v);
      if (m) E[m[1]] = +m[2];
    });
    return { id, c: c.split(" "), e: E, x };
  });
const lastN = (n) => n.split(" ").slice(1).join(" ") || n;
const topRec = () => evBoard().sort((a, b) => b.s - a.s || (b.I[G.u] || 0) - (a.I[G.u] || 0))[0];
// Fills the names in. A line is kept as plain text, so it never changes under the reader.
function heardFill(s, p, w) {
  const g = myGame(),
    o = g ? (g.h === G.u ? g.a : g.h) : -1,
    st = (k) => (depth(G.u, k)[0] || {}).n || "somebody",
    lo = (res_(1)[0] || [])[2],
    B = topRec(),
    os = o >= 0 && [...G.t[o].r].sort((a, b) => b.o - a.o)[0],
    rv = (rivMap[G.u] || [])[0],
    M = {
      p: p && p.n,
      l: p && lastN(p.n),
      L: p && lastN(p.n).toUpperCase(),
      pos: p && EPOS[p.p],
      w: w && w.n,
      s: T[G.u].n,
      m: T[G.u].k,
      o: o >= 0 ? T[o].n : null,
      o2: T[pick([TX.TOL, TX.KENT, TX.MIZ, TX.AKR, TX.WYO].filter((i) => i != null && i !== G.u))].n,
      os: os && os.n,
      opos: os && EPOS[os.p],
      lo: lo != null ? T[lo].n : null,
      rv: o >= 0 && isRiv(o, G.u) ? T[o].n : rv != null ? T[rv].n : null,
      oc: (G.co[my().oc] || {}).n,
      dc: (G.co[my().dc] || {}).n,
      rec: B && B.n,
      rp: B && EPOS[B.p],
    };
  HPO.forEach((k, i) => (M[k] = st(i)));
  let ok = 1;
  const said = new Set();
  const t = s.replace(/\{(\w+)\}/g, (m, k) => {
    if (M[k] == null || M[k] === "" || M[k] === false) ok = 0;
    // the whole name once, then the last name
    const man = k === "p" || k === "w" || k === "rec" || k === "oc" || k === "dc" || HPO.includes(k),
      two = man && said.has(k);
    said.add(k);
    return two ? lastN(M[k]) : M[k];
  });
  return ok ? t : "";
}
// Applies it and says what moved, as [label, amount]. Nothing that did not move is named.
function heardDo(E, p, w) {
  const out = [],
    put = (l, v) => {
      if (v) out.push([l, v]);
    },
    one = (v) => Math.round(v * 10) / 10,
    mo = (q, v) => {
      const b = Math.round(q.m);
      q.m = cl(b + Math.round(calm(q, v)), 5, 99);
      return q.m - b;
    };
  for (const k in E) {
    const v = E[k];
    if (k === "pm" && p) put(`${lastN(p.n)} mood`, mo(p, v));
    else if (k === "wm" && w) put(`${lastN(w.n)} mood`, mo(w, v));
    else if (k === "sat" && p) {
      p.hs = [G.y * 20 + G.w, v];
      put(`${lastN(p.n)} this Saturday`, v);
    } else if (G.m[k] != null) {
      const b = G.m[k];
      bump({ [k]: v });
      put(MN[k], one(G.m[k] - b));
    } else if (k === "cash") {
      G.cash = one(G.cash + v);
      put("Cash", v);
    } else if (k === "xp") {
      G.xp += v;
      lvl();
      put("Coach XP", v);
    } else if (k === "hrs") {
      const b = G.hrs;
      G.hrs = Math.max(0, b + v);
      put("Recruiting hours", G.hrs - b);
    } else if (k === "rt" || k === "ri") {
      const B = k === "rt" ? [topRec()].filter(Boolean) : evBoard();
      let d = 0;
      B.forEach((q) => {
        const b = q.I[G.u] || 0;
        q.I[G.u] = Math.max(0, one(b + v));
        d = one(q.I[G.u] - b);
      });
      if (B.length) put(k === "rt" ? `${lastN(B[0].n)} interest` : "Recruit interest", d);
    }
  }
  RC = {};
  return out;
}
// One to three a week. G.hd remembers when each line was used; none comes back inside two seasons.
function heardWeek() {
  const now = G.y * 20 + G.w;
  if (G.hw && G.hw.s === now) return;
  const old = G.hd || {};
  G.hd = Object.fromEntries(Object.entries(old).filter((x) => x[1] >= now - 80));
  G.hw = { s: now, L: [] };
  const g = myGame(),
    n = G.w > 14 && !g ? 1 : wpick([1, 2, 3], (v) => [0, 2, 5, 3][v]),
    used = new Set(),
    grp = [];
  let pool = HEARD.filter((h) => !(G.hd[h.id] > now - 41) && h.c.every((k) => isWho(k) || when_(k)) && !(h.e.sat && (!g || g.d)));
  // the week's own news first: a line that only fits now counts for more
  const wt = (h) => {
    const s = h.c.some((k) => !isWho(k) && k !== "any" && k !== "global"),
      a = h.c.some((k) => /^(mk|cap|hurt|tr|paid)$/.test(k)),
      r = h.c.some((k) => /^(uabl|uabn|bye|bowl|riv)$/.test(k));
    return (s ? 2.6 : 1) * (a ? 1.7 : 1) * (r ? 2.4 : 1);
  };
  for (let t = 0; t < 40 && G.hw.L.length < n && pool.length; t++) {
    const h = wpick(pool, wt),
      ws = h.c.filter(isWho);
    pool = pool.filter((x) => x !== h);
    if (grp.includes(h.c[0]) && t < 25) continue;
    let p = null,
      w = null;
    if (ws.length || h.c.includes("any")) {
      const L = my().r.filter(
        (q) =>
          !used.has(q.i) &&
          !q.red &&
          !q.sus &&
          (ws.includes("hurt") || !q.inj) &&
          ws.every((k) => whoIs(q, k)) &&
          (!h.e.sat || (starts(q) && avail(q))),
      );
      if (!L.length) continue;
      p = wpick(L, (q) => (starts(q) ? 3 : 1) * (q.mk ? 2 : 1));
    }
    if (/\{w\}/.test(h.x)) {
      const L = my().r.filter((q) => q !== p && !used.has(q.i) && starts(q) && avail(q));
      if (!L.length) continue;
      w = pick(L);
    }
    // the starters a line names must be somebody else
    if (HPO.some((k, i) => h.x.includes(`{${k}}`) && [p, w].includes(depth(G.u, i)[0]))) continue;
    const x = heardFill(h.x, p, w);
    if (!x) continue;
    const d = heardDo(h.e, p, w);
    if (!d.length) continue;
    G.hd[h.id] = now;
    grp.push(h.c[0]);
    if (p) used.add(p.i);
    if (w) used.add(w.i);
    G.hw.L.push({ id: h.id, x, g: d });
  }
}
// The feed on the campus screen. Nothing to tap.
function heardV() {
  const H = G.hw;
  if (!H || !H.L.length || H.s !== G.y * 20 + G.w) return "";
  const f = (l, v) => `${v < 0 ? "-" : "+"}${l === "Cash" ? "$" : ""}${Math.abs(v)}${l === "Cash" ? "M" : ""}`;
  return `<section class="hrd" aria-labelledby="hrdh"><h2 id="hrdh">Heard around campus</h2><ul>${H.L.map(
    (h) =>
      `<li><p>${h.x}</p><p class="hrt">${h.g.map(([l, v]) => `<b class="${v > 0 ? "good" : "bad"}">${l} ${f(l, v)}</b>`).join("")}</p></li>`,
  ).join("")}</ul></section>`;
}
// Endings, on Senior Day and in the school's history.
const talesV = (f = () => 1) => {
  const L = (G.tales || []).filter(f);
  return L.length ? `<div class="tls">${L.map((t) => `<p><b>${t.n}.</b> ${t.t} <span class="m">${t.y}, ${T[t.u].n}</span></p>`).join("")}</div>` : "";
};
/* ---------- more situations ---------- */
// SIT(id, weight, conditions, title, setup, [[label, effects, what happens, {r: a gamble, n: [weeks, next], if: who sees it, bk: 1 it may come back, end: how it is remembered}]], {sf: the staff's pick})
// The staff never spends your money or your hours, and never picks something only some men are offered.
const staffPick = (ch, i = 0) => {
  const free = (c) => c && !(c[1].cash < 0 || c[1].hrs < 0 || (c[3] || {}).if);
  return free(ch[i]) ? i : Math.max(0, ch.findIndex(free));
};
const SIT = (id, w, c, t, x, ch, o = {}) =>
  EV.push({ id, w, ...(c ? { c } : {}), t, sf: staffPick(ch, o.sf), x, ch: ch.map(([l, e, r, q]) => [l, "", e, r, ...(q ? [q] : [])]) });

SIT("s_goose", 3, "hot", "{p} against the goose", "It bit him outside the library. {l} has asked for the afternoon off to, in his words, settle it. The goose lives in a pond named after a donor.", [
  ["Give him the afternoon", { pm: 9, ad: -3 }, "It went two rounds. He will not discuss the second. The goose has been seen wearing his wristband."],
  ["Make him write an apology", { pm: -5, integ: 3 }, '"Dear Goose," it begins. The student paper prints all four pages.'],
  ["Offer the goose a tryout", { fans: 6, room: -2 }, "Two thousand people watch a goose refuse to line up offside. It is the most disciplined man on the field."],
], { sf: 1 });
SIT("s_twin", 2, "bench", "{p} has a brother", "They look exactly alike. For three weeks one has gone to class while the other lifted. A professor noticed because one of them is polite.", [
  ["Tell the dean yourself", { integ: 7, sus: 1 }, "The dean asks which one is in the room. Nobody is completely sure."],
  ["Ask for the polite one", { pm: -7, room: 3 }, "He says he is an accounting major with a bad shoulder. He is, however, a delight at breakfast."],
  ["Say you cannot tell either", { integ: -6, pm: 8 }, "It is true, which helps. The professor writes it all down in very small handwriting.", { n: [5, "s_twin2"], bk: 1 }],
]);
SIT("s_twin2", 0, "", "Both of them walked in at once", "The dean arranged a meeting and invited {p} twice. They sat down side by side in the same shirt. The dean is now looking only at you.", [
  ["Confess to the whole thing", { integ: 6, ad: -4, sus: 1 }, "She thanks you for your honesty, then thanks the wrong twin."],
  ["Say you have never seen two", { integ: -8, room: 5 }, "The team adopts it as a motto. It is on a shirt by Friday, printed twice."],
]);
SIT("s_llama", 2, "home", "The petting zoo booked your field", "A clerk double-booked Friday. There are thirty goats, one llama and a contract. Your walkthrough was at four.", [
  ["Share the field", { room: 5, oq: -1 }, "The llama reads the option correctly every single time. {oc} asks about its eligibility."],
  ["Pay them to come back later", { cash: -0.3, fans: 2 }, "The goats leave. One is found on Sunday in the visitors' coaching booth, wearing the headset."],
  ["Walk through in the parking lot", { dq: 2, room: -3 }, "Somebody runs a post into a minivan. The coverage was excellent."],
], { sf: 2 });
SIT("s_poem", 2, "quiet", "{p} left his notebook in the film room", "It is poems. They are about a girl in his geology section, and rocks, and they are really good. {dc} has read two aloud and gone quiet.", [
  ["Give it back, say nothing", { pm: 6 }, "He checks the pages. One has a small pencil note that says \"cut the last line.\" It is {dc}'s handwriting."],
  ["Send one to the campus paper", { fans: 6, pm: -9 }, "Nobody signs it. By noon nine women are taking geology."],
  ["Have him read it to her", { pm: 4 }, "", { r: [0.6, { pm: 10, sat: 2 }, { pm: -12 }, "She says the one about limestone is the nicest thing anyone has said to her.", "She has a boyfriend. He is also in the poems. He is the sandstone."] }],
], { sf: 0 });
SIT("s_buffet", 3, "ol", "The buffet has hired a lawyer", 'It says "all you can eat" on the sign. {p} ate for four hours and eleven minutes. The owner would like to discuss the word "can."', [
  ["Pay the man", { cash: -0.2, pm: 6 }, "He tears up the letter and gives {l} a mug. It holds a gallon."],
  ["Defend the sign in public", { fans: 7, boost: -4 }, "The law school takes the case for free. {l} is Exhibit A, B and C."],
  ["Put {l} on a salad", { pm: -8, sat: 1 }, "He eats eleven pounds of it. Technically you asked for this."],
], { sf: 2, });
SIT("s_horo", 2, "game", "{oc} has started reading horoscopes", "He threw out the third-down plays because Mercury is doing something. He has also won four staff bets in a row since he started.", [
  ["Burn the horoscopes", { oq: -2, room: 3 }, "He watches the ashes and says he saw this coming."],
  ["Ask what yours says", { xp: 25, ad: -2 }, '"Avoid a man with a clipboard." You own nine clipboards.'],
  ["Let him cook", {}, "", { r: [0.55, { oq: 3 }, { oq: -3 }, "He schemes up a wheel route under a full moon. It is wide open, spiritually and otherwise.", "He calls the same screen six times because it is a Leo."] }],
]);
SIT("s_couch", 2, "fr", "There is a couch on the roof", "It is a third-floor roof, it is a leather sectional, and {p} lives on it now. He says the dorm is loud and the stars are quiet.", [
  ["Get it down by Friday", { pm: -4, integ: 3 }, "It takes nine linemen and a geometry major. Nobody can explain how one freshman got it up there."],
  ["Go up and sit with him", { hrs: -5, pm: 13 }, "It is a very good couch. He is mostly homesick, and a little bit an astronomer."],
], { sf: 0 });
SIT("s_drums", 2, "home", "The drum line has gone on strike", "They want what the players get at lunch. The tubas are with them. The flutes, says the band director, \"could go either way.\"", [
  ["Feed the band", { cash: -0.5, fans: 7 }, "Two hundred and ten musicians discover the waffle bar. The halftime show is slower and much happier."],
  ["Play recorded music", { fans: -6, room: 3 }, "Somebody puts it on shuffle. You take the field to a song about a breakup."],
  ["Seat the linemen with the band", { room: 5, fans: 1, dq: -1 }, "{dl} can play the triangle. {dl} will not stop playing the triangle."],
], { sf: 2 });
SIT("s_hair", 3, "flash star", "{p} dyed it on Thursday", "It is the color of a traffic cone. He says it is for charity. When you ask which one, he says he is still talking to a few.", [
  ["Pick the charity for him", { fans: 5, pm: 3, integ: 2, room: -2 }, "The children's hospital gets a check and a visit. Eleven kids are traffic cones by dinner."],
  ["Helmet stays on in public", { pm: -7, room: 3 }, "He wears it to a wedding. He is in every photo, and in every photo he looks ready."],
  ["Dye yours to match", { room: 6, ad: -4 }, "Your athletic director sees it on live television and sets down her fork."],
]);
SIT("s_proposal", 2, "home win", "A fan wants to propose at midfield", "He wants the band, the fifty and your quarterback holding the ring. {qb} has asked what happens if she says no.", [
  ["Let him have halftime", { fans: 5, room: -2 }, "", { r: [0.7, { fans: 4 }, { ad: -3 }, "She says yes before he gets the box open. {qb} cries more than either of them.", "She says, \"Kevin, get up.\" The whole stadium helps him get up."] }],
  ["Suggest the parking lot", { fans: -2, xp: 10 }, "He does it by the ribs. She says yes with her mouth full. They send you a rib every year."],
], { sf: 1 });
SIT("s_nap", 2, "", "Somebody is sleeping in the ball cage", "Every day at two, on the footballs, under a towel. He is not on the team. He is not, as far as anyone can tell, enrolled.", [
  ["Wake him up", { integ: 3, room: -2 }, "He is a retired mailman named Gus. He thought it was a park."],
  ["Give him a job", { cash: -0.3, room: 5 }, "Gus runs the ball cage now. The balls have never been so carefully inflated.", { n: [6, "s_gus2"], bk: 1 }],
  ["Say nothing and film it", { fans: 4, xp: 10 }, "The live stream of a man asleep on footballs passes your spring game by Thursday."],
]);
SIT("s_gus2", 0, "home", "Gus has a suggestion", "He has been listening from the ball cage for six weeks. He says their left tackle taps his foot before a pass. He delivered mail to the boy's aunt.", [
  ["Put it in the plan", { dq: 3, room: 2, ad: -2 }, "He is right. When reporters ask who found it, your defense says \"the mail\" and walks off."],
  ["Thank him, check the film", { xp: 25 }, "It is on the film. It has been on the film all year. Your analysts will not look at Gus."],
], { sf: 1 });
SIT("s_wing", 2, "flash", "{p} has a sauce now", "It is called {l} Drip. It is very hot. Two teammates are in the training room, and one of them only opened the bottle.", [
  ["Ban it from the building", { pm: -6, room: 4 }, "It is moved outdoors, where it kills a shrub."],
  ["Serve it at the pregame meal", {}, "", { r: [0.5, { room: 6, fans: 3 }, { tm: -4 }, "They come out of the tunnel sweating, furious and extremely fast.", "By kickoff there is a line, and it is not at the line of scrimmage."] }],
  ["Sell it for the team fund", { cash: 0.4, integ: -4 }, "Compliance has questions about the label, which is a photograph of you, crying."],
]);
SIT("s_deb", 2, "dl", "{p}'s cat is on the depth chart", "He taped her photo next to his. Her name is Deborah. The tape has been taken down twice and has come back with a jersey number.", [
  ["Leave Deborah up", { pm: 7, fans: 3, ad: -2 }, "She is listed as day to day. So is every cat."],
  ["Take her down for good", { pm: -8, room: 1 }, "Practice is silent. At one point somebody meows and you never find out who."],
  ["Name her a captain", { fans: 6, room: -3 }, "Your actual captains ask to speak with you. Deborah is asleep on the agenda."],
]);
SIT("s_wrongbus", 2, "away", "You are one short at breakfast", "{p} got on the wrong bus last night. He is with a senior choir from Ohio. He says they are nice, and that he has a solo.", [
  ["Send a car for him", { cash: -0.2, pm: 4 }, "He arrives with a casserole and forty new grandparents. All of them have opinions about your secondary."],
  ["Let him sing first", { pm: 11, sat: -1 }, "He is flat but sincere. He gets to the stadium in a robe."],
  ["Leave him with the choir", { sus: 1, room: 4 }, "He watches the game in a church basement and calls you at every timeout. So does the alto section."],
], { sf: 2 });
SIT("s_statue", 2, "win", "They want to put a hat on the founder", "Students have a plan, a crane and a hat eleven feet wide. The provost says no. The provost has asked you to say it.", [
  ["Say no for the provost", { ad: 5, fans: -5 }, "They put the hat on the provost's car. It fits the car."],
  ["Say it is not your call", { fans: 5, ad: -4 }, "It goes up at dawn. The founder has never looked so ready for the weekend."],
], { sf: 0 });
SIT("s_nickname", 2, "bench", "Nobody knows {p}'s real name", "The team has called him Beans for two years. The program called him Beans last week. His mother has written to the school.", [
  ["Use his real name", { pm: 6, room: -2 }, "It lasts one day. On the second day he answers to nothing at all."],
  ["Put BEANS on the jersey", { fans: 6, pm: 3, integ: -2 }, "The store sells out. His mother orders two, then writes again, about the font."],
]);
SIT("s_ghostp", 2, "", "The film room is haunted", "The projector turns itself on at midnight. It only plays the 1988 team, and only the fumbles. Two of your analysts have quit.", [
  ["Hold a small ceremony", { room: 5, ad: -3 }, "You apologize to 1988 out loud, by name, for forty minutes. The projector clicks off at the last one."],
  ["Buy a new projector", { cash: -0.4, oq: 2 }, "It is very sharp. At midnight it turns itself on and plays them in high definition."],
  ["Make the running backs watch it", { oq: 1, tm: -2 }, "Nobody fumbles that week. Nobody sleeps, either."],
], { sf: 2 });
SIT("s_kicker_girl", 3, "k", "{p}'s girlfriend can outkick him", "She plays for the women's soccer team. She was waiting for him after practice and hit one from fifty-two, in sandals. {l} clapped. {l} is not okay.", [
  ["Ask her to coach him", { pm: -4, ov: 1 }, "She fixes his plant foot in ten minutes. She also fixes his posture and, he says, his attitude."],
  ["Tell him it was the wind", { pm: 7, integ: -2 }, "There was no wind. He holds on to it like a rope."],
  ["Hold a contest at halftime", { fans: 7, pm: -8 }, "She wins, nine to seven. The student section would like her added to the depth chart, and has a chant ready."],
], { sf: 1 });
SIT("s_tattoo", 2, "loyal", "{p}'s tattoo is spelled wrong", "It was supposed to be the school name. It is close. He has already been on television with his sleeve up.", [
  ["Tell him", { pm: -5, integ: 2 }, "He looks at it for a long time. \"I like it better,\" he says, and that is how you know he belongs here."],
  ["Print shirts with that spelling", { cash: 0.3, fans: 4, ad: -4 }, "They outsell the real ones. The English department wears black."],
  ["Tell nobody, ever", { pm: 4, room: -2 }, "Sixty-four people are now keeping one secret from one man. It is the closest this team has been."],
], { sf: 0 });
SIT("s_radio2", 2, "loss", "The radio man said it on the air", "Your play-by-play announcer thought the microphone was off. He called your third-quarter offense \"a hostage situation.\" It is already a ringtone.", [
  ["Laugh it off together", { fans: 5, oq: -1 }, "He brings doughnuts on Monday. {oc} does not eat one. {oc} looks at it."],
  ["Ask the station to act", { fans: -6, room: 4 }, "They suspend him a week. The replacement only knows hockey."],
  ["Use it as your ringtone", { room: 4, ad: -3 }, "It goes off in a meeting about the third-quarter offense."],
], { sf: 0 });
SIT("s_chess", 2, "scholar star", "{p} has a tournament", "It is the national chess final, it is Saturday, and he is ranked ninth. He has brought you the bracket and a very calm face.", [
  ["Let him go", { pm: 14, integ: 5, sus: 1 }, "He finishes third and texts you one word: \"endgame.\" You start using it in meetings."],
  ["Fly him between the two", { cash: -0.5, pm: 8, sat: -1 }, "He resigns a winning game to make kickoff. You find that out in the third quarter."],
  ["Tell him the team needs him", { pm: -9, room: 2 }, "He nods. During film he moves two of your linebackers on the board without asking. It is better."],
], { sf: 2 });
SIT("s_mural", 2, "", "Someone painted you forty feet tall", "It is on the side of the parking garage. It is a very good likeness, except that you are shirtless and riding a {m}.", [
  ["Leave it up", { fans: 6, ad: -4 }, "The athletic director now parks across town."],
  ["Paint a shirt on it", { ad: 3, fans: -3 }, "The shirt takes a week and makes it so much worse. It is a very tight shirt."],
  ["Ask who the artist is", { fans: 3, hrs: -5, room: 2 }, "She is an art student, she is nineteen, and she wants to do the whole staff. {dc} has already sent her his good side."],
], { sf: 1 });
SIT("s_scale", 2, "te", "{p} has been buttering the scale", "He says it was an accident, and that it was margarine. He has been listed at 251 all fall. The real number made the trainer sit down.", [
  ["Move him to tackle practice", { ov: 1, pm: -8 }, "He moves a man eight yards and does not look happy about how much he liked it."],
  ["Put him on the bike", { pm: -3, sat: 1 }, "He names the bike. He writes its name on his wrist tape. It is a complicated relationship."],
  ["Let it ride", { pm: 6, dq: -1, oq: 1 }, "Nobody has tackled him alone in two weeks. Nobody has wanted to."],
], { sf: 1 });
SIT("s_exam", 2, "so", "{p} brought a note from his grandfather", 'It excuses him from sprints. It says {l} has "the family knees." The grandfather is a retired judge, and the note is notarized.', [
  ["Honor the note", { pm: 8, room: -4 }, "By Friday you have eleven notes. One is from a dog."],
  ["Overrule the judge", { pm: -5, room: 3 }, "He appeals. The captains hear the case in the sauna and uphold you, with one long dissent."],
  ["Invite the judge to sprint", { hrs: -4, fans: 4, pm: 3 }, "He is seventy-six. He beats two linemen and rules from the bench that they should be ashamed."],
], { sf: 1 });
SIT("s_rival_letter", 3, "riv", "A love letter from the enemy", "{p}'s girlfriend goes to {rv}. She has mailed him a scarf, a poem and, on the back of the poem, what might be their first ten plays.", [
  ["Return it unread", { integ: 6, room: -3 }, "She writes back that it was a grocery list. {dc} would like to know what kind of store sells \"trips right.\""],
  ["Read the poem side only", { integ: 2, pm: 5 }, "It rhymes \"blitz\" with \"Fritz.\" He reads it to the team by request. Then by request again."],
  ["Read the other side", { integ: -5 }, "", { r: [0.4, { dq: 5 }, { dq: -4 }, "They open with trips right. Your corner is already standing there with his arms folded.", "It was bait. She is their offensive coordinator's daughter, and she is very good at this."] }],
], { sf: 1 });
SIT("s_costume", 2, "lb", "{p} will not come out of the costume", "It was for the children's ward, and he was a bear. The children loved it. That was Tuesday. He is a bear at practice.", [
  ["Let the bear practice", { room: 5, oq: -1 }, "Nobody wants to block a bear. He has six tackles and a jar of honey somebody left."],
  ["Ask the man to come back", { pm: -4, sat: 1 }, "He takes off the head and sighs. \"They listened to the bear,\" he says."],
], { sf: 1 });
SIT("s_debt", 2, "sr", "Everyone owes {p} money", "He has a small notebook. It goes back four years. It has your name in it, for a sandwich, from his freshman year.", [
  ["Pay for the sandwich", { cash: -0.1, pm: 6 }, "He crosses you out slowly. You feel forgiven for things that are not in the book."],
  ["Have him forgive all of it", { room: 6, pm: -8 }, "He burns the book at a team dinner. He has a second book."],
  ["Hire him to run the fund", { integ: 3, boost: 3, pm: 3, room: -4 }, "Donations are up. Two donors have asked who the large young man is, and whether he will stop standing there."],
], { sf: 0 });
SIT("s_sock", 2, "wr", "{p} only catches the ones he likes", "He says some footballs \"have a bad energy.\" He has been sending them back to the huddle. {qb} has begun apologizing to them.", [
  ["Let him pick the game balls", { pm: 9, room: -4 }, "He interviews sixty. Twelve make it. One is a backup."],
  ["Throw him only bad ones", { ov: 1, pm: -7 }, "By Thursday he catches a brick. It is not a figure of speech. You should not have left the brick there."],
  ["Bring in a priest", { fans: 4, pm: 3, integ: -1 }, "The priest blesses the bag, then runs a surprisingly sharp slant."],
]);
SIT("s_vote", 2, "", "The students voted you homecoming queen", "It was a write-in, it was a landslide, and there is a tiara. The runner-up is a biology major who really wanted it.", [
  ["Hand her the tiara", { fans: 5, ad: 2, room: -1 }, "She wears it to lab for a month. You are invited to her graduation, and you go."],
  ["Wear it", { fans: 7, ad: -5 }, "You wave from a convertible. {dc} drives. {dc} will not look at you."],
], { sf: 0 });
SIT("s_mic", 2, "hot star", "{p} was wearing a live microphone", "It was for a feel-good segment. In four minutes he insulted a mascot, a state and a type of cheese. The state has responded.", [
  ["Apologize to the state", { integ: 4, pm: -5 }, "The governor accepts and sends the cheese. {l} eats it on camera, in silence, and nods."],
  ["Stand by the cheese remark", { fans: 7, ad: -5 }, "The clip has nine million views. Dairy farmers are at the gate, on tractors, very slowly."],
  ["Let him explain it himself", { pm: 5 }, "", { r: [0.45, { fans: 5 }, { ad: -5, fans: -3 }, "He is charming for six minutes and adopts a cow.", "He adds a second state."] }],
], { sf: 0 });
SIT("s_fence", 2, "game", "There is a man in the tree", "He has watched practice from an oak for three days with binoculars. He could be a spy from {o}. He could also like birds.", [
  ["Send up a graduate assistant", { xp: 15, room: 1 }, "They are both up there now. They have identified eleven warblers and one of your blitzes."],
  ["Run a fake practice", { oq: -2, dq: 3 }, "You install the wishbone for an hour with straight faces. On Saturday {o} has nine men in the box."],
  ["Cut down the tree", { fans: -6, integ: 1, dq: 3 }, "It was planted in 1903. He was from the bird society. There is a vigil."],
]);
SIT("s_lost", 2, "fr", "{p} has been attending the wrong college", "Not the wrong class. There is a community college across the road. He has been going there since August. He has a B-plus.", [
  ["Transfer the credits", { hrs: -6, integ: 5, pm: 5 }, "They count. His old professor writes to say that he will be missed, and that he was in the play."],
  ["Walk him over, once", { pm: -3, sat: 1 }, "You hold the door. He says, \"This one is so much bigger.\""],
], { sf: 1 });
SIT("s_prank", 3, "", "Your office is full of balloons", "All of it, floor to ceiling. Somewhere inside there is a phone, and it is ringing, and it is a five-star's mother.", [
  ["Dive in", { rt: 8, room: 3, hrs: -3 }, "You answer on the ninth ring, underwater, in a sense. She laughs for a full minute. She will remember you."],
  ["Find out who did it", { room: -4, dq: 1 }, "It was the whole team. They confess in alphabetical order, by position."],
  ["Let the pins do the talking", { room: 5, rt: -6 }, "It takes an hour and sounds like the end of the world. The voicemail is mostly popping."],
], { sf: 1 });
SIT("s_double", 2, "qb", "Someone is pretending to be {p}", "A man in town has been eating free as your quarterback for a month. He is fifty-one. He is said to be very gracious with the children.", [
  ["Have him arrested", { integ: 2, fans: -4 }, "The restaurant owners come to the hearing to speak for him. One has named a sandwich."],
  ["Introduce the two of them", { fans: 6, pm: -4 }, "They shake hands. {l} asks how he gets a table on Fridays."],
  ["Book him for the boring events", { boost: 4, integ: -4, pm: 5 }, "He does three ribbon cuttings and a bank. Nobody notices. The bank wants him back."],
], { sf: 0 });
SIT("s_oldman", 2, "sr bench", "{p} has never played a down", "Four years, no snaps, perfect attendance. He came by to say he is fine with it. He had clearly practiced that in the hall.", [
  ["Promise him one snap", { pm: 15, room: 3, integ: 1, oq: -1 }, "He writes the date down. So do you.", { n: [3, "s_oldman2"], bk: 1 }],
  ["Be honest with him", { pm: -4, integ: 4 }, "\"Thanks for saying it out loud,\" he says, and goes to set up the cones, like always."],
], { sf: 1 });
SIT("s_oldman2", 0, "home", "{p} has the date circled", "It is this Saturday. His parents, two sisters and a third-grade teacher are coming. You promised him one snap. {o} does not care what you promised.", [
  ["Play him on the first snap", { pm: 15, room: 7, fans: 3, oq: -2 }, "He lines up before anyone can worry about the score. He blocks exactly one man, and it is the right man.", { end: "{p} waited four years for one snap and got it on the first one of the day. He blocked the right man." }],
  ["Wait until it is safe", {}, "", { r: [0.5, { pm: 12, room: 4 }, { pm: -14, room: -5 }, "With two minutes left you say his name. The whole bench stands up.", "It is never safe. At the end he is still wearing his helmet."], end: ["{p} got his one snap with two minutes left. The whole bench stood up.", "{p} never got the snap he was promised. He kept his helmet on until the bus."] }],
], { sf: 1 });
SIT("s_rich", 3, "nil paid", "{p} bought a boat", "There is no water here. The boat is in the player lot, across four spaces, and he is grilling on it. It is called Third and Long.", [
  ["Make him move the boat", { pm: -6, room: 3 }, "He hires a tow. The tow gets stuck. There are now two things in the lot."],
  ["Hold a meeting on the boat", { room: 5, ad: -3 }, "It is the best-attended special teams meeting in school history. {k} is seasick."],
  ["Sit him down with a banker", { hrs: -4, integ: 3, pm: 4 }, "She asks him what the boat is for. It is the first time anyone has. He sells it by Sunday, for more."],
], { sf: 0 });
SIT("s_poor", 3, "small", "There is one good projector", "Offense and defense both need it at three. {oc} has the bulb. {dc} has the cord. Neither man is speaking.", [
  ["Offense gets it", { oq: 3, dq: -2 }, "{dc} teaches coverage with salt shakers. He is short a safety, and uses his watch."],
  ["Defense gets it", { dq: 3, oq: -2 }, "{oc} acts out all fourteen plays himself, including the fumble."],
  ["Ask the church for theirs", { room: 3, boost: 2, hrs: -4 }, "It comes with a deacon. The deacon stays, and by October he is calling out hot routes."],
], { sf: 1 });
SIT("s_ceo", 3, "blue", "The boosters want a word about the word", "They would like you to stop saying \"hopefully\" on television. They have a list. \"Fine\" is on it. So is \"Tuesday.\"", [
  ["Learn the list", { boost: 6, room: -3 }, "You get through a press conference using only approved words. It is nineteen seconds long."],
  ["Use every word on it", { fans: 7, boost: -6 }, "\"Hopefully we will be fine on Tuesday,\" you say, looking into the camera like a man on a ledge."],
], { sf: 0 });
SIT("s_hotdog", 2, "home", "The hot dog man is retiring", "Section 9, thirty-four years, one umbrella. He wants a parade. The athletic director has approved \"a mention.\"", [
  ["Give him the parade", { fans: 7, ad: -4 }, "It is one float, one man and eleven thousand people chanting \"mustard.\""],
  ["Give him the pregame speech", {}, "", { r: [0.6, { room: 7 }, { room: -2 }, "\"I have seen a lot of you people drop things,\" he begins. Nobody drops anything.", "He speaks for forty minutes on relish. He is against it."] }],
  ["Go with the mention", { ad: 3, fans: -3 }, "He listens to it from his cart, with his hat off, and then the next customer wants onions."],
], { sf: 2 });
SIT("s_dance", 2, "dl", "{p} entered the ballroom competition", "His partner is a botany student half his size, and they are favored. The final is Friday night, before a nine a.m. walkthrough.", [
  ["Let him dance", { pm: 10, fans: 4, sat: -1 }, "They win. The dip is illegal in two states."],
  ["Ask him to skip it", { pm: -8, sat: 1 }, "He does. She dances with a chair, brilliantly, and dedicates it to you, specifically, by name."],
  ["Study his footwork", { dq: 2, pm: 3, room: -3 }, "His inside move is a foxtrot. Once you see it you cannot stop seeing it. The line now meets in socks."],
], { sf: 1 });
SIT("s_scout2", 2, "portal", "Someone left a playbook in a taxi", "It is yours. The driver has had it for two days. He is asking for nothing, but he does have \"some thoughts on the red zone.\"", [
  ["Hear his thoughts", { oq: 2, hrs: -4 }, "He has been driving coordinators to the airport for twenty years. He has heard every excuse. He has a fade he likes."],
  ["Change every play name", { oq: -2, dq: 1, xp: 15 }, "\"Blue 40\" is now \"Purple.\" {rb} runs to the wrong side twice, but with real confidence."],
], { sf: 1 });
SIT("s_ransom", 2, "", "Your whistle is missing", "You have had it nineteen years. This morning there was a photograph on your desk. It shows the whistle, a newspaper and a pair of scissors.", [
  ["Meet the demands", { room: 6, dq: -2 }, "One practice without sprints. It comes back in a gift bag, polished, with a thank-you card signed \"Nobody.\""],
  ["Buy a louder one", { cash: -0.1, dq: 1, tm: -3 }, "It is for ships. Two players and a crossing guard drop where they stand."],
  ["Take a hostage of your own", { room: 3, fans: 2, ad: -3 }, "You take the good microwave. Talks open within the hour."],
], { sf: 0 });
SIT("s_allergic", 2, "rb", "{p} is allergic to grass", "He has been sneezing since August. The allergist laughed, then stopped, then asked what he does for a living.", [
  ["Pay for the shots", { cash: -0.2, ov: 1 }, "He sees the hole with both eyes open for the first time in his life."],
  ["Tape something to his nose", { pm: -4, sat: 1, fans: 2 }, "He looks like a duck. By Saturday four hundred students also look like a duck."],
], { sf: 1 });
SIT("s_wedding2", 2, "jr", "{p} is getting married on Friday", "He told {oc} \"it is probably fine.\" It is a hundred and forty miles away. The bride's side has {o} season tickets.", [
  ["Move the walkthrough", { pm: 13, oq: -2, room: 3 }, "The whole line comes and eats a cake meant for two hundred. The bride's father is won over by the third slice."],
  ["He goes alone, back by ten", { pm: 7, sat: -1 }, "He runs the last mile in a tuxedo because the car overheated. His first words are, \"She said go.\""],
  ["Ask them to wait until January", { pm: -12, room: -2, oq: 2 }, "He says yes. She sends you the caterer's bill, in a very pretty envelope."],
], { sf: 1 });
SIT("s_dcpie", 2, "", "{dc} has entered the county fair", "It is a rhubarb pie. He has missed two meetings over the crust. He says the crust is a front, and that a front is a front.", [
  ["Judge it honestly", { integ: 3, dq: -2 }, "\"Soggy at the edge,\" you say. He looks at you the way he looks at a holding penalty."],
  ["Tell him it will win", { dq: 3, integ: -2 }, "It takes fourth of four. He blames the officials, and coaches like a man with a grudge against butter."],
  ["Enter one against him", { hrs: -5, room: 5, fans: 2 }, "Yours is worse. The whole staff eats both pies standing up, laughing, and it is the best meeting of the year."],
], { sf: 1 });
SIT("s_lawn", 2, "loss", "There is a sign on your lawn", "It says FOR SALE. It is not for sale. Two couples have already come through, and one asked about the schools.", [
  ["Leave it and win", { ad: -2, room: 5 }, "The team drives by to look at it. Your left tackle makes a low offer."],
  ["Hold an open house", { fans: 7, hrs: -4 }, "Three hundred people come to be rude and stay for the dip."],
  ["Find out who did it", { fans: -3, integ: 1, boost: 2 }, "It was your neighbor. He says it was nothing personal, and then he says what it was."],
], { sf: 0 });
SIT("s_agent2", 3, "portal star", "{p} hired his cousin", "The cousin is now an agent. He is also a DJ, and sent one invoice for both. He says three schools are \"very warm.\" He will not say which three.", [
  ["Ask him to name one", { pm: -4, integ: 2 }, "He says \"Ohio.\" You ask which one. He says, \"All of it.\""],
  ["Hire him for the team party", { cash: -0.2, pm: 8, room: 3 }, "He is a terrible agent and a wonderful DJ. The three schools are never mentioned again."],
  ["Match an offer nobody made", { cash: -0.8, pm: 14, room: -4 }, "He whispers to the cousin. The cousin whispers back. They clearly expected this to take longer."],
], { sf: 0 });
SIT("s_yearbook", 1, "vet", "They found your college photo", "It was in a box in the library. You have a perm, a cape and a trophy for something called \"team spirit.\" It is on every screen in the building.", [
  ["Explain the cape", { room: 6, ad: -2 }, "There is no explanation. You try for ten minutes and it is the best speech you give all year."],
  ["Post theirs", { room: 3, fans: 3, tm: -1 }, "Every man here was once in eighth grade. You have the photographs. The room calls a truce."],
], { sf: 1 });
SIT("s_bignose", 2, "ol sr", "{p} would like to run the ball", "Just once. A tackle, a handoff, one yard. He has asked every year. This year he brought a petition with nine hundred names and a hoof print.", [
  ["Put it in the plan", { pm: 12, fans: 4, oq: -2 }, "It is called \"Dinner.\" It goes in on the goal line and eleven grown men practice it giggling."],
  ["Tell him to earn it", { pm: -3, sat: 1 }, "He flattens everyone in practice while looking directly at you."],
  ["Give him the ball in warmups", { pm: 5, fans: 3, room: -2 }, "He scores untouched against nobody, spikes it, and is fined by his own captains."],
], { sf: 1 });
SIT("s_leakplay", 2, "game", "Your play sheet is on the internet", "Somebody held it up in a selfie. You can read nine plays, two phone numbers and a doodle of {o}'s coach as a potato.", [
  ["Change the nine plays", { oq: -2, xp: 20 }, "You keep the potato."],
  ["Run them all anyway", { room: 5 }, "", { r: [0.45, { oq: 3 }, { oq: -4 }, "They sit on all nine. {oc} runs the tenth, and there is nobody there.", "Their linebacker says the snap count along with {qb}."] }],
  ["Post a second, fake one", { integ: -2, dq: 1, fans: 3 }, "It has thirteen men on it and a play called \"Gary.\" {o} spends Wednesday on Gary."],
], { sf: 0 });
SIT("s_injsoup", 2, "hurt", "{p} is bored", "He has been hurt for two weeks. He has reorganized the training room by color, learned the cello, and started charging admission.", [
  ["Put him in the booth", { pm: 11, oq: 1, room: -2 }, "He predicts four plays in a row and then says \"boom\" into every headset on staff."],
  ["Have him teach the freshmen", { room: 4, pm: 3, tm: -1 }, "They come back able to read a three-deep and play one sad song."],
  ["Tell him to rest", { pm: -5, integ: 1 }, "He rests so hard that you can hear it."],
], { sf: 2 });
SIT("s_newkid", 3, "tr", "{p} brought his old playbook", "He says it is \"just for reference.\" It has a different school's crest on it, and tabs. {oc} has already sat down with it and put on his glasses.", [
  ["Hand it to compliance", { integ: 7, pm: -4 }, "They seal it in an envelope. {oc} watches it leave like a man at a train station."],
  ["Let {oc} finish the chapter", { oq: 3, integ: -6 }, "\"Interesting,\" he says, nineteen times. He puts three of them in and changes the names to vegetables.", { n: [4, "s_newkid2"], bk: 1 }],
], { sf: 0 });
SIT("s_newkid2", 0, "", "They would like their vegetables back", "{p}'s old coach saw you run \"Turnip\" on television. He knows Turnip. He invented Turnip. He is calling the league at three.", [
  ["Call him at two", { integ: 5, oq: -2, ad: -2 }, "You say you are sorry and you mean about half. He says he always liked the name better."],
  ["Say all turnips look alike", { integ: -7, oq: 1, fans: 4 }, "The league asks for a meeting. The word \"turnip\" is in the letter eleven times."],
]);
SIT("s_star_cook", 2, "star home", "{p} is running a restaurant", "It is in his dorm room. It has two tables and a wait list. The dean ate there on Wednesday and asked who she should thank.", [
  ["Shut the kitchen", { integ: 4, pm: -7 }, "The last supper runs until two. There is a toast to you that sounds like a threat."],
  ["Move it to the player lounge", { pm: 9, room: 4, cash: -0.3 }, "The nutritionist takes one bite, looks at her clipboard, and puts it in a drawer."],
  ["Ask for a reservation", { pm: 5, integ: -3, boost: 3 }, "You bring two donors. You get the good table. The bill is exactly zero, and that is the problem."],
], { sf: 0 });
SIT("s_yell", 2, "loss close", "You yelled at an official", "It was four seconds long. A lip reader has it on the evening news. She says you called him \"a ham,\" and she is being kind.", [
  ["Send him a ham", { cash: -0.1, fans: 6, ad: -2 }, "He writes back: \"The call was right and so was the glaze.\""],
  ["Apologize, on camera", { integ: 5, fans: -3 }, "You do it well. Your players do it better, in the shower, with accents."],
  ["Say you were ordering lunch", { fans: 4, integ: -3 }, "The deli puts it on the menu. It comes with a flag in it."],
], { sf: 1 });
SIT("s_quiet_star", 2, "quiet star", "{p} will not do the interview", "National television flew in for him. He has been standing in the hallway for an hour. He says he would \"rather be hit.\"", [
  ["Send the punter as him", { fans: 4, integ: -3, pm: 6 }, "The punter is magnificent. {l} now has a tragic backstory involving a lighthouse."],
  ["Sit next to him", { pm: 8, hrs: -4 }, "He says eleven words. They are good ones. The host has to look away for a second."],
  ["Cancel it", { pm: 5, fans: -4 }, "He says \"thanks.\" It is his longest speech of the month."],
], { sf: 2 });
SIT("s_undef2", 3, "w3", "Nobody will move", "You have won three straight, and every man is sitting exactly where he sat before the first one. {te} is in a closet. He was looking for a mop.", [
  ["Let him stay in the closet", { room: 5, ad: -2 }, "You slide the game plan under the door. He slides back a note: \"Is there a light.\""],
  ["Rearrange the whole room", { room: -4, dq: 2 }, "It is chaos for an hour. Then somebody says the new seats feel lucky."],
], { sf: 1 });
SIT("s_uab1", 5, "uabl", "The appeal", "You want to know how UAB won. The league has the film. It is mostly smoke, and at one point the camera operator says \"oh no\" and puts it down.", [
  ["File the appeal", { ad: 2, fans: -2, integ: 1 }, "It is denied before you reach your car. The stamp is still warm. It smells like a forge.", { n: [3, "s_uab2"], bk: 1 }],
  ["Accept what you saw", { room: 5, fans: -2 }, "The team sits in a circle and each man describes the dragon. The descriptions match. That helps, and also does not."],
], { sf: 1 });
SIT("s_uab2", 0, "", "A package from Birmingham", "No return address. Inside are one green scale the size of a dinner plate and a card that says GOOD EFFORT.", [
  ["Put it in the trophy case", { fans: 5, ad: -3 }, "At night it hums. Nobody dusts that shelf."],
  ["Mail it back", { room: 3, xp: 10 }, "It is on your desk again by morning. It is slightly larger."],
  ["Have the science building look", { integ: 3, hrs: -4, fans: 2 }, "They return it with a one-page report. The page says \"No.\""],
], { sf: 0 });
SIT("s_twoqbs", 3, "qb bench", "{p} is texting the starter's girlfriend", "He says it is about statistics class. She says it is about statistics class. {qb} has asked to see the statistics.", [
  ["Sit all three of them down", { room: 4, hrs: -5, pm: -3 }, "It really was statistics. {qb} has now failed the same quiz as both of them, on principle."],
  ["Let the quarterbacks settle it", { room: -3, oq: 2 }, "They do it with footballs, at forty yards, at the same trash can. {oc} moves his chair closer."],
  ["Take his phone for a week", { pm: -9, room: 2 }, "Her grade goes down. So does his. She comes to your office about it."],
], { sf: 1 });
SIT("s_beard", 1, "cold", "{ol} has grown a beard that people discuss", "A bird was in it on Tuesday. The network wants a special. The trainer wants a net.", [
  ["Sell the beard to the network", { fans: 6, cash: 0.3, room: -3 }, "It gets its own graphic: height, weight, years of experience."],
  ["Protect the bird", { room: 4, fans: 2, oq: -1 }, "The offensive line huddles closer than you have ever seen. It is very gentle. Two holding calls."],
], { sf: 1 });
SIT("s_treas", 2, "rich", "Accounting found an extra zero", "Your travel budget has $400,000 in it that nobody can explain. The man who typed it is on a boat.", [
  ["Send it back", { integ: 7, ad: 3 }, "They thank you, and then they take a little extra, by mistake."],
  ["Buy beds for the road", { tm: 5, integ: -5 }, "Your tackles sleep flat for the first time in their lives. One cries. The man comes back from the boat tan and curious.", { n: [5, "s_treas2"], bk: 1 }],
], { sf: 0 });
SIT("s_treas2", 0, "", "The man from the boat has a question", "It is about beds. He has a folder, a sunburn and one line highlighted in yellow. He would like to see a bed.", [
  ["Show him the paperwork", { cash: -0.4, integ: 5 }, "You pay it back out of your own budget. He asks, off the record, where you got the pillows."],
  ["Show him the beds", { integ: -5 }, "", { r: [0.5, { room: 3 }, { ad: -7 }, "He lies down for a second. When he wakes up he closes the folder.", "He measures every bed. He counts the pillows. He counts them again out loud."] }],
], { sf: 0 });
/* ---------- running stories ---------- */
// SAGA(id, about, scenes). about: n title, of parts, p 1 when it is tied to a player, x more men from the roster {b} {c}, a and a2 names for side characters ({a} {af} {a2} {a2f}).
// A scene: [conditions, title, setup, options, staff's pick]. Options as in SIT, but n is [weeks or [seasons, week], scene number], and functions get h:
// h(2) the option picked in scene 2 or -1, h.ok(2) how its gamble went, h.up games won less games lost since the last scene. here: the story stays behind when you change schools.
const SAGA = (id, A, S) => {
  const nm = (i) => `${id}_${i}`,
    fn = (f, to) =>
      typeof f !== "function"
        ? to
          ? nm(f)
          : f
        : (h) => {
            const g = (i) => h(nm(i));
            g.ok = (i) => h.ok(nm(i));
            g.up = h.up;
            const v = f(g);
            return to ? nm(v) : v;
          };
  ARC[id] = { here: 1, ...A };
  S.forEach(([c, t, x, ch, sf], i) =>
    EV.push({
      id: nm(i + 1),
      a: id,
      w: i ? 0 : A.w || 3,
      ...(c ? { c } : {}),
      t,
      sf: staffPick(ch, sf),
      x: fn(x),
      ch: ch.map(([l, e, r, q]) => {
        const o = [l, "", e, fn(r)];
        if (q) {
          const z = { ...q };
          if (z.n) z.n = [z.n[0], fn(z.n[1], 1)];
          if (z.r) z.r = z.r.map((v, k) => (k === 1 || k === 2 ? v : fn(v)));
          if (z.end) z.end = Array.isArray(z.end) ? z.end : fn(z.end);
          o.push(z);
        }
        return o;
      }),
    }),
  );
};

SAGA("pledge", { n: "The pledge", of: 5, p: 1, w: 6, x: { b: "ol bench" }, a: ["Simone", "Kiara", "Naomi", "Dani", "Brooke", "Alana"], a2: ["Trevor", "Colby", "Preston", "Brayden", "Spencer"] }, [
  ["qb star", "What {p} saw at the Kappa Rho house", "His girlfriend, {a}, was on the porch swing with a pledge named {a2f}. They were sharing one blanket. {l} walked home eleven miles. He lives four blocks away.", [
    ["Drive out and pick him up", { pm: 8, hrs: -5 }, "He talks the whole way back. At one point he asks if you think a swing \"means something.\" You say it depends on the swing.", { n: [2, 2] }],
    ["Tell him to throw it out", { sat: 2, pm: -4 }, "He throws for three hours in the dark. The net has asked not to be involved.", { n: [2, 2] }],
    ["Let the captains handle it", { room: 3, pm: -2 }, "They take him bowling. He bowls at one pin all night. Nobody has to ask what he has named it.", { n: [2, 2] }],
  ], 2],
  ["", "It gets worse, and then it gets heavier", (h) => `The pledge is {b}'s little brother. {b} is your long snapper. ${h.up > 0 ? "You won, so nobody has thrown anything yet." : "You lost, and three people have blamed a blanket."} He would like it known that he also hates {a2f}.`, [
    ["Bring both men in", { room: 4, hrs: -4 }, "They sit in silence. Then {b} says, \"He ate my graduation cake.\" {l} moves his chair closer.", { n: [2, 3] }],
    ["Ask {b} to talk to {a2f}", { pm2: -5, pm: 6 }, "It is a short talk. {a2f} is now a pledge with one shoe.", { n: [2, 3] }],
    ["Stay out of it", { room: -3, xp: 10 }, "The snaps on Thursday come back very hard and slightly to the left, where {l} is standing.", { n: [2, 3] }],
  ], 2],
  ["game", "{a} is in your office", "She has a folder. {a2f} was cold, it was a charity swing-a-thon, and {l} never let her finish the sentence. She raised nine hundred dollars. She is furious, and she is right.", [
    ["Give her {l}'s schedule", { pm: 5, oq: -1 }, "She finds him in the ice tub, where he cannot leave. It takes forty minutes. He gets out blue and much wiser.", { n: [3, 4] }],
    ["Donate to the swing", { cash: -0.1, fans: 4 }, "You buy an hour. You and {dc} swing in silence under one blanket. The photo is everywhere.", { n: [3, 4] }],
    ["Warn {l} she is coming", { pm: -6, sat: 1 }, "He hides in a tackling dummy. She addresses the dummy. She addresses it very well.", { n: [3, 4] }],
  ], 2],
  ["", "{a2} would like to walk on", (h) => `He is six foot five. Nobody noticed, because he was always sitting on that swing. ${h(3) === 2 ? "{a} vouched for him, in front of the dummy." : "{a} put him up to it."} {l} has been asked for his blessing and has gone for a walk.`, [
    ["Give {a2f} a tryout", { room: 3, pm: -4 }, "He catches everything. {l} throws the first nine at his head. He catches those too, and says \"good ball.\"", { n: [3, 5] }],
    ["Let {l} decide", { pm: 7 }, "He makes {a2f} hold a blanket over his head for an hour. Then he says fine. It is the first thing they have both laughed at.", { n: [3, 5] }],
    ["Two brothers is enough", { pm2: 4, fans: -2 }, "{b} thanks you with real tears. {a2f} takes the job with the mascot program and is, everyone agrees, a revelation.", { n: [3, 5] }],
  ], 1],
  ["", "The last swing-a-thon", (h) => `Same porch, same blanket. {a} has asked {l} to swing with her. {b} is working the grill. ${h(4) === 2 ? "{a2f} is there too, inside the mascot." : "{a2f} is in a team jacket, handing out cocoa."} {l} wants to know if he should bring flowers or a statement.`, [
    ["Flowers", { pm: 12, room: 2 }, "He brings both. She reads the statement out loud to the whole porch and keeps the flowers.", { end: "{p} walked in on a blanket and walked home eleven miles. By the end of it he was under the blanket, and the pledge was bringing him cocoa." }],
    ["Tell him to stay home", { sat: 2, pm: -3 }, "He stays home and studies. She comes by with cocoa and the third-down film. She had already watched it.", { end: "{p} skipped the last swing. {a} brought the swing to him. It took {b} and two other linemen to get it up the stairs." }],
  ], 0],
]);

SAGA("walter", { n: "Walter, freshman", of: 5, a: ["Walter"], w: 4 }, [
  ["", "A freshman named {a} is trying out", "He is seventy-one. He enrolled in August, he has all his forms, and he ran the forty in a time the stopwatch did not want to show anyone. He would like to play safety.", [
    ["Give him a jersey", { room: 4, fans: 4, ad: -4 }, "It says 71. He asks if that is his number or a comment.", { n: [3, 2] }],
    ["Make him a coach's helper", { room: 2, xp: 15 }, "He carries a clipboard and calls everyone \"son.\" Two players have started calling him on weekends.", { n: [3, 2] }],
    ["Thank him, and say no", { ad: 3, fans: -3 }, "\"I'll be back in the spring,\" he says. \"I have four years.\" He is at practice the next morning, behind the fence, taking notes.", { n: [3, 2] }],
  ], 1],
  ["", "{af} has failed algebra", (h) => `He cried a little in the hall. ${h(1) === 2 ? "He told {ol} through the fence." : "{ol} found him there."} It was the class that made him quit the first time, in 1973. The final is in two weeks.`, [
    ["Set the linemen on it", { room: 5, oq: -1 }, "They tutor him in shifts. By Friday four of them finally understand algebra too.", { n: [3, 3] }],
    ["Tutor him yourself", { hrs: -8, xp: 30 }, "You find out you do not know algebra. You learn it together, badly, over pie.", { n: [3, 3] }],
    ["Call the professor", { integ: -5, room: 1 }, "She was already going to give him another week. Now she is not sure she should.", { n: [3, 3] }],
  ], 0],
  ["game", "He got a seventy-one", (h) => `On the final. He has it taped to his chest. ${h.up > 0 ? "The team is winning and says that is why." : "The team has been losing and says this is the only thing going right."} He asks for one thing. He would like to run out of the tunnel, first.`, [
    ["Send him out first", { fans: 7, room: 4, ad: -3 }, "He gets to the forty and stops, because he forgot what comes next. So the whole team stops with him, and waits.", { n: [[1, 3], 4] }],
    ["Put him in the middle", { room: 6, dq: -1 }, "Sixty-four men slow down to one man's jog. It takes a full minute. The network shows all of it.", { n: [[1, 3], 4] }],
  ], 1],
  ["", "{af} is a sophomore, and he is tired", "He has missed two weeks of class. He says it is his hip. It is not his hip. He sold his house to pay for this, and it turns out college is expensive.", [
    ["Find him a scholarship", { cash: -0.6, integ: 3, room: 3 }, "It was set up in 1951 for \"a promising young man.\" The lawyer reads that line twice and signs.", { n: [[2, 8], 5] }],
    ["Put him on staff", { room: 4, ad: -2 }, "He is paid eleven dollars an hour to look disappointed at the safeties. Interceptions go up at practice.", { n: [[2, 8], 5] }],
    ["Pass a helmet around", { fans: 5, boost: -3 }, "It comes back full. There is a bus pass in it, and a tooth.", { n: [[2, 8], 5] }],
  ], 1],
  ["", "{a} is graduating", (h) => `He is seventy-four and it is history, with honors. ${h(1) === 0 ? "He wants to wear the jersey under the gown." : "He is still not on the roster. He has stopped mentioning it more than once a week."} He has two tickets and no family in the state. He is holding both of them out to you.`, [
    ["Take both, bring the team", { room: 7, fans: 3, hrs: -5 }, "The gym seats four hundred. You bring sixty-five large men in ties. When they call his name, the bleachers move.", { end: "{a} graduated at seventy-four. The whole team stood up, and part of the bleachers never came back down." }],
    ["Offer him one snap", { fans: 6, ad: -3 }, "It is a kneel-down. He lines up at safety, sixty yards from anything, and points at the quarterback like he knows something.", { end: "{a} played one snap at seventy-four, sixty yards deep. The film shows perfect position." }],
  ], 0],
]);

SAGA("chat", { n: "The extra man in the group chat", of: 4, w: 5 }, [
  ["", "There are sixty-six people in the team chat", "There are sixty-five players. Nobody knows the last number. It has been there since August. It says things like \"great effort today boys\" and \"drink some water.\"", [
    ["Find out who it is", { xp: 15, room: -3 }, "Your analysts trace it to a cell tower near a retirement home. The number writes, \"Is somebody looking for me?\"", { n: [2, 2] }],
    ["Leave it alone", { room: 4, integ: -1 }, "\"Coach is right,\" writes the number, one minute later. Coach had not told anybody.", { n: [2, 2] }],
  ], 1],
  ["game", "The number has a scouting report", (h) => `It wrote four paragraphs about {o}. They are good. ${h(1) === 0 ? "It signed off \"be nice to your analysts, they mean well.\"" : "It says their left guard leans before he pulls, and to wear a scarf."} {dc} has read it six times and sat down.`, [
    ["Use it", { dq: 3, room: -2 }, "He leans. He pulls. {lb} is already standing there in a scarf.", { n: [2, 3] }],
    ["Ask it a trick question", { xp: 25, room: 2 }, "You ask what it thinks of the 3-4. It writes back for an hour. Halfway through it mentions \"my {dc}.\"", { n: [2, 3] }],
    ["Remove it from the chat", { room: -6, integ: 3 }, "Sixty-five men find out in the same second. It is back by dinner. All sixty-five added it.", { n: [2, 3] }],
  ], 1],
  ["", "It is {dc}'s mother", "She is eighty. He gave her number to the equipment man in August as his emergency contact. {dc} has asked you, quietly, to make this stop. She has just sent the team a photo of him in a bathtub.", [
    ["Take her side", { room: 7, dq: -2 }, "{dc} does not speak at practice. He does not have to. She types out his notes for him, with softer verbs.", { n: [3, 4] }],
    ["Take his side", { dq: 3, room: -4 }, "She leaves with one last message: \"Hydrate.\" Grown men stare at their phones.", { n: [3, 4] }],
    ["Give her a separate chat", { room: 3, hrs: -3, dq: 1 }, "It is called Not {dc}. It has sixty-five members by lunch and then, that night, sixty-six. He joined.", { n: [3, 4] }],
  ], 1],
  ["home", "She is coming to a game", (h) => `She has never seen one in person. ${h(3) === 1 ? "The team invited her without telling anyone, and then told everyone." : "She has a list of who needs a haircut."} She would like to say a few words to the defense. {dc} has asked where the exits are.`, [
    ["Give her the pregame speech", { fans: 3 }, "", { r: [0.7, { room: 7, dq: 1 }, { room: 3, dq: -2 }, "\"Stand up straight,\" she says, \"and hit somebody.\" You have never seen a room leave that fast.", "She tells the bathtub story. All of it. The defense cannot look at him, and then cannot stop."], end: ["{dc}'s mother gave the pregame speech in eleven words. It is painted over the door now.", "{dc}'s mother told the bathtub story to the whole defense. He has it coming every August."] }],
    ["Seat her next to {dc}", { dq: 2, room: 3, ad: -2 }, "She fixes his collar on national television. He calls the game of his life and never once yells.", { end: "{dc}'s mother sat next to him on the sideline for one game. He did not yell once. She is still in the chat." }],
  ], 1],
]);

SAGA("uabfile", { n: "The Birmingham file", of: 4, w: 4, a: ["Ximena", "Paige", "Corinne", "Tamsin", "Odette"] }, [
  ["", "An intern has a theory about UAB", "Her name is {a}. She has charted every game a team of yours has ever played against UAB. \"You do not lose,\" she says. \"You are winning, and then it is later, and you have lost.\"", [
    ["Fund the investigation", { cash: -0.3, xp: 20 }, "She buys string, a corkboard and a second corkboard for the smoke.", { n: [3, 2] }],
    ["Tell her to let it go", { room: 2, integ: 1 }, "She nods and backs out of the room. The corkboard is visible through the door. It has your face on it.", { n: [3, 2] }],
  ], 1],
  ["", "{af} is back from Birmingham", (h) => `She was gone four days. ${h(1) === 1 ? "You had not known she left." : "Her expense report lists one bus ticket and \"tribute.\""} She has a jar of warm sand and she will not say what it is. She says they were very nice.`, [
    ["Ask what she saw", { xp: 25, room: -2 }, "\"A forge,\" she says. \"And a man at the forge. And he knew my name, and he said to tell you hello.\"", { n: [3, 3] }],
    ["Test the sand", { cash: -0.2, integ: 2 }, "The lab says it is sand. Then the lab calls back to ask whether you still have the lid.", { n: [3, 3] }],
    ["Put the jar on the bench", { room: 4, ad: -2 }, "Nobody sits near it. Nobody is ever cold.", { n: [3, 3] }],
  ], 0],
  ["", "UAB has written to {af}", "It is a job offer. The paper is hot. It lists the salary, the benefits and, under \"perks,\" the word \"flight.\" She has not decided. She keeps looking out the window, and up.", [
    ["Match the salary", { cash: -0.4, oq: 2 }, "She stays. The letter goes out by itself in the wastebasket, politely.", { n: [4, 4] }],
    ["Tell her to take it", { integ: 3, room: -2 }, "She hugs everyone. On her last day the elevator goes up one floor more than the building has.", { n: [4, 4] }],
    ["Ask for her terms with them", { ad: -2, xp: 20 }, "You offer them your best tackle for one win. They write back within the hour. The answer is one word and a claw mark.", { n: [4, 4] }],
  ], 0],
  ["", "The last page of the file", (h) => `${h(3) === 1 ? "It came by mail, from {af}, on very good letterhead." : "{af} has finished it."} It is one sentence. "Nobody beats UAB, but as far as I can tell they are rooting for you against everyone else." There is a green scale taped to it, for luck.`, [
    ["Carry the scale", { fans: 4, room: 2 }, "You keep it in your jacket. It is always slightly warm. You do not tell the referees.", { end: "{a}'s file on UAB ends with one sentence: nobody beats them, but they are rooting for you against everyone else." }],
    ["Seal the file", { integ: 3, xp: 25 }, "It goes in the vault behind the trophies. Facilities would like to know who installed a vault.", { end: "{a}'s file on UAB was sealed in a vault nobody remembers building." }],
  ], 1],
]);

SAGA("cult", { n: "The Church of {l}", of: 4, p: 1, w: 4 }, [
  ["k home", "They are wearing his face", "Forty students came to practice in paper masks of {p}. They hum when he kicks. They have a newsletter. He is your kicker. He has never had more than one fan, and she was his aunt.", [
    ["Let it grow", { fans: 5, pm: 5, room: -2 }, "By Friday there are three hundred, and a small gong.", { n: [2, 2] }],
    ["Send them home", { fans: -3, room: 3 }, "They bow and leave in a line. The humming can still be heard from the parking garage.", { n: [2, 2] }],
    ["Meet with their leader", { hrs: -3, xp: 15 }, "He is a dentistry student named Phil. He says {l} is \"the only honest position.\" You cannot find the flaw in it.", { n: [2, 2] }],
  ], 1],
  ["game", "{l} has started speaking in riddles", (h) => `${h.up > 0 ? "The team is winning and they say it is the gong." : "The team is losing and they say you doubted."} Asked how he feels, {l} said, "The ball does not ask how the foot feels." He used to say "fine."`, [
    ["Bring him back to earth", { pm: -6, sat: 1 }, "You make him carry the water. \"The water also carries me,\" he says, and then he trips.", { n: [2, 3] }],
    ["Write it on the wall", { pm: 8, room: -3 }, "{ol} reads it every morning and gets angrier.", { n: [2, 3] }],
    ["Have {ol} sit on him", { room: 5, pm: -3 }, "It lasts eleven minutes. \"I feel fine,\" says a small, normal voice from underneath.", { n: [2, 3] }],
  ], 0],
  ["game", "There has been a split", "Half of them now believe in the holder. They have their own hats. Both groups booked the quad for Friday at noon, and one of them has a goat.", [
    ["Have the holder speak", { fans: 3 }, "", { r: [0.5, { room: 5 }, { pm: -7 }, "\"I just put it down,\" he says. Forty people begin to cry. The two sides embrace.", "\"I could kick it too,\" he says. That was the wrong thing to say."], n: [2, 4] }],
    ["Have {l} forgive them", { pm: 6, room: -2, ad: -2 }, "He forgives everyone by name, in alphabetical order, until dark. He forgives the goat last.", { n: [2, 4] }],
    ["Cancel the quad", { ad: 3, fans: -4 }, "They meet in the woods instead, which is so much worse to look at.", { n: [2, 4] }],
  ], 2],
  ["game", "{l} would like to quit being holy", (h) => `He came in without the robe. ${h(2) === 1 ? "\"The foot is tired,\" he says." : "\"I just want to kick and then have a sandwich,\" he says."} Three hundred people are waiting outside for a sign.`, [
    ["Give them a sign", { pm: 9, fans: 2 }, "It says PRACTICE CLOSED. They study it for a week and then they get jobs.", { end: "{p} started a religion by accident and ended it with a sign that said PRACTICE CLOSED." }],
    ["Let him miss one on purpose", { fans: -3, pm: 12, room: 3 }, "In warmups, wide left, by a mile. The hum stops. Somebody says, \"Oh, he's just a guy.\" He has never looked happier.", { end: "{p} missed one on purpose and was only a kicker again. He still gets a card from Phil every spring." }],
    ["Keep it going until the bowl", { fans: 6, pm: -8, boost: 2 }, "The gong is sponsored now. He kicks beautifully and eats alone.", { end: "{p} stayed holy to the end of the year. The gong is in the trophy case. He asked them not to ring it." }],
  ], 0],
]);

SAGA("roomies", { n: "Two coordinators, one apartment", of: 4, w: 4 }, [
  ["", "{oc} and {dc} are living together", "A pipe burst at {oc}'s house. {dc} said he could stay \"a night.\" That was nine nights ago. There is tape down the middle of the living room.", [
    ["Pay for a hotel", { cash: -0.3, oq: 1 }, "{oc} lasts two nights and goes back. He says the hotel was quiet, and that nobody there would fight about coverages.", { n: [3, 2] }],
    ["Enjoy it", { room: 3, dq: -1 }, "They arrive in one car. They leave in one car. They are not speaking in the car.", { n: [3, 2] }],
    ["Ask who has the remote", { xp: 20, room: -1 }, "It is on the tape. Neither man may touch it. It has been the weather channel since Tuesday.", { n: [3, 2] }],
  ], 1],
  ["", "They have started running plays at home", (h) => `The neighbors called. It was 2 a.m., it was the kitchen, and it was a goal-line stand. ${h.up >= 0 ? "Both units have looked sharp." : "It has not helped, and now there is no toaster."} {oc} says he scored. {dc} says his knee was down on the refrigerator.`, [
    ["Rule on it: he scored", { oq: 3, dq: -2 }, "{dc} asks for the film. There is film. There was a camera on the bread.", { n: [3, 3] }],
    ["Rule on it: he was down", { dq: 3, oq: -2 }, "{oc} accepts it with his arms folded and eats cereal very loudly for a week.", { n: [3, 3] }],
    ["Overturn the refrigerator", { room: 3, cash: -0.1, xp: 10 }, "You go over there. You reenact it. You all agree it was a hold.", { n: [3, 3] }],
  ], 2],
  ["", "The pipe has been fixed for a month", "The plumber told you. {oc} never mentioned it. {dc} knows. {dc} has also said nothing. Last night there were two mugs in the sink, and one said SCHEME TEAM.", [
    ["Say nothing either", { oq: 2, dq: 2, integ: -2 }, "The two sides of the ball share a meeting for the first time in ten years. It has snacks.", { n: [4, 4] }],
    ["Bring up the pipe", { integ: 3, room: -3 }, "\"What pipe,\" they say, together, at the same time, and then look at the floor.", { n: [4, 4] }],
  ], 0],
  ["", "{oc}'s wife wants her husband back", (h) => `She is not mad. She has had the bathroom to herself for months. But she has a birthday on Sunday, ${h(3) === 0 ? "and she has heard about the mugs." : "and she would like one of them to bring a cake."} {dc} is already looking up recipes.`, [
    ["Send them both", { room: 4, oq: 1, dq: -1 }, "They bring a cake shaped like a safety blitz. She sends {oc} home with {dc} for one more week, so she can finish her show.", { end: "{oc} moved out of {dc}'s apartment after a whole season. The tape is still on the floor. Neither man will take it up." }],
    ["Send {oc} home", { oq: 2, dq: -2 }, "{dc} keeps the mug. For a month he sets out two plates, then puts one back.", { end: "{oc} went home. {dc} still buys the cereal he hates, in case." }],
  ], 0],
]);

SAGA("truckfood", { n: "Five Large Men", of: 4, p: 1, w: 4, x: { b: "ol", c: "ol bench" } }, [
  ["ol", "The line has bought a food truck", "{p} signed the papers. {b} does the grill. It is called Five Large Men and it is parked, legally, in the only shade on campus. The line for it is longer than the one at the bank.", [
    ["Allow it, off season hours", { pm: 6, room: 2, oq: -1 }, "\"What are off season hours?\" {l} asks. It is nine at night. He is holding tongs.", { n: [3, 2] }],
    ["Get it cleared first", { integ: 5, hrs: -4 }, "Compliance approves it in three days. The approval has a sauce stain on it.", { n: [3, 2] }],
    ["Shut it down", { pm: -8, dq: 1, oq: 1 }, "They park it across the street, on private land. The landowner is paid in brisket.", { n: [3, 2] }],
  ], 0],
  ["game", "A review has come in", (h) => `One star. "The brisket was fine but a man named {b} stared at me." ${h.up > 0 ? "The team is winning and the line is feeling itself." : "The team is losing and people say the line is distracted."} {b} has printed the review. {b} has found the man's address.`, [
    ["Have {b} write back", { pm2: 5, fans: 3 }, "\"I was admiring your appetite,\" he writes. It gets forty thousand likes. The man comes back. {b} stares again.", { n: [3, 3] }],
    ["Close it on game weeks", { oq: 2, pm: -5 }, "They open a second truck and do not tell you. It is called Not Us.", { n: [3, 3] }],
    ["Order one yourself", { boost: 3, room: 2, sat: -1 }, "You have the Number 4. You miss an entire meeting. You go back for the Number 5, which is two Number 4s.", { n: [3, 3] }],
  ], 0],
  ["", "Somebody wants to buy the truck", "A restaurant company has offered real money for the name. {l} wants to sell. {b} says you do not sell your brothers. The other three are chewing.", [
    ["Tell them to sell", { boost: 4, pm: 6, pm2: -9 }, "They sign. Each man gets a check and a hat. {b} puts the hat on the grill.", { n: [3, 4] }],
    ["Tell them to keep it", { pm2: 7, pm: -4, room: 2 }, "{l} tears up the offer. He tapes it back together that night and looks at the number again.", { n: [3, 4] }],
    ["Make them arm-wrestle", { room: 4 }, "It takes nineteen minutes and one table. They lose the table, and nobody can remember who won.", { n: [3, 4] }],
  ], 1],
  ["home", "The last day of the truck", (h) => `${h(3) === 0 ? "The new owners changed the name to Several Hearty Fellows. Nobody has come." : "The engine has died, and a health inspector is standing in front of it, crying, with a plate."} The five of them want to feed the whole student section, once, for nothing.`, [
    ["Pay for the meat", { cash: -0.5, fans: 8, room: 2 }, "They serve four thousand people. The noise on third down is the loudest it has ever been, and it smells wonderful.", { end: "Five Large Men served its last four thousand plates for free. {p} turned off the grill, and nobody left for an hour." }],
    ["Let them pass the hat", { fans: 4, boost: 3, oq: -1 }, "The hat comes back with eleven thousand dollars, a watch and three marriage proposals, all of them for {b}.", { end: "{p} and four other linemen closed the best restaurant in town. {b} is still answering the proposals." }],
  ], 1],
]);
SAGA("tuba", { n: "{l} and the tuba", of: 4, p: 1, w: 4, a: ["Marguerite", "Bettina", "Harriet", "Yolanda", "Philippa"] }, [
  ["dl", "{p} is in love with a tuba player", "Her name is {a}. She walked past him with the tuba on one shoulder and a sandwich in the other hand. He has not finished a sentence since. He weighs three hundred and ten pounds and he is scared.", [
    ["Tell him to talk to her", { pm: -4, xp: 10 }, "He says \"horn\" and points at it. She says, \"Yes.\" He considers it a triumph.", { n: [2, 2] }],
    ["Get him into the band room", { pm: 9, ad: -2 }, "They hand him the cymbals. He is told, very gently, to stop.", { n: [2, 2] }],
    ["Tell him to focus on {o}", { pm: -7, sat: 2 }, "He focuses. Their center goes home with a new understanding of the word \"focus.\"", { n: [2, 2] }],
  ], 0],
  ["", "She has a question about football", (h) => `{af} came to practice. She wants to know why {l} runs away from her every time. ${h.up > 0 ? "He has been playing out of his mind." : "He has also been running away from tackles."} He is behind the blocking sled right now. You can see all of him.`, [
    ["Point at the sled", { pm: 5, room: 3 }, "She talks to the sled for ten minutes. The sled says it likes her hat.", { n: [3, 3] }],
    ["Cover for him", { pm: 3, integ: -2 }, "You tell her it is a drill. She says, \"For what?\" You do not have anything after that.", { n: [3, 3] }],
    ["Invite her to dinner", { cash: -0.1, pm: 8, room: -1 }, "Team dinner, table nine. The whole line holds its breath. He passes her the salt. She already had salt. Now she has two, and she keeps them both.", { n: [3, 3] }],
  ], 0],
  ["home", "She has asked him to halftime", "The tuba section needs a man to carry the big drum across the field, at halftime, on Saturday. He has asked if he can do both jobs. The first job is defensive line.", [
    ["Let him carry the drum", { pm: 12, fans: 5, sat: -1 }, "He carries the drum, and at the forty he also carries {af}. The band plays on. He misses your entire second-half adjustment.", { n: [3, 4] }],
    ["Football is one job", { pm: -9, dq: 1 }, "He watches her cross the field without a drum. In the third quarter he breaks a blocking sled that was not in use.", { n: [3, 4] }],
    ["Move the sled drill to halftime", { fans: 3, room: 3, ad: -4 }, "The band plays around it. It is the strangest eleven minutes in the history of the sport and he waves at her the whole time.", { n: [3, 4] }],
  ], 1],
  ["", "{af} has a solo", (h) => `It is a real concert, in a real hall. ${h(3) === 1 ? "She has forgiven you, mostly." : "She has saved him a seat."} {l} has rented a tuxedo. It took two tuxedos. He wants to know when you are supposed to clap.`, [
    ["Go with him", { pm: 10, hrs: -6, room: 2 }, "He claps after the first note, alone, like a building falling down. She smiles through the whole second page.", { end: "{p} learned when to clap. He is still seeing {a}, and he carries the tuba." }],
    ["Tell him: when she stops", { pm: 7, xp: 15 }, "She stops eleven times. He claps eleven times. By the end the whole hall is doing it.", { end: "{p} clapped in all the wrong places at {a}'s concert and got the whole hall to join him." }],
  ], 1],
]);

SAGA("paper", { n: "Locker 12", of: 4, p: 1, w: 4 }, [
  ["bench scholar", "Somebody is writing about the team", "A column called \"Locker 12\" is running in the student paper with no name on it. It is funny, it is true, and it says you eat lunch in your car. There is no Locker 12.", [
    ["Hunt down the writer", { room: -5, dq: 1 }, "Everyone is a suspect. {oc} is seen checking whether {dc} can spell \"schematic.\"", { n: [2, 2] }],
    ["Laugh and eat inside", { fans: 4, xp: 10 }, "Next week's column is about how you chew.", { n: [2, 2] }],
    ["Write a letter to the editor", { ad: -2, room: 4 }, "\"The car has better light,\" you explain. They print it with two corrections.", { n: [2, 2] }],
  ], 1],
  ["", "It is {p}", (h) => `You saw him type "the coach, a man who fears soup." He knows you saw. ${h(1) === 0 ? "He has been helping you look for himself for two weeks." : "He asks if you want to read the next one first."} He says it is the only thing here he is good at. He has a stack.`, [
    ["Keep his secret", { pm: 12, integ: -1 }, "He nods. That week's column is about loyalty. It also mentions the soup.", { n: [3, 3] }],
    ["Make him tell the team", { room: 3, pm: -7 }, "He stands up and says it. There is a long silence. {ol} says, \"I'm the one with the ear thing?\" Everyone says yes.", { n: [3, 3] }],
    ["Ask him to stop", { pm: -10, room: 1 }, "He stops. Eleven people ask you where it went, and one of them is your wife.", { n: [3, 3] }],
  ], 0],
  ["", "A real newspaper has called", (h) => `They want {p} for the summer. ${h(2) === 2 ? "Somebody mailed them the whole stack. It was {oc}." : "They have read every column."} They also want one more, about you. All of it. He says he will only write it if you say yes.`, [
    ["Say yes to all of it", { pm: 10, fans: 4, ad: -4 }, "He follows you for a week. He writes down what you say to the vending machine.", { n: [3, 4] }],
    ["Yes, but not the car", { pm: 4, integ: 2 }, "It opens with a man standing next to a car, saying there is nothing in the car.", { n: [3, 4] }],
    ["Football only, please", { pm: -4, oq: 1 }, "He writes four thousand words on third down, and somehow it is still about soup.", { n: [3, 4] }],
  ], 1],
  ["", "The column about you", (h) => `It is on the front page. ${h(3) === 0 ? "It is about the car." : "It is mostly kind."} "He eats out there," it ends, "so that nobody has to see him worry. We all see it. We leave the light on." The whole building has gone very quiet.`, [
    ["Eat in the dining hall", { room: 7, hrs: -3 }, "Nobody says anything. {ol} moves his tray over. It is a lot of tray.", { end: "{p} wrote \"Locker 12.\" The last one was about you, and you have eaten in the dining hall ever since." }],
    ["Tell him it was good", { pm: 14, room: 2 }, "\"The soup line is a cheap shot,\" you say. \"It is,\" he says, and he does not take it out.", { end: "{p} never started a game. He wrote \"Locker 12,\" and people here can still quote it. Mostly the soup." }],
  ], 0],
]);

SAGA("curse", { n: "The curse of the chili", of: 4, w: 5, a: ["Dolores", "Agnes", "Wilma", "Beulah", "Ernestine"] }, [
  ["loss", "You may be cursed", "{a} ran the stadium chili stand for thirty years. In the summer it was replaced by a kiosk that sells wraps. On her way out she pointed at the scoreboard. It has not worked right since.", [
    ["Go and apologize", { hrs: -5, room: 2 }, "She listens from behind the screen door. \"It is not me,\" she says. \"It is the chili.\"", { n: [2, 2] }],
    ["Say there is no curse", { ad: 2, fans: -3 }, "The microphone falls off the podium. Then the podium does.", { n: [2, 2] }],
    ["Burn the wrap kiosk down", { fans: 5, integ: -5 }, "You only meant it as an expression. {dl} did not take it as an expression.", { n: [2, 2] }],
  ], 1],
  ["game", "The team has seen signs", (h) => `${h.up > 0 ? "You have won since, but the hot water is out and nobody trusts it." : "You have not won since, the hot water is out, and {qb} was followed home by a bean."} The seniors have a list of what {af} wants. It is one item. It is a public tasting, on live television, by you, of the wrap.`, [
    ["Eat the wrap", { fans: 5, ad: -4 }, "It is turkey and something. You tell the truth about it. The athletic director had an interest in that kiosk.", { n: [2, 3] }],
    ["Have {dc} eat it", { room: 3, dq: -1 }, "He finishes it out of spite, says \"fine,\" and is not seen for a day and a half.", { n: [2, 3] }],
    ["Bring in your own chili", { cash: -0.2, fans: 1, room: -2 }, "{af} tries it. She sets down the spoon. Somewhere in the stadium a light goes out.", { n: [2, 3] }],
  ], 1],
  ["home", "{af} has named her price", "She wants her old stand, her old sign, and one hour alone with the scoreboard. The kiosk company has a five-year deal and a man in a vest.", [
    ["Buy out the vest", { cash: -0.7, fans: 7 }, "He leaves with a check. A wrap rolls after him, down the ramp, for quite a long way.", { n: [2, 4] }],
    ["Sneak her in at night", { integ: -4, room: 5 }, "She talks to the scoreboard until three. Your left tackle holds the ladder. Nobody is allowed to say what she told it.", { n: [2, 4] }],
    ["Offer her half the stand", { boost: 2, ad: 2, fans: -2 }, "Half chili, half wraps, one tape line. She crosses the tape at noon on the first day. The wraps are never found.", { n: [2, 4] }],
  ], 2],
  ["", "The scoreboard works", (h) => `It came on by itself on Tuesday. It says THANK YOU. ${h.up > 0 ? "You have been winning, and nobody will let you call that a coincidence." : "You are still losing, and {af} says that part was never her."} She has sent over a pot. There is a note: "For the coach. Do not share."`, [
    ["Eat it alone, as told", { ad: 3, xp: 25 }, "It is the best thing you have ever tasted. You can hear colors until Thursday.", { end: "{a} got her chili stand back, and the scoreboard got better. Do not ask what is in it." }],
    ["Share it with the team", { room: 6 }, "", { r: [0.6, { tm: 3 }, { tm: -3 }, "She meant it as a joke. She did not think any coach would actually share.", "She did not mean it as a joke."], end: ["You shared {a}'s chili, and she has fed the team for free every Friday since.", "You shared {a}'s chili. The scoreboard says SHE TOLD YOU."] }],
  ], 0],
]);

SAGA("movie", { n: "{l}, the motion picture", of: 4, p: 1, w: 4, a2: ["Chase", "Dorian", "Blaine", "Anton", "Fabian"] }, [
  ["flash star", "They are making a film about {p}", "He sold the rights to his life for a jet ski. The actor playing him is named {a2}, and he has come to live with him \"to absorb it.\" He is absorbing a lot of cereal.", [
    ["Let the actor shadow him", { fans: 5, room: -3 }, "{a2f} does everything {l} does, one second later. It is like coaching an echo.", { n: [2, 2] }],
    ["Not in the building", { pm: -6, room: 3 }, "He films through the window. In the film you are played by a much taller man.", { n: [2, 2] }],
    ["Read the script first", { hrs: -4, xp: 15 }, "In the script you die in the second act. It is quite moving. The team carries you.", { n: [2, 2] }],
  ], 1],
  ["game", "{a2f} would like to take one hit", (h) => `For the role. ${h(1) === 1 ? "He got in through a vent." : "He has signed a waiver in character."} He has asked {lb} to "make it real." {lb} has asked you what "real" means in terms of yards.`, [
    ["One hit, half speed", { fans: 4, room: 2, integ: -2 }, "{lb} has never been told about half speed. {a2f} lands near the bagels and whispers, \"Print it.\"", { n: [3, 3] }],
    ["Give him to {k}", { room: 5, pm: -2 }, "Your kicker makes the only tackle of his life and will be discussing it for the rest of yours.", { n: [3, 3] }],
    ["Absolutely not", { integ: 3, fans: -2 }, "They use a dummy. The reviews say it is his best scene.", { n: [3, 3] }],
  ], 2],
  ["", "The ending is wrong", (h) => `They need {l} to win the big game in the movie. ${h.up > 0 ? "They want to film at yours, and use the real crowd." : "You have been losing, so they are rewriting it as a tragedy."} The director is on your sideline with a megaphone. He has just yelled "cut" during a live drill, and everybody did.`, [
    ["Take the megaphone", { room: 4, dq: 1, boost: -3 }, "You keep it. It is a very good megaphone.", { n: [4, 4] }],
    ["Let them film on Saturday", { cash: 0.8, room: -5 }, "Four of your linebackers have agents by Monday.", { n: [4, 4] }],
    ["Play yourself in it", { fans: 6, ad: -4 }, "You have one line: \"Get in there.\" It takes sixty-one takes. You try it as a whisper.", { n: [4, 4] }],
  ], 0],
  ["", "The premiere", (h) => `It is called FOURTH AND {L}. ${h(3) === 2 ? "You are in it for four seconds, and your mother has seen it five times." : "You are not in it, but your hat is."} It is terrible. {l} has watched the whole team watch it, and now he is looking at you.`, [
    ["Tell him you loved it", { pm: 9, integ: -2 }, "He knows. He hugs you anyway, one second after {a2f} does.", { end: "FOURTH AND {L} opened to one good review, from {p}'s grandmother. She has the poster." }],
    ["Tell him the truth", { pm: -3, integ: 4, room: 2 }, "\"It's so bad,\" he says, and starts to laugh, and then the whole row goes. They show it every August.", { end: "FOURTH AND {L} is shown to the freshmen every August. {p} does all the voices." }],
  ], 1],
]);

SAGA("beef", { n: "The poem war", of: 4, p: 1, w: 4 }, [
  ["lb", "{p} has been insulted in rhyme", "A linebacker at {rv} put out a two-minute song about him. It rhymes his last name with something that does not rhyme. It has a dance. Your own team knows the dance.", [
    ["Let him answer", { fans: 5, integ: -1 }, "He records it in the showers for the echo. He is, to everyone's horror, talented.", { n: [2, 2] }],
    ["Answer with silence", { pm: -5, room: 3 }, "He is silent so aggressively that the paper runs a story on it.", { n: [2, 2] }],
    ["Hire the poetry professor", { cash: -0.1, xp: 15, pm: 4 }, "She is sixty-eight. She reads his first draft and says, \"Meaner.\"", { n: [2, 2] }],
  ], 1],
  ["", "He has fired back", (h) => `{rv}'s man has a second song. ${h(1) === 1 ? "It is about how quiet {l} is. It is eleven minutes long." : "It is about {l}'s mother's potato salad."} ${h.up > 0 ? "Your guys are winning and want blood, in verse." : "Your guys are losing and it is all anyone wants to talk about."} The potato salad has never been questioned before.`, [
    ["Release the mother", { fans: 7, room: 2, ad: -3 }, "She does forty seconds in her kitchen with no music. The other linebacker's own mother posts a flame.", { n: [3, 3] }],
    ["Challenge him to a reading", { fans: 3, boost: 2, dq: -1 }, "Neutral site, a library, no props. Nine hundred people come. The librarian has to stand on a chair.", { n: [3, 3] }],
    ["Take his phone", { pm: -7, sat: 2 }, "He writes on the tackling dummies in marker. The scout team reads in silence and then gets hit by a stanza.", { n: [3, 3] }],
  ], 2],
  ["", "They have been writing to each other", "Not songs. Letters. It turns out both of them are lonely and both of them read. {l} has eleven pages about a lake. He is worried it will get out. It is already on your desk.", [
    ["Give it back quietly", { pm: 11, integ: 2 }, "\"Did you read the lake part?\" he says. You did. You have not stopped thinking about the lake.", { n: [4, 4] }],
    ["Leak a line of it", { fans: 4, pm: -13, integ: -3 }, "\"Even the water was tired.\" It is on shirts. He does not look at you for a week.", { n: [4, 4] }],
    ["Have them publish it", { boost: 3, pm: 4, room: -2 }, "It is called \"Third and Lake.\" Both schools' presses fight over it, in prose.", { n: [4, 4] }],
  ], 0],
  ["", "A small book has arrived", (h) => `Two linebackers, one spine. ${h(3) === 1 ? "The dedication reads \"to nobody on staff.\"" : "The dedication reads \"to the mothers, and to the salad.\""} There is a reading on Friday. {dc} has already asked for a seat near the front, and a tissue, for a friend.`, [
    ["Take the whole defense", { room: 6, dq: -1 }, "Twenty-two men snap their fingers instead of clapping. {dl} breaks a chair, respectfully.", { end: "{p} and a linebacker from {rv} wrote a book of poems together. It outsold the media guide." }],
    ["Send flowers and stay home", { pm: 5, dq: 1 }, "He reads the lake one last. The card from you is pressed in his copy at that page.", { end: "{p} started a war with {rv} in rhyme and ended it with a book about a lake." }],
  ], 1],
]);

SAGA("bev", { n: "The strength coach and Miss Bev", of: 4, w: 4 }, [
  ["", "Your strength coach has started eating soup", "He has not eaten a liquid in twenty years. He goes to the dining hall three times a day and stands in Miss Bev's line. He has been seen holding a door. It was not on its hinges, but he meant well.", [
    ["Tell him to ask her out", { room: 2, dq: -1 }, "\"I do not know how to do that without a whistle,\" he says. You take the whistle.", { n: [3, 2] }],
    ["Leave him to the soup", { hrs: 2, room: -1 }, "He is on his ninth bowl. She has started giving him crackers, which he is saving.", { n: [3, 2] }],
    ["Ask Miss Bev directly", { xp: 15, ad: -1 }, "\"The loud one?\" she says. She thinks about it. \"He does clean his plate.\"", { n: [3, 2] }],
  ], 1],
  ["game", "The first date was a workout", (h) => `He took her to the gym. ${h(1) === 0 ? "It was the only place he could think of without the whistle." : "He thought it was going well."} She out-lifted him on the leg press, twice. ${h.up > 0 ? "The players have never trained harder." : "The players have stopped being afraid of him."} He has asked you if that is allowed.`, [
    ["Hire her", { cash: -0.3, tm: 4 }, "Miss Bev runs the squat rack from six to eight and the eggs from eight on. Nobody skips either.", { n: [3, 3] }],
    ["Tell him to cook for her", { room: 4, integ: 1, dq: -1 }, "He makes one egg. He salutes it. She eats the entire thing and asks for his name again, softly this time.", { n: [3, 3] }],
    ["Tell him to get stronger", { dq: 2, tm: -3 }, "He does. Everyone has to. It is a bad week to be a freshman.", { n: [3, 3] }],
  ], 1],
  ["", "They have broken up over a casserole", "He called it \"dense.\" He meant it as the highest praise he has. The dining hall has served nothing but cold cuts since Tuesday, and the squat rack has been silent. Sixty-five men are hungry and sad.", [
    ["Explain him to her", { hrs: -4, room: 4 }, "You bring a glossary. \"Dense\" is on page one, under \"love.\" She reads it standing up.", { n: [3, 4] }],
    ["Have the line apologize", { room: 5, oq: -2 }, "Eleven men, one song, no rehearsal. She lets them finish because she can see how much it means to {ol}.", { n: [3, 4] }],
    ["Order pizza until it is over", { cash: -0.3, tm: 3 }, "It takes six days. On the seventh there is one casserole on the counter with his name on it, and a fork standing straight up in it.", { n: [3, 4] }],
  ], 1],
  ["", "There is going to be a wedding", (h) => `It is in the weight room. The vows are timed. ${h(2) === 0 ? "The bride can bench the groom, and will." : "The players are the caterers."} They would like you to marry them. You got a license on the internet in eleven minutes, and now you have to write something.`, [
    ["Keep it short", { room: 5, xp: 15 }, "\"Do you?\" They do. \"Then get after it.\" It is the best thing you have ever said.", { end: "The strength coach married Miss Bev in the weight room. The soup has been better ever since, and so has he." }],
    ["Speak from the heart", { room: 3 }, "", { r: [0.6, { fans: 5 }, { ad: -2 }, "You talk about soup, and standing in line for the right thing. {dc} has to go outside.", "You somehow get onto punt coverage. You are on it for a while. Everyone sits down."], end: ["You married the strength coach and Miss Bev with a speech about soup. {dc} still cannot talk about it.", "You married the strength coach and Miss Bev, and eleven minutes of it were about punt coverage."] }],
  ], 0],
]);

SAGA("odd", { n: "Room 214", of: 4, p: 1, w: 4, x: { b: "k" } }, [
  ["dl", "Housing has made a mistake", "{p} and {b} have been put in the same room. One of them weighs more than the other one and his bed. {b} alphabetizes his tea. {l} has never closed a door that was not locked.", [
    ["Move them apart", { pm2: 5, pm: -3, hrs: -3 }, "It takes one form. That night {l} knocks on {b}'s new door and says, \"It's too quiet.\"", { n: [2, 2] }],
    ["Leave them to it", { room: 2, pm2: -4 }, "There is a schedule on the fridge by dinner. {l} has a color. It is \"loud.\"", { n: [2, 2] }],
  ], 1],
  ["", "{l} has read the tea book", (h) => `${h(1) === 0 ? "He moved back in by himself. He carried the bed." : "All of it, in one night."} He now has a favorite, and it is chamomile. {b} has started lifting. Yesterday he picked up a chair and yelled at it. ${h.up > 0 ? "Both of them are playing well." : "It is the only thing going well around here."}`, [
    ["Let it cook", { pm: 6, pm2: 6, room: -1 }, "They have a handshake now. It has a step where you wait four minutes for it to steep.", { n: [3, 3] }],
    ["Put {b} on the punt block", { sat: 1, fans: 3, pm2: -3 }, "He is thrown at the line like a dart. He gets a finger on it. He has had the finger framed.", { n: [3, 3] }],
    ["Have {l} teach the class", { room: 5, dq: -1 }, "Nine linemen hold tiny cups. Nobody breaks one. {dc} cries in the hall.", { n: [3, 3] }],
  ], 0],
  ["", "Somebody made fun of {b}", "It was at a party, and it was about the tea. {l} picked the man up, carried him outside, and set him down in a shopping cart, facing traffic, unharmed. The man's father is a trustee.", [
    ["Sit {l} for a week", { sus: 1, integ: 5, pm: -6 }, "{b} sits next to him in the stands, in full uniform, holding two cups.", { n: [3, 4] }],
    ["Call the trustee yourself", { ad: -4, pm: 10 }, "He is quiet for a second. \"He really set him down gently?\" he says. \"In the cart?\"", { n: [3, 4] }],
    ["Make the man apologize", { room: 5, boost: -4 }, "He does, in the cart. {b} accepts and gives him a sampler.", { n: [3, 4] }],
  ], 1],
  ["", "They have to give the room back", (h) => `The year is almost over. ${h(3) === 0 ? "They have never once missed a Tuesday, not even in the stands." : "Everybody on campus knows the shopping cart story."} {b} has found {l} sitting on the floor with the tea book, not reading it. They would both like to know if there is a form for next year.`, [
    ["Sign the form", { pm: 10, pm2: 10 }, "It is not a real form. You drew the boxes yourself. Both of them initial it.", { end: "{p} and {b} kept Room 214 to the end. The door still does not close. There is a kettle in the trophy case." }],
    ["Give them the player lounge", { room: 5, cash: -0.2, pm: 4 }, "Tea is at four. It started with two men. There are forty now, and a waiting list for the good chair.", { end: "{p} and {b} serve tea to forty football players every day at four. It started as a housing mistake." }],
  ], 0],
]);

SAGA("backupmom", { n: "Vote for {l}", of: 4, p: 1, w: 4, a: ["Deborah", "Charlene", "Yvette", "Rhonda", "Gwendolyn"] }, [
  ["qb bench", "There are signs all over town", "They say VOTE {L}. {p} is your backup quarterback. It is not an election. His mother, {a}, has eleven volunteers and an office above the bakery.", [
    ["Call her", { hrs: -3, xp: 15 }, "\"I am so glad you called,\" she says. \"Can we put you down as undecided?\"", { n: [2, 2] }],
    ["Have {l} call her off", { pm: -7, room: 2 }, "\"Mom,\" he says. That is as far as he gets. She has him on speaker, in front of the volunteers.", { n: [2, 2] }],
    ["Put up signs for {qb}", { fans: 5, room: -3 }, "{qb}'s poll numbers jump four points. You are ashamed of how good it feels.", { n: [2, 2] }],
  ], 1],
  ["game", "There has been a debate", (h) => `At the bakery. {af} spoke for an hour. {qb} was represented by an empty chair, and ${h.up > 0 ? "the chair won, because the team is winning." : "the chair lost badly, because the team is losing."} {l} is wearing a hat pulled down to his chin.`, [
    ["Give {l} a series on Saturday", { pm: 13, oq: -2, fans: 3 }, "He goes three for four. She holds a victory party. The cake says A MANDATE.", { n: [3, 3] }],
    ["Ask {l} what he wants", { pm: 6, integ: 2, hrs: -2 }, "\"I want her to come to one game,\" he says, \"and just watch it.\"", { n: [3, 3] }],
    ["Announce {qb} is the man", { oq: 2, pm: -8, boost: 1 }, "She demands a recount. There was no count.", { n: [3, 3] }],
  ], 1],
  ["game", "{af} has gone negative", "The new signs say WHAT IS {qb} HIDING? It turns out to be a mild fear of geese. {qb} has read it on the bus, in front of everyone. {l} has taken down forty of the signs by himself, at night.", [
    ["Make {l} a captain", { pm: 10, cap: 1, room: 3, oq: -1 }, "\"For the signs,\" you tell the team. Nobody asks which signs.", { n: [3, 4] }],
    ["Give her a real job", { cash: -0.2, boost: 5, room: -2 }, "She sells out the upper deck in nine days. There are ribbons, and there is a phone bank.", { n: [3, 4] }],
    ["Let {qb} respond", { room: 3, pm: -4 }, "He holds up a goose. He is shaking. It is the bravest thing any of you have ever seen.", { n: [3, 4] }],
  ], 2],
  ["home", "She came to a game", (h) => `She sat in Row 30 with no signs. ${h(3) === 1 ? "She left the phone bank for it." : "She brought {qb}'s mother a coffee."} {l} did not play. He held the clipboard and pointed at things. Afterward she said, "He looked happy." She said it like she had lost something.`, [
    ["Tell her what he does", { hrs: -4, pm: 8, room: 2 }, "You take her through it: the signals, the coverage, the freshman he talked down. She writes it on the back of a VOTE sign.", { end: "{a} ran a whole campaign to get {p} on the field. She ended it the day she saw what he does on the sideline." }],
    ["Play him next week", { pm: 13, oq: -2, fans: 4 }, "He gets eleven snaps. She does not cheer once. She is holding {qb}'s mother's hand too hard.", { end: "{p} won no elections. He got eleven snaps, and his mother missed most of them with her eyes shut." }],
  ], 0],
]);
SAGA("prof", { n: "Professor against football", of: 4, w: 4, a: ["Imogen", "Prudence", "Cordelia", "Beatrix", "Millicent"] }, [
  ["", "A professor wants football cancelled", "Dr. {a} teaches Latin. She has forty thousand signatures and a chart. She has never seen a game. She has asked for ten minutes of your time and brought her own chair.", [
    ["Hear all ten minutes", { hrs: -4, integ: 3 }, "She is right about four things and wrong about one. The one is what a down is.", { n: [3, 2] }],
    ["Dare her to come once", { fans: 3, ad: -2 }, "\"I shall bring a book,\" she says.", { n: [3, 2] }],
    ["Send her the revenue sheet", { ad: 4, fans: -2 }, "She sends it back graded. It is a C. You left out a column, and she found it.", { n: [3, 2] }],
  ], 2],
  ["", "She has seen a game", (h) => `She did bring a book. ${h.up > 0 ? "You won, and she did not turn a page after the first quarter." : "You lost, and she took it very hard for someone who hates it."} She has written you four pages about the trap block. She calls it "a small, perfect lie."`, [
    ["Show her the film room", { oq: 1, hrs: -4 }, "She watches the same trap block eleven times. \"He WANTS him to come,\" she says, gripping {oc}'s arm.", { n: [3, 3] }],
    ["Ask her to drop the petition", { ad: 3, xp: 10 }, "\"Certainly not,\" she says. \"One may love a thing and still count its concussions.\" You put that on the wall.", { n: [3, 3] }],
    ["Send the linemen to Latin", { integ: 4, room: 2, oq: -1 }, "{ol} gets a B. He now calls every pancake block \"veni.\"", { n: [3, 3] }],
  ], 1],
  ["game", "Dr. {a} has renamed your plays", "In Latin. {oc} thinks it is brilliant, because {o} cannot steal what it cannot spell. {qb} would like to just say \"Blue 40.\" The trap is now called Mendacium.", [
    ["Go to Latin", {}, "", { r: [0.55, { oq: 4 }, { oq: -3 }, "Their linebackers look at each other. {qb} says \"nunc\" and hands off, and there is nobody home.", "Half the team goes left and half goes to Rome."], n: [4, 4] }],
    ["Latin on third down only", { oq: 1, room: 2, tm: -1 }, "It gives every third down the feeling of a funeral, in a good way.", { n: [4, 4] }],
    ["Keep it in English", { room: 3, fans: -2 }, "She sighs. \"Barbari,\" she says, with real affection.", { n: [4, 4] }],
  ], 2],
  ["", "The petition is at your door", (h) => `All forty thousand names. ${h(2) === 1 ? "She never dropped it, as promised." : "She says it has done its work."} She will trade it to you for two things: a second trainer on the sideline, and a season ticket on the aisle, because she gets excited.`, [
    ["Give her both", { cash: -0.5, integ: 6, room: 3 }, "The new trainer catches something in the first week that the old one might not have. Dr. {a} says nothing, and buys a foam finger.", { end: "Dr. {a} tried to cancel football and ended up with a season ticket and a foam finger. The second trainer is still on the sideline." }],
    ["The ticket only", { fans: 4, integ: -4 }, "She takes it. She sits on the aisle every week, watching the sideline instead of the ball, and writing down numbers.", { end: "Dr. {a} has not missed a game since. She is counting something, and she will let you know." }],
  ], 1],
]);

SAGA("mascot", { n: "Who is in the suit", of: 4, w: 4 }, [
  ["win", "The mascot did a backflip", "He has been the mascot for six years and has never done a backflip. He stuck it. The boy who wears the suit was in the hospital having his tonsils out at the time.", [
    ["Demand the head comes off", { fans: -4, xp: 10 }, "He looks at you, does a second backflip, and leaves through a window.", { n: [2, 2] }],
    ["Say nothing, enjoy it", { fans: 4, integ: -1 }, "Attendance goes up. People have started bringing scorecards for him.", { n: [2, 2] }],
    ["Leave cookies out", { room: 3, hrs: -1 }, "They are gone in the morning. There is a thank-you note in excellent handwriting.", { n: [2, 2] }],
  ], 1],
  ["home", "He has rushed the field", (h) => `${h.up > 0 ? "The team keeps winning, and the suit gets the credit." : "The team has been losing, and he is the only one hitting anybody."} Last week he chased down a loose dog, a loose balloon and a man selling fake hats. {rb} says his form is textbook. {rb} has asked if he has eligibility.`, [
    ["Time him in the forty", { xp: 20, room: 2 }, "4.6, in the suit, with the tail. {oc} has to sit down.", { n: [2, 3] }],
    ["Have security follow him", { ad: 2, fans: -3 }, "They lose him in the chapel. All of them report feeling \"watched over.\"", { n: [2, 3] }],
    ["Put him on the team poster", { fans: 6, room: -3 }, "He is in the middle. Your captains are holding his tail.", { n: [2, 3] }],
  ], 0],
  ["", "It is the provost", "You saw her in the tunnel with the head under her arm. She is fifty-eight. She was a gymnast. She said, \"Forty years of committee meetings, Coach,\" and she did not say anything else, and she did not have to.", [
    ["Keep her secret", { ad: 5, integ: -2 }, "She approves your travel budget in one minute. On the form, under \"comments,\" there is a small paw print.", { n: [3, 4] }],
    ["Get her a better suit", { cash: -0.3, fans: 5, ad: 1 }, "It has vents, and it has springs. The insurance man has been told it is a couch.", { n: [3, 4] }],
    ["Ask her to stop", { integ: 4, ad: -4 }, "She thinks about it. \"No,\" she says, and leaves by the window.", { n: [3, 4] }],
  ], 0],
  ["home", "The head came off", (h) => `It was the third backflip, at midfield, in front of everybody. ${h(3) === 1 ? "It was the springs." : "She stuck the landing."} The whole stadium is looking at the provost. Nobody is making a sound. She is looking at you.`, [
    ["Start clapping", { fans: 8, ad: 2, room: 2 }, "You are alone for one second. Then you are really not alone.", { end: "The mascot turned out to be the provost. You clapped first. She still does the backflip on Senior Day." }],
    ["Run out with the head", { fans: 4, ad: 4, room: -1 }, "You put it back on her, very gently, like a crown. She does one more. Everyone agrees never to have seen it.", { end: "A whole stadium knows who was in the mascot suit, and not one of them will tell you." }],
  ], 1],
]);

SAGA("babyd", { n: "The due date", of: 4, p: 1, w: 4, a: ["Jasmine", "Tiana", "Renata", "Corrine", "Noelle"] }, [
  ["sr star", "{p} is going to be a father", "He told you standing up. He and {a} are happy and scared, in that order and then the other one. It is due during the season. He has already read half of one book, and he has questions about the wrong half.", [
    ["Tell him what you know", { hrs: -4, pm: 11 }, "You know very little. You tell him that. He writes it down.", { n: [3, 2] }],
    ["Tell the team", { room: 5, pm: -3 }, "There is a silence. Then forty men start giving advice at the same time, and none of them have children.", { n: [3, 2] }],
    ["Ask about the date", { pm: -8, dq: 1 }, "He tells you. It is a home game. You both look at the calendar for a bit too long.", { n: [3, 2] }],
  ], 1],
  ["", "They are practicing on a football", (h) => `Every man has to carry one all day and not put it down. It was {l}'s idea. ${h.up > 0 ? "Nobody has fumbled in weeks." : "It is not helping the score, but nobody has fumbled."} {ol} has named his. {ol} has taken his to the doctor.`, [
    ["Join in", { room: 5, ad: -2 }, "Yours is in a sling at the press conference. You burp it by accident, from habit.", { n: [3, 3] }],
    ["Make it a graded drill", { oq: 2, tm: -2 }, "Two men fail. {k} left his at a restaurant and had to go back, crying.", { n: [3, 3] }],
    ["Give {l} the week off", { pm: 9, sus: 1, integ: 2 }, "He puts together a crib. It has one extra piece. He keeps the extra piece in his wallet, just in case.", { n: [3, 3] }],
  ], 0],
  ["game", "It is Saturday, and it is early", "{af} called from the car. It is three weeks early and kickoff is in ninety minutes. {l} is half taped. He has not asked. He is looking at the door, and then at you, and then at the door.", [
    ["Give him your keys", { pm: 18, sus: 1, room: 5 }, "He goes in cleats. You hear them all the way down the hall, and then you hear him start to run.", { n: [3, 4] }],
    ["Call a police escort", { pm: 14, sus: 1, fans: 4, integ: -1 }, "Two motorcycles, one cornerback's truck, and a tuba player who was in the way. He makes it by four minutes.", { n: [3, 4] }],
    ["Ask what she wants", { pm: 8, integ: 2, sat: -1 }, "She says, \"Tell him to play the first half and drive like his mother.\" He does both.", { n: [3, 4] }],
  ], 0],
  ["", "She weighs seven pounds and one ounce", (h) => `${h(3) === 2 ? "He got there at halftime, in pads, and she was born eleven minutes later." : "He was there for all of it."} Her name is Touchdown. That is a joke. {af} let him say it to you once. They have brought her to practice, and sixty-five men have gone completely silent and are holding out their hands.`, [
    ["Let everyone hold her", { room: 8, dq: -1, hrs: -3 }, "She goes down the line like a snap. The last man is {dl}. She sneezes. He has to go and stand by the fence.", { end: "{p}'s daughter came to practice at nine days old. Sixty-five men passed her down the line, and nobody fumbled." }],
    ["Name a drill after her", { pm: 10, room: 3 }, "It is ball security. It is the only one nobody has ever complained about.", { end: "There is a ball security drill here named after {p}'s daughter. She was nine days old when she watched the first one." }],
  ], 0],
]);

SAGA("capsule", { n: "The time capsule", of: 4, w: 3 }, [
  ["", "They dug up a box under the fifty", "It is from 1962. There is a leather helmet, a menu and a sealed letter addressed to \"The Coach.\" On the back it says NOT UNTIL YOU ARE DESPERATE.", [
    ["Open it now", { xp: 25, room: -1 }, "\"You opened it early,\" it says. \"They always do. Go and look under the ice machine.\"", { n: [3, 2] }],
    ["Wait", { room: 4, ad: 1 }, "It sits on your shelf. At night, you are fairly sure, it moves a little closer to the edge.", { n: [3, 2] }],
    ["Give it to the library", { integ: 3, fans: -1 }, "The archivist sends it back with gloves on. \"It says it is for you,\" she says, and will not come in.", { n: [3, 2] }],
  ], 1],
  ["game", "The letter knows things", (h) => `${h(1) === 0 ? "It was under the ice machine: page two." : "You opened it at one in the morning."} "By now you have ${h.up > 0 ? "won some, and you think it is you" : "lost some, and you think it is you"}," it says. "It is the left guard." You go and look at the film. It is the left guard.`, [
    ["Move the left guard", { oq: 2, room: -2 }, "He is relieved. \"I have been waiting for somebody to say it,\" he says, \"since August.\"", { n: [4, 3] }],
    ["Read page three", { xp: 20, hrs: -3 }, "Page three is a pie recipe, and it is underlined twice. {oc} makes it. It fixes something, but not the guard.", { n: [4, 3] }],
    ["Refuse to obey a box", { room: 3, dq: -1 }, "The leather helmet falls off the shelf. Nobody was near it.", { n: [4, 3] }],
  ], 2],
  ["", "The man who wrote it is alive", "He is ninety-four. He lives two towns over, and he was never the coach. He was the water boy. He had been watching from the bench for four years with nobody asking him anything.", [
    ["Go and ask him something", { hrs: -6, xp: 25, dq: 1 }, "He talks until dark. He is right about your nickel package, and he has never heard the word \"nickel.\"", { n: [4, 4] }],
    ["Bring him to practice", { room: 6, oq: -1 }, "He hands out the water himself. Players who never get thirsty get in line.", { n: [4, 4] }],
    ["Send a car and a jersey", { cash: -0.2, fans: 5 }, "It says WATER on the back. He wears it to church.", { n: [4, 4] }],
  ], 1],
  ["", "They want to bury a new one", (h) => `The box goes back under the fifty for another sixty years. ${h(3) === 1 ? "The water boy has already put in a cup." : "The water boy has sent a dime."} There is room for one letter, addressed to a coach who has not been born yet.`, [
    ["Tell the truth", { integ: 4, xp: 20 }, "\"It was the left guard for us, too,\" you write. \"Ask the water boy. Also, stay away from Birmingham.\"", { end: "There is a letter from you under the fifty. It cannot be opened for sixty years, or until somebody is desperate." }],
    ["Let the team write it", { room: 6 }, "Sixty-five sentences. Eleven of them are about lunch. One, with no name on it, just says \"I was happy here.\"", { end: "The team wrote the letter that is buried under the fifty. One line of it just says \"I was happy here.\"" }],
  ], 0],
]);

SAGA("ring", { n: "The ring", of: 3, p: 1, w: 4, a: ["Vanessa", "Tasha", "Elena", "Bria", "Camille"] }, [
  ["jr", "{p} has lost an engagement ring", "He hid it in a football so he could surprise {a}. The football went out with the practice bag. There are two hundred and eleven footballs, and one of them rattles.", [
    ["Shake every ball", { room: 6, oq: -2 }, "The whole team lines up and listens to footballs. Somebody walks by, looks, and keeps walking.", { n: [2, 2] }],
    ["Practice as normal", { pm: -8, sat: 1 }, "He flinches at every kickoff. He is, it has to be said, following the ball beautifully.", { n: [2, 2] }],
    ["Weigh them", { hrs: -2, pm: 6, integ: 1 }, "The physics department comes over with a scale and a grant. Ball 88 is four grams heavy. It is just a heavy ball.", { n: [2, 2] }],
  ], 1],
  ["game", "It is in the game bag", (h) => `The balls were packed for Saturday. ${h.up > 0 ? "The last game ball was given to a child in Section 4. That one did not rattle. He checked." : "Nobody has kicked it into the stands yet, that you know of."} The officials pick which ones get used. {k} has said, unhelpfully, that he thinks he "felt something" on a kickoff.`, [
    ["Tell the officials", { integ: 3 }, "", { r: [0.6, { pm: 9 }, { pm: -5, ad: -2 }, "The head referee stops, takes off his hat, and shakes all twelve himself.", "He says it is the finest attempt to doctor a football he has heard in thirty years."], n: [2, 3] }],
    ["Tell {k} to kick gently", { pm: 4, fans: -3 }, "He pooches every one. {dc} ages. Between kicks the whole coverage team can be seen listening.", { n: [2, 3] }],
    ["Tell {af} everything", { pm: -6, integ: 2, room: 2 }, "She laughs so hard that she has to sit on the bench. Then she says, \"So he was going to ask.\"", { n: [2, 3] }],
  ], 0],
  ["", "It rattles", (h) => `{wr} dropped a ball in the hallway and it jingled. The whole building stopped. ${h(2) === 2 ? "{af} is already on her way over, pretending not to know." : "{af} is in the parking lot, waiting to drive him to dinner."} {l} is holding the football. He cannot get it open.`, [
    ["Hand him your knife", { pm: 12, room: 3 }, "He asks her with a flat football in one hand. \"You killed it,\" she says, and then she says yes.", { end: "{p} proposed to {a} with a ring he had to cut out of a football. The football is on the mantel." }],
    ["Have him throw it to her", { pm: 9, fans: 4 }, "", { r: [0.65, { room: 4 }, { pm: -4 }, "She catches it, shakes it once, and says yes before he has crossed the lot.", "It goes over her head and under a bus. She says yes anyway. The bus is very late."], end: ["{p} threw {a} a football that rattled. She caught it, and she caught on.", "{p} overthrew his own proposal. {a} said yes, and forty people waited for the bus to move."] }],
  ], 0],
]);

SAGA("heir", { n: "The walk-on with the nice shoes", of: 3, p: 1, w: 3 }, [
  ["bench", "{p}'s father is outside with a helicopter", "{l} never mentioned it. He eats leftovers and drives a car with three doors. His family owns, it turns out, \"most of the cement.\" His father would like him to come home and be in cement.", [
    ["Tell {l} it is his call", { pm: 9, integ: 2, boost: -3 }, "He stays. The helicopter waits another hour with the engine on, which is a kind of sentence.", { n: [3, 2] }],
    ["Give the father a tour", { boost: 7, pm: -8 }, "He looks at your stadium and says, \"That is not our cement.\" He says it the way other men say \"divorce.\"", { n: [3, 2] }],
  ], 0],
  ["", "The locker room has questions", (h) => `Everyone knows now. ${h(1) === 1 ? "The tour did not help." : "He told them himself, badly."} He has been splitting his leftovers with {ol} for two years. {ol} is doing the math. ${h.up > 0 ? "It is a loose room, and they are mostly laughing." : "It is a tight room, and nobody is laughing."}`, [
    ["Have him buy dinner", { room: 5, pm: -3 }, "He pays with a card made of metal. It is heavier than the kicker. Everyone passes it around.", { n: [3, 3] }],
    ["Have him explain himself", { pm: 7, room: 1, dq: -1 }, "\"Here somebody yells at me when I do it wrong,\" he says. \"At home they just buy another one.\"", { n: [3, 3] }],
    ["Tell them to drop it", { room: -4, dq: 2 }, "They drop it. {ol} stops eating with him, and that is worse than anything anyone could have said.", { n: [3, 3] }],
  ], 1],
  ["", "A truck has backed up to the stadium", (h) => `It is cement. A lot of it. There is a card from {l}'s father: "For the east ramp. It has been bothering me." ${h(1) === 1 ? "He has bothered to come himself, in boots." : "He has not said sorry, but the ramp is very smooth."} {l} is watching him work from the tunnel.`, [
    ["Send {l} down there", { pm: 13, boost: 4, hrs: -3 }, "They do not talk. They level it, side by side, for three hours. {l}'s father corrects his grip once, and yells.", { end: "{p}'s father poured the east ramp himself, and {p} helped him level it. There are two handprints near the bottom." }],
    ["Name the ramp for {l}", { boost: 6, ad: 2, room: -2 }, "It is the only thing here with his name on it. He walks around it for a month.", { end: "{p} never started a game here. The east ramp is named after him, and it is perfect cement." }],
  ], 0],
]);

SAGA("intern", { n: "The coordinator's nephew", of: 4, w: 3, a2: ["Dexter", "Milo", "Chip", "Barnaby", "Teddy"] }, [
  ["", "{oc} hired his nephew", "{a2} is twenty. He was told to \"get coffee and stay out of the way.\" He misheard, and he has been getting copies. There are nine thousand copies of the punt return.", [
    ["Fire him by Friday", { oq: -1, room: 2 }, "{oc} says he will tell him. He does not. The copies continue.", { n: [3, 2] }],
    ["Give him one real job", { hrs: -2, xp: 10 }, "He is in charge of the sideline umbrella. He sleeps with it.", { n: [3, 2] }],
    ["Use the copies", { dq: 1, ad: -1 }, "You wallpaper the defense's hallway. By Thursday every man on the team can return a punt.", { n: [3, 2] }],
  ], 0],
  ["game", "He sent the headset to the cleaners", (h) => `All of them. They came back pressed. ${h.up > 0 ? "You are winning, so {oc} is calling it a character." : "You are losing, so {oc} has started calling him \"my wife's side.\""} You have hand signals, a whiteboard and {a2f}, who says he can run very fast between people.`, [
    ["Let him run the plays in", {}, "", { r: [0.5, { oq: 3, room: 2 }, { oq: -3 }, "He never gets one wrong. It turns out that nobody had ever told him anything clearly before.", "He forgets the last word each time. The last word is usually the play."], n: [3, 3] }],
    ["Borrow the band's radios", { fans: 3, oq: -1 }, "You can hear both. You call a screen and the trombones go left.", { n: [3, 3] }],
    ["Buy new headsets", { cash: -0.4, room: 1 }, "{a2f} carries them in with two hands, breathing through his mouth, like they are a birthday cake.", { n: [3, 3] }],
  ], 1],
  ["", "{a2f} found something in the copies", "He finally read one. All nine thousand have the same mistake: on every punt this year, your wing has lined up offside by a foot. Nobody has ever called it. He is holding the page and he has gone white.", [
    ["Fix it quietly", { integ: -2, dq: 2 }, "The wing moves back a foot. He says the world looks different from there.", { n: [3, 4] }],
    ["Report it yourself", { integ: 7, fans: -3 }, "The league did not know either. They thank you in a way that suggests a new rule.", { n: [3, 4] }],
    ["Say his name in the meeting", { room: 4, xp: 10, dq: 1 }, "Everybody turns around. {oc} looks like a man whose horse has started to talk.", { n: [3, 4] }],
  ], 0],
  ["", "Another school wants the nephew", (h) => `They have offered him a real desk. ${h(3) === 2 ? "He says he would rather stay where people know his name." : "He says nobody has ever offered him a desk."} {oc} is pretending to read a wall. He would like you to handle this, and he would like the boy to stay.`, [
    ["Match the desk", { cash: -0.3, oq: 2 }, "It is by the copier. He cries on it. The first thing he does is unplug the copier.", { end: "{a2} was hired to stay out of the way. He has a desk here now, by the copier, which is unplugged." }],
    ["Send him with a letter", { integ: 3, room: 2 }, "\"He will do exactly what you tell him,\" you write, \"so think about it first.\"", { end: "{a2} left for a real job with nine thousand copies of the punt return. He will be a head coach in ten years." }],
  ], 1],
]);

SAGA("vet9", { n: "Sergeant, on staff", of: 3, w: 3 }, [
  ["", "The therapy dog is a bad dog", "He was sent over by the counseling office to keep the team calm. He has bitten a tackling sled and stolen {dc}'s lunch every day for a week. He sat on {cb} and would not get off. The team is, in fact, very calm.", [
    ["Send him back", { room: -4, integ: 2 }, "The counseling office does not answer the door. You can see them through the blinds, lying on the floor.", { n: [3, 2] }],
    ["Give him a whistle", { room: 5, dq: -1 }, "It is on his collar. He chews it, and it goes off, and everybody runs.", { n: [3, 2] }],
    ["Assign {dc} to him", { dq: 2, room: 2, ad: -1 }, "They stare at each other all through Tuesday. On Wednesday they are wearing the same expression.", { n: [3, 2] }],
  ], 1],
  ["game", "He knows who is sad", (h) => `He walked past fifty men and lay down on {wr}'s feet. {wr} said he was fine. The dog did not move. ${h.up > 0 ? "It was after a win, too." : "It has been that kind of month."} An hour later {wr} was on the phone with his sister for the first time in a year.`, [
    ["Follow the dog around", { room: 6, hrs: -4 }, "You learn four things about your team that you should have known already. You write down what he does.", { n: [4, 3] }],
    ["Bring him on the road", { tm: 3, ad: -3 }, "He gets his own seat. He bites the pilot, but in passing.", { n: [4, 3] }],
    ["Leave him to work", { xp: 15, room: 2 }, "On Thursday he lies down on your feet. You tell him you are fine.", { n: [4, 3] }],
  ], 2],
  ["", "He is retiring", (h) => `He is eleven, and his hips are bad. ${h(2) === 2 ? "He still checks your feet every Thursday." : "He still takes {dc}'s lunch, but now he waits for {dc} to hand it to him."} The counseling office says that he can go to a family. Sixty-five people have filled out the form. So has {dc}.`, [
    ["Give him to {dc}", { dq: 3, room: 2 }, "They leave in one truck, both looking straight ahead. {dc} packs two lunches now.", { end: "Sergeant, the worst therapy dog in the state, went home with {dc}. Nobody has ever seen {dc} so calm." }],
    ["Keep him at the building", { room: 6, cash: -0.2 }, "He has a bed by the ice machine. When a freshman has a bad day, you tell him to go and get some ice.", { end: "Sergeant retired to a bed by the ice machine. If you are having a bad day here, somebody will send you for ice." }],
  ], 1],
]);

SAGA("bigbet", { n: "The mayor's bet", of: 3, w: 3, a: ["Gail", "Lorna", "Trudy", "Francine"] }, [
  ["home", "The mayor made a bet about you", "Mayor {a} promised a radio host that if you lose twice before Thanksgiving she will wrestle a hog on Main Street. She would like to know, privately, how the offense looks.", [
    ["Tell her the truth", { integ: 3, oq: -1 }, "She goes quiet. Then she asks how much hogs weigh, and whether they \"know things.\"", { n: [3, 2] }],
    ["Tell her not to worry", { fans: 4, integ: -2 }, "She doubles the bet. It is now two hogs, or one hog and the city manager.", { n: [3, 2] }],
    ["Offer to take her place", { room: 5, ad: -3 }, "\"The coach will wrestle the hog,\" says the radio, before you have hung up.", { n: [3, 2] }],
  ], 0],
  ["", "The hog has arrived", (h) => `He came early. His name is Senator. ${h.up > 0 ? "You have been winning, and he looks disappointed." : "You have been losing, and the whole town is being very nice to him."} He is living behind City Hall and has eaten a parade banner. Mayor {af} has started doing push-ups in the window.`, [
    ["Send the strength coach", { hrs: -2, fans: 4 }, "He trains the mayor. Then he trains the hog, \"to be fair.\" You should have been more specific.", { n: [3, 3] }],
    ["Have {ol} spar with the hog", { fans: 5, room: 2, oq: -1 }, "It is a draw. They have deep respect for each other. {ol} has stopped eating bacon.", { n: [3, 3] }],
    ["Stay out of it", { oq: 1, fans: -2 }, "You prepare for football. It feels, for the first time, like the less important event.", { n: [3, 3] }],
  ], 2],
  ["", "The whole town is on Main Street", (h) => `Win or lose, they built a ring and sold the tickets. ${h.up > 0 ? "She won the bet. She says she trained for this, and she is doing it anyway." : "She lost the bet and she looks ready."} Senator is wearing a small cape. ${h(1) === 2 ? "Technically, you did offer to take her place." : "The mayor has asked you to be in her corner."}`, [
    ["Get in the ring with her", { fans: 7, ad: -3, room: 3 }, "It is over in nine seconds. Senator wins. He is gracious about it, and he lets you up.", { end: "You and Mayor {a} lost to a hog on Main Street in nine seconds. The hog is named Senator. He ran for council and got eleven percent." }],
    ["Work her corner", { fans: 4, xp: 20, boost: 2 }, "\"He leads with the left!\" you yell. She goes under him, and up, and the whole street loses its mind.", { end: "Mayor {a} pinned a hog on Main Street with you in her corner. She was re-elected with ninety percent." }],
  ], 1],
]);

SAGA("gnomes", { n: "Somebody is moving the gnomes", of: 3, w: 3 }, [
  ["", "There is a gnome on your desk", "It has a tiny headset on. There were none yesterday. {oc} has one too, and his is holding a play sheet. {dc}'s is facing the wall. {dc} has not asked why.", [
    ["Put it on the shelf", { room: 3, ad: -1 }, "In the morning it is back on the desk, and it has turned the page of your calendar.", { n: [3, 2] }],
    ["Throw it out", { dq: 1, room: -3 }, "There are four on Tuesday. One is in the trash can, looking up.", { n: [3, 2] }],
    ["Set up a camera", { cash: -0.1, xp: 15 }, "You get nine hours of a dark room. At 3:12 there is a small hand, and then a gnome in front of the lens.", { n: [3, 2] }],
  ], 0],
  ["game", "They have lined up", (h) => `Twenty-two of them, on the fifty, at dawn. ${h.up > 0 ? "They are in your formation. It is flattering." : "They are in your formation from Saturday. The left tackle has fallen over."} The other eleven are painted like {o}. {oc} got down on his stomach to look. "They've got us in Cover 3," he said.`, [
    ["Study the defense", { oq: 2, hrs: -3, ad: -1 }, "He counts the steps. He moves one gnome. \"There,\" he whispers. \"There it is.\"", { n: [3, 3] }],
    ["Move one, and wait", { room: 4, xp: 15 }, "By lunch it has moved back, and yours has a flag on it.", { n: [3, 3] }],
    ["Let the mower go", { dq: 1, fans: -3 }, "The groundskeeper turns off the engine. \"No sir,\" he says. He has never said that before.", { n: [3, 3] }],
  ], 1],
  ["", "It was the freshmen", (h) => `All of them, together, since August. They bought the first one because nobody had said hello to them. ${h(1) === 1 ? "They took it hard when you threw it out." : "They said it was the only way they could think of to be in the room."} They have one left. It is you. It is a very good likeness, and it looks tired.`, [
    ["Eat with them every Monday", { room: 6, hrs: -5, tm: 2 }, "The first Monday is quiet. By the third you cannot get a word in, and somebody has put a gnome in the soup.", { end: "The freshmen put gnomes all over the building because nobody had said hello. You eat with them on Mondays now." }],
    ["Give them the trophy case", { fans: 4, room: 4, ad: -2 }, "There is a shelf for each class now. Recruits ask about it before they ask about the trophies.", { end: "There are gnomes in the trophy case, one for every freshman. It is the first thing recruits ask about." }],
  ], 1],
]);

SAGA("hotline", { n: "{l} gives advice", of: 3, p: 1, w: 4 }, [
  ["sf", "{p} has a radio show", "It is midnight to one on the campus station. It is called \"Deep Middle,\" and people call him about their love lives. He tells all of them to stay back and keep everything in front of them. It works.", [
    ["Move it earlier", { pm: 4, sat: 1 }, "He is on at seven now, after the farm report. His first caller is a farmer. The farmer is also lonely.", { n: [3, 2] }],
    ["Call in, disguise your voice", { xp: 20, room: 2 }, "\"Coach,\" he says, after one word. \"Keep it in front of you.\"", { n: [3, 2] }],
    ["Cancel it until spring", { pm: -8, dq: 1 }, "The switchboard lights up anyway. People just breathe into it.", { n: [3, 2] }],
  ], 0],
  ["", "A woman calls every night", (h) => `She will not give her name. ${h(1) === 2 ? "She calls his dorm now." : "She says she is in love with a man who only talks about gaps."} ${h.up > 0 ? "Lately he has been in a wonderful mood, and she cannot get him to notice her." : "Lately he comes home late and stares at a wall."} {l} thinks he knows who the man is. He is looking at {dc}.`, [
    ["Let {l} tell {dc}", { dq: 2, pm: 5 }, "\"Coach, you are playing too far off,\" he says. {dc} goes gray, and then red, and then home.", { n: [3, 3] }],
    ["Tell {dc} to listen tonight", { dq: 1, hrs: -2, room: 1 }, "He listens in the truck, in the lot, with the lights off. He knows her voice after \"Hi.\"", { n: [3, 3] }],
    ["Protect the caller", { integ: 4, pm: 3, dq: -1 }, "{l} says nothing to anyone. That night he tells her, on the air, to blitz.", { n: [3, 3] }],
  ], 1],
  ["", "The last \"Deep Middle\"", (h) => `{dc} and his wife are in the booth, both of them, holding hands like people who have been told to. ${h(2) === 2 ? "She blitzed. He never saw it coming." : "He says he is learning to tackle the small things."} Every phone line is lit. {l} would like you to be the last caller.`, [
    ["Ask him a real question", { pm: 9, xp: 20 }, "You ask how you know when you are done. He thinks for a while. \"You'll be the last one to see it,\" he says. \"I'm deep. I see it.\"", { end: "{p}'s radio show saved at least one marriage. You were the last caller. He told you to keep it in front of you." }],
    ["Request a song", { room: 4, fans: 3 }, "You ask for something slow. {dc} dances. You did not know his arms could go up.", { end: "{p} ended \"Deep Middle\" with a slow song. {dc} danced, on the radio, and somehow everyone could hear it." }],
  ], 1],
]);

SAGA("feud", { n: "Space 14", of: 3, p: 1, w: 4, x: { b: "wr" } }, [
  ["rb", "Two men, one parking space", "{p} and {b} have both been assigned Space 14. Housing says it is a typo. {l} has started parking there at four in the morning. {b} has started sleeping there.", [
    ["Assign it to {l}", { pm: 6, pm2: -7 }, "{b} parks behind him. Now nobody can leave.", { n: [2, 2] }],
    ["Give it to the punter", { room: 4, pm: -4, pm2: -4 }, "The punter does not have a car. He puts out a lawn chair and brings a book.", { n: [2, 2] }],
    ["Race for it", { fans: 4, oq: -1 }, "Forty yards, one space. They tie. The photo is so close that it is hanging in the art building.", { n: [2, 2] }],
  ], 1],
  ["game", "It has reached the field", (h) => `{b} did not block for {l} on Saturday. He says he "saw it late." ${h.up > 0 ? "You won, so nobody else noticed." : "You lost, so everybody noticed."} {l} has since painted a 14 on {b}'s helmet, and then a car on top of it.`, [
    ["Handcuff them for a day", { room: 5, integ: -1 }, "They have to go to each other's classes. {b} passes {l}'s French quiz. {l} meets {b}'s grandmother, who likes him better.", { n: [3, 3] }],
    ["Bench them both a series", { room: 2, sat: -1, pm2: -5 }, "They sit at opposite ends of the bench. The bench tips.", { n: [3, 3] }],
    ["Paint a second 14", { cash: -0.1, pm: 4, pm2: 4, ad: -2 }, "It took one man nine minutes. You all stand around it, feeling very stupid.", { n: [3, 3] }],
  ], 0],
  ["home", "There is a car in Space 14", (h) => `It belongs to {b}'s grandmother. ${h(2) === 0 ? "She drove nine hours to see \"both of my boys.\"" : "She has heard about all of this and has come to end it."} She is sitting on the hood. She wants the two of them out here, now, and she would like you to come too.`, [
    ["Send all three of you", { pm: 8, pm2: 8, room: 2 }, "She makes them hold hands. She makes you hold hands. \"Now say what you did,\" she says, and you all do.", { end: "{p} and {b} fought over a parking space until {b}'s grandmother parked in it. It has her name on it now." }],
    ["Give her the space for good", { fans: 5, pm: 4, ad: -2 }, "She comes to every game after that. {l} walks her to her seat. {b} blocks for him like it is a religion.", { end: "Space 14 belongs to {b}'s grandmother. {p} walks her to her seat before every home game." }],
  ], 0],
]);
/* ---------- options only some coaches, or some men, are offered ---------- */
// ALSO(event, words that must be true, label, effects, result, extra)
const ALSO = (id, w, l, e, r, x = {}) => {
  const E = EV.find((q) => q.id === id);
  if (E) E.ch.push([l, "", e, r, { ...x, if: w }]);
};
ALSO("late", "cap", "Make him run it as captain", { room: 6, pm: -3 }, "He takes the whole team with him, in the dark, and apologizes at every pole. Nobody is late again until spring.");
ALSO("late", "scholar", "Have him write the time down", { integ: 2, pm: 3 }, "He hands you six pages on alarm clocks, with sources. Two of your coaches are quoted. Neither remembers saying it.");
ALSO("tutor", "clean", "Call the dean before lunch", { integ: 4, sus: 1, ad: 3 }, "She says nobody has ever called her first. She has a form for it that has never been used. It is dusty.");
ALSO("boost", "k", "Let your kicker answer him", { fans: 4, boost: -3 }, "They kick for it on Thursday. The nephew hits the band bus. It was parked behind him.");
ALSO("boost", "rich", "Buy the suite next to his", { cash: -1.5, room: 5, boost: -3 }, "You put the walk-ons in it. They have shrimp. They bang on the glass every time he sits down.");
ALSO("burner", "quiet", "Ask him to read it out loud", { room: 6, pm: -4 }, "It is the most he has ever said. By the third post the whole room is on its feet. {oc} asks for a copy.");
ALSO("presser", "champ", "Hold up one finger", { fans: 6, ad: 2 }, "It is the ring finger. You let the light catch it. The columnist writes 900 words about the ring.");
ALSO("presser", "hot", "Ask if he is hiring", { fans: 5, ad: -3 }, "He laughs, and then he looks at your face, and then he writes down a number.");
ALSO("crowd", "loved", "Send the seniors to the dorms", { fans: 6, tm: -2 }, "They knock on nine hundred doors. {qb} is invited to a birthday party and stays for the whole thing.");
ALSO("nil1", "loyal", "Remind him why he came", { pm: 6, room: 4 }, "He looks at the photo on your wall for a while. He is in it, he is nine, and he is holding a foam finger. The cousin drives home alone.");
ALSO("walkon", "rich", "Give one to all three seniors", { cash: -3, room: 12, fans: 4 }, "You read three names. Nobody hears the third one, because of the noise.");
ALSO("professor", "scholar", "Ask the professor to test him now", { integ: 3, pm: 8 }, "He takes it standing up, at the board. She gives him a B and an application to graduate school.");
ALSO("uniform", "tight", "Let the seniors vote", { room: 5, fans: 2 }, "They vote for the old ones, forty to none. Then they ask if they can keep the chrome for bowling.");
ALSO("sleep", "home", "Move his mother in for a week", { pm: 15, cash: -0.2 }, "She takes over the training table. He sleeps. So does everybody else.");
ALSO("bags", "loved", "Wear a bag yourself", { fans: 9, ad: -5 }, "You call the whole first half through two eyeholes. Your challenge flag comes out of a smaller bag.");
ALSO("rivcoach", "blow", "Send him your last score", { fans: 6, integ: -2 }, "It is on a receipt, itemized, with tax.");
ALSO("s_statue", "champ", "Offer them your hat", { fans: 7, ad: 2 }, "It is the one from the title game. It covers about one eyebrow. People stop to salute it.");
ALSO("s_costume", "dirty", "Send him to the inquiry", { integ: -5, room: 6 }, "The investigators ask the bear eleven questions. The bear shrugs very well.");
ALSO("s_vote", "loved", "Share the crown", { fans: 6, room: 3 }, "You wear it on odd days. She wears it on even days. She has asked for February.");
ALSO("s_oldman", "tight", "Ask the starters to decide", { pm: 12, room: 5, oq: -2 }, "They all put their hands up to give him theirs. He has to go and stand in the hall again.", { n: [2, "s_oldman2"], bk: 1 });
ALSO("s_yearbook", "rich", "Have capes made for everyone", { cash: -0.3, room: 9 }, "The plane lands. Sixty-five men in capes walk through the airport. A child is convinced for life.");
ALSO("s_uab1", "clean", "Ask the dragon nicely", { xp: 30, room: 2 }, "You write a letter. It comes back with one corner missing and the word \"NO\" in very good handwriting.");
ALSO("s_lost", "scholar", "Let him finish both", { pm: 9, xp: 10, sat: -1 }, "He will have two degrees and no knees. He says the parking is better over there.");
ALSO("s_leakplay", "tight", "Ask who took the selfie", { room: 4, xp: 10 }, "Nine men stand up at once to take the blame. It was {oc}.");
ALSO("s_allergic", "work", "Ask how he has managed", { pm: 8, room: 3 }, "\"I hold my breath,\" he says. You look at his average. You decide not to change a thing.");
ALSO("s_treas2", "clean", "Tell him everything", { integ: 6, ad: -2 }, "It takes an hour. He closes the folder and says you are the first one who ever did that. He asks if he can keep a pillow.");
ALSO("s_gus2", "tight", "Give him a headset", { dq: 3, room: 4, ad: -4 }, "He says \"foot\" nine times on Saturday. That is all he says. It is all you need.");
evInk(EV.filter((e) => e.src == null && e.ch.some((c) => c[1] === "")));
/* ---------- sideline decisions ---------- */
// The questions a coach gets on a Saturday, beside the ones about downs and points in game.js. Each kind comes once a game at most and about once a season.
// Every kind has two or three states of the world. The words on the card tell you which one it is; the right answer changes with it, and none of the options is best in all of them.
// k name. on: o you have the ball, d they do, a either. c(X): the facts it needs, or null when it does not fit now. h: headlines.
// s: [{x: what you see, v: {option: 1 right, 0 fair, -1 wrong}, if: when it can be true}]. o: {option: [label, what it means]}.
// g(option, q, C, X): what it does, through the same effects as every other call; q is 1, 0 or -1. d: what you do. t: {option: [told later if right, if wrong]}.
// n: snaps until it is told (default 6). w: how the call is graded. arc: which mini-game an option is, when it is one snap.
// {qb} {rb} {wr} {wr2} {te} {ol} {ol2} {dl} {lb} {cb} {sf} {k} are yours, with o in front theirs; {qb.} last name, {qb#} rating. ol and dl are the best of the line, ol2 the weakest starter.
const SIDE = [
  {
    k: "limp",
    on: "o",
    arc: { atk: "throw jump", bait: "jump throw", wait: "run" },
    c: (X) => (X.L.dn === 1 && X.L.y < 80 ? {} : null),
    h: ["{ocb} is limping", "Their corner is not moving right"],
    s: [
      { x: "He has not planted on his left foot since the last series, and nobody has gone over to help him. {wr} has noticed. {wr.} has noticed loudly.", v: { atk: 1, bait: 0, wait: -1 } },
      { x: "He is limping, and {osf} has slid ten yards over to stand behind him. It is a crowded limp. The other side is one man and some grass.", v: { atk: -1, bait: 1, wait: 0 } },
      { x: "{ocb.} limps after every run and sprints on every pass. His coach is not watching him. His coach is watching you.", v: { atk: 0, bait: -1, wait: 1 } },
    ],
    o: { atk: ["Go right at him", "Throw at his side this drive"], bait: ["Use him as bait", "Line up over him, throw away from him"], wait: ["Leave him alone", "Run your offense and keep watching"] },
    g: (k, q, C, X) => (k === "wait" ? [[X.u, "px", 4 * q, X.dv + 1]] : [[X.u, "px", 6 * q, X.dv], [X.u, "deep", 0.04, X.dv]]),
    d: { atk: "You circle {ocb.} and underline him.", bait: "You send {wr.} to stand in front of the limp.", wait: "You leave the limp alone." },
    t: {
      atk: ["Going at {ocb.} was right. He could not turn on that leg, and nobody came to help.", "It was a trap. {ocb.} was the cheese, and {osf.} was behind him with his arms folded."],
      bait: ["Two of them stood on one bad ankle all drive. The far side was wide open.", "Nobody bit. {ocb.} got a rest and a drink of water."],
      wait: ["{ocb.} just ran forty yards flat out. He was faking. You did not bite.", "Their trainer pulled {ocb.} a play later. The new man is not limping."],
    },
  },
  {
    k: "beat",
    on: "o",
    arc: { chip: "throw", roll: "throw", quick: "throw" },
    c: (X) => (X.L.dn < 3 && X.L.np > 12 ? { pid: X.m.ol2.i } : null),
    h: ["{ol2} is losing to {odl}", "{odl} keeps introducing himself to {qb}"],
    s: [
      { x: "{odl.} is going around the outside, fast, every time. {ol2.} is hugging the place where he used to be. {odl.} has not come inside once. Their corners are sitting on everything short.", v: { chip: 1, roll: 0, quick: -1 } },
      { x: "{odl.} is coming straight through the middle and bringing {ol2.} with him. Out wide it is quiet enough to read.", v: { chip: -1, roll: 1, quick: 0 } },
      { x: "It takes {odl.} three seconds to get home. {qb.} has been holding the ball for four, looking for something better.", v: { chip: 0, roll: -1, quick: 1 } },
    ],
    o: { chip: ["Chip him with the tight end", "{te.} hits him on the way out. One less receiver"], roll: ["Move the pocket", "{qb.} throws on the run, away from the middle"], quick: ["Get it out fast", "Short throws only, this drive"] },
    g: (k, q, C, X) => [[X.u, "px", 6 * q, X.dv + 1], ...(k === "quick" ? [[X.u, "sh", 0.3, X.dv]] : [])],
    d: { chip: "You put {te.} next to {ol2.} and tell him to be rude.", roll: "You start moving {qb.} out of the pocket.", quick: "You tell {qb.} to throw it before he likes it." },
    t: {
      chip: ["That chip block bought {qb.} two extra seconds. He looks like a man on a porch.", "The chip was on the outside. {odl.} kept coming up the middle. {te.} has blocked nobody, twice."],
      roll: ["Moving the pocket worked. {odl.} keeps arriving at an empty house.", "You rolled {qb.} right into him. {odl.} says thank you."],
      quick: ["The ball is gone before {odl.} gets his hand up. He has stopped running hard.", "They were sitting on the short stuff. {qb.} is throwing it fast, and to them."],
    },
  },
  {
    k: "ref",
    on: "o",
    arc: { clean: "run", same: "run" },
    c: (X) => (X.L.dn < 4 && X.L.ds > 4 && X.L.y > 14 && X.L.y < 84 ? {} : null),
    h: ["This crew loves its whistle", "The officials are having a big day"],
    s: [
      { x: "Every flag so far is for holding. {odl} falls down whenever a striped shirt looks at him. He is good at it. He may have trained.", v: { clean: 1, same: -1, count: 0 } },
      { x: "Every flag so far is for jumping early, and their whole front is leaning. One of them twitched when a man in row three sneezed.", v: { clean: -1, same: 0, count: 1 } },
      { x: "They have called it both ways, three each. {ol} says he can get away with a little more. The umpire just laughed at something {ol.} said.", v: { clean: 0, same: 1, count: -1 } },
    ],
    o: { clean: ["Hands inside, nothing cute", "Safer blocking, for this drive"], same: ["Block like you always block", "Change nothing"], count: ["Go to a hard count", "{qb.} yells. Somebody moves, theirs or yours, for five yards"] },
    g: (k, q, C, X) => {
      if (k !== "count") return [[X.u, "ry", 4 * q, X.dv], [X.u, "px", 4 * q, X.dv]];
      if (q > 0 || (q === 0 && R() < 0.5)) sideFlag(X.op, 5, `${X.m.odl.s} jumps. Five yards.`);
      else sideFlag(X.u, 5, `${X.m.ol2.s} jumps at his own quarterback's voice. Five yards.`);
      return [];
    },
    d: { clean: "You tell the line to keep its hands where people can see them.", same: "You tell the line to carry on.", count: "{qb.} clears his throat." },
    t: {
      clean: ["No holding calls since you cleaned it up. {odl.} is still falling down, with less support.", "Your line is blocking like it is carrying soup. Nobody was calling holding on you."],
      same: ["{ol.} was right about the umpire. They are letting your line play.", "{odl.} went down again and got what he wanted. The line has backed off him."],
    },
  },
  {
    k: "trick",
    on: "o",
    c: (X) => (X.L.y > 30 && X.L.y < 72 && X.L.dn < 3 && X.L.np > 24 ? {} : null),
    h: ["The trick play is still in your pocket", "{oc} has circled the weird one twice"],
    s: [
      { x: "{osf} has taken three hard steps up on every handoff since the first quarter. On the last one he left before the ball did.", v: { now: 1, show: 0, save: -1 } },
      { x: "{osf} has not moved all day. He stands twenty yards deep with his hands on his hips, like a man waiting for a bus.", v: { now: -1, show: 0, save: 1 } },
      { x: "They saw it on your film. {osf} is pointing at {wr} and yelling the actual name of the play. Everybody else is looking where he points.", v: { now: -1, show: 1, save: 0 } },
    ],
    o: { now: ["Call it now", "Flea flicker, next snap"], show: ["Show it, then run inside", "Next snap is a run with a costume on"], save: ["Keep it in the pocket", "Regular offense, and they still have to worry"] },
    g: (k, q, C, X) => {
      if (k === "save") return [[X.u, "ry", 4 * q, X.dv + 1], [X.u, "px", 3 * q, X.dv + 1]];
      X.L.call = k === "now" ? "flea" : "run";
      return [[X.u, k === "now" ? "px" : "ry", (k === "now" ? 11 : 10) * q, X.dv]];
    },
    d: { now: "You nod at {oc}. He has waited since August for that nod.", show: "You dress it up and hand it off.", save: "You shake your head. {oc} folds the page back up." },
    t: {
      now: ["{osf.} had come up for the run again, exactly like you saw.", "{osf.} never left his bus stop. That was the wrong day for it."],
      show: ["Eleven men chased the costume. The run went the other way.", "Nobody was fooled, because nobody was looking."],
      save: ["{osf.} has backed up another five yards, worrying. The middle is yours.", "{osf.} was begging for it. That look has not come back."],
    },
    w: "p",
    arc: { now: "throw", show: "run" },
    n: 2,
  },
  {
    k: "windq",
    on: "a",
    c: (X) => (X.L.wx.k === "wind" && X.L.q === 3 && X.L.c > 700 ? { mg: Math.abs(X.me) } : null),
    h: ["Pick an end to defend", "The wind gets a vote today"],
    s: [
      { if: (X) => X.me < 0, x: "It is blowing straight down the field, hard. You get it at your back for one of the last two quarters. You are down {mg}, and sooner or later you will have to throw.", v: { q3: -1, q4: 1, run: 0 } },
      { if: (X) => X.me > 3, x: "It is blowing straight down the field, hard. You get it at your back for one of the last two quarters. You are up {mg}, and the plan in the fourth is to hand off and yawn.", v: { q3: 1, q4: -1, run: 0 } },
      { if: (X) => Math.abs(X.me) <= 3, x: "It is swirling. {k} threw grass up and it came down on {k.}. The flags on the two goalposts are pointing at each other.", v: { q3: -1, q4: 0, run: 1 } },
    ],
    o: { q3: ["Take it in the third", "Throw and kick with it now"], q4: ["Take it in the fourth", "Throw and kick with it at the end"], run: ["Forget the wind, run", "More runs the rest of the way"] },
    g: (k, q, C, X) => (k === "run" ? [[X.u, "pr", -0.15], [X.u, "ry", 4 * q]] : [[X.u, "px", 5 * Math.max(q, 0.3), k], [X.u, "fg", 0.07, k], [X.u, "px", -3, k === "q3" ? "q4" : "q3"], [X.u, "fg", -0.05, k === "q3" ? "q4" : "q3"]]),
    d: { q3: "You take the wind now.", q4: "You save the wind for the end.", run: "You decide the wind can have the sky." },
    t: {
      q3: ["You used the wind while you needed it. The rest is handoffs.", "The wind is at their back now, and you are the one who has to throw."],
      q4: ["The fourth quarter, and the wind is behind you. That is why you waited.", "You are handing off with a gale at your back. It is lovely and it is wasted."],
      run: ["The ball has not been in the air much, and the wind has nothing to say about it.", "The wind settled. You could have thrown on them."],
    },
    n: (X) => (X.L.q > 3 ? 0 : 99),
    w: "x",
  },
  {
    k: "fum",
    on: "o",
    arc: { back: "run pile", two: "pile run" },
    c: (X) => {
      const p = X.L.fm && X.Q[X.u][1].find((q) => q.i === X.L.fm && avail(q)),
        b = p && X.Q[X.u][1].find((q) => q !== p && avail(q));
      return p && b && X.L.dn === 1 ? { pid: p.i, id: p.i, f: X.nm(p), t: p.t, b: X.nm(b), bo: b.o, po: p.o } : null;
    },
    h: ["{f} put the last one on the ground", "What do you do with {f}?"],
    s: [
      { if: (X, C) => /snow|rain/.test(X.L.wx.k), x: "It is wet, and he carries the ball way out there like a lunch bag. {b} would be holding the same wet ball, and he is rated {bo}.", v: { back: -1, sit: 0, two: 1 } },
      { if: (X, C) => [0, 1, 2, 3, 6].includes(C.t), x: "He asked for it back before he got to the bench. He carried an empty water bottle the whole way off, two hands, high and tight.", v: { back: 1, sit: -1, two: 0 } },
      { if: (X, C) => ![0, 1, 2, 3, 6].includes(C.t), x: "He has wiped his hands eleven times, and they are dry. You said his name twice before he heard it. {b} ({bo}) already has his helmet on.", v: { back: -1, sit: 1, two: 0 } },
    ],
    o: { back: ["Give it right back to him", "He gets the next carries"], sit: ["Sit him until next quarter", "{b} runs it for now"], two: ["Two hands, inside only", "He stays in. No sweeps, no tosses"] },
    g: (k, q, C, X) => {
      const p = P(C.id);
      if (p && k === "sit") {
        p.sat = 1;
        X.L.back.push([p.i, X.L.q + 1]);
        LU = null;
        p.m = cl(p.m - (q < 0 ? 6 : 1), 5, 99);
      }
      if (p && k === "back") p.m = cl(p.m + 4, 5, 99);
      return [[X.u, "ry", 6 * q, X.dv + 1], [X.u, "pr", k === "two" ? -0.05 : -0.1, X.dv]];
    },
    d: { back: "You call his number before he can think about it.", sit: "{f} takes a seat. {b} takes the ball.", two: "You hold up two hands. {f} holds up two hands." },
    t: {
      back: ["{f} has squeezed the air out of every ball since. He needed that carry.", "{f} is running like the ball is hot. He was not ready."],
      sit: ["{f} came over and said thanks for the break. {b} has been running hard.", "{f} is on the bench with a towel on his head. He wanted that ball back, and he was right."],
      two: ["Two hands, straight ahead, nothing pretty. The ball is still yours.", "They know he is only going inside. There are nine of them in there."],
    },
  },
  {
    k: "gas",
    on: "o",
    arc: { fast: "run", norm: "throw run", slow: "run" },
    c: (X) => (X.L.dn === 1 && X.L.np > 34 && X.L.q > 1 ? { mg: X.me } : null),
    h: ["{odl} is asking for a sub", "Their nose tackle is out of gas"],
    s: [
      { x: "{odl.} has his hands on his knees and is waving at his bench. His bench is looking at its depth chart and not waving back.", v: { fast: 1, norm: 0, slow: -1 } },
      { x: "{odl.} is gassed. So are you. {ol} is on one knee. He says he is praying, and he may be.", v: { fast: -1, norm: 0, slow: 1 } },
      { x: "{odl.} went off, and {ol} is fine, but {qb} called the last two plays from the wrong wristband. He was reading it upside down.", v: { fast: -1, norm: 1, slow: 0 } },
    ],
    o: { fast: ["Go fast, right now", "No huddle. Your defense gets less rest"], norm: ["Same speed", "Huddle, look, go"], slow: ["Slow it all down", "Use the whole play clock and get your wind back"] },
    g: (k, q, C, X) => [[X.u, "ry", 5 * q, X.dv], [X.u, "px", 4 * q, X.dv], ...(k === "fast" ? [[X.u, "tp", -0.3, X.dv], [X.u, "rd", -2, X.dv + 1]] : k === "slow" ? [[X.u, "tp", 0.3, X.dv], [X.u, "rd", 2, X.dv + 1]] : [])],
    d: { fast: "No huddle. {odl.} looks at you like you have hit his mother.", norm: "You keep the same pace.", slow: "You let the play clock run and let everyone breathe." },
    t: {
      fast: ["Going fast worked. {odl.} never got off the field and never got off his knees, either.", "You went fast on tired legs. {ol.} was the one who ran out."],
      norm: ["{qb.} turned the wristband around. Everyone lined up. It helped.", "They got their sub in while you were in the huddle."],
      slow: ["The line got its breath back, and you can see it off the ball.", "You gave {odl.} forty seconds a play to recover. He sent a card."],
    },
  },
  {
    k: "frosh",
    on: "a",
    c: (X) => {
      if (X.L.dn !== 1 || X.L.np < 20 || X.L.q > 3) return null;
      const ps = X.off ? [1, 2, 3] : [5, 6, 7],
        L = ps.flatMap((k) => X.Q[X.u][k].slice(START[k]).filter((q) => avail(q) && q.y === 0 && !q.wo && q.q >= q.o + 4)),
        f = L.sort((a, b) => b.q - a.q)[0];
      if (!f) return null;
      const s = X.Q[X.u][f.p][START[f.p] - 1],
        o = X.Q[X.op][[0, 7, 7, 6, 0, 4, 1, 2, 2][f.p]][0];
      return s && avail(s) ? { id: f.i, pid: f.i, f: X.nm(f), fo: f.o, s: X.nm(s), so: s.o, v: X.nm(o), pos: EPOS[f.p], run: f.p === 1 || f.p === 5 || f.p === 6 ? 1 : 0 } : null;
    },
    h: ["{f} is standing very close to you", "A freshman would like a word"],
    s: [
      { x: "He is your freshman {pos}, rated {fo}. The man ahead of him, {s} ({so}), has asked for water after each of the last five snaps, and is now asking for a chair.", v: { in: 1, few: 0, no: -1 } },
      { x: "He is a freshman, he is rated {fo}, and he is ready. He would be lined up across from {v}, who has already sent one man home today with his helmet on sideways.", v: { in: -1, few: 0, no: 1 } },
      { x: "He is a freshman and he knows four plays. He knows them so well that he has been saying them to you, out loud, for a quarter and a half.", v: { in: -1, few: 1, no: 0 } },
    ],
    o: { in: ["Put him in", "{f} takes the spot this drive"], few: ["Give him a few plays", "Only the ones he knows"], no: ["Not yet", "{s} stays in. {f} will hear about it from his dad"] },
    g: (k, q, C, X) => {
      const p = P(C.id);
      if (p) {
        p.m = cl(p.m + (k === "no" ? -4 : 7), 5, 99);
        if (k !== "no" && q > 0 && p.o < p.q) {
          p.o++;
          LU = null;
          RC = {};
        }
      }
      return [[X.u, X.off ? (C.run ? "ry" : "px") : C.run ? "rd" : "pd", 5 * q, X.dv + 1]];
    },
    d: { in: "\"Go,\" you say. {f} has already gone.", few: "You hold up four fingers. {f} holds up four fingers.", no: "\"Not yet,\" you say. {f} nods and moves one inch closer." },
    t: {
      in: ["{f} was the freshest man out there. He learned something, too: up a point.", "{v} has met {f}. It was not a long meeting."],
      few: ["{f} knew his four plays cold. He got a point better today.", "{f} went in for his four plays. They needed a fifth."],
      no: ["{s} held up against {v}. {f} watched that and got quiet.", "{s} has now asked for the chair again. {f} is just standing there, being fresh."],
    },
  },
  {
    k: "flop",
    on: "o",
    c: (X) => (X.L.cd && X.L.cd[4] >= 5 && X.L.dn < 4 && X.L.ds > 5 && X.L.y < 84 && X.L.y > 20 ? {} : null),
    h: ["Another one of theirs is down", "They keep getting hurt on your good drives"],
    s: [
      { x: "Three men down in nine snaps, and each one got up and jogged to the bench. The white hat is standing next to you with his eyebrows up. He seems to be waiting for a question.", v: { ref: 1, fast: 0, use: -1 } },
      { x: "He is down, he is waving to his mother, and the rest of them are all at the bench getting one long speech. You have a formation they have not seen, and a minute to put it in.", v: { ref: -1, fast: 0, use: 1 } },
      { x: "He is down, but the men coming in are walk-ons. You can see tape with their names on it. The crew has already told {oc} to stop talking.", v: { ref: -1, fast: 1, use: 0 } },
    ],
    o: { ref: ["Ask the referee about it", "Could be five yards, for somebody"], fast: ["Line up and go", "Snap it the second they can stand"], use: ["Use the break", "Draw up something new"] },
    g: (k, q, C, X) => {
      if (k === "ref") q > 0 ? sideFlag(X.op, 5, "Delay of game on the defense. The white hat had been counting.") : q < 0 ? sideFlag(X.u, 5, "Flag on your sideline. The crew has heard enough.") : 0;
      return k === "ref" ? [] : [[X.u, "ry", 4 * q, X.dv], [X.u, "px", 6 * q, X.dv]];
    },
    d: { ref: "\"Is he all right?\" you ask the white hat, with a great deal of concern.", fast: "You get everybody on the ball and wait for the whistle.", use: "You drop to one knee and start drawing." },
    t: {
      fast: ["They never got lined up. The man on the left has his name on tape, and it is coming off.", "You were in such a hurry that you ran the last play again. They knew that one."],
      use: ["They have not seen that formation before. Two of them are pointing at each other.", "You drew it well. By then they had their starters back."],
    },
  },
  {
    k: "kneel",
    on: "o",
    lev: 0.2,
    c: (X) => (X.L.q === 4 && !X.L.ot && X.me > 0 && X.me <= 8 && X.L.dn === 1 && X.L.c <= 175 && X.L.c > 35 && X.L.y < 90 && X.L.y > 8 ? { mg: X.me, ck: clk(X.L.c), tt: toS(X.L.to[X.op]), n: X.L.to[X.op] } : null),
    h: ["Can you kneel on it?", "{ck} left, and it is your ball"],
    s: [
      { if: (X) => X.L.c <= kneelT(X.L.to[X.op]), x: "First down. You lead by {mg}. There is {ck} left and {on} has {tt}. A kneel takes about 40 seconds off, or 4 if they stop the clock. You get three before you have to give it back.", v: { kn: 1, run: 0, thr: -1 } },
      { if: (X) => X.L.c > kneelT(X.L.to[X.op]) && X.L.to[X.op] < 2, x: "First down. You lead by {mg}. There is {ck} left and {on} has {tt}. A kneel takes about 40 seconds off, or 4 if they stop the clock. You get three before you have to give it back.", v: { kn: -1, run: 1, thr: 0 } },
      { if: (X) => X.L.c > kneelT(X.L.to[X.op]) && X.L.to[X.op] >= 2, x: "First down. You lead by {mg}. There is {ck} left and {on} has {tt}. They have ten men at the line, and they know you will run. One more first down and it is over.", v: { kn: -1, run: 0, thr: 1 } },
    ],
    o: { kn: ["Take a knee, three times", "No risk of a fumble. Do the arithmetic first"], run: ["Run it, hard", "Keeps the clock moving, and might move the chains"], thr: ["Throw for the first down", "One completion ends it. One drop stops the clock"] },
    g: (k, q, C, X) => {
      const L = X.L;
      if (k === "kn") {
        for (let i = 0; i < 3 && L.c > 0; i++) {
          L.np++;
          if (L.to[X.op] > 0) {
            L.to[X.op]--;
            tick(4);
            say(`${X.m.qb.s} takes a knee. Timeout, ${T[L.t[X.op]].n}.`, "", X.u);
          } else {
            tick(40);
            say(`${X.m.qb.s} takes a knee.`, "", X.u);
          }
          L.y = Math.max(1, L.y - 1);
          L.ds++;
        }
        if (L.c > 0) {
          L.dn = 4;
          L.d4 = L.y > 72 && fgP(L.y, rate(L.t[X.u]).k) > 0.6 ? "fg" : "pu";
        }
        return [];
      }
      L.call = k === "run" ? "run" : "short";
      return [[X.u, "pr", k === "run" ? -0.5 : 0.2, X.dv], [X.u, k === "run" ? "ry" : "px", 5 * Math.max(0, q) - 1, X.dv]];
    },
    d: { kn: "Victory formation.", run: "You hand it off and hold your breath.", thr: "You throw it. The whole stadium says a word." },
    t: {},
    w: "p",
    arc: { run: "run", thr: "throw" },
  },
  {
    k: "toh",
    on: "d",
    lev: 0.2,
    c: (X) => (X.L.q === 2 && X.L.dn === 3 && X.L.c < 150 && X.L.c > 40 && X.L.y <= 45 && X.L.to[X.u] > 0 ? { ck: clk(X.L.c), tt: toS(X.L.to[X.u]), d3: X.L.ds, yy: X.L.y } : null),
    h: ["{ck} before the half, and they are deep", "Do you want the ball back?"],
    s: [
      { if: (X) => X.L.ds >= 6, x: "3rd and {d3} at their own {yy}. You have {tt}. If you stop them they have to punt it to you, with whatever is left on the clock. It is running.", v: { to: 1, let: -1, all: 0 } },
      { if: (X) => X.L.ds < 6, x: "3rd and {d3} at their own {yy}. You have {tt}. {oqb} has made every one of these today. The clock belongs to whoever has the ball next, and that may be him.", v: { to: -1, let: 1, all: 0 } },
    ],
    o: { to: ["Timeout after this snap", "Costs one. Saves the clock, for whoever gets the ball"], let: ["Let it run", "Get to halftime as you are"], all: ["Send everybody", "A big blitz on this drive, for a sack or a long gain"] },
    g: (k, q, C, X) => {
      if (k === "to") X.L.to[X.u]--;
      return k === "to" ? [[X.op, "tp", -0.75, X.dv], [X.u, "pd", 4 * q, X.dv]] : k === "let" ? [[X.op, "tp", 0.15, X.dv], [X.u, "pd", 3 * q, X.dv]] : [[X.u, "bz", 1, X.dv]];
    },
    d: { to: "You stand next to the official with your hands already in a T.", let: "You put your hands in your pockets and let it tick.", all: "You send everybody but the trainer." },
    t: { to: ["That timeout left real time on the clock, and it is not theirs.", "You stopped the clock for them. They sent a thank-you note, downfield."], let: ["The clock ran, and nothing bad happened. That was the plan.", "The half is almost gone, and you still have timeouts. You cannot take them home."] },
    n: 3,
  },
  {
    k: "script",
    on: "o",
    arc: { scr: "throw", shot: "jump throw", run: "run" },
    c: (X) => (X.L.q === 1 && X.L.np > 8 && X.L.np < 30 && X.L.dn === 1 && X.L.y < 70 ? {} : null),
    h: ["Early on. What do you want to find out?", "It is early, and the script is wide open"],
    s: [
      { x: "On film, {on} blitzes the first two series of every game, and then never again. {olb} is already walking up and pretending not to.", v: { scr: 1, shot: 0, run: -1 } },
      { x: "On film, {on}'s safeties creep up through the whole first quarter, to look tough. {osf} is close enough to read your wristband.", v: { scr: -1, shot: 1, run: 0 } },
      { x: "On film, {on} hides a small front by moving it around. They have been moving since warmups. They have not been hit yet.", v: { scr: 0, shot: -1, run: 1 } },
    ],
    o: { scr: ["Screens and quick throws", "Let them come, and throw behind them"], shot: ["Take an early shot", "More deep balls on this drive"], run: ["Hit them in the mouth", "Run it, on this drive, over and over"] },
    g: (k, q, C, X) => (k === "run" ? [[X.u, "ry", 6 * q, X.dv], [X.u, "pr", -0.25, X.dv]] : [[X.u, "px", 6 * q, X.dv], [X.u, "pr", 0.1, X.dv], k === "scr" ? [X.u, "sh", 0.4, X.dv] : [X.u, "deep", 0.12, X.dv]]),
    d: { scr: "You start with the quick stuff.", shot: "You tell {wr.} to stretch his hamstrings.", run: "You start with a handoff, and then the same handoff." },
    t: {
      scr: ["They blitzed, like the film said, and the screens went right over their heads.", "Nobody blitzed. You threw short into eleven men who were already standing there."],
      shot: ["{osf.} had crept up again. He has now stopped creeping.", "They were deep and waiting. Early is not the same as open."],
      run: ["They were moving, all right. Mostly backward.", "You ran right into the blitz. The film did mention the blitz."],
    },
  },
  {
    k: "sec1",
    on: "o",
    c: (X) => (X.L.dn === 2 && X.L.ds <= 2 && X.L.y > 28 && X.L.y < 70 ? { d2: X.L.ds } : null),
    h: ["2nd and {d2}. This one is free", "2nd and {d2}, and house money"],
    s: [
      { x: "They have nine men up. There is one safety back there, and he is staring at {rb}. {wr} is by himself out wide, trying to look bored.", v: { shot: 1, snk: 0, cnt: -1 } },
      { x: "They have backed way off, afraid of {wr}. The two big men in the middle are standing straight up and having a conversation.", v: { shot: -1, snk: 1, cnt: 0 } },
      { x: "{odl} has jumped twice today. He is up on his toes again, bouncing. {qb} has a very good fake cough.", v: { shot: 0, snk: -1, cnt: 1 } },
    ],
    o: { shot: ["Take the deep shot", "Miss, and it is still 3rd and {d2}"], snk: ["Quarterback sneak", "{qb.} behind the big men, right now"], cnt: ["Hard count", "Somebody jumps, theirs or yours, for five yards"] },
    g: (k, q, C, X) => {
      if (k === "cnt") {
        if (q > 0 || (q === 0 && R() < 0.5)) sideFlag(X.op, 5, `${X.m.odl.s} jumps clean across. First down.`);
        else sideFlag(X.u, 5, "Your own tight end believes the cough. False start, five yards.");
        return [];
      }
      X.L.call = k === "shot" ? "deep" : "run";
      return [[X.u, k === "shot" ? "px" : "ry", 11 * q, X.dv]];
    },
    d: { shot: "You point at the sky.", snk: "{qb.} walks up and leans.", cnt: "{qb.} coughs." },
    t: {
      shot: ["{wr.} had one man on him, and that man knew it.", "They were all standing back there, waiting for exactly that one."],
      snk: ["The two big men were still talking when {qb.} went between them.", "{qb.} leaned into nine people."],
    },
    n: 1,
    w: "p",
    arc: { shot: "jump", snk: "pile" },
  },
  {
    k: "sig",
    on: "o",
    arc: { fake: "throw", wr: "run", hud: "throw" },
    c: (X) => (X.L.q > 1 && X.L.dn === 1 ? {} : null),
    h: ["{olb} is calling out your plays", "They know what is coming"],
    s: [
      { x: "{olb.} yelled \"screen\" before the screen. He stares right at {oc}'s hands before every snap, and then he tells everybody.", v: { fake: 1, wr: 0, hud: -1 } },
      { x: "{olb.} never looks at your sideline. He looks at {te}, who licks his fingers before every single pass. {te.} does not know that he does it.", v: { fake: 0, wr: -1, hud: 1 } },
      { x: "It is every play and it is three different men. There is a fellow in the front row with a whiteboard and your entire signal sheet.", v: { fake: -1, wr: 1, hud: 0 } },
    ],
    o: { fake: ["Signal one, run another", "{oc}'s hands will lie for a while"], wr: ["Switch to the wristbands", "All new names. A little slower"], hud: ["Huddle up and fix the tell", "Look at your own men first"] },
    g: (k, q, C, X) => [[X.u, "ry", 4 * q, X.dv + 1], [X.u, "px", 5 * q, X.dv + 1], ...(k === "wr" ? [[X.u, "tp", 0.1, X.dv]] : [])],
    d: { fake: "{oc} signals a screen with great feeling. It is not a screen.", wr: "You hold up the wristband. Everybody looks at theirs.", hud: "You bring them all in and look at them one at a time." },
    t: {
      fake: ["{olb.} just yelled \"screen\" at a deep ball. He has stopped yelling.", "{oc} is lying beautifully with his hands, and the man with the whiteboard has a whole page for that."],
      wr: ["The man with the whiteboard has erased it twice and gone for a pretzel.", "New names, same tell. They still know."],
      hud: ["{te.} has his gloves on now. {olb.} has gone quiet.", "You checked every man you have. It was never your men. It was the hands."],
    },
  },
  {
    k: "noise",
    on: "o",
    arc: { sil: "run", first: "throw" },
    c: (X) => (X.u === 1 && !(myGame() || {}).n && X.L.dn === 1 && X.L.to[X.u] > 0 ? { tt: toS(X.L.to[X.u]) } : null),
    h: ["Nobody can hear {qb}", "It is very loud in here"],
    s: [
      { x: "Your tackles are guessing at the snap. {ol} moved a full second late, and {odl} moved a full second early and was already home.", v: { sil: 1, first: -1, to: 0 } },
      { x: "They get up and scream on third down, and on first down they sit and eat. You have been running on first down all day. It is the only time {qb} can hear himself.", v: { sil: 0, first: 1, to: -1 } },
      { x: "One turnover started it, and it is getting louder by itself. {qb} has his hands over his ear holes. There is one man up there with a drum, and he is very tired.", v: { sil: -1, first: 0, to: 1 } },
    ],
    o: { sil: ["Go on a silent count", "Everybody watches the ball. A slower start"], first: ["Throw on first down", "While they are sitting"], to: ["Timeout, let them wear out", "You have {tt}"] },
    g: (k, q, C, X) => {
      if (k === "to") {
        X.L.to[X.u]--;
        X.L.m *= q > 0 ? 0.2 : 0.9;
      }
      return [[X.u, "ry", 4 * q, X.dv + 1], [X.u, "px", 5 * q, X.dv + 1], ...(k === "first" ? [[X.u, "pr", 0.12, X.dv]] : [])];
    },
    d: { sil: "You switch to a silent count. {qb.} lifts a foot.", first: "You start throwing while they chew.", to: "Timeout. You all stand there and look at the man with the drum." },
    t: {
      sil: ["Your line is getting off together now. {odl.} is the one who is guessing.", "The silent count is slow, and they have started timing it."],
      first: ["They had a mouthful when that drive started. It is hard to boo with nachos.", "It turns out that they can stand up on first down, too."],
      to: ["The man with the drum sat down. It has been different since.", "They used your timeout to get a drink. They are louder."],
    },
  },
  {
    k: "mis",
    on: "o",
    arc: { seam: "throw", look: "jump throw" },
    c: (X) => (X.L.dn === 1 && X.L.y < 78 ? { yy: yl(X.L.y) } : null),
    h: ["{te} has found a friend", "{te} would like the ball, please"],
    s: [
      { x: "{olb} ({olb#}) is covering him alone. He has lost him by two steps three times now, and once by a whole hash mark. Nobody has come over.", v: { seam: 1, look: 0, save: -1 } },
      { x: "{olb} cannot cover him, so {osf} has started leaning that way before the snap. That leaves {wr} with one man on him and no roof.", v: { seam: -1, look: 1, save: 0 } },
      { x: "They have not noticed yet. You are at {yy}, a long way from the end zone. The first time you use it they will fix it, and it would be worth so much more down there.", v: { seam: 0, look: -1, save: 1 } },
    ],
    o: { seam: ["Throw it to {te.} now", "Until they stop you"], look: ["Look at {te.}, throw to {wr.}", "The fake is the whole play"], save: ["Save it for the red zone", "Say nothing. Tell {te.} to look sad"] },
    g: (k, q, C, X) => [[X.u, "px", 6 * q, k === "save" ? X.dv + 1 : X.dv], ...(k === "look" ? [[X.u, "deep", 0.06, X.dv]] : [])],
    d: { seam: "You start sending it to {te.}.", look: "{qb.} practices staring at the wrong man.", save: "You write it on your hand and close your hand." },
    t: {
      seam: ["{olb.} has asked for help covering {te.}. He asked out loud.", "{osf.} was sitting on {te.} the whole time. Somebody else was open."],
      look: ["{osf.} went with the eyes. {wr.} went the other way.", "Nobody was leaning toward {te.}, so nobody was fooled."],
      save: ["They still have not noticed {te.}. He has been looking sad with real skill.", "They fixed it without ever seeing it. It is gone."],
    },
  },
  {
    k: "drops",
    on: "o",
    arc: { back: "throw", deep: "throw" },
    c: (X) => (X.L.dn === 1 && X.L.np > 20 ? { pid: X.m.wr2.i, id: X.m.wr2.i } : null),
    h: ["{wr2} has dropped two", "The ball and {wr2} are not speaking"],
    s: [
      { x: "He is over by the net, catching passes from a ball boy, hard and fast, glaring at every one. He has not dropped any of those. He keeps looking at you.", v: { back: 1, sit: -1, deep: 0 } },
      { x: "He has changed gloves twice. He asked if anybody else sees the glare. It is overcast. He is looking for somewhere to stand where the ball is not.", v: { back: -1, sit: 1, deep: 0 } },
      { x: "He could not catch a cold today. But {ocb} is still scared of his speed, and is giving him twelve yards and all of his attention.", v: { back: -1, sit: 0, deep: 1 } },
    ],
    o: { back: ["Throw him the next one", "Something easy, right away"], sit: ["Give him a series off", "The next man up takes his routes"], deep: ["Run him deep, throw under", "He clears it out. Somebody else catches it"] },
    g: (k, q, C, X) => {
      const p = P(C.id);
      if (p) p.m = cl(p.m + (k === "back" ? 4 * q + 2 : k === "sit" ? -2 : 0), 5, 99);
      return [[X.u, "px", 5.5 * q, X.dv + 1], ...(k === "deep" ? [[X.u, "sh", 0.15, X.dv]] : [])];
    },
    d: { back: "\"Next one's yours,\" you tell {wr2.}.", sit: "You hand {wr2.} a towel and a view.", deep: "You tell {wr2.} to run as fast and as far as he can." },
    t: {
      back: ["{wr2.} is catching everything again, including one that was not for him.", "{wr2.} heard footsteps. They were his own."],
      sit: ["{wr2.} sat, breathed, and stopped looking at the sky. The offense has been calmer.", "{wr2.} was ready to go, and he got a towel. He is taking it out on the towel."],
      deep: ["{ocb.} is still chasing {wr2.}, somewhere near the band. The middle is empty.", "{ocb.} stopped following. He has figured out that {wr2.} is just running."],
    },
  },
  {
    k: "qbrun",
    on: "o",
    arc: { more: "run", slide: "run", none: "throw" },
    c: (X) => (X.m.qb.a === 1 && X.L.np > 24 && X.L.dn < 3 ? { pid: X.m.qb.i, mg: Math.abs(X.me) } : null),
    h: ["{qb} has been hit six times", "{qb} says it was the turf"],
    s: [
      { x: "He got up from the last one in sections. He told {oc} he feels great, and he told it to the wrong man.", v: { more: -1, slide: 0, none: 1 } },
      { x: "He is laughing. {odl} is on one knee after chasing him to the bench and back. They have no answer for it and no breath left to say so.", v: { more: 1, slide: 0, none: -1 } },
      { x: "The runs are working. The hits are all at the end, when he puts his head down for one more yard that you did not ask for.", v: { more: -1, slide: 1, none: 0 } },
    ],
    o: { more: ["Keep running him", "He is the best thing you have going"], slide: ["Run him, make him slide", "He gives up the last yard"], none: ["No more called runs", "He throws, or he hands it off"] },
    g: (k, q, C, X) => [[X.u, "ry", 6 * q, X.dv + 1], [X.u, "px", 3 * q, X.dv + 1]],
    d: { more: "You call another one for {qb.}.", slide: "You draw {qb.} a picture of a man sliding.", none: "You cross out every play with an arrow behind {qb.}." },
    t: {
      more: ["They have given up trying to catch {qb.} and are now just waving.", "{qb.} is slower every time he gets up. Everyone can see it but him."],
      slide: ["{qb.} slid. He hated it, he did it, and he is still in one piece.", "{qb.} slid three yards short, twice. That was the wrong day for manners."],
      none: ["{qb.} got his legs back, and his arm came back with them.", "They are resting now that {qb.} has stopped running. {odl.} is up and smiling."],
    },
  },
  {
    k: "cramp",
    on: "o",
    arc: { now: "run pile", mix: "run" },
    c: (X) => (X.L.dn === 1 && X.L.q > 2 && !X.L.ot ? { pid: X.m.rb.i, mg: Math.abs(X.me), ck: clk(X.L.c) } : null),
    h: ["{rb} is cramping", "{rb} has one good drive left in him"],
    s: [
      { if: (X) => X.L.q === 3 && X.me > -9, x: "Both calves. The trainer has a banana, some salt and a guess: he has one more good drive today, and only one. It is the third quarter, and this is a long way from settled.", v: { now: -1, mix: 0, rest: 1 } },
      { if: (X) => X.L.q === 4 && X.me <= 0, x: "Both calves. The trainer says he has one more good drive today, and only one. There is {ck} left and you are not ahead. If you are waiting for a better time, it may not come.", v: { now: 1, mix: 0, rest: -1 } },
      { if: (X) => X.me > 0 && X.L.q === 4, x: "Both calves. You have a lead of {mg} and {ck} to protect. He falls down after every fourth carry. The three in between are still the best on the field.", v: { now: -1, mix: 1, rest: 0 } },
    ],
    o: { now: ["Ride him right now", "He gets everything on this drive"], mix: ["Every other snap", "Half the work, for as long as he lasts"], rest: ["Bring him back later", "Save the legs for one more drive"] },
    g: (k, q, C, X) => (k === "rest" ? [[X.u, "ry", -2, X.dv], [X.u, "ry", 7 * q, "q4"]] : [[X.u, "ry", 6 * q, X.dv], [X.u, "pr", k === "now" ? -0.15 : -0.05, X.dv]]),
    d: { now: "You point at {rb.}. {rb.} points at his calves. You point again.", mix: "You start counting carries out loud.", rest: "{rb.} lies down behind the bench with a banana." },
    t: {
      now: ["That was the drive {rb.} had left, and you used it when it counted.", "{rb.} is on his back again. That was the one good drive, and it is only {cq}."],
      mix: ["One on, one off. {rb.} has not gone down since.", "Half of {rb.} was not enough of {rb.}."],
      rest: ["The fourth quarter, and {rb.} just ran back out there. That is why you waited.", "{rb.} is fresh and ready, and there is not enough game left to use him."],
    },
  },
  {
    k: "sudden",
    on: "o",
    c: (X) => {
      const d = X.L.dr[X.L.dr.length - 1];
      return d && d[0] === X.op && /INT$|Fumble/.test(d[6]) && X.L.cd && X.L.cd[4] === 0 && X.L.y < 82 ? { yy: yl(X.L.y), n: d[4] } : null;
    },
    lev: 0.08,
    h: ["They just gave it to you at {yy}", "A gift, at {yy}"],
    s: [
      { x: "Their defense sat down a minute ago and is looking for its helmets. One man has his on, and it is somebody else's. {osf} is still pulling up a sock.", v: { shot: 1, norm: 0, run: -1 } },
      { x: "Their defense came out angry, and it came out deep. {osf} is thirty yards back. Everybody in the building thinks you are about to throw it to the moon.", v: { shot: -1, norm: 0, run: 1 } },
      { x: "Your own offense came out with ten men. {qb} is counting them again. {wr} is on the bench with his shoe off, telling somebody about the turnover.", v: { shot: -1, norm: 1, run: 0 } },
    ],
    o: { shot: ["Go for all of it, now", "One deep ball, first snap"], norm: ["Breathe, call it normally", "Eleven men, first and ten"], run: ["Run it at them", "First snap, straight ahead"] },
    g: (k, q, C, X) => {
      if (k === "norm") return [[X.u, "ry", 4 * q, X.dv], [X.u, "px", 4 * q, X.dv]];
      X.L.call = k === "shot" ? "deep" : "run";
      return [[X.u, k === "shot" ? "px" : "ry", 10 * q, X.dv]];
    },
    d: { shot: "You do not even let them find the sock.", norm: "You count to eleven with {qb.}.", run: "You hand it off while everyone looks up." },
    t: {
      shot: ["{osf.} had one sock on. You could not have asked for a better look.", "They were all deep. The whole stadium knew that one was coming."],
      norm: ["Eleven men, in the right spots. It is a low bar, and it matters.", "They found their helmets while you were counting."],
      run: ["They were playing for the moon. The ground was wide open.", "They were a mess back there, and you ran into the one part that was not."],
    },
    n: 2,
    w: "p",
    arc: { shot: "jump", run: "run" },
  },
  {
    k: "booth",
    on: "o",
    arc: { qb: "throw", five: "run", leg: "run throw" },
    c: (X) => (X.L.np > 8 && X.L.dn === 1 ? { cls: ["a freshman", "a sophomore", "a junior", "a senior"][Math.min(3, X.m.qb.y)], y: X.m.qb.y, a: X.m.qb.a } : null),
    h: ["The headsets are dead", "{oc} is upstairs, yelling at a window"],
    s: [
      { if: (X, C) => C.y > 1 || C.a === 2, x: "{qb} is {cls}. He has called the last two himself, and one of them was better than whatever {oc} was trying to spell in the glass.", v: { qb: 1, leg: 0, five: -1 } },
      { if: (X, C) => C.y < 2 && C.a !== 2, x: "{qb} is {cls}. He is looking at you the way a dog looks at a suitcase. He knows about five plays without being told.", v: { qb: -1, leg: 0, five: 1 } },
      { x: "There is a graduate assistant on your sideline who ran the 400 in college, and there is a stairwell. {oc} writes very clearly. {qb} has asked for something, anything, on paper.", v: { qb: -1, leg: 1, five: 0 } },
    ],
    o: { qb: ["Let {qb.} call it", "He sees it. He says it. He runs it"], leg: ["Run the plays down", "By stairwell. A little slower"], five: ["Five simple plays", "The ones they could run asleep"] },
    g: (k, q, C, X) => [[X.u, "ry", 4 * q, X.dv + 1], [X.u, "px", 5 * q, X.dv + 1], ...(k === "leg" ? [[X.u, "tp", 0.12, X.dv]] : [])],
    d: { qb: "You point at {qb.} and then at the field.", leg: "The graduate assistant takes off his jacket.", five: "You hold up one hand. Five plays." },
    t: {
      qb: ["{qb.} is calling a good game. {oc} has come down to watch and is pretending he is not hurt.", "{qb.} has called the same play three times, and is about to say it again."],
      leg: ["The runner has made nine trips. The plays are good. He has asked if there is a scholarship.", "The runner is on the fourth floor. The play clock is not."],
      five: ["Five plays, run well. Nobody has gone the wrong way.", "They worked out the five plays in about four plays."],
    },
  },
  {
    k: "behindme",
    on: "o",
    arc: { run: "pile run", away: "run", thr: "throw jump" },
    c: (X) => (X.L.dn < 3 && X.L.np > 10 ? { pid: X.m.ol.i } : null),
    h: ["\"Run it behind me,\" says {ol}", "{ol} has a suggestion"],
    s: [
      { x: "He has moved {odl} four yards on each of the last three snaps. {odl.} has started lining up somewhere else, and is trying to be casual about it.", v: { run: 1, away: -1, thr: 0 } },
      { x: "He says it every series, and very loudly. Loudly enough that {olb} has taken two steps that way before the ball is even set.", v: { run: -1, away: 1, thr: 0 } },
      { x: "He means it. But he is wearing three rolls of tape, and all eleven of theirs are within five yards of the ball, daring him.", v: { run: -1, away: 0, thr: 1 } },
    ],
    o: { run: ["Run it behind him", "Until they stop it"], away: ["Point there, go the other way", "Counter, away from {ol.}"], thr: ["Thank him, and throw", "Over the whole crowd"] },
    g: (k, q, C, X) => (k === "thr" ? [[X.u, "px", 6 * q, X.dv], [X.u, "pr", 0.12, X.dv]] : [[X.u, "ry", 7 * q, X.dv], [X.u, "pr", -0.2, X.dv]]),
    d: { run: "\"Okay,\" you say. {ol.} cracks something.", away: "You tell everybody but {olb.}.", thr: "\"Beautiful,\" you tell {ol.}, and call a pass." },
    t: {
      run: ["{odl.} has now tried three different spots. {ol.} keeps finding him.", "{ol.} told you. He also told their whole defense."],
      away: ["{olb.} went where {ol.} pointed. The ball did not.", "The strong side was wide open, and you ran away from it."],
      thr: ["They were all at the line, daring {ol.}. The ball went over every one of them.", "They were not even looking at the run. You threw into a crowd."],
    },
  },
  {
    k: "cleats",
    on: "a",
    c: (X) => (/rain|snow/.test(X.L.wx.k) && X.L.dn === 1 ? {} : null),
    h: ["Everybody is falling down", "The field has turned to soup"],
    s: [
      { x: "It is coming down harder, and midfield has a small current. The equipment manager has long spikes for everyone, and he has waited eleven years to be asked.", v: { all: 1, big: 0, no: -1 } },
      { x: "It is easing off, and the turf drains fast. The last three men who fell were all wearing the long spikes. They stick.", v: { all: -1, big: 0, no: 1 } },
      { x: "The edges are fine. The middle, where the big men live, is a swamp. {ol} has lost a shoe in it, and it has not come back up.", v: { all: 0, big: 1, no: -1 } },
    ],
    o: { all: ["Everybody changes shoes", "Long spikes for the whole team"], big: ["Just the linemen", "Long spikes in the middle only"], no: ["Nobody changes", "Shorter steps, that is all"] },
    g: (k, q, C, X) => [[X.u, "ry", 3.5 * q], [X.u, "rd", 3.5 * q]],
    d: { all: "The equipment manager weeps, and starts throwing shoes.", big: "The linemen sit down in a row and hold out their feet.", no: "\"Short steps,\" you say. Everybody takes short steps." },
    t: {
      all: ["Your men are standing up. Theirs are not. It is the shoes.", "The rain let up, and now your team runs like it is on a carpet with glue."],
      big: ["The big men have their feet under them. {ol.}'s shoe was found, and it is being honored.", "The big men are planted. Everyone else is sliding past them."],
      no: ["Short steps, dry turf coming. Everybody still has two ankles.", "Four men down on the last six snaps, and none of them were touched."],
    },
  },
  {
    k: "argue",
    on: "a",
    c: (X) => (X.L.q > 1 && X.L.dn === 1 && X.L.np > 24 ? { mn: Math.round(X.L.xs[X.op][9] / 60), tq: X.L.xs[X.op][9] > X.L.xs[X.u][9] * 1.15 ? 1 : 0 } : null),
    h: ["Your coordinators are arguing", "{oc} and {dc} have started pointing"],
    s: [
      { if: (X, C) => C.tq, x: "{on} has had the ball for {mn} minutes. {dc} says his men need a rest. {dl} is lying on his back and has asked for a priest or a sandwich.", v: { fast: -1, slow: 1, both: 0 } },
      { x: "{oc} wants to go faster. He says that {on} had ten men on the field for the last snap and eight for the one before it. {dc} says he is fine. {dc}'s men do look fine.", v: { fast: 1, slow: 0, both: -1 } },
      { x: "{oc} wants to go fast and {dc} wants to go slow, and both of them are looking at the wrong down marker. Your quarterback has now been given two plays.", v: { fast: 0, slow: -1, both: 1 } },
    ],
    o: { fast: ["{oc} wins. Hurry up", "More plays, less rest for the defense"], slow: ["{dc} wins. Slow down", "Fewer plays, a fresher defense"], both: ["Send one of them upstairs", "One voice on the headset"] },
    g: (k, q, C, X) =>
      k === "fast" ? [[X.u, "tp", -0.15], [X.u, "ry", 3 * q], [X.u, "px", 3 * q], [X.u, "rd", -1]] : k === "slow" ? [[X.u, "tp", 0.18], [X.u, "rd", 3 * q], [X.u, "pd", 3 * q]] : [[X.u, "px", 2.5 * q], [X.u, "pd", 2.5 * q]],
    d: { fast: "You point at {oc}. He tries not to dance.", slow: "You point at {dc}. He nods, once, like a door closing.", both: "You send {oc} upstairs. You can hear him being right all the way up." },
    t: {
      fast: ["{on} is still one man short. Going fast was the right side of the argument.", "The defense is out of air. {dc} is looking at you and saying nothing, very clearly."],
      slow: ["Your defense got up off the grass. {dl.} finished the sandwich.", "You slowed down, and nothing got any clearer. The offense has started to nap."],
      both: ["There is one voice on the headset now. It is so peaceful.", "Nobody was confused. They were just arguing. Now you are down a set of eyes."],
    },
    w: "x",
    n: 14,
  },
  {
    k: "dog",
    on: "a",
    c: (X) => (X.L.np > 14 && X.L.dn === 1 ? {} : null),
    h: ["There is a dog on the field", "A squirrel has possession"],
    s: [
      { x: "Nobody can catch it. You have about four minutes. Your two outside receivers have been running the same route all day, into each other.", v: { off: 1, def: 0, fun: -1 } },
      { x: "Nobody can catch it. You have about four minutes. {lb} and {sf} have been playing two different coverages, and each of them is sure.", v: { off: -1, def: 1, fun: 0 } },
      { x: "Nobody can catch it. You have about four minutes. Everybody is wound very tight. {qb} has not blinked since kickoff, and somebody just threw up in a perfectly good helmet.", v: { off: 0, def: -1, fun: 1 } },
    ],
    o: { off: ["Get the offense over here", "Four minutes on routes"], def: ["Get the defense over here", "Four minutes on coverages"], fun: ["Let them watch the animal", "Say nothing about football"] },
    g: (k, q, C, X) => {
      if (k === "fun") {
        X.L.m = X.L.m * 0.6;
        addMo(X.u, 16 * q);
        return [[X.u, "px", 2 * q], [X.u, "pd", 2 * q]];
      }
      return k === "off" ? [[X.u, "px", 4 * Math.max(q, 0.2)], ...(q < 0 ? [[X.u, "pd", -3]] : [])] : [[X.u, "pd", 4 * Math.max(q, 0.2)], ...(q < 0 ? [[X.u, "px", -3]] : [])];
    },
    d: { off: "You draw two routes on the grass, very far apart.", def: "You stand {lb.} next to {sf.} and make them say it at the same time.", fun: "You all watch. It is really fast." },
    t: {
      off: ["Your receivers are running different routes now. One of them waved.", "The offense was fine. {lb.} and {sf.} just covered the same man again."],
      def: ["{lb.} and {sf.} finally agree. They shook hands over it.", "The defense was fine. They are now thinking about it, and that is new."],
      fun: ["{qb.} blinked. He laughed, and then he looked like himself.", "They are still talking about the animal. They were supposed to be talking about the coverage."],
    },
    w: "x",
    n: 12,
  },
  {
    k: "backed",
    on: "o",
    c: (X) => (X.L.dn === 3 && X.L.ds >= 9 && X.L.y <= 24 ? { d3: X.L.ds, yy: X.L.y } : null),
    lev: 0.09,
    h: ["3rd and {d3}, and your end zone is right there", "Backed up, 3rd and {d3}"],
    s: [
      { x: "Ball at your own {yy}. Nobody is deep. {osf} has walked up to twelve yards. There is a whole empty field behind them, and {k} is standing next to you, thinking the same thing.", v: { qk: 1, draw: 0, thr: -1 } },
      { x: "Ball at your own {yy}. They are rushing three and dropping everybody else back past the sticks. Nobody has so much as glanced at {rb}.", v: { qk: 0, draw: 1, thr: -1 } },
      { x: "Ball at your own {yy}. They are sending seven. You can count them. {wr} has one man on him, and that man is looking at the quarterback.", v: { qk: 0, draw: -1, thr: 1 } },
    ],
    o: { qk: ["Quick kick, right now", "Give it back early, and far away"], draw: ["Draw to {rb.}", "Take the yards and punt from there"], thr: ["Throw it past the sticks", "Out of your own end zone"] },
    g: (k, q, C, X) => {
      const L = X.L;
      if (k === "qk") {
        L.np++;
        L.seen.qk = 1;
        const n = Math.min(99 - L.y, q > 0 ? ri(56, 68) : ri(40, 47));
        tick(9);
        say(`Quick kick! It rolls and rolls, ${n} yards. Nobody was back there.`, "", X.u, "pu");
        endDrive("Punt");
        turn(Math.max(4, 100 - L.y - n));
        return [];
      }
      L.call = k === "draw" ? "run" : "deep";
      return [[X.u, k === "draw" ? "ry" : "px", 10 * q, X.dv]];
    },
    d: { qk: "{k.} runs on without his helmet buckled.", draw: "{qb.} drops back, and hands it to {rb.} like a secret.", thr: "You tell {wr.} to run and {qb.} to trust him." },
    t: {
      qk: ["That quick kick turned the whole field around.", ""],
      draw: ["They were all standing at the sticks. {rb.} got a long look at the grass.", "They sent everybody. {rb.} met all of them."],
      thr: ["Seven of them came, and {wr.} had the rest of the field.", "Eight men were waiting back there. It was never open."],
    },
    n: 1,
    w: "p",
    arc: { draw: "run", thr: "jump" },
  },
  {
    k: "hotqb",
    on: "d",
    arc: { bz: "stop", cov: "stop", dis: "stop" },
    c: (X) => {
      const s = X.L.ps[X.m.oqb.i] || {};
      return X.L.dn === 1 && (s[1] || 0) >= 8 && s[0] / s[1] >= 0.62 ? { cp: s[0], at: s[1] } : null;
    },
    h: ["{oqb} is {cp} of {at}", "{oqb} cannot miss"],
    s: [
      { x: "The ball is out of his hand in under two seconds, every time. Your blitz keeps getting there just in time to shake it.", v: { bz: -1, cov: 1, dis: 0 } },
      { x: "He has had all day back there. He has had time to point at people. There is not a mark on his jersey, and he has started humming.", v: { bz: 1, cov: -1, dis: 0 } },
      { x: "He looks over your defense, laughs, changes the play, and he is right. He has done it on nine of the last ten snaps. The tenth was a sneeze.", v: { bz: 0, cov: -1, dis: 1 } },
    ],
    o: { bz: ["Get after him", "More blitzes, on this drive"], cov: ["Drop eight", "Make him throw it into a crowd"], dis: ["Show one thing, play another", "Everybody moves after he looks"] },
    g: (k, q, C, X) => [[X.u, "pd", 7 * q, X.dv], ...(k === "bz" ? [[X.u, "bz", 0.6, X.dv]] : k === "cov" ? [[X.u, "cov", 2, X.dv]] : [])],
    d: { bz: "You send the house and the garage.", cov: "You drop eight and dare him.", dis: "You tell all eleven to lie." },
    t: {
      bz: ["{oqb.} has grass on his back for the first time today. The humming has stopped.", "You blitzed a man who gets rid of it in two seconds. He appreciated the space."],
      cov: ["{oqb.} is holding the ball. There is nowhere quick to go with it.", "You gave {oqb.} even more time. He used it to pick a favorite."],
      dis: ["{oqb.} changed the play into the wrong one twice. He has stopped laughing.", "He was not reading you at all. You all moved for nothing."],
    },
  },
  {
    k: "scram",
    on: "d",
    arc: { lane: "stop", spy: "stop", come: "stop" },
    c: (X) => (X.m.oqb.a === 1 && X.L.np > 10 && X.L.dn < 3 ? {} : null),
    h: ["{oqb} keeps getting out", "You have not tackled {oqb} yet"],
    s: [
      { x: "Your ends run right past him, up the field, with great energy. Then he steps up and leaves through the door they left open.", v: { lane: 1, spy: 0, come: -1 } },
      { x: "The rush is fine. He just waits, finds nobody in the middle, and strolls through it. {lb} ({lb#}) is the one man you have who can run with him.", v: { lane: 0, spy: 1, come: -1 } },
      { x: "He is watching the rush and not his receivers. He has not thrown one on the run all day. When somebody gets close, he turns his back.", v: { lane: -1, spy: 0, come: 1 } },
    ],
    o: { lane: ["Rush in your lanes", "Four men, no heroes, nobody passes him"], spy: ["{lb.} follows him everywhere", "One less man in coverage"], come: ["Come after him", "Extra rushers, on this drive"] },
    g: (k, q, C, X) => [[X.u, "rd", 5 * q, X.dv + 1], [X.u, "pd", 4 * q, X.dv + 1], ...(k === "come" ? [[X.u, "bz", 0.5, X.dv]] : [])],
    d: { lane: "You draw four straight lines and tap them with the marker.", spy: "You introduce {lb.} to his new best friend.", come: "You tell them all to go and get him." },
    t: {
      lane: ["The doors are shut. {oqb.} has run into the same man three times.", "Your ends are being very polite, and {oqb.} is not."],
      spy: ["{oqb.} looked up and saw {lb.}. He has looked up and seen {lb.} on every snap since.", "{lb.} is following him beautifully. The man {lb.} used to cover is wide open."],
      come: ["{oqb.} turned his back and there was nobody behind him to help.", "You rushed more men past him. He waved at each one."],
    },
  },
  {
    k: "bark",
    on: "d",
    c: (X) => (X.L.dn === 1 && X.L.np > 8 && X.L.y < 80 ? { pid: X.m.cb.i, id: X.m.cb.i, t: X.m.cb.t } : null),
    h: ["{owr} will not stop talking to {cb}", "{owr} has opinions about {cb}'s family"],
    s: [
      { x: "{owr.} already has one warning. The line judge is four feet away and has put his hand on his flag. {cb.} is about to say something back.", v: { shh: 1, talk: -1, ref: 0 } },
      { if: (X, C) => [2, 4, 5].includes(C.t), x: "{cb.} is grinning. He plays better angry. He has told you so, his mother has told you so, and it is in his report cards.", v: { shh: -1, talk: 1, ref: 0 } },
      { x: "{owr.} saves it for when nobody is looking. He just stepped on {cb.}'s hand and helped him up by the other one. The officials are all watching the clock.", v: { shh: 0, talk: -1, ref: 1 } },
    ],
    o: { shh: ["Smile and say nothing", "{cb.} keeps his mouth shut"], talk: ["Go ahead, answer him", "{cb.} may say what he likes"], ref: ["Have a word with an official", "Ask them to watch the hands"] },
    g: (k, q, C, X) => {
      const p = P(C.id);
      if (p) p.m = cl(p.m + (k === "talk" ? 4 : k === "shh" ? -2 : 1), 5, 99);
      if (k === "shh" && q > 0) sideFlag(X.op, 10, `${X.m.owr.s} is still talking when the flag lands on his shoe.`);
      if (k === "talk" && q < 0) sideFlag(X.u, 10, `${X.m.cb.s} answers him at full volume. The flag was for that.`);
      return [[X.u, "pd", (k === "shh" && q > 0 ? 2 : 5) * q, X.dv + 1]];
    },
    d: { shh: "You put a finger to your lips. {cb.} smiles like a crocodile.", talk: "\"Go ahead,\" you tell {cb.}.", ref: "You mention {cb.}'s hand to the line judge, softly." },
    t: {
      shh: ["{owr.} has nobody to talk to, and it is ruining his day.", "{cb.} has gone quiet all over. That is not how he plays."],
      talk: ["{cb.} has not stopped talking since, or let {owr.} catch anything he wanted.", "{cb.} is so busy with his next line that he missed a route."],
      ref: ["The line judge is watching {owr.}'s feet now. {owr.} is playing with his hands in his pockets.", "The officials were never the problem."],
    },
  },
  {
    k: "radio",
    on: "d",
    arc: { vet: "stop", kid: "stop", deep: "stop" },
    c: (X) => {
      const L = X.Q[X.u][6].filter(avail),
        a = L[0],
        r = L.slice(1),
        v = [...r].sort((p, q) => q.y - p.y || p.o - q.o)[0],
        y = r.filter((p) => p !== v).sort((p, q) => q.o - p.o)[0];
      return a && v && y && v.y > y.y && X.L.dn === 1 && X.L.np > 8 ? { a: X.nm(a), vt: X.nm(v), vo: v.o, vc: ["freshman", "sophomore", "junior", "senior"][v.y], yg: X.nm(y), yo: y.o, yc: ["freshman", "sophomore", "junior", "senior"][y.y] } : null;
    },
    h: ["{a} needs a new shoelace and two series", "Who wears the radio?"],
    s: [
      { x: "{a} calls your defense, and he is getting an ankle taped. {on} shifts three times before every snap. {vt}, the {vc}, has seen all of it. {yg}, the {yc}, has seen a picture.", v: { vet: 1, kid: -1, deep: 0 } },
      { x: "{a} calls your defense, and he is getting an ankle taped. {on} has not huddled in two drives. There is no time to talk. {vt}, the {vc}, talks beautifully. {yg}, the {yc}, runs.", v: { vet: -1, kid: 1, deep: 0 } },
      { x: "{a} calls your defense, and he is getting an ankle taped. {on} keeps sending its tight ends in motion, and from the middle nobody can see where they go. From fifteen yards back you can.", v: { vet: -1, kid: 0, deep: 1 } },
    ],
    o: { vet: ["Give it to {vt}", "The {vc}, rated {vo}"], kid: ["Give it to {yg}", "The {yc}, rated {yo}"], deep: ["Give it to {sf.}", "He calls it from safety, behind everybody"] },
    g: (k, q, C, X) => [[X.u, "rd", 5 * q, X.dv + 1], [X.u, "pd", 5 * q, X.dv + 1]],
    d: { vet: "{vt} puts on the radio like a man putting on a tie.", kid: "{yg} puts on the radio and jumps when it talks.", deep: "{sf.} gets the radio and a much bigger voice." },
    t: {
      vet: ["{vt} has called out their last two plays before the snap. He yawned during one.", "{vt} is explaining it very well. They are already running the next one."],
      kid: ["{yg} does not say much. He just gets there.", "{yg} has everybody lined up perfectly, for a different formation."],
      deep: ["{sf.} can see all of it from back there. Nobody has been open in motion since.", "By the time {sf.}'s voice gets to the line, the line is busy."],
    },
  },
  {
    k: "nohud",
    on: "d",
    arc: { sub: "stop", stay: "stop", to: "stop" },
    c: (X) => (X.L.cd && X.L.cd[4] >= 5 && X.L.dn < 4 && X.L.y < 88 && X.L.to[X.u] > 0 ? { tt: toS(X.L.to[X.u]), yy: yl(X.L.y) } : null),
    lev: 0.06,
    h: ["Your line is out of breath", "They are not letting you breathe"],
    s: [
      { x: "They snap it every fourteen seconds. {dl} just asked a cameraman for water. Nobody has been able to get off the field, and the next man through will not be touched. You have {tt}.", v: { to: 1, sub: -1, stay: 0 } },
      { x: "They have just sent in a tight end. The rule says that when they change men, you may too, and the official will stand over the ball until you do. You have {tt}.", v: { to: 0, sub: 1, stay: -1 } },
      { x: "They are at {yy}, going fast, and falling apart. The last snap hit {oqb} in the knee, and their center is bent over double. You have {tt}. So do they, and theirs would help them more.", v: { to: -1, sub: 0, stay: 1 } },
    ],
    o: { to: ["Take a timeout", "Costs one. Everybody drinks"], sub: ["Run four fresh men on", "Quickly. Twelve men is five yards"], stay: ["Stay out there and hit them", "No help is coming"] },
    g: (k, q, C, X) => {
      if (k === "to") X.L.to[X.u]--;
      if (k === "sub" && q < 0) sideFlag(X.u, 5, "Twelve men on the field. One of them was still tying his shoe. Five yards.");
      return [[X.u, "rd", 6 * q, X.dv], [X.u, "pd", 6 * q, X.dv]];
    },
    d: { to: "Timeout. Four large men lie down at once.", sub: "You push four men onto the field by their belts.", stay: "\"They are more tired than you,\" you yell. It sounds true." },
    t: {
      to: ["That timeout got your line its legs back.", "Your timeout helped their center more than anyone. He sent over a wave."],
      sub: ["Four fresh men, legally, for free. You love that rule.", "The new men are in. They are standing where the old men were lying."],
      stay: ["You were right. They cracked first.", "Your line had nothing left, and they could smell it."],
    },
    n: 3,
  },
  {
    k: "left6",
    on: "d",
    arc: { load: "stop", hold: "stop", slant: "stop" },
    c: (X) => (X.L.dn === 1 && X.L.st[X.op][0] >= 35 && X.L.y < 85 ? {} : null),
    h: ["They have run left six times", "The same play, again"],
    s: [
      { x: "Same guard, same gap, same four yards. {oqb} is not even pretending to fake it. He watches it go, like a man seeing off a train.", v: { load: 1, hold: -1, slant: 0 } },
      { x: "On the last two, {ote} leaked out to the right, all by himself, waving politely. Nobody on your side has mentioned it but you.", v: { load: -1, hold: 1, slant: 0 } },
      { x: "Their left guard sits back on his heels when it is a pass and leans when it is a run. He is leaning so far that he has grass on his face mask.", v: { load: 0, hold: -1, slant: 1 } },
    ],
    o: { load: ["Move everybody left", "Extra men on that side"], hold: ["Stay home", "Make the tackle, and watch the other side"], slant: ["Shoot the gap", "Beat the guard to the spot, or miss badly"] },
    g: (k, q, C, X) => (k === "hold" ? [[X.u, "pd", 6 * q, X.dv + 1], [X.u, "rd", -1, X.dv]] : [[X.u, "rd", 8 * q, X.dv + 1], ...(q < 0 ? [[X.u, "pd", -5, X.dv]] : [])]),
    d: { load: "You slide the whole front over, and a safety, and a prayer.", hold: "\"Stay home,\" you tell them. It is the least popular thing you say.", slant: "You tell {dl.} to go when the guard's face touches the grass." },
    t: {
      load: ["They ran left again. There were seven of you there.", "Everybody went left. {ote.} went right, waving."],
      hold: ["They finally threw it to {ote.}, and there was a man standing next to him.", "You stayed home. They kept coming to your home."],
      slant: ["{dl.} got to the spot before the guard did. He has met the runner.", "{dl.} shot the gap. It was the wrong gap, and it was a pass."],
    },
  },
  {
    k: "gl",
    on: "d",
    c: (X) => (X.L.y >= 92 && X.L.dn < 4 && X.L.dn > 1 ? { yy: 100 - X.L.y } : null),
    lev: 0.09,
    h: ["They are on your {yy}", "{yy} to go, and it is your goal line"],
    s: [
      { x: "They took out both receivers and brought in an extra tackle. He is breathing like a man who has been told this one is about him.", v: { pack: 1, flat: -1, edge: 0 } },
      { x: "It is their biggest set. But {orb} is wearing his gloves, and {orb.} never wears gloves to block. He is trying very hard not to look at the flat.", v: { pack: -1, flat: 1, edge: 0 } },
      { x: "{oqb} has kept it himself down here three times this year. He is wiping his hands and looking at the pylon, and then at everything but the pylon.", v: { pack: -1, flat: 0, edge: 1 } },
    ],
    o: { pack: ["Everybody in the middle", "Eleven men, two yards wide"], flat: ["Watch the back out of it", "One man goes wherever {orb.} goes"], edge: ["Set the edge", "Nobody gets to the pylon"] },
    g: (k, q, C, X) => [[X.u, "rd", 9 * q, X.dv], [X.u, "pd", (k === "flat" ? 10 : 6) * q, X.dv]],
    d: { pack: "You put every large man you own in one place.", flat: "You tell {lb.} to go wherever {orb.} goes, including home.", edge: "You tell {cb.} that the pylon is his now." },
    t: {
      pack: ["The extra tackle's big moment was mostly you.", "Everybody was in the middle. The ball was not."],
      flat: ["{orb.} slipped out into the flat, and {lb.} slipped out with him.", "{orb.} was the decoy. He is still out there, in his gloves."],
      edge: ["{oqb.} went for the pylon and found {cb.} living there.", "You guarded the pylon. They went over the center."],
    },
    n: 1,
    w: "p",
    arc: { pack: "stop", flat: "stop", edge: "stop" },
  },
  {
    k: "rot",
    on: "d",
    arc: { keep: "stop", rest: "stop", half: "stop" },
    c: (X) => (X.L.q === 3 && X.L.dn === 1 ? { ck: clk(X.L.c), yy: yl(X.L.y), pl: X.L.xs[X.op][0] + X.L.xs[X.op][1] } : null),
    h: ["Rest the front four now?", "{dl} wants a breather"],
    s: [
      { if: (X, C) => C.pl >= 34 || X.L.y < 45, x: "{on} has run {pl} plays, and {dl} has been out there for all of them. They are at {yy}. There is a whole fourth quarter behind this one, and it will want him.", v: { rest: 1, half: 0, keep: -1 } },
      { if: (X, C) => X.L.y >= 40, x: "They are at {yy} and moving. {dl} is tired, but he has made the last two stops. Your second line has been in twice today, and {on} scored both times.", v: { rest: -1, half: 0, keep: 1 } },
      { x: "The ends are fresh. The two men inside are not, and {dl} is one of them. He has been leaning on {ool} to stay upright, and {ool.} has started to feel responsible for him.", v: { rest: 0, half: 1, keep: -1 } },
    ],
    o: { rest: ["Rest all four", "Weaker now, stronger in the fourth"], half: ["Rest the two inside", "The ends stay in"], keep: ["Leave them in", "Get this stop first"] },
    g: (k, q, C, X) => (k === "keep" ? [[X.u, "rd", 5 * q, X.dv], [X.u, "pd", 4 * q, X.dv], ...(q < 0 ? [[X.u, "rd", -3, "q4"]] : [])] : [[X.u, "rd", k === "rest" ? -3 : -1, X.dv], [X.u, "rd", 6 * q, "q4"], [X.u, "pd", 6 * q, "q4"]]),
    d: { rest: "Four men come off, and the bench groans.", half: "The two inside come off. The ends look insulted.", keep: "\"One more,\" you tell {dl.}. He holds up one finger. It is the wrong finger." },
    t: {
      rest: ["The fourth quarter, and your front four look like it is the first. That rest is paying.", "The front four are rested. They are also cold, and it shows."],
      half: ["The two you rested are pushing {ool.} around now. He feels less responsible.", "It was never the two inside."],
      keep: ["They stayed in, and they stood up. It was the right time to ask.", "It is the fourth quarter, and {dl.} has nothing left. You used it all in the third."],
    },
    n: (X) => (X.L.q > 3 ? 1 : 99),
  },
  {
    k: "star2",
    on: "d",
    arc: { free: "stop", move: "stop", wait: "stop" },
    c: (X) => (X.L.dn === 1 && X.L.q > 1 ? { pid: X.m.dl.i, id: X.m.dl.i } : null),
    h: ["They are putting two men on {dl}", "{dl} has not been alone all day"],
    s: [
      { x: "Every snap, two blockers. {dl.} is holding them both and complaining to each. That means there is a man over there with nobody on him, and it is {lb}.", v: { free: 1, move: 0, wait: -1 } },
      { x: "The help always comes from their right guard. Their left tackle is all alone over there, and he is a freshman. He has been looking at {dl} like a boy looks at a dentist.", v: { free: 0, move: 1, wait: -1 } },
      { x: "It is their tight end who is helping, so he is not running any routes. They have thrown for four yards since they started doing it. {dl.} would still like to complain.", v: { free: -1, move: 0, wait: 1 } },
    ],
    o: { free: ["Send {lb.} through the gap", "He goes where nobody is"], move: ["Move {dl.} to the other side", "Line him up on the left tackle"], wait: ["Change nothing", "He keeps two of them busy"] },
    g: (k, q, C, X) => [[X.u, "rd", 4 * q, X.dv + 1], [X.u, "pd", 6 * q, X.dv + 1], ...(k === "free" ? [[X.u, "bz", 0.3, X.dv]] : [])],
    d: { free: "You show {lb.} the empty spot. He looks at it like it is a birthday.", move: "{dl.} changes sides and says hello.", wait: "\"You are doing great,\" you tell {dl.}. He does not think so." },
    t: {
      free: ["{lb.} keeps walking in through the door that {dl.} is holding open.", "{lb.} left, and the tight end finally had somewhere to go."],
      move: ["Their left tackle has asked to talk to his coach. {dl.} is waiting.", "They moved the help when {dl.} moved. It is the same two men with a different view."],
      wait: ["{dl.} still has two of them, and they still have nobody open. He sulks, and it works.", "They are happy to keep two men on {dl.} all night. Nobody made them pay for it."],
    },
  },
];
// how much clock three kneel-downs burn against that many timeouts
const kneelT = (t) => 3 * 40 - Math.min(3, t) * 36;
// A flag the call itself brought on. i is the side at fault.
function sideFlag(i, n, t) {
  const L = G.live,
    o = L.p;
  L.xs[i][8] += n;
  if (i !== o) {
    const g = Math.min(n, 98 - L.y);
    L.y += g;
    L.ds -= g;
    if (L.ds <= 0) {
      L.dn = 1;
      L.ds = Math.min(10, 100 - L.y);
    }
  } else {
    const g = Math.min(n, Math.floor(L.y / 2));
    L.y -= g;
    L.ds += g;
  }
  say(t, i === L.u ? "b" : "g", i);
}
function sideX() {
  const L = G.live,
    u = L.u,
    op = 1 - u,
    Q = lineup(),
    m = {};
  [u, op].forEach((i) => {
    const o = i === u ? "" : "o",
      ln = (k, w) => Q[i][k].slice(0, START[k]).filter(avail).sort((a, b) => w * (a.o - b.o))[0] || Q[i][k][0],
      A = { qb: Q[i][0][0], rb: Q[i][1][0], wr: Q[i][2][0], wr2: Q[i][2][1], te: Q[i][3][0], ol: ln(4, -1), ol2: ln(4, 1), dl: ln(5, -1), lb: ln(6, -1), cb: Q[i][7][0], sf: Q[i][8][0], k: Q[i][9][0] };
    for (const k in A) if (A[k]) m[o + k] = { i: A[k].i, o: A[k].o, a: A[k].a, t: A[k].t, y: A[k].y, s: sn(A[k].n), n: A[k].n };
  });
  return { L, u, op, Q, m, off: L.p === u, dv: L.dv || 0, me: lead_(L), nm: (p) => sn(p.n) };
}
// {qb} short name, {qb.} last name, {qb#} rating; anything else comes from the facts C.
function sideText(s, X, C) {
  const oc = G.co[my().oc],
    dc = G.co[my().dc],
    F = { on: T[X.L.t[X.op]].n, oc: oc ? oc.n : "your coordinator", dc: dc ? dc.n : "your defensive coach", cq: X.L.ot ? "overtime" : `the ${["", "first", "second", "third", "fourth"][Math.min(4, X.L.q)]}`, ...C };
  return s.replace(/\{(\w+)([.#]?)\}/g, (m, k, f) => {
    const p = X.m[k];
    if (F[k] != null) return F[k];
    if (!p) return "somebody";
    return f === "#" ? p.o : f === "." ? lastN(p.n) : p.s;
  });
}
// G.sq: the last week each kind of question came up this season, so the next one is a different one.
function sqOk(k, gap) {
  const q = G.sq && G.sq.y === G.y ? G.sq.k[k] : null;
  return !G.live.seen["k_" + k] && (q == null || G.w - q >= gap);
}
function sqMark(k) {
  if (!G.sq || G.sq.y !== G.y) G.sq = { y: G.y, k: {}, s: {} };
  G.sq.k[k] = G.w;
}
// Which mini-game each option opens: the first of its list not played yet today, or none, and then the call just runs.
function sideArc(D) {
  const ks = G.live.ks || [],
    A = {};
  for (const k in D.arc || {}) {
    const a = D.arc[k].split(" ").find((x) => !ks.includes(x));
    if (a) A[k] = a;
  }
  return A;
}
// Asks one of them if something fits. Returns true when it stopped the game.
const RARE = /^(kneel|toh|windq|cleats|sudden|backed|gl|fum|cramp|sec1|hotqb|script)$/;
function sideAsk(now, only) {
  const L = G.live;
  if (L.ot || L.k2 || L.ko != null || (L.mop || [])[L.u] || L.call) return false;
  const X = sideX(),
    v = lvg(),
    fit = [];
  for (const D of SIDE) {
    if (only ? D.k !== only : !sqOk(D.k, askLv() > 1 ? 4 : 99) || (now && !RARE.test(D.k))) continue;
    if ((D.on === "o" && !X.off) || (D.on === "d" && X.off)) continue;
    const C = D.c(X);
    if (!C) continue;
    const S = D.s.map((s, i) => i).filter((i) => !D.s[i].if || D.s[i].if(X, C));
    if (S.length) fit.push([D, C, S]);
  }
  if (!fit.length) return false;
  // the everyday ones wait until the game has been quiet, or tight
  if (!now && !only && !behind() && v < 0.11) return false;
  // the rare ones first: they fit few snaps, so take them when they come
  const [D, C, S] = wpick(fit, ([D]) => (D.lev || D.w === "p" || D.k === "gas" || D.k === "noise" ? 3 : 1));
  if (!only && !can(D.k, Math.max(v, D.lev || 0))) return false;
  // the state of the world: one the season has not shown yet, when there is one
  const old = (G.sq && G.sq.y === G.y && G.sq.s && G.sq.s[D.k]) || [],
    si = pick(S.filter((i) => !old.includes(i)).length ? S.filter((i) => !old.includes(i)) : S),
    s = D.s[si],
    tx = (t) => sideText(t, X, C),
    ks = Object.keys(D.o),
    rot = ri(0, 2),
    order = ks.map((_, i) => ks[(i + rot) % ks.length]);
  sqMark(D.k); // askC marks it again; the states below need the shelf to exist
  G.sq.s[D.k] = [...old, si].slice(-3);
  askC(D.k, tx(lineNew("sd" + D.k, D.h)), `${where(L)}. ${tx(s.x)}`, order.map((k) => [k, tx(D.o[k][0]), tx(D.o[k][1])]), {
    sd: si,
    C,
    b: ks.find((k) => s.v[k] === 0),
    w: D.w || "d",
    arc: sideArc(D),
    ...(C.pid ? { pid: C.pid } : {}),
  });
  return true;
}
// The answer: what it does now, and a line for later.
function sideGo(D, k) {
  const L = G.live,
    B = SIDE.find((x) => x.k === D.k);
  if (!B || !B.s[D.sd]) return;
  const X = sideX(),
    q = B.s[D.sd].v[k],
    tx = (t) => sideText(t, X, D.C);
  // the words are settled before anybody changes places
  const said = tx(B.d[k]),
    t = q && B.t[k] ? tx(B.t[k][q > 0 ? 0 : 1]) : "";
  say(said, "d", X.u);
  B.g(k, q, D.C, X).forEach((f) => f[2] && fx(...f));
  // the first snap is the one you asked for
  const a = B.on === "o" && B.arc && B.arc[k];
  if (a && !L.call && L.p === X.u && L.dn < 4 && !L.over) L.call = { throw: "short", jump: "deep", run: "run", pile: "run" }[(D.arc && D.arc[k]) || a.split(" ")[0]];
  if (t) L.fu = [...(L.fu || []), { t, g: q, k: D.k, at: L.np + (typeof B.n === "number" ? B.n : 6), ...(typeof B.n === "function" ? { f: 1 } : {}) }];
}
// Later in the game: how it turned out, said once, on the field and on the next card.
function sideTell() {
  const L = G.live;
  if (!L || !L.fu || !L.fu.length || L.over || L.dec || L.pre) return;
  const X = { L },
    i = L.fu.findIndex((f) => (f.f ? SIDE.find((x) => x.k === f.k).n(X) < 99 : L.np >= f.at));
  if (i < 0) return;
  const f = L.fu[i];
  L.fu = L.fu.filter((x) => x !== f);
  say(f.t, "d", L.u);
  L.tl = { t: f.t, g: f.g, n: L.nd || 0, q: L.q };
  if (!L.auto && (!L.bn || L.ln - L.bn.n > 2)) banner(f.g > 0 ? "You read it right" : "You read it wrong", f.g > 0 ? "g" : "t", f.t);
}
function sideTold(L) {
  return L.tl && L.tl.n === (L.nd || 0) ? `<p class="told"><b>${L.tl.g > 0 ? "You read that one right." : "You read that one wrong."}</b> ${L.tl.t}</p>` : "";
}
