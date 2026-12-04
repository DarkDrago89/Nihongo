// Layar-layar aplikasi (gaya Zen). Setiap view mengisi #app lalu memasang event handler-nya sendiri.
(function (A) {
  const D = window.NIHONGO_DATA;
  const G = A.gamify;
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = A.esc;
  const now = () => new Date();
  const stats = () => A.store.stats();
  const STAGES = ['kana', 5, 4, 3, 2];
  const STAGE_TITLE = { kana: 'Hiragana & Katakana', 5: 'Dasar', 4: 'Dasar lanjut', 3: 'Menengah', 2: 'Menengah atas' };
  const STAGE_CHAR = { kana: 'あ', 5: '日', 4: '会', 3: '政', 2: '営' };
  const STAGE_COLOR = { kana: 'orange', 5: 'yellow', 4: 'blue', 3: 'orange', 2: 'yellow' };

  const kanjiByChar = Object.fromEntries(D.kanji.map((k) => [k.char, k]));
  const kanaByChar = Object.fromEntries(D.kana.map((k) => [k.char, k]));
  const vocabByKanji = {};
  for (const v of D.vocab) for (const c of v.kanji) (vocabByKanji[c] = vocabByKanji[c] || []).push(v);
  for (const c in vocabByKanji) vocabByKanji[c].sort((a, b) => b.level - a.level || a.word.length - b.word.length);

  const app = () => $('#app');
  let cleanup = null;
  function render(html, onKey) {
    if (cleanup) { cleanup(); cleanup = null; }
    document.querySelectorAll('.petal').forEach((p) => p.remove()); // kelopak dari layar selesai tidak ikut ke layar berikutnya
    app().innerHTML = html;
    window.scrollTo(0, 0);
    if (onKey) {
      document.addEventListener('keydown', onKey);
      cleanup = () => document.removeEventListener('keydown', onKey);
    }
  }
  const lessonMode = (on) => document.body.classList.toggle('lesson', on);

  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (a, b) => `<div class="bar"><i style="width:${pct(a, b)}%"></i></div>`;
  const meaningHTML = (item) =>
    `${esc(A.meaning(item))}${A.isFallback(item) ? ' <span class="fallback" title="Terjemahan Indonesia belum ada">EN</span>' : ''}`;

  // Lingkaran progres SVG: garis lingkaran yang terisi mulai dari atas, angka di tengah.
  A.ring = (value, goal, size = 64, cls = '') => {
    const c = size / 2, r = c - 6, len = 2 * Math.PI * r, p = Math.min(1, goal ? value / goal : 0);
    return `<svg class="ring ${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${value} dari ${goal} XP">
      <circle class="track" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="7"/>
      ${p > 0 ? `<circle class="fill" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${len.toFixed(2)}" stroke-dashoffset="${(len * (1 - p)).toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>` : ''}
      <text x="${c}" y="${c + 4}" text-anchor="middle" font-size="${size < 70 ? 12 : 14}">${value}/${goal}</text></svg>`;
  };

  // Huruf dihitung "bisa ditulis" bila tulisan terakhirnya lulus (kotak ≥ 2; gagal → kembali ke kotak 1).
  const writeCount = (list) => [list.filter((k) => A.store.box('write:' + k.char) >= 2).length, list.length];
  function stageStats(lv) {
    const S = A.store;
    if (lv === 'kana') return {
      main: [D.kana.filter((k) => S.learned(A.keyOf.kana(k))).length, D.kana.length],
      write: writeCount(D.kana.filter((k) => k.write)),
    };
    const kj = D.kanji.filter((k) => k.level === lv), vc = D.vocab.filter((v) => v.level === lv);
    return {
      main: [kj.filter((k) => S.learned(A.keyOf.kanji(k))).length, kj.length],
      vocab: [vc.filter((v) => S.learned(A.keyOf.vocab(v))).length, vc.length],
      write: writeCount(kj),
    };
  }
  const recommendedStage = () => STAGES.find((lv) => pct(...stageStats(lv).main) < 80) || 2;
  const greeting = () => { const h = now().getHours(); return h < 11 ? ['おはよう', 'Selamat pagi'] : h < 18 ? ['こんにちは', 'Selamat siang'] : ['こんばんは', 'Selamat malam']; };

  A.views = {};

  // ---------------- Beranda ----------------
  A.views.home = () => {
    const s = stats(), xp = G.todayXp(s, now()), goal = s.goal;
    const due = A.reviewDueCount(), rec = recommendedStage();
    const cont = due
      ? { href: '#/review', label: `Ulangi ${due} item yang jatuh tempo` }
      : { href: `#/quiz/${rec}/${A.typesFor(rec)[0].id}`, label: `Lanjutkan belajar · ${A.levelName(rec)}` };
    const [jp, id] = greeting();
    render(`
      <section class="hero">
        <p class="hello"><span class="sec-tag jp">${jp}</span> ${id}!</p>
        <div class="goal-card">
          ${A.ring(xp, goal, 78)}
          <div class="bubble left">
            <b>${xp >= goal ? 'Target hari ini tercapai!' : `${goal - xp} XP lagi, semangat!`}</b>
            <small><span class="jp">今日の目標</span> · ${xp}/${goal} XP</small>
          </div>
        </div>
        <a class="btn primary big" href="${cont.href}">${cont.label} ${A.icon('arrow')}</a>
      </section>
      <h2 class="sec-title">${A.icon('sparkle', 'spark')}<span class="sec-tag jp">レベル別</span>Pilih level${A.icon('sparkle', 'spark')}</h2>
      <section class="banners">${STAGES.map((lv, k) => {
        const st = stageStats(lv);
        return `<a class="banner c-${STAGE_COLOR[lv]} ${k % 2 ? 'alt' : ''} ${lv === rec ? 'rec' : ''}" href="#/stage/${lv}">
          ${lv === rec ? '<span class="tag">Disarankan</span>' : ''}
          <span class="b-ch">${STAGE_CHAR[lv]}</span>
          <span class="b-body"><span class="b-lv">${A.levelName(lv)}</span><span class="b-title">${STAGE_TITLE[lv]}</span>
            <span class="b-sub">${st.main[0]}/${st.main[1]} dikuasai · ${st.write[0]} ditulis</span>${bar(...st.main)}</span>
          <span class="pill">Mulai ${A.icon('arrow')}</span></a>`;
      }).join('')}</section>`);
  };

  // ---------------- Halaman level ----------------
  const tile = (ch, key, href, small = '') =>
    `<a class="tile b${A.store.box(key)}" href="${href}"><span class="tile-ch">${esc(ch)}</span>${small ? `<span class="tile-sm">${esc(small)}</span>` : ''}</a>`;

  A.views.stage = (lv) => {
    let body;
    if (lv === 'kana') {
      const groups = { dasar: 'Dasar', dakuten: 'Dakuten & handakuten', yoon: 'Yōon (gabungan)' };
      body = ['hiragana', 'katakana'].map((script) => `<h2>${script[0].toUpperCase() + script.slice(1)}</h2>` +
        Object.entries(groups).map(([g, label]) => `<h3>${label}</h3><div class="grid">${D.kana
          .filter((k) => k.script === script && k.group === g)
          .map((k) => tile(k.char, A.keyOf.kana(k), '#/k/' + encodeURIComponent(k.char), k.romaji)).join('')}</div>`).join('')).join('');
    } else {
      const list = D.kanji.filter((k) => k.level === lv);
      body = `<div class="grid">${list.map((k) => tile(k.char, A.keyOf.kanji(k), '#/k/' + encodeURIComponent(k.char))).join('')}</div>`;
    }
    const st = stageStats(lv);
    render(`
      <nav class="crumbs"><a href="#/">Beranda</a> › ${A.levelName(lv)}</nav>
      <h1><span class="jp">${STAGE_CHAR[lv]}</span> ${A.levelName(lv)} · ${STAGE_TITLE[lv]}</h1>
      <p class="muted" style="margin:0">${lv === 'kana' ? `${st.main[0]}/${st.main[1]} kana dikuasai (kuis) · Menulis ${st.write[0]}/${st.write[1]}`
        : `Kanji ${st.main[0]}/${st.main[1]} · Kata ${st.vocab[0]}/${st.vocab[1]} · Menulis ${st.write[0]}/${st.write[1]}`}</p>
      <div class="modes">
        <a class="btn primary" href="#/quiz/${lv}">${A.icon('quiz')} Kuis</a>
        <a class="btn ok" href="#/write/${lv}">${A.icon('pencil')} Menulis</a>
        ${lv !== 'kana' ? `<a class="btn" href="#/vocab/${lv}">${A.icon('book')} Kosakata</a>` : ''}
      </div>
      <div class="legend"><span class="dot b0"></span>baru <span class="dot b1"></span>sulit
        <span class="dot b2"></span>mulai ingat <span class="dot b4"></span>hafal</div>
      ${body}`);
  };

  // ---------------- Detail kanji / kana ----------------
  A.views.detail = (ch) => {
    const k = kanjiByChar[ch], kana = kanaByChar[ch];
    if (!k && !kana) return render('<p>Karakter tidak ditemukan.</p>');
    const lv = k ? k.level : 'kana';
    const siblings = k ? D.kanji.filter((x) => x.level === lv) : D.kana.filter((x) => x.script === kana.script);
    const i = siblings.findIndex((x) => x.char === ch);
    const prev = siblings[i - 1], next = siblings[i + 1];
    const canWrite = !!A.getStrokes(ch);
    let info;
    if (k) {
      const ex = (vocabByKanji[ch] || []).slice(0, 6);
      info = `<p class="meaning">${meaningHTML(k)} ${A.speakerButton(A.speechText(k), 'Dengarkan cara baca')}</p>
        <dl class="facts">
          <dt>On'yomi</dt><dd class="jp">${k.on.map(esc).join('、') || '—'}</dd>
          <dt>Kun'yomi</dt><dd class="jp">${k.kun.map((r) => esc(A.fmtKun(r))).join('、') || '—'}</dd>
          <dt>Goresan</dt><dd>${k.strokes}</dd><dt>Level</dt><dd>N${k.level}</dd>
        </dl>
        ${ex.length ? `<h3>Contoh kosakata</h3><ul class="vlist">${ex.map(vocabRow).join('')}</ul>` : ''}`;
    } else {
      info = `<p class="meaning">${esc(kana.romaji)} ${A.speakerButton(A.speechText(kana))}</p>
        <dl class="facts"><dt>Jenis</dt><dd>${kana.script}</dd>${canWrite ? `<dt>Goresan</dt><dd>${A.getStrokes(ch).length}</dd>` : ''}</dl>
        ${kana.group === 'yoon' ? '<p class="muted">Yōon adalah gabungan dua huruf; latih menulis masing-masing hurufnya.</p>' : ''}`;
    }
    render(`
      <nav class="crumbs"><a href="#/">Beranda</a> › <a href="#/stage/${lv}">${A.levelName(lv)}</a> › ${esc(ch)}</nav>
      <article class="detail">
        <div class="detail-char">
          <div class="big-svg" id="big"></div>
          ${canWrite ? `<div class="row center"><button class="btn" id="play">${A.icon('play')} Urutan goresan</button>
            <a class="btn ok" href="#/write/${lv}/${encodeURIComponent(ch)}">${A.icon('pencil')} Latih menulis</a></div>`
            : `<div class="big-text jp">${esc(ch)}</div>`}
        </div>
        <div class="detail-info">${info}</div>
      </article>
      <nav class="pager">
        ${prev ? `<a class="btn ghost" href="#/k/${encodeURIComponent(prev.char)}">‹ ${esc(prev.char)}</a>` : '<span></span>'}
        ${next ? `<a class="btn ghost" href="#/k/${encodeURIComponent(next.char)}">${esc(next.char)} ›</a>` : '<span></span>'}
      </nav>`);
    if (canWrite) {
      const svg = A.charSVG(ch, { numbers: true, cls: 'char-svg big' });
      $('#big').appendChild(svg);
      $('#play').onclick = () => A.animateStrokes(svg);
    } else $('#big').remove();
  };

  function vocabRow(v) {
    return `<li class="b${A.store.box(A.keyOf.vocab(v))}"><span class="vw jp">${esc(v.word)}</span>
      ${v.word !== v.reading ? `<span class="vr jp">${esc(v.reading)}</span>` : ''}
      <span class="vm">${meaningHTML(v)}</span><span class="vl">N${v.level} ${A.speakerButton(A.speechText(v))}</span></li>`;
  }

  // ---------------- Daftar kosakata ----------------
  A.views.vocab = (lv) => {
    const all = D.vocab.filter((v) => v.level === lv);
    render(`
      <nav class="crumbs"><a href="#/">Beranda</a> › <a href="#/stage/${lv}">N${lv}</a> › Kosakata</nav>
      <div class="page-head"><h1>Kosakata N${lv} <small>(${all.length})</small></h1>
        <a class="btn primary" href="#/quiz/${lv}">${A.icon('quiz')} Kuis kosakata</a></div>
      <input class="search" id="q" placeholder="Saring: kata, cara baca, atau arti…" autocomplete="off">
      <ul class="vlist" id="list"></ul><div class="center row" style="margin-top:.8rem"><button class="btn" id="more" hidden>Tampilkan lebih banyak</button></div>`);
    let shown = 0, items = all;
    const list = $('#list'), more = $('#more');
    const page = () => {
      list.insertAdjacentHTML('beforeend', items.slice(shown, shown + 100).map(vocabRow).join(''));
      shown += 100; more.hidden = shown >= items.length;
    };
    more.onclick = page;
    $('#q').oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      items = q ? all.filter((v) => v.word.includes(q) || v.reading.includes(q) || A.meaning(v).toLowerCase().includes(q)) : all;
      list.innerHTML = ''; shown = 0; page();
    };
    page();
  };

  // ---------------- Cari ----------------
  A.views.search = () => {
    render(`<h1>Cari</h1>
      <input class="search" id="q" placeholder="Kanji, kata, hiragana, atau arti (mis. 営, えいぎょう, usaha)" autocomplete="off" autofocus>
      <div id="res"><p class="muted">Ketik minimal 1 karakter.</p></div>`);
    let t;
    $('#q').oninput = (e) => {
      clearTimeout(t);
      t = setTimeout(() => {
        const q = e.target.value.trim().toLowerCase();
        const res = $('#res');
        if (!res) return; // sudah pindah layar sebelum jeda selesai
        if (!q) { res.innerHTML = ''; return; }
        const kj = D.kanji.filter((k) => k.char === q || k.on.includes(q) || k.kun.some((r) => r.replace(/[.-]/g, '').startsWith(q))
          || (q.length > 2 && A.meaning(k).toLowerCase().includes(q))).slice(0, 40);
        const vc = D.vocab.filter((v) => v.word.includes(q) || v.reading.startsWith(q)
          || (q.length > 2 && A.meaning(v).toLowerCase().includes(q))).slice(0, 60);
        res.innerHTML =
          (kj.length ? `<h3>Kanji</h3><div class="grid">${kj.map((k) => tile(k.char, A.keyOf.kanji(k), '#/k/' + encodeURIComponent(k.char), 'N' + k.level)).join('')}</div>` : '')
          + (vc.length ? `<h3>Kosakata</h3><ul class="vlist">${vc.map(vocabRow).join('')}</ul>` : '')
          || '<p class="muted">Tidak ada hasil.</p>';
      }, 150);
    };
  };

  // ---------------- Kuis ----------------
  A.views.quizMenu = (lv) => {
    render(`
      <nav class="crumbs"><a href="#/">Beranda</a> › <a href="#/stage/${lv}">${A.levelName(lv)}</a> › Kuis</nav>
      <h1>Kuis ${A.levelName(lv)}</h1>
      <p class="muted">10 soal per pelajaran · +${G.XP.correct} XP tiap jawaban benar · bonus +${G.XP.perfect} XP kalau sempurna.</p>
      <div class="modes">${A.typesFor(lv).map((t) => `<a class="btn big" href="#/quiz/${lv}/${t.id}">${t.label}</a>`).join('')}</div>`);
  };
  A.views.quiz = (lv, typeId) => runQuiz(() => A.buildQuiz(lv, typeId), `#/quiz/${lv}`);
  A.views.review = () => runQuiz(() => A.buildReview(), '#/');

  function explain(q) {
    const it = q.item;
    if (it.romaji) return `<span class="jp">${esc(it.char)}</span> = ${esc(it.romaji)}`;
    if (it.word) return `<span class="jp">${esc(it.word)}</span>${it.word !== it.reading ? ` 【<span class="jp">${esc(it.reading)}</span>】` : ''}: ${meaningHTML(it)}`;
    return `<a class="jp" href="#/k/${encodeURIComponent(it.char)}">${esc(it.char)}</a>: ${meaningHTML(it)}
      · <span class="jp">${[...it.on, ...it.kun.map(A.fmtKun)].slice(0, 4).map(esc).join('、')}</span>`;
  }
  const sheet = (ok, title, body, btn) =>
    `<div class="sheet ${ok ? 'ok' : 'no'}" role="status"><div class="sheet-in"><div class="msg"><div class="ttl">${title}</div><div>${body}</div></div>
      <button class="btn ${ok ? 'ok' : 'warn'}" id="next">${btn}</button></div></div>`;

  function runQuiz(build, backHref) {
    let qs, i, correct, combo, answered, xpStart, xpGained;
    const wrong = [];
    function start() {
      qs = build(); i = 0; correct = 0; combo = 0; xpGained = 0; wrong.length = 0;
      xpStart = G.lessonStart(stats(), now());
      if (!qs.length) {
        lessonMode(false);
        return render(`<div class="done"><div class="em">${A.icon('check')}</div><h1>Tidak ada yang perlu diulang sekarang</h1>
          <p class="muted">Semua item sudah kamu ulang. Lanjutkan dengan materi baru!</p>
          <a class="btn primary" href="#/">Kembali ke Beranda</a></div>`);
      }
      show();
    }
    const onKey = (e) => {
      if (/^[1-4]$/.test(e.key) && !answered && Number(e.key) <= qs[i].choices.length) choose(Number(e.key) - 1);
      else if ((e.key === 'Enter' || e.key === ' ') && answered) { e.preventDefault(); next(); }
    };
    const comboText = () => (combo >= 3 ? `x${combo} ${A.icon('flame')}` : `${i + 1}/${qs.length}`);
    function show() {
      const q = qs[i]; answered = false;
      lessonMode(true);
      render(`
        <div class="lesson-top"><a class="x" href="${backHref}" aria-label="Keluar">✕</a>
          <div class="lesson-bar"><i style="width:${pct(i, qs.length)}%"></i></div><span class="combo" id="combo">${comboText()}</span></div>
        <div class="q-label">${esc(A.QUIZ_TYPES[q.typeId].label)}</div>
        <div class="q-card"><div class="q-big ${q.latin ? '' : 'jp'}">${esc(q.big)}</div><div class="q-sub">${esc(q.sub)}</div></div>
        <div class="q-choices">${q.choices.map((c, j) =>
          `<button class="choice ${q.jpChoices ? 'jp' : ''}" data-j="${j}"><kbd>${j + 1}</kbd>${esc(c)}</button>`).join('')}</div>
        <div id="fb"></div>`, onKey);
      app().querySelectorAll('.choice').forEach((b) => (b.onclick = () => choose(Number(b.dataset.j))));
    }
    function choose(j) {
      if (answered) return; answered = true;
      const q = qs[i], ok = q.choices[j] === q.answer;
      A.store.record(q.key, ok);
      if (ok) {
        correct++; combo++; xpGained += G.XP.correct;
        G.addXp(stats(), G.XP.correct, now()); A.store.saveStats();
        A.fx.play('right');
      } else { combo = 0; wrong.push(q); A.fx.play('wrong'); }
      app().querySelectorAll('.choice').forEach((b, k) => {
        b.disabled = true;
        if (q.choices[k] === q.answer) b.classList.add('right');
        else if (k === j) b.classList.add('wrong');
      });
      const c = $('#combo');
      c.innerHTML = comboText();
      if (ok && combo >= 3) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
      $('#fb').innerHTML = ok
        ? sheet(true, `${A.icon('check')} 正解! Benar +${G.XP.correct} XP`, explain(q), 'LANJUT')
        : sheet(false, `${A.icon('x')} 残念… Belum tepat`, `Jawaban: ${explain(q)} · Akan muncul lagi nanti.`, 'MENGERTI');
      $('#fb .msg').insertAdjacentHTML('beforeend', A.speakerButton(A.speechText(q.item)));
      if (stats().sound) setTimeout(() => A.speak(A.speechText(q.item)), 350);
      $('#next').onclick = next;
      $('#next').focus();
    }
    function next() { i++; i < qs.length ? show() : finish(); }
    function finish() {
      const perfect = correct === qs.length;
      if (perfect) { xpGained += G.XP.perfect; G.addXp(stats(), G.XP.perfect, now()); A.store.saveStats(); }
      A.views.lessonDone({
        xp: xpGained, correct, total: qs.length, perfect,
        wrongItemsHTML: wrong.map((q) => `<li>${explain(q)}</li>`).join(''),
        goalHit: G.goalHitSince(stats(), xpStart, now()),
        again: start, backHref,
      });
    }
    start();
  }

  // ---------------- Selesai pelajaran ----------------
  A.views.lessonDone = ({ xp, correct, total, perfect, wrongItemsHTML, goalHit, again, backHref }) => {
    const s = stats();
    G.completeLesson(s, now()); A.store.saveStats();
    const st = G.streak(s, now()), acc = pct(correct, total);
    const good = acc >= 80;
    A.fx.play('done');
    const go = () => (location.hash === backHref ? A.route() : (location.hash = backHref));
    lessonMode(true);
    render(`
      <div class="done">
        <div class="em">${A.icon(good ? 'star' : 'sparkle')}</div>
        <div class="jp-title">${good ? 'よくできました!' : 'がんばりました!'}</div>
        <div class="muted">${good ? 'Pelajaran selesai, kerja bagus!' : 'Pelajaran selesai. Terus berlatih, pasti makin lancar!'}</div>
        <div class="stats3">
          <div class="stat xp"><div class="k">XP</div><div class="v">+${xp}</div></div>
          <div class="stat acc"><div class="k">AKURASI</div><div class="v">${acc}%</div></div>
          <div class="stat st"><div class="k">STREAK</div><div class="v">${A.icon('flame')}${st}</div></div>
        </div>
        ${goalHit ? `<div class="goal-hit">${A.icon('target')} 今日の目標 · Target harian tercapai!</div>` : ''}
        ${perfect ? `<p class="muted">Sempurna! Bonus +${G.XP.perfect} XP!</p>` : ''}
        <div class="row center" style="flex-direction:column;align-items:stretch;max-width:420px;margin:0 auto">
          <button class="btn primary big" id="cont">LANJUTKAN</button>
          <button class="btn ghost" id="again">${A.icon('undo')} Ulangi pelajaran</button>
        </div>
        ${wrongItemsHTML ? `<h3>Perlu diulang</h3><ul class="plain">${wrongItemsHTML}</ul>` : ''}
      </div>`, (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    $('#cont').onclick = go;
    $('#again').onclick = again;
    if (good) A.fx.petals(document.body);
  };

  // ---------------- Menulis (5 huruf per pelajaran) ----------------
  const TPL_KEY = 'nihongo.writeTemplate';
  const NUMS_KEY = 'nihongo.strokeNums';
  const WRITE_LESSON = 5;
  A.views.write = (lv, startCh) => {
    const pool = lv === 'kana' ? D.kana.filter((k) => k.write) : D.kanji.filter((k) => k.level === lv);
    const backHref = `#/stage/${lv}`;
    let items, i, results, graded, xpGained, xpStart, mistakesTotal;
    let tplOn = localStorage.getItem(TPL_KEY) !== '0';
    // Nomor urutan goresan: menyala otomatis untuk pemula (Kana & N5), bisa diubah sendiri.
    const savedNums = localStorage.getItem(NUMS_KEY);
    let numsOn = savedNums === null ? (lv === 'kana' || lv === 5) : savedNums === '1';

    function start(first) {
      const S = A.store, key = (x) => 'write:' + x.char;
      let order = G.writeOrder(
        A.shuffle(pool.filter((x) => S.isDue(key(x)))),
        pool.filter((x) => S.isNew(key(x))),
        A.shuffle(pool.filter((x) => !S.isNew(key(x)) && !S.isDue(key(x)))).sort((a, b) => S.box(key(a)) - S.box(key(b))),
        pool.length);
      const s = first && startCh && pool.find((x) => x.char === startCh);
      if (s) order = [s, ...order.filter((x) => x !== s)];
      items = order.slice(0, WRITE_LESSON);
      i = 0; results = []; graded = []; xpGained = 0; mistakesTotal = 0;
      xpStart = G.lessonStart(stats(), now());
      show();
    }

    function show() {
      const it = items[i];
      const isKanji = !!it.meaning_en;
      const prompt = isKanji
        ? `<div class="w-meaning">${meaningHTML(it)}</div>
           <div class="w-read jp">${[...it.on, ...it.kun.map(A.fmtKun)].slice(0, 5).map(esc).join('、')}</div>`
        : `<div class="w-meaning">${esc(it.romaji)}</div><div class="w-read">${it.script}</div>`;
      lessonMode(true);
      render(`
        <div class="lesson-top"><a class="x" href="${backHref}" aria-label="Keluar">✕</a>
          <div class="lesson-bar"><i style="width:${pct(i, items.length)}%"></i></div><span class="combo">${i + 1}/${items.length}</span></div>
        <div class="q-label">Tulis huruf ini</div>
        <div class="write-wrap">
          <div class="w-prompt">${prompt}
            <div class="w-say">${A.speakerButton(A.speechText(it))}</div>
            <label class="switch"><input type="checkbox" id="tpl" ${tplOn ? 'checked' : ''}> Tampilkan contoh samar</label>
            <label class="switch"><input type="checkbox" id="nums" ${numsOn ? 'checked' : ''}> ${A.icon('hash')} Nomor urutan goresan</label></div>
          <div id="pad"></div>
          <div class="w-status" id="st">Goresan 0/${A.getStrokes(it.char).length}</div>
          <div class="row center">
            <button class="btn" id="hint">${A.icon('bulb')} Petunjuk</button>
            <button class="btn" id="order">${A.icon('play')} Urutan</button>
            <button class="btn" id="retry">${A.icon('undo')} Ulangi</button>
            <button class="btn ghost" id="skip">Lewati</button>
          </div>
        </div>
        <div id="wres"></div>`, (e) => { if (e.key === 'Enter' && $('#next')) { e.preventDefault(); next(); } });
      const host = $('#pad');
      const pad = new A.WritingPad(host, it.char, {
        template: tplOn,
        numbers: numsOn,
        onDone: (r) => {
          // Hanya tulisan pertama yang dinilai; "↺ Ulangi" sesudahnya = latihan tambahan tanpa XP.
          if (graded[i]) {
            host.classList.remove('no-tpl');
            $('#wres').innerHTML = sheet(r.ok, r.ok ? `${A.icon('check')} Latihan tambahan selesai` : 'Latihan tambahan',
              `<span class="jp">${esc(it.char)}</span> · salah ${r.mistakes} dari ${r.total} goresan · tidak menambah XP`, 'LANJUT');
            $('#next').onclick = next;
            $('#next').focus();
            return;
          }
          graded[i] = true;
          A.store.record('write:' + it.char, r.ok);
          results[i] = r.ok; mistakesTotal += r.mistakes;
          host.classList.remove('no-tpl');
          if (r.ok) {
            xpGained += G.XP.write; G.addXp(stats(), G.XP.write, now()); A.store.saveStats();
            A.fx.play('right'); host.classList.add('pop');
          } else A.fx.play('wrong');
          $('#skip').remove();
          $('#wres').innerHTML = r.ok
            ? sheet(true, `${A.icon('check')} 上手! Bagus +${G.XP.write} XP`, `<span class="jp">${esc(it.char)}</span> · salah ${r.mistakes} dari ${r.total} goresan`, 'LANJUT')
            : sheet(false, `${A.icon('x')} 残念… Masih banyak salah`, `<span class="jp">${esc(it.char)}</span> · salah ${r.mistakes} dari ${r.total} goresan. Akan muncul lagi nanti.`, 'MENGERTI');
          $('#next').onclick = next;
          $('#next').focus();
        },
      });
      host.addEventListener('progress', (e) => {
        $('#st').textContent = `Goresan ${e.detail.idx}/${e.detail.total}${e.detail.mistakes ? ' · salah ' + e.detail.mistakes : ''}`;
      });
      $('#tpl').onchange = (e) => { tplOn = e.target.checked; localStorage.setItem(TPL_KEY, tplOn ? '1' : '0'); pad.setTemplate(tplOn); };
      $('#nums').onchange = (e) => { numsOn = e.target.checked; localStorage.setItem(NUMS_KEY, numsOn ? '1' : '0'); pad.setNumbers(numsOn); };
      $('#hint').onclick = () => pad.hint();
      $('#order').onclick = () => pad.showOrder();
      $('#retry').onclick = show;
      // Setelah dinilai (lalu "Ulangi" untuk latihan tambahan), Lewati tidak boleh menghapus hasil yang sudah ada.
      if (graded[i]) $('#skip').remove();
      else $('#skip').onclick = () => { results[i] = false; next(); };
    }

    function next() {
      i++;
      if (i < items.length) return show();
      const done = results.filter(Boolean).length;
      const perfect = done === items.length && mistakesTotal === 0;
      if (perfect) { xpGained += G.XP.perfect; G.addXp(stats(), G.XP.perfect, now()); A.store.saveStats(); }
      A.views.lessonDone({
        xp: xpGained, correct: done, total: items.length, perfect,
        wrongItemsHTML: items.filter((_, k) => !results[k])
          .map((x) => `<li><a class="jp" href="#/k/${encodeURIComponent(x.char)}">${esc(x.char)}</a>: ${x.romaji ? esc(x.romaji) : meaningHTML(x)}</li>`).join(''),
        goalHit: G.goalHitSince(stats(), xpStart, now()),
        again: () => start(false), backHref,
      });
    }
    start(true);
  };

  // ---------------- Profil ----------------
  const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const GOAL_LABEL = { 20: 'Santai', 50: 'Normal', 100: 'Serius' };
  A.views.profile = () => {
    const s = stats(), today = now(), xp = G.todayXp(s, today);
    const totalXp = Object.values(s.days).reduce((t, d) => t + (d.xp || 0), 0);
    const kj = D.kanji.filter((k) => A.store.learned(A.keyOf.kanji(k))).length;
    const vc = D.vocab.filter((v) => A.store.learned(A.keyOf.vocab(v))).length;
    const week = G.last7(s, today).map((d, k) => {
      const [y, m, dd] = d.key.split('-').map(Number);
      return `<div class="${k === 6 ? 'today' : ''}">${DAY_NAMES[new Date(y, m - 1, dd).getDay()]}<i class="${d.active ? 'on' : ''}"></i></div>`;
    }).join('');
    const stat = (cls, k, v) => `<div class="stat ${cls}"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    render(`
      <div class="prof-head">${A.ring(xp, s.goal, 84, 'light')}
        <div><h1 style="margin:0">Profil</h1><div class="muted"><span class="jp">今日の目標</span> · ${xp}/${s.goal} XP hari ini</div></div></div>
      <section class="card"><h3>Statistik</h3>
        <div class="stat-grid">
          ${stat('st', 'STREAK', `${A.icon('flame')} ${G.streak(s, today)} hari`)}
          ${stat('st', 'TERBAIK', `${A.icon('trophy')} ${s.best} hari`)}
          ${stat('xp', 'TOTAL XP', `${A.icon('star')} ${totalXp}`)}
          ${stat('acc', 'KANJI DIKUASAI', `${kj}/${D.kanji.length}`)}
          ${stat('acc', 'KATA DIKUASAI', `${vc}/${D.vocab.length}`)}
        </div>
        <h3>7 hari terakhir</h3><div class="week">${week}</div>
      </section>
      <section class="card"><h3>Pengaturan</h3>
        <div class="setting"><div><b>Target harian</b><div class="muted small">XP yang ingin dicapai setiap hari</div></div>
          <div class="seg">${G.GOALS.map((g) => `<button class="btn ${g === s.goal ? 'sel' : ''}" data-goal="${g}">${GOAL_LABEL[g]} ${g}</button>`).join('')}</div></div>
        <div class="setting"><div><b>Efek suara</b><div class="muted small">Nada lembut saat benar/salah</div></div>
          <button class="btn ${s.sound ? 'sel' : ''}" id="snd">${s.sound ? A.icon('bell') + ' Nyala' : A.icon('bellOff') + ' Mati'}</button></div>
        <div class="setting"><div><b>Bahasa arti</b><div class="muted small">Indonesia memakai terjemahan bila ada, sisanya Inggris</div></div>
          <div class="seg"><button class="btn ${A.lang === 'en' ? 'sel' : ''}" data-lang="en">English</button>
            <button class="btn ${A.lang === 'id' ? 'sel' : ''}" data-lang="id">Indonesia</button></div></div>
      </section>
      <section class="card"><h3>Cara belajar yang disarankan</h3>
        <ol>
          <li><b>Kuis</b> setiap hari sampai target harian tercapai. Jawaban salah akan muncul lagi lebih cepat.</li>
          <li><b>Menulis</b>: mulai dengan contoh samar, lalu matikan untuk menulis dari ingatan.</li>
          <li><b>Ulangi</b>: item jatuh tempo muncul dengan jeda 0/1/3/7/14 hari.</li>
        </ol>
      </section>
      <section class="card"><h3>Progres</h3>
        <p class="muted small">Progres, XP, dan streak tersimpan di perangkat ini. Ekspor untuk cadangan atau pindah perangkat.</p>
        <div class="row"><button class="btn" id="exp">Ekspor</button>
          <label class="btn">Impor file<input type="file" id="imp" accept="application/json" hidden></label>
          <button class="btn" id="impt">Impor dari teks</button>
          <button class="btn danger" id="rst">Hapus semua</button></div>
      </section>
      <section class="card"><h3>Sumber data & lisensi</h3>
        <ul class="small">
          <li>Urutan goresan: <b>KanjiVG</b> © Ulrich Apel, CC BY-SA 3.0</li>
          <li>Kanji & level JLPT: <b>kanji-data</b> (David Gouveia, MIT), berbasis <b>KANJIDIC2</b> © EDRDG (CC BY-SA 4.0) dan daftar JLPT Jonathan Waller</li>
          <li>Kosakata: <b>open-anki-jlpt-decks</b> (Jamie Sinclair, MIT), arti dari <b>JMdict</b> © EDRDG (CC BY-SA 4.0)</li>
          <li>Font: <b>Nunito</b> © The Nunito Project Authors, SIL OFL 1.1</li>
        </ul>
        <p class="muted small">File di <code>data/</code> adalah turunan data di atas (CC BY-SA 4.0). Level JLPT resmi tidak dipublikasikan sejak 2010; daftar ini perkiraan komunitas.</p>
      </section>`);
    app().querySelectorAll('[data-goal]').forEach((b) => (b.onclick = () => { s.goal = Number(b.dataset.goal); A.store.saveStats(); A.route(); }));
    app().querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => { A.setLang(b.dataset.lang); A.route(); }));
    $('#snd').onclick = () => { s.sound = !s.sound; A.store.saveStats(); if (s.sound) A.fx.play('right'); A.route(); };
    $('#exp').onclick = async () => {
      if (window.Capacitor) { // WebView Android tidak bisa mengunduh blob → salin ke clipboard
        try { await navigator.clipboard.writeText(A.store.exportJSON()); alert('Progres disalin ke clipboard. Simpan sebagai cadangan, lalu pakai "Impor dari teks".'); }
        catch { prompt('Salin teks progres ini:', A.store.exportJSON()); }
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([A.store.exportJSON()], { type: 'application/json' }));
      a.download = `nihongo-progres-${G.dayKey(now())}.json`;
      a.click();
    };
    const doImport = (text) => {
      try { A.store.importJSON(text); alert('Progres berhasil diimpor.'); A.route(); }
      catch (err) { alert('Gagal impor: ' + err.message); }
    };
    $('#imp').onchange = async (e) => doImport(await e.target.files[0].text());
    $('#impt').onclick = () => { const t = prompt('Tempel teks progres hasil ekspor:'); if (t) doImport(t); };
    $('#rst').onclick = () => { if (confirm('Hapus semua progres, XP, dan streak? Ini tidak bisa dibatalkan.')) { A.store.reset(); A.route(); } };
  };
})(App);
