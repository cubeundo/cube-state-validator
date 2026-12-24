import { type StickerColor, type ValidationResult } from './types.js';
export declare const CORNERS_3X3: readonly (readonly [number, number, number])[];
export declare const EDGES_3X3: readonly (readonly [number, number])[];
export declare const CENTER_INDICES_3X3: readonly number[];
export declare function validate3x3(stickers: readonly StickerColor[]): ValidationResult;
