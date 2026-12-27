// The rest of The Campus Daily: jokes about the game you just played, stories that run all season, the comic strip, the ads.
// Loads after daily.js. New lines go on the END of its lists, because a save remembers used lines by number.
const GAG = {
  blame: [
    `{P} blames a bee. It was in his helmet for a full quarter. "At some point we became friends," he said, "and then I had two problems."`,
    `{p} says he and his ex share a phone plan, and that she used all of the data on Friday "on purpose, watching boats."`,
    `{P} said he was saving his best for next week. He was asked if he had told anyone. He had not.`,
    `"I blinked," said {P}. He was asked when. "From about the first quarter," he said.`,
    `{P} blames his ex for keeping the air fryer. "You take a man's air fryer in October," he said, "you take his legs."`,
    `{p} brought a lawyer to the postgame. The lawyer is his cousin. The cousin sells pools. They have declined to comment, at length.`,
    `{P} claims he was iced by a toddler. "She pointed at me and said 'uh oh,'" he said. "Before the snap. BEFORE."`,
    `{p} said {o} played dirty. Pressed for an example, he said one of them asked how his mom was doing. "And he meant it," he said.`,
    `{P} blamed gluten. He was eating a sandwich.`,
    `{p} ran into his ex's new boyfriend at the coin flip. He was the coin flip guy.`,
    `{P} says his legs "went on a break." He and his legs are talking. They want to see other people.`,
    `{p} asked that the loss be ruled a scrimmage. He had filled out a form. The form was for a fishing license.`,
    `{P} said he could smell popcorn all day and it "got into the reads."`,
    `{p} blames a bad dream in which he was a chair. "I kept waiting for somebody to sit," he said. "All game."`,
    `{P} said he left it all on the field. He then asked if anyone had seen his retainer, because he had left it all on the field.`,
    `{p} says a fan threw him off by yelling his full name, his middle name, and his credit score.`,
    `{P} believes his ex hired the skywriter. The skywriter wrote "HE CRIED AT THE FERRY." He did cry at the ferry.`,
    `{p} blamed the coin. He has asked to see the other side of it.`,
    `Asked if he took the loss home with him, {P} said he had tried, but his roommate had put a sock on the door.`,
    `{P} blames the moon landing. He was given several chances to walk it back.`,
    `{p} says he was told to "stay in his lane" and stayed there, in the parking lot, until the second quarter.`,
    `{P} says his ex got their dog, their streaming password and, as of Saturday, his confidence. He is asking for the dog.`,
  ],
  credit: [
    `{P} thanked his barber, his bishop and his bookie, then said he meant his brother.`,
    `{p} said he saw his ex in row six with a man in a vest. "I have never run so fast in my life," he said. "I was running at the vest."`,
    `{P} says he has been visualizing. He visualizes the play, then the catch, then a small house by a lake with a woman named Denise.`,
    `{p} credits his grandmother, who called him soft at 6 a.m. and hung up.`,
    `{P} said he felt like a superhero out there. He had a towel on. We let him finish.`,
    `"I ate a whole rotisserie chicken in the shower," said {P}. He was asked if it was for luck. He asked what luck had to do with it.`,
    `{p} said he played for the name on the front of the jersey, because the name on the back is spelled wrong.`,
    `{P} said {o} talked all game. "One of them called me 'ma'am,'" he said. "And I thought, all right. Ma'am is going to work."`,
    `{P} told his ex he would call her if he scored. He has been told that is not a thing they agreed on.`,
    `{p} thanked the fans, then named them. It took a while. He got to Gary.`,
    `{P} says he owes this one to rage, stretching, and a bowl of oatmeal the size of a sink.`,
    `{p} was given the game ball. He asked if there was a cash option.`,
    `{P} says he got his swagger back. It had been in his other pants.`,
    `{p} says he now believes in ghosts. He would not say how this helped. The left guard, standing behind him, just nodded.`,
    `{P} asked to thank "the haters." He had printed out a list. He read it. It was mostly one aunt.`,
    `"They could not cover me," said {P}. "My landlord cannot find me either. It is a skill."`,
    `{p} cried on television, then cried at the clip of him crying on television. His mother has made it her doorbell.`,
    `{P} said he hit a man so hard that he himself remembered where he had left his keys.`,
  ],
  qb: [
    `{P} said the ball "just did not want to go to our guys." He has apologized to the ball.`,
    `{P} says he had three reads. The first was covered. The second was covered. The third was his ex, in section 108, eating a pretzel.`,
    `{P} blamed the play sheet on his wrist, which on closer look was a menu. "I called a lot of number sixes," he said. "It came with rice."`,
    `{P} was asked about his footwork. He looked at his feet as if they had just come in.`,
  ],
  kick: [
    `Kicker {P} says that from where he stood it was good. He was standing at the bar.`,
    `Kicker {P} was seen after the game quietly tipping over a goalpost made of straws.`,
    `Kicker {P}'s mother has asked the paper to say that he was a very wanted child.`,
  ],
  hl: [
    `{u} falls to {o}, then falls in parking lot`,
    `Coach {c} promises changes, buys new hat`,
    `{o} {s}: a review, with crying`,
    `Team "just needs to clean up a few things," such as all of it`,
    `{k} asked to stop saying "my bad" into the stadium microphone`,
    `Loss blamed on officials, wind, wives, a llama`,
    `Man who said "I have a good feeling" is asked to leave the group chat`,
    `{u} loses, wins argument about it at dinner`,
    `Defense last seen in line for the bathroom`,
    `Coach {c} tells team to look in the mirror; mirror now missing`,
    `{q} deletes all his apps, and one of ours`,
    `{o} wins {s}. Our photographer turned his back out of respect`,
  ],
  hw: [
    `{u} {s}. Go ahead and text your ex`,
    `{o} arrives with a dream, leaves with a parking ticket`,
    `{q} named mayor by a crowd with no power to do that`,
    `{u} wins, half of town now "always believed"`,
    `Coach {c} smiles; doctors have been told`,
    `{o} beaten so soundly that their mascot has retained us`,
    `Victory! Library now has a hot tub, nobody will say how`,
    `Man in face paint leads boardroom meeting Monday, is promoted`,
    `{s}. Bell tower rung for so long it has asked for overtime`,
    `Defense eats {o}, then eats`,
    `{u} beats {o}. Bakery sells out of a cake that says it`,
  ],
  hc: [`{u} loses by {n}, therapist's phone rings at 6:01 p.m.`, `{s}. If you are reading this to your dog, stop. He knows`, `Lost by {n}. Somebody's lucky hat has some explaining to do`],
  hwc: [`{u} by {n}. Usher delivers baby, names it Overtime`, `{s}. Coach {c} has been told he may now breathe out`, `{u} wins by {n}; man who left early sues himself`],
  hwb: [`{s}. {o} asks if the bus can pull up closer`, `Up by {n}, {u} lets the water boy call one. It works`, `{o} coach spends fourth quarter looking at houses`],
  hb: [`{s}. The band played taps and meant it`, `Lost by {n}. The mascot took off the head and just walked`, `"Any questions?" asks Coach {c}. There were many`],
  hr: [`{o} loses {s}. Their fans were very quiet in our bathrooms`, `Beat {o}. Local priest used a word`],
  hrl: [`{o} {s}. Do not answer the phone until Tuesday`, `Lost to {o}. Your brother-in-law has parked on your lawn`],
  cor: [
    `We said {q} "threw for 300." He threw for a while.`,
    `Last week's photo of the "football brain trust" showed four men at a car wash. They have since been hired.`,
    `The student who wrote "nobody reads this section" has been found, and thanked, and moved.`,
    `Our story "Ten Ways to Stay Warm at the Game" had nine ways. The tenth was removed by the fire marshal.`,
    `{p}'s ex has written to say she is not "bitter." She is "from Bitter," a town of 900. We regret the capital letter.`,
    `In Tuesday's word search, some readers found a word. It was not one of ours.`,
    `We reported that the dining hall had "passed inspection." It had passed AN inspection. It was for elevators.`,
    `This paper said Coach {c} "wept openly." It was onions. He would like it known that he was also sad.`,
  ],
  cls: [
    `FOR SALE: Parachute. Used once. Never opened. Small stain.`,
    `WANTED: Kicker's holder. Must have fingers. Must be willing to have fewer.`,
    `FOR SALE: Hot tub. Eleven linemen have been in it. Priced to move. It moved.`,
    `ROOMMATE LEFT. Taking his name off the lease and his mustard out of the fridge. Room open now.`,
    `LOST: Contact lens, 50-yard line. If you see a blurry man on his knees, that is me.`,
    `FOR SALE: Mattress. {g} sat on it. It is two mattresses now.`,
    `SEEKING: Man in the stands who caught my T-shirt. It was not from the cannon. I got carried away. I would like it back.`,
    `FREE TO GOOD HOME: Backup quarterback. House-trained. Hands off the remote.`,
    `FOR SALE: Megaphone. WIFE SAYS I HAVE TO.`,
    `NOTICE: To whoever is feeding the statue, please stop. It is getting bigger.`,
    `WANTED: Somebody to break up with my girlfriend for me before the bowl game. Will pay in bowl gifts.`,
    `FOR SALE: "World's Best Boyfriend" mug. Belonged to {p}. Reviews were mixed.`,
  ],
  let: [
    `"I have written to you nine times about the pigeons. I now believe you are the pigeons." Harold`,
    `"I sent the trick play again. This time I sent the horse." Dale`,
    `"My wife left me at halftime. I did not see it, I was in line for a pretzel. How was the pretzel, she will ask. It was good." Stan`,
    `"Is it legal to put {g} on my insurance? He sat on my car." A fan`,
    `"I am eight. I think you should try to score more. I drew a picture of it." Maddie, second grade`,
    `"I would like to talk about the national anthem. It was a kazoo." A veteran`,
    `"I was {q}'s kindergarten teacher. He did not share then either. Throw it to the tall one." Miss Pat`,
    `"To the man behind me who yelled 'RUN THE BALL' for three hours: we were on defense." Section 9`,
    `"I proposed to my wife during a timeout in 1981. They still have it. I would like the timeout back." Ron`,
    `"I am the punter. My mother has been writing to you. Please do not print her letters." The punter`,
    `"I am the punter's mother. I saw what he wrote." A mother`,
    `"Your crossword last week had 'mascot, six letters' and the answer was my husband's name." Linda`,
  ],
  blo: [
    `10:45 p.m., Greek Row: Kappa Rho reported a stolen couch. Kappa Rho was then found with nine couches. None was theirs.`,
    `2:30 a.m., coach's lawn: 400 plastic forks. Coach {c} was already out there, picking them up in his robe, naming suspects.`,
    `5:05 p.m., Lot A: Tailgate has been going since 2019. The men have formed a government. Officers were given a visa.`,
    `11:59 p.m., bookstore: {p} caught returning a textbook through the window. He was told that the door works. "Not for me," he said.`,
    `1:10 a.m., dorm: Smoke alarm. It was a grilled cheese made on a hair straightener. It was good. Officers stayed.`,
    `3:33 a.m., cemetery: Four men in robes. They were the kickers. It is "a kicker thing." They were let go in single file.`,
    `9:15 p.m., rec center: Pool closed. {g} did a cannonball. Looking for the water.`,
    `4:00 p.m., stadium: Woman, 83, banned for life for what she said to a line judge. She has asked for it in writing, for framing.`,
    `8:50 a.m., chapel: Two weddings booked at the same time. Both went ahead. There is now one large family and they will not leave.`,
    `7:40 p.m., drive-through: Horse at the window. Horse knew what it wanted.`,
  ],
  hor: [
    `Punters: You will be needed. That is never a good sign.`,
    `Coordinators: The booth has one door. Remember where it is.`,
    `Exes: You did nothing wrong. Sit in row six again.`,
    `Boosters: Your calls are being answered by a boy named Tim. Be nice to Tim.`,
    `Mascots: You cannot see your feet. This is a sign.`,
    `Safeties: Something long is coming your way. Look UP this time.`,
    `Tight ends: Someone will finally see you. In November.`,
    `Parents: He is eating fine. He is eating too fine. Send less.`,
  ],
  ovr: [
    `"I told him I needed space. He plays free safety. He gave me 40 yards." (campus shuttle)`,
    `"Coach said to play like my hair was on fire. So who gets in trouble for this?" (training room)`,
    `"He broke up with me by hand signals." (student section)`,
    `"It is not a mullet. It is a commitment." (barber shop)`,
    `"She is out of my league. Realignment might help." (dining hall)`,
    `"My tackle box is a sandwich box. My lunch box is a different sandwich box." (line meeting)`,
    `"I failed the class but I did pass the professor, on the stairs." (Old Main)`,
    `"He has a play-action personality. Looks like he is going to give you something." (laundry)`,
    `"I put my ex in the depth chart. Third string. She found it." (tight ends room)`,
    `"We are on a break. Like a TV timeout, but with crying." (parking garage)`,
  ],
  inj: [
    `{P} ({x}) is out {t}. A goose.`,
    `{P} ({x}) will miss {t}. He caught a cold, then a door, then the stairs.`,
    `{P} ({x}) is out {t} after losing a staring contest to the sun.`,
    `{P} ({x}) misses {t}. He tried to high-five a passing bus.`,
    `{P} ({x}) is out {t}. It was a pillow fight. There was a phone in the pillow.`,
    `{P} ({x}) will miss {t} after he yawned and something popped. He is 20.`,
    `{P} ({x}) is out {t}. He says he was saving a child. The child says he was on the monkey bars.`,
    `{P} ({x}) misses {t}. Karaoke. The knee slide.`,
    `{P} ({x}) is out {t} with a bruised rib and a bruised ego. The rib is ahead of schedule.`,
    `{P} ({x}) will miss {t}. A door said PULL.`,
  ],
  brief: [
    `{p} opens a car wash for charity, floods the chapel, washes the chapel.`,
    `{q}'s ex releases a song. It is very good. It names the play he ran on third down.`,
    `Poll: 71 percent of students want a win Saturday; 29 percent thought it was a parking survey.`,
    `{g} asked to stop leaning on the science building.`,
    `Coach {c} learns to text, sends the team one thumb.`,
    `Haunted locker raises asking price.`,
    `Team bus gets a new horn. It is somehow sarcastic.`,
    `{p} starts a podcast. His first guest is his ex. There is no second guest.`,
    `Campus goose promoted to associate goose.`,
    `Chess club defeats {o} chess club, storms own table.`,
    `{k} practices in the dark to "level the field." Finds a car.`,
    `Mascot and rival mascot seen at a quiet dinner. Neither took off the head.`,
    `Philosophy department asks if we ever really play {o}, or if {o} plays us.`,
    `{p}'s roommate has learned the whole playbook through the wall. He has notes.`,
    `Equipment room short 40 socks, all left. A left-footed man is sought.`,
    `Drone delivers pizza to practice, is tackled, is offered a scholarship.`,
    `{q} asked to stop signing autographs on parking tickets, which are then valid.`,
    `Booster's yacht named after Coach {c} sinks. Omen, says other booster, who has a yacht.`,
  ],
  fire: [`The band played him out. They had been practicing it since September.`, `He will be paid until 2041 to not be here. He called it "the dream."`, `He was seen in the drive-through, telling the speaker about the injuries.`, `His bobblehead night is still Saturday.`],
  hire: [`He slapped a table so hard at the press conference that it signed.`, `He brought his own whistle. It is the old school's whistle. They want it back.`, `He told the boosters he does not sleep. By the second question he was asleep.`, `He was given a key to the city. It is a small city. It is the same key as the gas station.`],
  // ---- new departments
  ask: [
    [`My boyfriend plays for {u} and calls me "Coach" by accident.`, `It is not by accident. Start charging him.`],
    [`My ex got the seats next to mine. For the season. What do I do?`, `Bring somebody tall. Then, by October, sit on his lap, purely to block the view.`],
    [`He says he loves me but he will not miss a game for my sister's wedding.`, `Your sister picked a Saturday in the fall. Whose side are you on?`],
    [`I called {q} by his backup's name.`, `So did we, in print. He cried. Send soup.`],
    [`Is it wrong to date two linebackers?`, `It is a zone. Know who has deep help.`],
    [`My husband painted the baby.`, `School colors? Then it is a christening.`],
    [`He texted "good game." We did not have a game. We had dinner.`, `And how did you play?`],
    [`I told him it was over and he threw a red flag.`, `After review, the call stands. He loses a timeout and the blender.`],
    [`My girlfriend roots for {o}. She was nice about it. Now what?`, `Get out of the house. That is how they do it.`],
    [`How do I tell my dad I do not like football?`, `From another state.`],
    [`{p} says he is "talking to nobody." He told four of us.`, `Hold a meeting. Elect a captain. Take his truck.`],
    [`My boyfriend cries after every loss. Is he sensitive?`, `Is he the kicker? Then it is just paperwork.`],
  ],
  nana: [
    `Nana takes {o} and the points. "I love my grandson. I do not love his left tackle."`,
    `Nana is 9-1 this year and has bought a boat. She cannot swim. "I will not need to," she says.`,
    `Nana says to stay away from the early game. "Somebody in that building got divorced on Thursday. You can smell it."`,
    `Nana's lock of the week is the under. "None of these boys has eaten a vegetable."`,
    `Nana was wrong last week and has asked who we think we are talking to.`,
    `Nana likes the home dog. "Also there is a dog in my home. It is not mine. He likes the over."`,
    `Nana will not pick our game again. The bank called.`,
    `Nana had a dream about {q}. He was a lamp. "He was a good lamp," she says. "Bright. Tipped over easy."`,
    `Nana says take {u}. She has seen the other quarterback's shoes.`,
    `Nana is not a bookie. She just has a lot of envelopes. Please stop coming to the back door before six.`,
  ],
  food: [
    `STADIUM NACHOS. Two stars. The cheese was warm and moved on its own. I was sad when it left.`,
    `FOOT-LONG HOT DOG. Three stars. Whose foot? It was a fair question and I was asked to leave the line.`,
    `THE LINEMAN PLATTER. Five stars. I am writing this lying down. Tell my family it was the ribs.`,
    `COFFEE, SECTION 120. One star. It was soup. I drank it all.`,
    `LOT C CHILI. Four stars. I saw my grandfather. He told me to go back.`,
    `DINING HALL FISH FRIDAY. No stars. It was Tuesday.`,
    `POPCORN, UPPER DECK. Three stars. I did not buy any. It just arrives.`,
    `COACH {c}'S STEAKHOUSE. Two stars. Ordered medium. Coach came to the table and told me it was "about effort."`,
    `WALKING TACO. Five stars. I chased it for a block.`,
    `KETTLE CORN. Five stars. A man in a bandana called me "boss." Nobody at home calls me boss.`,
    `VISITORS' SIDE PRETZEL. One star. It tasted like {o}.`,
    `BOTTLED WATER, NINE DOLLARS. Four stars. I have named it. We are very happy.`,
  ],
  obit: [
    `THE RUN GAME. Went quietly, up the middle, for no gain. It is survived by a fullback.`,
    `MY VOICE, 34. Lost in the third quarter. It is survived by a wheeze.`,
    `{p}'S SCOOTER. It gave everything it had on the library hill. {p} did not. Services at the bike rack.`,
    `THE GOOD GRILL. It went the way it wanted to: high, and in all directions.`,
    `{q}'S RELATIONSHIP. After a long illness, which she had been telling him about for months.`,
    `SECTION 9'S PATIENCE. Passed during a review that took longer than its childhood.`,
    `THE LUCKY SOCKS. Washed by a loved one. An arrest was made.`,
    `THE GROUP CHAT, 41 MEMBERS. It is survived by the other group chat, the one without Kyle.`,
    `THE FOAM FINGER. It pointed at many things. In the end it pointed at the grill.`,
    `MY PHONE. Dropped from the upper deck while filming {q}. It is still ringing. It is my ex. It was always my ex.`,
    `THE PUNT TEAM'S HOPES. Fair catch.`,
  ],
  poll: [
    [`Whose fault is it, in general?`, [`The kicker`, 41], [`My ex`, 33], [`{p}'s ex`, 22], [`Mine`, 4]],
    [`What should we do on fourth down?`, [`Go for it`, 58], [`Go for it, but crying`, 27], [`Horse play (Dale)`, 14], [`Punt`, 1]],
    [`Did {q} look at you?`, [`Yes, right at me`, 62], [`I am the safety`, 21], [`We are engaged`, 17]],
    [`How are you feeling about the season?`, [`Fine`, 12], [`"Fine"`, 71], [`I live in my car now`, 17]],
    [`Who wins: {g} or a vending machine?`, [`{g}`, 48], [`The machine`, 6], [`The chips`, 46]],
    [`Is Coach {c} good?`, [`Yes, since Saturday`, 44], [`No, since Saturday`, 43], [`Who?`, 13]],
    [`What is that smell in section 114?`, [`Chili`, 30], [`Earl`, 45], [`Victory`, 5], [`It is me`, 20]],
    [`Best thing about {o}?`, [`The road out`, 66], [`The other road out`, 31], [`A guy named Pete`, 3]],
    [`Are you over your ex?`, [`Yes`, 9], [`Who told you to ask me`, 74], [`She is at the game, look`, 17]],
  ],
  ads: [
    [`BIG RANDY'S USED TRUCKS`, `All of them run. Some of them stop.`, `Show this ad and Randy will look at it.`],
    [`LAW OFFICE OF DOUG`, `Hurt at a tailgate? Hurt BY a tailgate? Doug has been both.`, `First call free. Doug may cry.`],
    [`MATTRESS CAVE`, `Going out of business since 1994.`, `Bring a friend. Leave with a mattress. Leave the friend.`],
    [`EX-CELLENT MOVERS`, `We get your stuff back while she is at work.`, `Ask {p}. He got his blender.`],
    [`SAL'S PIZZA AND TUXEDOS`, `Extra sauce? Black tie.`, `Now also a dentist, Wednesdays.`],
    [`MADAME LORRAINE, PSYCHIC`, `She knew you would read this.`, `Do not ask about {o}. She has a cousin there.`],
    [`THE BLEACHER BUM MOTEL`, `Clean sheets, if you bring them.`, `Hourly, nightly, overtime.`],
    [`HANK'S HAIR`, `One cut. You will get the cut.`, `Hats sold at the door.`],
    [`LUCKY'S TOWING`, `We have your car.`, `Go {u}!`],
    [`KAPPA RHO CAR WASH`, `Your car will be wet. That is all we can promise.`, `Fire damage extra.`],
    [`GRANDMA JUNE'S PIES`, `Won the county fair nine times. The judge is my husband.`, `Ex-husband pie, October only: it is bitter.`],
    [`U-CRY STORAGE`, `One month free after any loss by 20.`, `Units come with a chair, facing the wall.`],
    [`BUCK'S BAIT, TACKLE AND WEDDINGS`, `You bring the ring. Buck has the worms.`, `Do not mix up the boxes again.`],
    [`THE THIRD DOWN BAR`, `Conversions nightly.`, `Kickers drink outside.`],
    [`DR. PHIL MCGEE, CHIROPRACTOR`, `He heard that crack too.`, `Not that kind of doctor. Not that kind of Phil.`],
    [`ACE BAIL BONDS`, `Rivalry week special: two for one.`, `Bring your brother-in-law. Leave without him.`],
    [`WANDA'S WAX MUSEUM`, `See Coach {c} in wax! He is slightly warmer.`, `Closed when it is hot out.`],
    [`BIG RANDY'S NEW TRUCKS`, `Randy got some new trucks. Do not ask.`, `Cash. Night only.`],
    [`HOTEL UNDER THE STADIUM`, `Hear every play. Feel every tuba.`, `Room 6 is Earl's.`],
    [`{p}'S LAWN CARE`, `He will tackle your weeds. He knows one way to do things.`, `Not responsible for gnomes.`],
    [`SPEED DATING, LOT C`, `Two-minute drill. No huddle.`, `Fathers will be escorted out.`],
    [`THE USED TROPHY STORE`, `Want to have won something?`, `We can scratch off any name.`],
    [`LAW OFFICE OF DOUG'S EX-WIFE`, `Better.`, `Ask her about Doug.`],
    [`GARY'S GOATS`, `Lawn, party, election.`, `All sales final. The goat decides.`],
    [`TOTALLY SAFE FIREWORKS`, `Now under new Steve.`, `Old Steve says hi, very loudly.`],
    [`HEARTBREAK HOTLINE`, `Your ex cannot come to the phone. We can.`, `Press 1 to cry. Press 2 for a linebacker.`],
  ],
  // three panels. A and B are two of our own men
  strip: [
    [[`A`, `She said she needs a man who listens.`], [`B`, `What else did she say?`], [`A`, `I do not know, man. Something.`]],
    [[`A`, `Coach says give 110 percent.`], [`B`, `I am in remedial math. That is all of them, right?`], [`A`, `That is all of them plus the bus.`]],
    [[`A`, `I texted my ex "good luck Saturday."`], [`B`, `She does not play.`], [`A`, `She is going to need it anyway.`]],
    [[`B`, `Why is your helmet on in the shower?`], [`A`, `Last time I took it off, we got a new quarterback.`], [`B`, `You are the quarterback.`]],
    [[`A`, `I memorized the playbook.`], [`B`, `Great. What is Red 40?`], [`A`, `It is in the chips.`]],
    [[`A`, `My girl says I never open up.`], [`B`, `You are a cornerback.`], [`A`, `THAT IS WHAT I SAID.`]],
    [[`B`, `You ate my sandwich.`], [`A`, `It had my name on it.`], [`B`, `It said HAM.`]],
    [[`A`, `I got a B on my test.`], [`B`, `Nice!`], [`A`, `It was a blood test. They want to see me.`]],
    [[`A`, `I am going to propose to her at midfield.`], [`B`, `Does she know?`], [`A`, `She does not know my name.`]],
    [[`B`, `Coach wants to see your film.`], [`A`, `Which film?`], [`B`, `Why did you say it like that?`]],
    [[`A`, `I hit him so hard he said thank you.`], [`B`, `That was the ref.`], [`A`, `Good manners on that ref.`]],
    [[`A`, `My ex is dating a kicker.`], [`B`, `Ouch.`], [`A`, `He will miss her too.`]],
    [[`B`, `Do you even know what quarter it is?`], [`A`, `The one with the eagle.`], [`B`, `...Go sit by the heater.`]],
    [[`A`, `I am seeing somebody new.`], [`B`, `Who?`], [`A`, `The eye doctor. I am seeing EVERYBODY new.`]],
    [[`A`, `Do these pants make me look slow?`], [`B`, `No, man.`], [`B`, `The running does.`]],
    [[`B`, `Where is the game ball?`], [`A`, `I gave it to a sick kid.`], [`B`, `That was my cousin. He is 31. He is hungover.`]],
    [[`A`, `I have a chip on my shoulder.`], [`B`, `Why?`], [`A`, `Missed my mouth.`]],
    [[`B`, `Coach says you are a leader.`], [`A`, `Of men?`], [`B`, `Of the line at the taco truck.`]],
    [[`A`, `She left me for a statistician.`], [`B`, `What are the odds?`], [`A`, `That is what HE said.`]],
    [[`A`, `I bench three plates.`], [`B`, `That is great.`], [`A`, `I dropped them. The dining hall is upset.`]],
    [[`B`, `You threw it right to them!`], [`A`, `They were open.`], [`B`, `...They WERE open.`]],
    [[`A`, `Doctor says I cannot play.`], [`B`, `He looked at your knee?`], [`A`, `He came to a game.`]],
  ],
  // one of these runs at a time, a chapter a week. {p} is the same man throughout
  saga: {
    goat: [
      "The goat",
      `A goat was found in the admissions office on Monday. It had eaten four applications and accepted two.`,
      `The goat has been let into the business school. "He interviewed well," said the dean. "He ate the case study."`,
      `The goat made the honor roll. {p}, who shares a lab table with the goat, did not. "He does not even take notes," said {p}. "He takes MY notes."`,
      `The goat is running for student body president. His only policy is hats. He will eat them. He leads by 20 points.`,
      `President Goat vetoed the budget by eating it. {p} was named chief of staff. He smells like it.`,
      `It is over. The goat has transferred to {o} for "a better fit" and 80 pounds of oats. {p} is not taking calls.`,
    ],
    couch: [
      "The couch",
      `{P} bought a couch online for ten dollars. The man said not to look under the cushions. The man then ran.`,
      `{P} looked under the cushions. He found a map, three teeth and a menu from a place that closed in 1962.`,
      `The map leads to the stadium. {p} was found at 3 a.m. digging at the 35. He says it was for "a class."`,
      `{p} hit something with the shovel. It was a second couch.`,
      `Under the second couch's cushions: a note. It says "PUT IT BACK." The handwriting is Coach {c}'s.`,
      `Both couches are gone. So is the 35-yard line. Coach {c} would only say, "Some things are bigger than football," and then he sat down very comfortably.`,
    ],
    ex: [
      "{p} and the ex",
      `{P} says he is over her. He has said it to this paper, to the bus driver, and to her, by letter, by pigeon.`,
      `The pigeon came back. It had a note. The note said "stop." The pigeon had been fed. {p} calls this "a good sign."`,
      `{p} has learned the guitar. He knows one chord. He has been under her window since Tuesday with it.`,
      `She has moved. The window is now Professor Lind's. Professor Lind has come to like the chord.`,
      `{p} and Professor Lind have formed a duo. Their song, "Third and Her," is number six in Ohio.`,
      `She came to the show. She stayed for the whole chord. Afterward she told {p} that he had grown. He said it was the boots. They are getting soup.`,
    ],
    beard: [
      "{p}'s beard",
      `{P} has said he will not shave until {u} loses the coin flip. It is a strange oath and nobody asked for it.`,
      `{p}'s beard now has its own locker. It is a better locker than the punter's.`,
      `A bird has moved into {p}'s beard. He says it is "team chemistry." The bird was at the walk-through.`,
      `The beard drew a flag for having too many men on the field.`,
      `The beard has signed a deal with a rake company. {p} gets a third. The bird has an agent.`,
      `{p} woke up clean-shaven. The beard was on the bus, in his seat, wearing his jersey. It starts Saturday.`,
    ],
    ghost: [
      "The ghost in the locker room",
      `Players report a ghost in the locker room. It is said to be a fullback from 1938. It is not mad. It just wants the ball.`,
      `The ghost moved {p}'s shoes. It put them where they belong. {p} has not slept.`,
      `A priest was called. He and the ghost talked for an hour. The priest now runs the wishbone.`,
      `The ghost has been asked to leave the film room. It keeps booing. The coaches say that is not why. That is why.`,
      `{p} let the ghost take one carry in practice. It went right through the line. Obviously.`,
      `The ghost has crossed over. {p} says it told him "third and short, son, just give me the ball," and walked into a light. The light was the snack machine. It is still in there.`,
    ],
    twin: [
      "{p}'s twin",
      `A man came to campus on Tuesday, saying he is {P}'s twin. {p} says he does not have one. They said it at the same time.`,
      `The twin has been going to {p}'s classes. {p}'s grades are up. {p} is "torn."`,
      `{p}'s girlfriend says that she can tell them apart. She said it to the twin.`,
      `The two men agreed to a race to settle who is real. They tied. The timing coach has gone home.`,
      `{p}'s mother was flown in. She looked at both. She said, "Oh no," and asked to see a third one.`,
      `The twin is gone. He left a note: "You were better at the football. I was better at the rest." {p} is asking who wrote it. It is his handwriting.`,
    ],
    chicken: [
      "Who took {g}'s chicken",
      `At 12:15 p.m. on Wednesday somebody took a whole chicken from {G}. The campus is on alert. {g} is at a table, very still.`,
      `Police have a drumstick. It was cleaned to a shine. "This is somebody who knew what he was doing," said the detective.`,
      `The suspects are down to three: {p}, a raccoon, and Coach {c}. All have been told not to leave town. The raccoon has a lawyer.`,
      `{p} took a lie detector test. He passed. The machine asked for a napkin.`,
      `New video shows the chicken leaving by itself. It was not cooked. It was a live chicken. It looked both ways.`,
      `The chicken has been found alive in the next county, working at a feed store under the name Denise. {g} drove out to see her. They talked. He came back with a salad. He is not all right.`,
    ],
  },
  // jokes that only run when they are true. {a}: the number
  fact: {
    tos: [`{u} turned it over {a} times. The ball has asked for a trade.`, `{a} turnovers. At one point {o} just held out a basket.`, `{u} gave the ball away {a} times, which makes it a charity, which makes it a tax matter.`, `After turnover number {a}, a man in row three gave away his own shoes.`, `After giveaway number {a}, {o} began saying "you shouldn't have."`, `{a} turnovers. The ball boy was tackled out of habit.`],
    toh: [`{o} turned it over {a} times. Our defense has sent a thank-you note and a bill for storage.`, `{a} takeaways. The defense now owns a small ball store.`, `{o} gave us the ball {a} times and once a set of keys.`, `{a} takeaways. {o} was last seen patting its pockets.`],
    sku: [`{q} was sacked {a} times and has asked to be mailed to the next game.`, `Sacked {a} times, {q} can now describe the sky in detail. "Mostly clouds," he said. "One looked like a rabbit. It was also open."`, `{a} sacks allowed. The line says that it was "looking at a different guy." All five of them. All day.`, `{q} went down {a} times. The grass has his face in it. It is a good likeness.`, `{a} sacks. {q} now flinches when people say "hi."`],
    skt: [`The defense had {a} sacks. Their quarterback has changed his major to something indoors.`, `{a} sacks. {o}'s quarterback left a voicemail for his mom from the 30, the 24 and the 11.`, `We got to him {a} times. He began lying down when he heard shoes.`, `{a} sacks. Our ends and their quarterback now have a standing dinner.`, `{a} sacks. {o}'s left tackle is listed as a missing person.`],
    run: [`{u} ran for {a} yards. {g} says that he moved "at least a town's worth" of people.`, `{a} yards on the ground. The ground is resting comfortably.`, `{a} rushing yards. {o}'s linebackers have asked for the plate number.`, `{u} ran it for {a}. Coach {c} was heard humming.`],
    nor: [`{u} ran for {a} yards. The band ran for more. At halftime. With tubas.`, `{a} yards rushing. A man with a walker in the north lot had 60.`, `{a} rushing yards. The chain gang brought a book.`, `{u} ran for {a} yards, not all of them the right way.`],
    air: [`{q}'s side threw for {a} yards. Air traffic control has asked for a schedule.`, `{a} passing yards. The birds have moved to {o}'s side of the state.`, `{a} yards through the air. A flight attendant offered {q} a job.`, `{a} passing yards. {o}'s corners are still running. Someone should call them.`],
    zip: [`{u} did not score. The scoreboard man was sent home at halftime to be with his family.`, `Zero. We counted again. We turned it over to see if there was anything on the back.`],
    shut: [`{o} did not score. They did come close to a hot dog stand.`, `A shutout. {o}'s kicker has never been so rested. He finished a novel.`],
    ot: [`It went to overtime. So did the babysitter. She owns the house now.`, `Overtime again. A baby born in the second quarter is now walking.`],
    thr: [`{u} went {a} on third down. The punter has asked for a chair, then a cot, then a will.`, `{a} on third down. Dale's horse would have made it. Dale has called to say so.`, `{a} on third down. The drives had the life of a mayfly and the same plans.`, `{a} on third down. Our punter is up for player of the year.`],
    rain: [`It rained all day. {p} says it hid the tears, and then said, "What tears?"`, `It rained. The tuba section held 40 gallons and a trout.`, `It rained. Six linemen shrank.`, `It rained so hard that the goal line was a guess.`],
    snow: [`It snowed. We lost sight of the punter in the second quarter. Please check your yards.`, `It snowed. A snowman on the visitors' sideline was sent in twice.`, `It snowed. The yard lines were moved by plow.`, `It snowed. {p} caught two passes and nine flakes, and was prouder of the flakes.`],
    cold: [`It was so cold that Coach {c}'s speech at halftime had to be thawed and listened to later.`, `It was so cold that two exes were seen sharing a blanket. Neither would like this printed.`, `It was so cold that the band's trombones stuck. One man is now part trombone.`, `It was so cold that the kicker was sent out as a tee.`],
    wind: [`The wind took three hats, a kick and a toupee. The kick has not been found. The toupee was good from 41.`, `It was so windy that {k} kicked one Saturday that lands Tuesday.`, `It was windy. The other team's cheer reached us before they did it.`, `The wind knocked over a fan. He says it was worth the seat.`],
  },
};
for (const k of ["blame", "credit", "qb", "kick", "hl", "hw", "hc", "hwc", "hwb", "hb", "hr", "hrl", "cor", "cls", "let", "blo", "hor", "ovr", "inj", "brief", "fire", "hire"]) DLY[k].push(...GAG[k]);
const ggF = (x, d) => (Array.isArray(x) ? x.map((y) => ggF(y, d)) : typeof x === "string" ? bgF(x, d) : x);
// like bgLine, for entries that are more than one string
const ggPick = (id, L, d) => {
  const k = +bgLine(id, L.map((_, i) => String(i)), {});
  return ggF(L[k], d);
};
function ggFacts(d) {
  const L = G.live,
    u = L.u,
    a = L.st[u],
    b = L.st[1 - u],
    x = L.xs[u],
    o = L.xs[1 - u],
    F = GAG.fact,
    C = [
      ["zip", !L.s[u]],
      ["shut", !L.s[1 - u]],
      ["tos", a[3] > 2, a[3]],
      ["toh", b[3] > 2, b[3]],
      ["sku", x[3] > 3, x[3]],
      ["skt", o[3] > 3, o[3]],
      ["ot", L.ot],
      ["run", a[0] > 229, a[0]],
      ["nor", a[0] < 56 && a[0] > 0, a[0]],
      ["air", a[1] > 339, a[1]],
      ["thr", x[4] > 7 && x[5] / x[4] < 0.26, `${x[5]} for ${x[4]}`],
      [L.wx && L.wx.k, L.wx && F[L.wx.k]],
    ].filter((c) => c[1] && F[c[0]]);
  return C.slice(0, 2).map((c) => bgLine("f" + c[0], F[c[0]], { ...d, a: c[2] }));
}
// a story runs six papers, then another begins
function ggSaga(d) {
  const S = GAG.saga,
    k0 = Object.keys(S);
  if (!G.sg || !S[G.sg.k] || G.sg.c > 6) {
    const g = my().r.filter((p) => !p.red).sort((a, b) => (b.p === 4) - (a.p === 4) || b.o - a.o)[0],
      m = dyMan([g.i]);
    G.sg = { k: k0[+bgLine("ysg", k0.map((_, i) => String(i)), {})], c: 1, P: m.n, G: g.n };
  }
  const s = G.sg,
    x = { ...d, P: s.P, p: dyL(s.P), G: s.G, g: dyL(s.G) },
    r = { t: bgF(S[s.k][0], x), c: s.c, l: bgF(S[s.k][s.c], x), end: s.c === 6 };
  s.c++;
  return r;
}
const ggMake = dyMake;
dyMake = function () {
  const y = ggMake(),
    d = dyD(G.live),
    no = [],
    A = dyMan(no),
    B = dyMan(no),
    X = dyP(d, A);
  y.f = ggFacts(X);
  y.sg = ggSaga(d);
  y.cs = { a: A.i, b: B.i, l: ggPick("ycs", GAG.strip, X) };
  y.ad = [ggPick("yad", GAG.ads, X), ggPick("yad", GAG.ads, X)];
  const S = ["ask", "nana", "food", "obit", "poll"].filter((k) => k !== G.dy2),
    a = S.splice(Math.floor(R() * S.length), 1)[0],
    b = S.splice(Math.floor(R() * S.length), 1)[0];
  G.dy2 = a;
  y.x = [a, b].map((k) => [k, k === "ask" || k === "poll" ? ggPick("y" + k, GAG[k], X) : bgLine("y" + k, GAG[k], X)]);
  return y;
};
const ggN = { ask: "Ask the ex", nana: "Nana's picks", food: "Concession stand review", obit: "In memory of", poll: "Student poll" };
const ggSec = ([k, v]) =>
  `<section><h2>${ggN[k]}</h2>${
    k === "ask"
      ? `<p><b>${v[0]}</b></p><p class="gg_a">${v[1]}</p>`
      : k === "poll"
        ? `<p><b>${v[0]}</b></p><div class="gg_p">${v
            .slice(1)
            .map(([n, x]) => `<div><span>${n}</span><i style="--w:${x}%"></i><b>${x}%</b></div>`)
            .join("")}</div>`
        : `<p>${v}</p>`
  }</section>`;
