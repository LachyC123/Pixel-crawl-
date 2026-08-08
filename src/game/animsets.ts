import type { AnimDef } from '../gfx/anim';

export type Facing = 'down' | 'up' | 'left' | 'right';

const PLAYER = 'Entities/Characters/Body_A/Animations';

/** The pack ships Down/Side/Up strips; left reuses Side mirrored. */
function dirSet(folder: string, prefix: string, frameTime: number, loop = true, up = 'Up'): Record<Facing, AnimDef> {
  return {
    down: { sheet: `${PLAYER}/${folder}/${prefix}_Down-Sheet.png`, frameTime, loop },
    up: { sheet: `${PLAYER}/${folder}/${prefix}_${up}-Sheet.png`, frameTime, loop },
    right: { sheet: `${PLAYER}/${folder}/${prefix}_Side-Sheet.png`, frameTime, loop },
    left: { sheet: `${PLAYER}/${folder}/${prefix}_Side-Sheet.png`, frameTime, loop, flip: true },
  };
}

export type PlayerState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'carryIdle'
  | 'carryWalk'
  | 'carryRun'
  | 'slice'
  | 'pierce'
  | 'crush'
  | 'collect'
  | 'water'
  | 'fish'
  | 'hit'
  | 'death';

/**
 * Every player animation the free pack provides.
 *
 * Note Pierce ships its upward strip as "Pierce_Top" rather than "Pierce_Up" -
 * the one naming inconsistency in the player set.
 */
export const PLAYER_ANIMS: Record<PlayerState, Record<Facing, AnimDef>> = {
  idle: dirSet('Idle_Base', 'Idle', 0.16),
  walk: dirSet('Walk_Base', 'Walk', 0.11),
  run: dirSet('Run_Base', 'Run', 0.08),
  carryIdle: dirSet('Carry_Idle', 'Carry_Idle', 0.16),
  carryWalk: dirSet('Carry_Walk', 'Carry_Walk', 0.11),
  carryRun: dirSet('Carry_Run', 'Carry_Run', 0.08),
  slice: dirSet('Slice_Base', 'Slice', 0.055, false),
  pierce: dirSet('Pierce_Base', 'Pierce', 0.05, false, 'Top'),
  crush: dirSet('Crush_Base', 'Crush', 0.075, false),
  collect: dirSet('Collect_Base', 'Collect', 0.09, false),
  water: dirSet('Watering_Base', 'Watering', 0.09, false),
  fish: dirSet('Fishing_Base', 'Fishing', 0.12, false),
  hit: dirSet('Hit_Base', 'Hit', 0.07, false),
  death: dirSet('Death_Base', 'Death', 0.11, false),
};

/**
 * NPC and mob sets.
 *
 * The named story NPCs (Knight/Rogue/Wizard) and every mob ship idle/run/death
 * only - no attack strips - which is exactly why the plan builds enemy attacks
 * out of code-driven lunges with visible wind-ups.
 */
export interface ActorAnimSet {
  idle: AnimDef;
  idleLeft?: AnimDef;
  run: AnimDef;
  runLeft?: AnimDef;
  death: AnimDef;
}

function simpleSet(base: string, idleTime = 0.16, runTime = 0.09): ActorAnimSet {
  return {
    idle: { sheet: `${base}/Idle/Idle-Sheet.png`, frameTime: idleTime, loop: true },
    idleLeft: { sheet: `${base}/Idle/Idle-Sheet.png`, frameTime: idleTime, loop: true, flip: true },
    run: { sheet: `${base}/Run/Run-Sheet.png`, frameTime: runTime, loop: true },
    runLeft: { sheet: `${base}/Run/Run-Sheet.png`, frameTime: runTime, loop: true, flip: true },
    death: { sheet: `${base}/Death/Death-Sheet.png`, frameTime: 0.11, loop: false },
  };
}

const MOBS = 'Entities/Mobs';
const NPCS = "Entities/Npcs";

export const MOB_ANIMS = {
  orc: simpleSet(`${MOBS}/Orc_Crew/Orc`),
  orcRogue: simpleSet(`${MOBS}/Orc_Crew/Orc_Rogue`, 0.15, 0.07),
  orcShaman: simpleSet(`${MOBS}/Orc_Crew/Orc_Shaman`),
  orcWarrior: simpleSet(`${MOBS}/Orc_Crew/Orc_Warrior`, 0.18, 0.1),
  skeleton: simpleSet(`${MOBS}/Skeleton_Crew/Skeleton_Base`),
  skeletonRogue: simpleSet(`${MOBS}/Skeleton_Crew/Skeleton_Rogue`, 0.15, 0.07),
  skeletonMage: simpleSet(`${MOBS}/Skeleton_Crew/Skeleton_Mage`),
  skeletonWarrior: simpleSet(`${MOBS}/Skeleton_Crew/Skeleton_Warrior`, 0.18, 0.1),
} as const;

export type MobKind = keyof typeof MOB_ANIMS;

export const NPC_ANIMS = {
  knight: simpleSet(`${NPCS}/Knight`),
  rogue: simpleSet(`${NPCS}/Rogue`),
  wizard: simpleSet(`${NPCS}/Wizzard`),
} as const;

/**
 * Citizens use the 64px player-sized rig.
 *
 * Tavern_A/Tavern_B only ship side-facing strips, which the plan turns into
 * staging: keep them behind the bar so their orientation always reads as
 * deliberate rather than as missing art.
 */
export const CITIZEN_ANIMS = {
  peasant: {
    idle: { sheet: `${NPCS}/Citizen_F/Peasant_A/Idle/Idle-Sheet.png`, frameTime: 0.16, loop: true },
    idleLeft: { sheet: `${NPCS}/Citizen_F/Peasant_A/Idle/Idle-Sheet.png`, frameTime: 0.16, loop: true, flip: true },
    run: { sheet: `${NPCS}/Citizen_F/Peasant_A/Walk/Walk-Sheet.png`, frameTime: 0.12, loop: true },
    runLeft: { sheet: `${NPCS}/Citizen_F/Peasant_A/Walk/Walk-Sheet.png`, frameTime: 0.12, loop: true, flip: true },
    death: { sheet: `${NPCS}/Citizen_F/Peasant_A/Idle/Idle-Sheet.png`, frameTime: 0.16, loop: false },
  },
  tavernA: sideOnly('Tavern_A'),
  tavernB: sideOnly('Tavern_B'),
} as const satisfies Record<string, ActorAnimSet>;

function sideOnly(who: 'Tavern_A' | 'Tavern_B'): ActorAnimSet {
  const base = `${NPCS}/Citizen_F/${who}`;
  return {
    idle: { sheet: `${base}/Idle/Idle_Side-Sheet.png`, frameTime: 0.16, loop: true },
    idleLeft: { sheet: `${base}/Idle/Idle_Side-Sheet.png`, frameTime: 0.16, loop: true, flip: true },
    run: { sheet: `${base}/Walk/Walk_Side-Sheet.png`, frameTime: 0.12, loop: true },
    runLeft: { sheet: `${base}/Walk/Walk_Side-Sheet.png`, frameTime: 0.12, loop: true, flip: true },
    death: { sheet: `${base}/Idle/Idle_Side-Sheet.png`, frameTime: 0.16, loop: false },
  };
}

export type CitizenKind = keyof typeof CITIZEN_ANIMS;
