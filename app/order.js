// The order of the CDs, and which place each one gets

export const inOrder = (list, ids) => {
  const at = d => {
    const i = ids.indexOf(d.id);
    return i < 0 ? 1e9 : i;
  };
  return [...list].sort((a, b) => at(a) - at(b));
}; // CDs not in the saved order, the newest, stay last
/* Where every CD stands: in the cabinet or in the box on top, gaps included. A CD without a place gets the first free one */

export function settle(ids, saved, cap, first) {
  const at = new Map(),
    used = new Set();
  for (const id of ids) {
    const p = saved[id];
    if (Number.isInteger(p) && p >= 0 && p < cap && !used.has(p)) {
      at.set(id, p);
      used.add(p);
    }
  }
  for (let k = 0, i = 0; i < ids.length; i++) {
    if (at.has(ids[i])) continue;
    while (k < cap && used.has((k + first) % cap)) k++;
    if (used.size >= cap - 1) break;
    const p = (k + first) % cap;
    at.set(ids[i], p);
    used.add(p);
  }
  return at;
} // one place stays free for the blank CD
