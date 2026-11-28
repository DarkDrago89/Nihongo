// Gambar & animasi urutan goresan dari data KanjiVG (viewBox 0 0 109 109).
(function (A) {
  const NS = 'http://www.w3.org/2000/svg';
  let measure;

  A.svgEl = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  A.getStrokes = (ch) => window.NIHONGO_DATA.strokes[ch] || null;

  // Ubah path SVG menjadi n titik yang berjarak sama sepanjang goresan.
  A.pathPoints = (d, n = 32) => {
    if (!measure) {
      measure = A.svgEl('svg', { width: 0, height: 0, style: 'position:absolute;visibility:hidden' });
      document.body.appendChild(measure);
    }
    const p = A.svgEl('path', { d });
    measure.appendChild(p);
    const len = p.getTotalLength();
    const pts = [];
    for (let i = 0; i < n; i++) { const q = p.getPointAtLength((len * i) / (n - 1)); pts.push({ x: q.x, y: q.y }); }
    p.remove();
    return { pts, len };
  };

  // SVG huruf lengkap. numbers: tampilkan nomor urut goresan.
  A.charSVG = (ch, { numbers = false, cls = 'char-svg' } = {}) => {
    const strokes = A.getStrokes(ch);
    const svg = A.svgEl('svg', { viewBox: '0 0 109 109', class: cls, role: 'img', 'aria-label': ch });
    if (!strokes) return svg;
    const g = A.svgEl('g', { class: 'strokes' });
    strokes.forEach((d) => g.appendChild(A.svgEl('path', { d })));
    svg.appendChild(g);
    if (numbers) {
      const ng = A.svgEl('g', { class: 'stroke-nums' });
      strokes.forEach((d, i) => {
        const p0 = A.pathPoints(d, 2).pts[0];
        const t = A.svgEl('text', { x: Math.max(4, p0.x - 5), y: Math.max(8, p0.y - 2) });
        t.textContent = i + 1;
        ng.appendChild(t);
      });
      svg.appendChild(ng);
    }
    return svg;
  };

  // Animasikan goresan satu per satu (svg harus sudah ada di halaman).
  A.animateStrokes = (svg, speed = 1) => A.animatePaths([...svg.querySelectorAll('g.strokes path')], speed);

  A.animatePaths = (paths, speed = 1) => {
    if (!paths.length) return 0;
    let delay = 0;
    paths.forEach((p) => {
      const L = p.getTotalLength();
      p.style.transition = 'none';
      p.style.strokeDasharray = L;
      p.style.strokeDashoffset = L;
    });
    paths[0].getBoundingClientRect(); // paksa reflow agar transisi dimulai dari awal
    paths.forEach((p) => {
      const L = p.getTotalLength();
      const dur = Math.max(250, L * 9) / speed;
      p.style.transition = `stroke-dashoffset ${dur}ms linear ${delay}ms`;
      p.style.strokeDashoffset = 0;
      delay += dur + 120 / speed;
    });
    return delay;
  };
})(App);
