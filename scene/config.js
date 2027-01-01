// Sizes, places, rooms and cameras: numbers only, nothing is drawn here. 1 unit = 10 cm

export const KH = '"Kantumruy Pro",system-ui,sans-serif';
export const LAB = '"Archivo Narrow","Arial Narrow",sans-serif',
  MARK = 'Michroma,"Arial Black",sans-serif';
export const BANDS = [31, 63, 87, 125, 175, 250, 350, 500, 700, 1000, 1400, 2000, 2800, 4000, 5600, 8000, 11200, 16000],
  SEVEN = [1, 4, 6, 9, 12, 14, 17], // the bands in the middle of the seven rockers of the other equalizer
  RANGE = 15; // equalizer: hertz, and dB either way
export const hz = f => (f < 1000 ? String(f) : f / 1000 + 'k');
export const W = 4.3,
  F = 1.8,
  REVERB = [0.15, 0.9], // the stack from below: where each machine stands and how high it is
  AMP = [1.2, 1.6],
  EQ = [2.95, 1.3],
  SPECTRUM = [4.4, 0.95],
  CD = [5.5, 1.1];
export const RX = 3.52,
  RTOP = 2.98,
  PER = 12,
  BOX = PER * 2,
  CELL = 15,
  CELLS = [-4.94, -2.897, 2.954, 4.997]; // storage box: centre x, top surface, discs per tier

/* The wooden stand for the CD that is out: how high its front step lies above the box, how much higher the back one is, how far that is behind, and half the shift between two cases on it. `turn`: the way it faces with one case and with two */
export const STAND = {base: 0.17, step: 0.12, behind: 0.22, apart: 0.35, turn: [-0.1, -0.75]};
/* Rooms: each is built around the same cabinet. The hi-fi itself never changes. */

export const ROOMS = {
  modern: {
    name: 'Modern',
    bg: '#4a2411',
    key: ['#ffe6cb', 1.35],
    lamp: ['#ffb57a', 13],
    wash: 0.3,
    view: [13.6, 13.6, 3, 1.2],
    sides: [1, 1]
  },
  vintage: {
    name: 'Vintage',
    bg: '#b9b0a2',
    key: ['#fff0de', 1.05],
    lamp: ['#ffe9cf', 6],
    wash: 0.22,
    view: [13.6, 13.8, 1.75, 1.2],
    sides: [1.32, 0.86],
    inside: [-9.9, 10.9]
  }
};

/* Cameras, as in a driving game: how much of the scene is in the picture (width, height, the height it looks at), how far you may zoom out, and the lens. Each starts from its own side (x, y, z towards the camera) and you look around freely from there; Normal is the view of the room itself */
export const SHOTS = {
  close: {name: 'Close-up', view: [11, 7.7, 2.15, 2.2, 25], from: [0, 0.071, 1]},
  normal: {name: 'Normal', from: [-0.2, 0.27, 1]},
  wide: {name: 'Wide', view: [27, 19, 3.4, 1.15, 42], from: [-0.2, 0.27, 1]}
};
/* Camera steering (Part A) and action following (Part B) timings and limits */
export const CAM = {
  settle: 0.085, // seconds: ~95% settled in 0.25 s at any frame rate
  edge: 0.06, // outer 6% left/right edge zone turns slowly until the orbit limit
  edgeSpeed: 0.35, // rad/s while resting at an edge
  closeHalf: (12 * Math.PI) / 180, // ±12° in Close-up so small print stays readable
  goMs: 700, // glide to the action
  holdMs: 500, // wait after movement ends
  backMs: 900 // glide back to the user's saved view
};

/* Room for a CD at place `to`: its row moves up towards the nearest gap; in a full row it changes places with the CD that stands there */
export const rowOf = i => (i < 24 ? (i / 12) | 0 : 2 + (((i - 24) / 15) | 0));
export function makeRoom(all, me, to) {
  const from = me.at,
    there = new Map(all.filter(x => x !== me).map(x => [x.at, x]));
  me.at = to;
  if (!there.has(to)) return;
  let gap = -1;
  for (let i = 0; i < 144; i++)
    if (
      rowOf(i) === rowOf(to) &&
      !there.has(i) &&
      (gap < 0 || Math.abs(i - to) < Math.abs(gap - to) || (i === from && Math.abs(i - to) === Math.abs(gap - to)))
    )
      gap = i;
  if (gap < 0) {
    there.get(to).at = from;
    return;
  }
  const d = gap < to ? 1 : -1;
  for (let i = gap + d; i !== to + d; i += d) there.get(i).at = i - d;
}
