/**
 * Every world-state flag Chapter One reads or writes.
 *
 * Kept in one table so quest steps, NPC dialogue, blocked roads and prop states
 * all reference the same names - the plan's requirement for a single source of
 * truth for chapter progress.
 */
export const F = {
  // Prologue - "Morning Bell"
  metNella: 'metNella',
  grainTaken: 'grainTaken',
  grainDelivered: 'grainDelivered',
  bramAskedForVegetables: 'bramAskedForVegetables',
  prologueOutside: 'prologueOutside',
  metMara: 'metMara',
  cropsWatered: 'cropsWatered',
  produceCollected: 'produceCollected',
  produceReturned: 'produceReturned',
  fishCaught: 'fishCaught',
  bellRang: 'bellRang',
  prologueDone: 'prologueDone',

  // Q1 - "Wooden Lessons"
  rookInvited: 'rookInvited',
  sliceUnlocked: 'sliceUnlocked',
  pierceUnlocked: 'pierceUnlocked',
  crushUnlocked: 'crushUnlocked',
  trainingDone: 'trainingDone',

  // Road state - blockers are believable people and repairs, never invisible walls
  eastRoadOpen: 'eastRoadOpen',
} as const;

export type FlagName = (typeof F)[keyof typeof F];
