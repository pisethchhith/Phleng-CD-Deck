// Small helpers used everywhere, and settings kept in this browser

export const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  WEB = /^https?:$/.test(location.protocol) && !window.claude && !/claude/i.test(location.hostname); // anywhere but inside Claude, which blocks YouTube
export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('phleng-' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('phleng-' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  }
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  wait = ms => new Promise(r => setTimeout(r, ms));
export const mmss = t => {
  t = Math.max(0, Math.floor(t || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
export const node = (t, p = {}, ...c) => {
  const e = Object.assign(document.createElement(t), p);
  e.append(...c);
  return e;
};
