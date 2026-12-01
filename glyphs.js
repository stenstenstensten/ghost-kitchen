// Shared by the sketch (tower-module-portrait.js) and the website (website.js):
// the dot alphabet and the step cartoons. Load this before either of them.
// Add new cartoons here.

// 4 rows of 3 dots per letter (the same 3 x 4 as the sketch's grid), 1 = dot.
// B, E, S (3 x 5), N (4 x 4) and M, W (5 x 4) break the rule to read better
let pixelFont = {
  A: ['010', '101', '111', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['111', '100', '100', '111'],
  D: ['110', '101', '101', '110'],
  E: ['111', '100', '111', '100', '111'],
  F: ['111', '100', '110', '100'],
  G: ['111', '100', '101', '111'],
  H: ['101', '111', '101', '101'],
  I: ['111', '010', '010', '111'],
  J: ['001', '001', '101', '111'],
  K: ['101', '110', '110', '101'],
  L: ['100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001'],
  N: ['1001', '1101', '1011', '1001'],
  O: ['111', '101', '101', '111'],
  P: ['111', '101', '111', '100'],
  Q: ['111', '101', '111', '001'],
  R: ['111', '101', '110', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010'],
  U: ['101', '101', '101', '111'],
  V: ['101', '101', '101', '010'],
  W: ['10001', '10101', '11011', '10001'],
  X: ['101', '010', '010', '101'],
  Y: ['101', '101', '010', '010'],
  Z: ['111', '011', '110', '111'],
}

// each cartoon: a grid of letters (one per square, '.' = empty) and the
// [hue, saturation, brightness] each letter stands for
let cartoons = {
  lemon: {
    grid: [
      '...g.g...',
      '..yyyyy..',
      '.yhyyyyy.',
      'dyyyyyyyd',
      '.yyyyyyy.',
      '..yyyyy..',
    ],
    colours: { g: [110, 60, 55], y: [52, 85, 98], d: [46, 90, 86], h: [56, 30, 100] },
  },
  herbs: {
    grid: [
      '...g...',
      '.g.g.g.',
      'gg.s.gg',
      '.g.s.g.',
      'gg.s.gg',
      '...s...',
      '..bbb..',
      '...s...',
    ],
    colours: { g: [105, 60, 55], s: [100, 55, 38], b: [30, 50, 45] },
  },
  bowl: {
    grid: [
      '.pppppp.',
      'wwwwwwww',
      '.bbbbbb.',
      '..bbbb..',
      '...ff...',
    ],
    colours: { p: [10, 35, 85], w: [210, 20, 85], b: [210, 30, 70], f: [210, 25, 58] },
  },
  tray: {
    grid: [
      '.mm.mm.mm.',
      '.mm.mm.mm.',
      'llllllllll',
      'tttttttttt',
    ],
    colours: { m: [15, 40, 80], l: [220, 8, 75], t: [220, 10, 55] },
  },
  pan: {
    grid: [
      '...m.m.m..',
      'hhkkkkkkhh',
      '..kkkkkk..',
      '...kkkk...',
    ],
    colours: { m: [20, 60, 50], h: [25, 50, 38], k: [220, 15, 28] },
  },
  garlic: {
    grid: [
      '...t...',
      '...c...',
      '..ccc..',
      '.cscsc.',
      'ccscscc',
      '.cscsc.',
      '..rrr..',
    ],
    colours: { t: [35, 30, 70], c: [45, 12, 95], s: [40, 22, 80], r: [35, 40, 60] },
  },
  pot: {
    grid: [
      '....kk....',
      '.llllllll.',
      'hpppppppph',
      '.pppppppp.',
      '.pppppppp.',
      '..pppppp..',
    ],
    colours: { k: [220, 12, 30], l: [220, 12, 42], h: [220, 10, 30], p: [220, 12, 62] },
  },
  carrot: {
    grid: [
      '.g.g.',
      '..g..',
      'ooooo',
      'ooooo',
      '.ooo.',
      '.ooo.',
      '..o..',
      '..o..',
    ],
    colours: { g: [105, 60, 50], o: [25, 85, 95] },
  },
  celery: {
    grid: [
      'g.gg.g',
      '.gggg.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
    ],
    colours: { g: [100, 60, 50], c: [85, 40, 80], d: [85, 48, 68] },
  },
  stock: {
    grid: [
      '.sggggg.',
      '..ggggg.',
      '..aaaaah',
      '..aaaaah',
      '..aaaaa.',
      '...aaa..',
    ],
    colours: { s: [210, 15, 85], g: [210, 15, 88], a: [35, 70, 85], h: [210, 15, 68] },
  },
  pasta: {
    grid: [
      '....a....',
      '...b.a...',
      '..a.b.a..',
      '.b.a.b.a.',
    ],
    colours: { a: [42, 45, 90], b: [38, 55, 78] },
  },
  meatballs: {
    grid: [
      '..mmm..',
      '..hmm..',
      '..mmm..',
      'mmm.mmm',
      'hmm.hmm',
      'mmm.mmm',
    ],
    colours: { m: [20, 55, 55], h: [25, 35, 75] },
  },
  zucchini: {
    grid: [
      '.zzzzzzzz.',
      'szlzlzlzzf',
      '.zzzzzzzz.',
    ],
    colours: { z: [120, 60, 40], l: [110, 40, 62], s: [35, 50, 40], f: [55, 70, 85] },
  },
  chilli: {
    grid: [
      '.g..',
      '.gg.',
      'rrr.',
      'rhr.',
      'rrr.',
      '.rr.',
      '.rr.',
      '..r.',
    ],
    colours: { g: [110, 60, 45], r: [2, 85, 85], h: [8, 50, 100] },
  },
  spices: {
    grid: [
      '.kkkk.',
      '.kkkk.',
      'gggggg',
      'gllllg',
      'grrrrg',
      'grrrrg',
      '.gggg.',
    ],
    colours: { k: [220, 15, 30], g: [200, 12, 88], l: [45, 20, 96], r: [15, 80, 78] },
  },
  lentils: {
    grid: [
      '..oooo..',
      '.oodooo.',
      'wwwwwwww',
      '.bbbbbb.',
      '..bbbb..',
    ],
    colours: { o: [18, 80, 90], d: [15, 85, 70], w: [40, 15, 92], b: [40, 25, 80] },
  },
  mushroom: {
    grid: [
      '..bbbb..',
      '.bbsbbb.',
      'bbbbbsbb',
      'bbbbbbbb',
      '.uuuuuu.',
      '...cc...',
      '..cccc..',
    ],
    colours: { b: [25, 55, 50], s: [30, 30, 75], u: [35, 30, 75], c: [40, 15, 92] },
  },
  beetroot: {
    grid: [
      'g....g',
      '.g..g.',
      '..ss..',
      '.bbbb.',
      'bhbbbb',
      'bbbbbb',
      '.bbbb.',
      '..bb..',
      '..b...',
    ],
    colours: { g: [110, 55, 45], s: [330, 65, 50], b: [330, 70, 45], h: [330, 45, 65] },
  },
  onion: {
    grid: [
      '..dd..',
      '.pppp.',
      'plpplp',
      'plpplp',
      'plpplp',
      '.pppp.',
      '..rr..',
    ],
    colours: { d: [320, 50, 45], p: [320, 50, 55], l: [320, 35, 72], r: [35, 40, 60] },
  },
  flour: {
    grid: [
      '.ffff.',
      '.kkkk.',
      'bbbbbb',
      'bwwwwb',
      'bwwwwb',
      'bbbbbb',
      'bbbbbb',
    ],
    colours: { f: [45, 8, 96], k: [35, 45, 65], b: [35, 40, 80], w: [45, 15, 98] },
  },
  rocket: {
    grid: [
      '...g...',
      '..ggg..',
      'g.gdg.g',
      'gggdggg',
      '.ggdgg.',
      'g.gdg.g',
      '..gdg..',
      '...s...',
    ],
    colours: { g: [100, 60, 50], d: [100, 65, 38], s: [90, 30, 75] },
  },
  yoghurt: {
    grid: [
      '...ww...',
      '.wwwwww.',
      'tttttttt',
      '.bbbbbb.',
      '..bbbb..',
    ],
    colours: { w: [50, 5, 98], t: [15, 40, 80], b: [15, 50, 70] },
  },
}
