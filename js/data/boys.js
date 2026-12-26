// =======================================================================================
//  THE BOYS
//  --> The Boys are vigilantes. A CIA black-ops team, their job is to police, monitor and
//  potentially stop the Seven, a group of vain, inglorious superheroes. Founded by Billy
//  Butcher, The Boys are out to expose the corruption they believe the Seven represent.
//  Although they may not have superpowers, they do have a lot of blue-collar grit and a
//  willingness to fight dirty.
// =======================================================================================
//
//  Each character is pure data. The battle engine (js/engine/battle.js) reads these.
//
//  Move fields:
//    id      unique id (Supes reference these in their `weaknesses`)
//    name    shown on the action button
//    cost    SP spent on every attempt, hit or miss
//    kind    attack | heal | healAll | revive | scout | talk | invent, plus the tactical moves:
//            expose  the Supe takes +`amount` damage for `rounds` rounds (Case File)
//            taunt   single-target enemy attacks hit this Boy until their next turn (always works)
//            bug     reveals the Supe's next move until the Supe finds the bug (see BALANCE.bugFind*);
//                    once it's crushed, Hughie can plant another
//            stun    the Supe skips its next turn, at the Supe's `stunChance` (Knockout Gas);
//                    while it's out cold, everything aimed at it hits
//    power   damage dealt (attack/scout/invent), HP healed (heal/healAll), or self-damage (talk)
//    accuracy  optional hit chance for this move; otherwise the character's `accuracy` is used
//    desc    one-liner shown in the help line when the move is hovered/focused
//    text    battle messages. {actor} {target} {amount} get filled in.
// =======================================================================================

