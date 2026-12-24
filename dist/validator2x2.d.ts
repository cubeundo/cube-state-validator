import { type ColorCode, type FaceName, type StickerColor, type ValidationResult } from './types.js';
export interface ReferenceFrame2x2 extends Readonly<Record<FaceName, ColorCode>> {
    readonly urf: string;
}
export interface Analysis2x2Result {
    validation: ValidationResult;
    frame: ReferenceFrame2x2 | null;
    /** Piece IDs in slot order URF, UFL, ULB, UBR, DFR, DLF, DRB when valid. */
    cp: readonly number[] | null;
    /** Corner orientations in the same slot order when valid. */
    co: readonly number[] | null;
}
export declare const CORNERS_2X2: readonly (readonly [number, number, number])[];
/** The 24 right-handed frames, with front given by right cross up. */
export declare const VALID_FRAMES_2X2: readonly ReferenceFrame2x2[];
export declare function analyze2x2(stickers: readonly StickerColor[]): Analysis2x2Result;
export declare function validate2x2(stickers: readonly StickerColor[]): ValidationResult;
