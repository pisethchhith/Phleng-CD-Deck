// The YouTube player
import './study.js';
import {tone} from './amplifier.js';
import {art, racks, wear} from './artwork/art.js';
import {$, wait} from './helpers.js';
import {save} from './library.js';
import {bar, panel} from './panel.js';
import {ended, playTrack, shownCD} from './player.js';
import {chapter, fileSrc, live, setFollow} from './sources.js';
import {say, st} from './state.js';

export const yt = {
  name: 'YouTube',
  loud: 1, // less while searching
  ok: false,
  ready: false,
  p: null,
  id: null,
  boot(again) {
    if (again && !this.ok) this.trying = null;
    return (this.trying ??= this.init().then(ok => {
      this.checked = true;
      return (this.ok = ok);
    }));
  },
  init() {
    if (window.YT?.Player) return Promise.resolve(true);
    if (location.protocol === 'file:') return Promise.resolve(false);
    return new Promise(res => {
      const s = document.createElement('script'),
        done = v => {
          clearTimeout(t);
          res(v);
        },
        t = setTimeout(() => done(false), 9000);
      window.onYouTubeIframeAPIReady = () => done(true);
      s.onerror = () => done(false);
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.append(s);
    });
  },
  wake(id) {
    // starts the video without sound inside the click, and holds it at once: once woken, YouTube lets the page start it later
    if (!this.ready || !id || st.mode === 'play') return;
    this.waking = true;
    this.p.mute();
    if (this.id === id) this.p.playVideo();
    else {
      this.id = id;
      this.p.loadVideoById(id);
    }
  },
  cue(id) {
    if (!this.ok || this.id === id) return;
    this.id = id;
    if (this.p) {
      if (this.ready) this.p.cueVideoById(id);
      return;
    }
    this.p = new YT.Player('yt', {
      width: '100%',
      height: '100%',
      videoId: id,
      playerVars: {playsinline: 1, rel: 0},
      events: {
        onReady: () => {
          this.ready = true;
          if (this.id !== id) this.p.cueVideoById(this.id);
          tone();
        },
        // Play pressed on the video itself while the CD is out: it is held, the CD goes in, and then the song starts.
        onStateChange: e => {
          if (this.waking && e.data === 1) {
            this.waking = false;
            if (st.mode !== 'play') {
              this.p.pauseVideo();
              return;
            }
          }
          if (src() !== yt) return;
          if (live.study) {
            if (e.data === 1) learn();
            return;
          }
          if (e.data === 0) ended();
          if (e.data === 1) {
            $('app').classList.remove('needyt');
            learn();
            const D = st.disc,
              t = D.list && D.tracks.find(t => t.v === this.id);
            if (t && !t.d && this.p.getDuration()) {
              t.d = Math.round(this.p.getDuration());
              D.len += t.d;
              save(D);
              panel();
            } // a length the song list didn't know
            if (st.loc !== 'in' || st.mode === 'read') {
              this.p.pauseVideo();
              if (!st.busy) playTrack(chapter(this.p.getCurrentTime()).i);
              return;
            }
            if (st.busy) return;
            bar();
            st.mode = 'play';
          }
          if (e.data === 2 && st.mode === 'play' && !st.busy && !(performance.now() < this.quiet)) st.mode = 'pause';
          if (e.data === 5) learn();
        },
        onError: e => {
          const D = st.disc;
          if (D?.list && src() === yt && st.mode === 'play' && st.i < D.tracks.length - 1) {
            const t = D.tracks[st.i].title;
            playTrack(st.i + 1).then(() => say(`“${t}” isn’t allowed to play outside YouTube, so it was skipped`, 6000));
            return;
          }
          st.mode = 'stop';
          say(
            [101, 150, 153].includes(e.data)
              ? 'The owner of this video doesn’t allow it to play outside YouTube.'
              : 'YouTube can’t play this video.',
            9000
          );
        }
      }
    });
  },
  async go(i, off = 0) {
    this.waking = false;
    setFollow(performance.now() + 9000);
    for (let n = 0; !this.ready && n < 80; n++) await wait(100);
    if (!this.ready) throw 0;
    tone();
    const v = st.disc.tracks[i].v;
    if (v && v !== this.id) {
      this.id = v;
      this.quiet = performance.now() + 4000;
      this.p.loadVideoById(v, (st.disc.tracks[i].s || 0) + off);
    } else {
      this.p.seekTo(st.disc.tracks[i].s + off, true);
      this.p.playVideo();
    }
    setFollow(performance.now() + 1200);
    setTimeout(() => {
      if (src() === yt && st.mode === 'play' && !st.busy && [-1, 5].includes(this.p.getPlayerState?.())) {
        $('app').classList.add('needyt');
        say('Press the play button on the video once to start it', 9000);
      }
    }, 4000);
  },
  play() {
    this.p.playVideo();
  },
  pause() {
    if (this.ready) this.p.pauseVideo();
  },
  stop() {
    if (this.ready) this.p.pauseVideo();
  },
  seek(i, t) {
    this.quiet = performance.now() + 1500; // jumping can look like a pause for a moment
    this.p.seekTo((st.disc.tracks[i].s || 0) + t, true);
  },
  snip: 400,
  slow() {
    return this.p.getPlayerState() === 3;
  },
  soft(v) {
    this.loud = v;
    tone();
  },
  pos() {
    return this.ready && this.p.getCurrentTime && st.disc ? chapter(this.p.getCurrentTime() || 0, this.p.getDuration()) : null;
  }
};
function learn() {
  // details the player itself can tell us
  const D = st.disc,
    n = yt.p.getVideoData?.(),
    d = yt.p.getDuration?.();
  if (!D || D.list || n?.video_id !== D.yt) return;
  let ch = false;
  if (d && Math.abs(d - D.len) > 2) {
    D.len = d;
    ch = true;
  }
  if (D.auto && n.title) {
    D.title = n.title;
    D.artist = D.channel = n.author || '';
    if (D.tracks.length === 1) D.tracks[0].title = n.title;
    delete D.auto;
    ch = true;
    art(D, true).then(() => {
      racks();
      if (shownCD() === D) wear(D);
    });
  }
  if (ch) {
    save(D);
    panel();
  }
}
export const src = () => (!st.disc ? null : st.disc.kind === 'file' ? fileSrc : yt.ok ? yt : null);
