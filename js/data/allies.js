// =======================================================================================
//  ALLIES: Supes who've switched sides. They fight alongside The Boys but pick their own
//  moves: after the last Boy acts each round, before the Supe strikes back.
//
//  Ally fields:
//    ai.supportBelow     use `support` when any teammate drops under this fraction of HP
//    ai.supportCooldown  rounds before `support` can be used again
//    moves.attack        what they do the rest of the time (armor applies)
//    moves.support       heals the whole team (allies included) for `power`
//
//  Enemies can target allies, and The Boys can heal and revive them. Losing an ally
//  doesn't lose the fight: that only happens when every Boy is down.
// =======================================================================================

export const ALLIES = [
  {
    id: "starlight",
    name: "Starlight",
    short: "Starlight",
    hp: 650,
    accuracy: 0.85,
    sprite: "assets/char-full-figure/starlight_full-figure.png",
    ai: { supportBelow: 0.4, supportCooldown: 3 },
    moves: {
      attack: {
        name: "Energy Projection",
        power: 95,
        text: {
          hit: "Starlight lit up the room with a blast of energy! {amount} damage!",
          miss: "Starlight's attack went wide!",
        },
      },
      support: {
        name: "Harness Electricity",
        power: 90,
        text: {
          hit: "Starlight drained the lights and poured the power into the team! Everyone recovered up to {amount} HP.",
        },
      },
    },
  },
];

export const getAlly = (id) => ALLIES.find((a) => a.id === id);
