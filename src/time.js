// "1:23", "1:23.5", "1:02:03" veya "83" metnini milisaniyeye çevirir.
// Anlaşılmayan metinde null döner.
export function parseTime(text) {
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
export function formatTime(ms) {
  const tenths = Math.max(0, Math.round(ms / 100));
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor((tenths % 600) / 10);
  const tenth = tenths % 10;
  return `${minutes}:${String(seconds).padStart(2, "0")}${tenth ? `.${tenth}` : ""}`;
}
