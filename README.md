# cube-state-validator

Check whether a 2×2, 3×3, or 4×4 sticker state is physically solvable. This
MIT-licensed TypeScript library runs locally with zero runtime dependencies
and returns English diagnostics with zero-based sticker indices. Try the
interactive version at [CubeUndo](https://cubeundo.com/).

## Install

```sh
npm install cube-state-validator
```

Import the package from an ES module. TypeScript declarations are included.

## Quick start

```ts
import { getAutoFillColor, validateCube, type StickerColor } from 'cube-state-validator';

const stickers: StickerColor[] = [
  'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', '_', // U
  'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', // R
  'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', // F
  'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', // D
  'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', // L
  'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', // B
];

const color = getAutoFillColor(3, stickers); // 'W'
const completed = stickers.map((sticker) => sticker === '_' && color ? color : sticker);
const result = validateCube(3, completed);
console.log(result.status); // 'ok'
```

### Sticker layout

Pass a flat array of exactly `6 * order * order` entries. Concatenate the
faces in **U, R, F, D, L, B** order. Read each face from its upper-left
sticker, left to right and top to bottom, as viewed from outside that face.
With U above F, the top rows of R, F, L, and B touch U. The bottom row of U
and the top row of D touch F.

Use uppercase `W` (white), `Y` (yellow), `G` (green), `B` (blue), `O`
(orange), and `R` (red). Use `_` for an unentered sticker. The standard
solved face colors are `W R G Y O B` in face order. For 3×3, orient the cube
to those fixed center colors before reading the faces.

### Physical invariants

| Order | Quotas and centers | Pieces and orientations | Permutation |
| --- | --- | --- | --- |
| 2×2 | 24 stickers, 4 per color. The down-back-left corner determines one of 24 right-handed reference frames. | All eight chiral corners appear once. Corner twists sum to 0 modulo 3. A reflected color scheme fails the handedness check. | Both corner permutation parities are legal. An isolated swap of two untwisted corners can be valid. |
| 3×3 | 54 stickers, 9 per color. The six fixed centers follow the standard face colors. | All eight chiral corners and twelve edges appear once. Corner twists sum to 0 modulo 3 and edge flips sum to 0 modulo 2. | Corner and edge permutations have matching parity. |
| 4×4 | 96 stickers, 16 per color. Each color occupies four of the 24 center positions. | All eight chiral corners and 24 directed wings appear once. Corner twists sum to 0 modulo 3. | Color-identical centers are interchangeable. Reduced-edge parity cases, including a flipped edge pair or a swap of two edge pairs, can be valid. |

## API

- `validateCube(order, stickers)` accepts order `2 | 3 | 4` and returns a
  `ValidationResult`. `validate2x2(stickers)`, `validate3x3(stickers)`, and
  `validate4x4(stickers)` return the same result for the specified order.
- `analyze2x2(stickers)` returns `{ validation, frame, cp, co }`. The
  reference frame contains the color of each face and a three-letter `urf`
  identifier. It is available once the anchor determines a right-handed
  frame. For valid complete states, `cp` gives piece IDs from 0 to 6 and
  `co` gives their orientations from 0 to 2, in slot order URF, UFL, ULB,
  UBR, DFR, DLF, DRB. Otherwise `cp` and `co` are `null`.
- `getAutoFillColor(order, stickers)` returns the sole color below quota
  when the other five are at quota, or `null`. This helper checks color
  counts. Validate the completed state before using it.

Each function accepts a readonly sticker array. An unsupported order or
wrong sticker count throws `RangeError`. A non-array input or unknown
sticker value throws `TypeError`.

### Validation results

| `status` | Meaning |
| --- | --- |
| `ok` | The complete state satisfies the invariants for its order. |
| `incomplete` | Some stickers are blank. The checks on entered stickers found no conflict yet. |
| `sticker_error` | An entered color count, center, or piece conflicts with the order's rules. This can be reported while the cube is partial. |
| `physical_parity_error` | A complete state with valid pieces fails a global twist, flip, or permutation invariant. |

- `message` and `detail` contain the same English diagnostic.
  `physicalKind` and `physicalErrorKind` contain the same value
  (`twisted_corner`, `flipped_edge`, `parity_swap`, or `null`).
- `conflictIndices` lists sorted, unique sticker indices for local
  conflicts and all stickers of any over-quota color. `badIndices` lists
  local conflicts only. A global physical error leaves both arrays empty
  because the invariant applies to the whole state.
- `badCorners` and `badEdges` are indices into the exported
  `CORNERS_2X2`, `CORNERS_3X3`, `CORNERS_4X4`, `EDGES_3X3`, and
  `WINGS_4X4` slot tables, as applicable.
- `counts` includes all six colors and the blank marker. `overColors`,
  `filled`, `total`, `quota`, and `order` describe input progress. The
  package also exports `FACE_NAMES`, `FACE_TO_COLOR`, `COLOR_TO_FACE`,
  `COLOR_NAMES`, `COLOR_CODES`, `OPPOSITE_COLOR`, `STICKER_COUNTS`,
  `CENTER_INDICES_3X3`, `CENTER_INDICES_4X4`, and `VALID_FRAMES_2X2`.

## Build from source

With Node.js 24, run `npm install`, `npm run build`, and `npm test` from
this directory. The tests import the generated JavaScript in `dist/`.

## Online tools

Enter stickers interactively with [CubeUndo's 3×3 tool](https://cubeundo.com/),
the [2×2 cube solver](https://cubeundo.com/2x2-cube-solver), or the
[4×4 cube solver](https://cubeundo.com/4x4-cube-solver).

Released under the [MIT License](LICENSE).
