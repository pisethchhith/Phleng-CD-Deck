// Films the turning disc in a YouTube video and rebuilds it
import {live} from './sources.js';
import {canvas} from '../scene/textures.js';
import {tone} from './amplifier.js';
import {art, racks, wear} from './artwork/art.js';
import {findCards, ytPic} from './artwork/find-covers.js';
import {$, node, wait} from './helpers.js';
import {save} from './library.js';
import {shownCD} from './player.js';
import {st} from './state.js';
import {src, yt} from './youtube.js';

/* ---------- studying the video ---------- */
/* Front and back covers are read from the video's picture (see art). In many album videos the disc turns behind the covers: the shared
   tab is filmed for one turn, and the parts that pass through the gaps are put together into the whole disc. Done while a CD is being
   added, with the video silent and the CD still in its case; playing never starts it. */
export async function study() {
  const D = st.disc;
  if (
    !D ||
    D.kind !== 'yt' ||
    D.list ||
    D.discPic ||
    (D.studied || 0) > 1 ||
    live.study ||
    !live.s ||
    src() !== yt ||
    !yt.ready ||
    st.loc !== 'case' ||
    st.busy
  )
    return;
  const track = live.s.getVideoTracks()[0];
  if (!track || track.readyState !== 'live') return;
  live.study = true;
  const calmDown = () => track.applyConstraints({width: 320, frameRate: 1}).catch(() => {}),
    here = () => live.study && st.disc === D && track.readyState === 'live';
  let seen = null;
  try {
    seen = findCards(await ytPic(D.yt));
  } catch {
    /* no picture */
  }
  if (!seen || !here()) {
    if (!seen) {
      D.studied = 9;
      save(D);
      calmDown();
    }
    live.study = false;
    return;
  }
  const box = $('study'),
    v = document.createElement('video');
  v.muted = true;
  v.srcObject = new MediaStream([track]);
  let msg = 'Something interrupted it, so the front cover is used. Add the link again to retry.',
    ok = false;
  try {
    await track.applyConstraints({width: {ideal: 1920}, height: {ideal: 1200}, frameRate: 15}).catch(() => {});
    $('studypics').replaceChildren(
      ...[
        [D.cover, 'Front cover'],
        [D.backPic, D.backPic ? 'Back cover' : 'Back designed']
      ]
        .filter(x => x[0])
        .map(([u, t]) => node('figure', {}, node('img', {src: u, alt: ''}), node('figcaption', {textContent: t})))
    );
    $('studymsg').textContent = 'Looking for the disc behind the covers';
    $('app').classList.add('studying');
    box.hidden = false;
    await v.play();
    yt.waking = false;
    tone();
    yt.play();
    for (let i = 0; i < 80 && here() && yt.p.getPlayerState() !== 1; i++) await wait(100);
    await wait(4500); // YouTube's own title and buttons fade first
    const K = 1024,
      H = 576,
      N = 544,
      X0 = 240,
      Y0 = 16,
      whole = canvas(K, H, true),
      g = canvas(N, N, true),
      grab = () => {
        const r = $('monitor').getBoundingClientRect(),
          k = v.videoWidth / innerWidth;
        return [r.x * k, r.y * k, r.width * k, r.height * k];
      };
    let c = null;
    for (let i = 0; i < 5 && !c && here(); i++) {
      whole.drawImage(v, ...grab(), 0, 0, K, H);
      c = findCards(whole.canvas);
      if (!c) await wait(700);
    }
    if (!here()) throw 0;
    if (!c) {
      D.studied = (D.studied || 0) + 1;
      msg = 'No disc is visible in this video, so the front cover is used.';
      throw 0;
    }
    const F = [],
      T0 = performance.now(),
      TURN = 13600;
    await new Promise(done => {
      let lt = -1e9;
      const f = (now, m) => {
        const t = m.captureTime ?? now;
        if (t - lt > 105) {
          lt = t;
          const [x, y, w, h] = grab();
          g.drawImage(v, x + (X0 / K) * w, y + (Y0 / H) * h, (N / K) * w, (N / H) * h, 0, 0, N, N);
          F.push({t: t / 1000, d: g.getImageData(0, 0, N, N).data.buffer});
        }
        const p = Math.min(1, (performance.now() - T0) / TURN);
        $('studybar').value = p * 0.85;
        $('studymsg').textContent = `Filming one turn of the disc, ${Math.round(p * 100)}%`;
        p < 1 && here() ? v.requestVideoFrameCallback(f) : done();
      };
      v.requestVideoFrameCallback(f);
      setTimeout(done, TURN + 3000);
    });
    if (!here() || F.length < 50) throw 0;
    box.classList.add('done');
    $('app').classList.remove('studying');
    $('studymsg').textContent = 'Putting the disc together';
    const url = URL.createObjectURL(new Blob([`(${discWorker})()`], {type: 'text/javascript'})),
      wk = new Worker(url),
      r = await new Promise((yes, no) => {
        wk.onmessage = e => (e.data.p ? ($('studybar').value = 0.85 + e.data.p * 0.15) : yes(e.data));
        wk.onerror = no;
        wk.postMessage(
          {F, front: c.front, back: c.back, N, X0, Y0},
          F.map(f => f.d)
        );
      });
    wk.terminate();
    URL.revokeObjectURL(url);
    if (!r.ok) {
      D.studied = (D.studied || 0) + 1;
      msg = 'The disc doesn’t show clearly enough here, so the front cover is used.';
      throw 0;
    }
    const raw = canvas(r.S, r.S);
    raw.putImageData(new ImageData(new Uint8ClampedArray(r.px), r.S, r.S), 0, 0);
    const o = canvas(640, 640),
      a = await upright(raw.canvas, D.yt);
    o.imageSmoothingQuality = 'high';
    o.fillStyle = '#e6e6e6';
    o.fillRect(0, 0, 640, 640);
    o.translate(320, 320);
    o.rotate(a);
    o.drawImage(raw.canvas, -322, -322, 644, 644);
    D.discPic = o.canvas.toDataURL('image/jpeg', 0.9);
    ok = true;
    $('studypics').append(
      node('figure', {className: 'round'}, node('img', {src: D.discPic, alt: ''}), node('figcaption', {textContent: 'Disc'}))
    );
    $('studymsg').textContent = 'The real disc is ready';
    $('studybar').value = 1;
    await art(D, true);
    if (shownCD() === D) wear(D);
    racks();
  } catch (e) {
    if (e && e.message) msg = 'The disc couldn’t be read this time.';
    if (live.study) $('studymsg').textContent = msg;
  }
  yt.pause();
  save(D);
  $('app').classList.remove('studying');
  v.srcObject = null;
  calmDown();
  $('studyskip').hidden = true;
  await wait(live.study ? (ok ? 3500 : 2500) : 0);
  $('studyskip').hidden = false;
  box.hidden = true;
  box.classList.remove('done');
  $('studybar').value = 0;
  live.study = false;
}
async function upright(disc, id) {
  // turn it the way the video's own picture shows it
  const th = await ytPic(id),
    W = 640,
    g = canvas(W, 360, true),
    cd = findCards(th),
    k = W / th.width;
  g.drawImage(th, 0, 0, W, 360);
  const t = g.getImageData(0, 0, W, 360).data,
    e = canvas(340, 340, true);
  e.drawImage(disc, 0, 0, 340, 340);
  const s = e.getImageData(0, 0, 340, 340).data,
    P = [],
    on = (q, x, y) => x > q[0] * k - 7 && x < (q[0] + q[2]) * k + 7 && y > q[1] * k - 7 && y < (q[1] + q[3]) * k + 7;
  for (let y = 14; y < 346; y += 2)
    for (let x = 150; x < 490; x += 2) {
      const a = x - 320,
        b = y - 180,
        r = a * a + b * b;
      if (r < 160 * 160 && r > 900 && !(cd && (on(cd.front, x, y) || on(cd.back, x, y)))) P.push([a, b, (y * W + x) * 4]);
    }
  let best = [1e9, 0];
  for (let z = 0; z < 360; z += 2) {
    const a = (z * Math.PI) / 180,
      c = Math.cos(a),
      n = Math.sin(a);
    let q = 0;
    for (const [x, y, p] of P) {
      const m = (((170 - x * n + y * c) | 0) * 340 + ((170 + x * c + y * n) | 0)) * 4;
      q += Math.min(120, Math.abs(s[m] - t[p]) + Math.abs(s[m + 1] - t[p + 1]) + Math.abs(s[m + 2] - t[p + 2]));
    }
    if (q < best[0]) best = [q, a];
  }
  return best[1];
}
function discWorker() {
  // runs on its own thread: finds the turning speed and centre that make all frames agree, then merges them
  onmessage = ({data: {F, front, back, N, X0, Y0}}) => {
    F.forEach(f => {
      f.d = new Uint8ClampedArray(f.d);
    });
    const t0 = F[0].t,
      box = (r, x, y, a) => x > r[0] - a && x < r[0] + r[2] + a && y > r[1] - a && y < r[1] + r[3] + a,
      vis = (x, y) => !box(front, x, y, 9) && !box(back, x, y, 9);
    let top = 999,
      bot = 0;
    for (let y = 18; y < 558; y++) {
      let n = 0;
      for (let x = 448; x < 584; x += 4) {
        if (!vis(x, y)) continue;
        const p = ((y - Y0) * N + x - X0) * 4;
        let lo = 255,
          hi = 0;
        for (let i = 0; i < F.length; i += 4) {
          const q = F[i].d[p + 1];
          lo = Math.min(lo, q);
          hi = Math.max(hi, q);
        }
        n += hi - lo > 45;
      }
      if (n >= 2) {
        top = Math.min(top, y);
        bot = Math.max(bot, y);
      }
    }
    const R = (bot - top) / 2,
      cy0 = (bot + top) / 2;
    if (!(R > 200 && R < 285)) return postMessage({why: 'still', R});
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      P = [];
    while (P.length < 3500) {
      const r = R * (0.34 + 0.62 * Math.sqrt(rnd())),
        a = rnd() * 6.28318;
      P.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    const score = (w, cx, cy, np, st) => {
      let tot = 0,
        cnt = 0;
      const M = new Float32Array(np),
        Q = new Float32Array(np),
        C = new Uint16Array(np);
      for (let i = 0; i < F.length; i += st) {
        const th = w * (F[i].t - t0),
          c = Math.cos(th),
          n = Math.sin(th),
          d = F[i].d;
        for (let p = 0; p < np; p++) {
          const a = P[p][0],
            b = P[p][1],
            x = cx + a * c - b * n,
            y = cy + a * n + b * c;
          if (!vis(x, y)) continue;
          const l = (x - X0) | 0,
            m = (y - Y0) | 0;
          if (l < 0 || m < 0 || l >= N || m >= N) continue;
          const L = d[(m * N + l) * 4 + 1];
          M[p] += L;
          Q[p] += L * L;
          C[p]++;
        }
      }
      for (let p = 0; p < np; p++)
        if (C[p] > 2) {
          tot += Math.sqrt(Math.max(0, Q[p] / C[p] - (M[p] / C[p]) ** 2));
          cnt++;
        }
      return cnt < np * 0.5 ? 999 : tot / cnt;
    };
    let b = [1e9];
    for (let dg = 12; dg <= 150; dg += 0.75)
      for (const z of [1, -1]) {
        const w = (z * dg * Math.PI) / 180,
          q = score(w, 512, cy0, 800, 3);
        if (q < b[0]) b = [q, w, 512, cy0];
      }
    postMessage({p: 0.3});
    for (const [dw, dc] of [
      [0.008, 3],
      [0.004, 1.6],
      [0.0015, 0.8],
      [0.0006, 0.4]
    ])
      for (let r = 0; r < 4; r++) {
        const c0 = b;
        for (const [i, j, m] of [
          [1, 0, 0],
          [-1, 0, 0],
          [0, 1, 0],
          [0, -1, 0],
          [0, 0, 1],
          [0, 0, -1]
        ]) {
          const q = score(b[1] + m * dw, b[2] + i * dc, b[3] + j * dc, P.length, 2);
          if (q < b[0]) b = [q, b[1] + m * dw, b[2] + i * dc, b[3] + j * dc];
        }
        if (b === c0) break;
      }
    postMessage({p: 0.5});
    const [err, w, cx, cy] = b,
      S = 560,
      h2 = S / 2,
      z0 = (R + 2.5) / h2,
      px = new Uint8ClampedArray(S * S * 4),
      rot = F.map(f => {
        const a = w * (f.t - t0);
        return [Math.cos(a), Math.sin(a), f.d];
      });
    let holes = 0,
      all = 0;
    if (err > 11) return postMessage({why: 'unclear', err});
    for (let j = 0; j < S; j++) {
      if (j % 56 === 0) postMessage({p: 0.5 + j / S / 2});
      for (let i = 0; i < S; i++) {
        const a = (i - h2 + 0.5) * z0,
          e = (j - h2 + 0.5) * z0,
          n = (j * S + i) * 4;
        px[n] = px[n + 1] = px[n + 2] = 230;
        px[n + 3] = 255;
        if (a * a + e * e > (R + 1.6) ** 2) continue;
        all++;
        const V = [];
        for (const [co, si, d] of rot) {
          const x = cx + a * co - e * si,
            y = cy + a * si + e * co;
          if (!vis(x, y)) continue;
          const X = x - X0,
            Y = y - Y0,
            l = X | 0,
            t = Y | 0;
          if (X < 0 || Y < 0 || l > N - 2 || t > N - 2) continue;
          const u = X - l,
            q = Y - t,
            p = (t * N + l) * 4,
            o = p + N * 4,
            z = [0, 0, 0];
          for (let m = 0; m < 3; m++)
            z[m] = (d[p + m] * (1 - u) + d[p + 4 + m] * u) * (1 - q) + (d[o + m] * (1 - u) + d[o + 4 + m] * u) * q;
          V.push([z[0] * 0.3 + z[1] * 0.59 + z[2] * 0.11, z]);
        }
        if (!V.length) {
          holes++;
          continue;
        }
        V.sort((x, y) => x[0] - y[0]);
        const k = V.length >> 2,
          end = V.length - k;
        for (let m = 0; m < 3; m++) {
          let q = 0;
          for (let r = k; r < end; r++) q += V[r][1][m];
          px[n + m] = q / (end - k);
        }
      }
    }
    holes / all > 0.03
      ? postMessage({why: 'gaps', holes: holes / all})
      : postMessage({ok: true, S, px: px.buffer, err, turn: 6.28318 / w}, [px.buffer]);
  };
}
