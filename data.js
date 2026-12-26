// World data. Schools are real; ratings are this game's own estimates. All players and coaches are fictional.
// name|nickname|abbr|primary|secondary|state|prestige|academics|stadium
const CONFS = [
{n:'SEC',ab:'SEC',tier:1,s:`Alabama|Crimson Tide|ALA|9E1B32|FFFFFF|AL|94|60|Bryant-Denny Stadium
Arkansas|Razorbacks|ARK|9D2235|FFFFFF|AR|70|52|Razorback Stadium
Auburn|Tigers|AUB|0C2340|E87722|AL|79|60|Jordan-Hare Stadium
Florida|Gators|FLA|0021A5|FA4616|FL|83|80|Ben Hill Griffin Stadium
Georgia|Bulldogs|UGA|BA0C2F|111111|GA|96|72|Sanford Stadium
Kentucky|Wildcats|UK|0033A0|FFFFFF|KY|65|56|Kroger Field
LSU|Tigers|LSU|461D7C|FDD023|LA|89|56|Tiger Stadium
Mississippi State|Bulldogs|MSST|660000|FFFFFF|MS|62|50|Davis Wade Stadium
Missouri|Tigers|MIZ|F1B82D|111111|MO|77|62|Faurot Field
Oklahoma|Sooners|OU|841617|FDF9D8|OK|87|62|Oklahoma Memorial Stadium
Ole Miss|Rebels|MISS|14213D|CE1126|MS|84|52|Vaught-Hemingway Stadium
South Carolina|Gamecocks|SC|73000A|111111|SC|73|58|Williams-Brice Stadium
Tennessee|Volunteers|TENN|FF8200|FFFFFF|TN|85|60|Neyland Stadium
Texas|Longhorns|TEX|BF5700|FFFFFF|TX|95|84|Darrell K Royal Stadium
Texas A&M|Aggies|TAMU|500000|FFFFFF|TX|87|70|Kyle Field
Vanderbilt|Commodores|VAN|111111|CFAE70|TN|69|96|FirstBank Stadium`},
{n:'Big Ten',ab:'B1G',tier:1,s:`Illinois|Fighting Illini|ILL|E84A27|13294B|IL|72|82|Memorial Stadium
Indiana|Hoosiers|IND|990000|EEEDEB|IN|88|70|Memorial Stadium
Iowa|Hawkeyes|IOWA|111111|FFCD00|IA|76|66|Kinnick Stadium
Maryland|Terrapins|MD|E03A3E|FFD520|MD|63|78|SECU Stadium
Michigan|Wolverines|MICH|00274C|FFCB05|MI|92|92|Michigan Stadium
Michigan State|Spartans|MSU|18453B|FFFFFF|MI|69|70|Spartan Stadium
Minnesota|Golden Gophers|MINN|7A0019|FFCC33|MN|66|74|Huntington Bank Stadium
Nebraska|Cornhuskers|NEB|E41C38|FDF2D9|NE|74|62|Memorial Stadium
Northwestern|Wildcats|NU|4E2A84|FFFFFF|IL|56|97|Ryan Field
Ohio State|Buckeyes|OSU|BB0000|A7B1B7|OH|97|78|Ohio Stadium
Oregon|Ducks|ORE|154733|FEE123|OR|93|66|Autzen Stadium
Penn State|Nittany Lions|PSU|041E42|FFFFFF|PA|87|76|Beaver Stadium
Purdue|Boilermakers|PUR|111111|CEB888|IN|52|80|Ross-Ade Stadium
Rutgers|Scarlet Knights|RUTG|CC0033|FFFFFF|NJ|56|76|SHI Stadium
UCLA|Bruins|UCLA|2D68C4|F2A900|CA|66|95|Rose Bowl
USC|Trojans|USC|990000|FFC72C|CA|87|90|Los Angeles Memorial Coliseum
Washington|Huskies|WASH|4B2E83|E8D3A2|WA|79|82|Husky Stadium
Wisconsin|Badgers|WIS|C5050C|FFFFFF|WI|72|82|Camp Randall Stadium`},
{n:'ACC',ab:'ACC',tier:1,s:`Boston College|Eagles|BC|98002E|BC9B6A|MA|52|86|Alumni Stadium
California|Golden Bears|CAL|003262|FDB515|CA|60|98|California Memorial Stadium
Clemson|Tigers|CLEM|F56600|522D80|SC|84|72|Memorial Stadium
Duke|Blue Devils|DUKE|003087|FFFFFF|NC|67|97|Wallace Wade Stadium
Florida State|Seminoles|FSU|782F40|CEB888|FL|78|72|Doak Campbell Stadium
Georgia Tech|Yellow Jackets|GT|B3A369|003057|GA|74|92|Bobby Dodd Stadium
Louisville|Cardinals|LOU|AD0000|111111|KY|74|56|L&N Stadium
Miami|Hurricanes|MIA|F47321|005030|FL|91|78|Hard Rock Stadium
North Carolina|Tar Heels|UNC|7BAFD4|13294B|NC|65|88|Kenan Stadium
NC State|Wolfpack|NCST|CC0000|111111|NC|68|70|Carter-Finley Stadium
Pittsburgh|Panthers|PITT|003594|FFB81C|PA|68|76|Acrisure Stadium
SMU|Mustangs|SMU|0033A0|C8102E|TX|76|78|Gerald J. Ford Stadium
Stanford|Cardinal|STAN|8C1515|FFFFFF|CA|52|99|Stanford Stadium
Syracuse|Orange|SYR|F76900|000E54|NY|59|74|JMA Wireless Dome
Virginia|Cavaliers|UVA|232D4B|F84C1E|VA|69|94|Scott Stadium
Virginia Tech|Hokies|VT|630031|CF4420|VA|70|74|Lane Stadium
Wake Forest|Demon Deacons|WAKE|9E7E38|111111|NC|58|90|Allegacy Stadium`},
{n:'Big 12',ab:'B12',tier:1,s:`Arizona|Wildcats|ARIZ|CC0033|003366|AZ|69|66|Arizona Stadium
Arizona State|Sun Devils|ASU|8C1D40|FFC627|AZ|75|66|Mountain America Stadium
Baylor|Bears|BAY|154734|FFB81C|TX|68|74|McLane Stadium
BYU|Cougars|BYU|002E5D|FFFFFF|UT|78|72|LaVell Edwards Stadium
Cincinnati|Bearcats|CIN|E00122|111111|OH|65|62|Nippert Stadium
Colorado|Buffaloes|COLO|CFB87C|111111|CO|66|68|Folsom Field
Houston|Cougars|HOU|C8102E|FFFFFF|TX|69|58|TDECU Stadium
Iowa State|Cyclones|ISU|C8102E|F1BE48|IA|69|64|Jack Trice Stadium
Kansas|Jayhawks|KU|0051BA|E8000D|KS|62|64|David Booth Kansas Memorial Stadium
Kansas State|Wildcats|KSU|512888|FFFFFF|KS|71|58|Bill Snyder Family Stadium
Oklahoma State|Cowboys|OKST|FF7300|111111|OK|62|56|Boone Pickens Stadium
TCU|Horned Frogs|TCU|4D1979|FFFFFF|TX|73|76|Amon G. Carter Stadium
Texas Tech|Red Raiders|TTU|CC0000|111111|TX|84|56|Jones AT&T Stadium
UCF|Knights|UCF|BA9B37|111111|FL|61|60|FBC Mortgage Stadium
Utah|Utes|UTAH|CC0000|FFFFFF|UT|78|70|Rice-Eccles Stadium
West Virginia|Mountaineers|WVU|002855|EAAA00|WV|65|52|Milan Puskar Stadium`},
{n:'Pac-12',ab:'PAC',tier:2,s:`Boise State|Broncos|BSU|0033A0|D64309|ID|66|46|Albertsons Stadium
Colorado State|Rams|CSU|1E4D2B|C8C372|CO|47|58|Canvas Stadium
Fresno State|Bulldogs|FRES|DB0032|002E6D|CA|52|46|Valley Children's Stadium
Oregon State|Beavers|ORST|DC4405|111111|OR|51|58|Reser Stadium
San Diego State|Aztecs|SDSU|A6192E|111111|CA|55|62|Snapdragon Stadium
Texas State|Bobcats|TXST|501214|AC9155|TX|50|44|UFCU Stadium
Utah State|Aggies|USU|0F2439|FFFFFF|UT|46|48|Maverik Stadium
Washington State|Cougars|WSU|981E32|FFFFFF|WA|53|58|Gesa Field`},
{n:'American',ab:'AAC',tier:2,s:`Army|Black Knights|ARMY|111111|D4BF91|NY|56|92|Michie Stadium
Charlotte|49ers|CLT|005035|A49665|NC|34|50|Jerry Richardson Stadium
East Carolina|Pirates|ECU|592A8A|FDC82F|NC|50|46|Dowdy-Ficklen Stadium
Florida Atlantic|Owls|FAU|003366|CC0000|FL|38|46|Flagler Credit Union Stadium
Memphis|Tigers|MEM|003087|B8BCC0|TN|60|46|Simmons Bank Liberty Stadium
Navy|Midshipmen|NAVY|00205B|C5B783|MD|58|93|Navy-Marine Corps Memorial Stadium
North Texas|Mean Green|UNT|00853E|FFFFFF|TX|52|48|DATCU Stadium
Rice|Owls|RICE|00205B|C1C6C8|TX|36|98|Rice Stadium
South Florida|Bulls|USF|006747|CFC493|FL|56|66|Raymond James Stadium
Temple|Owls|TEM|9D2235|FFFFFF|PA|40|58|Lincoln Financial Field
Tulane|Green Wave|TUL|006747|418FDE|LA|62|88|Yulman Stadium
Tulsa|Golden Hurricane|TLSA|002D72|C5B358|OK|38|62|Chapman Stadium
UAB|Blazers|UAB|1E6B52|F4C300|AL|37|54|Protective Stadium
UTSA|Roadrunners|UTSA|0C2340|F15A22|TX|51|46|Alamodome`},
{n:'Mountain West',ab:'MW',tier:2,s:`Air Force|Falcons|AFA|003087|B8BCC0|CO|50|90|Falcon Stadium
Hawai'i|Rainbow Warriors|HAW|024731|FFFFFF|HI|46|50|Clarence T.C. Ching Complex
Nevada|Wolf Pack|NEV|003366|A7B1B7|NV|38|50|Mackay Stadium
New Mexico|Lobos|UNM|BA0C2F|A7A8AA|NM|47|46|University Stadium
North Dakota State|Bison|NDSU|0A5640|FFC72C|ND|50|50|Fargodome
Northern Illinois|Huskies|NIU|BA0C2F|111111|IL|42|46|Huskie Stadium
San José State|Spartans|SJSU|0055A2|E5A823|CA|42|54|CEFCU Stadium
UNLV|Rebels|UNLV|CF0A2C|B1B3B3|NV|56|48|Allegiant Stadium
UTEP|Miners|UTEP|041E42|FF8200|TX|33|42|Sun Bowl
Wyoming|Cowboys|WYO|492F24|FFC425|WY|43|50|War Memorial Stadium`},
{n:'Sun Belt',ab:'SBC',tier:3,s:`Appalachian State|Mountaineers|APP|111111|FFCC00|NC|46|54|Kidd Brewer Stadium
Arkansas State|Red Wolves|ARST|CC092F|111111|AR|42|42|Centennial Bank Stadium
Coastal Carolina|Chanticleers|CCU|006F71|A27752|SC|43|44|Brooks Stadium
Georgia Southern|Eagles|GASO|011E41|87714D|GA|44|46|Paulson Stadium
Georgia State|Panthers|GAST|0039A6|C60C30|GA|33|50|Center Parc Stadium
James Madison|Dukes|JMU|450084|CBB677|VA|58|62|Bridgeforth Stadium
Louisiana|Ragin' Cajuns|ULL|CE181E|FFFFFF|LA|45|44|Cajun Field
Louisiana Tech|Bulldogs|LT|002F8B|E31B23|LA|42|46|Joe Aillet Stadium
Marshall|Thundering Herd|MRSH|00B140|FFFFFF|WV|45|42|Joan C. Edwards Stadium
Old Dominion|Monarchs|ODU|003057|92C1E9|VA|46|46|S.B. Ballard Stadium
South Alabama|Jaguars|USA|00205B|BF0D3E|AL|42|44|Hancock Whitney Stadium
Southern Miss|Golden Eagles|USM|111111|FFAB00|MS|41|42|M.M. Roberts Stadium
Troy|Trojans|TROY|8A2432|B3B5B8|AL|47|40|Veterans Memorial Stadium
UL Monroe|Warhawks|ULM|840029|FDB913|LA|29|40|Malone Stadium`},
{n:'MAC',ab:'MAC',tier:3,s:`Akron|Zips|AKR|041E42|A89968|OH|27|42|InfoCision Stadium
Ball State|Cardinals|BALL|BA0C2F|FFFFFF|IN|31|46|Scheumann Stadium
Bowling Green|Falcons|BGSU|FE5000|4F2C1D|OH|37|46|Doyt Perry Stadium
Buffalo|Bulls|BUFF|005BBB|FFFFFF|NY|39|66|UB Stadium
Central Michigan|Chippewas|CMU|6A0032|FFC82E|MI|38|44|Kelly/Shorts Stadium
Eastern Michigan|Eagles|EMU|006633|FFFFFF|MI|33|42|Rynearson Stadium
Kent State|Golden Flashes|KENT|002664|EAAB00|OH|26|46|Dix Stadium
Miami (OH)|RedHawks|M-OH|B61E2E|FFFFFF|OH|45|66|Yager Stadium
Ohio|Bobcats|OHIO|00694E|FFFFFF|OH|46|54|Peden Stadium
Sacramento State|Hornets|SAC|043927|C4B581|CA|34|46|Hornet Stadium
Toledo|Rockets|TOL|15397F|FFDA00|OH|49|44|Glass Bowl
UMass|Minutemen|MASS|881C1C|FFFFFF|MA|25|72|McGuirk Alumni Stadium
Western Michigan|Broncos|WMU|6C4023|B5A167|MI|44|46|Waldo Stadium`},
{n:'Conference USA',ab:'CUSA',tier:3,s:`Delaware|Fightin' Blue Hens|DEL|00539F|FFD200|DE|39|68|Delaware Stadium
FIU|Panthers|FIU|081E3F|B6862C|FL|36|60|Pitbull Stadium
Jacksonville State|Gamecocks|JVST|CC0000|FFFFFF|AL|44|40|AmFirst Stadium
Kennesaw State|Owls|KENN|FDBB30|0B1315|GA|42|46|Fifth Third Stadium
Liberty|Flames|LIB|0A254E|C41230|VA|47|46|Williams Stadium
Middle Tennessee|Blue Raiders|MTSU|0066CC|FFFFFF|TN|33|44|Floyd Stadium
Missouri State|Bears|MOST|5E0009|FFFFFF|MO|38|44|Plaster Stadium
New Mexico State|Aggies|NMSU|8C0B42|FFFFFF|NM|31|40|Aggie Memorial Stadium
Sam Houston|Bearkats|SHSU|FE5100|FFFFFF|TX|34|42|Bowers Stadium
Western Kentucky|Hilltoppers|WKU|C60C30|FFFFFF|KY|46|46|Houchens Industries-L.T. Smith Stadium`},
{n:'Independents',ab:'IND',tier:1,s:`Notre Dame|Fighting Irish|ND|0C2340|C99700|IN|93|96|Notre Dame Stadium
UConn|Huskies|CONN|000E2F|E4002B|CT|45|72|Rentschler Field`}];
const T=[];CONFS.forEach((c,ci)=>c.s.split('\n').forEach(l=>{const[n,k,a,c1,c2,st,p,ac,sd]=l.split('|');T.push({n,k,a,c1:'#'+c1,c2:'#'+c2,st,p:+p,ac:+ac,sd,c:ci})}));
const TX={};T.forEach((t,i)=>TX[t.a]=i);
const RIV=`ALA-AUB TEX-OU TAMU-LSU MISS-MSST TENN-VAN UGA-FLA ARK-MIZ SC-UK OSU-MICH MSU-PSU IND-PUR WIS-MINN IOWA-NEB USC-UCLA ORE-WASH ILL-NU MD-RUTG UNC-NCST UVA-VT MIA-FSU CAL-STAN PITT-SYR DUKE-WAKE CLEM-GT LOU-BC UTAH-BYU ARIZ-ASU KU-KSU TCU-BAY TTU-HOU CIN-WVU ISU-OKST COLO-UCF ORST-WSU BSU-FRES CSU-USU SDSU-TXST ARMY-NAVY MEM-UAB TUL-TLSA ECU-CLT USF-FAU UNT-UTSA RICE-TEM NEV-UNLV AFA-WYO HAW-SJSU UNM-UTEP NIU-NDSU APP-GASO TROY-USA ULL-ULM JMU-ODU LT-USM MRSH-CCU GAST-ARST AKR-KENT TOL-BGSU CMU-WMU OHIO-M-OH BUFF-MASS EMU-BALL WKU-MTSU JVST-KENN LIB-DEL MOST-SHSU NMSU-FIU`.split(' ');
const RIV2=`CLEM-SC UGA-GT FLA-FSU IOWA-ISU ND-USC LOU-UK PITT-WVU TEX-TAMU ORE-ORST WASH-WSU COLO-CSU SMU-TCU NMSU-UNM MSU-ND AUB-UGA MICH-MSU PSU-PITT KU-MIZ CONN-MASS`.split(' ');
const rivMap={};[...RIV,...RIV2].forEach((s,k)=>{let i=s.indexOf('-');let a=s.slice(0,i),b=s.slice(i+1);if(TX[a]==null){i=s.lastIndexOf('-');a=s.slice(0,i);b=s.slice(i+1)}a=TX[a];b=TX[b];if(a==null||b==null)return;(rivMap[a]=rivMap[a]||[]).push(b);(rivMap[b]=rivMap[b]||[]).push(a)});
// state: lat, lon, talent weight, towns
const ST={AL:[32.8,-86.8,50,'Birmingham,Mobile,Hoover,Phenix City,Dothan'],AZ:[33.5,-112,26,'Phoenix,Chandler,Mesa,Scottsdale'],AR:[34.8,-92.4,13,'Little Rock,Bentonville,Pine Bluff'],CA:[35.5,-119,120,'Long Beach,Fresno,Corona,Oakland,San Diego,Bellflower'],CO:[39.5,-105,11,'Aurora,Parker,Pueblo'],CT:[41.6,-72.7,5,'Hartford,New Haven'],DE:[39.2,-75.5,3,'Middletown,Wilmington'],FL:[28,-81.7,165,'Miami,Tampa,Fort Lauderdale,Jacksonville,Orlando,Lakeland,Belle Glade'],GA:[33,-83.6,135,'Atlanta,Buford,Savannah,Valdosta,Marietta,Warner Robins'],HI:[21,-157.5,8,'Honolulu,Kapolei'],ID:[43.6,-116,4,'Boise,Meridian'],IL:[41,-88.5,34,'Chicago,East St. Louis,Naperville'],IN:[40,-86.2,24,'Indianapolis,Fort Wayne,Carmel'],IA:[42,-93.5,9,'Des Moines,Cedar Rapids'],KS:[38.6,-96.6,10,'Wichita,Olathe'],KY:[37.8,-85,13,'Louisville,Lexington'],LA:[30.7,-91.6,62,'New Orleans,Baton Rouge,Shreveport,Lafayette'],MD:[39.1,-76.8,32,'Baltimore,Hyattsville,Olney'],MA:[42.3,-71.6,8,'Boston,Springfield'],MI:[42.8,-84.2,30,'Detroit,Belleville,Grand Rapids'],MN:[45,-93.6,11,'Minneapolis,Eden Prairie'],MS:[32.6,-89.7,36,'Jackson,Gulfport,Starkville'],MO:[38.6,-92,22,'St. Louis,Kansas City,Columbia'],NE:[41.2,-96.6,7,'Omaha,Lincoln'],NV:[36.4,-115.2,12,'Las Vegas,Henderson'],NJ:[40.2,-74.6,34,'Newark,Camden,Paterson'],NM:[35,-106.5,3,'Albuquerque'],NY:[41.5,-74.5,14,'Brooklyn,Buffalo,Rochester'],NC:[35.6,-79.6,50,'Charlotte,Greensboro,Raleigh,Rocky Mount'],ND:[46.9,-97.5,2,'Fargo'],OH:[40.3,-82.8,56,'Cincinnati,Cleveland,Columbus,Massillon,Toledo'],OK:[35.5,-97.2,19,'Tulsa,Jenks,Oklahoma City'],OR:[44.8,-122.9,9,'Portland,Lake Oswego'],PA:[40.4,-77.2,36,'Philadelphia,Pittsburgh,Aliquippa,Harrisburg'],SC:[34,-80.9,30,'Columbia,Rock Hill,Greenville'],TN:[35.9,-86.6,38,'Memphis,Nashville,Knoxville'],TX:[31.2,-97,180,'Houston,Dallas,Duncanville,Katy,Austin,San Antonio,Odessa,Allen'],UT:[40.6,-111.8,14,'Provo,Lehi,Salt Lake City'],VA:[37.5,-77.6,40,'Virginia Beach,Richmond,Hampton,Norfolk'],WA:[47.4,-122,18,'Seattle,Tacoma,Bellevue'],WV:[38.6,-80.9,3,'Charleston,Martinsburg'],WI:[43.6,-89,12,'Milwaukee,Kaukauna'],WY:[42.8,-106,1,'Casper']};
const FN='Marcus Jalen Darius Tyrell Caleb Cole Mason Xavier Isaiah Malik Trey Dante Bryce Landon Amari Kendrick Devin Jordan Elijah Noah Quentin Rashad Desmond Terrance Hunter Wyatt Brock Tucker Gavin Luke Micah Josiah Zion Kaden Jaxon Carter Dominic Mateo Andre Diego Rafael Kai Tua Sione Keanu Lamar Deion Jamal Khalil Omari Kwame Emeka Chidi Tobias Bennett Graham Reid Cooper Walker Davis Preston Brody Colton Jace Ryder Emmett Theo August Silas Ezekiel Nehemiah Solomon Judah Ty Trevon Javon DeAndre DeShawn Tavion Keyshawn Romello Montrell Cedric Reggie Vince Nico Julian Adrian Damon Kellen Shane Garrett Drake Rhett Beau Hayes Knox Stetson Cash Kobe Jayden Aiden Ethan Logan Nate Owen Miles Quincy Roman Santiago Tevin Ulysses Victor Zeke'.split(' ');
const LN='Washington Jefferson Carter Brooks Whitfield Hayes Coleman Banks Okafor Adeyemi Tuiasosopo Faleolo Mahe Tupou Leota Fonoti Rodriguez Alvarez Castillo Moreno Sullivan McCarthy Oconnor Kowalski Novak Schmidt Hoffman Larsen Olson Boudreaux Fontenot Landry Thibodeaux Guidry Harris Robinson Jackson Freeman Gaines Sims Mosley Dawkins Pettway Holloway Bridges Ellison Merritt Lockhart Vance Sterling Redmond Ashford Beckett Calloway Dorsey Ewing Finley Gentry Hargrove Ingram Jennings Kirkland Langston Mayfield Nettles Oakley Pruitt Quarles Rutledge Stokes Tillman Underwood Vickers Walton Yates Zeigler Barnes Boone Chambers Crockett Dillard Easley Fields Goodwin Hampton Ivory Joiner Kemp Lyles Maddox Nixon Ogden Peoples Ransom Shelton Tolbert Upshaw Vaughn Weems Young Abernathy Blackwell Cromwell Durham Everhart Foley Graves Hollis Tran Nguyen Park Ito Singh Begay Kealoha Cisneros Delgado Espinoza Fuentes Gutierrez'.split(' ');
const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K'];
const POSN=['Quarterback','Running back','Wide receiver','Tight end','Offensive line','Defensive line','Linebacker','Cornerback','Safety','Kicker / punter'];
const WANT=[3,4,6,3,8,8,6,5,4,1],START=[1,1,3,1,5,4,3,2,2,1];
const ARCH=[['Pocket passer','Dual threat','Field general'],['Power back','Speed back','Receiving back'],['Deep threat','Possession','Slot'],['Blocking','Receiving'],['Mauler','Pass protector','Athletic'],['Run stuffer','Edge rusher'],['Thumper','Coverage','Blitzer'],['Press','Zone'],['Ball hawk','Box safety'],['Big leg','Accurate']];
const ATTR=[['Arm power','Accuracy','Mobility','Decisions','Poise','Toughness'],['Speed','Power','Vision','Elusiveness','Hands','Ball security'],['Speed','Hands','Routes','Release','Jump ball','After catch'],['Hands','Routes','Run blocking','Pass blocking','Strength','Speed'],['Run blocking','Pass blocking','Strength','Footwork','Awareness','Stamina'],['Strength','Pass rush','Run defense','First step','Hands','Stamina'],['Tackling','Coverage','Blitzing','Speed','Awareness','Hit power'],['Man coverage','Zone coverage','Speed','Press','Ball skills','Tackling'],['Zone coverage','Ball skills','Tackling','Speed','Awareness','Hit power'],['Leg power','Accuracy','Clutch','Hang time','Consistency','Onside kicks']];
const ABON=[[[8,4,-14,0,2,0],[0,-4,14,-4,0,2],[-4,5,-8,8,5,0]],[[-7,12,2,-6,-5,5],[11,-9,0,7,-2,-3],[2,-7,0,4,13,0]],[[12,-3,-3,2,2,-5],[-9,8,6,0,7,-5],[2,2,6,0,-14,9]],[[-8,-8,12,8,5,-7],[8,8,-10,-7,-3,7]],[[11,-7,8,-5,0,0],[-7,11,0,5,2,-3],[2,0,-8,10,2,5]],[[10,-10,11,-7,2,0],[-7,12,-8,9,3,-2]],[[9,-10,-2,-5,0,11],[-3,12,-9,6,3,-7],[-2,-8,13,4,-4,2]],[[8,-8,2,11,0,-2],[-7,11,0,-8,6,2]],[[6,10,-6,4,3,-9],[-7,-7,10,-2,0,11]],[[12,-8,0,8,-6,0],[-10,11,3,-4,6,0]]];
const TRAIT=['Leader','Workhorse','Clutch','Loyal','Flashy','Hothead','Quiet pro','Injury-prone','Scholar','Homebody'];
const TRD=['Steadies the locker room, most of all as a captain','Develops faster every offseason','Lifts the offense in the fourth quarter','Hard to pull out of your program','Wants the camera and the money','Talented, and trouble finds him','Does his job, shrugs off bad news','Misses more time than most','Loves class as much as film','Wants family in the stands'];
const OSCH=[{n:'Air Raid',pass:.6,fit:[0,2,0,1,1]},{n:'Spread Option',pass:.4,fit:[1,1,2,0,2]},{n:'Pro Style',pass:.5,fit:[2,0,1,0,0]},{n:'West Coast',pass:.55,fit:[2,2,1,1,2]},{n:'Power Run',pass:.37,fit:[2,0,0,0,0]},{n:'RPO Spread',pass:.49,fit:[1,1,2,1,2]}];
const DSCH=[{n:'4-3 Attack',fit:[1,0,0,1]},{n:'3-4 Pressure',fit:[0,2,1,1]},{n:'4-2-5 Nickel',fit:[1,1,0,0]},{n:'3-3-5 Stack',fit:[0,1,1,0]}];
const PRI=['Playing time','Winning','Close to home','NIL money','Development','Academics','Campus life','National brand','Pro pipeline','Coach trust'];
const YR=['FR','SO','JR','SR'];
const BOWL="Lakefront Bowl,Mission Bowl,Gulf Breeze Bowl,Marshland Bowl,Pacific Coast Bowl,Bluebonnet Trail Bowl,Honky Tonk Bowl,Toaster Bowl,Border Bowl,High Desert Bowl,Queen City Bowl,Riverboat Bowl,Skyscraper Bowl,Harbor Bowl,Red River Port Bowl,Capital Bowl,Hangar Bowl,First Alarm Bowl,Iron City Bowl,Pirate Bay Bowl,Crescent City Bowl,Island Bowl,Turquoise Bowl,Palmetto Beach Bowl,Prairie Bowl,Good Doctor Bowl,Boardwalk Bowl,Spud Bowl,Cactus Trail Bowl,Motor City Bowl,Old Glory Bowl,Magnolia Bowl".split(',');
const FAC=[['st','Stadium','Home-field edge, ticket revenue and visit weekends'],['tr','Training center','Players develop faster'],['lk','Player lounge','Locker room mood and campus-life pitch'],['ac','Academic center','The academics pitch to recruits and transfers'],['rc','Recruiting office','More recruiting hours each week'],['md','Sports medicine','Fewer and shorter injuries']];
const SKILL=[['rec','Recruiting','More hours and stronger pitches'],['dev','Development','Bigger offseason growth'],['off','Offense','Your offense plays above its ratings'],['def','Defense','Your defense plays above its ratings'],['day','Game day','Fourth downs, halftime and close finishes'],['ceo','Program CEO','Bigger budgets, calmer boosters']];
const BACK=[['The Recruiter','You built classes nobody saw coming.',{rec:3,ceo:1}],['The Play Caller','Your offenses kept coordinators up at night.',{off:3,day:1}],['The Defensive Mind','Shutouts are your love language.',{def:3,day:1}],['The Developer','You turn three-stars into draft picks.',{dev:3,rec:1}],['The CEO','You run a program like a small city.',{ceo:3,rec:1}]];
if(typeof module!=='undefined')module.exports={};
// Words with numbers, for every file. plural(1,"catch") is "1 catch"; an(89) is "an 89", an("$8.0M") is "an $8.0M".
const plural = (n, w) =>
  n + " " + (+n === 1 ? w : /(ch|sh|s|x)$/.test(w) ? w + "es" : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + "ies" : w + "s");
const an = (x) => (/^\W*(8|1[18](?!\d)|(?!one\b)[aeio])/i.test(x) ? "an " : "a ") + x;
