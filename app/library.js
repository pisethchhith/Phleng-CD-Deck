// Your CDs, kept in this browser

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
export const db = {
  h: null,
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
  all() {
    return this.run('readonly', s => s.getAll());
  },
  put(d) {
    const {urls, art, mini, ...keep} = d;
    /* drawn pictures can't be stored, and are made again */ return this.run('readwrite', s => s.put(keep));
  },
  del(id) {
    return this.run('readwrite', s => s.delete(id));
  }
};
export let discs = [];
export async function save(d) {
  try {
    await db.put(d);
    return true;
  } catch (e) {
    console.warn('Not saved:', e);
    return false;
  }
}

// other files change these through a function, as an import can only be read
export const setDiscs = v => (discs = v);
