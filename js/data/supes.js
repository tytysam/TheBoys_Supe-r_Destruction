// =======================================================================================
//  THE SUPES
//  --> The Seven is the most popular and powerful American Superhero team, owned and
//  managed by Vought International. They consist of seven superheroes; while The Seven
//  oftentimes use their powers to stop "crimes", their principal pursuit is typically fame
//  and glory.
// =======================================================================================
//
//  Vought Tower ==> Floor 1 = Translucent | 2 = The Deep | 3 = A-Train | 4 = Starlight |
//                   5 = Black Noir | 6 = Lamplighter | 7 = Homelander
//
//  A run climbs the floors in order. HP/SP carry over between fights, with a rest stop
//  in between (see BALANCE). Tune numbers with `npm run simulate`.
//
//  Supe fields:
//    background  { image, filter }: the battlefield art + a CSS filter to recolor it
//    music       battle track for this floor
//    portrait    shown on the floor's intro card
//    intro       { taunt, reaction }: the intro card's two lines. Draft lines: edit freely!
//    hint        the nudge shown on the INTEL row when the player turns HINTS on. Edit freely!
//    armor       damage multiplier on everything The Boys throw at him (1 = normal)
//    armorNote   shown the first time armor soaks a hit
//    armorHint   shown the second time, unless Hughie has already found something
//    intel       what Hughie's Tactical Nous reveals, one stage per successful scout.
//                `text` = the dialog line, `summary` = the short line on the INTEL row
//    weaknesses  special outcomes when a Boy uses `moveId` against this Supe.
//                `intel` = how many scouts are needed first (0 = always works)
//                `moveIds` = several moves that share one weakness
//                `effect`:
//                  "instantWin"  the fight ends on the spot
//                  "damage"      a big fixed hit (`damage`, armor ignored)
//                  "multiplier"  the move works as normal × `multiplier` (`text` shows once)
//                  "recruit"     the fight ends and `recruit` (an ally id) joins The Boys
//    stunChance  how likely Frenchie's Knockout Gas is to work (default in BALANCE)
//    actsFirst   the Supe moves at the START of every round, before The Boys
//    meter       { label, start, perDose, max, burstText }: a gauge that "dose" moves
//                fill; when it's full, the Supe goes down (A-Train's heart)
//    moves       enemy AI. `weight` = how likely it is to be picked
//                kind: attack (one random target) | attackAll | heal
//                      | execute (whoever it hits is KO'd outright)
//                      | dose (heal `power`, +`powerBonus` to attacks, fill the meter;
//                        `text.hitLate` replaces `text.hit` from dose number `lateFrom`)
// =======================================================================================

