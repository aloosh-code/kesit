// Kesiti Spotify'ın kendi ilerleme çubuğunda yeşil, atlanacak yerleri kırmızı gösterir.

const TRACK_SELECTOR = '[data-testid="playback-progressbar"] .x-progressBar-progressBarTrack';

// Uçlardaki ince çizgiler, beyaz dolgu kesitin üstünden geçince de görünür.
const MARKER_CSS = `
#songsnip-marker {
  position: absolute; inset-block: 0; box-sizing: border-box; pointer-events: none;
  background: rgba(30, 215, 96, 0.6);
}
#songsnip-marker::before, #songsnip-marker::after {
  content: ""; position: absolute; top: 50%; width: 2px; height: 12px;
  transform: translateY(-50%); background: #1ed760;
}
#songsnip-marker::before { left: 0; }
#songsnip-marker::after { right: 0; }
/* Çubuktan yüksektir, beyaz dolgu üstünden geçince de altından ve üstünden görünür. */
#songsnip-marker i { position: absolute; inset-block: -3px; border-radius: 1px; background: #ff5c6c; }
`;

// Kesitin çubuktaki yeri, yüzde olarak.
export function markerPosition(segment, duration) {
  const percent = (ms) => Math.min(100, Math.max(0, (ms / duration) * 100));
  const left = percent(segment.start);
  return { left, width: percent(segment.end) - left };
}

// Atlanacak yerler işaretin içine çizilir, yüzdeler kesitin uzunluğuna göredir.
export function skipPositions({ start, end, skips = [] }) {
  const percent = (ms) => (ms / (end - start)) * 100;
  return skips.map((skip) => ({ left: percent(skip.start - start), width: percent(skip.end - skip.start) }));
}

export function showMarker(segment, duration) {
  let marker = document.getElementById("songsnip-marker");
  if (!segment) {
    marker?.remove();
    return;
  }

  const track = document.querySelector(TRACK_SELECTOR);
  if (!track) return;

  if (!marker) {
    marker = document.createElement("div");
    marker.id = "songsnip-marker";
  }
  if (!document.getElementById("songsnip-marker-style")) {
    const style = document.createElement("style");
    style.id = "songsnip-marker-style";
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
