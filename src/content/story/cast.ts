import type { NpcDef } from '../../game/npc';
import { F } from './flags';

/**
 * Briarhollow's recurring cast, mapped onto the pack's verified sprites.
 *
 * Every named character has a story function, and none of them repeats a
 * greeting after the world has changed - dialogue is selected from chapter
 * state, which is the plan's rule for making the hub feel authored.
 */

/** Nella - Tavern_A. Owner of the Wakeful Hart; gives the opening errands. */
export const NELLA: NpcDef = {
  id: 'nella',
  name: 'Nella',
  look: 'tavernA',
  tx: 7,
  ty: 5,
  facing: 'down',
  talk: (s) => {
    if (!s.is(F.metNella)) {
      return {
        lines: [
          { speaker: 'Nella', text: 'There you are. I was starting to think you slept through the bell.' },
          { speaker: 'Nella', text: 'No lecture. But a sack of flour has been sitting in the back room since yesterday and Bram is short-tempered without flour.' },
          { speaker: 'Nella', text: 'Fetch it from the back room and take it through to the kitchen, would you?' },
        ],
        onEnd: (state) => state.set(F.metNella),
      };
    }
    if (s.is(F.grainTaken) && !s.is(F.grainDelivered)) {
      return {
        lines: [
          { speaker: 'Nella', text: 'Straight through to Bram, mind. He is at the grill.' },
        ],
      };
    }
    if (!s.is(F.grainDelivered)) {
      return {
        lines: [{ speaker: 'Nella', text: 'The flour is in the back room, past the barrels.' }],
      };
    }
    if (!s.is(F.produceReturned)) {
      return {
        lines: [
          { speaker: 'Nella', text: 'Mara will be glad of the company. She has been out in that field since first light.' },
          { speaker: 'Nella', text: 'Come back through the square when you have what Bram needs.' },
        ],
      };
    }
    return {
      lines: [
        { speaker: 'Nella', text: 'That is the kitchen sorted, then. Sit a while - the morning is yours.' },
      ],
    };
  },
};

/** Bram - Tavern_B. Cook; food, rumours, and one short side quest later. */
export const BRAM: NpcDef = {
  id: 'bram',
  name: 'Bram',
  look: 'tavernB',
  tx: 23,
  ty: 7,
  facing: 'left',
  talk: (s) => {
    if (!s.is(F.grainDelivered)) {
      if (!s.is(F.grainTaken)) {
        return {
          lines: [{ speaker: 'Bram', text: 'No flour, no bread. Nella knows where it is.' }],
        };
      }
      return {
        lines: [
          { speaker: 'Bram', text: 'Ah - put it by the counter. Careful, that corner splits if you drop it.' },
          { speaker: 'Bram', text: 'Good. Now, the other half of my problem.' },
          { speaker: 'Bram', text: 'Mara has vegetables and herbs ready at the south farm. Bring me what she can spare and I will have something worth eating by midday.' },
        ],
        onEnd: (state) => {
          state.set(F.grainDelivered);
          state.set(F.bramAskedForVegetables);
          state.carrying = null;
        },
      };
    }
    if (!s.is(F.produceCollected)) {
      return {
        lines: [{ speaker: 'Bram', text: 'South farm. Mara. Vegetables. In that order.' }],
      };
    }
    if (!s.is(F.produceReturned)) {
      return {
        lines: [
          { speaker: 'Bram', text: 'That is the lot? Good. Set it down, I will do the rest.' },
          { speaker: 'Bram', text: 'You have earned a quiet hour. Enjoy it - they get rare.' },
        ],
        onEnd: (state) => {
          state.set(F.produceReturned);
          state.carrying = null;
        },
      };
    }
    return {
      lines: [
        { speaker: 'Bram', text: 'Fish, if you get the chance. The river runs cold and the trout are stupid this time of year.' },
      ],
    };
  },
};

/** Mara Vale - Peasant_A. The player's guardian and emotional anchor. */
export const MARA: NpcDef = {
  id: 'mara',
  name: 'Mara Vale',
  look: 'peasant',
  tx: 12,
  ty: 12,
  facing: 'down',
  roam: 1,
  talk: (s) => {
    if (!s.is(F.metMara)) {
      return {
        lines: [
          { speaker: 'Mara', text: 'Look at you, running errands for Nella before the dew is off the grass.' },
          { speaker: 'Mara', text: 'Bram wants his vegetables, I expect. You can have them - after you help me.' },
          { speaker: 'Mara', text: 'Three rows want water. The can is by the fence. Then take what is ripe from the patch.' },
        ],
        onEnd: (state) => state.set(F.metMara),
      };
    }
    if (s.get(F.cropsWatered) < 3) {
      return {
        lines: [
          {
            speaker: 'Mara',
            text: `Three rows. You have done ${s.get(F.cropsWatered)}. The soil will not tell you when it has had enough, so count.`,
          },
        ],
      };
    }
    if (!s.is(F.produceCollected)) {
      return {
        lines: [{ speaker: 'Mara', text: 'Rows are wet. Now the patch - take only what is ripe.' }],
      };
    }
    return {
      lines: [
        { speaker: 'Mara', text: 'That will keep Bram quiet. Go on, before he starts on the bread again.' },
        { speaker: 'Mara', text: 'And take the river path back. It is longer, but you have never once minded that.' },
      ],
    };
  },
};

/**
 * Captain Rook - Knight. Guard captain who teaches combat.
 *
 * During the Prologue he is the believable blocker on the east road: a person
 * with a reason, not an invisible wall.
 */
export const ROOK: NpcDef = {
  id: 'rook',
  name: 'Captain Rook',
  look: 'knight',
  // Standing on the east road, which he is holding shut for the morning.
  tx: 37,
  ty: 17,
  facing: 'left',
  talk: (s) => {
    if (!s.is(F.prologueDone)) {
      return {
        lines: [
          { speaker: 'Rook', text: 'East road is shut this morning. Two of my watch are walking the treeline and I will not have them tripping over an apprentice.' },
          { speaker: 'Rook', text: 'Finish whatever Nella has you doing. Then come to the training yard - it is past time you held something sharper than a bucket.' },
        ],
      };
    }
    return {
      lines: [
        { speaker: 'Rook', text: 'Errands done? Good. Yard, now. Wood first, then I will show you the three ways to end a fight.' },
      ],
      onEnd: (state) => state.set(F.rookInvited),
    };
  },
};
