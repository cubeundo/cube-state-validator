import { type ColorCode, type CubeOrder, type StickerColor, type ValidationResult } from './types.js';
export { COLOR_CODES, COLOR_NAMES, COLOR_TO_FACE, FACE_NAMES, FACE_TO_COLOR, OPPOSITE_COLOR, STICKER_COUNTS, } from './types.js';
export type { ColorCode, CubeOrder, FaceName, PhysicalErrorKind, StickerColor, ValidationResult, ValidationStatus, } from './types.js';
export { analyze2x2, CORNERS_2X2, VALID_FRAMES_2X2, validate2x2 } from './validator2x2.js';
export type { Analysis2x2Result, ReferenceFrame2x2 } from './validator2x2.js';
export { CENTER_INDICES_3X3, CORNERS_3X3, EDGES_3X3, validate3x3 } from './validator3x3.js';
export { CENTER_INDICES_4X4, CORNERS_4X4, WINGS_4X4, validate4x4 } from './validator4x4.js';
export declare function validateCube(order: CubeOrder, stickers: readonly StickerColor[]): ValidationResult;
/** Suggest the sole color below quota, if every other color is at quota. */
export declare function getAutoFillColor(order: CubeOrder, stickers: readonly StickerColor[]): ColorCode | null;
