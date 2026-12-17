// =======================================================================================
//  BALANCE: every tunable number that isn't tied to a single move lives here.
//  Per-move numbers (SP cost, damage, heal) live on the move itself in boys.js / supes.js.
// =======================================================================================

export const BALANCE = {
  // SP each living member of The Boys regains at the end of every round
  spRegenPerRound: 20,

  // SP recovered by the free "Catch Breath" action (skips the turn)
  catchBreathSp: 25,

  // Battlefield Triage revives a KO'd ally with this fraction of their max HP
  revivePercent: 0.4,

  // HP-bar color thresholds (fraction of max HP)
  hpWarn: 0.5,
  hpDanger: 0.25,
};
