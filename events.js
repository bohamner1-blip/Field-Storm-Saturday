// Weekly situations. {p} player {l} his last name {pos} his position {o} opponent {s} school {rv} rival {oc} {dc} coordinators {a} side character.
// Option: [label, extra small print, effects, result text, {r:[chance, good effects, bad effects, good text, bad text], n:[weeks or [seasons, week], next id]}]
// The small print a player reads is written from the effects by evFx, so it cannot promise anything that does not happen.
// sf: the option staff takes when the player skips it (free, always allowed, roughly neutral). Keep setups to 35 words, two choices, three at most.
// Effects: ad fans room integ boost (meters). room also moves every player's morale, fans every open target on your board, boost brings or costs cash.
// cash xp hrs; ri every open target; rt your top target; tm every player's morale; oq dq coordinator rating; fac a facility level;
// pm sus inj ov start cap gone (the player); hold, up: your offensive coordinator. c: conditions, all must hold, ! negates.
const EV = [
  {
    id: "late",
    w: 3,
    c: "star game",
    t: "{p} missed the bus",
    sf: 0,
    x: "Your {pos} was forty minutes late to walkthrough. {l} says he overslept. His roommate says he was at a photo shoot.",
    ch: [
      ["Run him at dawn", "", { room: 3, pm: -9 }, 'He throws up twice and says "yes, sir" both times. The seniors nod, and check their alarms.'],
      ["Let it go", "", { room: -4, pm: 14 }, "By Friday three more men have photo shoots. One of them is the long snapper."],
    ],
  },
  {
    id: "tutor",
    w: 2,
    t: "A tutor wrote the paper",
    sf: 0,
    x: "{p} turned in an essay his tutor mostly wrote. She admits it. Nobody outside the building knows.",
    ch: [
      ["Report it yourself", "", { integ: 8, sus: 2 }, "{l} sits two weeks and writes it again himself. It is worse, it is his, and he gets a C he brags about."],
      ["Lose the file", "", { integ: -9, room: 5 }, "The file is gone. The tutor is not, and she has excellent handwriting.", { n: [4, "leak"] }],
    ],
  },
  {
    id: "leak",
    w: 0,
    t: "A reporter has the tutoring story",
    sf: 0,
    x: "She has emails, and she is running it at noon. The NCAA will read it by one.",
    ch: [
      ["Own all of it", "", { integ: 6, ad: -5, fans: -2 }, "It is an ugly day and a short one."],
      [
        "Blame the academic staff",
        "",
        { integ: -3, room: -5, boost: 4 },
        "Nobody in the building believes you, and they all still work here. Somebody has returned your mug.",
      ],
    ],
  },
  {
    id: "boost",
    w: 3,
    c: "game",
    t: "The booster in the owner suite",
    sf: 0,
    x: "He paid for your weight room. He would like his nephew, a walk-on kicker, to get a look on Saturday. He is smiling.",
    ch: [
      ["Politely decline", "", { boost: -6, room: 4 }, "He stops smiling. Your special teams coach buys you a coffee."],
      ["Give the nephew a kickoff", "", { boost: 9, room: -5 }, "It goes out of bounds. The donor is delighted anyway."],
    ],
  },
  {
    id: "burner",
    w: 2,
    c: "star",
    t: "{p} has a second account",
    sf: 0,
    x: "Fans found an anonymous account ripping your play calling. The selfies on it belong to your {pos}.",
    ch: [
      ["Make him apologize to the team", "", { room: 4, pm: -8 }, "It is awkward, then somebody laughs, then it is over."],
      ["Ask what he would call", "", { pm: 14, oq: -2 }, "Two of his ideas are good. {oc} finds out whose they were, and sulks."],
    ],
  },
  {
    id: "rivalpaint",
    w: 3,
    c: "riv",
    t: "Somebody painted your statue",
    sf: 0,
    x: "It is rivalry week. The founder outside the library is wearing {rv} colors, head to boots. Your players want to answer it.",
    ch: [
      ["Leave it up all week", "", { room: 5, fans: -2 }, "Nobody walks past it without touching it."],
      ["Host a cleanup party", "", { fans: 7, hrs: -5 }, "Four thousand people show up with sponges."],
      [
        "Let the seniors respond",
        "",
        {},
        "",
        {
          r: [
            0.5,
            { fans: 7, room: 6 },
            { integ: -6, ad: -5 },
            "A parade float appears on their lawn. Legendary.",
            "Campus police return three of your linebackers at 4 a.m.",
          ],
        },
      ],
    ],
  },
  {
    id: "poach",
    w: 3,
    t: "Your coordinator took a call",
    sf: 0,
    x: "{oc} is on the short list for a head coaching job. He told you himself. The players have heard too.",
    ch: [
      ["Help him prepare", "", { room: 3, xp: 15, up: 1 }, "You spend an hour on his interview answers. That is how coaching trees grow."],
      ["Offer him a raise", "", { cash: -1, room: 3, hold: 1 }, "He signs. Other schools will need a much better offer now."],
    ],
  },
  {
    id: "qbfight",
    w: 3,
    c: "qb2",
    t: "Two quarterbacks, one huddle",
    sf: 1,
    x: "{p} is splitting the locker room with your other quarterback. Half the receivers have picked a side.",
    ch: [
      ["Name {l} the starter", "", { pm: 14, start: 1, room: -1 }, "Clear is kind. Mostly."],
      ["Let them compete", "", { room: -4, oq: 3 }, "Practice is sharp. The dining hall is not."],
    ],
  },
  {
    id: "grandma",
    w: 2,
    c: "game",
    t: "{p} needs to go home",
    sf: 1,
    x: "His grandmother raised him, and she is in the hospital. He will not ask you for the week off. His position coach did.",
    ch: [
      [
        "Send him home today",
        "",
        { pm: 18, room: 2, sus: 1 },
        "He misses Saturday. Nobody on that team ever forgets who bought the ticket.",
      ],
      ["Ask him to wait until Sunday", "", { pm: -12, ad: 3 }, "He plays. He never quite looks at you the same way."],
    ],
  },
  {
    id: "crowd",
    w: 2,
    t: "Empty seats in the student section",
    sf: 2,
    x: "The athletic director sends you a photo of the upper corner at kickoff. No caption.",
    ch: [
      ["Buy the students breakfast", "", { cash: -0.6, fans: 7 }, "The line wraps around the bookstore."],
      ["Open practice to campus", "", { fans: 5, hrs: -8 }, "Two thousand come. Your punter signs a cast."],
      ["Tell him winning fixes it", "", { fans: -3, room: 3 }, "It is accurate. He sends you the same photo again, but closer."],
    ],
  },
  {
    id: "presser",
    w: 3,
    t: "The question everybody wanted to ask",
    sf: 0,
    x: 'A columnist stands up. "Coach, is this program where you said it would be by now?" Eleven cameras lean in.',
    ch: [
      ["Praise the seniors, move on", "", { room: 3, fans: -2 }, "He writes 900 words about how you dodged it. They are, you have to admit, 900 good ones."],
      [
        "Go after the columnist",
        "",
        { fans: 7, ad: -5 },
        "The clip gets four million views. Your athletic director calls once, then again.",
      ],
    ],
  },
  {
    id: "hazing",
    w: 1,
    t: "What the freshmen will not say",
    sf: 0,
    x: "A freshman's mother calls. Something happened at the upperclassmen's house. No one is hurt, but her son will not talk about it.",
    ch: [
      [
        "Call the dean yourself",
        "",
        { integ: 8, room: -6 },
        "Two seniors lose their lockers for a week. The freshmen start sleeping again.",
      ],
      ["Keep it in the building", "", { integ: -7, room: 5 }, "You get most of the truth and deal with most of it.", { n: [4, "hazing2"] }],
    ],
  },
  {
    id: "hazing2",
    w: 0,
    t: "The university opened an inquiry",
    sf: 0,
    x: "The dean has interviewed nine players. Your name comes up in all nine: who knew, and when.",
    ch: [
      ["Turn over everything", "", { integ: 7, ad: -6 }, "The report says you were slow, and then honest."],
      ["Say you handled it", "", { integ: -8, room: 4 }, '"Handled" gets its own paragraph in the report.'],
    ],
  },
  {
    id: "nil1",
    w: 3,
    c: "nil star",
    t: "{p} wants a raise",
    sf: 1,
    x: "His agent, who is also his cousin, has an offer from a car dealer three states away. {l} says he wants to stay. The cousin says that costs money.",
    ch: [
      ["Pay the man", "", { cash: -0.7, pm: 18 }, "He signs in your office and hugs your secretary."],
      ["Hold the line", "", { pm: -12, room: 3 }, "Your veterans respect it. {l} updates his highlight reel."],
    ],
  },
  {
    id: "nil2",
    w: 2,
    c: "nil",
    t: "The player fund is short",
    sf: 2,
    x: "A donor backed out. The man who runs the fund has two weeks of payments due and a very long face.",
    ch: [
      ["Call donors all Sunday", "", { boost: 6, hrs: -10 }, "Eleven calls, eight yeses, one invitation to a duck blind."],
      ["Cover it yourself", "", { cash: -1, room: 5 }, "Every player is paid by Tuesday. They notice."],
      ["Tell the players it is late", "", { room: -5, integ: 5 }, "The group chat is not kind."],
    ],
  },
  {
    id: "nonil",
    w: 3,
    c: "nonil",
    t: "An envelope in the glove box",
    sf: 0,
    x: 'A local jeweler "helped" {p} with a truck, which is not allowed here. Your equipment manager saw the keys.',
    ch: [
      ["Report it and sit him", "", { integ: 10, sus: 2 }, "The NCAA calls it a minor violation. {l} walks to class."],
      ["Ask what else he has", "", { integ: -14, pm: 10, ri: 7 }, "Your recruits suddenly have nice watches.", { n: [5, "leak2"] }],
    ],
  },
  {
    id: "leak2",
    w: 0,
    t: "Two men in plain suits",
    sf: 0,
    x: "NCAA enforcement would like a word. They have the bill of sale for the truck.",
    ch: [
      ["Cooperate fully", "", { integ: 6, ad: -5, boost: -3 }, "There is a very cold meeting upstairs. Somebody has brought a printed photo of the truck. It is a nice truck."],
      [
        "Hire the good lawyers",
        "",
        { cash: -1 },
        "",
        {
          r: [
            0.5,
            { fans: 5, ad: 5 },
            { integ: -9, ad: -7 },
            "The case falls apart on a technicality.",
            "You lose, expensively and on the record.",
          ],
        },
      ],
    ],
  },
  {
    id: "agent",
    w: 2,
    c: "nil home",
    t: "Agents on the sideline",
    sf: 0,
    x: "Three agents got field passes for Saturday. Two of them have already texted your best juniors.",
    ch: [
      ["Pull the passes", "", { room: -2, integ: 4 }, "They watch from the parking garage."],
      ["Host an agent day", "", { room: 5, hrs: -9 }, "The players ask better questions than you expected."],
      ["Ask one for a favor", "", { integ: -6, rt: 14 }, "He puts in a good word with a recruit. It is not a free word."],
    ],
  },
  {
    id: "transferpal",
    w: 2,
    c: "star",
    t: "His best friend transferred",
    sf: 1,
    x: "{p}'s best friend left another school for a contender and posts about it daily. {l} has liked every one.",
    ch: [
      ["Make him a captain", "", { pm: 16, room: -4, cap: 1 }, "He stops scrolling. The seniors notice nobody asked them."],
      ["Say nothing", "", { pm: -5, room: 1 }, "He likes another one. Then, at two in the morning, he likes one from eighth grade."],
    ],
  },
  {
    id: "weather",
    w: 2,
    t: "Lightning within eight miles",
    sf: 0,
    x: "Practice is halfway done and the sky is the color of a bruise. {o} is indoors. You still need the red-zone period.",
    ch: [
      ["Clear the field", "", { room: 3, oq: -1 }, "It hits a light pole six minutes later. Your trainer stops shaking by supper."],
      ["Ten more minutes", "", { oq: 3, dq: 3, integ: -7 }, "Nothing happens. A parent filmed it."],
    ],
  },
  {
    id: "walkon",
    w: 2,
    t: "The walk-on everyone loves",
    sf: 1,
    x: "Four years, no scholarship, first in the building every day. A teammate slid a note under your door asking if there is one left.",
    ch: [
      ["Give him the scholarship", "", { room: 7, fans: 2, cash: -1.2 }, "The room comes apart. Somebody films it."],
      [
        "Save it for a recruit",
        "",
        { room: -3, rt: 12 },
        "You offer it to a kid with better knees. The walk-on is still first in the building.",
      ],
    ],
  },
  {
    id: "professor",
    w: 2,
    c: "away",
    t: "A professor will not budge",
    sf: 0,
    x: "{p} is failing organic chemistry by four points. The midterm is Friday. So is the flight.",
    ch: [
      ["Leave him home to take it", "", { integ: 6, sus: 1 }, "He gets a B-minus and calls you from the hallway."],
      ["Fly a proctor with the team", "", { cash: -0.4, pm: 6 }, "He takes it in a hotel ballroom next to a wedding."],
      [
        "Lean on the professor",
        "",
        { integ: -9, pm: 10, room: 3 },
        "The grade changes. The professor saves the voicemail.",
        { n: [4, "leak"] },
      ],
    ],
  },
  {
    id: "hotseat",
    w: 6,
    c: "hot",
    t: "The athletic director shuts the door",
    sf: 1,
    x: '"I like you. The trustees like winning. I can buy you time if you give me something to take upstairs."',
    ch: [
      ["Offer up an assistant", "", { ad: 9, room: -7 }, "It buys you a month. The staff meeting is quiet."],
      ["Bet on yourself", "", { ad: -3, room: 6 }, "The players hear about it. By dinner there is a sign in the weight room that says BET ON COACH, in tape."],
    ],
  },
  {
    id: "hype",
    w: 3,
    c: "good",
    t: "Everybody says you are good",
    sf: 1,
    x: "National TV wants a crew in your building all week. Your freshmen have started wearing sunglasses to meetings.",
    ch: [
      ["Let the cameras in", "", { fans: 5, ri: 4, room: -5 }, "It is a great show. You see too much of your own office."],
      ["Close the building", "", { room: 5, fans: -4 }, "Wednesday's practice is the best of the year."],
    ],
  },
  {
    id: "slump",
    w: 4,
    c: "bad",
    t: "The seniors asked for a meeting",
    sf: 0,
    x: "Players only, they said, then came and got you anyway. They want to know what the plan is. They mean it.",
    ch: [
      ["Say it is on you", "", { room: 5, ad: -3 }, "Nobody argues, and nobody leaves. Somebody passes you the good chair."],
      [
        "Ask who has quit",
        "",
        {},
        "",
        { r: [0.5, { room: 14 }, { room: -9 }, "A chair falls over. Then they go hit people.", "You can feel the room close."] },
      ],
    ],
  },
  {
    id: "recruitvisit",
    w: 3,
    t: "A recruit's father has questions",
    sf: 1,
    x: "He has a legal pad. Graduation rate, concussions, what happens to his son after an injury. Page two is worse.",
    ch: [
      ["Answer every one", "", { integ: 3, rt: 12, hrs: -9 }, 'He closes the legal pad. "Nobody else made it to page two."'],
      ["Talk about championships", "", { integ: -5, rt: 9 }, "He writes that down too, slowly, and underlines it, and the line is not a kind line."],
    ],
  },
  {
    id: "uniform",
    w: 2,
    c: "game",
    t: "The uniforms are chrome",
    sf: 1,
    x: "The apparel company will pay to see them on Saturday. The players love them. The alumni have not been told.",
    ch: [
      ["Wear the chrome", "", { cash: 1, room: 3, boost: -7 }, "You are visible from space. Your players have never looked happier."],
      ["Stay classic", "", { boost: 4, room: -2 }, "The alumni association sends a fruit basket."],
    ],
  },
  {
    id: "staffspat",
    w: 2,
    t: "Your coordinators are not speaking",
    sf: 2,
    x: "{oc} says the defense gets all the practice time. {dc} says the offense should try converting a third down.",
    ch: [
      ["Side with the offense", "", { oq: 4, dq: -3 }, "The defense hears by lunch. At practice your quarterback is touched very lightly on both shoulders, for an hour, by eleven men smiling."],
      ["Side with the defense", "", { dq: 4, oq: -3 }, "The quarterback hears by lunch. {oc} files his next script under Fiction."],
      ["Let them sort it out", "", { room: -2, xp: 15 }, "It takes three hours and one broken marker."],
    ],
  },
  {
    id: "legend",
    w: 2,
    t: "The old coach wants to visit",
    sf: 1,
    x: "He won here for twenty years, and there is a street named after him. He also has opinions about your tight ends.",
    ch: [
      ["Give him a whistle", "", { fans: 5, boost: 4, hrs: -9 }, "He stops a drill to teach a down block. He is right, which is annoying."],
      ["Maybe in spring", "", { boost: -4, room: 3 }, "He understands. The alumni board does not, and it has your home number."],
    ],
  },
  {
    id: "viral",
    w: 2,
    t: "A lineman ate the ceremonial corn dog",
    sf: 1,
    x: "All eleven feet of it, on live television, at the fair. {p} is now the most famous person at {s}.",
    ch: [
      ["Sell the shirt", "", { fans: 8, pm: 8, room: -5 }, "You sell nine thousand corn dog shirts."],
      ["Weigh him, then run him", "", { pm: -8, ov: 1, room: 2 }, "He runs. He regrets nothing."],
    ],
  },
  {
    id: "tvkick",
    w: 2,
    c: "home",
    t: "Television wants an 11 p.m. kickoff",
    sf: 1,
    x: "The network will pay for the slot. Your students have exams Monday, and your fans have knees.",
    ch: [
      ["Take the money", "", { cash: 1.5, fans: -7 }, "The band plays on. The band is very tired."],
      ["Refuse", "", { fans: 5, ad: -4 }, "The tailgate is glorious. The athletic director stays home."],
    ],
  },
  {
    id: "injuryrush",
    w: 2,
    c: "star game",
    t: "{p} is playing hurt",
    sf: 0,
    x: 'He is not at full speed and he knows it. The doctor says "probably fine," which is not a phrase you enjoy.',
    ch: [
      ["Rest him this week", "", { pm: -5, sus: 1, integ: 4, room: 2 }, "He is mad. He is also healthy."],
      [
        "Turn him loose",
        "",
        { pm: 8 },
        "",
        {
          r: [
            0.65,
            { room: 3 },
            { inj: 4, room: -4 },
            "He looks like himself by the second series.",
            "He pulls up in warmups, and that is his month.",
          ],
        },
      ],
    ],
  },
  {
    id: "alum",
    w: 2,
    c: "home",
    t: "A famous alum wants the sideline",
    sf: 1,
    x: "He has two platinum records and a wolf. The wolf is not negotiable.",
    ch: [
      ["Welcome them both", "", { fans: 6, rt: 6, ad: -7 }, "The wolf naps through a goal-line stand."],
      ["Neither of them", "", { fans: -3, room: 3 }, "He writes a song about it. It charts."],
    ],
  },
  {
    id: "flight",
    w: 2,
    t: "Somebody is tracking the plane",
    sf: 0,
    x: "The athletic director's jet is parked in a city with a conference office. By lunch your players are asking what league they are in.",
    ch: [
      ["Tell the team you know nothing", "", { room: 5, ad: -3 }, '"So nothing," says your center. They appreciate it anyway.'],
      ["Smile and say nothing", "", { boost: 7, room: -4 }, "Four donors call to ask which league. You ask which one they like."],
    ],
  },
  {
    id: "logo",
    w: 3,
    c: "nil",
    t: "{p} wore the wrong shoes",
    sf: 1,
    x: "The school has a ten-year shoe contract. {l} just signed with the other company, and wore the shoes to class. A lawyer has written.",
    ch: [
      ["Buy him out of it", "", { cash: -0.5, pm: 12 }, "He sends the shoes back. He keeps one pair, for his mother."],
      ["Make him cancel it", "", { pm: -13, boost: 5 }, "He cancels. He has started taking his calls in the parking lot."],
    ],
  },
  {
    id: "mentor",
    w: 2,
    t: "The coach who gave you your start",
    sf: 1,
    x: "He hired you when you slept in a film room. Now he is asking you to hire his son, who has been let go three times.",
    ch: [
      ["Hire the son", "", { cash: -0.4, boost: 7 }, "He is late on Monday. His father sends you a ham."],
      [
        "Say no, and say why",
        "",
        { room: 3, boost: -4 },
        'There is a long quiet on the line. "I would have said the same," he says, and you hope that is true.',
      ],
    ],
  },
  {
    id: "binder",
    w: 2,
    c: "game",
    t: "There is a binder on your chair",
    sf: 0,
    x: "It has every sideline signal {o} uses, in color, with tabs. Nobody on your staff will say who made it.",
    ch: [
      ["Send it to the league", "", { integ: 7, room: -3 }, "The league thanks you. Your staff looks at you like you sold the dog."],
      [
        "Turn to the first tab",
        "",
        { integ: -4 },
        "",
        {
          r: [
            0.7,
            { dq: 5, room: 4 },
            { integ: -6, ad: -6 },
            "Your linebackers call out plays before the snap. Nobody asks how.",
            "A camera catches your analyst holding up the page to compare.",
          ],
        },
      ],
    ],
  },
  {
    id: "trombone",
    w: 2,
    c: "star home",
    t: "The band needs a trombone",
    sf: 1,
    x: "{p} played in high school, and the trombone section has the flu. The band director wants your {pos} at halftime, in pads, for one song.",
    ch: [
      ["Let him play", "", { fans: 7, pm: 10, room: -4 }, "He misses your halftime speech and one note. Only the note makes the news."],
      ["Halftime is for football", "", { pm: -7, room: 3 }, "{l} hums through the whole meeting."],
    ],
  },
  {
    id: "banner",
    w: 5,
    c: "hot",
    t: "There is a plane over practice",
    sf: 0,
    x: "It is towing a banner with your name, your buyout and a spelling mistake. It has circled four times.",
    ch: [
      ["Wave at it", "", { room: 5, ad: -2 }, "The whole defense waves. The pilot tips a wing."],
      [
        "Call the man who paid",
        "",
        { boost: 3 },
        "",
        {
          r: [
            0.5,
            { boost: 4, fans: 4 },
            { fans: -5, ad: -3 },
            "He is seventy-four and mostly wants to talk about punting. You talk for an hour.",
            "He recorded the call. He is on the radio by five.",
          ],
        },
      ],
    ],
  },
  {
    id: "shirts",
    w: 3,
    c: "riv",
    t: "They already printed the shirts",
    sf: 0,
    x: "A bookstore near {rv} is selling a victory shirt with the final score on it. The game has not been played.",
    ch: [
      ["Tape one to the door", "", { room: 5, ad: -3 }, "Every player touches it on the way out. By Friday it is mostly tape."],
      [
        "Print your own, bigger score",
        "",
        { fans: 6 },
        "",
        { r: [0.5, { boost: 5 }, { room: -5, ad: -3 }, "You sell out by Thursday.", "Your number is taped to their door by Thursday."] },
      ],
    ],
  },
  {
    id: "sleep",
    w: 2,
    c: "star game",
    t: "{p} has stopped sleeping",
    sf: 0,
    x: "{l} is in the weight room at three every morning, with the lights off. He says he is fine. He says it very quickly.",
    ch: [
      [
        "Walk him to the counselor",
        "",
        { pm: 14, sus: 1 },
        "He is in there two hours. He misses Saturday, and on Sunday he sleeps until noon.",
      ],
      ["Eat breakfast with him daily", "", { pm: 9, hrs: -8 }, "On the fourth day he starts talking."],
      [
        "Say everybody is tired",
        "",
        { pm: -10, ad: 3 },
        "",
        {
          r: [
            0.6,
            { room: -1 },
            { gone: 1 },
            "His roommate starts walking over with him, so at least he is not alone.",
            "His mother comes and takes him home. She asks why nobody called her.",
          ],
        },
      ],
    ],
  },
  {
    id: "ocnap",
    w: 2,
    t: "{oc} has been sleeping at the office",
    sf: 1,
    x: "Eleven nights. This morning his wife dropped off a calendar their kids made, with his name written on one square.",
    ch: [
      ["Send him home until Friday", "", { oq: 4, hrs: -12 }, "He comes back with a haircut and four new plays. He looks like a person."],
      ["Let him work", "", { xp: 15, room: -2 }, "He said he was close to something. It was a cold."],
    ],
  },
  {
    id: "gapay",
    w: 2,
    t: "Four assistants, one bedroom",
    sf: 1,
    x: 'Your youngest coaches take turns with one mattress over a laundromat. One asked whether the couch in the lobby is "spoken for."',
    ch: [
      ["Raise all four", "", { cash: -0.6, room: 5 }, "They get two apartments and, by the smell of it, one air fryer."],
      ["Say everybody pays dues", "", { fans: 4, room: -3 }, "You use the story on the radio too. It gets a laugh there."],
    ],
  },
  {
    id: "dcyell",
    w: 2,
    t: "Nineteen seconds of {dc}",
    sf: 0,
    x: "A student filmed it over the fence. {dc} has a walk-on backed against a sled and is screaming in his face. He never touches him.",
    ch: [
      [
        "Sit him out this week",
        "",
        { integ: 6, room: 2, dq: -3 },
        "He watches from the booth. The walk-on gets a handwritten letter and keeps it.",
      ],
      ["Call it coaching", "", { dq: 4, integ: -6 }, "Your defense plays angry all week, and not all of it at the other team."],
    ],
  },
  {
    id: "recital",
    w: 2,
    t: "Six o'clock, second row",
    sf: 1,
    x: "Your youngest has a piano recital. A booster has a dinner for eleven recruits' families. They start at the same time.",
    ch: [
      ["Go to the recital", "", { hrs: -8, xp: 30, room: 3 }, "She misses a note, finds you in the second row, and keeps going."],
      ["Go to the dinner", "", { ri: 4, room: -3 }, "The families love you. Somebody sends you the video, and you watch it in the car."],
    ],
  },
  {
    id: "standdad",
    w: 2,
    c: "bench home",
    t: "Section 104, row 3",
    sf: 1,
    x: "{p}'s father coaches from the seat behind your family. Last week your mother-in-law turned around and answered him.",
    ch: [
      ["Invite him to practice", "", { pm: 11, hrs: -5 }, "He watches for two hours and gets quiet around the ninety-minute mark."],
      ["Talk to {l} about it", "", { pm: -6, room: 3 }, "He hands his father a map to Section 340."],
    ],
  },
  {
    id: "labs",
    w: 2,
    c: "star",
    t: "{p} wants to change his major",
    sf: 1,
    x: "He wants nursing. The labs are exactly when you hold practice. He has brought the course catalog, and a highlighter.",
    ch: [
      ["Build the week around him", "", { pm: 14, integ: 4, room: -4 }, "He learns to start an IV and read a cover two in the same week."],
      ["Ask him to wait until spring", "", { pm: -6, room: 2 }, "He says he understands. He leaves the catalog on your desk."],
    ],
  },
  {
    id: "gradrate",
    w: 2,
    t: "The number on slide nine",
    sf: 1,
    x: "Your graduation rate dropped again. The provost put it on a slide between parking revenue and a roof leak.",
    ch: [
      ["Hire two advisers", "", { cash: -0.6, integ: 6 }, "One of them used to run a prison library. Attendance is excellent."],
      ["Study hall at six in the morning", "", { integ: 5, tm: -4 }, "The library smells like coffee and resentment."],
    ],
  },
  {
    id: "concuss",
    w: 2,
    c: "star game",
    t: "{p} failed the test by a little",
    sf: 0,
    x: "He took a hit and could not say the months backwards. An hour later he could. He wants to take the test again, right now.",
    ch: [
      [
        "Sit him, no arguments",
        "",
        { inj: 2, pm: -6, integ: 5, room: 3 },
        "He is furious on Monday. On Wednesday he admits he does not remember Monday.",
      ],
      ["Let him retake it", "", { integ: -7, pm: 12, fans: 3 }, "He plays. The trainer writes down the date, the time and what you said."],
    ],
  },
  {
    id: "contact",
    w: 2,
    t: "The trainer has a chart",
    sf: 0,
    x: "Your players are sprinting slower every Thursday, and the line only goes one way. She would like you to cut the Wednesday hitting.",
    ch: [
      ["Cut the hitting", "", { tm: 5, dq: -2 }, "They race each other to the water. {dc} watches like a man at a funeral."],
      ["Keep hitting", "", { dq: 3, tm: -4 }, "The defense is sharp and the ice tubs are full."],
    ],
  },
  {
    id: "pills",
    w: 1,
    t: "The count is wrong",
    sf: 0,
    x: "Fourteen pain pills are missing from the training room. It could be one player with a problem, or one with a business.",
    ch: [
      [
        "Call the university police",
        "",
        { integ: 8, room: -6 },
        "They find him in a day. He gets a hearing, then a treatment bed, in that order.",
      ],
      [
        "Offer help, no police",
        "",
        { room: 6, ad: -6 },
        "He knocks at 11:40 that night. The athletic director hears about it after the clinic does.",
      ],
      ["Buy a new lock", "", { integ: -5, room: 3 }, "The count is right from then on. You think about it more than you expected to."],
    ],
  },
  {
    id: "radio",
    w: 2,
    t: "Dale is on line two",
    sf: 1,
    x: "Dale has called your radio show every week since you were hired. Dale would like to run the ball more. Dale has statistics.",
    ch: [
      [
        "Invite him to film study",
        "",
        { oq: 2, fans: 3, hrs: -8 },
        "He brings a binder and a casserole. Page nine is a real problem, and {oc} fixes it.",
      ],
      ["Take the next caller", "", { fans: -3, room: 2 }, "The next caller is Dale's brother."],
    ],
  },
  {
    id: "mole",
    w: 2,
    c: "game",
    t: "Somebody is talking",
    sf: 1,
    x: "The local paper printed your injury list, in order, spelled correctly. {o} can read. About sixty people knew.",
    ch: [
      ["Set a trap", "", { room: -5, xp: 35 }, "It was the dietitian. She thought it was public. You feel terrible about the trap."],
      ["Close practice to everyone", "", { fans: -4, room: 3 }, "It is so quiet you can hear the kickers thinking."],
    ],
  },
  {
    id: "podcast",
    w: 2,
    t: "A former player has a podcast",
    sf: 1,
    x: 'He was third string here. Episode one is called "What They Don\'t Tell You." Episode two is about you, and it is an hour and ten minutes long.',
    ch: [
      [
        "Go on the show",
        "",
        { fans: 5, room: 3, ad: -5 },
        "He is better at this than he was at safety. Some of it is fair, and you say so.",
      ],
      ["Let the alumni handle him", "", { boost: 5, fans: -4 }, "They handle him. Downloads triple."],
    ],
  },
  {
    id: "rumor",
    w: 3,
    c: "win !blue ranked",
    t: "Sources say you are leaving",
    sf: 0,
    x: "You found out from your barber. A bigger school is moving quickly, and your photograph is on the story. Nobody has called you.",
    ch: [
      ['"I am not going anywhere"', "", { fans: 6, ad: -4 }, "They cheer. Your agent, who had a plan, lies down on his office floor."],
      [
        '"I do not discuss jobs"',
        "",
        { ad: 7, room: -5 },
        "Upstairs they start being very nice to you. Your players notice how carefully you said it.",
      ],
    ],
  },
  {
    id: "dogfield",
    w: 2,
    t: "The practice field needs a name",
    sf: 1,
    x: "A donor will pay $1M to name it after his dog. The dog is Mr. Biscuits, and he is in your office.",
    ch: [
      ["Mr. Biscuits Field it is", "", { cash: 1, fans: -6 }, "The sign is tasteful. The paw print is not."],
      [
        "Keep the old name",
        "",
        { fans: 4, boost: -5 },
        'It stays "the practice field." The groundskeeper shakes your hand with both of his.',
      ],
    ],
  },
  {
    id: "cannon",
    w: 2,
    c: "home",
    t: "The hospital has a cannon problem",
    sf: 0,
    x: "Yours has gone off after every home touchdown since 1951. The new maternity wing is four hundred yards away.",
    ch: [
      ["Move it across the river", "", { fans: -5, ad: 4 }, "It sounds like somebody closing a car door in another town."],
      ["Keep it where it is", "", { fans: 6, ad: -5 }, "The student section fires it for a field goal, to make a point."],
    ],
  },
  {
    id: "chant",
    w: 2,
    c: "home",
    t: "The chant",
    sf: 0,
    x: "It was on national television, and it rhymes. The university president's mother was watching.",
    ch: [
      ["Ask them to stop", "", { fans: -4, ad: 5 }, "They boo, then listen, then chant something worse about you."],
      ["Write them a better one", "", { fans: 4, hrs: -7 }, "It is cleaner and meaner. The president's mother knows all of it."],
    ],
  },
  {
    id: "busdead",
    w: 4,
    c: "small away",
    t: "Mile marker 212",
    sf: 1,
    x: 'Bus one is on the shoulder with its hood up, a hundred and forty miles from the stadium. The driver has said "well" three times.',
    ch: [
      ["Charter another bus", "", { cash: -0.4, tm: 4 }, "It has reclining seats. Nobody wants to get off at the hotel."],
      ["Practice in the field", "", { oq: 2, tm: -3 }, "Two cows and a state trooper watch your red-zone plays."],
      [
        "Call alumni with trucks",
        "",
        { fans: 7, integ: -5 },
        "Thirty-one pickups arrive. Compliance has asked you not to describe it further.",
      ],
    ],
  },
  {
    id: "washer",
    w: 4,
    c: "small",
    t: "Both washing machines are dead",
    sf: 1,
    x: "The equipment manager is doing eighty-five uniforms at a coin laundry. He has asked for four hundred dollars in quarters.",
    ch: [
      ["Buy new ones", "", { cash: -0.4, room: 4 }, "The equipment manager reads you the manual aloud. He may be crying."],
      ["Hold a quarter drive", "", { boost: 4, ad: -3 }, "You raise nineteen thousand dollars, all of it in quarters."],
    ],
  },
  {
    id: "paycheck",
    w: 4,
    c: "small dog away",
    t: "The check has already cleared",
    sf: 0,
    x: '{o} is paying your school a lot of money to come and lose. The athletic director has asked, twice, that everyone "stay healthy."',
    ch: [
      ["Go there to win", "", { room: 5, ad: -3 }, "Your center asks if they keep the money either way. Then he laughs for a week."],
      ["Ask for a cut", "", { cash: 0.8, room: -3 }, "You get your ultrasound machine. The whole team signs it."],
    ],
  },
  {
    id: "booed",
    w: 4,
    c: "blue win",
    t: "You won, and they booed",
    sf: 0,
    x: "It was not by enough. A man in the third row held up the score you should have had. He did the math in pen.",
    ch: [
      ["Defend your players", "", { room: 5, fans: -5 }, '"They won a football game," you say, and leave the podium.'],
      ["Agree with the man", "", { fans: 6, room: -4 }, "He is interviewed. He thinks you should run it more."],
    ],
  },
  {
    id: "bronze",
    w: 4,
    c: "champ",
    t: "They want to build you a statue",
    sf: 1,
    x: "You won a title, so there is a committee. The clay model is taller than you, and it is pointing at the parking garage.",
    ch: [
      ["Say yes", "", { fans: 6, boost: 6, room: -6 }, "Your players salute it every morning, with great ceremony."],
      [
        "Make it the whole team",
        "",
        { room: 6, boost: -4 },
        "It takes the sculptor a year and most of his health. The long snapper is in front.",
      ],
    ],
  },
  {
    id: "parking",
    w: 3,
    c: "blue fr",
    t: "A freshman has a list",
    sf: 1,
    x: '{p} has been here a few weeks. He wants a parking space, a corner locker and a new roommate, because this one "breathes."',
    ch: [
      ["Give him the parking space", "", { pm: 14, room: -4 }, "The seniors park so close that he has to climb out of the window."],
      ["Give him the worst locker", "", { pm: -10, room: 3 }, 'It is next to the boiler. His next list has one item, and it is "sorry."'],
    ],
  },
  {
    id: "fortypts",
    w: 4,
    c: "dog",
    t: "He picked against you by forty",
    sf: 0,
    x: "On national television, an analyst said {o} would name the score. Then he got the name of your school wrong, twice.",
    ch: [
      ["Loop it in the weight room", "", { room: 4, fans: -2 }, "Somebody sets a personal best to it."],
      ["Send him a hat", "", { fans: 7, room: -1 }, "He wears it on air, upside down. You sell out of the hat."],
    ],
  },
  {
    id: "trap",
    w: 3,
    c: "fav ranked",
    t: "Nobody is worried about {o}",
    sf: 0,
    x: "Two starters are planning the menu for the victory party. Your captains told you this like men reporting a gas leak.",
    ch: [
      ["Show your ugliest film", "", { room: -4, dq: 3 }, "Forty minutes, no narration. Somebody finally asks you to turn it off."],
      ["Trust them", "", { room: 5, ad: -3 }, "They tell you to relax. You have never once relaxed because somebody said so."],
    ],
  },
  {
    id: "socks",
    w: 5,
    c: "undef",
    t: "Nobody will wash the socks",
    sf: 0,
    x: "You have not lost. {oc} has worn the same pair for the whole streak. The meeting room now has a smell with a personality.",
    ch: [
      ["Respect the streak", "", { room: 5, ad: -3 }, "You move staff meetings outdoors, on the north side, facing away."],
      ["Burn them at a ceremony", "", { fans: 6, room: -3 }, "The fire marshal comes, then stays for the speech."],
    ],
  },
  {
    id: "bags",
    w: 6,
    c: "winless",
    t: "Bags with eyeholes",
    sf: 1,
    x: "The front row of the student section is wearing grocery bags. One has your face drawn on it, and a frown. They still come every week.",
    ch: [
      ["Bring pizza and a bag", "", { fans: 7, ad: -4 }, "They offer you a marker. You sign the frown."],
      ["Show the team a photo", "", { room: 5, fans: -2 }, "Your quarterback asks what row they sit in."],
    ],
  },
  {
    id: "rings",
    w: 6,
    c: "defend",
    t: "The rings are very large",
    sf: 0,
    x: "Last year's title rings are the size of a doorknob. Your players wear them to practice, in the shower and, in one case, on a toe.",
    ch: [
      [
        "Lock them up until January",
        "",
        { room: -3, dq: 3 },
        "There is a very quiet line at the case. Your left guard kisses his goodbye.",
      ],
      ["Let them enjoy it", "", { room: 4, ad: -3 }, "They are happy, loose, and slightly slower on the ring side."],
    ],
  },
  {
    id: "linemen",
    w: 4,
    c: "nil",
    t: "The linemen saw the number",
    sf: 0,
    x: "Somebody left a spreadsheet open. Your line now knows what your quarterback makes, and how often they have picked him up off the ground.",
    ch: [
      [
        "Quarterback buys them dinner",
        "",
        { room: 5, oq: -1 },
        "The bill is longer than your play sheet. He is guarded like a head of state.",
      ],
      ["Ask donors for a fund", "", { boost: -6, room: 7 }, 'It is called "Five Large Men." The logo is five circles.'],
    ],
  },
  {
    id: "mattress",
    w: 3,
    c: "nil star",
    t: "{p} is on a billboard, asleep",
    sf: 0,
    x: "He signed with a mattress store. The billboard is forty feet wide, and he is in a nightcap. He missed film to shoot it.",
    ch: [
      ["Hang one in the gym", "", { pm: -7, room: 4 }, "Nobody can look at it during squats and keep his form."],
      ["Move his film session", "", { pm: 12, room: -3 }, "He takes notes at 9 p.m., in the nightcap, to be fair to him."],
    ],
  },
  {
    id: "bets",
    w: 2,
    c: "played",
    t: "Unusual activity",
    sf: 0,
    x: "Somebody bet heavily on one very specific thing in your last game. Investigators would like your team's phones, voluntarily.",
    ch: [
      ["Hand yours over first", "", { integ: 8, room: -5 }, "Everyone follows, one after a call with his father. Nothing turns up."],
      ["Say you trust your players", "", { room: 4, integ: -7 }, "They appreciate it. The report gets a line with your name in it."],
    ],
  },
  {
    id: "tamper",
    w: 4,
    c: "portal star",
    t: "Another coach has his number",
    sf: 0,
    x: 'An assistant at another school keeps texting {p}. "Just checking in, king." There are forty of them. {l} showed you himself.',
    ch: [
      ["Report all forty", "", { integ: 5, pm: -7 }, "The league opens a file. {l} did not know he was going to be an exhibit."],
      ["Recruit him all over again", "", { hrs: -10, pm: 15 }, "You drive to see his mother. She asks what took you so long."],
      ["Text the man back", "", { room: 5, integ: -5 }, '"This is his coach, king." The dots appear, then disappear, forever.'],
    ],
  },
  {
    id: "honest",
    w: 4,
    c: "portal bench",
    t: "{p} wants the truth",
    sf: 0,
    x: 'He shuts the door and stays standing. "Am I ever going to play here?" You know the answer.',
    ch: [
      ["Tell him no", "", { pm: -9, integ: 5 }, "He sits down after that. You spend an hour on which schools need him."],
      [
        "Give him ten snaps",
        "",
        { pm: 14, ov: 1, room: -4 },
        "He is thrilled. The player losing ten snaps would also like to shut your door.",
      ],
      [
        "Say to keep competing",
        "",
        { xp: 10 },
        "He nods the way people nod at a flight attendant.",
        { r: [0.65, { room: 1 }, { gone: 1 }, "On Monday he is back at practice.", "By Sunday his locker is empty."] },
      ],
    ],
  },
  {
    id: "comeback",
    w: 3,
    c: "portal !new",
    t: "He left, and now he is in the lobby",
    sf: 1,
    x: "He transferred out with a very long post about loyalty. It did not work out. He is asking if he can work out here for a while.",
    ch: [
      ["Give him a locker", "", { room: -3, integ: 6 }, "It is the one by the door. A few seniors make him earn the good morning."],
      ["Let the seniors vote", "", { room: 3, xp: 5, fans: -1 }, "They say no, eleven to nine. One of the nine drives him to the bus."],
    ],
  },
  {
    id: "shovel",
    w: 6,
    c: "cold home",
    t: "Nineteen inches in the stadium",
    sf: 1,
    x: "The grounds crew is six men and one plow, and the plow has opinions. The game is still on.",
    ch: [
      [
        "Pay students to dig",
        "",
        { cash: -0.4, fans: 7 },
        "Two thousand shovels, one snowman at midfield, and nobody will claim the snowman.",
      ],
      [
        "Hand the team shovels",
        "",
        { fans: 6, tm: -4 },
        "Your defensive line clears a section in nine minutes. Everyone is sore for two days.",
      ],
    ],
  },
  {
    id: "heat",
    w: 5,
    c: "heat",
    t: "It is 104 on the turf",
    sf: 0,
    x: "A young lineman went down on a knee, got back up and said he was fine. The trainer has the ice tub filled. She is looking at you.",
    ch: [
      ["Stop practice now", "", { integ: 4, oq: -2 }, "He is back in two days. You move everything to five in the morning."],
      [
        "Finish the last four plays",
        "",
        { oq: 3, dq: 3, integ: -8 },
        "He finishes them. The trainer sends you an email that night, and copies three people.",
      ],
    ],
  },
  {
    id: "storm",
    w: 6,
    c: "coast",
    t: "The storm has a name now",
    sf: 0,
    x: "It comes ashore on Thursday. Your building has a generator and sixty beds' worth of floor. Half the town does not.",
    ch: [
      [
        "Open the building",
        "",
        { fans: 9, oq: -2, dq: -2 },
        "Four hundred people sleep in your weight room. Your nose guard reads to somebody's kids by flashlight.",
      ],
      ["Take the team inland", "", { cash: -0.4, oq: 4, fans: -4 }, "You get three clean practices, and watch the town on television."],
    ],
  },
  {
    id: "alarm",
    w: 4,
    c: "away",
    t: "2:10, 3:05 and 4:20",
    sf: 1,
    x: "The hotel fire alarm has gone off three times. There is no fire. There is a boy in the parking lot in {o} colors, eating chips.",
    ch: [
      [
        "Change hotels right now",
        "",
        { cash: -0.4, tm: 4 },
        "The new place has blackout curtains. Your punter asks if you can stay a week.",
      ],
      ["Buy the boy breakfast", "", { fans: 4, tm: -2 }, "He is nineteen, very sorry and hungry. The 5:30 alarm does not go off."],
    ],
  },
  {
    id: "fog",
    w: 3,
    c: "away",
    t: "The airport is closed until morning",
    sf: 0,
    x: "Eighty-five large men are lying on the floor of Gate B7. Somebody has bought out the pretzel stand. The plane is right there.",
    ch: [
      ["Put them on buses", "", { tm: -4, ad: 4 }, "You arrive as the sun does. Nobody has knees."],
      ["Make a night of it", "", { room: 6, hrs: -8 }, "Your backup center can play the piano by security. Two flight crews dance."],
    ],
  },
  {
    id: "grounds",
    w: 3,
    c: "home",
    t: "Forty-one years on the mower",
    sf: 0,
    x: "Your groundskeeper retires on Saturday. He has asked for one thing, once, looking at his boots. He would like to run out with the team.",
    ch: [
      ["Let him lead them out", "", { fans: 6, ad: -4 }, "He is seventy-one and he runs all of it. The network can wait."],
      [
        "Do it Friday, just him",
        "",
        { room: 5, fans: -2 },
        "The players line the tunnel. He asks them to go around the painted part, please.",
      ],
    ],
  },
  {
    id: "driver",
    w: 2,
    c: "game",
    t: "The man who drove bus one",
    sf: 0,
    x: "He drove the team for thirty years and knew every player's hometown. The funeral is Friday at two, in the middle of your last practice.",
    ch: [
      [
        "Take the whole team",
        "",
        { room: 7, oq: -2, dq: -2 },
        "Four rows of very large men in travel suits. His widow asks each of them where he is from.",
      ],
      [
        "Go yourself",
        "",
        { xp: 20, room: -2 },
        "You tell the story about the detour and the cornfield. The seniors wish you had asked them.",
      ],
    ],
  },
  {
    id: "stop",
    w: 2,
    c: "star",
    t: "One in the morning, Route 9",
    sf: 0,
    x: "{p} was pulled over, alone and over the limit. He called you before he called his mother. He keeps saying that nobody was hurt.",
    ch: [
      [
        "Suspend him three weeks",
        "",
        { sus: 3, integ: 9, room: 3 },
        "You tell him how close it was. A month from now he will still hear it.",
      ],
      [
        "One week, plus treatment",
        "",
        { sus: 1, pm: 12, room: 3, fans: -5 },
        "He stops being angry around the fourth session. Not everyone in town agrees with you.",
      ],
      [
        "Wait for the court date",
        "",
        { integ: -8, pm: 10, room: 2 },
        "He plays. The question is asked at every press conference, by a different person each time.",
      ],
    ],
  },
  {
    id: "scuffle",
    w: 2,
    t: "It started over a water bottle",
    sf: 1,
    x: "Now there are eleven players in it and one coach's hat. Both sides blame the other. The water bottle is fine.",
    ch: [
      ["Let it burn out", "", { dq: 3, room: -4 }, "Practice that day is the most violent thing you have ever been proud of."],
      ["Run everybody", "", { room: 3, fans: -1, oq: -1 }, "They hate you together, which was the idea. The water bottle runs, too."],
    ],
  },
  {
    id: "phones",
    w: 2,
    t: "Phones at dinner",
    sf: 1,
    x: "Your captains want them banned. The sophomores want to know what there is to talk about for forty minutes. Both sides have made slides.",
    ch: [
      [
        "Ban yours first",
        "",
        { room: 4, hrs: -6 },
        "You miss nine calls and learn that your punter is from a family of clowns. Professional ones.",
      ],
      ["Leave it alone", "", { room: -2, xp: 10 }, "The captains eat at their own table and look at you."],
    ],
  },
  {
    id: "election",
    w: 4,
    c: "early bench",
    t: "They voted for {p}",
    sf: 1,
    x: "The team elected its captains. {l} does not start, does not say much, and got more votes than your quarterback. Your quarterback has noticed.",
    ch: [
      ["Honor the vote", "", { room: 5, cap: 1, oq: -3 }, "He asks the freshmen what they need. That is the whole speech."],
      [
        "Leave him off, quietly",
        "",
        { room: -3, pm: -6, oq: 3 },
        "Your quarterback is relieved. Nineteen people know exactly what you did.",
      ],
    ],
  },
  {
    id: "yips",
    w: 4,
    c: "kick game",
    t: "{p} is talking to the ball",
    sf: 0,
    x: "He apologizes to it, and then he kicks it. He was perfect in warmups and wide of everything else. The holder has asked to be moved.",
    ch: [
      ["Ask what it says back", "", { pm: 12, ad: -3 }, `"It's scared," he says. You both think about that. Then he makes nine in a row.`],
      ["Hold open tryouts", "", { pm: -14, fans: 7 }, "Sixty students show up. A cellist hits from forty-five."],
    ],
  },
  {
    id: "crayon",
    w: 3,
    c: "loss",
    t: "A trustee has sent you a play",
    sf: 0,
    x: "His grandson drew it in crayon. There are thirteen players and a dog. The trustee would like to know when you plan to use it.",
    ch: [
      ["Write the boy a letter", "", { fans: 4, ad: -3 }, "You explain eligible receivers. He writes back with a correction."],
      [
        "Actually put it in",
        "",
        { ad: 2 },
        "",
        {
          r: [
            0.5,
            { oq: 4 },
            { room: -5 },
            "There is a real wheel route under the crayon. {oc} writes it down.",
            "Three receivers collide at full speed. The dog would have picked somebody up.",
          ],
        },
      ],
    ],
  },
  {
    id: "ranch",
    w: 2,
    t: "The nutritionist has banned ranch",
    sf: 1,
    x: "There was a line of linemen outside your door by nine. One is holding an empty bottle, by the neck, like a small animal.",
    ch: [
      ["Back the nutritionist", "", { dq: 3, room: -5 }, "They get faster. They will never forgive her, or you."],
      ["Bring it back on Sundays", "", { room: 3, dq: -1 }, "Sunday attendance is a hundred and ten percent."],
    ],
  },
  {
    id: "boxes",
    w: 2,
    t: "He has been taking food home",
    sf: 2,
    x: "One of your walk-ons fills four containers every night. He takes them to his mother and two brothers, forty minutes each way on a bus.",
    ch: [
      [
        "Feed every walk-on's family",
        "",
        { cash: -0.6, room: 6 },
        "Three other families show up in the first week, which tells you something.",
      ],
      [
        "Do the paperwork with him",
        "",
        { integ: 5, hrs: -8 },
        "It is nine forms. The money comes through in eleven days, and it keeps coming.",
      ],
      ["Just cook a little more", "", { room: 4, integ: -5 }, "Portions get larger. No one writes it down."],
    ],
  },
  {
    id: "mom",
    w: 6,
    c: "sr home",
    t: "She has not seen him play",
    sf: 2,
    x: "{p}'s mother has missed every home game for four years. A plane ticket from you is against the rules. {l} has not asked.",
    ch: [
      [
        "Buy the ticket anyway",
        "",
        { integ: -9, pm: 20, room: 3 },
        "She is in row nine, in a jersey down to her knees. You do not regret it, and you do think about it.",
      ],
      ["Find a legal way", "", { hrs: -10, pm: 14 }, "The paperwork clears on Friday at 4:50. She lands with a cake in her lap."],
      [
        "Explain that you cannot",
        "",
        { pm: -7, integ: 5 },
        "He thanks you for being straight. After every home game he still calls her from the tunnel.",
      ],
    ],
  },
  {
    id: "swim",
    w: 2,
    t: "The swim team is outside your office",
    sf: 1,
    x: "Their sport gets cut on Friday to save money. Somebody told them what your charter flights cost. They made a poster, and the poster has a graph.",
    ch: [
      [
        "Give up two charters",
        "",
        { cash: -1.2, fans: 7, integ: 4 },
        "They swim. Your players go to a meet and are escorted out for being too loud.",
      ],
      ["Say it is not your call", "", { fans: -4, room: 2 }, "They leave the poster. The graph is very clear."],
    ],
  },
  {
    id: "prices",
    w: 2,
    t: "Upper deck, now sixty dollars",
    sf: 1,
    x: 'The athletic director is raising ticket prices and wants you in the video. The script has you saying "experience" five times.',
    ch: [
      ["Read the script", "", { ad: 6, fans: -7 }, "Somebody cuts it into a song."],
      ["Refuse, politely", "", { ad: -5, fans: 4 }, 'She does the video herself. She says "experience" nine times.'],
    ],
  },
  {
    id: "wedding",
    w: 3,
    c: "game",
    t: "Who gets married in October",
    sf: 0,
    x: 'Your strength coach does, this Saturday, two hundred miles from the stadium. He told you in March. You said, "Congratulations." You were not listening.',
    ch: [
      ["Tell him to go", "", { room: 3, dq: -1 }, "The bride sends a photograph of him checking the score at the altar."],
      ["Fly him in and out", "", { cash: -0.3, fans: 4 }, "He coaches the first quarter in a tuxedo. It splits in the second."],
    ],
  },
  {
    id: "scoutqb",
    w: 3,
    c: "bench game",
    t: "{p} is winning practice",
    sf: 1,
    x: "He is pretending to be {o} on the scout team. For three days he has carved up your starters. {dc} is taking it personally.",
    ch: [
      ["Get him ten real snaps", "", { pm: 10, ov: 1, room: -4 }, "He is not perfect. He is also not scared, which you write down."],
      ["Tell him to let up", "", { pm: -9, room: 2 }, 'He says "sure, Coach." It is the first bad thing he has learned here.'],
    ],
  },
  {
    id: "drone",
    w: 2,
    c: "game",
    t: "There is a drone over practice",
    sf: 1,
    x: "It hangs over your two-minute drill like a rude question. Nobody will say it is theirs. {o} plays you next.",
    ch: [
      [
        "Let the punters aim",
        "",
        { room: 3 },
        "",
        {
          r: [
            0.45,
            { room: 3, fans: 5 },
            { ad: -5 },
            "Your walk-on punter gets it on the sixth try and is carried off the field.",
            "It belongs to the geology department. They have an invoice.",
          ],
        },
      ],
      ["Run nonsense plays", "", { fans: 5, oq: -2 }, `One is called "Grandma's Porch." A high school in another state scores on it.`],
    ],
  },
  {
    id: "letter9",
    w: 2,
    c: "loss",
    t: "A letter from a nine-year-old",
    sf: 0,
    x: '"Dear Coach, you had two timeouts left. My dad says you were saving them. For what? Sincerely, Owen." He enclosed a drawing of a clock.',
    ch: [
      ["Write back and admit it", "", { fans: 4, ad: -3 }, "He takes it to school. The teacher makes it a unit on accountability."],
      ["Invite Owen to practice", "", { fans: 5, oq: 1, hrs: -8 }, "He stands next to you and holds up fingers. He is never wrong once."],
    ],
  },
  {
    id: "newbroom",
    w: 8,
    c: "new early",
    t: "The last coach left some things",
    sf: 2,
    x: 'A whistle, a fishing calendar, and a locker room that chose him, not you. They call you "sir" in a way that means "for now."',
    ch: [
      ["Meet with every player", "", { hrs: -16, room: 9 }, "By the thirtieth you can guess who is going to cry. You are wrong twice."],
      ["Change everything Monday", "", { room: -5, ad: 4, xp: 20 }, "Some of them needed that. Some of them update their film."],
      ["Keep his rules", "", { room: 4, ad: -4 }, "They relax by an inch. Upstairs, somebody asks what exactly they are paying for."],
    ],
  },
  {
    id: "longstay",
    w: 5,
    c: "vet",
    t: "There is a sandwich named after you",
    sf: 1,
    x: "The diner on Main did it without asking. It is turkey. You do not like turkey. The owner is watching you order.",
    ch: [
      ["Eat it", "", { fans: 5, hrs: -4 }, "He puts your picture up over the pie case. You learn to like the pickle."],
      [
        "Suggest pastrami",
        "",
        { fans: -3, room: 3 },
        "Letters are written. The players start calling you Turkey, warmly, and then permanently.",
      ],
    ],
  },
  {
    id: "rivcoach",
    w: 6,
    c: "riv",
    t: "{rv}'s coach called you a name",
    sf: 0,
    x: 'It was at a booster lunch, on a microphone he believed was off. The name was "accountant."',
    ch: [
      ["Bring a calculator", "", { fans: 6, ad: -4 }, "You use it once at the podium, slowly, to add up last year's score."],
      [
        "Call him and laugh",
        "",
        { integ: 5, fans: -3 },
        "He is mortified. You end up talking about your kids for an hour. Do not tell anyone.",
      ],
    ],
  },
  {
    id: "bench12",
    w: 3,
    c: "loss",
    t: "{oc} wants to call you out",
    sf: 1,
    x: 'He closes the door himself. "You overrode me on fourth down. Twice. Either I call it or I do not." He is not wrong.',
    ch: [
      ["Give him the headset", "", { oq: 4, ad: -4 }, "He calls the next practice like a man who has his own keys back."],
      ["Keep the last word", "", { oq: -1, xp: 18 }, '"Okay," he says, and it sounds like a man closing a tab.'],
    ],
  },
  {
    id: "interview",
    w: 2,
    c: "star",
    t: "{p} cried at the podium",
    sf: 0,
    x: "A reporter asked about his brother, who died two years ago this week. {l} tried to answer and could not.",
    ch: [
      [
        "Close his locker to reporters",
        "",
        { pm: 10, fans: -3 },
        "He thanks you by showing up early. He does not say anything, and neither do you.",
      ],
      [
        "Take his next interview",
        "",
        { room: 4, ad: -2 },
        "You tell them about his brother's laugh, because {l} told you. Nobody asks a follow-up.",
      ],
    ],
  },
];
// Storylines: linked scenes over weeks and seasons. a: storyline id. x, text, chance and next scene may be functions of h, the choices so far:
// h(scene) = option picked there or -1, h.ok(scene) = how its gamble went, h.mv = you changed schools, h.at = where the player is now.
// ARC: n title, of scenes, p tied to a player, gone = scene if he left your roster, mv = scene if you took another job, a = names for a side character.
// ix: the number each option is saved under, so older saves and later scenes still agree; was: labels of options that have been cut.
const ARC = {
  knee: { n: `The knee`, of: 4, p: 1, gone: `knee9` },
  truck: { n: `The truck in Lot C`, of: 4, p: 1, gone: `truck9` },
  film: { n: `The kid in the film room`, of: 4, a: [`Renee`, `Tessa`, `Maya`, `Colleen`, `Priya`, `Dana`, `Joelle`, `Rosa`] },
  dad: { n: `The Sunday call`, of: 4 },
  pig: { n: `Third Down`, of: 4, mv: `pig9` },
  gift: { n: `The gift`, of: 4, mv: `gift9`, a: [`Lorraine`, `Bernice`, `Marjorie`, `Opal`, `Constance`, `Winifred`] },
};
EV.push(
  {
    id: "knee1",
    a: "knee",
    w: 9,
    c: "hurt",
    t: "The scan on {p}'s knee",
    sf: 0,
    ix: [0, 1],
    was: { 2: "Pay for the best knee doctor in the country" },
    x: "The picture is not clean. {l} can have it repaired and lose the season, or wear a brace and come back. He is asking what you would do.",
    ch: [
      [
        "Have it repaired",
        "",
        { inj: 6, pm: 5, integ: 4 },
        "He nods for a long time. You bring the waiting room its coffee.",
        { n: [3, "knee2"] },
      ],
      [
        "Brace it",
        "He returns on schedule, but the knee may pay for it later.",
        { pm: 8, ov: -2 },
        "He is on the bike by four that afternoon. The trainer writes something in his file and underlines it.",
        { n: [3, "knee2"] },
      ],
    ],
  },
  {
    id: "knee2",
    a: "knee",
    w: 0,
    t: "{p} has stopped coming to dinner",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Set him up with the counselor" },
    x: (h) =>
      h("knee1") === 1 || h.ok("knee1")
        ? "{l} is wearing the brace and lying about it. The trainer counted thirty winces on the stairs yesterday. He sits by himself now."
        : "The surgery went well. Everything else has not. {l} does his exercises alone at six in the morning and is gone before the team arrives.",
    ch: [
      [
        "Give him a headset",
        "He stands next to you every game.",
        { pm: 14, hrs: -7 },
        "He catches a formation tell in his first game. He tries not to look pleased about it.",
        { n: [[1, 2], "knee3"] },
      ],
      ["Give him room", "", { pm: -7, xp: 10 }, "He knows where you are. He does not come.", { n: [[1, 2], "knee3"] }],
    ],
  },
  {
    id: "knee3",
    a: "knee",
    w: 0,
    c: "game",
    t: "{p} is cleared, on paper",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Order a new scan first" },
    x: (h) =>
      "It is a new season. {l} passed every test, but in practice he still plants on the other leg. " +
      (h("knee2") === 0 ? "He told you himself, on the headset." : "He has not mentioned it. Three people have mentioned it for him."),
    ch: [
      [
        "Start him",
        "",
        { start: 1, pm: 14, room: -3 },
        "His first cut is careful. His fourth is not. The trainer watches the fourth one twice.",
        { n: [6, (h) => ((h("knee1") === 1) + (h("knee2") === 2) + (h("knee3") === 0) > 1 ? "knee4b" : "knee4a")] },
      ],
      [
        "Train the leg another week",
        "",
        { sus: 1, ov: 1, pm: -5 },
        "He hates it. The leg gets stronger than the good one, and then he has a new favorite leg.",
        { n: [6, (h) => ((h("knee1") === 1) + (h("knee2") === 2) > 1 ? "knee4b" : "knee4a")] },
      ],
    ],
  },
  {
    id: "knee4a",
    a: "knee",
    w: 0,
    t: "A freshman heard it pop",
    sf: 0,
    ix: [0, 1],
    was: { 2: "Put him in charge of every injured player" },
    x: (h) =>
      "The boy is in the training room with a towel over his face. {p} is standing in your doorway. " +
      (h("knee1") === 1
        ? '"I got lucky," he says. "Let me go talk to him."'
        : '"I know what the next year is like," he says. "Somebody should tell him."'),
    ch: [
      [
        "Let him go",
        "",
        { pm: 10, room: 2, oq: -2 },
        "He sits on the floor so the boy does not have to look up. They are still there at supper.",
      ],
      [
        "Have him tell the team",
        "",
        { room: 6, pm: -6 },
        "He hates speaking. He does it anyway, with one hand on the knee the entire time.",
      ],
    ],
  },
  {
    id: "knee4b",
    a: "knee",
    w: 0,
    c: "game",
    t: 'The doctor uses the word "forty"',
    sf: 0,
    ix: [0, 2],
    was: { 1: "Call his mother and decide together" },
    x: (h) =>
      "As in, when {l} is forty. He can finish the season on this knee, and he should not. " +
      (h("knee1") === 1 ? 'You both remember who said "brace it."' : "You both remember the week you started him.") +
      " His helmet is already in his hand.",
    ch: [
      [
        "Take the helmet",
        "",
        { inj: 8, integ: 8, pm: -8, room: 5 },
        "He does not speak to you for nine days. On the tenth he asks if the headset job is open.",
      ],
      [
        "Let him play",
        "",
        { pm: 12, integ: -4 },
        "",
        {
          r: [
            0.55,
            { room: 3 },
            { inj: 9, room: -4 },
            "He finishes the season. He walks down stairs sideways now, and he is twenty-one.",
            "It goes in the second series. The stadium gets quiet enough to hear him.",
          ],
        },
      ],
    ],
  },
  {
    id: "knee9",
    a: "knee",
    w: 0,
    t: "A photograph from {p}",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Send it to the surgeon" },
    x: (h) =>
      (h.at && !h.mv ? `He plays for ${h.at} now. ` : "") +
      "No note, just {l} at the top of a very long flight of stairs, on both legs. " +
      (h("knee1") === 1 ? "You told him to brace it. He got there anyway." : "You had forgotten that he said thank you."),
    ch: [
      [
        "Call him tonight",
        "",
        { hrs: -6, xp: 25 },
        "He is thinking about becoming a trainer. You tell him what the hours are like, and he laughs.",
      ],
      ["Hang it in the training room", "", { room: 3 }, 'Somebody writes "both of them" underneath. It is there for good.'],
    ],
  },
  {
    id: "truck1",
    a: "truck",
    w: 8,
    c: "fr early",
    t: "The truck in Lot C",
    sf: 1,
    x: "{p} is a freshman. Every night around eleven he sits in his truck with the engine running, facing the road home. He has not gone yet.",
    ch: [
      [
        "Get in the passenger seat",
        "",
        { hrs: -9, pm: 16 },
        "Four hours to his mother's kitchen, pot roast, four hours back. He talks about everything but football.",
        { n: [6, "truck2"] },
      ],
      [
        "Move him in with a senior",
        "",
        { pm: 6, room: -1 },
        "The senior has rules, a crockpot and a very old dog. The dog picks {l}.",
        { n: [6, "truck2"] },
      ],
      ["Leave him be", "", { pm: -8, xp: 10 }, "You were homesick once. What helped was not being left alone.", { n: [6, "truck2"] }],
    ],
  },
  {
    id: "truck2",
    a: "truck",
    w: 0,
    t: "The truck is packed",
    sf: 0,
    ix: [1, 2],
    was: { 0: "Ask for one more month" },
    x: (h) =>
      "There is a television in the back of it. {p} came to tell you in person. " +
      (h("truck1") === 0
        ? '"You came to my house," he says. "I was not going to text you."'
        : h("truck1") === 1
          ? "His roommate drove behind him, to make sure he stopped here first."
          : '"I figured you knew," he says. "The security guard knew."'),
    ch: [
      [
        "Say his spot will wait",
        "",
        { pm: 14, room: -3 },
        "He drives around the block for an hour. Then he is back in Lot C, with the engine off.",
        { n: [[1, 2], "truck3"] },
      ],
      [
        "Call his mother",
        "",
        {},
        "",
        {
          n: [[1, 2], "truck3"],
          r: [
            (h) => (h("truck1") === 0 ? 0.85 : 0.5),
            { pm: 14, ri: 3 },
            { pm: -10 },
            (h) =>
              h("truck1") === 0
                ? "She remembers you. He unpacks the television that night."
                : "She has never met you. She talks to him anyway, and he unpacks the television.",
            "He finds out that you called. He stays, and he is angry with both of you until spring.",
          ],
        },
      ],
    ],
  },
  {
    id: "truck3",
    a: "truck",
    w: 0,
    c: "game",
    t: "There is another truck in Lot C",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Go yourself this time" },
    x: (h) =>
      "A year has gone by. Last night {p} saw a new freshman sitting out there with the engine running. " +
      (h("truck1") === 2 ? '"Nobody came out for me," he says. He is not being mean about it.' : '"Somebody came out for me," he says.'),
    ch: [
      [
        "Send {l} with gas money",
        "",
        { pm: 12, room: 4, sus: 1 },
        "The boy lives eleven hours away. Nobody told {l} that until they were on the highway.",
        { n: [[2, 9], "truck4"] },
      ],
      [
        "Give him all the freshmen",
        "",
        { room: 5, pm: -6 },
        "He is good at it. He also stops sleeping, because they all have his number.",
        { n: [[2, 9], "truck4"] },
      ],
    ],
  },
  {
    id: "truck4",
    a: "truck",
    w: 0,
    c: "home",
    t: "{p} has sold the truck",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Ask him to speak to the freshmen first" },
    x: (h) =>
      "He is a senior now. A freshman bought it, naturally. He would like you to walk out to midfield with him and his mother. " +
      (h("truck1") === 0
        ? "She is bringing pot roast."
        : h("truck2") === 1
          ? "He still has your promise in his wallet."
          : "She has some questions for you."),
    ch: [
      [
        "Walk out with them",
        "You skip a network interview.",
        { pm: 15, room: 3, ad: -4 },
        "He holds on to both of you, hard, and looks at the parking lot over the rim of the stadium.",
      ],
      ["The walk belongs to her", "", { fans: 5, pm: -3 }, "She waves like a queen for forty yards. The whole place waves back."],
    ],
  },
  {
    id: "truck9",
    a: "truck",
    w: 0,
    t: "The space in Lot C is empty",
    sf: 2,
    x: (h) =>
      (h.at ? `{p} plays for ${h.at} now. ` : "{p} is not on the team anymore. ") +
      "He has sent you a postcard, an actual one, with a stamp. " +
      (h("truck1") === 0
        ? "It says his mother asks about you."
        : h("truck1") === 2
          ? "It says he wishes he had knocked on your door."
          : "It says he misses the dog."),
    ch: [
      ["Write back, by hand", "", { hrs: -4, xp: 20 }, "You have to look up how much a stamp costs."],
      [
        "Start a Sunday freshman dinner",
        "",
        { cash: -0.3, room: 5 },
        "Nineteen come to the first one. One asks to take some to a friend in the parking lot.",
      ],
      ["Put it in the drawer", "", { hrs: 3 }, "It is a deep drawer. You get back to work."],
    ],
  },
  {
    id: "film1",
    a: "film",
    w: 8,
    c: "game",
    t: "A note under your door",
    sf: 1,
    ix: [0, 1, 2],
    x: "It is from {a}, who runs the film room and is paid mostly in pizza. {o}'s safety turns his left foot out before he blitzes. She has eleven clips.",
    ch: [
      ["Put her on a headset", "", { oq: 3, room: -4 }, 'She says four words all game. Two of them are "left foot."', { n: [7, "film2"] }],
      [
        "Credit her out loud",
        "",
        { room: 3 },
        "The room turns around to find her. She was sitting behind the printer.",
        { n: [7, "film2"] },
      ],
      [
        "Take the credit",
        "She will remember.",
        { xp: 30, integ: -4 },
        "Everyone says you had a good eye. In the back of the room somebody stops typing.",
        { n: [7, "film2"] },
      ],
    ],
  },
  {
    id: "film2",
    a: "film",
    w: 0,
    t: "{a} has an offer",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Ask for one more year" },
    x: (h) =>
      "Another school wants to make her a full assistant, at three times the money. She lays the letter on your desk. " +
      (h("film1") === 2
        ? '"They asked who spotted the left foot," she says. "I told them."'
        : h("film1") === 0
          ? '"I liked the headset," she says. "They have headsets."'
          : '"You said my name in a meeting," she says. "So you hear it first."'),
    ch: [
      [
        "Match it",
        "",
        { cash: -0.6, oq: 4 },
        "She buys a car with four working doors. She asks for two more monitors, and gets them.",
        { n: [[1, 5], "film3a"] },
      ],
      [
        "Tell her to take it",
        "",
        { oq: -2, integ: 4, xp: 25 },
        'She leaves a hundred pages of notes in a binder. The first page says "START HERE, COACH."',
        { n: [[1, 5], "film3b"] },
      ],
    ],
  },
  {
    id: "film3a",
    a: "film",
    w: 0,
    t: "{a} wants to call plays",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Let them each script a drive in practice" },
    x: "She is a real assistant now, and she would like one series a game to herself. {oc} would like to retire someday with his nerves intact.",
    ch: [
      [
        "Give her the second series",
        "",
        { oq: 4, room: -5 },
        "Her first drive goes eleven plays. On the bus {oc} asks her how she set up the ninth.",
        { n: [[2, 6], "film4"] },
      ],
      [
        "Back {oc}",
        "",
        { room: 3, xp: 5, oq: -1 },
        'She says "understood" and goes back to work. Her light is on until two that night.',
        { n: [[2, 6], "film4"] },
      ],
    ],
  },
  {
    id: "film3b",
    a: "film",
    w: 0,
    t: "{a} calls at midnight",
    sf: 2,
    ix: [0, 1, 2],
    x: "Her new head coach wants your sideline signals, and she told him no. It might cost her the job. She is not asking you for anything.",
    ch: [
      [
        "Offer her job back",
        "",
        { cash: -0.5, oq: 3 },
        'There is a long quiet. "Can I have the same chair?" she says.',
        { n: [[2, 6], "film4"] },
      ],
      [
        "Call her boss yourself",
        "",
        {},
        "",
        {
          n: [[2, 6], "film4"],
          r: [
            0.5,
            { integ: 6 },
            { ad: -4 },
            "He says it was a misunderstanding. He says it four times. She keeps her job.",
            "He hangs up, then calls your athletic director. {a} finds a better job by Friday.",
          ],
        },
      ],
      [
        "Let her hand them over",
        "You change every signal first.",
        { oq: -2, xp: 25 },
        "She gives him the whole binder with a straight face. He studies it for a month.",
        { n: [[2, 6], "film4"] },
      ],
    ],
  },
  {
    id: "film4",
    a: "film",
    w: 0,
    t: "{a}, head coach",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Ask who her best film kid is" },
    x: (h) =>
      "It is a small college on a hill, and she is introduced on Thursday. " +
      (h("film1") === 2
        ? "Asked who got her started, she paused, then said your name. The pause is in the article."
        : h("film3b") === 0
          ? "She told the reporters about a midnight phone call, and about a chair."
          : "She told the reporters about a left foot, and about who listened."),
    ch: [
      [
        "Stand in the back",
        "It is a nine-hour drive.",
        { hrs: -10, xp: 40 },
        "She sees you and loses her place in her own speech. Then she finds it.",
      ],
      ["Send her the binder", "", { xp: 15 }, "She sends it back a week later with corrections."],
    ],
  },
  {
    id: "dad1",
    a: "dad",
    w: 8,
    c: "played",
    t: "Your father calls on Sundays",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Call your sister" },
    x: "He calls after every game, always with three notes. This time the first was good. Then he gave you the first one again, as if it were new.",
    ch: [
      [
        "Write it down both times",
        "",
        { hrs: -6, xp: 25 },
        "He talks for an hour. He asks how the drive home was, and you are at your kitchen table.",
        { n: [5, "dad2"] },
      ],
      [
        "Keep it short",
        "",
        { hrs: 4 },
        `"Go on, you're busy," he says. He has always said that, and you have always gone.`,
        { n: [5, "dad2"] },
      ],
    ],
  },
  {
    id: "dad2",
    a: "dad",
    w: 0,
    c: "game",
    t: "He got lost coming home",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Join by phone between meetings" },
    x: (h) =>
      "It is six blocks, and he has walked it for thirty years. The doctor can see him Thursday. Your sister asks if you will be there. " +
      (h("dad1") === 2 ? "She asks it like someone who has already guessed." : "She says he keeps asking whether you won."),
    ch: [
      [
        "Go",
        "",
        { hrs: -14, xp: 25, room: 4 },
        'He introduces you to the doctor as "my kid, the coach," three times, and is proud all three times.',
        { n: [[1, 3], "dad3"] },
      ],
      [
        "Ask her to handle it",
        "",
        { hrs: 3, room: -2 },
        '"Okay," she says. It is a very short word, and she makes it shorter.',
        { n: [[1, 3], "dad3"] },
      ],
    ],
  },
  {
    id: "dad3",
    a: "dad",
    w: 0,
    c: "home",
    t: "He wants to come to a game",
    sf: 0,
    ix: [0, 1],
    was: { 2: "Bring a game to him" },
    x: "It has been a year. Some days he is right there with you, and some days he is in 1987. A stadium could be wonderful or terrible. He has already put on the hat.",
    ch: [
      [
        "A chair on the sideline",
        "",
        { room: 6, ad: -4 },
        "He is quiet until the third quarter. Then he says your safeties are playing too deep. They are.",
        { n: [7, "dad4"] },
      ],
      [
        "A quiet seat upstairs",
        "",
        { hrs: -5, xp: 25 },
        "They leave at halftime, and he is happy. Your sister sends a picture of him conducting the band through the glass.",
        { n: [7, "dad4"] },
      ],
    ],
  },
  {
    id: "dad4",
    a: "dad",
    w: 0,
    t: "The phone rings on Sunday",
    sf: 0,
    ix: [0, 1, 2],
    x: (h) =>
      "It is a nurse. He is well, and he keeps asking who won a game. It was yours, in high school. You lost. " +
      (h("dad2") === 0
        ? '"He says you always come," she says.'
        : h("dad2") === 2 && h("dad1") === 2
          ? `"He says you're busy," she says. "I thought I'd try."`
          : `"He says you'd know," she says.`),
    ch: [
      ["Tell him you won", "", { room: 3 }, '"I knew it," he says. "I told your mother in the car."'],
      ["Tell him the truth", "", { integ: 4 }, `"Well," he says, "you'll get the next one." He says it exactly the way he said it then.`],
      ["Ask if he has notes", "", { dq: 3, hrs: -6 }, "He has three. The first is about your punt team, and it is good."],
    ],
  },
  {
    id: "pig1",
    a: "pig",
    w: 7,
    t: "There is a pig at practice",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Make the defense catch it" },
    x: "It ran forty yards through your first-team defense, and nobody laid a hand on it. The players have named it Third Down, because nobody here can stop one.",
    ch: [
      [
        "Keep it in the shed",
        "",
        { room: 6, ad: -4 },
        "{dc} asks that it be kept out of his sight. It is waiting in his office by four.",
        { n: [4, "pig2"] },
      ],
      [
        "Give it to the farm school",
        "",
        { fans: 4, room: -2 },
        "A sophomore named Beth takes charge of him. She has a clipboard and no fear of linebackers.",
        { n: [4, "pig2"] },
      ],
    ],
  },
  {
    id: "pig2",
    a: "pig",
    w: 0,
    t: "Third Down has eaten the playbook",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Put him in the nutrition budget" },
    x: (h) =>
      'He weighs a hundred and forty pounds. Compliance asks whether he "has received meals, lodging or apparel not available to other students." ' +
      (h("pig1") === 1 ? "Beth is ready to testify." : "He has received all three."),
    ch: [
      [
        "Fill out the forms",
        "",
        { integ: 5, hrs: -8, room: 1 },
        'Under "position" you write "nose." Compliance frames it.',
        { n: [4, "pig3"] },
      ],
      [
        "Send him to a farm",
        "",
        { ad: 5, room: -5 },
        "Eighty-five players write him letters. The farmer calls to say that he ate them.",
        { n: [4, "pig3"] },
      ],
    ],
  },
  {
    id: "pig3",
    a: "pig",
    w: 0,
    t: "The pig is gone",
    sf: 2,
    ix: [0, 1, 2],
    x: (h) =>
      (h("pig2") === 2 ? "Somebody took him from the farm in the night. " : "Somebody cut the lock on his pen in the night. ") +
      "This morning a photograph arrived of Third Down in {rv} colors. The ransom is forty pizzas, no olives.",
    ch: [
      [
        "Send the seniors",
        "",
        {},
        "",
        {
          n: [[1, 8], "pig4"],
          r: [
            0.55,
            { room: 7, fans: 5 },
            { ad: -6, integ: -4 },
            "They come back at dawn with one pig, one hat and somebody's lawn flamingo.",
            "They come back at dawn in a campus police car, and the pig is sitting up front.",
          ],
        },
      ],
      [
        "Pay the ransom",
        "",
        { cash: -0.3, fans: 7 },
        "You deliver them yourself, in a tie. The pig has gained eleven pounds and does not want to leave.",
        { n: [[1, 8], "pig4"] },
      ],
      [
        "Call the police",
        "",
        { integ: 4, fans: -3 },
        'The officer writes down "pig" and waits for you to say something else. They find him in two days.',
        { n: [[1, 8], "pig4"] },
      ],
    ],
  },
  {
    id: "pig4",
    a: "pig",
    w: 0,
    c: "home",
    t: "Third Down weighs six hundred and ten",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Commission a portrait" },
    x: (h) =>
      "He has his own trailer and more followers than your quarterback. The team wants him to lead them out of the tunnel. " +
      (h("pig2") === 0
        ? "Compliance has sent over a form, unasked."
        : h("pig3") === 1
          ? "The people who stole him have asked for tickets."
          : "The insurance man has not blinked."),
    ch: [
      [
        "Open the gate",
        "",
        { fans: 4 },
        "",
        {
          r: [
            0.65,
            { room: 5 },
            { ad: -6, cash: -0.3 },
            "He trots to midfield, sits on the logo and accepts the applause. It takes sixteen people to help him up.",
            "He turns left. The visiting band was on the left.",
          ],
        },
      ],
      [
        "Name a scholarship for him",
        "It goes to a farm student, not a player.",
        { boost: 5, room: -3 },
        "Beth is the first to get it. The team wanted the tunnel. Beth wanted this.",
      ],
    ],
  },
  {
    id: "pig9",
    a: "pig",
    w: 0,
    t: "A crate at your new office",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Find him a farm down the road" },
    x: (h) =>
      'It has air holes, and it is moving. "He stopped eating when you left," says the note from your old players. ' +
      (h("pig2") === 2 ? "You sent him to a farm once. He seems to have forgiven you." : "It is Third Down, wearing your old whistle."),
    ch: [
      ["Keep him", "", { room: 6, ad: -5 }, "Your new athletic director has a list of questions. The pig eats the list."],
      ["Send him home first class", "", { integ: 3, fans: -2 }, "Your old team lines the road when he gets there. They send a video."],
    ],
  },
  {
    id: "gift1",
    a: "gift",
    w: 7,
    t: "{a} would like to help",
    sf: 2,
    x: "She is seventy-eight, made her money in gravel, and wears a raincoat indoors. She offers $3M. She wants her name on a wing, and weekly calls.",
    ch: [
      ["Yes to all of it", "", { cash: 3, fac: "tr", integ: -8, hrs: -12 }, "She calls at 8:58. She has a list.", { n: [5, "gift2a"] }],
      [
        "The wing, but no calls",
        "",
        { cash: 1.5, integ: -3 },
        '"Half the phone call, half the money," she says. She seems to be enjoying herself.',
        { n: [5, "gift2b"] },
      ],
      [
        "Thank her, and say no",
        "",
        { integ: 5, boost: -3, room: 2 },
        '"Well," she says. "Nobody has done that since my husband."',
        { n: [5, "gift2b"] },
      ],
    ],
  },
  {
    id: "gift2a",
    a: "gift",
    w: 0,
    t: "{a} calls every day now",
    sf: 0,
    ix: [0, 1],
    was: { 2: "Give her {oc}'s number" },
    x: "She has opinions about your quarterback. This week she wants to pick the first fifteen plays. She points out, pleasantly, that the wing is not finished.",
    ch: [
      [
        "Let her pick three",
        "",
        { cash: 1, oq: -2, integ: -2 },
        "Two of them lose yards. The third goes for sixty, and you will be hearing about it for years.",
        { n: [[1, 4], "gift3a"] },
      ],
      [
        "End the calls, over pie",
        "",
        { boost: -7, room: 5, integ: 3 },
        "She pays for the pie. On Tuesday the phone does not ring, and at nine you look at it.",
        { n: [[1, 4], "gift3a"] },
      ],
    ],
  },
  {
    id: "gift2b",
    a: "gift",
    w: 0,
    t: "{a} is at practice, in the rain",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Ask her for a check" },
    x: (h) =>
      "She is sitting on the wet bleachers in the raincoat, with a bag of oranges. She has not said anything for an hour. " +
      (h("gift1") === 2 ? "She does not seem to hold your no against you." : "This, she says, is not a phone call."),
    ch: [
      [
        "Sit down next to her",
        "",
        { hrs: -8, boost: 6, xp: 15 },
        "Her husband played here for two years. He was not very good, she says. She came to all of it.",
        { n: [[1, 4], (h) => (h("gift1") === 2 ? "gift3b" : "gift3a")] },
      ],
      [
        "Invite her to team dinner",
        "",
        { room: 5, integ: -3 },
        "She sits with the linemen and beats four of them at cards.",
        { n: [[1, 4], (h) => (h("gift1") === 2 ? "gift3b" : "gift3a")] },
      ],
    ],
  },
  {
    id: "gift3a",
    a: "gift",
    w: 0,
    t: "It is about the creek",
    sf: 1,
    ix: [0, 1, 2],
    x: "For twenty years {a}'s company ran its waste water into a creek on the east side. Families there are suing. Her name is on your wing in letters two feet high.",
    ch: [
      [
        "Give the families her money",
        "",
        { cash: -1.5, integ: 8, fans: 6 },
        "A woman on the east side takes the check and does not say thank you. She should not have to.",
        { n: [6, "gift4"] },
      ],
      [
        "Wait for the facts",
        "",
        { ad: 4, integ: -4 },
        "The facts take months. The letters on the building are lit at night, and you had not noticed that before.",
        { n: [6, "gift4"] },
      ],
      [
        "Stand next to her",
        "",
        { boost: 9, cash: 0.5, fans: -8 },
        "She squeezes your arm for the cameras. Across the street somebody holds up a jar of brown water.",
        { n: [6, "gift4"] },
      ],
    ],
  },
  {
    id: "gift3b",
    a: "gift",
    w: 0,
    t: "{a} needs a letter",
    sf: 1,
    ix: [0, 1],
    was: { 2: "Tell her you cannot" },
    x: 'Her company ran its waste water into a creek, and families there are suing. You never took her money. "You are the only one they would believe," she says.',
    ch: [
      ["Write a kind one", "", { boost: 6, integ: -6 }, "It is read aloud in court. It sounds different in there.", { n: [6, "gift4"] }],
      [
        "Write an honest one",
        "",
        { integ: 6, boost: -5 },
        `She reads it twice at your desk. "That's fair," she says, and she sends it.`,
        { n: [6, "gift4"] },
      ],
    ],
  },
  {
    id: "gift4",
    a: "gift",
    w: 0,
    t: "{a} settles",
    sf: 1,
    ix: [1, 2],
    was: { 0: "Run it, with her name on it" },
    x: (h) =>
      "She paid for the creek. " +
      (h("gift3a") === 0
        ? '"You gave my money away," she says. "Good." '
        : h("gift3b") === 1
          ? `"I kept your letter," she says. "I didn't care for it." `
          : "") +
      "She is giving forty season tickets to children from the east side. She wants you to run it.",
    ch: [
      [
        "Run it, without her name",
        "",
        { fans: 7, hrs: -7 },
        "She agrees before you finish the sentence. She watches them through binoculars from the other side.",
      ],
      [
        "Have her ask the families",
        "",
        { integ: 5, fans: -2 },
        "She goes door to door in the raincoat, and some of the doors stay shut. In the end there are twenty-six kids. All twenty-six come.",
      ],
    ],
  },
  {
    id: "gift9",
    a: "gift",
    w: 0,
    t: "A letter from {a}",
    sf: 1,
    ix: [0, 2],
    was: { 1: "Write back" },
    x: '"Your replacement answers on the first ring and agrees with everything I say," she writes. "I do not care for him." There is an orange in the envelope.',
    ch: [
      [
        "Call her on Tuesday",
        "",
        { hrs: -6, boost: 6 },
        "She knows two people in your new town with money, and she knows what is wrong with both of them.",
      ],
      ["Eat the orange", "", { xp: 10 }, "It is a very good orange. You get back to work."],
    ],
  },
);
const EPOS = [
  "quarterback",
  "running back",
  "wide receiver",
  "tight end",
  "offensive lineman",
  "defensive lineman",
  "linebacker",
  "cornerback",
  "safety",
  "kicker",
];
const evSrc = (e) => (e.src = e.src || JSON.stringify(e, (k, v) => (typeof v === "function" ? v.toString() : v)));
const evGm = (e) => /Saturday|\{o\}|kickoff/.test(evSrc(e));
const lastG = () => {
    for (let w = G.w - 1; w > 0; w--) {
      const g = myGame(w);
      if (g && g.d) return g;
    }
  },
  lastW = () => {
    const g = lastG();
    return g ? (win(g) === G.u ? 1 : 0) : -1;
  };
