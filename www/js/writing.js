// Papan latihan menulis: pengguna menggores, tiap goresan dicocokkan dengan goresan KanjiVG.
(function (A) {
  const N = 32; // jumlah titik pembanding per goresan
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Resample polyline bebas menjadi n titik berjarak sama.
  function resample(raw, n) {
    if (raw.length === 1) return { pts: Array(n).fill(raw[0]), len: 0 };
    let len = 0;
    for (let i = 1; i < raw.length; i++) len += dist(raw[i - 1], raw[i]);
    const step = len / (n - 1), pts = [raw[0]];
    let acc = 0, prev = raw[0];
    for (let i = 1; i < raw.length && pts.length < n; i++) {
      let cur = raw[i], d = dist(prev, cur);
      while (acc + d >= step && pts.length < n) {
        const t = (step - acc) / d;
        const q = { x: prev.x + t * (cur.x - prev.x), y: prev.y + t * (cur.y - prev.y) };
        pts.push(q); prev = q; d = dist(prev, cur); acc = 0;
      }
      acc += d; prev = cur;
    }
    while (pts.length < n) pts.push(raw[raw.length - 1]);
    return { pts, len };
  }
  const centroid = (pts) => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length });

  // Toleransi dalam satuan viewBox 109x109 (≈ 1% lebar kotak per satuan).
  const TOL = { start: 24, end: 24, avg: 16, dot: 20 };

  // Apakah goresan pengguna cocok dengan goresan acuan? Arah ikut diperiksa:
  // goresan yang dibalik akan gagal karena titik awal/akhirnya tertukar.
  A.matchStroke = (raw, ref) => {
    const u = resample(raw, N);
    const r = ref.pts;
    if (ref.len < 20) { // goresan pendek seperti titik (、 pada 犬): cukup posisinya, ketukan pun diterima
      return u.len < 40 && dist(centroid(u.pts), centroid(r)) < TOL.dot;
    }
    if (u.len < ref.len * 0.35) return false; // terlalu pendek / cuma ketukan
    const avg = u.pts.reduce((s, p, i) => s + dist(p, r[i]), 0) / N;
    return dist(u.pts[0], r[0]) < TOL.start && dist(u.pts[N - 1], r[N - 1]) < TOL.end && avg < TOL.avg;
  };

  // opts: { template: bool, onDone({mistakes, total, ok}) }
  A.WritingPad = function (host, ch, opts = {}) {
    const strokes = A.getStrokes(ch) || [];
    const refs = strokes.map((d) => A.pathPoints(d, N));
    host.innerHTML = '';
    host.classList.add('pad');

    const svg = A.svgEl('svg', { viewBox: '0 0 109 109', class: 'pad-svg' });
    svg.innerHTML =
      '<line class="guide" x1="54.5" y1="0" x2="54.5" y2="109"/><line class="guide" x1="0" y1="54.5" x2="109" y2="54.5"/>';
    const tpl = A.svgEl('g', { class: 'tpl' });
    strokes.forEach((d) => tpl.appendChild(A.svgEl('path', { d })));
    const ink = A.svgEl('g', { class: 'ink' });
    const live = A.svgEl('g', { class: 'live' });
    // Nomor urutan goresan (untuk pemula): diletakkan di titik awal tiap goresan.
    const nums = A.svgEl('g', { class: 'nums' });
    refs.forEach((r, i) => {
      const p = r.pts[0];
      const t = A.svgEl('text', { x: Math.min(100, Math.max(6, p.x - 4)), y: Math.min(104, Math.max(9, p.y - 3)) });
      t.textContent = i + 1;
      nums.appendChild(t);
    });
    svg.append(tpl, ink, nums, live);
    // Nomor yang sudah ditulis memudar, nomor berikutnya disorot.
    const markNums = () => [...nums.children].forEach((t, i) => {
      t.classList.toggle('done', i < idx);
      t.classList.toggle('cur', i === idx);
    });
    host.appendChild(svg);

    let idx = 0, mistakes = 0, misses = 0, cur = null, line = null, done = false;

    const toLocal = (e) => {
      const rc = svg.getBoundingClientRect();
      return { x: ((e.clientX - rc.left) / rc.width) * 109, y: ((e.clientY - rc.top) / rc.height) * 109 };
    };
    const drawLine = () => line.setAttribute('points', cur.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));

    function hint() {
      const h = A.svgEl('path', { d: strokes[idx], class: 'hint' });
      live.appendChild(h);
      A.animatePaths([h]);
      setTimeout(() => h.remove(), 1600);
    }

    svg.addEventListener('pointerdown', (e) => {
      if (done || !strokes.length) return;
      svg.setPointerCapture(e.pointerId);
      cur = [toLocal(e)];
      line = A.svgEl('polyline', { class: 'user' });
      live.appendChild(line);
      drawLine();
    });
    svg.addEventListener('pointermove', (e) => {
      if (!cur) return;
      const p = toLocal(e);
      if (dist(p, cur[cur.length - 1]) > 0.6) { cur.push(p); drawLine(); }
    });
    const end = () => {
      if (!cur) return;
      const ok = A.matchStroke(cur, refs[idx]);
      const l = line; cur = null; line = null;
      if (ok) {
        l.remove();
        ink.appendChild(A.svgEl('path', { d: strokes[idx], class: 'ok' }));
        idx++; misses = 0; markNums();
        if (idx === strokes.length) finish();
      } else {
        mistakes++; misses++;
        l.classList.add('bad');
        setTimeout(() => l.remove(), 500);
        if (misses >= 2) hint();
      }
      host.dispatchEvent(new CustomEvent('progress', { detail: { idx, total: strokes.length, mistakes } }));
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    function finish() {
      done = true;
      host.classList.add('done');
      // Lulus bila salahnya tidak lebih dari 1 per 4 goresan.
      const res = { mistakes, total: strokes.length, ok: mistakes <= Math.floor(strokes.length / 4) };
      opts.onDone && opts.onDone(res);
    }

    markNums();
    this.setNumbers = (on) => host.classList.toggle('no-nums', !on);
    this.setNumbers(!!opts.numbers);
    this.setTemplate = (on) => host.classList.toggle('no-tpl', !on);
    this.setTemplate(opts.template !== false);
    this.hint = () => { if (!done) { misses = 2; hint(); } };
    this.showOrder = () => {
      const demo = A.charSVG(ch, { cls: 'pad-demo' });
      host.appendChild(demo);
      const t = A.animateStrokes(demo);
      setTimeout(() => demo.remove(), t + 700);
    };
  };
})(App);
