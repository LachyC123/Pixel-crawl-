import { PROP_SHEETS } from '../world/props.generated';
import type { CarriedSprite } from '../game/player';

/**
 * Things the player can pick up and carry.
 *
 * The pack's Carry_* animations pose the body with both arms raised but draw
 * nothing in the hands, so the carried object has to be drawn separately or the
 * player just walks around miming. `lift` is how far above the ground point the
 * object sits, tuned to land in the character's raised hands.
 */
interface CarriableDef {
  /** Sheet and index from props.generated.ts. */
  sheet: string;
  index: number;
  /** Pixels above the player's feet to draw the sprite's bottom edge. */
  lift: number;
  /** Nudge when facing away, so it reads as held in front of the chest. */
  liftUp?: number;
}

const CARRIABLES: Record<string, CarriableDef> = {
  // A plain brown burlap sack with a tied neck - the only sack on the farm
  // sheet without a crop icon printed on it, so it reads as flour or grain.
  'sack of flour': { sheet: 'farm', index: 13, lift: 17, liftUp: 20 },
  "Mara's basket": { sheet: 'farm', index: 46, lift: 19, liftUp: 22 },
};

/** Resolve a carried item id to a drawable sprite, or null if it has no art. */
export function carriedSprite(item: string | null): CarriedSprite | null {
  if (!item) return null;
  const def = CARRIABLES[item];
  if (!def) return null;
  const sheet = PROP_SHEETS[def.sheet];
  const rect = sheet?.rects[def.index];
  if (!sheet || !rect) return null;
  return {
    image: sheet.image,
    sx: rect[0],
    sy: rect[1],
    sw: rect[2],
    sh: rect[3],
    lift: def.lift,
    liftUp: def.liftUp ?? def.lift,
  };
}