const evYrs = () => {
  const t = G.car.tm[G.car.tm.length - 1];
  return t ? G.y - t.y : 9;
};
const evWP = () => {
  const w = myOdds();
  return w == null ? 0.5 : w / 100;
};
const evBoard = () => G.rec.filter((r) => r.u && r.c === -1);
const COND = {
  nil: () => G.rules.nil,
  nonil: () => !G.rules.nil,
  portal: () => G.rules.portal,
  hot: () => G.m.ad < 32 && G.w > 4,
  good: () => my().rk <= 12 && G.w > 3,
  bad: () => my().l >= 3 && my().l > my().w,
  riv: () => {
    const g = myGame();
    return g && isRiv(g.h, g.a);
  },
  qb2: () => {
    const d = depth(G.u, 0);
    return d[1] && Math.abs(d[0].o - d[1].o) < 6;
  },
  game: () => !!myGame(),
  home: () => {
    const g = myGame();
    return g && !g.n && g.h === G.u;
  },
  away: () => {
    const g = myGame();
    return g && !g.n && g.a === G.u;
  },
  played: () => lastW() >= 0,
  win: () => lastW() === 1,
  loss: () => lastW() === 0,
  ranked: () => my().rk <= 25 && G.w > 2,
  blue: () => my().p >= 80,
  small: () => my().p < 48,
  undef: () => my().w >= 4 && !my().l,
  winless: () => my().l >= 3 && !my().w,
  champ: () => G.car.nt > 0,
  defend: () => G.champs[0] && G.champs[0].t === G.u && G.champs[0].y === G.y - 1,
  new: () => evYrs() < 1,
  vet: () => evYrs() >= 4,
  early: () => G.w <= 4,
  cold: () => G.w >= 10 && ST[T[G.u].st][0] > 38.5,
  heat: () => G.w <= 4 && ST[T[G.u].st][0] < 36.5,
  coast: () => G.w <= 9 && /FL|LA|TX|MS|AL|GA|SC|NC|VA/.test(T[G.u].st),
  dog: () => evWP() < 0.25,
  fav: () => evWP() > 0.8,
};
const starters = () => PA.slice(0, 9).flatMap((k) => depth(G.u, k).slice(0, START[k]));
// conditions that also pick who the situation is about
const WHO = {
  star: () => {
    const v = rate(G.u).v;
    return starters().filter((q) => avail(q) && q.o >= v - 3);
  },
  fr: () =>
    my()
      .r.filter((q) => q.y === 0 && !q.wo && q.p < 9 && avail(q))
      .sort((a, b) => b.q - a.q)
      .slice(0, 8),
  sr: () => starters().filter((q) => q.y === 3 && avail(q)),
  bench: () =>
    PA.slice(0, 9)
      .flatMap((k) => depth(G.u, k).slice(START[k]))
      .filter((q) => q.y > 0 && !q.wo && avail(q)),
  kick: () => depth(G.u, 9).slice(0, 1),
  hurt: () =>
    PA.slice(0, 9)
      .flatMap((k) =>
        my()
          .r.filter((q) => q.p === k)
          .sort((a, b) => b.o - a.o)
          .slice(0, START[k]),
      )
      .filter((q) => q.inj >= 3 && q.y < 3),
};
// stories.js adds more words for who (a position, a class, a trait) and when (a streak, the bye). All the words about the player must fit the same man.
const xWho = (c) => !WHO[c] && !COND[c] && typeof isWho === "function" && isWho(c),
  toks = (e) => (e.c || "").split(" ").filter(Boolean),
  evCands = (e) => {
    const L = toks(e).filter((c) => WHO[c] || xWho(c));
    return L.length
      ? L.map((c) => (WHO[c] ? WHO[c]() : my().r.filter((q) => avail(q) && whoIs(q, c)))).reduce((a, b) => a.filter((q) => b.includes(q)))
      : null;
  };
