// Kesit - Spicetify eklentisi. Bu dosya üretilmiştir, src/ klasörünü düzenle.
(() => {
"use strict";

// --- src/i18n.js ---
// Ekranda görünen bütün metinler. Yeni dil eklemek için buraya bir blok ekle.

const TEXT = {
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
    backup: "Yedek",
    backupHint: "Kesitlerini bir dosyaya kaydet, başka bir bilgisayarda geri yükle. Aynı şarkının kesiti varsa dosyadaki geçerli olur.",
    saveBackup: "Yedeği kaydet",
    loadBackup: "Yedek yükle",
    backupSaved: "Yedek kaydedildi",
    backupLoaded: "Yüklenen kesit sayısı: {count}",
    backupEmpty: "Henüz kayıtlı kesitin yok.",
    backupFailed: "Yedek dosyası kaydedilemedi.",
    badBackup: "Bu dosyada Kesit yedeği bulunamadı.",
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
    backup: "Backup",
    backupHint: "Save your sections to a file and load them on another computer. If a song already has a section, the one in the file is used.",
    saveBackup: "Save backup",
    loadBackup: "Load backup",
    backupSaved: "Backup saved",
    backupLoaded: "Sections loaded: {count}",
    backupEmpty: "You have no saved sections yet.",
    backupFailed: "The backup file couldn't be saved.",
    badBackup: "No Kesit backup was found in this file.",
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
function pickLanguage(setting, locale) {
  if (Object.hasOwn(TEXT, setting)) return setting;
  return String(locale ?? "").toLowerCase().startsWith("tr") ? "tr" : "en";
}

function setLanguage(language) {
  current = language;
}

function t(key) {
  return TEXT[current][key];
}

// --- src/time.js ---
// "1:23", "1:23.5", "1:02:03" veya "83" metnini milisaniyeye çevirir.
// Anlaşılmayan metinde null döner.
function parseTime(text) {
  const parts = String(text).trim().replace(",", ".").split(":");
  if (parts.length > 3) return null;

  const seconds = parts.pop();
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(seconds)) return null;
  if (!parts.every((part) => /^\d{1,3}$/.test(part))) return null;
  if (parts.length > 0 && Number(seconds) >= 60) return null;
  if (parts.length === 2 && Number(parts[1]) >= 60) return null;

  const minutes = parts.reduce((total, part) => total * 60 + Number(part), 0);
  return Math.round((minutes * 60 + Number(seconds)) * 1000);
}

// 83500 -> "1:23.5", 83000 -> "1:23"
function formatTime(ms) {
  const tenths = Math.max(0, Math.round(ms / 100));
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor((tenths % 600) / 10);
  const tenth = tenths % 10;
  return `${minutes}:${String(seconds).padStart(2, "0")}${tenth ? `.${tenth}` : ""}`;
}

// --- src/segment.js ---
// Kesme mantığı. Spotify'ı hiç bilmez: konumu alır, ne yapılacağını söyler.
// Bu sayede Spotify açmadan test edilebilir.

const MIN_LENGTH_MS = 3000;
const MIN_SKIP_MS = 1000;
const JOIN_MS = 500; // bundan kısa aralıklar duyulmaz, birleştir

const START_TOLERANCE_MS = 250; // başa bu kadar yakınsak sarmaya gerek yok
const SETTLE_MS = 1500; // Spotify'ın yeni konumu bildirmesi için tanınan pay
const GIVE_UP_MS = 3000; // komut sonuç vermezse beklemeyi bırak
const TRACK_EDGE_MS = 2000; // şarkının en başı / en sonu sayılan aralık
const NATURAL_END_MS = 500; // bitişe bu kadar yakın son, şarkının kendi sonudur
const RESTART_MS = 1000; // "önceki" düğmesinden sonra konumun düştüğü aralık
const DOUBLE_PRESS_MS = 3000; // iki basış bu kadar yakınsa önceki şarkı isteniyordur

// Atlanacak yerleri sıralar, kesite sığdırır, üst üste binenleri birleştirir.
function arrangeSkips(skips, start, end) {
  const arranged = [];
  for (const skip of [...skips].sort((a, b) => a.start - b.start)) {
    const next = { start: Math.max(start, Math.round(skip.start)), end: Math.min(end, Math.round(skip.end)) };
    if (next.end - next.start < JOIN_MS) continue;
    const last = arranged.at(-1);
    if (last && next.start - last.end < JOIN_MS) last.end = Math.max(last.end, next.end);
    else arranged.push(next);
  }
  return arranged;
}

function leavesEnough(skips, start, end) {
  return skips.reduce((left, skip) => left - (skip.end - skip.start), end - start) >= MIN_LENGTH_MS;
}

// Depodan ya da yedekten gelen listeyi ayıklar. Çalacak yer kalmıyorsa hiçbirini almaz.
function cleanSkips(raw, start, end) {
  if (!Array.isArray(raw)) return [];
  const skips = arrangeSkips(raw.filter((s) => s && Number.isFinite(s.start) && Number.isFinite(s.end)), start, end);
  return leavesEnough(skips, start, end) ? skips : [];
}

// Atlama kesitin başına ya da sonuna değiyorsa çalınan aralık o kadar kısalır.
function playedRange({ start, end, skips = [] }) {
  const range = { start, end };
  if (skips.length > 0) {
    if (skips[0].start - start < JOIN_MS) range.start = skips[0].end;
    if (end - skips.at(-1).end < JOIN_MS) range.end = skips.at(-1).start;
  }
  return range;
}

// Hata olursa error, i18n.js içindeki metnin anahtarıdır.
function validateSegment({ start, end, after, skips = [] }, duration) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return { ok: false, error: "badTime" };
  }
  if (end > duration) {
    return { ok: false, error: "endTooLate" };
  }
  if (end - start < MIN_LENGTH_MS) {
    return { ok: false, error: "tooShort" };
  }
  // Spicetify'da seek(1) "1 ms" değil "%100" demek. 0 ve 1 aynı sayılır.
  const segment = { start: start <= 1 ? 0 : Math.round(start), end: Math.round(end), after: after === "loop" ? "loop" : "next" };

  for (const skip of skips) {
    if (!Number.isFinite(skip.start) || !Number.isFinite(skip.end)) return { ok: false, error: "badTime" };
    if (skip.end > duration) return { ok: false, error: "endTooLate" };
    if (skip.end - skip.start < MIN_SKIP_MS) return { ok: false, error: "skipTooShort" };
  }
  const arranged = arrangeSkips(skips, segment.start, segment.end);
  if (!leavesEnough(arranged, segment.start, segment.end)) return { ok: false, error: "nothingLeft" };
  if (arranged.length > 0) segment.skips = arranged;
  return { ok: true, segment };
}

