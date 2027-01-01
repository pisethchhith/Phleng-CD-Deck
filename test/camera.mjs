// node --no-warnings --experimental-vm-modules test/camera.mjs : action-following camera state transitions (go -> hold -> back -> null)
import assert from 'assert';
import fs from 'fs';
const src = fs.readFileSync(new URL('../scene/camera.js', import.meta.url), 'utf8');
const cfg = fs.readFileSync(new URL('../scene/config.js', import.meta.url), 'utf8');
const CAM = new Function('return ' + cfg.match(/export const CAM = (\{[\s\S]*?\});/)[1])();
const pure = src
  .match(/export function followStep[\s\S]*?return f;\n\}/)[0]
  .replaceAll('export ', '');
const followStep = new Function('CAM', pure + '\nreturn followStep;')(CAM);

let f = {kind: 'player', saved: {}, phase: 'go', released: 0, ref: 1};
f = followStep(f, 700, true);
assert.equal(f.phase, 'hold');
f = {...f, released: 1000};
assert.equal(followStep(f, 1400, false).phase, 'hold', 'waits full 0.5 s');
f = followStep(f, 1500, false);
assert.equal(f.phase, 'back', 'returns after 0.5 s hold');
assert.equal(followStep(f, 2400, true), null, 'clears after return glide');
console.log('camera: right');