function evOK(e) {
  if (e.a && e.w && (G.arc.length > 2 || G.arcd.includes(e.a))) return false;
  if (evGm(e) && !myGame()) return false;
  if (/"r[it]":-?\d/.test(evSrc(e)) && evBoard().length < 3) return false;
  const who = evCands(e);
  if (who && !who.length) return false;
  return toks(e).every((c) => WHO[c] || xWho(c) || (COND[c] ? COND[c]() : c[0] === "!" && COND[c.slice(1)] ? !COND[c.slice(1)]() : when_(c)));
}
// G.seen: when each situation was last shown, at most 330. G.arc: storylines waiting for their next scene. G.arcd: storylines already begun, never told twice.
function evInit() {
  G.seen = G.seen || {};
  G.arc = G.arc || [];
  G.arcd = G.arcd || [];
  G.later = G.later || [];
}
const evNow = () => G.y * 20 + G.w,
  due = (x) => x.w <= G.w + (G.y - x.y) * 20;
function newEvent() {
  evInit();
  if (typeof heardWeek === "function") heardWeek();
  if (G.ev && !G.ev.done && G.ev.arc) G.arc.push({ ...G.ev.arc, id: G.ev.id, w: G.w, y: G.y });
  G.ev = null;
  if (G.w > 14 && !myGame()) return;
  // about ten a season: none in the opener. A running story comes when it is due; a new situation takes a week off now and then.
  const gap = evNow() - Math.max(0, ...Object.values(G.seen));
  if (G.w === 1 || gap < 1) return;
  for (const q of [G.later, G.arc])
    for (let i = 0; i < q.length; i++) {
      const x = q[i];
      if (!due(x)) continue;
      let id = x.id;
      const A = x.a && ARC[x.a];
      if (A) {
        if (A.mv && x.u !== G.u) id = A.mv;
        else if (A.p && !P(x.p)) id = A.gone;
      }
      let e = EV.find((e) => e.id === id);
      if (e && e.go) e = EV.find((q) => q.id === e.go(evH(x)));
      if (!e || (A && A.here && x.u !== G.u)) {
        if (A && x.u === G.u && x.n) tale(A.n.replace("{l}", x.n.split(" ").slice(1).join(" ") || x.n), `${x.n} left town, and took the rest of this one with him.`, 0);
        q.splice(i--, 1);
        continue;
      }
      if (!evOK(e)) continue;
      q.splice(i, 1);
      return mkEv(e, x.p, A ? x : null);
    }
  if (gap === 1 && !COND.riv() && R() < 0.42) return;
  const L = EV.filter((e) => e.w && evOK(e) && !(G.seen[e.id] > evNow() - 60));
  let U = L.filter((e) => !G.seen[e.id]);
  // once everything that fits has been seen, bring back the ones from longest ago
  if (!U.length) U = L.sort((a, b) => G.seen[a.id] - G.seen[b.id]).slice(0, 4);
  if (U.length) mkEv(wpick(U, (e) => e.w * (/riv/.test(e.c) ? 6 : e.a ? (G.arc.length < 2 ? 6 : 2) : toks(e).length ? 2 : 1)));
}
function mkEv(e, pid, arc) {
  let p = pid && P(pid);
  if (!p && !arc) {
    const k = evCands(e);
    const d = k
      ? k
      : e.id === "qbfight"
        ? depth(G.u, 0).slice(0, 2)
        : e.id === "viral"
          ? depth(G.u, 4).slice(0, 5)
          : starters().filter(avail);
    p = wpick(d.length ? d : my().r, (q) => (q.t === 5 ? 3 : 1));
  }
  G.seen[e.id] = evNow();
  const K = Object.keys(G.seen);
  if (K.length > 330) delete G.seen[K.sort((a, b) => G.seen[a] - G.seen[b])[0]];
  const ev = (G.ev = { id: e.id, p: p ? p.i : 0, n: p ? p.n : (arc && arc.n) || "", ps: p ? p.p : arc ? arc.ps : 0 });
  if (arc) {
    ev.arc = arc;
    delete arc.id;
    delete arc.w;
    delete arc.y;
  } else if (e.a) {
    const A = ARC[e.a];
    G.arcd.push(e.a);
    ev.arc = { a: e.a, u: G.u, k: [] };
    if (A.p) Object.assign(ev.arc, { p: p.i, n: p.n, ps: p.p });
    if (A.a) ev.arc.nm = pick(A.a) + " " + pick(LN);
    if (A.a2) ev.arc.nm2 = pick(A.a2.filter((n) => n !== (ev.arc.nm || "").split(" ")[0])) + " " + pick(LN);
    // two more men from the roster, picked once
    if (A.x)
      for (const k in A.x) {
        const no = [p, ...Object.values(ev.arc.x || {}).map((q) => P(q[0]))],
          L = my().r.filter((q) => !no.includes(q) && avail(q)),
          q = L.filter((q) => A.x[k].split(" ").every((w) => whoIs(q, w))).sort((a, b) => b.o - a.o)[0] || L.sort((a, b) => b.o - a.o)[0];
        ev.arc.x = { ...ev.arc.x, [k]: [q.i, q.n] };
      }
  }
}
// who the open situation is about, even if he has left the roster since
const evP = () => P(G.ev.p) || (G.ev.n ? { n: G.ev.n, p: G.ev.ps, gone: 1 } : null);
function evH(a) {
  const k = (a && a.k) || [],
    f = (i) => k.find((x) => x[0] === i),
    h = (i) => (f(i) ? f(i)[1] : -1);
  h.ok = (i) => !!(f(i) && f(i)[2]);
  h.mv = !!a && a.u !== G.u;
  // games won less games lost since the last scene, this season
  h.up = 0;
  for (let w = G.w - 1; a && a.lw && w > 0 && G.y * 20 + w >= a.lw; w--) {
    const g = myGame(w);
    if (g && g.d) h.up += win(g) === G.u ? 1 : -1;
  }
  const t = a && a.p ? G.t.findIndex((t) => t.r.some((q) => q.i === a.p)) : -1;
  h.at = t >= 0 ? T[t].n : "";
  return h;
}
const evV = (v) => (typeof v === "function" ? v(evH(G.ev.arc)) : v);
function evText(s, p) {
  s = evV(s);
  const g = myGame(),
    o = g ? (g.h === G.u ? g.a : g.h) : null,
    rv = (rivMap[G.u] || [])[0],
    oc = G.co[my().oc],
    dc = G.co[my().dc],
    a = G.ev && G.ev.arc;
  const M = {
    p: p ? p.n : "one of your starters",
    l: p ? p.n.split(" ").slice(1).join(" ") || p.n : "he",
    L: p ? (p.n.split(" ").slice(1).join(" ") || p.n).toUpperCase() : "HE",
    pos: p ? EPOS[p.p] : "starter",
    o: o != null ? T[o].n : "your next opponent",
    rv: o != null && isRiv(o, G.u) ? T[o].n : rv != null ? T[rv].n : "visiting-team",
    s: T[G.u].n,
    oc: oc ? oc.n : "your offensive coordinator",
    dc: dc ? dc.n : "your defensive coordinator",
    a: (a && a.nm) || "she",
    af: ((a && a.nm) || "she").split(" ")[0],
    a2: (a && a.nm2) || "he",
    a2f: ((a && a.nm2) || "he").split(" ")[0],
    m: T[G.u].k,
  };
  for (const [k, q] of Object.entries((a && a.x) || {})) {
    M[k] = q[1];
    M[k + "l"] = q[1].split(" ").slice(1).join(" ") || q[1];
  }
  if (/\{(qb|rb|wr|te|ol|dl|lb|cb|sf|k|lo|rec)\}/.test(s)) {
    ["qb", "rb", "wr", "te", "ol", "dl", "lb", "cb", "sf", "k"].forEach((k, i) => (M[k] = (depth(G.u, i).find((q) => !p || q.i !== p.i) || {}).n || "somebody"));
    const l = lastG(),
      B = evBoard().sort((x, y) => y.s - x.s)[0];
    M.lo = l ? T[l.h === G.u ? l.a : l.h].n : "your last opponent";
    M.rec = B ? B.n : "your top recruit";
  }
  // names go in as written; the stand-ins above get a capital at the start of a sentence
  s = s.replace(/\b([Aa]) \{(\w+)\}/g, (m, x, k) => (M[k] == null ? m : (x === "A" ? "A" + an(M[k]).slice(1) : an(M[k]))));
  return s.replace(/(^|[.!?]["”]? )?\{(\w+)\}/g, (m, b, k) =>
    M[k] == null ? m : b == null ? M[k] : b + M[k][0].toUpperCase() + M[k].slice(1),
  );
}
// Some options are only there for some people: c[4].if holds words about the player or the program ("hot !rich").
const evShow = (e, i, p = evP()) => {
  const f = (e.ch[i][4] || {}).if;
  return (
    !f ||
    f.split(" ").every((k) => {
      const n = k[0] === "!",
        w = n ? k.slice(1) : k,
        v = (typeof isWho === "function" && isWho(w)) ? !!p && !p.gone && whoIs(p, w) : when_(w);
      return n ? !v : v;
    })
  );
};
// why an option cannot be picked right now; never locks every option
function evCant(e, i) {
  const why = (c) =>
    c[2].cash < 0 && G.cash < -c[2].cash
      ? "You cannot afford this."
      : c[2].hrs < 0 && G.hrs < -c[2].hrs
        ? "Not enough recruiting hours left this week."
        : "";
  return e.ch.every((c, j) => why(c) || !evShow(e, j)) ? "" : why(e.ch[i]);
}
const MN = { room: "Locker room", ad: "Job security", fans: "Fans", boost: "Boosters", integ: "Integrity" };
const plur = (n, w) => n + " " + w + (n === 1 ? "" : "s"),
  sg = (n) => (n > 0 ? "+" : "") + Math.round(n * 10) / 10;
// the option staff takes if the player never answers: the event's safe one, or the first that can be afforded
const evSafe = () => {
  const e = EV.find((x) => x.id === G.ev.id);
  return evCant(e, e.sf) ? e.ch.findIndex((c, i) => evShow(e, i) && !evCant(e, i)) : e.sf;
};
const evCost = (c) => {
  const L = [c[2].hrs < 0 ? plur(-c[2].hrs, "recruiting hour") : "", c[2].cash < 0 ? `$${-c[2].cash}M` : ""].filter(Boolean);
  return L.length ? "costs " + L.join(" and ") : "";
};
const FXN = {
  room: "locker room",
  tm: "team morale",
  fans: "fans",
  boost: "boosters",
  ad: "job security",
  integ: "integrity",
  pm: "{l}'s morale",
  pm2: "{bl}'s morale",
  oq: "offense",
  dq: "defense",
  ri: "recruit interest",
  rt: "top recruit's interest",
};
// effects in plain words: "Fans up big. Locker room down."
function evFx(f) {
  const g = { "up big": [], up: [], down: [], "down big": [] };
  for (const q in FXN)
    if (f[q]) g[(f[q] > 0 ? "up" : "down") + (Math.abs(f[q]) >= (q === "pm" || q === "pm2" || q === "rt" ? 12 : 7) ? " big" : "")].push(FXN[q]);
  const S = Object.keys(g)
    .filter((k) => g[k].length)
    .map((k) => `${g[k].join(", ").replace(/, ([^,]*)$/, " and $1")} ${k}`);
  if (f.cash > 0) S.push(`+$${f.cash}M cash`);
  if (f.hrs > 0) S.push("+" + plur(f.hrs, "recruiting hour"));
  if (f.xp) S.push(`+${f.xp} coach XP`);
  if (f.ov) S.push(`{l} ${sg(f.ov)} overall`);
  if (f.sat) S.push(`{l} ${sg(f.sat)} this Saturday only`);
  if (f.fac) S.push("training center +1 level");
  if (f.sus) S.push(`{l} sits out ${plur(f.sus, "week")}`);
  if (f.inj) S.push(`{l} is out ${plur(f.inj, "week")}`);
  if (f.start) S.push("{l} starts");
  if (f.cap) S.push("{l} is a captain");
  if (f.gone) S.push("{l} leaves the team");
  if (f.hold) S.push("he is harder to hire away");
  if (f.up) S.push("he is likelier to leave");
  if (f.cash < 0) S.push(`-$${-f.cash}M cash`);
  return S.map((s) => s[0].toUpperCase() + s.slice(1) + ".").join(" ");
}
const lcf = (s) => (s ? s[0].toLowerCase() + s.slice(1) : "nothing changes.");
function evSmall(c) {
  const x = c[4] || {},
    f = { ...c[2] };
  // evCost adds the costs
  for (const q of ["cash", "hrs"]) if (f[q] < 0) f[q] = 0;
  const base = [c[1], evFx(f)];
  // outside a storyline, say when an answer will come back to him
  if (x.n && /leak|hazing/.test(x.n[1])) base.push("It may come out later.");
  if (x.bk) base.push("This one may come back.");
  const join = (o) =>
    [...base, x.r ? `${Math.round(o * 100)}% chance: ${lcf(evFx(x.r[1]))} If not: ${lcf(evFx(x.r[2]))}` : ""].filter(Boolean).join(" ");
  return x.r && typeof x.r[0] === "function" ? (h) => join(x.r[0](h)) : join(x.r && x.r[0]);
}
const evInk = (L) => L.forEach((e) => (e.ch || []).forEach((c) => (c[1] = evSmall(c))));
evInk(EV);
// How a story ended is kept: in the paper, on Senior Day if the man is a senior, and in the school's history.
function tale(n, t, pid) {
  G.tales = [{ y: G.y, u: G.u, n, t, ...(pid ? { p: pid } : {}) }, ...(G.tales || [])].slice(0, 40);
  news(`${n}: ${t}`, "you");
}
function answer(k) {
  const E = G.ev,
    e = EV.find((x) => x.id === E.id),
    c = e.ch[k],
    p = P(E.p),
    who = evP(),
    x = c[4] || {},
    ef = { ...c[2] },
    label = evText(c[0], who);
  let txt = evV(c[3]),
    ok = 0;
  if (x.r) {
    ok = R() < evV(x.r[0]) ? 1 : 0;
    const add = ok ? x.r[1] : x.r[2];
    for (const q in add) ef[q] = typeof add[q] === "number" ? (ef[q] || 0) + add[q] : add[q];
    txt = (txt ? txt + " " : "") + evV(ok ? x.r[3] : x.r[4]);
  }
  txt = evText(txt, who);
  const a = E.arc;
  let nx = "";
  if (a) {
    a.k.push([E.id, e.ix ? e.ix[k] : k, ok]);
    a.lw = G.y * 20 + G.w;
  }
  if (x.n) {
    const [n, to] = x.n,
      o = Array.isArray(n) ? { w: n[1], y: G.y + n[0] } : { w: G.w + n, y: G.y },
      id = evV(to);
    if (a) {
      G.arc.push({ ...a, ...o, id });
      nx = `This story is not over. Part ${a.k.length + 1} of ${ARC[a.a].of} comes ${o.y > G.y ? (o.y > G.y + 1 ? "in a couple of years" : "next season") : "in a few weeks"}.`;
    } else G.later.push({ ...o, id, p: E.p });
  } else if (a) nx = "That is the end of this story.";
  if (x.end) {
    const t = evV(x.end);
    tale(evText(a ? ARC[a.a].n : e.t, who), evText(Array.isArray(t) ? t[ok ? 0 : 1] : t, who), E.p);
  }
  const r = [],
    nm = who && who.n ? sn(who.n) : "",
    row = (t, v, s) => r.push([t, v > 0 ? 1 : v < 0 ? -1 : 0, s || ""]);
  // meters drift back over time, so each one also leaves something behind that does not: morale, recruits, money
  const mor = (ef.tm || 0) + Math.round((ef.room || 0) * 0.7),
    B = evBoard(),
    I = B.length ? Math.round(((ef.ri || 0) + (ef.fans || 0) * 0.4) * 10) / 10 : 0,
    don = ef.boost ? Math.round(ef.boost * 1.2) / 10 : 0,
    old = { ...G.m };
  bump(ef);
  for (const q in MN)
    if (ef[q]) {
      const d = +(G.m[q] - old[q]).toFixed(1);
      row(
        `${MN[q]} ${d ? sg(d) : "unchanged"}`,
        d,
        d ? `${Math.round(old[q])} to ${Math.round(G.m[q])}` : `already at ${Math.round(old[q])}`,
      );
    }
  // happy teams are harder to cheer up than to spoil
  if (mor) {
    const L = my().r,
      b = avg(L.map((q) => q.m));
    L.forEach((q) => (q.m = cl(Math.round(q.m + (mor > 0 ? mor * cl((104 - q.m) / 34, 0.15, 1) : calm(q, mor))), 5, 99)));
    const n = avg(L.map((q) => q.m));
    // one line, not two, when the locker room meter moved as well
    const l = r.find((x) => x[0].startsWith(MN.room));
    if (l) l[2] += `, average player morale ${sg(n - b)}`;
    else row(`Average player morale ${sg(n - b)}`, mor, `${Math.round(b)} to ${Math.round(n)}, and they play to it`);
  }
  if (ef.cash || don) {
    const b = G.cash;
    G.cash = +Math.max(Math.min(0, b), b + (ef.cash || 0) + don).toFixed(1);
    const d = G.cash - b;
    row(
      `Cash ${d < 0 ? "-" : "+"}$${Math.abs(+d.toFixed(1))}M`,
      d,
      `$${G.cash.toFixed(1)}M left${don ? (don > 0 ? `, including $${don}M in donations` : `, with $${-don}M in donations pulled`) : ""}`,
    );
  }
  if (ef.hrs) {
    const b = G.hrs;
    G.hrs = Math.max(0, b + ef.hrs);
    row(`Recruiting hours ${sg(G.hrs - b)}`, ef.hrs, `${G.hrs} left this week`);
  }
  if (ef.xp) {
    G.xp += ef.xp;
    lvl();
    row(`Coach XP +${ef.xp}`, 1);
  }
  if (I) {
    B.forEach((q) => (q.I[G.u] = Math.max(0, Math.round(((q.I[G.u] || 0) + I) * 10) / 10)));
    row(`Recruit interest ${sg(I)}`, I, B.length === 1 ? "The open target on your board" : `All ${B.length} open targets on your board`);
  }
  if (ef.rt && B.length) {
    const q = B.sort((a, b) => b.s - a.s || (b.I[G.u] || 0) - (a.I[G.u] || 0))[0];
    q.I[G.u] = Math.max(0, Math.round(((q.I[G.u] || 0) + ef.rt) * 10) / 10);
    row(`${q.n} interest ${sg(ef.rt)}`, ef.rt, `Your top target, ${q.s}-star ${EPOS[q.p]}`);
  }
  for (const [q, s, w] of [
    ["oq", "oc", "off"],
    ["dq", "dc", "def"],
  ])
    if (ef[q]) {
      const o = G.co[my()[s]];
      if (o) {
        const b = o[w];
        o[w] = cl(b + ef[q], 38, 97);
        row(
          `${sn(o.n)} ${o[w] === b ? "unchanged" : sg(o[w] - b)} ${s === "oc" ? "offense" : "defense"}`,
          ef[q],
          `Coordinator, now rated ${o[w]}`,
        );
      }
    }
  if (ef.fac && G.f[ef.fac] < 10) {
    G.f[ef.fac]++;
    row(`${FAC.find((f) => f[0] === ef.fac)[1]} +1`, 1, `Now level ${G.f[ef.fac]}`);
  }
  if (p) {
    if (ef.pm) {
      ef.pm = calm(p, ef.pm);
      const b = p.m;
      p.m = cl(b + ef.pm, 5, 99);
      row(`${nm} morale ${sg(Math.round(p.m - b))}`, ef.pm, `${Math.round(b)} to ${Math.round(p.m)}`);
    }
    if (ef.sat) {
      p.hs = [G.y * 20 + G.w, ef.sat];
      row(`${nm} ${sg(ef.sat)} on Saturday`, ef.sat, "This week only");
    }
    if (ef.ov) {
      const b = p.o;
      p.o = Math.min(Math.max(b, p.q), b + ef.ov);
      row(p.o !== b ? `${nm} ${sg(p.o - b)} overall` : `${nm} is already at his ceiling`, p.o - b, `Rated ${p.o}`);
    }
    if (ef.sus) {
      p.sus = Math.max(p.sus || 0, ef.sus + (myGame() ? 0 : 1));
      row(`${nm} misses ${plural(p.sus, "week")}`, -1, "Not available");
    }
    if (ef.inj) {
      p.inj = (p.inj || 0) + ef.inj;
      row(`${nm} is out ${plural(p.inj, "week")}`, -1, "Injury");
    }
    if (ef.start) {
      if (START[p.p] === 1) depth(G.u, p.p).forEach((q) => delete q.x);
      p.x = 1;
      row(`${nm} is set as a starter`, 1);
    }
    if (ef.cap) {
      if (isCap(p)) row(`${nm} was already a captain`, 0);
      else {
        G.cap = [...(G.cap || []), p.i];
        row(`${nm} is a captain`, 1, "Until the season ends");
      }
    }
    if (ef.gone) {
      if (my().r.filter((q) => q.p === p.p).length > START[p.p] + 1) {
        my().r = my().r.filter((q) => q !== p);
        G.cap = (G.cap || []).filter((i) => i !== p.i);
        news(`${p.n} (${POS[p.p]}) leaves the program.`, "lost");
        row(`${nm} has left the team`, -1, `${EPOS[p.p][0].toUpperCase() + EPOS[p.p].slice(1)}, rated ${p.o}`);
      } else {
        p.m = cl(p.m - 25, 5, 99);
        row(`${nm} finishes the season, and is done here after that`, -1, `Morale ${Math.round(p.m)}`);
      }
    }
  } else if (["pm", "ov", "sat", "sus", "inj", "start", "gone"].some((q) => ef[q]) && nm)
    row(`${nm} has left the roster, so nothing changes for him`, 0);
  const p2 = ef.pm2 && a && a.x && a.x.b && P(a.x.b[0]);
  if (p2) {
    const b = p2.m;
    p2.m = cl(b + calm(p2, ef.pm2), 5, 99);
    row(`${sn(p2.n)} morale ${sg(Math.round(p2.m - b))}`, ef.pm2, `${Math.round(b)} to ${Math.round(p2.m)}`);
  }
  const oc = G.co[my().oc];
  if (oc && ef.hold) {
    oc.hold = G.y;
    row(`${sn(oc.n)} is harder to hire away this year`, 1);
  }
  if (oc && ef.up) {
    oc.up = G.y;
    row(`${sn(oc.n)} is likelier to get a head job this year`, 0);
  }
  RC = {};
  E.done = { t: txt, c: label, r, nx, d: [] };
}
// one line at the top of a storyline scene: which story this is and what you did last time
function evTale() {
  const a = G.ev.arc,
    A = a && ARC[a.a];
  if (!A) return "";
  const n = a.k.length - (G.ev.done ? 1 : 0),
    l = n > 0 && a.k[n - 1],
    e = l && EV.find((x) => x.id === l[0]),
    c = e && (e.ch[e.ix ? e.ix.indexOf(l[1]) : l[1]] || [(e.was || {})[l[1]]])[0];
  return `${evText(A.n, evP())}, part ${n + 1}.${c ? ` Last time you chose: ${evText(c, evP())}.`.replace(/([?!"])\.$/, "$1") : " This one will come back."}`;
}
