// node --no-warnings --experimental-vm-modules test/library.mjs : discs survive IndexedDB failure via localStorage fallback
import assert from 'assert';
const mem = new Map();
let failStorage = false;
globalThis.matchMedia = () => ({matches: false});
globalThis.window = {};
globalThis.location = {protocol: 'http:', hostname: 'localhost'};
globalThis.localStorage = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => {
    if (failStorage) throw new Error('quota');
    mem.set(k, v);
  }
};
let failIdb = true;
const rows = new Map();
globalThis.indexedDB = {
  open: () => {
    const r = {};
    queueMicrotask(() => {
      if (failIdb) return r.onerror?.();
      r.result = {
        transaction: () => {
          const t = {};
          queueMicrotask(() => t.oncomplete?.());
          return Object.assign(t, {
            objectStore: () => ({
              getAll: () => ({result: [...rows.values()]}),
              put: d => rows.set(d.id, d),
              delete: id => rows.delete(id)
            })
          });
        }
      };
      r.onsuccess?.();
    });
    return r;
  }
};
const {store} = await import('../app/helpers.js');
const {db, pendingSaves, save} = await import('../app/library.js');

assert.equal(store.set('ok', 1), true);
failStorage = true;
assert.equal(store.set('no', 1), false);
failStorage = false;

assert.equal(await save({id: 'yt1', kind: 'yt', title: 'My Album', urls: ['x'], art: {}}), true);
assert.equal(pendingSaves(), 0);
assert.equal(db.failed, true);
assert.deepEqual(
  (await db.all()).map(d => d.id),
  ['yt1']
);
assert.equal('urls' in (await db.all())[0], false);

assert.equal(await save({id: 'f1', kind: 'file', title: 'Big File'}), false);

failIdb = false;
db.h = null;
assert.deepEqual(
  (await db.all()).map(d => d.id),
  ['yt1']
);
assert.equal(await save({id: 'yt1', kind: 'yt', title: 'My Album'}), true);
assert.equal(store.get('discs-fb', []).length, 0);

await db.del('yt1');
assert.deepEqual(await db.all(), []);
console.log('library fallback: right');