const ggAd = ([a, b, c], i) => `<aside class="gg_ad${i ? " alt" : ""}"><b>${a}</b><span>${b}</span><small>${c}</small></aside>`;
const ggStory = dyStory;
dyStory = () => {
  const y = dyNow();
  return ggStory() + (y && y.f && y.f.length ? `<h2>By the numbers</h2>${y.f.map((x) => `<p>${x}</p>`).join("")}` : "");
};
const ggBack = dyBack;
dyBack = () => {
  const y = dyNow();
  if (!y || !y.cs) return ggBack();
  const m = (i) => my().r.find((p) => p.i === i),
    A = m(y.cs.a),
    B = m(y.cs.b),
    st =
      A && B
        ? `<div class="gg_c"><h2>Two a Days</h2><div>${y.cs.l.map(([w, t], i) => `<figure class="n${i} ${w === "B" ? "r" : ""}"><p>${t}</p>${face(w === "A" ? A : B, G.u, 360)}</figure>`).join("")}</div></div>`
        : "",
    g = y.sg;
  return `${st}<div class="gg_s"><h2>${g.t}</h2><small>${g.end ? "The last chapter" : "Part " + g.c}</small><p>${g.l}</p>${g.end ? "" : `<small>More next week, unless we are sued.</small>`}</div>${ggBack().replace(/<\/div>$/, y.x.map(ggSec).join("") + "</div>")}<div class="gg_ads">${y.ad.map(ggAd).join("")}</div>`;
};
if (!G) render();
