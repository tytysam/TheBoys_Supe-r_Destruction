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
//  Only floors marked `ready: true` are playable. The rest are stubs built from the
//  original move notes: give them real numbers + a playtest and flip `ready`.
//
//  Supe fields:
//    armor       damage multiplier on everything The Boys throw at him (1 = normal)
//    armorNote   shown the first time armor soaks a hit
//    intel       what Hughie's Tactical Nous reveals, one stage per successful scout.
//                `text` = the dialog line, `summary` = the short line on the INTEL panel
//    weaknesses  special outcomes when a Boy uses `moveId` against this Supe.
//                `intel` = how many scouts are needed first (0 = always works)
//                `effect` = "instantWin" or "damage" (with `damage`, armor ignored)
//    moves       enemy AI. `weight` = how likely it is to be picked
//                kind: attack (one random living Boy) | attackAll | heal
// =======================================================================================

export const SUPES = [
  ///////////////////////////////////////////////////////////////////////////////////////
  // Translucent, The Seven's invisible supermember.
  // Bulletproof and pervy, how do The Boys stand a chance?
  // Temperament: Egotistical, Predatory, Self-Involved | light attack, then heavy, then heal
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "translucent",
    floor: 1,
    ready: true,
    name: "Translucent",
    hp: 1000,
    armor: 0.5,
    armorNote:
      "Translucent's carbon skin soaked up half of it... Bullets and blades barely scratch him. Maybe Hughie can find a soft spot?",
    sprite: "assets/char-full-figure/translucent_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nTranslucent is like a turtle: hard exterior, but his insides are still soft... Get creative.",
        summary: "Hard shell, soft insides. Get creative...",
      },
    ],
    weaknesses: [
      {
        moveId: "improvisedExplosives",
        intel: 1,
        effect: "instantWin",
        text: "Frenchie did you just... put a bomb... in-.. inside of him?..\n\nF*ck me, mate... That's bloody brilliant.",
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
          hit: "Translucent struck from the shadows!\n{target} took {amount} damage!",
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
          hit: "Translucent attacked from nowhere! It's like he's Sue Storm or something...\n{target} took {amount} damage!",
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
          hit: "Translucent successfully restored his health by {amount}...\nThat bloody' Carbon Realignment, mate...",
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
    floor: 2,
    ready: false,
    name: "The Deep",
    hp: 1000,
    armor: 1,
    sprite: "assets/char-full-figure/the-deep_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nWe're not even near the ocean — just shoot him!",
        summary: "Nowhere near the ocean. Just shoot him!",
      },
    ],
    weaknesses: [],
    moves: [
      {
        id: "aquaticTelepathy",
        name: "Aquatic Telepathy",
        weight: 35,
        kind: "attackAll",
        power: 30,
        accuracy: 0.85,
        text: {
          hit: "Did he just summon piranhas..? The whole team took {amount} damage!",
          miss: "The Deep's fishy friends didn't show up.",
        },
      },
      {
        id: "sharkStrength",
        name: "Strength of a Shark",
        weight: 45,
        kind: "attack",
        power: 95,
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
          hit: "The Deep's regenerative skin restored {amount} HP. Just don't touch his gills.",
          full: "The Deep fully restored his health!",
          miss: "The Deep failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // A-Train. He killed Hughie Campbell's girlfriend, Robin. He ran through her.
  // TODO when built: A-Train acts first every round, and Compound-V raises his heartbeat;
  // three doses and his heart gives out.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "aTrain",
    floor: 3,
    ready: false,
    name: "A-Train",
    hp: 1200,
    armor: 1,
    sprite: "assets/char-full-figure/a-train_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nCompound-V is making him impossibly strong... but how much will his heart be able to take?",
        summary: "How much more V can his heart take?",
      },
    ],
    weaknesses: [],
    moves: [
      {
        id: "speedOfLight",
        name: "Speed of Light",
        weight: 50,
        kind: "attack",
        power: 150,
        accuracy: 0.85,
        text: {
          hit: "A-Train is fast. {target} took {amount} damage!",
          miss: "A-Train's attack missed!",
        },
      },
      {
        id: "fastestManAlive",
        name: "Fastest Man Alive",
        weight: 30,
        kind: "attackAll",
        power: 60,
        accuracy: 0.8,
        text: {
          hit: "A-Train bounced around The Boys like a pinball! Everyone took {amount} damage!",
          miss: "A-Train tripped over his own feet!",
        },
      },
      {
        id: "compoundV",
        name: "Compound-V",
        weight: 20,
        kind: "heal",
        power: 150,
        accuracy: 1,
        text: {
          hit: "A-Train shot up Compound-V and recovered {amount} HP. His heart is pounding...",
          full: "A-Train shot up Compound-V. His heart is pounding...",
          miss: "",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // "The Defender of Des Moines", Starlight. (real name: Annie January)
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "starlight",
    floor: 4,
    ready: false,
    name: "Starlight",
    hp: 1250,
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
        intel: 0,
        effect: "instantWin",
        text: 'Annie! Listen to me: You\'re not like the rest of The Seven! Since when did "hopeful" and "naive" become the same thing? I know you are in this business to try to save the world.. We can help! Help us stop Homelander!',
      },
    ],
    moves: [
      {
        id: "energyProjection",
        name: "Energy Projection",
        weight: 45,
        kind: "attack",
        power: 120,
        accuracy: 0.85,
        text: {
          hit: "Iron-man-like energy blasts from the hands. Yikes. {target} took {amount} damage!",
          miss: "Starlight's blast went wide!",
        },
      },
      {
        id: "energyBlast",
        name: "Energy Blast",
        weight: 30,
        kind: "attackAll",
        power: 70,
        accuracy: 0.8,
        text: {
          hit: '"Electricity goes in, blast comes out." Everyone took {amount} damage!',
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
          miss: "The lights flickered... Starlight failed to heal!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Black Noir — The Seven's silent, stealthy, superpowered ninja.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "blackNoir",
    floor: 5,
    ready: false,
    name: "Black Noir",
    hp: 2000,
    armor: 1,
    sprite: "assets/char-full-figure/black-noir_full-figure.png",
    intel: [
      {
        text: "Hughie searched for a weakness...\n\nRumor has it that Black Noir has a peanut allergy... Just make sure you take his Epi-Pen.",
        summary: "Peanut allergy. Take his Epi-Pen.",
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
        power: 60,
        accuracy: 0.85,
        text: {
          hit: "Black Noir threw a fan of daggers! Everyone took {amount} damage!",
          miss: "Black Noir's daggers clattered harmlessly.",
        },
      },
      {
        id: "silentAssassin",
        name: "Silent Assassin",
        weight: 45,
        kind: "attack",
        power: 200,
        accuracy: 0.75,
        text: {
          hit: "Black Noir disappeared into the shadows… and appeared behind {target}! {amount} damage!",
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
    floor: 6,
    ready: false,
    name: "Lamplighter",
    hp: 800,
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
        text: "Bonjour, mon amie.. Let us see how much you truly like fire...\n*Surprisingly effective!* Lamplighter took {amount} damage from Frenchie's molotov cocktail!",
      },
    ],
    moves: [
      {
        id: "pyrokinesis",
        name: "Pyrokinesis",
        weight: 45,
        kind: "attack",
        power: 125,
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
        power: 250,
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
        power: 80,
        accuracy: 0.8,
        text: {
          hit: "His staff provides limitless flame. Everyone took {amount} damage!",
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
    floor: 7,
    ready: false,
    name: "Homelander",
    hp: 2000,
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
        power: 250,
        accuracy: 0.85,
        text: {
          hit: "Homelander doesn't know how to process his emotions. {target} took {amount} damage!",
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
        weight: 25,
        kind: "attack",
        power: 750,
        accuracy: 0.35,
        text: {
          hit: "'The righteous shall rejoice when he sees the vengeance!'\n{target} took {amount} damage!",
          miss: "Homelander's heat vision scorched the wall behind you!",
        },
      },
    ],
  },
];

export const getSupe = (id) => SUPES.find((s) => s.id === id);
