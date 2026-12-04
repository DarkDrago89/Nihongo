// Suara pelafalan (text-to-speech bahasa Jepang).
// Web: Web Speech API. APK Android: plugin @capacitor-community/text-to-speech
// (WebView Android tidak menyediakan speechSynthesis).
(function (A) {
  const clean = (r) => r.replace(/[.\-]/g, ''); // "いとな.む" → "いとなむ", "ひと-" → "ひと"

  // Teks yang diucapkan untuk sebuah item. Murni (tanpa DOM), diuji di tests/speech.test.mjs.
  A.speechText = (item) => {
    if (item.word) return item.reading || item.word;          // kosakata: ucapkan cara bacanya
    if (item.romaji) return item.char;                         // kana
    const readings = [...new Set([...(item.on || []), ...(item.kun || [])].map(clean).filter(Boolean))].slice(0, 4);
    return readings.length ? readings.join('、') : item.char;  // kanji: daftar cara baca
  };

  const native = () => {
    const C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    return (C.Plugins && C.Plugins.TextToSpeech) || (C.registerPlugin && C.registerPlugin('TextToSpeech')) || null;
  };

  let jaVoice = null;
  let nativeJa = null; // hasil isLanguageSupported('ja-JP') di Android; null = belum diperiksa
  const pickVoice = () => {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    jaVoice = vs.find((v) => /^ja(-|_|$)/i.test(v.lang)) || null;
  };
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  A.speechSupported = () => !!native() || !!window.speechSynthesis;

  // Ucapkan teks; hasil true bila berhasil dimulai. Kecepatan sedikit lambat agar jelas untuk pemula.
  A.speak = async (text, rate = 0.85) => {
    if (!text) return false;
    try {
      const tts = native();
      if (tts) {
        // Tanpa paket suara Jepang, Android bisa membaca dengan suara bahasa lain (pelafalan salah).
        // Periksa sekali; bila pemeriksaannya sendiri gagal, tetap coba bicara.
        if (nativeJa === null) nativeJa = await tts.isLanguageSupported({ lang: 'ja-JP' }).then((r) => !!r.supported, () => true);
        if (!nativeJa) { nativeJa = null; return false; } // periksa lagi nanti: pengguna mungkin baru memasangnya
        await tts.stop().catch(() => {});
        await tts.speak({ text, lang: 'ja-JP', rate, pitch: 1.0, volume: 1.0 });
        return true;
      }
      if (!window.speechSynthesis) return false;
      if (!jaVoice) pickVoice();
      if (!jaVoice) return false; // tanpa suara Jepang, hasilnya pelafalan yang salah: lebih baik diam
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP'; u.voice = jaVoice; u.rate = rate;
      speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  };

  // Tombol speaker: <button class="spk" data-say="...">. Satu listener untuk seluruh halaman.
  A.speakerButton = (text, label = 'Dengarkan pelafalan') =>
    `<button type="button" class="spk" data-say="${A.esc(text)}" aria-label="${label}" title="${label}">${A.icon('volume')}</button>`;

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', async (e) => {
      const b = e.target.closest && e.target.closest('.spk');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      b.classList.add('playing');
      const ok = await A.speak(b.dataset.say);
      setTimeout(() => b.classList.remove('playing'), 900);
      if (!ok) A.toast('Suara bahasa Jepang belum tersedia di perangkat ini. Pasang paket suara "Jepang" di pengaturan Text-to-speech.');
    });
  }

  A.toast = (msg) => {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 4000);
  };
})(window.App = window.App || {});
