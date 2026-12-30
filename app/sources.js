// Where the music comes from: your files, and YouTube’s sound shared with the page
import {ac, amp, el, N, tone} from './amplifier.js';
import {wait, WEB} from './helpers.js';
import {bar, panel} from './panel.js';
import {say, st} from './state.js';
import {yt} from './youtube.js';

/* ---------- sources ---------- */
export function chapter(t, len) {
  const T = st.disc.tracks;
  let i = 0;
  if (st.disc.list) {
    i =
      T[st.i]?.v === yt.id
        ? st.i
        : Math.max(
            0,
            T.findIndex(x => x.v === yt.id)
          );
    const {s = 0, e, d} = T[i];
    return {i, t: Math.max(0, t - s), d: e ? e - s : (len || d) - s};
  }
  /* every song is its own video, or its own part (s to e) of a long one */ T.forEach((x, k) => {
    if (t >= x.s - 0.05) i = k;
  });
  return {i, t: t - T[i].s, d: (T[i + 1]?.s ?? (len || st.disc.len)) - T[i].s};
}
export const fileSrc = {
  name: 'File',
  cur: -1,
  get many() {
    return st.disc.files.length > 1;
  },
  async go(i, off = 0) {
    amp();
    const D = st.disc,
      f = this.many ? i : 0;
    D.urls ??= D.files.map(b => URL.createObjectURL(b));
    if (this.cur !== f || !el.getAttribute('src')) {
      this.cur = f;
      el.src = D.urls[f];
    }
    if (el.readyState < 1)
      await new Promise(r => {
        el.addEventListener('loadedmetadata', r, {once: true});
        el.addEventListener('error', r, {once: true});
      });
    el.currentTime = (this.many ? 0 : D.tracks[i].s) + off;
    await el.play();
  },
  play() {
    return el.play();
  },
  pause() {
    el?.pause();
  },
  stop() {
    if (el) {
      el.pause();
      el.removeAttribute('src');
      this.cur = -1;
    }
  },
  seek(i, t) {
    el.currentTime = (this.many ? 0 : st.disc.tracks[i].s) + t;
  },
  snip: 110, // how long a snippet lasts while searching, in ms
  slow: () => el.seeking,
  soft(v) {
    el.volume = v;
  },
  pos() {
    return !el || this.cur < 0 || !st.disc
      ? null
      : this.many
        ? {i: this.cur, t: el.currentTime, d: el.duration || 0}
        : chapter(el.currentTime, el.duration);
  }
};
/* YouTube's sound. One Share press per visit turns on everything: the browser hands this tab's sound (and picture) to the page, it runs
   through the same chain as the files, and then played outside this tab, as anything it plays itself would be captured again and echo: by the desktop version's program, or else by a small sound window.
   The sound window has to open in the same click, and YouTube only starts once this window is in front again, which pressing Share does. */
