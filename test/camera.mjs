// node --no-warnings --experimental-vm-modules test/camera.mjs : mouse steering limits, close-up ±12° clamp, damping, and follow state transitions
import assert from 'assert';
import fs from 'fs';
const src = fs.readFileSync(new URL('../scene/camera.js', import.meta.url), 'utf8');
const cfg = fs.readFileSync(new URL('../scene/config.js', import.meta.url), 'utf8');
const camBlock = cfg.match(/export const CAM = (\{[\s\S]*?\});/)[1];
const CAM = new Function('return ' + camBlock)();
const pure = src
  .match(/export const dampK = [\s\S]*?return f;\n\}/)[0]
  .replace(/export let follow = null;\n/, 'let follow = null;\n')
  .replaceAll('export ', '');
const {dampK, steerTarget, steerEdgeDir, followStep} = new Function(
  'CAM',
  pure + '\nreturn {dampK, steerTarget, steerEdgeDir, followStep};'
)(CAM);

// Damping settles ~95% in 0.25 s, independent of frame rate (60 Hz vs 144 Hz)
const stepSim = hz => {
  let v = 0;
  const n = Math.round(hz * 0.25),
    dt = 0.25 / n;
  for (let i = 0; i < n; i++) v += (1 - v) * dampK(dt);
  return v;
};
const s60 = stepSim(60),
  s144 = stepSim(144);
assert(s60 > 0.94 && s60 < 0.96, '60 Hz ~95% settled in 0.25 s: ' + s60);
assert(Math.abs(s60 - s144) < 0.001, 'frame-rate independent: ' + s60 + ' vs ' + s144);

// Anchor-based steering: no jump at anchor, reaches both limits, respects direction
assert.equal(steerTarget(0.5, -0.5, 0.7, 0.5, 0.1, false), 0.1, 'no jump at anchor');
assert.equal(steerTarget(0, -0.5, 0.7, 0.5, 0.1, false), 0.7, 'left edge reaches max');
assert.equal(steerTarget(1, -0.5, 0.7, 0.5, 0.1, false), -0.5, 'right edge reaches min');
assert(steerTarget(0.8, -0.5, 0.7, 0.5, 0.1, false) < 0.1, 'mouse right decreases theta');

// Close-up clamps to ±12° around anchor
const twelve = (12 * Math.PI) / 180;
assert(Math.abs(steerTarget(0, -0.9, 0.9, 0.5, 0.0, true) - twelve) < 1e-6, 'close-up +12° limit');
assert(Math.abs(steerTarget(1, -0.9, 0.9, 0.5, 0.0, true) + twelve) < 1e-6, 'close-up -12° limit');

// Edge turning only over empty room
assert.equal(steerEdgeDir(0.02, false), 1, 'left edge turns left');
assert.equal(steerEdgeDir(0.98, false), -1, 'right edge turns right');
assert.equal(steerEdgeDir(0.5, false), 0, 'middle does not drift');
assert.equal(steerEdgeDir(0.02, true), 0, 'interactive object stops edge turn');

// Follow state transitions: go -> hold -> back -> null
let f = {kind: 'player', saved: {}, phase: 'go', released: 0, ref: 1};
f = followStep(f, 700, true);
assert.equal(f.phase, 'hold');
f = {...f, released: 1000};
assert.equal(followStep(f, 1400, false).phase, 'hold', 'waits full 0.5 s');
f = followStep(f, 1500, false);
assert.equal(f.phase, 'back', 'returns after 0.5 s hold');
assert.equal(followStep(f, 2400, true), null, 'clears after return glide');
console.log('camera: right');
