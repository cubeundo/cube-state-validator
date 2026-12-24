import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CENTER_INDICES_4X4,
  CORNERS_2X2,
  CORNERS_3X3,
  CORNERS_4X4,
  EDGES_3X3,
  VALID_FRAMES_2X2,
  WINGS_4X4,
  analyze2x2,
  getAutoFillColor,
  validate2x2,
  validate3x3,
  validate4x4,
  validateCube,
} from '../dist/index.js';

const layouts = [
  [2, validate2x2, CORNERS_2X2, 'RWBG YRYG WORO GBGY BOWW BYRO'],
  [3, validate3x3, CORNERS_3X3, 'RYOBWWWBG YGBBRWBGB GROOGWRRW YYROYYOGR GYOOOGWWG YOWRBBYRB'],
  [4, validate4x4, CORNERS_4X4,
    'BYWWYYGWYOWWYBWW GGGGYROOGBBBGGBO GYOOBYGBBGOYYRBO RWWYGRWYRWBRWWOB RRRRRRWWGGOOBBRB RROWGYRGOYBOYYOO'],
];

function solved(order, faces = 'WRGYOB') {
  return [...faces].flatMap((color) => Array(order ** 2).fill(color));
}

function blank(order) {
  return Array(6 * order ** 2).fill('_');
}

function setStickers(stickers, indices, colors) {
  indices.forEach((index, i) => { stickers[index] = colors[i]; });
}

function swapPieces(stickers, a, b) {
  a.forEach((index, i) => {
    [stickers[index], stickers[b[i]]] = [stickers[b[i]], stickers[index]];
  });
}

function twist(stickers, [a, b, c], direction = 1) {
  const colors = [stickers[a], stickers[b], stickers[c]];
  const rotation = direction === 1 ? [2, 0, 1] : [1, 2, 0];
  setStickers(stickers, [a, b, c], rotation.map((i) => colors[i]));
}

function flip(stickers, [a, b]) {
  [stickers[a], stickers[b]] = [stickers[b], stickers[a]];
}

function assertPhysical(result, kind, detail) {
  assert.equal(result.status, 'physical_parity_error');
  assert.equal(result.physicalKind, kind);
  assert.equal(result.physicalErrorKind, kind);
  assert.match(result.detail, detail);
  assert.equal(result.message, result.detail);
  assert.deepEqual(result.conflictIndices, []);
}

for (const [order, validate, corners, scramble] of layouts) {
  const label = `${order}x${order}`;

  test(`${label} solved state validates through both entry points`, () => {
    const stickers = Object.freeze(solved(order));
    const result = validate(stickers);
    const quota = order ** 2;
    assert.deepEqual(validateCube(order, stickers), result);
    assert.equal(result.status, 'ok');
    assert.equal(result.order, order);
    assert.equal(result.filled, quota * 6);
    assert.equal(result.total, quota * 6);
    assert.equal(result.quota, quota);
    assert.deepEqual(result.counts, { W: quota, Y: quota, G: quota, B: quota, O: quota, R: quota, _: 0 });
    assert.deepEqual(result.conflictIndices, []);
  });

  test(`${label} accepts an independently scrambled state`, () => {
    assert.equal(validate([...scramble.replaceAll(' ', '')]).status, 'ok');
  });

  test(`${label} classifies both directions of a single corner twist`, () => {
    for (const [direction, detail] of [[1, /\+120°/], [-1, /-120°/]]) {
      const stickers = solved(order);
      twist(stickers, corners[0], direction);
      assertPhysical(validate(stickers), 'twisted_corner', detail);
    }
  });

  test(`${label} accepts opposite corner twists that cancel`, () => {
    const stickers = solved(order);
    twist(stickers, corners[0]);
    twist(stickers, corners[1], -1);
    assert.equal(validate(stickers).status, 'ok');
  });

  test(`${label} reports incomplete input with accurate counts`, () => {
    const stickers = solved(order);
    stickers[0] = stickers[stickers.length - 1] = '_';
    const result = validate(stickers);
    assert.equal(result.status, 'incomplete');
    assert.equal(result.filled, stickers.length - 2);
    assert.equal(result.counts._, 2);
    assert.equal(result.physicalKind, null);
    assert.deepEqual(result.conflictIndices, []);
    assert.equal(getAutoFillColor(order, stickers), null);
  });

  test(`${label} flags an over-quota color before the cube is filled`, () => {
    const stickers = blank(order);
    stickers.fill('R', 0, order ** 2 + 1);
    const result = validate(stickers);
    assert.equal(result.status, 'sticker_error');
    assert.deepEqual(result.overColors, ['R']);
    assert.match(result.message, new RegExp(`Red ${order ** 2 + 1}/${order ** 2}`));
    for (let i = 0; i <= order ** 2; i += 1) assert.ok(result.conflictIndices.includes(i));
    assert.equal(getAutoFillColor(order, stickers), null);
  });

  test(`${label} highlights every slot of a duplicated corner on partial input`, () => {
    const stickers = blank(order);
    setStickers(stickers, corners[0], 'WRG');
    setStickers(stickers, corners[1], 'RGW');
    const result = validate(stickers);
    assert.equal(result.status, 'sticker_error');
    assert.deepEqual(result.badCorners, [0, 1]);
    assert.deepEqual(result.conflictIndices, [...corners[0], ...corners[1]].sort((a, b) => a - b));
  });

  test(`${label} suggests a sole remaining color for multiple blanks`, () => {
    const stickers = solved(order);
    stickers[0] = stickers[order ** 2 - 1] = '_';
    assert.equal(getAutoFillColor(order, stickers), 'W');
    const completed = stickers.map((color) => color === '_' ? 'W' : color);
    assert.equal(validate(completed).status, 'ok');
    assert.equal(getAutoFillColor(order, completed), null);
  });

  test(`${label} rejects incorrect sticker count and unknown colors`, () => {
    assert.throws(() => validate([]), RangeError);
    assert.throws(() => getAutoFillColor(order, []), RangeError);
    const stickers = solved(order);
    stickers[0] = 'X';
    assert.throws(() => validate(stickers), /Unknown sticker color at index 0/);
    assert.throws(() => getAutoFillColor(order, stickers), /Unknown sticker color at index 0/);
    delete stickers[0];
    assert.throws(() => validate(stickers), /Unknown sticker color at index 0/);
  });
}

