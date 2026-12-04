// Router berbasis hash + bingkai aplikasi (chip streak/XP, bar tab bawah).
(function (A) {
  const lvOf = (s) => (s === 'kana' ? 'kana' : Number(s));
  const valid = (s) => s === 'kana' || ['5', '4', '3', '2'].includes(s);

  A.route = () => {
    // Link rusak (mis. "%E0") membuat decodeURIComponent melempar error: anggap saja beranda.
    const dec = (s) => { try { return decodeURIComponent(s); } catch { return ''; } };
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(dec);
    const [p, a, b] = parts;
    const V = A.views;
    document.body.classList.remove('lesson');
    let tab = 'home';
    if (p === 'stage' && valid(a)) V.stage(lvOf(a));
    else if (p === 'k' && a) V.detail(a);
    else if (p === 'vocab' && valid(a) && a !== 'kana') V.vocab(lvOf(a));
    else if (p === 'quiz' && valid(a) && b && Object.hasOwn(A.QUIZ_TYPES, b)) V.quiz(lvOf(a), b);
    else if (p === 'quiz' && valid(a)) V.quizMenu(lvOf(a));
    else if (p === 'write' && valid(a)) V.write(lvOf(a), b);
    else if (p === 'review') { V.review(); tab = 'review'; }
    else if (p === 'search') { V.search(); tab = 'search'; }
    else if (p === 'profile' || p === 'about') { V.profile(); tab = 'profile'; }
    else V.home();
    A.paintChrome(tab);
  };

  // Perbarui chip streak & XP, badge ulangan, dan tab aktif.
  A.paintChrome = (tab) => {
    const G = A.gamify, s = A.store.stats(), now = new Date();
    const st = G.streak(s, now);
    const cs = document.getElementById('chip-streak');
    cs.innerHTML = A.icon('flame') + ' ' + st;
    cs.classList.toggle('off', st === 0);
    document.getElementById('chip-xp').innerHTML = A.icon('star') + ' ' + G.todayXp(s, now);
    const n = A.reviewDueCount();
    const b = document.getElementById('due-badge');
    b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
    if (tab) document.querySelectorAll('.tabbar a').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
  };

  // ikon statis di bingkai (bar atas & bar tab)
  document.querySelectorAll('[data-icon]').forEach((e) => (e.outerHTML = A.icon(e.dataset.icon)));
  window.addEventListener('hashchange', A.route);
  A.route();

  // PWA offline: hanya saat dibuka lewat http(s), bukan file:// dan bukan di dalam aplikasi Android.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})(App);
