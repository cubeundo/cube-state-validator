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

export const CORNERS_3X3: readonly (readonly [number, number, number])[] = [
  [8, 9, 20], // URF
  [6, 18, 38], // UFL
  [0, 36, 47], // ULB
  [2, 45, 11], // UBR
  [29, 26, 15], // DFR
  [27, 44, 24], // DLF
  [33, 53, 42], // DBL
  [35, 17, 51], // DRB
];

export const EDGES_3X3: readonly (readonly [number, number])[] = [
  [5, 10], // UR
  [7, 19], // UF
  [3, 37], // UL
  [1, 46], // UB
  [32, 16], // DR
  [28, 25], // DF
  [30, 43], // DL
  [34, 52], // DB
  [23, 12], // FR
  [21, 41], // FL
  [50, 39], // BL
  [48, 14], // BR
];

export const CENTER_INDICES_3X3: readonly number[] = [4, 13, 22, 31, 40, 49];

const EDGE_COLORS: readonly (readonly [ColorCode, ColorCode])[] =
  EDGES_3X3.map(([a, b]) => [
    FACE_TO_COLOR[FACE_NAMES[Math.floor(a / 9)]],
    FACE_TO_COLOR[FACE_NAMES[Math.floor(b / 9)]],
  ]);

function parity(permutation: readonly number[]): number {
  let inversions = 0;
  for (let i = 0; i < permutation.length; i += 1) {
    for (let j = i + 1; j < permutation.length; j += 1) {
      if (permutation[i] > permutation[j]) inversions += 1;
    }
  }
  return inversions % 2;
}

export function validate3x3(stickers: readonly StickerColor[]): ValidationResult {
  const summary = summarizeStickers(3, stickers);
  const badCenters = CENTER_INDICES_3X3.filter((index, face) =>
    stickers[index] !== '_' && stickers[index] !== FACE_TO_COLOR[FACE_NAMES[face]]);
  const corners = scanPieces(stickers, CORNERS_3X3, (colors) => matchPiece(colors, CORNER_COLORS));
  const edges = scanPieces(stickers, EDGES_3X3, (colors) => matchPiece(colors, EDGE_COLORS));
  const badCorners = [...corners.badSlots].sort((a, b) => a - b);
  const badEdges = [...edges.badSlots].sort((a, b) => a - b);

  if (summary.overColors.length || badCenters.length || badCorners.length || badEdges.length) {
    const parts = describeQuota(summary);
    if (badCenters.length > 0) {
      parts.push(badCenters.length === 1 ? '1 center invalid' : `${badCenters.length} centers invalid`);
    }
    const pieces: string[] = [];
    if (badCorners.length > 0) {
      pieces.push(badCorners.length === 1 ? '1 corner' : `${badCorners.length} corners`);
    }
    if (badEdges.length > 0) {
      pieces.push(badEdges.length === 1 ? '1 edge' : `${badEdges.length} edges`);
    }
    if (pieces.length > 0) parts.push(`${pieces.join(', ')} invalid`);
    const localIndices = [
      ...badCenters,
      ...badCorners.flatMap((slot) => CORNERS_3X3[slot]),
      ...badEdges.flatMap((slot) => EDGES_3X3[slot]),
    ];
    return stickerError(summary, stickers, parts.join(' · '), badCorners, badEdges, localIndices);
  }

  if (summary.filled < summary.total) {
    return validationResult(summary, 'incomplete', `${summary.filled}/54 stickers filled`);
  }

  const cornerRemainder = corners.matches.reduce((sum, match) => sum + match!.orientation, 0) % 3;
  if (cornerRemainder !== 0) {
    return validationResult(summary, 'physical_parity_error', describeCornerTwist(cornerRemainder), {
      physicalKind: 'twisted_corner',
    });
  }

  const edgeRemainder = edges.matches.reduce((sum, match) => sum + match!.orientation, 0) % 2;
  if (edgeRemainder !== 0) {
    return validationResult(summary, 'physical_parity_error', 'Single edge flipped · Colors valid', {
      physicalKind: 'flipped_edge',
    });
  }

  const cornerParity = parity(corners.matches.map((match) => match!.piece));
  const edgeParity = parity(edges.matches.map((match) => match!.piece));
  if (cornerParity !== edgeParity) {
    return validationResult(summary, 'physical_parity_error', 'Two pieces swapped (parity mismatch) · Colors valid', {
      physicalKind: 'parity_swap',
    });
  }

  return validationResult(summary, 'ok', 'Valid 3x3 cube · Ready to solve');
}