test('2x2 infers all 24 distinct right-handed frames', () => {
  assert.equal(VALID_FRAMES_2X2.length, 24);
  const keys = new Set(VALID_FRAMES_2X2.map((frame) => frame.urf));
  assert.equal(keys.size, 24);
  assert.ok(keys.has('GRY'));
  assert.ok(!keys.has('WGR'));
  for (const { U, R, F, D, L, B, urf } of VALID_FRAMES_2X2) {
    const result = analyze2x2(solved(2, [U, R, F, D, L, B]));
    assert.equal(result.validation.status, 'ok');
    assert.equal(result.frame?.urf, urf);
    assert.deepEqual(result.cp, [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(result.co, [0, 0, 0, 0, 0, 0, 0]);
  }
});

test('2x2 accepts a two-corner swap and reports its permutation', () => {
  const stickers = solved(2);
  swapPieces(stickers, CORNERS_2X2[0], CORNERS_2X2[3]);
  const result = analyze2x2(stickers);
  assert.equal(result.validation.status, 'ok');
  assert.deepEqual(result.cp, [3, 1, 2, 0, 4, 5, 6]);
});

test('2x2 rejects a reflected color scheme with full color quotas', () => {
  const result = analyze2x2(solved(2, 'WRBYOG'));
  assert.equal(result.validation.status, 'sticker_error');
  assert.match(result.validation.message, /Mirrored color scheme/);
  assert.deepEqual(result.validation.overColors, []);
  assert.equal(result.validation.conflictIndices.length, 24);
  assert.equal(result.frame, null);
  assert.equal(result.cp, null);
  assert.equal(result.co, null);
});

test('2x2 rejects a twist of the anchor corner itself', () => {
  const stickers = solved(2);
  twist(stickers, CORNERS_2X2[6]);
  assertPhysical(validate2x2(stickers), 'twisted_corner', /\+120°/);
});

test('2x2 detects opposite colors in a partially entered anchor', () => {
  const stickers = blank(2);
  setStickers(stickers, CORNERS_2X2[6], 'WY_');
  const result = validate2x2(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.badCorners, [6]);
  assert.deepEqual(result.conflictIndices, [14, 18, 23]);
});

test('2x2 detects an invalid complete anchor and preserves its diagnostic', () => {
  const stickers = blank(2);
  setStickers(stickers, CORNERS_2X2[6], 'YYO');
  const result = validate2x2(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.match(result.message, /Invalid anchor corner/);
  assert.deepEqual(result.conflictIndices, [14, 18, 23]);
});

test('2x2 can report a frame before the remaining corners are entered', () => {
  const stickers = blank(2);
  setStickers(stickers, CORNERS_2X2[6], 'YBO');
  const result = analyze2x2(stickers);
  assert.equal(result.validation.status, 'incomplete');
  assert.equal(result.frame?.urf, 'WRG');
  assert.equal(result.cp, null);
  assert.equal(result.co, null);
});

test('3x3 rejects a single flipped edge', () => {
  const stickers = solved(3);
  flip(stickers, EDGES_3X3[1]);
  assertPhysical(validate3x3(stickers), 'flipped_edge', /Single edge flipped/);
});

test('3x3 accepts two edge flips', () => {
  const stickers = solved(3);
  flip(stickers, EDGES_3X3[0]);
  flip(stickers, EDGES_3X3[1]);
  assert.equal(validate3x3(stickers).status, 'ok');
});

test('3x3 rejects a corner-only swap', () => {
  const stickers = solved(3);
  swapPieces(stickers, CORNERS_3X3[0], CORNERS_3X3[3]);
  assertPhysical(validate3x3(stickers), 'parity_swap', /parity mismatch/);
});

test('3x3 rejects an edge-only swap', () => {
  const stickers = solved(3);
  swapPieces(stickers, EDGES_3X3[0], EDGES_3X3[1]);
  assertPhysical(validate3x3(stickers), 'parity_swap', /parity mismatch/);
});

test('3x3 accepts matching odd corner and edge permutations', () => {
  const stickers = solved(3);
  swapPieces(stickers, CORNERS_3X3[0], CORNERS_3X3[3]);
  swapPieces(stickers, EDGES_3X3[0], EDGES_3X3[1]);
  assert.equal(validate3x3(stickers).status, 'ok');
});

test('3x3 highlights a misplaced fixed center', () => {
  const stickers = blank(3);
  stickers[4] = 'R';
  const result = validate3x3(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.conflictIndices, [4]);
  assert.match(result.message, /1 center invalid/);
});

test('3x3 identifies duplicate edges even when their color orders differ', () => {
  const stickers = blank(3);
  setStickers(stickers, EDGES_3X3[0], 'WR');
  setStickers(stickers, EDGES_3X3[1], 'RW');
  const result = validate3x3(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.badEdges, [0, 1]);
  assert.deepEqual(result.conflictIndices, [5, 7, 10, 19]);
});

test('4x4 reports center quota failure even with correct overall color quotas', () => {
  const stickers = solved(4);
  flip(stickers, [5, 33]);
  const result = validate4x4(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.overColors, []);
  assert.match(result.message, /Center counts need 4 per color/);
  assert.deepEqual(result.badEdges, [0]);
  assert.deepEqual(result.conflictIndices, [5, 13, 33, 37, 38, 41, 42]);
});

test('4x4 detects a fifth center of one color on a partial cube', () => {
  const stickers = blank(4);
  const centers = CENTER_INDICES_4X4.slice(0, 5);
  setStickers(stickers, centers, 'WWWWW');
  const result = validate4x4(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.overColors, []);
  assert.deepEqual(result.conflictIndices, centers);
});

test('4x4 identifies both slots of a duplicate directed wing', () => {
  const stickers = blank(4);
  setStickers(stickers, WINGS_4X4[0], 'WG');
  setStickers(stickers, WINGS_4X4[2], 'WG');
  const result = validate4x4(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.badEdges, [0, 2]);
  assert.deepEqual(result.conflictIndices, [11, 13, 17, 33]);
  assert.match(result.message, /Duplicate edge pair/);
});

test('4x4 rejects flipping a single wing in place', () => {
  const stickers = solved(4);
  flip(stickers, WINGS_4X4[0]);
  const result = validate4x4(stickers);
  assert.equal(result.status, 'sticker_error');
  assert.deepEqual(result.badEdges, [0, 1]);
  assert.deepEqual(result.conflictIndices, [13, 14, 33, 34]);
});

test('4x4 accepts flipping both wings of one reduced edge', () => {
  const stickers = solved(4);
  flip(stickers, WINGS_4X4[0]);
  flip(stickers, WINGS_4X4[1]);
  assert.equal(validate4x4(stickers).status, 'ok');
});

test('4x4 accepts swapping two reduced edges', () => {
  const stickers = solved(4);
  swapPieces(stickers, WINGS_4X4[0], WINGS_4X4[2]);
  swapPieces(stickers, WINGS_4X4[1], WINGS_4X4[3]);
  assert.equal(validate4x4(stickers).status, 'ok');
});

test('4x4 accepts all 24 whole-cube orientations', () => {
  for (const { U, R, F, D, L, B } of VALID_FRAMES_2X2) {
    assert.equal(validate4x4(solved(4, [U, R, F, D, L, B])).status, 'ok');
  }
});

test('quota-only auto-fill can suggest a color for a locally invalid state', () => {
  const stickers = solved(3);
  flip(stickers, [4, 13]);
  stickers[0] = '_';
  assert.equal(validateCube(3, stickers).status, 'sticker_error');
  assert.equal(getAutoFillColor(3, stickers), 'W');
});

test('public order-based APIs reject unsupported and nonnumeric orders', () => {
  for (const order of [1, 5, '3', NaN]) {
    assert.throws(() => validateCube(order, []), RangeError);
    assert.throws(() => getAutoFillColor(order, []), RangeError);
  }
});

test('public APIs reject array-like inputs even at the expected length', () => {
  const stickers = solved(2).join('');
  assert.throws(() => validateCube(2, stickers), TypeError);
  assert.throws(() => getAutoFillColor(2, stickers), TypeError);
});
