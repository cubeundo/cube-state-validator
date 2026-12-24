export type CubeOrder = 2 | 3 | 4;
export type ColorCode = 'W' | 'Y' | 'G' | 'B' | 'O' | 'R';
export type StickerColor = ColorCode | '_';
export type FaceName = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export type ValidationStatus = 'incomplete' | 'sticker_error' | 'physical_parity_error' | 'ok';
export type PhysicalErrorKind = 'twisted_corner' | 'flipped_edge' | 'parity_swap';
export interface ValidationResult {
    order: CubeOrder;
    status: ValidationStatus;
    filled: number;
    total: number;
    quota: number;
    counts: Record<StickerColor, number>;
    overColors: ColorCode[];
    /** Sorted sticker indices of local conflicts and over-quota colors. */
    conflictIndices: number[];
    /** Sorted sticker indices of local center and cubie conflicts. */
    badIndices: number[];
    badCorners: number[];
    /** Edge slots on 3x3, directed wing slots on 4x4. */
    badEdges: number[];
    physicalKind: PhysicalErrorKind | null;
    physicalErrorKind: PhysicalErrorKind | null;
    /** English diagnostic, also available as detail. */
    message: string;
    detail: string;
}
export declare const FACE_NAMES: readonly FaceName[];
export declare const COLOR_CODES: readonly ColorCode[];
export declare const COLOR_NAMES: Readonly<Record<ColorCode, string>>;
export declare const COLOR_TO_FACE: Readonly<Record<ColorCode, FaceName>>;
export declare const FACE_TO_COLOR: Readonly<Record<FaceName, ColorCode>>;
export declare const OPPOSITE_COLOR: Readonly<Record<ColorCode, ColorCode>>;
export declare const STICKER_COUNTS: Readonly<Record<CubeOrder, number>>;
/** Standard corner colors, in cyclic order starting with the U or D color. */
export declare const CORNER_COLORS: readonly (readonly [ColorCode, ColorCode, ColorCode])[];
type StickerSummary = Pick<ValidationResult, 'order' | 'filled' | 'total' | 'quota' | 'counts' | 'overColors'>;
export declare function summarizeStickers(order: CubeOrder, stickers: readonly StickerColor[]): StickerSummary;
export declare function describeQuota({ counts, quota, overColors }: StickerSummary): string[];
export declare function describeCornerTwist(remainder: number): string;
export declare function validationResult(summary: StickerSummary, status: ValidationStatus, detail: string, { badIndices, badCorners, badEdges, physicalKind, conflictIndices, }?: Partial<Pick<ValidationResult, 'badIndices' | 'badCorners' | 'badEdges' | 'physicalKind' | 'conflictIndices'>>): ValidationResult;
export declare function stickerError(summary: StickerSummary, stickers: readonly StickerColor[], detail: string, badCorners: number[], badEdges: number[], localIndices: Iterable<number>): ValidationResult;
interface PieceMatch {
    piece: number;
    orientation: number;
}
/**
 * Match ordered colors up to cyclic rotation. A directed wing pair must
 * match in its given order, so its partner wing remains a distinct piece.
 */
export declare function matchPiece(colors: readonly ColorCode[], targets: readonly (readonly ColorCode[])[], rotations?: number): PieceMatch | null;
export declare function scanPieces(stickers: readonly StickerColor[], slots: readonly (readonly number[])[], match: (colors: readonly ColorCode[]) => PieceMatch | null, invalidPartial?: (colors: readonly ColorCode[]) => boolean): {
    matches: (PieceMatch | null)[];
    badSlots: Set<number>;
    hasDuplicate: boolean;
    hasInvalid: boolean;
};
export {};
