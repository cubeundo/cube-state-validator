import {
  COLOR_CODES,
  summarizeStickers,
  type ColorCode,
  type CubeOrder,
  type StickerColor,
  type ValidationResult,
} from './types.js';
import { validate2x2 } from './validator2x2.js';
import { validate3x3 } from './validator3x3.js';
import { validate4x4 } from './validator4x4.js';

export {
  COLOR_CODES,
  COLOR_NAMES,
  COLOR_TO_FACE,
  FACE_NAMES,
  FACE_TO_COLOR,
  OPPOSITE_COLOR,
  STICKER_COUNTS,
} from './types.js';
export type {
  ColorCode,
  CubeOrder,
  FaceName,
  PhysicalErrorKind,
  StickerColor,
  ValidationResult,
  ValidationStatus,
} from './types.js';
export { analyze2x2, CORNERS_2X2, VALID_FRAMES_2X2, validate2x2 } from './validator2x2.js';
export type { Analysis2x2Result, ReferenceFrame2x2 } from './validator2x2.js';
export { CENTER_INDICES_3X3, CORNERS_3X3, EDGES_3X3, validate3x3 } from './validator3x3.js';
export { CENTER_INDICES_4X4, CORNERS_4X4, WINGS_4X4, validate4x4 } from './validator4x4.js';

const VALIDATORS = { 2: validate2x2, 3: validate3x3, 4: validate4x4 };

function checkOrder(order: CubeOrder): void {
  if (typeof order !== 'number' || !Object.hasOwn(VALIDATORS, order)) {
    throw new RangeError('Cube order must be 2, 3, or 4');
  }
}

export function validateCube(order: CubeOrder, stickers: readonly StickerColor[]): ValidationResult {
  checkOrder(order);
  return VALIDATORS[order](stickers);
}

/** Suggest the sole color below quota, if every other color is at quota. */
export function getAutoFillColor(order: CubeOrder, stickers: readonly StickerColor[]): ColorCode | null {
  checkOrder(order);
  const { counts, quota, overColors } = summarizeStickers(order, stickers);
  if (overColors.length > 0) return null;
  const underQuota = COLOR_CODES.filter((color) => counts[color] < quota);
  return underQuota.length === 1 ? underQuota[0] : null;
}
