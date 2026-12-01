// Efek kecil: nada lembut (WebAudio, tanpa file audio) dan kelopak sakura jatuh.
(function (A) {
  let ctx = null;
  const TONES = {
    right: [[660, 0, 0.12], [880, 0.1, 0.18]],
    wrong: [[220, 0, 0.18]],
    done: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.3]],
  };

  function play(kind) {
    try {
      if (A.store.stats().sound === false) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !TONES[kind]) return;
      ctx = ctx || new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {}); // diblokir browser: tetap diam
      const t0 = ctx.currentTime;
      for (const [freq, at, dur] of TONES[kind]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t0 + at);
        gain.gain.linearRampToValueAtTime(0.15, t0 + at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + at + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0 + at);
        osc.stop(t0 + at + dur + 0.05);
      }
    } catch { /* suara hanya hiasan: jangan pernah mengganggu belajar */ }
  }

  function petals(host, n = 18) {
    if (!host || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      p.innerHTML = A.icon('sparkle');
      p.classList.add(['c-orange', 'c-yellow', 'c-blue'][i % 3]);
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDelay = (Math.random() * 1.2).toFixed(2) + 's';
      p.style.animationDuration = (2.6 + Math.random() * 1.8).toFixed(2) + 's';
      p.style.fontSize = (14 + Math.random() * 14).toFixed(0) + 'px';
      p.addEventListener('animationend', () => p.remove());
      host.appendChild(p);
    }
  }

  A.fx = { play, petals };
})(App);
