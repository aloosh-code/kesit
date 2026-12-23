// Ekranda görünen bütün metinler. Yeni dil eklemek için buraya bir blok ekle.

export const TEXT = {
  tr: {
    title: "Kesit ve görünüm",
    segment: "Kesit",
    noTrack: "Önce bir şarkı çal, sonra bu menüyü aç.",
    unnamedTrack: "Adsız şarkı",
    playhead: "Dinlenen yer",
    trackChanged: "(şarkı değişti)",
    trackChangedReopen: "Şarkı değişti. Yeni şarkı için menüyü kapatıp aç.",
    start: "Başlangıç",
    end: "Bitiş",
    setStart: "Başı buraya",
    setEnd: "Sonu buraya",
    hearStart: "Başı dinle",
    hearEnd: "Son 3 saniyeyi dinle",
    skips: "Atlanacak yerler",
    skipsHint: "Kesitin içinde çalmasını istemediğin yerler, örneğin uzun bir konuşma.",
    addSkip: "Atlanacak yer ekle",
    removeSkip: "Kaldır",
    whenDone: "Kesit bitince",
    playNext: "Sonraki şarkıya geç",
    loop: "Başa dön, tekrar çal",
    save: "Kaydet",
    remove: "Kesiti sil",
    saved: "Kesit kaydedildi",
    enabled: "Kaydettiğim kesitleri uygula",
    look: "Görünüm",
    background: "Arka plan",
    backgroundOff: "Spotify'ın kendi arka planı",
    backgroundColor: "Düz renk",
    backgroundCover: "Çalan şarkının kapağı",
    backgroundImage: "Kendi resmim",
    color: "Renk",
    pickImage: "Resim seç",
    dim: "Panel koyuluğu",
    blur: "Bulanıklık",
    christmas: "Noel teması",
    snow: "Kar yağsın",
    language: "Dil",
    languageAuto: "Spotify'ın dili",
    badTime: "Süreyi 1:23 biçiminde yaz.",
    endTooLate: "Bitiş, şarkının süresinden uzun olamaz.",
    tooShort: "Bitiş, başlangıçtan en az 3 saniye sonra olmalı.",
    skipTooShort: "Atlanacak yer en az 1 saniye olmalı.",
    nothingLeft: "Çalacak en az 3 saniye kalmalı. Atlanacak yerleri kısalt.",
    badImage: "Bu resim açılamadı. JPG, PNG veya WebP dene.",
    storageFull: "Kaydedilemedi: Spotify'ın deposu dolu olabilir.",
  },
  en: {
    title: "Section and look",
    segment: "Section",
    noTrack: "Play a song first, then open this menu.",
    unnamedTrack: "Untitled song",
    playhead: "Playback position",
    trackChanged: "(song changed)",
    trackChangedReopen: "The song changed. Close and reopen this menu for the new one.",
    start: "Start",
    end: "End",
    setStart: "Start here",
    setEnd: "End here",
    hearStart: "Hear the start",
    hearEnd: "Hear the last 3 seconds",
    skips: "Parts to skip",
    skipsHint: "Parts inside the section you don't want to hear, like a long talking bit.",
    addSkip: "Add a part to skip",
    removeSkip: "Remove",
    whenDone: "When the section ends",
    playNext: "Play the next song",
    loop: "Repeat the section",
    save: "Save",
    remove: "Delete section",
    saved: "Section saved",
    enabled: "Apply my saved sections",
    look: "Look",
    background: "Background",
    backgroundOff: "Spotify's own background",
    backgroundColor: "Solid color",
    backgroundCover: "Cover of the current song",
    backgroundImage: "My own picture",
    color: "Color",
    pickImage: "Choose a picture",
    dim: "Panel darkness",
    blur: "Blur",
    christmas: "Christmas theme",
    snow: "Snowfall",
    language: "Language",
    languageAuto: "Same as Spotify",
    badTime: "Write the time like 1:23.",
    endTooLate: "The end can't be later than the end of the song.",
    tooShort: "The end must be at least 3 seconds after the start.",
    skipTooShort: "A part to skip must be at least 1 second long.",
    nothingLeft: "At least 3 seconds must be left to play. Make the skipped parts shorter.",
    badImage: "This picture couldn't be opened. Try a JPG, PNG or WebP file.",
    storageFull: "Couldn't save: Spotify's storage may be full.",
  },
};

let current = "en";

// setting: "auto", "tr" veya "en". locale: Spotify'ın dili, ör. "tr" ya da "en-GB".
export function pickLanguage(setting, locale) {
  if (Object.hasOwn(TEXT, setting)) return setting;
  return String(locale ?? "").toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function setLanguage(language) {
  current = language;
}

export function t(key) {
  return TEXT[current][key];
}
