// Pemilih bahasa arti (EN/ID) + utilitas kecil.
(function (A) {
  const KEY = 'nihongo.lang';
  const D = window.NIHONGO_DATA;

  // Gabungkan terjemahan Indonesia dari data/meaning-id.js (file yang boleh diedit manual)
  const ID = D.meaningId || { kanji: {}, vocab: {} };
  for (const k of D.kanji) if (ID.kanji[k.char]) k.meaning_id = ID.kanji[k.char];
  for (const v of D.vocab) {
    const t = ID.vocab[v.word + '|' + v.reading] || ID.vocab[v.word];
    if (t) v.meaning_id = t;
  }

  A.lang = localStorage.getItem(KEY) || 'en';
  A.setLang = (l) => { A.lang = l; localStorage.setItem(KEY, l); };

  const has = (x) => (Array.isArray(x) ? x.length > 0 : !!x);
  const text = (x) => (Array.isArray(x) ? x.join(', ') : x);

  // Arti sesuai bahasa pilihan; jatuh ke bahasa Inggris bila terjemahan belum ada.
  A.meaning = (item) => text(A.lang === 'id' && has(item.meaning_id) ? item.meaning_id : item.meaning_en);
  A.isFallback = (item) => A.lang === 'id' && !has(item.meaning_id);

  A.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  A.levelName = (lv) => (lv === 'kana' ? 'Kana' : 'N' + lv);
  // "ひと.つ" -> "ひと(つ)" agar okurigana terlihat jelas
  A.fmtKun = (r) => (r.includes('.') ? r.replace('.', '(') + ')' : r);
})(window.App = window.App || {});
