// Your own photo of a cover: crop it and pull it straight
import './gallery.js';
import {canvas} from '../scene/textures.js';
import {art, racks, wear} from './artwork/art.js';
import {img} from './files.js';
import {$, clamp, store} from './helpers.js';
import {db, discs, save, setDiscs} from './library.js';
import {leave, lidTo, putBack, run, setToken, shownCD, token} from './player.js';
import {S, tween} from './stage.js';
import {say, st} from './state.js';

/* Your own scan or phone photo: drag the four corners onto the cover's corners and it is pulled straight */
const SIDES = {cover: ['Front cover', 760, 750], backPic: ['Back cover', 880, 764], discPic: ['Disc', 640, 640]};
let shot = null;
const pickPhoto = key => {
  $('photo').dataset.side = key;
  $('photo').click();
};
$('newcover').onclick = () => pickPhoto('cover');
$('newback').onclick = () => pickPhoto('backPic');
$('newdisc').onclick = () => pickPhoto('discPic');
$('photo').onchange = async e => {
  const f = e.target.files[0],
    key = e.target.dataset.side,
    u = f && URL.createObjectURL(f);
  e.target.value = '';
  if (!f || !st.disc) return;
  try {
    const im = await img(u),
      k = Math.min(1, 1800 / Math.max(im.width, im.height)),
      g = canvas(Math.round(im.width * k), Math.round(im.height * k), true);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, g.canvas.width, g.canvas.height);
    shot = {g, key, disc: shownCD()};
  } catch {
    return say('That picture can’t be read. Use a JPEG or PNG. iPhone HEIC photos need converting first.', 8000);
  } finally {
    URL.revokeObjectURL(u);
  }
  $('croph').textContent = SIDES[key][0];
  $('crophelp').textContent =
    key === 'discPic'
      ? 'Drag the four corners so the disc just touches every side of the frame. The picture below shows the result.'
      : 'Drag the four corners onto the corners of the cover. The picture below shows the result.';
  frameShot();
  $('cropdlg').showModal();
};
function frameShot() {
  // a picture that already has the cover's shape starts uncropped
  const {width: w, height: h} = shot.g.canvas,
    [, a, b] = SIDES[shot.key],
    m = Math.abs(w / h / (a / b) - 1) < 0.08 ? 0 : 0.1;
  shot.data = shot.g.getImageData(0, 0, w, h).data;
  shot.pts = [
    [m, m],
    [1 - m, m],
    [1 - m, 1 - m],
    [m, 1 - m]
  ];
  const o = $('cropout');
  o.width = 264;
  o.height = Math.round((264 * b) / a);
  const c = $('cropview');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(shot.g.canvas, 0, 0);
  $('cropbox').style.cssText = `aspect-ratio:${w}/${h};width:min(100%,${((38 * w) / h).toFixed(1)}vh)`;
  corners();
}
function corners() {
  shot.pts.forEach(([x, y], i) => {
    const b = $('cropbox').querySelectorAll('button')[i];
    b.style.left = x * 100 + '%';
    b.style.top = y * 100 + '%';
  });
  $('cropline').setAttribute('points', shot.pts.map(p => p.map(v => v * 100).join()).join(' '));
  straighten($('cropout').getContext('2d'));
}
function straighten(out) {
  // perspective: maps the output rectangle onto the four corners in the photo
  const W = out.canvas.width,
    H = out.canvas.height,
    w = shot.g.canvas.width,
    h = shot.g.canvas.height,
    [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = shot.pts.map(([x, y]) => [x * (w - 1), y * (h - 1)]),
    s = shot.data,
    o = out.createImageData(W, H),
    d = o.data;
  const ax = x1 - x2,
    bx = x3 - x2,
    ay = y1 - y2,
    by = y3 - y2,
    sx = x0 - x1 + x2 - x3,
    sy = y0 - y1 + y2 - y3,
    q = ax * by - bx * ay || 1e-9,
    g = (sx * by - bx * sy) / q,
    k = (ax * sy - sx * ay) / q,
    a = x1 - x0 + g * x1,
    b = x3 - x0 + k * x3,
    c = y1 - y0 + g * y1,
    e = y3 - y0 + k * y3;
  for (let j = 0, n = 0; j < H; j++)
    for (let i = 0; i < W; i++, n += 4) {
      const u = (i + 0.5) / W,
        v = (j + 0.5) / H,
        z = g * u + k * v + 1,
        X = clamp((a * u + b * v + x0) / z, 0, w - 1.001),
        Y = clamp((c * u + e * v + y0) / z, 0, h - 1.001),
        l = X | 0,
        t = Y | 0,
        fx1 = X - l,
        fy1 = Y - t,
        p = (t * w + l) * 4,
        r = p + w * 4;
      for (let m = 0; m < 3; m++)
        d[n + m] = (s[p + m] * (1 - fx1) + s[p + 4 + m] * fx1) * (1 - fy1) + (s[r + m] * (1 - fx1) + s[r + 4 + m] * fx1) * fy1;
      d[n + 3] = 255;
    }
  out.putImageData(o, 0, 0);
}
[...$('cropbox').querySelectorAll('button')].forEach((b, i) => {
  const to = (x, y) => {
    shot.pts[i] = [clamp(x, 0, 1), clamp(y, 0, 1)];
    corners();
  };
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId);
  };
  b.onpointermove = e => {
    if (!b.hasPointerCapture(e.pointerId)) return;
    const r = $('cropbox').getBoundingClientRect();
    to((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  b.onkeydown = e => {
    const m = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
    if (m) {
      e.preventDefault();
      to(shot.pts[i][0] + m[0] * 0.003, shot.pts[i][1] + m[1] * 0.003);
    }
  };
});
$('cropturn').onclick = () => {
  const c = shot.g.canvas,
    g = canvas(c.height, c.width, true);
  g.translate(c.height, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(c, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  shot.g = g;
  frameShot();
};
$('cropno').onclick = () => $('cropdlg').close();
$('cropok').onclick = async () => {
  const {key, disc: D} = shot,
    [name, w, h] = SIDES[key],
    g = canvas(w, h);
  straighten(g);
  D[key] = g.canvas.toDataURL('image/jpeg', 0.9);
  (D.mine ??= {})[key] = true;
  $('cropdlg').close();
  await art(D, true);
  const ok = await save(D);
  if (shownCD() === D) wear(D);
  racks();
  say(ok ? `${name} changed` : `${name} changed, but the browser had no room to remember it`, 4000);
  if (key !== 'discPic' && shownCD() === D && S.out && !st.busy && st.loc !== 'none')
    run(async () => {
      if (st.loc === 'case') await lidTo(0);
      await tween('flip', key === 'backPic' ? 1 : 0, 650);
    }); // turn the case to the side that changed
};
$('del').onclick = async e => {
  if (e.target.textContent !== 'Remove it for good?') {
    e.target.textContent = 'Remove it for good?';
    return;
  }
  const D = shownCD(),
    v = st.view;
  if (!v) setToken(token + 1);
  if (!(await run(v ? leave : putBack))) return;
  D.urls?.forEach(u => URL.revokeObjectURL(u));
  setDiscs(discs.filter(d => d !== D));
  try {
    await db.del(D.id);
  } catch {
    /* memory only */
  }
  if (D.id === 'rhm257') store.set('nofather', true);
  racks();
};
