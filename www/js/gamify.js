// Logika XP, streak, dan target harian. Semua fungsi murni: tanggal disuntikkan, `stats` dimutasi di tempat.
(function (A) {
  const XP = { correct: 10, write: 15, perfect: 20 };
  const GOALS = [20, 50, 100];
  const defaults = () => ({ days: {}, best: 0, goal: 50, sound: true });

  const pad = (n) => String(n).padStart(2, '0');
  // Tanggal lokal perangkat (bukan UTC), agar belajar jam 23:59 tetap terhitung hari itu.
  const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const shift = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
  const day = (stats, date) => (stats.days[dayKey(date)] = stats.days[dayKey(date)] || { xp: 0, lessons: 0 });

  // Angka bulat ≥ 0; selain itu 0. Data impor bisa berasal dari file yang diubah orang lain.
  const count = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };

  // Pastikan `st.stats` ada dan setiap field-nya bertipe benar (nilai ini nanti masuk ke HTML).
  function ensureStats(st) {
    const s = st.stats && typeof st.stats === 'object' ? st.stats : {};
    const days = {};
    if (s.days && typeof s.days === 'object') {
      for (const [k, d] of Object.entries(s.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d && typeof d === 'object') days[k] = { xp: count(d.xp), lessons: count(d.lessons) };
      }
    }
    st.stats = {
      days,
      best: count(s.best),
      goal: GOALS.includes(s.goal) ? s.goal : 50,
      sound: typeof s.sound === 'boolean' ? s.sound : true,
    };
    return st;
  }

  const addXp = (stats, amount, date) => (day(stats, date).xp += amount);
  const todayXp = (stats, today) => (stats.days[dayKey(today)] || { xp: 0 }).xp;
  const active = (stats, date) => ((stats.days[dayKey(date)] || {}).lessons || 0) > 0;

  // Hitung mundur dari hari ini; bila hari ini belum ada pelajaran, mulai dari kemarin (streak belum putus).
  function streak(stats, today) {
    let cur = active(stats, today) ? today : shift(today, -1), n = 0;
    while (active(stats, cur)) { n++; cur = shift(cur, -1); }
    return n;
  }

  function completeLesson(stats, date) {
    day(stats, date).lessons++;
    stats.best = Math.max(stats.best || 0, streak(stats, date));
  }

  const goalCrossed = (before, after, goal) => before < goal && after >= goal;
  // Apakah pelajaran yang dimulai di `start` ({key, xp}) membuat target hari ini tercapai?
  // Bila pelajaran melewati tengah malam, hari baru dimulai dari 0 XP.
  const goalHitSince = (stats, start, date) =>
    goalCrossed(start.key === dayKey(date) ? start.xp : 0, todayXp(stats, date), stats.goal);
  const lessonStart = (stats, date) => ({ key: dayKey(date), xp: todayXp(stats, date) });
  const last7 = (stats, today) =>
    Array.from({ length: 7 }, (_, i) => shift(today, i - 6)).map((dt) => ({ key: dayKey(dt), active: active(stats, dt) }));

  // Menulis lulus bila salahnya ≤ 1 per 4 goresan, tapi minimal 1 salah selalu dimaafkan
  // (tanpa ini, huruf 2–3 goresan seperti あ/い harus sempurna).
  const writePassed = (mistakes, total) => mistakes <= Math.max(1, Math.floor(total / 4));
  // Urutan huruf untuk pelajaran menulis: paling banyak 2 huruf ulangan (yang jatuh tempo),
  // lalu huruf baru sesuai urutan kurikulum, lalu sisa ulangan, lalu huruf lain.
  // Dengan begitu pelajaran selalu maju, tidak terjebak mengulang huruf yang sama.
  const MAX_DUE_PER_WRITE = 2;
  const writeOrder = (due, fresh, rest, n) =>
    [...due.slice(0, MAX_DUE_PER_WRITE), ...fresh, ...due.slice(MAX_DUE_PER_WRITE), ...rest].slice(0, n);

  A.gamify = { XP, GOALS, dayKey, ensureStats, addXp, completeLesson, streak, todayXp, goalCrossed, goalHitSince, lessonStart, last7, writePassed, writeOrder };
})(App);
