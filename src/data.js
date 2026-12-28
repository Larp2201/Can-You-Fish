// Everything with a name, a price or something to say.
export const WATER_ANIMALS = {
  // body: how it moves on land. ONLY 'fish' flop. everything else crawls, scuttles or snaps.
  cod:        { name: 'Depressed Cod',          island: 0, price: 6,  pull: .35, body: 'fish', line: 'It sighed when you picked it up.' },
  clam:       { name: 'Clam With Dentures',     island: 0, price: 8,  pull: .25, body: 'snap', line: 'The teeth are not its own.' },
  mackerel:   { name: 'Divorced Mackerel',      island: 0, price: 10, pull: .45, body: 'fish', line: 'She kept the reef.' },
  shrimp:     { name: 'Business Shrimp',        island: 1, price: 16, pull: .35, body: 'scuttle', line: 'It has a meeting at three.' },
  crab:       { name: 'Tax Crab',               island: 1, price: 20, pull: .5,  body: 'scuttle', line: 'It takes twenty percent.' },
  eel:        { name: 'Landlord Eel',           island: 1, price: 24, pull: .55, body: 'fish', line: 'Your deposit is gone.' },
  catfish:    { name: 'Unpaid Catfish',         island: 2, price: 34, pull: .6,  body: 'fish', line: 'It works here for exposure.' },
  newt:       { name: 'Damp Newt',              island: 2, price: 38, pull: .5,  body: 'fish', line: 'Damper than you would like.' },
  puffer:     { name: 'Blood Pressure Puffer',  island: 2, price: 44, pull: .6,  body: 'fish', line: 'Do not mention the parking.' },
  flounder:   { name: 'Frostbitten Flounder',   island: 3, price: 58, pull: .6,  body: 'fish', line: 'Best before: 1997.' },
  squid:      { name: 'Squid With A Mortgage',  island: 3, price: 66, pull: .7,  body: 'crawl', line: 'Ten arms, no savings.' },
  angler:     { name: 'Night Shift Angler',     island: 3, price: 74, pull: .75, body: 'fish', line: 'Has not seen the sun since March.' },
  lobster:    { name: 'Pre-Boiled Lobster',     island: 4, price: 90, pull: .7,  body: 'scuttle', line: 'Convenient. Suspicious.' },
  octopus:    { name: 'Bald Octopus',           island: 4, price: 105, pull: .8, body: 'crawl', line: 'They are all bald. This one minds.' },
  hammerhead: { name: 'DIY Hammerhead',         island: 4, price: 130, pull: .9, body: 'fish', line: 'Has put up one shelf. Badly.' },
};
export const BOSSES = {
  bigkevin:     { name: 'BIG KEVIN',            island: 0, bait: 'sandwich', hp: 10, caps: 80,  body: 'fish', part: 'the steering wheel', line: 'He was somebody\'s cod once.' },
  crabraham:    { name: 'CRABRAHAM',            island: 1, bait: 'brain',    hp: 16, caps: 170, body: 'scuttle', part: 'the good wing', line: 'Father of many crabs. Bad father.' },
  moistsusan:   { name: 'MOIST SUSAN',          island: 2, bait: 'towel',    hp: 22, caps: 300, body: 'fish', part: 'one seatbelt', line: 'She will not be drying off.' },
  dentist:      { name: 'THE DENTIST',          island: 3, bait: 'toffee',   hp: 28, caps: 480, body: 'fish', part: 'the black box (it is orange)', line: 'You have not been flossing.' },
  auntiekraken: { name: 'AUNTIE KRAKEN',        island: 4, bait: 'birthday', hp: 36, caps: 800, body: 'crawl', part: 'the ignition key', line: 'You never call. You never write.' },
  grease:       { name: 'GREASE FRIGHTENING',   island: 1, bait: 'chipfat',  hp: 16, caps: 200, body: 'fish', side: true, reward: 'grease', line: 'It is electrifying. It is an eel.' },
  trolley:      { name: 'THE TROLLEY PROBLEM',  island: 2, bait: 'pound',    hp: 22, caps: 320, body: 'scuttle', side: true, reward: 'wheels', line: 'One wheel does not work. Guess which.' },
  clog:         { name: 'GRANDFATHER CLOG',     island: 4, bait: 'unblocker', hp: 32, caps: 700, body: 'fish', side: true, reward: 'tache', line: 'He has been down there since the war.' },
};
export const BAITS = {
  worm:      { name: 'A Worm',                     price: 0,   info: 'Free. Unlimited. Ashamed.' },
  sandwich:  { name: "Kevin's Ex-Wife's Sandwich", price: 25,  boss: 'bigkevin',     info: 'Crash Beach. Brings BIG KEVIN.' },
  brain:     { name: "Brian's Brain",              price: 0,   boss: 'crabraham',    info: 'Rust Bucket Bay. Brings CRABRAHAM. Still warm.' },
  towel:     { name: 'Dry Towel',                  price: 90,  boss: 'moistsusan',   info: 'Soggy Bottom. Brings MOIST SUSAN.' },
  toffee:    { name: 'One Hard Toffee',            price: 140, boss: 'dentist',      info: 'Freezer Burn. Brings THE DENTIST.' },
  birthday:  { name: 'Late Birthday Card',         price: 220, boss: 'auntiekraken', info: 'Mount Flush. Brings AUNTIE KRAKEN.' },
  chipfat:   { name: 'Old Chip Fat',               price: 60,  boss: 'grease',       info: 'SIDE BOSS. Rust Bucket Bay.' },
  pound:     { name: 'A Pound Coin',               price: 110, boss: 'trolley',      info: 'SIDE BOSS. Soggy Bottom.' },
  unblocker: { name: 'Drain Unblocker',            price: 260, boss: 'clog',         info: 'SIDE BOSS. Mount Flush.' },
};
export const UPGRADES = {
  line:  { name: 'Less Bad String',  prices: [30, 90, 200], info: 'Line takes longer to snap.' },
  motor: { name: 'Even More Motor',  prices: [40, 120, 260], info: 'Six percent faster each. Worth it.' },
  spud:  { name: 'Angrier Ammo', prices: [50, 140, 300], info: 'Everything hurts more. Even the bread.' },
};
export const REWARDS = {
  grease: { name: 'Greased Reel', info: 'You reel much faster.' },
  wheels: { name: 'Trolley Wheels', info: 'The boat has wheels now. It is faster. Do not ask.' },
  tache:  { name: "Grandfather's Moustache", info: 'Everything sells for half as much again.' },
};
export const ISLANDS = [
  { name: 'Crash Beach',     sub: 'Population: you, sadly',         x: 0,    z: 0,    r: 25, npc: ['fumes', 'bigpig'] },
  { name: 'Rust Bucket Bay', sub: 'Tetanus included',               x: 480,  z: -160,  r: 24, npc: ['gary', 'brian'] },
  { name: 'Soggy Bottom',    sub: 'It is not mud',                  x: 190,  z: -590, r: 25, npc: ['pam'] },
  { name: 'Freezer Burn',    sub: 'Smells of peas',                 x: -400, z: -480, r: 24, npc: ['keith'] },
  { name: 'Mount Flush',     sub: 'Please jiggle the handle',       x: -525, z: 145,  r: 27, npc: [] },
];
export const PEOPLE = {
  fumes: 'UNCLE FUMES', deborah: 'DEBORAH', gary: 'GARY', pam: 'COUNCILLOR PAM', keith: 'KEITH', bigpig: 'BIG PIGE', brian: 'BRIAN', krunken: 'THE KRUNKEN',
};
export const INTRO = [
  ['You were kidnapped in Chajakenaionmenklanistan.\nNobody has told you why.'],
  ['The plane out was flown by a man called Uncle Fumes.\nHe is not your uncle.'],
  ['He said, "Trust me, I have hit this lighthouse before."'],
];
// Quest n shows until its goal is met. talk: who gives it. say: what they say when it starts.
export const QUESTS = [
  { id: 'wake',    title: 'Talk to Uncle Fumes',            hint: 'He is the one grinning at you.', goal: { talk: 'fumes' } },
  { id: 'first',   title: 'Catch literally anything',       hint: 'Grab the rod out of the sand. Cast, wait, yank, reel. Then hit it until it stops moving.', goal: { catch: 1 } },
  { id: 'sell',    title: 'Sell it to Deborah',             hint: 'The shop with the tin roof. Everything on the tables is for sale: pick it up and it is yours.', goal: { sell: 1 } },
  { id: 'pig',     title: 'Meet Big Pige',                   hint: 'It is short for pigeon. Do not bring it up.', goal: { talk: 'bigpig' } },
  { id: 'kevin',   title: 'Beat BIG KEVIN',                 hint: "Menu: put the Sandwich on your hook. Then slap him. Or buy a baguette.", goal: { boss: 'bigkevin' }, give: { sandwich: 1 } },
  { id: 'crab',    title: 'Beat CRABRAHAM',                 hint: 'Boat to Rust Bucket Bay. Speak to Gary about the bait.', goal: { boss: 'crabraham' } },
  { id: 'susan',   title: 'Beat MOIST SUSAN',               hint: 'Boat to Soggy Bottom. Buy a Dry Towel off the table there.', goal: { boss: 'moistsusan' } },
  { id: 'dentist', title: 'Beat THE DENTIST',               hint: 'Boat to Freezer Burn. Buy One Hard Toffee off the table there.', goal: { boss: 'dentist' } },
  { id: 'kraken',  title: 'Beat AUNTIE KRAKEN',             hint: 'Mount Flush. Buy a Late Birthday Card off the table there.', goal: { boss: 'auntiekraken' } },
  { id: 'home',    title: 'Take the plane bits to Fumes',   hint: 'You can finally leave.', goal: { talk: 'fumes' } },
];
// talk[npc][quest id or 'any'] -> lines
export const TALK = {
  fumes: {
    wake: ["Oh good, you're awake. Or you're twitching. Either way, morning!", 'So, small issue. The plane is in the lighthouse. And it is on fire. It has been on fire for a while.', 'I need you to fish. I pay in bottle caps. Bottle caps are money here. I decided that.', 'Here is a rod. Swing it, wait for a nibble, then yank it like it owes you money.'],
    first: ['Water is the wet bit. Fish are in the wet bit.'],
    sell: ['Lovely. Horrible. Take it to Deborah before it learns your name.'],
    pig: ['Go and see Big Pige. He knows things. Mostly about chips.'],
    kevin: ['Big Kevin ate our steering wheel. Use the sandwich. His ex wife made it. He cannot resist.'],
    crab: ['One wheel down! A crab called Crabraham has the good wing. He is on Rust Bucket Bay.'],
    susan: ['Moist Susan has a seatbelt. Just the one. We will share.'],
    dentist: ['The Dentist has the black box. It is orange. Do not get me started.'],
    kraken: ['Auntie Kraken swallowed the ignition key. She is on Mount Flush. Yes, that is a toilet.'],
    home: ["You got everything! We can go home!", 'Bad news. The plane is still on fire.', 'Good news. There is a ferry. There has always been a ferry. It goes every twenty minutes.', 'I just really like it here with you.'],
    any: ['The ferry? What ferry? Go and fish.'],
  },
  bigpig: { any: ['Waddup, ma brudder.', "It's one chip. I'm making it last."] , again: ["Still the same chip."] },
  deborah: { any: ['Hello my love. No refunds, no returns, no eye contact.'] },
  gary: { crab: ['I am the lifeguard. Nobody has lived.', 'Crabraham only eats brains. Good news. See him? Big hat? That is Brian.', 'Take his hat off. Then put your middle finger right in his ear. All the way. Trust me, I am a lifeguard.'], any: ['No running. No swimming. If you need another brain, Brian grows them back.'] },
  brian: { any: ['Hello friend! Do you like my hat? Please do not touch my hat.'], nohat: ['Oh. You have seen the ear.', 'Please do not put anything in the ear.'] },
  pam: { susan: ['Welcome to Soggy Bottom. As your councillor, I have done nothing.', 'Moist Susan hates being dry. Dangle a towel at her. That is official policy.'], any: ['Your complaint about the smell has been framed.'] },
  keith: { dentist: ['I came here to get frozen peas. That was nineteen eighty six.', 'The Dentist goes mad for toffee. It is how he drums up business.'], any: ['Have you seen any peas?'] },
};
export const MAIN = ['bigkevin', 'crabraham', 'moistsusan', 'dentist', 'auntiekraken'];
export const KRUNKEN = { hello: ['I AM THE KRUNKEN. FEAR ME.'], miss: ['Hold still.', 'That was a warning one.', 'The sun was in my eye.', 'I meant to do that.', 'Your boat is moving. Unfair.', 'I am better at this at home.', 'It is these arms. They are new.'], bye: ['Right. I have a thing at four.'], ow: ['OW. That one HIT. How do you do that?'] };
// from: first island that sells it. only: sold nowhere else.
export const WEAPONS = {
  baguette: { name: 'Stale Baguette',   price: 20,  from: 0, kind: 'melee', dmg: 2,  info: 'Three weeks old. Could stop a car.' },
  plunger:  { name: 'Used Plunger',     price: 45,  from: 0, only: true, kind: 'melee', dmg: 3, info: 'ONLY HERE. Used. So, so used.' },
  pistol:   { name: 'Potato Pistol',    price: 60,  from: 1, kind: 'gun', dmg: 1.2, cd: .38, speed: 24, n: 1, spread: .008, shot: 'spud', info: 'Fires one potato, politely.' },
  smg:      { name: 'Pea SMG',          price: 130, from: 1, kind: 'gun', dmg: .45, cd: .085, auto: true, speed: 27, n: 1, spread: .035, shot: 'pea', info: 'Hold the trigger. Eat your greens.' },
  spoon:    { name: 'Rusty Spoon',      price: 90,  from: 1, only: true, kind: 'melee', dmg: 4.5, info: 'ONLY HERE. Get a jab first.' },
  toaster:  { name: 'Toaster Cannon',   price: 160, from: 1, only: true, kind: 'gun', dmg: 2.2, cd: .95, speed: 19, n: 2, spread: .03, shot: 'toast', info: 'ONLY HERE. Two slices. No warning.' },
  hose:     { name: 'Bog Hose',         price: 240, from: 2, only: true, kind: 'gun', dmg: .3, cd: .05, auto: true, speed: 15, n: 1, spread: .05, shot: 'bog', push: 1, info: 'ONLY HERE. It is not water.' },
  freezer:  { name: 'Freezer Shotgun',  price: 380, from: 3, only: true, kind: 'gun', dmg: 1.1, cd: .95, speed: 25, n: 8, spread: .075, shot: 'fishfinger', info: 'ONLY HERE. Eight fish fingers at once.' },
  bazooka:  { name: 'Haddock Bazooka',  price: 650, from: 4, only: true, kind: 'gun', dmg: 13, cd: 2.1, speed: 17, n: 1, spread: .004, shot: 'haddock', boom: 1, info: 'ONLY HERE. The haddock knew the risks.' },
};
export const MODS = {
  laser: { name: 'Laser Sight', price: 80,  from: 1, info: 'Red dot on every gun. Do not lick.' },
  scope: { name: 'Scope',       price: 180, from: 3, info: 'Hold the gun up to your eye.' },
};
export const STUFF = {
  radar:    { name: 'The Radar',               price: 35,  from: 0, info: 'On your wrist. Beeps at animals.' },
  bread:    { name: 'Pigeon Bread',            price: 15,  from: 0, info: 'ONLY HERE. They ALL come down.', only: true, use: true },
  disco:    { name: 'Disco Boat',              price: 120, from: 1, info: 'Lights. No reason.' },
  rock:     { name: 'Emotional Support Rock',  price: 100, from: 2, info: 'ONLY HERE. Sits in the boat. Believes in you.', only: true },
  bighead:  { name: 'Head Pills',              price: 150, from: 3, info: 'ONLY HERE. Bigger heads. Not yours.', only: true, use: true },
  sombrero: { name: "Brian's Spare Hat",       price: 200, from: 4, info: 'ONLY HERE. You wear it. It is enormous.', only: true },
};
export const sells = (item, island) => !!item && (item.only ? item.from === island : item.from <= island);
