import type { Quest } from '../../story/quests';
import { F } from './flags';

/**
 * PROLOGUE - "Morning Bell"
 *
 * Fifteen to twenty minutes of ordinary village life before anything is wrong.
 * Every step names a person, an action and a destination; none of them is
 * "explore until something happens". The chores are the tutorial: carry,
 * water, collect and fish are all taught by someone asking for help.
 */
export const PROLOGUE: Quest = {
  id: 'prologue',
  title: 'PROLOGUE — "Morning Bell"',
  steps: [
    {
      id: 'find-nella',
      objective: 'Go downstairs and speak to Nella in the tavern.',
      marker: { map: 'tavernUpstairs', tx: 11, ty: 3 },
      done: (s) => s.is(F.metNella),
    },
    {
      id: 'fetch-grain',
      objective: 'Take a sack of flour from the back room, through the north door.',
      marker: [
        { map: 'tavern', tx: 14, ty: 3 },
        { map: 'tavernStore', tx: 6, ty: 10 },
      ],
      done: (s) => s.is(F.grainTaken) || s.is(F.grainDelivered),
    },
    {
      id: 'deliver-grain',
      objective: 'Bring the sack of flour to Bram in the tavern kitchen.',
      marker: { map: 'tavern', tx: 23, ty: 7 },
      done: (s) => s.is(F.grainDelivered),
    },
    {
      id: 'go-to-mara',
      objective: "Cross the square and find Mara at the south farm.",
      marker: [
        { map: 'village', tx: 21, ty: 31 },
        { map: 'farm', tx: 12, ty: 12 },
      ],
      done: (s) => s.is(F.metMara),
      onEnter: (s) => s.set(F.prologueOutside),
    },
    {
      id: 'water-rows',
      objective: 'Water Mara’s three crop rows.',
      done: (s) => s.get(F.cropsWatered) >= 3,
    },
    {
      id: 'collect-produce',
      objective: 'Collect the ripe produce from the patch by the scarecrow.',
      done: (s) => s.is(F.produceCollected),
    },
    {
      id: 'fish',
      objective: 'Take the river path home and cast a line at the ford.',
      marker: { map: 'river', tx: 15, ty: 10 },
      done: (s) => s.is(F.fishCaught),
    },
    {
      id: 'return-produce',
      objective: "Bring Mara's basket back to Bram in the tavern kitchen.",
      done: (s) => s.is(F.produceReturned),
      onComplete: (s) => s.set(F.prologueDone),
    },
    {
      id: 'see-rook',
      objective: 'Speak to Captain Rook on the east side of the square.',
      done: (s) => s.is(F.rookInvited),
    },
  ],
  onStart: (s) => s.set('chapterStarted'),
};

export const CHAPTER_ONE: Quest[] = [PROLOGUE];