// Yeni bir şarkı başladığındaki durum.
function startPlayback(now) {
  return { phase: "starting", since: now };
}

// Zaten çalan bir şarkıyı izlemeye devam etme durumu (ör. duraklatmadan dönüş).
function followPlayback(position, now) {
  return { phase: "playing", last: position, lastAt: now };
}

// Eklentinin kendi başlattığı sarmanın yerine varmasını bekleme durumu.
function seekingTo(target, now) {
  return { phase: "seeking", since: now, target };
}

// "Önceki" düğmesi şarkı ilerlemişken şarkıyı değiştirmez, konumu sıfıra çeker.
function isRestart(state, position) {
  return state.phase === "playing" && position < RESTART_MS && state.last - position > RESTART_MS;
}

// Duraklatmadan dönüş. Saat yeniden kurulmazsa duraklamada yapılan
// elle sarma "çalarak geçildi" sanılır.
function resumePlayback(state, position, now) {
  if (state.phase !== "playing") return state;
  return isRestart(state, position) ? startPlayback(now) : { ...state, last: position, lastAt: now };
}

function seekTo(target, now) {
  return { state: seekingTo(target, now), command: { type: "seek", to: target } };
}

// Bir ilerleme bildirimi işler: { state: yeni durum, command: null | seek | next | back }
function step(state, { segment, position, duration, now }) {
  const follow = { state: { ...followPlayback(position, now), restartedAt: state.restartedAt }, command: null };
  const wait = { state, command: null };
  if (!segment) return follow;

  const { start, end: lastMoment } = playedRange(segment);
  // Beklerken from noktasından buraya kadar çalındıysa, aradaki atlama ve bitiş kaçmasın.
  const followFrom = (from) => {
    const played = position >= from && position - from <= now - state.since + 1000;
    return played ? { state: { ...follow.state, last: from, lastAt: state.since }, command: null } : follow;
  };

  if (state.phase === "starting") {
    if (position < start - START_TOLERANCE_MS) return seekTo(start, now);
    // İlk bildirimler önceki şarkının konumunu taşıyabilir, biraz bekle.
    return now - state.since >= SETTLE_MS ? followFrom(start) : wait;
  }

  if (state.phase === "seeking") {
    const arrived = Math.abs(position - state.target) <= SETTLE_MS;
    return arrived || now - state.since >= GIVE_UP_MS ? followFrom(state.target) : wait;
  }

  if (state.phase === "ending") {
    return now - state.since >= GIVE_UP_MS ? follow : wait;
  }

  // Listenin ilk şarkısıysa gidecek yer yoktur, şarkı baştan başlamış sayılır.
  if (state.phase === "leaving") {
    if (now - state.since < GIVE_UP_MS) return wait;
    return step(startPlayback(now), { segment, position, duration, now });
  }

  // Tek şarkı tekrarında "songchange" gelmez, konum sondan başa döner.
  if (state.last >= duration - TRACK_EDGE_MS && position < TRACK_EDGE_MS) {
    return step(startPlayback(now), { segment, position, duration, now });
  }

  if (isRestart(state, position) && position < start - START_TOLERANCE_MS) {
    // Kesitin başına dönünce konum hep ileride kalır, Spotify ikinci basışı da
    // "başa al" sayar. Önceki şarkıya biz geçmezsek düğme hep aynı şarkıda kalır.
    if (now - state.restartedAt <= DOUBLE_PRESS_MS) {
      return { state: { phase: "leaving", since: now }, command: { type: "back" } };
    }
    const restart = seekTo(start, now);
    return { ...restart, state: { ...restart.state, restartedAt: now } };
  }

  // Konum geçen süreden çok ilerlediyse kullanıcı elle sarmıştır, karışma.
  const playedHere = position - state.last <= now - state.lastAt + 1000;
  const crossed = (point) => playedHere && state.last < point && position >= point;

  const loops = segment.after === "loop";
  const endsNaturally = lastMoment >= duration - NATURAL_END_MS;
  if ((loops || !endsNaturally) && crossed(Math.min(lastMoment, duration - NATURAL_END_MS))) {
    if (loops) return seekTo(start, now);
    return { state: { phase: "ending", since: now }, command: { type: "next" } };
  }

  const skip = segment.skips?.find((s) => crossed(s.start) && position < s.end);
  return skip ? seekTo(skip.end, now) : follow;
}

// --- src/store.js ---
// Kesitleri ve ayarları tarayıcı deposunda saklar. Hiçbir veri dışarı gitmez.

const SEGMENTS_KEY = "kesit:segments";
const SETTINGS_KEY = "kesit:settings";

const DEFAULT_SETTINGS = {
  enabled: true,
  background: "off", // off | color | cover | image
  color: "#1b2a49",
  image: "",
  dim: 55, // panellerin koyuluğu, yüzde (altı okunmuyor: MIN_DIM)
  blur: 12, // piksel
  christmas: null, // null: seçilmedi, sadece aralıkta açık
  snow: true,
  language: "auto", // auto | tr | en
};

const MIN_DIM = 45;

