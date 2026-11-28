// Progres belajar dengan sistem kotak Leitner, disimpan di localStorage.
(function (A) {
  const KEY = 'nihongo.progress.v1';
  const DAY = 86400000;
  const INTERVAL_DAYS = [0, 1, 3, 7, 14]; // jeda untuk kotak 1..5

  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch { st = null; }
  if (!st || typeof st.items !== 'object') st = { v: 1, items: {} };
  A.gamify.ensureStats(st); // progres lama belum punya XP/streak
  const save =() => localStorage.setItem(KEY, JSON.stringify(st));

  A.store = {
    get: (k) => st.items[k],
    // Benar: naik satu kotak (item baru langsung ke kotak 2). Salah: kembali ke kotak 1, jatuh tempo sekarang.
    record(k, ok) {
      const it = st.items[k] || { box: 0, due: 0, right: 0, wrong: 0 };
      it.box = ok ? Math.min(5, Math.max(1, it.box) + 1) : 1;
      it.due = Date.now() + INTERVAL_DAYS[it.box - 1] * DAY;
      ok ? it.right++ : it.wrong++;
      it.last = Date.now();
      st.items[k] = it;
      save();
    },
    isNew: (k) => !st.items[k],
    isDue: (k) => !!st.items[k] && st.items[k].due <= Date.now(),
    learned: (k) => !!st.items[k] && st.items[k].box >= 3,
    box: (k) => (st.items[k] ? st.items[k].box : 0),
    dueKeys: (prefix = '') => Object.keys(st.items).filter((k) => k.startsWith(prefix) && st.items[k].due <= Date.now()),
    exportJSON: () => JSON.stringify(st, null, 1),
    importJSON(text) {
      const d = JSON.parse(text);
      if (!d || typeof d.items !== 'object') throw new Error('Format file tidak dikenali');
      st = A.gamify.ensureStats(d); save();
    },
    reset() { st = A.gamify.ensureStats({ v: 1, items: {} }); save(); },
    stats: () => st.stats,
    saveStats: () => save(),
  };
})(App);
