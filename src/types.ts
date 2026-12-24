export type CubeOrder = 2 | 3 | 4;
export type ColorCode = 'W' | 'Y' | 'G' | 'B' | 'O' | 'R';
export type StickerColor = ColorCode | '_';
export type FaceName = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export type ValidationStatus =
  | 'incomplete'
  | 'sticker_error'
  | 'physical_parity_error'
  | 'ok';

export type PhysicalErrorKind =
  | 'twisted_corner'
  | 'flipped_edge'
  | 'parity_swap';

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

export const FACE_NAMES: readonly FaceName[] = ['U', 'R', 'F', 'D', 'L', 'B'];
export const COLOR_CODES: readonly ColorCode[] = ['W', 'Y', 'G', 'B', 'O', 'R'];

export const COLOR_NAMES: Readonly<Record<ColorCode, string>> = {
  W: 'White',
  Y: 'Yellow',
  G: 'Green',
  B: 'Blue',
  O: 'Orange',
  R: 'Red',
};

export const COLOR_TO_FACE: Readonly<Record<ColorCode, FaceName>> = {
  W: 'U',
  R: 'R',
  G: 'F',
  Y: 'D',
  O: 'L',
  B: 'B',
};

export const FACE_TO_COLOR: Readonly<Record<FaceName, ColorCode>> = {
  U: 'W',
  R: 'R',
  F: 'G',
  D: 'Y',
  L: 'O',
  B: 'B',
};

export const OPPOSITE_COLOR: Readonly<Record<ColorCode, ColorCode>> = {
  W: 'Y',
  Y: 'W',
  R: 'O',
  O: 'R',
  G: 'B',
  B: 'G',
};

export const STICKER_COUNTS: Readonly<Record<CubeOrder, number>> = {
  2: 24,
  3: 54,
  4: 96,
};

/** Standard corner colors, in cyclic order starting with the U or D color. */
export const CORNER_COLORS: readonly (readonly [ColorCode, ColorCode, ColorCode])[] = [
  ['W', 'R', 'G'], // URF
  ['W', 'G', 'O'], // UFL
  ['W', 'O', 'B'], // ULB
  ['W', 'B', 'R'], // UBR
  ['Y', 'G', 'R'], // DFR
  ['Y', 'O', 'G'], // DLF
  ['Y', 'B', 'O'], // DBL
  ['Y', 'R', 'B'], // DRB
];

type StickerSummary = Pick<
  ValidationResult, 'order' | 'filled' | 'total' | 'quota' | 'counts' | 'overColors'
>;

export function summarizeStickers(order: CubeOrder, stickers: readonly StickerColor[]): StickerSummary {
  const total = STICKER_COUNTS[order];
  if (!Array.isArray(stickers)) {
    throw new TypeError('Expected an array of sticker colors');
  }
  if (stickers.length !== total) {
    throw new RangeError(`Expected ${total} stickers for ${order}x${order}, received ${stickers.length}`);
  }

  const counts: Record<StickerColor, number> = { W: 0, Y: 0, G: 0, B: 0, O: 0, R: 0, _: 0 };
  for (let index = 0; index < total; index += 1) {
    const color: StickerColor = stickers[index];
    if (typeof color !== 'string' || !Object.hasOwn(counts, color)) {
      throw new TypeError(`Unknown sticker color at index ${index}`);
    }
    counts[color] += 1;
  }
  const quota = order * order;
  const overColors = COLOR_CODES.filter((color) => counts[color] > quota);
  return { order, total, quota, counts, filled: total - counts._, overColors };
}

export function describeQuota({ counts, quota, overColors }: StickerSummary): string[] {
  return overColors.map((color) => `${COLOR_NAMES[color]} ${counts[color]}/${quota}`);
}

export function describeCornerTwist(remainder: number): string {
  const angle = remainder === 1 ? '+120°' : '-120°';
  return `Corner twist (${angle}) · Colors valid`;
}

export function validationResult(
  summary: StickerSummary,
  status: ValidationStatus,
  detail: string,
  {
    badIndices = [],
    badCorners = [],
    badEdges = [],
    physicalKind = null,
    conflictIndices = badIndices,
  }: Partial<Pick<ValidationResult,
    'badIndices' | 'badCorners' | 'badEdges' | 'physicalKind' | 'conflictIndices'
  >> = {},
): ValidationResult {
  return {
    ...summary,
    status,
    detail,
    message: detail,
    conflictIndices: [...conflictIndices],
    badIndices,
    badCorners,
    badEdges,
    physicalKind,
    physicalErrorKind: physicalKind,
  };
}

export function stickerError(
  summary: StickerSummary,
  stickers: readonly StickerColor[],
  detail: string,
  badCorners: number[],
  badEdges: number[],
  localIndices: Iterable<number>,
): ValidationResult {
  const badIndices = [...new Set(localIndices)].sort((a, b) => a - b);
  const conflictIndices = new Set(badIndices);
  if (summary.overColors.length > 0) {
    const overColors = new Set<StickerColor>(summary.overColors);
    stickers.forEach((color, index) => {
      if (overColors.has(color)) conflictIndices.add(index);
    });
  }
  return validationResult(summary, 'sticker_error', detail, {
    badIndices,
    badCorners,
    badEdges,
    conflictIndices: [...conflictIndices].sort((a, b) => a - b),
  });
}

interface PieceMatch {
  piece: number;
  orientation: number;
}

/**
 * Match ordered colors up to cyclic rotation. A directed wing pair must
 * match in its given order, so its partner wing remains a distinct piece.
 */
export function matchPiece(
  colors: readonly ColorCode[],
  targets: readonly (readonly ColorCode[])[],
  rotations = colors.length,
): PieceMatch | null {
  for (let piece = 0; piece < targets.length; piece += 1) {
    const target = targets[piece];
    for (let orientation = 0; orientation < rotations; orientation += 1) {
      if (target.every((color, index) => color === colors[(index + orientation) % colors.length])) {
        return { piece, orientation };
      }
    }
  }
  return null;
}

export function scanPieces(
  stickers: readonly StickerColor[],
  slots: readonly (readonly number[])[],
  match: (colors: readonly ColorCode[]) => PieceMatch | null,
  invalidPartial?: (colors: readonly ColorCode[]) => boolean,
) {
  const badSlots = new Set<number>();
  const firstSlotByPiece = new Map<number, number>();
  let hasDuplicate = false;
  let hasInvalid = false;

  const matches = slots.map((indices, slot) => {
    const colors = indices.map((index) => stickers[index]).filter((color) => color !== '_');
    if (colors.length !== indices.length) {
      if (invalidPartial?.(colors)) badSlots.add(slot);
      return null;
    }

    const piece = match(colors);
    if (piece === null) {
      badSlots.add(slot);
      hasInvalid = true;
      return null;
    }

    const firstSlot = firstSlotByPiece.get(piece.piece);
    if (firstSlot === undefined) {
      firstSlotByPiece.set(piece.piece, slot);
    } else {
      badSlots.add(firstSlot);
      badSlots.add(slot);
      hasDuplicate = true;
    }
    return piece;
  });

  return { matches, badSlots, hasDuplicate, hasInvalid };
}
