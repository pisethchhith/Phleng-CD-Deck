// Hold ◀◀ or ▶▶: the player searches through the disc and you hear it in snippets, as on a real CD player
import './shelf.js';
import {playTrack} from './player.js';
import {setFollow} from './sources.js';
import {st} from './state.js';
import {src} from './youtube.js';

const HOLD = 450, // shorter is a press, for the next or previous song
  EDGE = 0.6; // it stays this far from the end of a song, or that would count as played
/* How many times faster than playing, after so many seconds of holding */
export const speed = held => (held < 3 ? 8 : 24);
/* Where a search arrives: song `i` at `t` seconds. `len(i)`: how long a song is, 0 when that isn't known yet */
export function arrive(i, t, n, len) {
  if (t < 0) return i ? [i - 1, Math.max(0, len(i - 1) - EDGE + t)] : [0, 0];
  if (len(i) && t > len(i) - EDGE) return i < n - 1 ? [i + 1, 0] : [i, Math.max(0, len(i) - EDGE)];
  return [i, t];
}
let timer = 0,
  now = null,
  over = -1e9;
export const searched = () => performance.now() - over < 300; // letting go of a search is not a press
export function hold(a) {
  clearTimeout(timer);
  timer = setTimeout(() => begin(a === 'next' ? 1 : -1), HOLD);
}
function letGo() {
  clearTimeout(timer);
  timer = 0;
  if (!now) return;
  now.s.soft(1);
  now = null;
  over = performance.now();
}
function begin(way) {
  const s = src(),
    p = s?.pos(),
    D = st.disc;
  if (!p || st.busy || st.loc !== 'in' || !/^(play|pause)$/.test(st.mode)) return;
  const me = (now = {s}),
    t0 = performance.now(),
    apart = s.many ?? !!D.list, // every song is a recording of its own
    len = i => {
      const T = D.tracks,
        x = T[i],
        q = s.pos();
      if (q?.i === i && q.d) return q.d;
      return x.e ? x.e - x.s : apart ? x.d || 0 : (T[i + 1]?.s ?? D.len) - x.s;
    };
  let {i, t} = p,
    last = t0;
  s.soft(0.25); // 12 dB softer while it searches
  const jump = async () => {
    if (now !== me) return;
    if (st.disc !== D || src() !== s || !/^(play|pause)$/.test(st.mode)) return letGo();
    const at = performance.now();
    if (s.slow()) return setTimeout(jump, 30); // still on its way to the last place
    const [j, u] = arrive(i, t + (way * speed((at - t0) / 1000) * (at - last)) / 1000, D.tracks.length, len);
    last = at;
    if (j !== i && apart) {
      if (st.mode === 'pause') return setTimeout(jump, 200); // another recording would start to play
      await playTrack(j, u);
      if (now !== me) return;
      s.soft(0.25);
      last = performance.now();
    } else {
      setFollow(at + 900);
      s.seek(j, u);
    }
    st.i = i = j;
    t = u;
    setTimeout(jump, s.snip);
  };
  jump();
}
for (const t of ['pointerup', 'pointercancel', 'keyup']) addEventListener(t, letGo, true);
addEventListener('blur', letGo); // another window: the button would never be heard coming up
addEventListener('contextmenu', e => timer && e.preventDefault(), true); // a long press of a finger would open it
