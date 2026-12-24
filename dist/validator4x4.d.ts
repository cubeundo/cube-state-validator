import { type StickerColor, type ValidationResult } from './types.js';
export declare const CORNERS_4X4: readonly (readonly [number, number, number])[];
/** The two wings along each edge have opposite directed sticker order. */
export declare const WINGS_4X4: readonly (readonly [number, number])[];
export declare const CENTER_INDICES_4X4: readonly number[];
export declare function validate4x4(stickers: readonly StickerColor[]): ValidationResult;
