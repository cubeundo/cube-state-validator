import {
  CORNER_COLORS,
  FACE_NAMES,
  FACE_TO_COLOR,
  describeCornerTwist,
  describeQuota,
  matchPiece,
  scanPieces,
  stickerError,
  summarizeStickers,
  validationResult,
  type ColorCode,
  type StickerColor,
  type ValidationResult,
} from './types.js';

export const CORNERS_4X4: readonly (readonly [number, number, number])[] = [
  [15, 16, 35], // URF
  [12, 32, 67], // UFL
  [0, 64, 83], // ULB
  [3, 80, 19], // UBR
  [51, 47, 28], // DFR
  [48, 79, 44], // DLF
  [60, 95, 76], // DBL
  [63, 31, 92], // DRB
];

/** The two wings along each edge have opposite directed sticker order. */
export const WINGS_4X4: readonly (readonly [number, number])[] = [
  [13, 33], [34, 14], // UF
  [11, 17], [18, 7], // UR
  [2, 81], [82, 1], // UB
  [4, 65], [66, 8], // UL
  [50, 46], [45, 49], // DF
  [59, 30], [29, 55], // DR
  [61, 94], [93, 62], // DB
  [52, 78], [77, 56], // DL
  [20, 39], [43, 24], // FR
  [75, 40], [36, 71], // FL
  [68, 87], [91, 72], // BL
  [27, 88], [84, 23], // BR
];

export const CENTER_INDICES_4X4: readonly number[] =
  FACE_NAMES.flatMap((_, face) => [5, 6, 9, 10].map((offset) => face * 16 + offset));

const WING_COLORS: readonly (readonly [ColorCode, ColorCode])[] =
  WINGS_4X4.map(([a, b]) => [
    FACE_TO_COLOR[FACE_NAMES[Math.floor(a / 16)]],
    FACE_TO_COLOR[FACE_NAMES[Math.floor(b / 16)]],
  ]);

export function validate4x4(stickers: readonly StickerColor[]): ValidationResult {
  const summary = summarizeStickers(4, stickers);
  const centerCounts: Record<StickerColor, number> = { W: 0, Y: 0, G: 0, B: 0, O: 0, R: 0, _: 0 };
  for (const index of CENTER_INDICES_4X4) centerCounts[stickers[index]] += 1;
  // With all 24 centers filled, at most four of each color implies exactly four.
  const badCenters = CENTER_INDICES_4X4.filter((index) =>
    stickers[index] !== '_' && centerCounts[stickers[index]] > 4);
  const corners = scanPieces(stickers, CORNERS_4X4, (colors) => matchPiece(colors, CORNER_COLORS));
  const wings = scanPieces(stickers, WINGS_4X4, (colors) => matchPiece(colors, WING_COLORS, 1));
  const badCorners = [...corners.badSlots].sort((a, b) => a - b);
  const badEdges = [...wings.badSlots].sort((a, b) => a - b);

  if (summary.overColors.length || badCenters.length || badCorners.length || badEdges.length) {
    const parts = describeQuota(summary);
    if (badCenters.length > 0) parts.push('Center counts need 4 per color');
    if (badCorners.length > 0) {
      parts.push(badCorners.length === 1 ? '1 corner invalid' : `${badCorners.length} corners invalid`);
    }
    if (wings.hasDuplicate) {
      parts.push('Duplicate edge pair detected — check highlighted edge stickers');
    } else if (wings.hasInvalid) {
      parts.push('Invalid edge pair detected — check highlighted edge stickers');
    }
    const localIndices = [
      ...badCenters,
      ...badCorners.flatMap((slot) => CORNERS_4X4[slot]),
      ...badEdges.flatMap((slot) => WINGS_4X4[slot]),
    ];
    return stickerError(summary, stickers, parts.join(' · '), badCorners, badEdges, localIndices);
  }

  if (summary.filled < summary.total) {
    return validationResult(summary, 'incomplete', `${summary.filled}/96 stickers filled`);
  }

  // Directed wings account for wing orientation. Centers of the same color are interchangeable.
  const remainder = corners.matches.reduce((sum, match) => sum + match!.orientation, 0) % 3;
  if (remainder !== 0) {
    return validationResult(summary, 'physical_parity_error', describeCornerTwist(remainder), {
      physicalKind: 'twisted_corner',
    });
  }

  return validationResult(summary, 'ok', 'Valid 4x4 cube · Ready to solve');
}
