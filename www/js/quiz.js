// Pembuat soal kuis bergaya JLPT (pilihan ganda 4 opsi).
(function (A) {
  const D = window.NIHONGO_DATA;
  const hasKanji = (s) => /[一-鿿]/.test(s);

  A.keyOf = {
    kana: (x) => 'kana:' + x.char,
    kanji: (x) => 'kanji:' + x.char,
    vocab: (x) => 'vocab:' + x.word + '|' + x.reading,
  };

  // Tiap tipe: sumber item, teks soal, jawaban, dan skor kemiripan untuk pengecoh.
  const TYPES = {
    'kana-romaji': {
      label: 'Kana → Romaji', src: 'kana',
      ask: (x) => ({ big: x.char, sub: 'Bagaimana cara membacanya?' }),
      ans: (x) => x.romaji, jpChoices: false,
      sim: (a, b) => (a.script === b.script ? 2 : 0) + (a.group === b.group ? 1 : 0),
    },
    'romaji-kana': {
      label: 'Romaji → Kana', src: 'kana',
      ask: (x) => ({ big: x.romaji, sub: `Pilih ${x.script} yang tepat`, latin: true }),
      ans: (x) => x.char, jpChoices: true,
      sim: (a, b) => (a.script === b.script ? 3 : 0) + (a.group === b.group ? 1 : 0),
    },
    'kanji-meaning': {
      label: 'Kanji → Arti', src: 'kanji',
      ask: (x) => ({ big: x.char, sub: 'Apa artinya?' }),
      ans: (x) => A.meaning(x), jpChoices: false,
      sim: () => 0,
    },
    'meaning-kanji': {
      label: 'Arti → Kanji', src: 'kanji',
      ask: (x) => ({ big: A.meaning(x), sub: 'Kanji mana yang artinya ini?', latin: true }),
      ans: (x) => x.char, jpChoices: true,
      sim: (a, b) => (Math.abs(a.strokes - b.strokes) <= 2 ? 1 : 0),
    },
    'vocab-reading': {
      label: 'Baca kata (漢字読み)', src: 'vocab', filter: (v) => hasKanji(v.word),
      ask: (x) => ({ big: x.word, sub: 'Bagaimana cara membaca kata ini?' }),
      ans: (x) => x.reading, jpChoices: true,
      // cara baca yang mirip awalannya & panjangnya = pengecoh yang menipu, seperti di JLPT
      sim: (a, b) => (a.reading[0] === b.reading[0] ? 2 : 0) + (Math.abs(a.reading.length - b.reading.length) <= 1 ? 1 : 0)
        + (a.kanji.some((k) => b.kanji.includes(k)) ? 2 : 0),
    },
    'vocab-kanji': {
      label: 'Pilih kanji (表記)', src: 'vocab', filter: (v) => hasKanji(v.word),
      ask: (x) => ({ big: x.reading, sub: 'Penulisan kanji yang benar?' }),
      ans: (x) => x.word, jpChoices: true,
      sim: (a, b) => (a.kanji.some((k) => b.kanji.includes(k)) ? 3 : 0) + (a.word.length === b.word.length ? 1 : 0),
    },
    'vocab-meaning': {
      label: 'Kata → Arti', src: 'vocab',
      ask: (x) => ({ big: x.word, sub: x.word !== x.reading ? x.reading : 'Apa artinya?' }),
      ans: (x) => A.meaning(x), jpChoices: false,
      sim: () => 0,
    },
  };
  A.QUIZ_TYPES = TYPES;

  A.typesFor = (lv) => Object.entries(TYPES)
    .filter(([, t]) => (lv === 'kana' ? t.src === 'kana' : t.src !== 'kana'))
    .map(([id, t]) => ({ id, label: t.label }));

  A.poolFor = (lv, src) => {
    if (src === 'kana') return D.kana;
    return (src === 'kanji' ? D.kanji : D.vocab).filter((x) => x.level === Number(lv));
  };

  // Urutan prioritas: yang jatuh tempo → yang belum pernah → sisanya (kotak rendah dulu).
  A.pickItems = (pool, keyFn, count) => {
    const S = A.store;
    const due = A.shuffle(pool.filter((x) => S.isDue(keyFn(x))));
    const fresh = pool.filter((x) => S.isNew(keyFn(x)));
    const rest = A.shuffle(pool.filter((x) => !S.isNew(keyFn(x)) && !S.isDue(keyFn(x))))
      .sort((a, b) => S.box(keyFn(a)) - S.box(keyFn(b)));
    return [...due, ...fresh, ...rest].slice(0, count);
  };

  function distractors(t, item, pool) {
    const right = t.ans(item);
    const prompt = t.ask(item).big;
    // Buang kandidat yang soalnya identik (mis. じ/ぢ sama-sama "ji", 暑い/熱い sama-sama あつい),
    // karena itu membuat dua jawaban sama-sama benar.
    const sample = pool.filter((x) => t.ask(x).big !== prompt);
    const scored = sample.map((x) => ({ v: t.ans(x), s: t.sim(item, x) + Math.random() * 1.5 }))
      .filter((c) => c.v && c.v !== right)
      .sort((a, b) => b.s - a.s);
    const out = [];
    for (const c of scored) { if (!out.includes(c.v)) out.push(c.v); if (out.length === 3) break; }
    return out;
  }

  A.makeQuestion = (typeId, item, pool) => {
    const t = TYPES[typeId];
    const answer = t.ans(item);
    const choices = A.shuffle([answer, ...distractors(t, item, pool)]);
    return { typeId, item, key: A.keyOf[t.src](item), ...t.ask(item), choices, answer, jpChoices: t.jpChoices };
  };

  A.buildQuiz = (lv, typeId, count = 10) => {
    const t = TYPES[typeId];
    let pool = A.poolFor(lv, t.src);
    if (t.filter) pool = pool.filter(t.filter);
    // Kanji sudah urut frekuensi (yang penting dulu); kosakata di CSV urut abjad, jadi diacak.
    if (t.src === 'vocab') pool = A.shuffle(pool);
    return A.pickItems(pool, A.keyOf[t.src], count).map((it) => A.makeQuestion(typeId, it, pool));
  };

  // Peta kunci progres → [tipe soal, item, pool] untuk sesi Ulangi. Dibuat sekali saat pertama dipakai.
  let byKeyCache = null;
  const reviewIndex = () => {
    if (byKeyCache) return byKeyCache;
    const byKey = {};
    D.kana.forEach((x) => (byKey[A.keyOf.kana(x)] = ['kana-romaji', x, D.kana]));
    D.kanji.forEach((x) => (byKey[A.keyOf.kanji(x)] = ['kanji-meaning', x]));
    D.vocab.forEach((x) => (byKey[A.keyOf.vocab(x)] = [hasKanji(x.word) ? 'vocab-reading' : 'vocab-meaning', x]));
    return (byKeyCache = byKey);
  };
  // Hanya kunci yang bisa dijadikan soal kuis: tanpa 'write:' (punya pelajaran menulis sendiri)
  // dan tanpa item lama yang sudah tidak ada di data.
  const reviewDueKeys = () => A.store.dueKeys().filter((k) => Object.hasOwn(reviewIndex(), k));
  A.reviewDueCount = () => reviewDueKeys().length;

  // Sesi ulangan: semua item yang jatuh tempo, campuran tipe soal.
  A.buildReview = (limit = 20) => {
    const byKey = reviewIndex();
    const keys = A.shuffle(reviewDueKeys()).slice(0, limit);
    return keys.map((k) => {
      const [type, item, p] = byKey[k];
      const pool = p || A.poolFor(item.level, TYPES[type].src).filter(TYPES[type].filter || (() => true));
      return A.makeQuestion(type, item, pool);
    });
  };
})(App);
