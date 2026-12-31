// =======================================================================================
//  BALANCE: every tunable number that isn't tied to a single move lives here.
//  Per-move numbers (SP cost, damage, heal) live on the move itself in boys.js / supes.js.
// =======================================================================================

export const BALANCE = {
  // SP each living member of The Boys regains at the end of every round
  spRegenPerRound: 20,

  // SP recovered by the free "Catch Breath" action (skips the turn)
  catchBreathSp: 30,

  // Battlefield Triage revives a KO'd ally with this fraction of their max HP
  revivePercent: 0.4,

  // Rest stop between floors (HP/SP otherwise carry over from fight to fight)
  restHpPercent: 0.35, // living members heal this fraction of their max HP
  restReviveHpPercent: 0.25, // KO'd members get back up with this fraction
  // SP is always fully restored at the rest stop

  // Every Supe's damage (attacks + A-Train's V boost) is multiplied by this.
  // The quickest way to make the whole tower harder or easier.
  supeDamage: 1.1,

  // Knockout Gas: chance the Supe skips its next turn (a Supe can override with `stunChance`)
  stunChance: 0.6,

  // Bug the Room: each turn it's planted, the Supe may find and crush the bug.
  // Chance on its first turn after the bug goes in, then + step every turn after.
  bugFindStart: 0.05,
  bugFindStep: 0.1,

  // HP-bar color thresholds (fraction of max HP)
  hpWarn: 0.5,
  hpDanger: 0.25,
};
