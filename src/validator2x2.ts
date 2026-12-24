import {
  COLOR_CODES,
  COLOR_TO_FACE,
  CORNER_COLORS,
  OPPOSITE_COLOR,
  describeCornerTwist,
  describeQuota,
  matchPiece,
  scanPieces,
  stickerError,
  summarizeStickers,
  validationResult,
  type ColorCode,
  type FaceName,
  type StickerColor,
  type ValidationResult,
} from './types.js';

type Axis = readonly [number, number, number];

const COLOR_AXES: Readonly<Record<ColorCode, Axis>> = {
  W: [0, 1, 0],
  Y: [0, -1, 0],
  R: [1, 0, 0],
  O: [-1, 0, 0],
  G: [0, 0, 1],
  B: [0, 0, -1],
};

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

export const CORNERS_2X2: readonly (readonly [number, number, number])[] = [
  [3, 4, 9], // URF
  [2, 8, 17], // UFL
  [0, 16, 21], // ULB
  [1, 20, 5], // UBR
  [13, 11, 6], // DFR
  [12, 19, 10], // DLF
  [14, 23, 18], // DBL
  [15, 7, 22], // DRB
];

const ANCHOR_SLOT = 6;

function hasPairConflict(a: ColorCode, b: ColorCode): boolean {
  return a === b || OPPOSITE_COLOR[a] === b;
}

function cross([x, y, z]: Axis, [a, b, c]: Axis): Axis {
  return [y * c - z * b, z * a - x * c, x * b - y * a];
}

function colorAlong(axis: Axis): ColorCode {
  const color = COLOR_CODES.find((code) => COLOR_AXES[code].every((value, i) => value === axis[i]));
  if (!color) throw new Error('Expected a unit color axis');
  return color;
}

/** The 24 right-handed frames, with front given by right cross up. */
export const VALID_FRAMES_2X2: readonly ReferenceFrame2x2[] = (() => {
  const frames: ReferenceFrame2x2[] = [];
  for (const U of COLOR_CODES) {
    for (const R of COLOR_CODES) {
      if (hasPairConflict(U, R)) continue;
      const F = colorAlong(cross(COLOR_AXES[R], COLOR_AXES[U]));
      frames.push(Object.freeze({
        U,
        R,
        F,
        D: OPPOSITE_COLOR[U],
        L: OPPOSITE_COLOR[R],
        B: OPPOSITE_COLOR[F],
        urf: `${U}${R}${F}`,
      }));
    }
  }
  return Object.freeze(frames);
})();

const FRAME_BY_URF = new Map(VALID_FRAMES_2X2.map((frame) => [frame.urf, frame]));

type AnchorResult =
  | { kind: 'incomplete' | 'invalid_anchor' | 'mirrored' }
  | { kind: 'ok'; frame: ReferenceFrame2x2 };

function inferFrame(stickers: readonly StickerColor[]): AnchorResult {
  const [d, b, l] = CORNERS_2X2[ANCHOR_SLOT];
  const down = stickers[d];
  const back = stickers[b];
  const left = stickers[l];
  if (down === '_' || back === '_' || left === '_') return { kind: 'incomplete' };
  if (hasPairConflict(down, back) || hasPairConflict(down, left) || hasPairConflict(back, left)) {
    return { kind: 'invalid_anchor' };
  }
  const urf = `${OPPOSITE_COLOR[down]}${OPPOSITE_COLOR[left]}${OPPOSITE_COLOR[back]}`;
  const frame = FRAME_BY_URF.get(urf);
  return frame ? { kind: 'ok', frame } : { kind: 'mirrored' };
}

export function analyze2x2(stickers: readonly StickerColor[]): Analysis2x2Result {
  const summary = summarizeStickers(2, stickers);
  const anchor = inferFrame(stickers);
  const frame = anchor.kind === 'ok' ? anchor.frame : null;
  // The set of physical corners is invariant under frame changes.
  const targets = frame
    ? CORNER_COLORS.map((colors) => colors.map((color) => frame[COLOR_TO_FACE[color]]))
    : CORNER_COLORS;
  const corners = scanPieces(stickers, CORNERS_2X2, (colors) => matchPiece(colors, targets),
    (colors) => colors.length === 2 && hasPairConflict(colors[0], colors[1]));
  if (anchor.kind === 'invalid_anchor' || anchor.kind === 'mirrored') {
    corners.badSlots.add(ANCHOR_SLOT);
  }
  const badCorners = [...corners.badSlots].sort((a, b) => a - b);
  const analysis = { frame, cp: null, co: null };

  if (summary.overColors.length > 0 || badCorners.length > 0) {
    const parts = describeQuota(summary);
    if (anchor.kind === 'invalid_anchor') {
      parts.push('Invalid anchor corner (DBL) — check highlighted corner stickers');
    } else if (anchor.kind === 'mirrored') {
      parts.push('Mirrored color scheme — check opposite or adjacent faces');
    } else if (badCorners.length > 0) {
      parts.push(badCorners.length === 1 ? '1 corner invalid' : `${badCorners.length} corners invalid`);
    }
    const localIndices = badCorners.flatMap((slot) => CORNERS_2X2[slot]);
    const validation = stickerError(summary, stickers, parts.join(' · '), badCorners, [], localIndices);
    return { ...analysis, validation };
  }

  if (summary.filled < summary.total) {
    const validation = validationResult(summary, 'incomplete', `${summary.filled}/24 stickers filled`);
    return { ...analysis, validation };
  }

  const remainder = corners.matches.reduce((sum, match) => sum + match!.orientation, 0) % 3;
  if (remainder !== 0) {
    const validation = validationResult(summary, 'physical_parity_error', describeCornerTwist(remainder), {
      physicalKind: 'twisted_corner',
    });
    return { ...analysis, validation };
  }

  // A 2x2 permits odd corner permutations. The anchor itself stays fixed in this frame.
  const movable = corners.matches.filter((_, slot) => slot !== ANCHOR_SLOT);
  return {
    frame,
    cp: movable.map((match) => match!.piece === 7 ? 6 : match!.piece),
    co: movable.map((match) => match!.orientation),
    validation: validationResult(summary, 'ok', 'Valid 2x2 cube · Ready to solve'),
  };
}

export function validate2x2(stickers: readonly StickerColor[]): ValidationResult {
  return analyze2x2(stickers).validation;
}
