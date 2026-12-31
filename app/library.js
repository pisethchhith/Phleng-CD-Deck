// Your CDs, kept in this browser
import {store} from './helpers.js';

/* ---------- disc library, kept in this browser ---------- */
const PS = 'ព្រាប សុវត្ថិ',
  NB = 'ណុប បាយ៉ារិទ្ធ';
export const FATHER = {
  id: 'rhm257',
  kind: 'yt',
  yt: 'v2Utb4YoHwc',
  title: 'លោកឪពុក',
  artist: `${PS}, ${NB}`,
  len: 2467,
  date: '2023-05-23',
  label: 'Raksmey Hang Meas, CD Vol 257',
  channel: 'MAK SOPHAL MUSIC',
  composer: 'ងិន ម៉ានីយ៉ា, ជុំ ប៊ុនធឿន, សុខ ជំនោរ',
  arranger: 'ញូង សារិន, ម៉ម សុគន្ធា',
  tracks: [
    [0, 'លោកឪពុក', PS],
    [239, 'គ្មានបញ្ហាទេ!', PS],
    [431, 'ភ្លេចខ្លួនក៏ត្រូវចប់', NB],
    [640, 'រាត្រីបាត់អូន', NB],
    [916, 'ឱ! ស្រស់នឹមនួន', PS],
    [1158, 'សុំចិត្តកុំល្អៀង', PS],
    [1400, 'សម្របចិត្ត', NB],
    [1649, 'បញ្ឈប់ចិត្តស្រលាញ់', NB],
    [1947, 'កាយឃ្លាត', PS],
    [2203, 'ឈ្លើយសង្គ្រាមស្នេហ៍', NB]
  ].map(([s, title, artist]) => ({s, title, artist}))
};
const FB = 'discs-fb',
  strip = d => {
    const {urls, art, mini, ...keep} = d;
    return keep;
  }, // drawn pictures can't be stored, and are made again
  fbAll = () => {
    const v = store.get(FB, []);
    return Array.isArray(v) ? v : [];
  },
  fbDrop = id => {
    const l = fbAll(),
      next = l.filter(x => x.id !== id);
    if (next.length !== l.length) store.set(FB, next);
  };
export const db = {
  h: null,
  failed: false,
  open() {
    return (this.h ??= new Promise((ok, no) => {
      const r = indexedDB.open('phleng', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('discs', {keyPath: 'id'});
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    }));
  },
  async run(mode, fn) {
    const h = await this.open();
    return new Promise((ok, no) => {
      const t = h.transaction('discs', mode),
        q = fn(t.objectStore('discs'));
      t.oncomplete = () => ok(q.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  },
  async all() {
    const fb = fbAll();
    try {
      const rows = await this.run('readonly', s => s.getAll());
      this.failed = false;
      const seen = new Set(rows.map(d => d.id));
      return [...rows, ...fb.filter(d => !seen.has(d.id))];
    } catch (e) {
      this.failed = true;
      if (fb.length) return fb;
      throw e;
    }
  },
  async put(d) {
    const keep = strip(d);
    try {
      await this.run('readwrite', s => s.put(keep));
      this.failed = false;
      fbDrop(keep.id);
    } catch (e) {
      this.failed = true;
      // localStorage fallback keeps YouTube albums when IndexedDB is unavailable
      if (keep.kind === 'file' || !store.set(FB, [...fbAll().filter(x => x.id !== keep.id), keep])) throw e;
    }
  },
  async del(id) {
    fbDrop(id);
    return this.run('readwrite', s => s.delete(id));
  }
};
export let discs = [];
let saving = 0;
export const pendingSaves = () => saving;
export async function save(d) {
  saving++;
  try {
    await db.put(d);
    return true;
  } catch (e) {
    console.warn('Not saved:', e);
    return false;
  } finally {
    saving--;
  }
}

// other files change these through a function, as an import can only be read
export const setDiscs = v => (discs = v);
