// Kesitleri ve ayarları tarayıcı deposunda saklar. Hiçbir veri dışarı gitmez.
import { cleanSkips } from "./segment.js";

// Eklentinin eski adı Kesit. Anahtarlar değişirse kullanıcıların kayıtları kaybolur.
const SEGMENTS_KEY = "kesit:segments";
const SETTINGS_KEY = "kesit:settings";

export const DEFAULT_SETTINGS = {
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

export const MIN_DIM = 45;

function clamp(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

// Depodaki veri bozulmuş ya da elle değiştirilmiş olabilir, her alanı kontrol et.
export function cleanSettings(raw) {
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

export function cleanSegments(raw) {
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

export function createStore(storage) {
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
    return JSON.stringify({ app: "songsnip", version: 1, segments }, null, 2);
  }

  // Dosyadaki kesitleri ekler. Aynı şarkıda dosyadaki kazanır, diğerleri kalır.
  function importBackup(text) {
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      return { error: "badBackup" };
    }
    const incoming = ["songsnip", "kesit"].includes(backup?.app) ? cleanSegments(backup.segments) : {};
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
