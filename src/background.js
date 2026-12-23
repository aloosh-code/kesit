// Ayarlardan arka plan CSS'i üretir.
import { isChristmasOn } from "./christmas.js";

const CHRISTMAS_NIGHT =
  "radial-gradient(circle at 15% 0%, #8f1d22, transparent 55%), radial-gradient(circle at 90% 100%, #1a6b3a, transparent 60%), #0c1f17";

// Zil, süre ve ses gibi soluk yazılar bu çubuklarda durur, hep okunur kalmalı.
const MIN_BAR_DIM = 60;

// Spotify kapakları "spotify:image:abc" biçiminde verir, tarayıcı bunu açamaz.
export function coverUrl(track) {
  const raw = track?.metadata?.image_xlarge_url || track?.metadata?.image_url || "";
  const id = /^spotify:image:([0-9a-zA-Z]+)$/.exec(raw);
  if (id) return `https://i.scdn.co/image/${id[1]}`;
  return /^(https:\/\/|data:image\/)[^"\\\n]+$/.test(raw) ? raw : "";
}

export function backgroundCss(settings, cover, christmas = isChristmasOn(settings)) {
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

export function applyBackground(settings, cover) {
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