function clamp(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

// Depodaki veri bozulmuş ya da elle değiştirilmiş olabilir, her alanı kontrol et.
function cleanSettings(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const isImage = typeof input.image === "string" && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(input.image);
  return {
    enabled: input.enabled !== false,
    background: ["color", "cover", "image"].includes(input.background) ? input.background : "off",
    color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : DEFAULT_SETTINGS.color,
    image: isImage ? input.image : "",
    dim: clamp(input.dim, MIN_DIM, 95, DEFAULT_SETTINGS.dim),
    blur: clamp(input.blur, 0, 40, DEFAULT_SETTINGS.blur),
    christmas: typeof input.christmas === "boolean" ? input.christmas : null,
    snow: input.snow !== false,
    language: ["tr", "en"].includes(input.language) ? input.language : "auto",
  };
}

function cleanSegments(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const valid = Object.entries(raw).filter(
    ([, s]) => s && Number.isFinite(s.start) && Number.isFinite(s.end) && s.start >= 0 && s.end > s.start,
  );
  return Object.fromEntries(
    valid.map(([uri, s]) => {
      const segment = { start: s.start, end: s.end, after: s.after === "loop" ? "loop" : "next" };
      const skips = cleanSkips(s.skips, s.start, s.end);
      return [uri, skips.length > 0 ? { ...segment, skips } : segment];
    }),
  );
}

function createStore(storage) {
  function read(key) {
    try {
      return JSON.parse(storage.get(key));
    } catch {
      return null;
    }
  }

  // Depo dolarsa false döner, çağıran kullanıcıya haber verir.
  function write(key, value) {
    try {
      storage.set(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  let segments = cleanSegments(read(SEGMENTS_KEY));
  let settings = cleanSettings(read(SETTINGS_KEY));

  function commitSegments(next) {
    if (!write(SEGMENTS_KEY, next)) return false;
    segments = next;
    return true;
  }

  // Yedekte ayarlar yok, sadece kesitler var. app alanı başka dosyaları ayırt eder.
  function exportBackup() {
    return JSON.stringify({ app: "kesit", version: 1, segments }, null, 2);
  }

  // Dosyadaki kesitleri ekler. Aynı şarkıda dosyadaki kazanır, diğerleri kalır.
  function importBackup(text) {
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      return { error: "badBackup" };
    }
    const incoming = backup?.app === "kesit" ? cleanSegments(backup.segments) : {};
    const count = Object.keys(incoming).length;
    if (count === 0) return { error: "badBackup" };
    return commitSegments({ ...segments, ...incoming }) ? { count } : { error: "storageFull" };
  }

  return {
    exportBackup,
    importBackup,
    countSegments: () => Object.keys(segments).length,
    getSegment: (uri) => (Object.hasOwn(segments, uri) ? segments[uri] : null),
    setSegment: (uri, segment) => commitSegments({ ...segments, [uri]: segment }),
    removeSegment(uri) {
      const { [uri]: _removed, ...rest } = segments;
      return commitSegments(rest);
    },
    getSettings: () => settings,
    updateSettings(changes) {
      const next = cleanSettings({ ...settings, ...changes });
      if (!write(SETTINGS_KEY, next)) return false;
      settings = next;
      return true;
    },
  };
}

// --- src/christmas.js ---
// Noel teması: profil fotoğrafına şapka, alt çubuğa ışıklar, ekrana kar.

const SNOWFLAKES = 40;

const HAT_SVG = `<svg viewBox="0 0 64 50" width="28" height="22">
<path d="M9 36C11 17 24 3 37 5c11 2 18 14 20 29l-7 1c-1-6-3-11-7-14 2 5 4 10 4 15z" fill="#d8141f"/>
<path d="M22 36c2-10 7-19 15-24-2 8 0 16 6 24z" fill="#a90d17"/>
<rect x="4" y="32" width="47" height="13" rx="6.5" fill="#fff"/>
<circle cx="55" cy="36" r="6.5" fill="#fff"/>
<path d="M9 42q19 4 37 0" fill="none" stroke="#d5dbe3" stroke-width="2" stroke-linecap="round"/>
</svg>`;

// Yan yana tekrarlanan ışık dizisi. İki katman sırayla parlar.
function lights(first, second, wire) {
  const cord = wire ? "<path d='M0 2Q30 9 60 2T120 2' fill='none' stroke='#3d5a45' stroke-width='1.5'/>" : "";
  const offset = wire ? 0 : 30;
  const bulb = (x, color) => `<ellipse cx='${x + offset}' cy='9' rx='3' ry='4' fill='${color}'/>`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='14'>${cord}${bulb(15, first)}${bulb(75, second)}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const CHRISTMAS_CSS = `
[data-testid="user-widget-link"] { position: relative; overflow: visible !important; }
#kesit-hat { position: absolute; top: -6px; left: 5px; z-index: 1; line-height: 0; pointer-events: none; transform: rotate(-25deg); transform-origin: 12px 17px; }
#kesit-hat svg { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.5)); }
.Root__now-playing-bar { position: relative; }
.Root__now-playing-bar::before, .Root__now-playing-bar::after {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 14px; pointer-events: none;
}
.Root__now-playing-bar::before { background: ${lights("#ff4b4b", "#ffd23f", true)} repeat-x; animation: kesit-twinkle 2.4s ease-in-out infinite; }
.Root__now-playing-bar::after { background: ${lights("#35d06a", "#4bb3ff", false)} repeat-x; animation: kesit-twinkle 2.4s ease-in-out -1.2s infinite; }
html #kesit-marker { background: repeating-linear-gradient(45deg, #ff4b4b 0 5px, #1ed760 5px 10px); }
#kesit-snow { position: fixed; inset: 0; z-index: 50; overflow: hidden; pointer-events: none; }
#kesit-snow i {
  position: absolute; top: -10px; border-radius: 50%; background: #fff;
  animation: kesit-fall linear infinite;
}
@keyframes kesit-fall { to { transform: translate(var(--drift), calc(100vh + 20px)); } }
@keyframes kesit-twinkle { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) {
  #kesit-snow { display: none; }
  .Root__now-playing-bar::before, .Root__now-playing-bar::after { animation: none; }
}
`;

// Kullanıcı seçim yapmadıysa (null) tema sadece aralık ayında açıktır.
function isChristmasOn(settings, date = new Date()) {
  return settings.christmas ?? date.getMonth() === 11;
}

function makeSnowflake(random = Math.random) {
  const between = (min, max) => min + random() * (max - min);
  const duration = between(9, 20);
  return {
    left: `${between(0, 100).toFixed(1)}%`,
    size: `${between(2, 6).toFixed(1)}px`,
    opacity: between(0.35, 0.85).toFixed(2),
    drift: `${between(-60, 60).toFixed(0)}px`,
    duration: `${duration.toFixed(1)}s`,
    // Eksi gecikme: kar açılır açılmaz ekrana yayılmış olsun.
    delay: `-${between(0, duration).toFixed(1)}s`,
  };
}

function buildSnow() {
  const snow = document.createElement("div");
  snow.id = "kesit-snow";
  for (let i = 0; i < SNOWFLAKES; i++) {
    const flake = makeSnowflake();
    const node = document.createElement("i");
    node.style.cssText =
      `left:${flake.left};width:${flake.size};height:${flake.size};opacity:${flake.opacity};` +
      `--drift:${flake.drift};animation-duration:${flake.duration};animation-delay:${flake.delay}`;
    snow.append(node);
  }
  return snow;
}

// Tekrar tekrar çağrılabilir: eksik parçayı ekler, fazlayı kaldırır.
function applyChristmas(settings) {
  const on = isChristmasOn(settings);
  const style = document.getElementById("kesit-christmas-style");
  const snow = document.getElementById("kesit-snow");
  let hat = document.getElementById("kesit-hat");

  if (!on) {
    style?.remove();
    snow?.remove();
    hat?.remove();
    return;
  }

  if (!style) {
    const node = document.createElement("style");
    node.id = "kesit-christmas-style";
    node.textContent = CHRISTMAS_CSS;
    document.head.append(node);
  }

  const profile = document.querySelector('[data-testid="user-widget-link"]');
  if (profile && hat?.parentElement !== profile) {
    if (!hat) {
      hat = document.createElement("span");
      hat.id = "kesit-hat";
      hat.setAttribute("aria-hidden", "true");
      hat.innerHTML = HAT_SVG;
    }
    profile.append(hat);
  }

  if (settings.snow && !snow) document.body.append(buildSnow());
  if (!settings.snow) snow?.remove();
}

// --- src/background.js ---
// Ayarlardan arka plan CSS'i üretir.

const CHRISTMAS_NIGHT =
  "radial-gradient(circle at 15% 0%, #8f1d22, transparent 55%), radial-gradient(circle at 90% 100%, #1a6b3a, transparent 60%), #0c1f17";

// Zil, süre ve ses gibi soluk yazılar bu çubuklarda durur, hep okunur kalmalı.
const MIN_BAR_DIM = 60;

// Spotify kapakları "spotify:image:abc" biçiminde verir, tarayıcı bunu açamaz.
function coverUrl(track) {
  const raw = track?.metadata?.image_xlarge_url || track?.metadata?.image_url || "";
  const id = /^spotify:image:([0-9a-zA-Z]+)$/.exec(raw);
  if (id) return `https://i.scdn.co/image/${id[1]}`;
  return /^(https:\/\/|data:image\/)[^"\\\n]+$/.test(raw) ? raw : "";
}

function backgroundCss(settings, cover, christmas = isChristmasOn(settings)) {
  const off = settings.background === "off";
  if (off && !christmas) return "";

  const image = { cover, image: settings.image }[settings.background];
  let fill = settings.color;
  if (off) fill = CHRISTMAS_NIGHT;
  else if (image) fill = `${settings.color} url("${image}") center / cover no-repeat`;

  const blur = image ? settings.blur : 0;
  // Beyaz bir kapakta bile yazı okunsun diye resmi biraz karart.
  const brightness = image ? 0.65 : 1;
  const panel = `rgba(18, 18, 18, ${settings.dim / 100})`;
  const bar = `rgba(0, 0, 0, ${Math.max(settings.dim, MIN_BAR_DIM) / 100})`;

  return `
html { background: #121212; }
body { background: transparent !important; }
#kesit-background {
  position: fixed; inset: -${blur * 2}px; z-index: -1; pointer-events: none;
  background: ${fill}; filter: blur(${blur}px) brightness(${brightness});
}
.encore-dark-theme, .encore-dark-theme .encore-base-set {
  --text-subdued: #d9d9d9; --essential-subdued: #d9d9d9; --spice-subtext: #d9d9d9;
}
.Root__top-container { background: transparent !important; }
.Root__now-playing-bar { background: ${bar} !important; }
.Root__nav-bar, .Root__main-view, .Root__right-sidebar { background: ${panel} !important; }
.Root__nav-bar, .Root__main-view, .Root__right-sidebar {
  --background-base: transparent; --spice-main: transparent; --spice-sidebar: transparent;
}

/* Renkli etiketler yazısını arka plan renginden alır, saydam kalırsa yazı görünmez. */
:is(.Root__nav-bar, .Root__main-view, .Root__right-sidebar) :is(button, mark, [data-testid="bpm-key-metadata"]) {
  --background-base: #121212; --spice-main: #121212;
}

/* Pencere düğmelerinin arkasındaki koyu kutuyu Spotify penceresi çizer, silinemez.
   Üst çubuk o köşeye doğru siyaha dönünce kutu görünmez olur. */
.Root__globalNav { background: linear-gradient(to left, #000 180px, ${bar} 480px) !important; }

/* Bu başlıklar altlarının düz siyah olduğunu varsayar, kenarları keskin kalır. */
.main-home-homeHeader, .main-actionBarBackground-background {
  -webkit-mask-image: linear-gradient(#000, transparent); mask-image: linear-gradient(#000, transparent);
}

/* Kaydırınca içeriğin üstünde duran çubuklar saydam olursa yazılar üst üste biner. */
.main-topBar-background, .main-home-filterChipsSection { background-color: rgba(18, 18, 18, 0.94); }

/* Kaydırılan listenin gölgesi saydam zeminde ayrı bir kutu gibi durur. */
.main-yourLibraryX-header, .main-yourLibraryX-libraryContainer :has(> .main-yourLibraryX-header) { box-shadow: none !important; }
.main-yourLibraryX-libraryItemContainer, .main-yourLibraryX-libraryRootlist { background: transparent !important; }
`;
}

function applyBackground(settings, cover) {
  let style = document.getElementById("kesit-background-style");
  let layer = document.getElementById("kesit-background");
  const css = backgroundCss(settings, cover);

  if (!css) {
    style?.remove();
    layer?.remove();
    return;
  }
  if (!style) {
    style = document.createElement("style");
    style.id = "kesit-background-style";
    document.head.append(style);
  }
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "kesit-background";
    document.body.prepend(layer);
  }
  if (style.textContent !== css) style.textContent = css;
}

// --- src/marker.js ---
// Kesiti Spotify'ın kendi ilerleme çubuğunda yeşil, atlanacak yerleri kırmızı gösterir.

const TRACK_SELECTOR = '[data-testid="playback-progressbar"] .x-progressBar-progressBarTrack';

// Uçlardaki ince çizgiler, beyaz dolgu kesitin üstünden geçince de görünür.
const MARKER_CSS = `
#kesit-marker {
  position: absolute; inset-block: 0; box-sizing: border-box; pointer-events: none;
  background: rgba(30, 215, 96, 0.6);
}
#kesit-marker::before, #kesit-marker::after {
  content: ""; position: absolute; top: 50%; width: 2px; height: 12px;
  transform: translateY(-50%); background: #1ed760;
}
#kesit-marker::before { left: 0; }
#kesit-marker::after { right: 0; }
/* Çubuktan yüksektir, beyaz dolgu üstünden geçince de altından ve üstünden görünür. */
#kesit-marker i { position: absolute; inset-block: -3px; border-radius: 1px; background: #ff5c6c; }
`;

// Kesitin çubuktaki yeri, yüzde olarak.
function markerPosition(segment, duration) {
  const percent = (ms) => Math.min(100, Math.max(0, (ms / duration) * 100));
  const left = percent(segment.start);
  return { left, width: percent(segment.end) - left };
}

// Atlanacak yerler işaretin içine çizilir, yüzdeler kesitin uzunluğuna göredir.
function skipPositions({ start, end, skips = [] }) {
  const percent = (ms) => (ms / (end - start)) * 100;
  return skips.map((skip) => ({ left: percent(skip.start - start), width: percent(skip.end - skip.start) }));
}

function showMarker(segment, duration) {
  let marker = document.getElementById("kesit-marker");
  if (!segment) {
    marker?.remove();
    return;
  }

  const track = document.querySelector(TRACK_SELECTOR);
  if (!track) return;

  if (!marker) {
    marker = document.createElement("div");
    marker.id = "kesit-marker";
  }
  if (!document.getElementById("kesit-marker-style")) {
    const style = document.createElement("style");
    style.id = "kesit-marker-style";
    style.textContent = MARKER_CSS;
    document.head.append(style);
  }
  // En başa konur ki Spotify'ın beyaz dolgusu üstte kalsın.
  if (marker.parentElement !== track) track.prepend(marker);

  const { left, width } = markerPosition(segment, duration);
  marker.style.left = `${left}%`;
  marker.style.width = `${width}%`;
  marker.replaceChildren(...skipPositions(segment).map((skip) => {
    const part = document.createElement("i");
    part.style.left = `${skip.left}%`;
    part.style.width = `${skip.width}%`;
    return part;
  }));
}

// --- src/ui.js ---
// Eklenti menüsü. Şarkı adları textContent ile yazılır, HTML olarak yorumlanmaz.

const MAX_IMAGE_SIDE = 1920;

const MENU_CSS = `
.kesit { display: grid; gap: 28px; font-size: 14px; color: var(--spice-text, #fff); }
.kesit section { display: grid; gap: 14px; }
.kesit h2 { margin: 0; font-size: 16px; font-weight: 700; }
.kesit p { margin: 0; }
.kesit .kesit-muted { color: var(--spice-subtext, #b3b3b3); }
.kesit .kesit-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
.kesit label { display: grid; gap: 6px; }
.kesit label.kesit-check { display: flex; align-items: center; gap: 8px; }
.kesit input[type="text"], .kesit select {
  height: 36px; box-sizing: border-box; padding: 0 10px; font: inherit; color: inherit;
  background: #2a2a2a; border: 1px solid #727272; border-radius: 4px;
}
.kesit input[type="text"] { width: 96px; font-variant-numeric: tabular-nums; }
.kesit input[type="range"] { width: 180px; accent-color: var(--spice-button, #1ed760); }
.kesit button {
  height: 36px; padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer;
  color: inherit; background: transparent; border: 1px solid #727272; border-radius: 18px;
}
.kesit button.kesit-primary { color: #000; background: var(--spice-button, #1ed760); border-color: transparent; }
.kesit :focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.kesit .kesit-bar { position: relative; height: 8px; border-radius: 4px; background: #4d4d4d; }
.kesit .kesit-range { position: absolute; inset-block: 0; border-radius: 4px; background: var(--spice-button, #1ed760); }
.kesit .kesit-skip-range { position: absolute; inset-block: 0; background: #ff5c6c; }
.kesit h3 { margin: 0; font-size: 14px; font-weight: 700; }
.kesit .kesit-skips { display: grid; gap: 10px; }
.kesit .kesit-skips:empty { display: none; }
.kesit input.kesit-seek {
  position: absolute; top: -8px; left: -8px; width: calc(100% + 16px); height: 24px; margin: 0;
  appearance: none; background: transparent; cursor: pointer;
}
.kesit input.kesit-seek::-webkit-slider-runnable-track { background: transparent; }
.kesit input.kesit-seek::-webkit-slider-thumb {
  appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px #000;
}
.kesit .kesit-error { min-height: 20px; color: #ff8a94; }
.kesit [hidden] { display: none; }
`;

function el(tag, props = {}, ...children) {
  const { className, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function field(text, control) {
  return el("label", {}, el("span", { textContent: text }), control);
}

// Büyük fotoğraf depoya sığmaz, kaydetmeden önce küçült.
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = el("canvas", {
    width: Math.round(bitmap.width * scale),
    height: Math.round(bitmap.height * scale),
  });
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

// Kullanıcı pencereyi kapatırsa false döner.
async function saveTextFile(name, text) {
  if (!globalThis.showSaveFilePicker) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    el("a", { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  try {
    const handle = await showSaveFilePicker({
      suggestedName: name,
      types: [{ accept: { "application/json": [".json"] } }],
    });
    const file = await handle.createWritable();
    await file.write(text);
    await file.close();
    return true;
  } catch (error) {
    if (error.name === "AbortError") return false;
    throw error;
  }
}

function buildSegmentSection(app) {
  const track = app.getTrack();
  if (!track) {
    return {
      node: el("section", {}, el("h2", { textContent: t("segment") }),
        el("p", { className: "kesit-muted", textContent: t("noTrack") })),
      update() {},
    };
  }

  const saved = app.store.getSegment(track.uri);
  const start = el("input", { type: "text", value: formatTime(saved?.start ?? 0) });
  const end = el("input", { type: "text", value: formatTime(saved?.end ?? track.duration) });
  const after = el("select", {},
    el("option", { value: "next", textContent: t("playNext") }),
    el("option", { value: "loop", textContent: t("loop") }));
  after.value = saved?.after ?? "next";

  const range = el("div", { className: "kesit-range" });
  const skipRanges = el("div");
  const skipList = el("div", { className: "kesit-skips" });
  let skipRows = [];
  const seek = el("input", { type: "range", className: "kesit-seek", min: 0, max: track.duration, step: 100 });
  seek.setAttribute("aria-label", t("playhead"));
  const position = el("span", { className: "kesit-muted" });
  const error = el("p", { className: "kesit-error", role: "alert" });
  const remove = el("button", { type: "button", textContent: t("remove"), hidden: !saved });

  // Süre onda bire yuvarlanarak gösterildiği için bitiş, şarkıyı biraz aşabilir.
  function readEnd(input) {
    const ms = parseTime(input.value);
    const overshoot = ms !== null && ms > track.duration && ms - track.duration < 1000;
    return overshoot ? track.duration : ms;
  }

  function readTimes() {
    return {
      start: parseTime(start.value),
      end: readEnd(end),
      after: after.value,
      skips: skipRows.map((row) => ({ start: parseTime(row.start.value), end: readEnd(row.end) })),
    };
  }

  function placeOnBar(node, from, to) {
    node.hidden = from === null || to === null || from >= to;
    if (node.hidden) return;
    node.style.left = `${(from / track.duration) * 100}%`;
    node.style.right = `${Math.max(0, 100 - (to / track.duration) * 100)}%`;
  }

  function drawRange() {
    const times = readTimes();
    placeOnBar(range, times.start, times.end);
    skipRanges.replaceChildren(...times.skips.map((skip) => {
      const part = el("div", { className: "kesit-skip-range" });
      placeOnBar(part, skip.start, skip.end);
      return part;
    }));
  }

  function addSkipRow(from, to) {
    const row = {
      start: el("input", { type: "text", value: formatTime(from), oninput: drawRange }),
      end: el("input", { type: "text", value: formatTime(to), oninput: drawRange }),
    };
    row.node = el("div", { className: "kesit-row" },
      field(t("start"), row.start),
      el("button", { type: "button", textContent: t("setStart"), onclick: () => takePosition(row.start) }),
      field(t("end"), row.end),
      el("button", { type: "button", textContent: t("setEnd"), onclick: () => takePosition(row.end) }),
      el("button", {
        type: "button",
        textContent: t("removeSkip"),
        onclick: () => {
          skipRows = skipRows.filter((other) => other !== row);
          row.node.remove();
          addSkip.focus();
          drawRange();
        },
      }));
    skipRows.push(row);
    skipList.append(row.node);
    return row;
  }

  function showSkips(skips = []) {
    skipRows = [];
    skipList.replaceChildren();
    for (const skip of skips) addSkipRow(skip.start, skip.end);
    drawRange();
  }

  // Yeni satır dinlenen yerden başlar, 10 saniye sürer.
  const addSkip = el("button", {
    type: "button",
    textContent: t("addSkip"),
    onclick: () => {
      const from = Math.min(currentPosition(), Math.max(0, track.duration - 10_000));
      addSkipRow(from, Math.min(from + 10_000, track.duration)).start.focus();
      drawRange();
    },
  });

  // Sürüklerken ve Spotify yeni yere varana dek işaret kullanıcının bıraktığı yerde kalır.
  let dragging = false;
  let target = null;
  let targetAt = 0;

  function currentPosition() {
    if (dragging) return Number(seek.value);
    const real = app.getPosition();
    if (target !== null && (Math.abs(real - target) < 1000 || Date.now() - targetAt > 2000)) target = null;
    return target ?? real;
  }

  function showPosition() {
    const ms = currentPosition();
    if (!dragging) seek.value = ms;
    position.textContent = `${formatTime(ms)} / ${formatTime(track.duration)}`;
  }

  seek.oninput = () => {
    dragging = true;
    showPosition();
  };
  // Son 2 saniyeye sarmak şarkıyı hemen bitirirdi.
  function jumpTo(ms) {
    target = Math.max(0, Math.min(ms, track.duration - 2000));
    targetAt = Date.now();
    dragging = false;
    app.seek(target);
    showPosition();
  }
  seek.onchange = () => jumpTo(Number(seek.value));

  // Seçilen yeri kaydetmeden duymak için.
  function listenFrom(ms) {
    if (ms === null || app.getTrack()?.uri !== track.uri) return;
    jumpTo(ms);
    app.play();
  }

  // Menü açıkken şarkı değişmiş olabilir, başka şarkının konumunu alma.
  function takePosition(input) {
    if (app.getTrack()?.uri !== track.uri) {
      error.textContent = t("trackChangedReopen");
      return;
    }
    input.value = formatTime(currentPosition());
    error.textContent = "";
    drawRange();
  }

  function save() {
    error.textContent = app.saveSegment(track, readTimes()) ?? "";
    if (error.textContent) return;
    remove.hidden = false;
    showSkips(app.store.getSegment(track.uri).skips); // birleşen ya da kısalan yerler görünsün
  }

  start.oninput = drawRange;
  end.oninput = drawRange;
  remove.onclick = () => {
    error.textContent = app.removeSegment(track) ?? "";
    if (error.textContent) return;
    start.value = formatTime(0);
    end.value = formatTime(track.duration);
    remove.hidden = true;
    showSkips();
  };
  showSkips(saved?.skips);

  const node = el("section", {},
    el("h2", { textContent: t("segment") }),
    el("p", {}, el("strong", { textContent: track.name }), " ", position),
    el("div", { className: "kesit-bar" }, range, skipRanges, seek),
    el("div", { className: "kesit-row" },
      field(t("start"), start),
      el("button", { type: "button", textContent: t("setStart"), onclick: () => takePosition(start) }),
      field(t("end"), end),
      el("button", { type: "button", textContent: t("setEnd"), onclick: () => takePosition(end) })),
    el("div", { className: "kesit-row" },
      el("button", { type: "button", textContent: t("hearStart"), onclick: () => listenFrom(readTimes().start) }),
      el("button", {
        type: "button",
        textContent: t("hearEnd"),
        onclick: () => {
          const { end: endMs } = readTimes();
          listenFrom(endMs === null ? null : endMs - 3000);
        },
      })),
    el("h3", { textContent: t("skips") }),
    el("p", { className: "kesit-muted", textContent: t("skipsHint") }),
    skipList,
    el("div", { className: "kesit-row" }, addSkip),
    el("div", { className: "kesit-row" }, field(t("whenDone"), after)),
    error,
    el("div", { className: "kesit-row" },
      el("button", { type: "button", className: "kesit-primary", textContent: t("save"), onclick: save }),
      remove));

  return {
    node,
    update() {
      const same = app.getTrack()?.uri === track.uri;
      seek.hidden = !same;
      if (same) showPosition();
      else position.textContent = t("trackChanged");
    },
  };
}

function buildLookSection(app, rebuild) {
  const settings = app.store.getSettings();
  const error = el("p", { className: "kesit-error", role: "alert" });
  const change = (changes) => { error.textContent = app.changeSettings(changes) ?? ""; };

  const mode = el("select", {},
    el("option", { value: "off", textContent: t("backgroundOff") }),
    el("option", { value: "color", textContent: t("backgroundColor") }),
    el("option", { value: "cover", textContent: t("backgroundCover") }),
    el("option", { value: "image", textContent: t("backgroundImage") }));
  mode.value = settings.background;

  const color = el("input", { type: "color", value: settings.color, oninput: () => change({ color: color.value }) });
  const file = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
  const dim = el("input", { type: "range", min: MIN_DIM, max: 95, value: settings.dim });
  const blur = el("input", { type: "range", min: 0, max: 40, value: settings.blur });
  dim.oninput = () => change({ dim: Number(dim.value) });
  blur.oninput = () => change({ blur: Number(blur.value) });

  const christmas = el("input", { type: "checkbox", checked: isChristmasOn(settings) });
  const snow = el("input", { type: "checkbox", checked: settings.snow });
  const christmasField = el("label", { className: "kesit-check" }, christmas, el("span", { textContent: t("christmas") }));
  const snowField = el("label", { className: "kesit-check" }, snow, el("span", { textContent: t("snow") }));

  const language = el("select", {},
    el("option", { value: "auto", textContent: t("languageAuto") }),
    el("option", { value: "tr", textContent: "Türkçe" }),
    el("option", { value: "en", textContent: "English" }));
  language.value = settings.language;
  language.onchange = () => {
    change({ language: language.value });
    if (!error.textContent) rebuild();
  };

  const colorField = field(t("color"), color);
  const fileField = field(t("pickImage"), file);
  const dimField = field(t("dim"), dim);
  const blurField = field(t("blur"), blur);

  function showFields() {
    colorField.hidden = mode.value !== "color";
    fileField.hidden = mode.value !== "image";
    dimField.hidden = mode.value === "off" && !christmas.checked;
    snowField.hidden = !christmas.checked;
    blurField.hidden = !["cover", "image"].includes(mode.value);
  }

  mode.onchange = () => {
    change({ background: mode.value });
    showFields();
  };
  christmas.onchange = () => {
    change({ christmas: christmas.checked });
    showFields();
  };
  snow.onchange = () => change({ snow: snow.checked });
  file.onchange = async () => {
    if (!file.files[0]) return;
    try {
      change({ image: await shrinkImage(file.files[0]) });
    } catch {
      error.textContent = t("badImage");
    }
  };
  showFields();

  return el("section", {},
    el("h2", { textContent: t("look") }),
    el("div", { className: "kesit-row" }, field(t("background"), mode), colorField, fileField),
    el("div", { className: "kesit-row" }, dimField, blurField),
    el("div", { className: "kesit-row" }, christmasField, snowField),
    el("div", { className: "kesit-row" }, field(t("language"), language)),
    error);
}

function buildBackupSection(app, rebuild) {
  const error = el("p", { className: "kesit-error", role: "alert" });
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });

  async function save() {
    error.textContent = "";
    if (app.store.countSegments() === 0) {
      error.textContent = t("backupEmpty");
      return;
    }
    try {
      if (await saveTextFile("kesit-yedek.json", app.store.exportBackup())) app.notify(t("backupSaved"));
    } catch {
      error.textContent = t("backupFailed");
    }
  }

  file.onchange = async () => {
    if (!file.files[0]) return;
    const text = await file.files[0].text().catch(() => "");
    file.value = ""; // aynı dosya yeniden seçilebilsin
    error.textContent = app.loadBackup(text) ?? "";
    if (!error.textContent) rebuild();
  };

  return el("section", {},
    el("h2", { textContent: t("backup") }),
    el("p", { className: "kesit-muted", textContent: t("backupHint") }),
    el("div", { className: "kesit-row" },
      el("button", { type: "button", textContent: t("saveBackup"), onclick: save }),
      el("button", { type: "button", textContent: t("loadBackup"), onclick: () => file.click() }),
      file),
    error);
}

function buildMenu(app) {
  if (!document.getElementById("kesit-menu-style")) {
    document.head.append(el("style", { id: "kesit-menu-style", textContent: MENU_CSS }));
  }

  const segment = buildSegmentSection(app);
  const enabled = el("input", { type: "checkbox", checked: app.store.getSettings().enabled });
  enabled.onchange = () => app.changeSettings({ enabled: enabled.checked });

  const rebuild = () => node.replaceWith(buildMenu(app));
  const node = el("div", { className: "kesit" },
    segment.node,
    el("label", { className: "kesit-check" }, enabled, el("span", { textContent: t("enabled") })),
    buildLookSection(app, rebuild),
    buildBackupSection(app, rebuild));

  segment.update();
  // Menü kapanınca (sayfadan kalkınca) saat de dursun.
  const timer = setInterval(() => (node.isConnected ? segment.update() : clearInterval(timer)), 200);
  return node;
}

// --- src/main.js ---
// Giriş noktası: kesme mantığını, depoyu ve menüyü Spicetify'a bağlar.

const ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 2.5H2v11h2M12 2.5h2v11h-2M5 8h6"/></svg>';

function start() {
  const { Player } = Spicetify;
  const store = createStore(Spicetify.LocalStorage);
  let playback = startPlayback(Date.now());

  function getTrack() {
    const item = Player.data?.item;
    const duration = Player.getDuration();
    if (!item?.uri || !(duration > 0)) return null;
    return { uri: item.uri, name: item.name || item.metadata?.title || t("unnamedTrack"), duration };
  }

  function applyLanguage() {
    setLanguage(pickLanguage(store.getSettings().language, Spicetify.Locale?._locale || navigator.language));
  }

  function refresh() {
    const track = getTrack();
    applyLanguage();
    if (button.label !== t("title")) button.label = t("title");
    button.active = Boolean(track && store.getSegment(track.uri));
    applyBackground(store.getSettings(), coverUrl(Player.data?.item));
    applyChristmas(store.getSettings());
    drawMarker();
  }

  function drawMarker() {
    const track = getTrack();
    const segment = track && store.getSettings().enabled ? store.getSegment(track.uri) : null;
    showMarker(segment, track?.duration);
  }

  // Spotify çubukları yeniden oluşturursa eklediğimiz parçalar silinir, geri koy.
  function restorePlaybar() {
    if (!button.element.isConnected) {
      document.querySelector(".main-nowPlayingBar-extraControls")?.prepend(button.element);
    }
    applyChristmas(store.getSettings());
    drawMarker();
  }

  const app = {
    store,
    getTrack,
    getPosition: () => Player.getProgress(),
    // seek(1) "%100" demek olduğu için çok küçük değerleri sıfıra çek.
    seek(ms) {
      const target = ms <= 1 ? 0 : Math.round(ms);
      playback = seekingTo(target, Date.now());
      Player.seek(target);
    },
    play: () => {
      if (!Player.isPlaying()) Player.play();
    },

    // Aşağıdakiler hata metni döndürür, sorun yoksa null.
    saveSegment(track, input) {
      const result = validateSegment(input, track.duration);
      if (!result.ok) return t(result.error);
      if (!store.setSegment(track.uri, result.segment)) return t("storageFull");

      if (getTrack()?.uri === track.uri) {
        const position = Player.getProgress();
        const range = playedRange(result.segment);
        const outside = position < range.start || position >= range.end;
        if (outside && store.getSettings().enabled) app.seek(range.start);
        else playback = followPlayback(position, Date.now());
      }
      refresh();
      Spicetify.showNotification(t("saved"));
      return null;
    },
    removeSegment(track) {
      if (!store.removeSegment(track.uri)) return t("storageFull");
      refresh();
      return null;
    },
    loadBackup(text) {
      const result = store.importBackup(text);
      if (result.error) return t(result.error);
      refresh();
      Spicetify.showNotification(t("backupLoaded").replace("{count}", result.count));
      return null;
    },
    notify: (text) => Spicetify.showNotification(text),
    changeSettings(changes) {
      if (!store.updateSettings(changes)) return t("storageFull");
      refresh();
      return null;
    },
  };

  applyLanguage();
  const button = new Spicetify.Playbar.Button(t("title"), ICON, () => {
    Spicetify.PopupModal.display({ title: t("title"), content: buildMenu(app), isLarge: true });
  });

  setInterval(restorePlaybar, 1000);

  Player.addEventListener("songchange", () => {
    playback = startPlayback(Date.now());
    refresh();
  });

  // Duraklatılınca ilerleme bildirimi kesilir, dönüşte durumu tazele.
  Player.addEventListener("onplaypause", () => {
    playback = resumePlayback(playback, Player.getProgress(), Date.now());
  });

  Player.addEventListener("onprogress", (event) => {
    const track = getTrack();
    if (!track) return;

    const segment = store.getSettings().enabled ? store.getSegment(track.uri) : null;
    const result = step(playback, { segment, position: event.data, duration: track.duration, now: Date.now() });
    playback = result.state;
    if (result.command?.type === "seek") Player.seek(result.command.to);
    if (result.command?.type === "next") Player.next();
    if (result.command?.type === "back") Player.back();
  });

  refresh();
}

// Spotify açılırken Spicetify parçaları sırayla yüklenir, hepsi hazır olana dek bekle.
(function waitForSpicetify() {
  const s = globalThis.Spicetify;
  const ready = s?.Player?.data && s.LocalStorage && s.Playbar?.Button && s.PopupModal && s.showNotification;
  if (ready && document.body) start();
  else setTimeout(waitForSpicetify, 200);
})();

})();