export const SUPES = [
  ///////////////////////////////////////////////////////////////////////////////////////
  // Translucent, The Seven's invisible supermember.
  // Bulletproof and pervy, how do The Boys stand a chance?
  // Temperament: Egotistical, Predatory, Self-Involved | light attack, then heavy, then heal
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "translucent",
    hint: "Bullets bounce right off him... But maybe there's a soft spot.",
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "none" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/translucent_profile.png",
    intro: {
      taunt: "You can't hit what you can't see, boys.",
      reaction: "BUTCHER: Then we'll just have to get creative, won't we?",
    },
    floor: 1,
    ready: true,
    name: "Translucent",
    hp: 1100,
    armor: 0.5,
    armorNote:
      "Translucent's carbon skin soaked up the hit...",
    armorHint:
      "It seems like bullets and blades barely scratch him. Maybe Hughie can find a soft spot?",
    sprite: "assets/char-full-figure/translucent_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nTurns out that Translucent is like a turtle: hard shell, but his insides are still soft... Get creative.",
        summary: "Hard shell, soft insides. Get creative...",
      },
    ],
    weaknesses: [
      {
        moveId: "improvisedExplosives",
        intel: 1,
        effect: "instantWin",
        text: "Frenchie did you just... shove a bomb... up in-.. inside of him?..\n\nF*ck me, mate... That's bloody brilliant.",
      },
    ],
    moves: [
      {
        id: "shadowStrike",
        name: "Shadow Strike",
        weight: 39,
        kind: "attack",
        power: 230,
        accuracy: 0.9,
        text: {
          hit: "Translucent attacked from the shadows!\n{target} took {amount} damage!",
          miss: "Translucent's attack missed!",
        },
      },
      {
        id: "invisibleLurker",
        name: "Invisible Lurker",
        weight: 36,
        kind: "attack",
        power: 340,
        accuracy: 0.8,
        text: {
          hit: "Translucent struck from nowhere! It's like he's Sue Storm or something...\n{target} took {amount} damage!",
          miss: "Translucent's attack missed!",
        },
      },
      {
        id: "carbonRealignment",
        name: "Carbon Realignment",
        weight: 25,
        kind: "heal",
        power: 120,
        accuracy: 0.75,
        text: {
          hit: "Translucent healed himself by {amount}...\nThat bloody' Carbon Realignment, mate...",
          full: "Translucent fully restored his health!",
          miss: "Phew, Translucent failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // The Deep (real name: Kevin Moskowitz | other alias: Lord of the Seven Seas)
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "theDeep",
    hint: "He's a long way from the ocean. Hughie might have thoughts.",
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "sepia(1) hue-rotate(175deg) saturate(3) brightness(0.75)" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/the-deep_profile.png",
    intro: {
      taunt: "Do you know who I am? Lord of the Seven Seas! Bow before me!",
      reaction: "BUTCHER: We're on the second floor of an office building, you muppet.",
    },
    floor: 2,
    ready: true,
    name: "The Deep",
    hp: 2650,
    armor: 1,
    sprite: "assets/char-full-figure/the-deep_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nWe're not even near the ocean — just shoot him!",
        summary: "Nowhere near the ocean. Just shoot him!",
      },
    ],
    weaknesses: [
      {
        moveIds: ["tacticalStrike", "giftedMarksman", "gunRunner"],
        intel: 1,
        effect: "multiplier",
        multiplier: 2,
        text: "He's literally a fish out of water, mate. Every bullet's doing double the damage on The Deep now!",
      },
    ],
    moves: [
      {
        id: "aquaticTelepathy",
        name: "Aquatic Telepathy",
        weight: 35,
        kind: "attackAll",
        power: 105,
        accuracy: 0.85,
        text: {
          hit: "The Deep sicced piranhas on everyone! The whole team took {amount} damage!",
          miss: "The Deep's fishy friends didn't show up this time.",
        },
      },
      {
        id: "sharkStrength",
        name: "Strength of a Shark",
        weight: 45,
        kind: "attack",
        power: 300,
        accuracy: 0.8,
        text: {
          hit: "Body of man, spirit of shark. {target} took {amount} damage!",
          miss: "The Deep's attack missed!",
        },
      },
      {
        id: "secondSkin",
        name: "Second Skin",
        weight: 20,
        kind: "heal",
        power: 250,
        accuracy: 0.75,
        text: {
          hit: "The Deep's regenerative skin restored {amount} HP.",
          full: "The Deep fully restored his health!",
          miss: "The Deep failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // A-Train. He killed Hughie Campbell's girlfriend, Robin. He ran through her.
  // A-Train acts first every round, and each dose of Compound-V raises his heart rate;
  // four doses and his heart gives out.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "aTrain",
    hint: "Keep an eye on his heart rate. Maybe we can wear him out...",
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "sepia(1) hue-rotate(220deg) saturate(2.5) brightness(0.8)" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/a-train_profile.png",
    intro: {
      taunt: "Blink and you'll miss me. Actually... you'll miss me either way.",
      reaction: "HUGHIE: ...This one's personal.",
    },
    floor: 3,
    ready: true,
    name: "A-Train",
    hp: 2650,
    armor: 1,
    actsFirst: true,
    meter: {
      label: "BPM",
      start: 90,
      perDose: 45,
      max: 270,
      burstText: "A-Train clutched his chest... His heart couldn't handle another hit of Compound-V.\n\nA-Train is down!",
    },
    sprite: "assets/char-full-figure/a-train_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nCompound-V is making him impossibly strong... but how much will his heart be able to take?",
        summary: "Every dose of V pushes his heart closer to the brink. Hold on!",
      },
    ],
    weaknesses: [],
    moves: [
      {
        id: "speedOfLight",
        name: "Speed of Light",
        weight: 50,
        kind: "attack",
        power: 250,
        accuracy: 0.85,
        text: {
          hit: "A-Train is impossibly fast. {target} took {amount} damage!",
          miss: "A-Train's attack barely missed!",
        },
      },
      {
        id: "fastestManAlive",
        name: "Fastest Man Alive",
        weight: 30,
        kind: "attackAll",
        power: 105,
        accuracy: 0.8,
        text: {
          hit: "A-Train bounced between The Boys like a pinball! Everyone took {amount} damage!",
          miss: "A-Train tripped over his own feet!",
        },
      },
      {
        id: "compoundV",
        name: "Injecting V",
        weight: 20,
        kind: "dose",
        power: 100,
        powerBonus: 35,
        lateFrom: 3,
        accuracy: 1,
        text: {
          hit: "A-Train shot up Compound-V and recovered {amount} HP. His attacks hit even harder...\nHis heart is now pounding at {value} BPM...",
          hitLate: "A-Train shot up more V and recovered {amount} HP. His attacks hit even harder...\nHis heart is now racing at {value} BPM...",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // "The Defender of Des Moines", Starlight. (real name: Annie January)
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "starlight",
    hint: "She doesn't seem to want this fight. Find out why.",
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "sepia(1) hue-rotate(10deg) saturate(1.6) brightness(1.1)" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/starlight_profile.png",
    intro: {
      taunt: "I don't want to fight you. Please don't make me.",
      reaction: "M.M.: She's not like the rest of them. Maybe we can reason with her?",
    },
    floor: 4,
    ready: true,
    name: "Starlight",
    hp: 2850,
    armor: 1,
    sprite: "assets/char-full-figure/starlight_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nStarlight seems to have a soft-spot for Hughie... Maybe we should let him lean into his sensitive personality?",
        summary: "A soft-spot for Hughie...",
      },
    ],
    weaknesses: [
      {
        moveId: "letsTalk",
        intel: 1,
        effect: "recruit",
        recruit: "starlight",
        joinText: "Starlight lowered her hands. \"Okay, okay... I'm in. Let's go get Homelander.\"\n\nSTARLIGHT JOINED THE BOYS!",
        text: 'Annie! Listen to me: You\'re not like the rest of The Seven! I know you\'re only in The Seven to try to make the world better.. We can help! Please, help us stop Homelander!',
      },
    ],
    moves: [
      {
        id: "energyProjection",
        name: "Energy Projection",
        weight: 45,
        kind: "attack",
        power: 265,
        accuracy: 0.85,
        text: {
          hit: "She just shot energy blasts from her hands like Iron-man. Yikes. {target} took {amount} damage!",
          miss: "Starlight's shot went wide!",
        },
      },
      {
        id: "energyBlast",
        name: "Energy Blast",
        weight: 30,
        kind: "attackAll",
        power: 130,
        accuracy: 0.8,
        text: {
          hit: 'Starlight\'s eyes glow... She unleashed an electrical blast! Everyone took {amount} damage!',
          miss: "Starlight's blast fizzled!",
        },
      },
      {
        id: "harnessElectricity",
        name: "Harness Electricity",
        weight: 25,
        kind: "heal",
        power: 235,
        accuracy: 0.8,
        text: {
          hit: "Starlight drew power from the lights and restored {amount} HP.",
          full: "Starlight fully restored her health!",
          miss: "The lights flickered... but Starlight failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Black Noir — The Seven's silent, stealthy, superpowered ninja.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "blackNoir",
    hint: "Word is he has allergies...",
    stunChance: 0.45,
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "grayscale(1) brightness(0.45) contrast(1.2)" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/black-noir_profile.png",
    intro: {
      taunt: "......",
      reaction: "FRENCHIE: He never says a word. It is very unsettling, non?",
    },
    floor: 5,
    ready: true,
    name: "Black Noir",
    hp: 3000,
    armor: 1,
    sprite: "assets/char-full-figure/black-noir_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nRumor has it that Black Noir has a peanut allergy... Just make sure you take his Epi-Pen.",
        summary: "Peanut allergy.",
      },
    ],
    weaknesses: [
      {
        moveId: "spontaneousInventor",
        intel: 1,
        effect: "damage",
        damage: 500,
        text: "Frenchie! Was that a... PB&J? You just threw a PB&J?\n*Surprisingly effective!* Black Noir took {amount} damage!\nGuess that nut allergy was serious...",
      },
    ],
    moves: [
      {
        id: "throwDaggers",
        name: "Throw Daggers",
        weight: 35,
        kind: "attackAll",
        power: 90,
        accuracy: 0.85,
        text: {
          hit: "Black Noir threw a fan of daggers! Everyone took {amount} damage!",
          miss: "Black Noir's daggers missed the target this time.",
        },
      },
      {
        id: "silentAssassin",
        name: "Silent Assassin",
        weight: 45,
        kind: "attack",
        power: 305,
        accuracy: 0.75,
        text: {
          hit: "Black Noir disappeared into the shadows… and reappeared behind {target}! {amount} damage!",
          miss: "Black Noir's strike missed!",
        },
      },
      {
        id: "regenerativeHealing",
        name: "Regenerative Healing",
        weight: 20,
        kind: "heal",
        power: 300,
        accuracy: 0.8,
        text: {
          hit: "Black Noir's wounds closed before your eyes. +{amount} HP.",
          full: "Black Noir fully restored his health!",
          miss: "Black Noir failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Lamplighter. He just wants to make his dad proud...
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "lamplighter",
    hint: "Hughie suspects a very ironic weakness.",
    background: { image: "assets/backgrounds/battle-background-2.png", filter: "sepia(1) hue-rotate(-40deg) saturate(3.5) brightness(0.75)" },
    music: "assets/audio/Common Fight.ogg",
    portrait: "assets/char-profile/lamplighter_profile.png",
    intro: {
      taunt: "I've burned through tougher crews than you. Ask around.",
      reaction: "FRENCHIE: A man who plays with fire... I have just the thing.",
    },
    floor: 6,
    ready: true,
    name: "Lamplighter",
    hp: 2400,
    armor: 1,
    sprite: "assets/char-full-figure/lamplighter_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nIn the ultimate irony, Lamplighter's biggest weakness is fire...\nFrenchie might have an idea or two...",
        summary: "Weak to fire. Frenchie might have an idea...",
      },
    ],
    weaknesses: [
      {
        moveId: "spontaneousInventor",
        intel: 1,
        effect: "damage",
        damage: 500,
        text: "Bonjour, mon amie.. Let us see how much you truly like fire...\n*Frenchie's molotov cocktail was surprisingly effective!* Lamplighter took {amount} damage!",
      },
    ],
    moves: [
      {
        id: "pyrokinesis",
        name: "Pyrokinesis",
        weight: 45,
        kind: "attack",
        power: 255,
        accuracy: 0.85,
        text: {
          hit: "Lamplighter's flames could melt steel plates. {target} took {amount} damage!",
          miss: "Lamplighter's fireball missed!",
        },
      },
      {
        id: "burnedAlive",
        name: "Burned Alive",
        weight: 25,
        kind: "attack",
        power: 440,
        accuracy: 0.6,
        text: {
          hit: "{target} was engulfed in flame! {amount} damage!",
          miss: "Lamplighter's inferno went wide!",
        },
      },
      {
        id: "fireStorm",
        name: "Fire Storm",
        weight: 30,
        kind: "attackAll",
        power: 140,
        accuracy: 0.8,
        text: {
          hit: "His staff spews a sea of flame. Everyone takes {amount} damage!",
          miss: "The fire storm sputtered out!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Homelander, Vought's prized-possession.
  // "You see, companies, they come and go. But talent... talent is forever."
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "homelander",
    hint: "Hughie will need to dig more than once on this one.",
    stunChance: 0.3,
    background: { image: "assets/backgrounds/battle-background-1.png", filter: "none" },
    music: "assets/audio/Never Surrender.ogg",
    portrait: "assets/char-profile/homelander_profile.png",
    intro: {
      taunt: "You climbed all this way just to lose to me? That's adorable.",
      reaction: "BUTCHER: Been waiting a long time for this, you smug b*stard.",
    },
    floor: 7,
    ready: true,
    name: "Homelander",
    hp: 3200,
    armor: 1,
    sprite: "assets/char-full-figure/homelander_full-figure.png",
    intel: [
      {
        text: "Does this guy even have any weaknesses?\nI mean, we DO know that he can't see through zinc.\nWho knows if that's helpful...",
        summary: "Can't see through zinc...",
      },
      {
        text: "Okay, this is promising...\nButcher's CIA contact mentioned something to him about sonic-sensitivity?\nThat's all we've got.",
        summary: "Zinc. Sonic-sensitivity?",
      },
      {
        text: "FRENCHIE'S GOT IT!\n*THE* WEAPON.\nGO SEE WHAT HE'S INVENTED!!",
        summary: "FRENCHIE HAS THE WEAPON!",
      },
    ],
    weaknesses: [
      {
        moveId: "spontaneousInventor",
        intel: 3,
        effect: "damage",
        damage: 1500,
        text: "Salut. Let's see how much targeted sonic-energy your ears can take...\n*Surprisingly effective!* Homelander took {amount} damage from Frenchie's sonic emitter!",
      },
    ],
    moves: [
      {
        id: "bruteForce",
        name: "Brute Force",
        weight: 50,
        kind: "attack",
        power: 260,
        accuracy: 0.85,
        text: {
          hit: "Homelander doesn't know how to process his emotions and lashes-out (with a fist). {target} took {amount} damage!",
          miss: "Homelander's punch missed!",
        },
      },
      {
        id: "invulnerability",
        name: "Invulnerability",
        weight: 25,
        kind: "heal",
        power: 500,
        accuracy: 0.8,
        text: {
          hit: "Is he a god? How does his hair always stay so perfect? +{amount} HP.",
          full: "Homelander is back to perfect. Of course he is.",
          miss: "Even Homelander has off days. He failed to heal!",
        },
      },
      {
        id: "heatVision",
        name: "Heat Vision",
        weight: 20,
        kind: "execute",
        power: 0,
        accuracy: 0.3,
        text: {
          hit: "'The righteous shall rejoice when he seeth the vengeance!'\n{target} took the full blast of Heat Vision and is OUT!",
          miss: "Homelander's heat vision scorched the wall behind you!",
        },
      },
    ],
  },
];

export const getSupe = (id) => SUPES.find((s) => s.id === id);