/* The desktop version's own speaker: a worker hands the amplifier's sound to the local program, which plays it. It behaves like the small sound window it stands in for. Neither thread is the page's, so drawing can't make it stutter. */
let deskSpeaker = false;
if (WEB && /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
  fetch('api/speaker')
    .then(r => {
      deskSpeaker = r.status === 426;
    })
    .catch(() => {});
function openDesk() {
  const url = t => URL.createObjectURL(new Blob([t], {type: 'text/javascript'})),
    it = {
      desk: true,
      ready: false,
      closed: false,
      play() {},
      close() {
        it.closed = true;
        wk.postMessage(0);
        it.node?.disconnect();
      }
    },
    wk = new Worker(
      url(`let ws; onmessage = ({data: d}) => { if (!d) { ws?.close(); return close(); }
    ws = new WebSocket(d.at); ws.onopen = () => postMessage(1); ws.onclose = ws.onerror = () => postMessage(0); d.port.onmessage = e => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(e.data); }; };`)
    );
  ac.audioWorklet
    .addModule(
      url(`registerProcessor('to-speaker', class extends AudioWorkletProcessor { constructor() { super(); this.n = 0; this.size = Math.round(sampleRate / 50); this.b = new Int16Array(this.size * 2); this.port.onmessage = e => { this.to = e.data; }; }
    process([i]) { const l = i[0], r = i[1] || l; for (let k = 0; k < 128; k++) { this.b[this.n * 2] = l ? Math.max(-1, Math.min(1, l[k])) * 32767 : 0; this.b[this.n * 2 + 1] = r ? Math.max(-1, Math.min(1, r[k])) * 32767 : 0; if (++this.n === this.size) { this.to?.postMessage(this.b.buffer, [this.b.buffer]); this.b = new Int16Array(this.size * 2); this.n = 0; } } return true; } });`)
    )
    .then(() => {
      const c = new MessageChannel();
      it.node = new AudioWorkletNode(ac, 'to-speaker', {numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit'});
      it.node.port.postMessage(c.port1, [c.port1]);
      wk.onmessage = e => {
        it.ready = !!e.data;
        if (!e.data) it.closed = true;
      };
      wk.postMessage({at: `ws://${location.host}/api/speaker?rate=${ac.sampleRate}`, port: c.port2}, [c.port2]);
    })
    .catch(e => {
      console.warn(e);
      it.closed = true;
    });
  return it;
}
export const live = {
  on: false,
  asked: false,
  wait: null,
  can: WEB && !!navigator.mediaDevices?.getDisplayMedia && !/Mobi/.test(navigator.userAgent)
};
export function route() {
  if (!ac) return;
  N.out.disconnect();
  N.out.connect(N.speakers);
  N.out.connect(live.on ? live.dst : ac.destination);
  if (live.node) {
    live.node.disconnect();
    if (live.on && st.disc?.kind === 'yt') live.node.connect(N.line);
  }
}
export function liveSound(id = st.disc?.yt) {
  // must be called straight from a click
  if (!live.can || live.on || live.wait || live.asked === id || navigator.userActivation?.isActive === false) return live.wait;
  live.asked = id;
  /* no button for it: Play asks, once per CD if the answer was no */ amp();
  const begin = () => {
    yt.wake(id);
    const share = navigator.mediaDevices
      .getDisplayMedia({
        video: {width: {ideal: 1920}, height: {ideal: 1200}, frameRate: 15, cursor: 'never'},
        audio: {suppressLocalAudioPlayback: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false},
        preferCurrentTab: true,
        selfBrowserSurface: 'include',
        systemAudio: 'exclude'
      })
      .catch(() => null);
    const win = deskSpeaker
      ? openDesk()
      : window.open(
          'speaker.html',
          'phleng-speaker',
          `popup,width=300,height=230,left=${screen.availWidth - 320},top=${screen.availHeight - 280}`
        );
    say('Press Share once. It lets the displays, the equalizer and the disc work with YouTube.', 90000);
    return (async () => {
      const s = await share,
        a = s?.getAudioTracks()[0],
        fail = t => {
          s?.getTracks().forEach(x => x.stop());
          win?.close();
          say(t, 7000);
        };
      window.focus();
      if (!s) return fail('YouTube plays on its own, without the displays and the equalizer.');
      if (!a) return fail('That share had no sound, so YouTube plays on its own.');
      if (!win) return fail('Allow pop-ups for this page to use live sound. YouTube plays on its own for now.');
      for (let i = 0; i < 50 && !win.ready && !win.closed; i++) await wait(100);
      if (!win.ready)
        return fail(
          win.desk
            ? 'The deck’s own speaker didn’t start, so YouTube plays on its own.'
            : 'The sound window didn’t open, so YouTube plays on its own.'
        );
      Object.assign(live, {
        on: true,
        s,
        win,
        node: ac.createMediaStreamSource(new MediaStream([a])),
        dst: win.node || new MediaStreamAudioDestinationNode(ac)
      });
      a.addEventListener('ended', cutYT);
      route();
      tone();
      win.play(live.dst.stream);
      window.focus();
      say('Live sound is on', 2500);
    })();
  };
  const early = async () => {
    say('Waiting for YouTube…', 5000);
    for (let i = 0; i < 42 && !yt.ready; i++) await wait(100);
    if (navigator.userActivation?.isActive === false) return say('YouTube plays on its own, without the displays and the equalizer.', 6000);
    return begin();
  }; // clicked before YouTube's player had loaded: a click counts for about five seconds
  return (live.wait = (yt.ready ? begin() : early()).finally(() => {
    live.wait = null;
    bar();
    panel();
  }));
}
function cutYT() {
  if (!live.on) return;
  live.on = false;
  live.node.disconnect();
  live.node = null;
  live.s.getTracks().forEach(t => t.stop());
  live.win?.close();
  route();
  tone();
  bar();
  panel();
  say('Live sound is off. YouTube plays on its own.', 4000);
}
addEventListener('pagehide', () => live.win?.close());
setInterval(() => {
  if (live.on && live.win.closed) cutYT();
}, 1000);
export let follow = 0;

// other files change these through a function, as an import can only be read
export const setFollow = v => (follow = v);
