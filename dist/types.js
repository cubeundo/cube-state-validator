export const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'];
export const COLOR_CODES = ['W', 'Y', 'G', 'B', 'O', 'R'];
export const COLOR_NAMES = {
    W: 'White',
    Y: 'Yellow',
    G: 'Green',
    B: 'Blue',
    O: 'Orange',
    R: 'Red',
};
export const COLOR_TO_FACE = {
    W: 'U',
    R: 'R',
    G: 'F',
    Y: 'D',
    O: 'L',
    B: 'B',
};
export const FACE_TO_COLOR = {
    U: 'W',
    R: 'R',
    F: 'G',
    D: 'Y',
    L: 'O',
    B: 'B',
};
export const OPPOSITE_COLOR = {
    W: 'Y',
    Y: 'W',
    R: 'O',
    O: 'R',
    G: 'B',
    B: 'G',
};
export const STICKER_COUNTS = {
    2: 24,
    3: 54,
    4: 96,
};
/** Standard corner colors, in cyclic order starting with the U or D color. */
export const CORNER_COLORS = [
    ['W', 'R', 'G'], // URF
    ['W', 'G', 'O'], // UFL
    ['W', 'O', 'B'], // ULB
    ['W', 'B', 'R'], // UBR
    ['Y', 'G', 'R'], // DFR
    ['Y', 'O', 'G'], // DLF
    ['Y', 'B', 'O'], // DBL
    ['Y', 'R', 'B'], // DRB
];
export function summarizeStickers(order, stickers) {
    const total = STICKER_COUNTS[order];
    if (!Array.isArray(stickers)) {
        throw new TypeError('Expected an array of sticker colors');
    }
    if (stickers.length !== total) {
        throw new RangeError(`Expected ${total} stickers for ${order}x${order}, received ${stickers.length}`);
    }
    const counts = { W: 0, Y: 0, G: 0, B: 0, O: 0, R: 0, _: 0 };
    for (let index = 0; index < total; index += 1) {
        const color = stickers[index];
        if (typeof color !== 'string' || !Object.hasOwn(counts, color)) {
            throw new TypeError(`Unknown sticker color at index ${index}`);
        }
        counts[color] += 1;
    }
    const quota = order * order;
    const overColors = COLOR_CODES.filter((color) => counts[color] > quota);
    return { order, total, quota, counts, filled: total - counts._, overColors };
}
export function describeQuota({ counts, quota, overColors }) {
    return overColors.map((color) => `${COLOR_NAMES[color]} ${counts[color]}/${quota}`);
}
export function describeCornerTwist(remainder) {
    const angle = remainder === 1 ? '+120°' : '-120°';
    return `Corner twist (${angle}) · Colors valid`;
}
export function validationResult(summary, status, detail, { badIndices = [], badCorners = [], badEdges = [], physicalKind = null, conflictIndices = badIndices, } = {}) {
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
export function stickerError(summary, stickers, detail, badCorners, badEdges, localIndices) {
    const badIndices = [...new Set(localIndices)].sort((a, b) => a - b);
    const conflictIndices = new Set(badIndices);
    if (summary.overColors.length > 0) {
        const overColors = new Set(summary.overColors);
        stickers.forEach((color, index) => {
            if (overColors.has(color))
                conflictIndices.add(index);
        });
    }
    return validationResult(summary, 'sticker_error', detail, {
        badIndices,
        badCorners,
        badEdges,
        conflictIndices: [...conflictIndices].sort((a, b) => a - b),
    });
}
/**
 * Match ordered colors up to cyclic rotation. A directed wing pair must
 * match in its given order, so its partner wing remains a distinct piece.
 */
export function matchPiece(colors, targets, rotations = colors.length) {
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
export function scanPieces(stickers, slots, match, invalidPartial) {
    const badSlots = new Set();
    const firstSlotByPiece = new Map();
    let hasDuplicate = false;
    let hasInvalid = false;
    const matches = slots.map((indices, slot) => {
        const colors = indices.map((index) => stickers[index]).filter((color) => color !== '_');
        if (colors.length !== indices.length) {
            if (invalidPartial?.(colors))
                badSlots.add(slot);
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
        }
        else {
            badSlots.add(firstSlot);
            badSlots.add(slot);
            hasDuplicate = true;
        }
        return piece;
    });
    return { matches, badSlots, hasDuplicate, hasInvalid };
}