export const BOYS = [
  ///////////////////////////////////////////////////////////////////////////////////////
  // M.M. (Mother's Milk)
  // A father, juvenile boys counselor, and former USMC medic, M.M. has *range*.
  // Use this versatile character to deal out damage, patch up your allies, and maybe even
  // save a life while you're at it…
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "mm",
    name: "Mother's Milk",
    short: "M.M.",
    initial: "M",
    hp: 600,
    sp: 100,
    accuracy: 0.8,
    sprite: "assets/char-full-figure/mm_full-figure.png",
    moves: [
      {
        id: "tacticalStrike",
        name: "Tactical Strike",
        cost: 10,
        kind: "attack",
        power: 50,
        accuracy: 0.9, // overrides M.M.'s base 0.8
        desc: "Basic attack on the enemy.",
        text: {
          hit: "M.M. landed a tactical strike on {target} for {amount} damage!",
          miss: "M.M.'s attack missed!",
        },
      },
      {
        id: "fieldMedic",
        name: "Field Medic",
        cost: 20,
        kind: "heal",
        power: 175,
        accuracy: 0.95, // overrides M.M.'s base 0.8
        desc: "Patch up one teammate.",
        text: {
          hit: "M.M healed {target} for {amount} HP!",
          full: "M.M. fully restored {target}'s HP!",
          miss: "M.M.'s heal attempt failed! Son of a ...!",
          unavailable: "Sweet, everyone is already at full-health!",
        },
      },
      {
        id: "battlefieldTriage",
        name: "Battlefield Triage",
        cost: 50,
        kind: "revive",
        power: 0,
        desc: "Combat-medic skills bring a KO'd teammate back.",
        text: {
          hit: "M.M. revived {target}! They now have {amount} health.",
          miss: "M.M.'s revive attempt failed! What a waste!",
          unavailable:
            "Bloody brilliant – everyone's still alive and doesn't need revived!",
        },
      },
      {
        id: "caseFile",
        name: "Case File",
        cost: 20,
        kind: "expose",
        amount: 0.3, // the Supe takes +30% damage...
        rounds: 3, // ...for this many rounds
        desc: "M.M. keeps meticulous files on every Supe. He points out the weak spots so the whole team hits harder.",
        text: {
          hit: "M.M. flipped open his file on {target}. Every scar, every blind spot, all of it color-coded...\n{target} is EXPOSED: the team does +{pct}% damage for {rounds} rounds!",
          miss: "M.M. couldn't find the right page in time. Somebody's been messing with his filing system...",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // William "Billy" Butcher
  // Use Butcher's cunning, strength, and sadistic nature to take down Supes.
  // Butcher packs a powerful, varied arsenal: manage his stamina, and he can bring down
  // almost any Supe.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "butcher",
    name: "Butcher",
    short: "Butcher",
    initial: "B",
    hp: 800,
    sp: 100,
    accuracy: 0.7,
    sprite: "assets/char-full-figure/billy-butcher_full-figure.png",
    moves: [
      {
        id: "giftedMarksman",
        name: "Gifted Marksman",
        cost: 10,
        kind: "attack",
        power: 70,
        accuracy: 0.95, // overrides Butcher's base 0.7
        desc: "Ex-SAS marksmanship. Cheap and reliable.",
        text: {
          hit: "Great shot! Butcher tagged {target} for {amount} damage!",
          miss: "Butcher's attack missed!",
        },
      },
      {
        id: "brutalize",
        name: "Brutalize",
        cost: 25,
        kind: "attack",
        power: 135,
        accuracy: 0.8, // overrides Butcher's base 0.7
        desc: "Mo' stamina mo' damage, baby.",
        text: {
          hit: "Bloody hell — Butcher hit {target} for {amount} damage!",
          miss: "Butcher's attack missed!",
        },
      },
      {
        id: "diabolical",
        name: "Diabolical, Mate",
        cost: 60,
        kind: "attack",
        power: 200,
        desc: "Years in the British SAS, put to eviscerating use. *Ouch.*",
        text: {
          hit: "F*CKIN' DIABOLICAL, MATE. Butcher hit {target} for {amount} damage!",
          miss: "Bollocks, Butcher's attack missed!",
        },
      },
      {
        id: "comeAtMe",
        name: "Come At Me",
        cost: 15,
        kind: "taunt",
        desc: "Butcher gets right in the Supe's face. Their single-target attacks go to him until his next turn.",
        text: {
          hit: "Oi! Over here, you overpaid lunchbox mascot! Let's see what you've got.\n{target} only has eyes for Butcher now.",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Hugh "Hughie" Campbell Jr.
  // Hughie isn't much of a fighter, but his skill and cunning in combat may surprise you…
  // Use his intelligence and healing abilities to support your team in battle.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "hughie",
    name: "Hughie",
    short: "Hughie",
    initial: "H",
    hp: 500,
    sp: 120,
    accuracy: 0.9,
    sprite: "assets/char-full-figure/hughie_full-figure.png",
    moves: [
      {
        id: "tacticalNous",
        name: "Tactical Nous",
        cost: 15,
        kind: "scout",
        power: 5,
        desc: "Search the enemy for a weakness (if they have any!).",
        text: {
          miss: "Missed? How in the hell did you miss?! Damnit Hughie...",
          nothing: "Hughie searched for a weakness... and came up empty.",
          exhausted: "Hughie's already learned everything he can about {target}.",
        },
      },
      {
        id: "fleetwoodMac",
        name: "Fleetwood Mac",
        cost: 30,
        kind: "healAll",
        power: 75,
        desc: "White Mage and lover of smooth tunes. Heals the whole team.",
        text: {
          hit: "Now *that* is soul-soothing… the whole team feels revitalized!",
          miss: "Missed? How in the hell did you miss?! Damnit Hughie...",
          unavailable: "Sweet, everyone is already at full-health!",
        },
      },
      {
        id: "letsTalk",
        name: "Let's Talk",
        cost: 40,
        kind: "talk",
        power: 75,
        desc: "Anything can be worked through if you just talk about it. Right?",
        text: {
          hit: "Hughie – in what world was that going to work? Un-f*cking-believeable. C'mon mate...",
          miss: "Missed? How in the hell did you miss?! Damnit Hughie...",
        },
      },
      {
        id: "bugTheRoom",
        name: "Bug the Room",
        cost: 20,
        kind: "bug",
        desc: "Hughie plants a listening device: you'll know the Supe's next move before they make it. The longer it's there, the likelier they find it.",
        text: {
          hit: "Hughie slipped a bug under the furniture. Now The Boys can hear every move {target} plans before they make it.",
          miss: "Hughie fumbled the bug and it rolled under the rug... Smooth, mate. Real smooth.",
          unavailable: "The room's already bugged. Hughie's listening!",
        },
      },
    ],
  },

  ///////////////////////////////////////////////////////////////////////////////////////
  // Frenchie (real name Serge.. see ==> The Frenchman)
  // Equally adept with a blade as he is with a beaker, Frenchie likes playing
  // mad-scientist, often improvising his own weapons — you never know what he'll come up
  // with next.
  ///////////////////////////////////////////////////////////////////////////////////////
  {
    id: "frenchie",
    name: "Frenchie",
    short: "Frenchie",
    initial: "F",
    hp: 700,
    sp: 110,
    accuracy: 0.8,
    sprite: "assets/char-full-figure/frenchie_full-figure.png",
    moves: [
      {
        id: "gunRunner",
        name: "Gun Runner",
        cost: 10,
        kind: "attack",
        power: 55,
        desc: "Buy, sell, build, shoot. Basic attack.",
        text: {
          hit: "Buy, sell, build, shoot – c'est vrai: Frenchie knows his way around guns. Hit {target} for {amount} damage!",
          miss: "Zut-alors! Frenchie's attack missed...",
        },
      },
      {
        id: "improvisedExplosives",
        name: "Improvised Explosives",
        cost: 35,
        kind: "attack",
        power: 135,
        desc: "Chemical engineering in the modern world.",
        text: {
          hit: '"Improvised" is right! Frenchie blew up {target} for {amount} damage!',
          miss: "Zut-alors! Frenchie's attack missed...",
        },
      },
      {
        id: "spontaneousInventor",
        name: "Spontaneous Inventor",
        cost: 60,
        kind: "invent",
        power: 90,
        desc: "A custom gadget. Devastating if he knows the target's weakness.",
        text: {
          hit: "Frenchie cobbled together... something. It sparked, it smoked, and it hit {target} for {amount} damage. Without the right intel, it's just a very expensive firecracker.",
          miss: "Zut-alors! Frenchie's attack missed...",
        },
      },
      {
        id: "knockoutGas",
        name: "Knockout Gas",
        cost: 25,
        kind: "stun",
        desc: "A little something Frenchie cooked up in the kitchen. It might put the Supe to sleep for a turn.",
        text: {
          hit: "Frenchie lobbed a canister of his special recipe. {target} is out like a light!\nThey'll lose their next turn.",
          miss: "{target} held their breath through Frenchie's gas. Merde! Wasted a good batch.",
        },
      },
    ],
  },
];
