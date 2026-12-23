// Noel teması: profil fotoğrafına şapka, alt çubuğa ışıklar, kapağa ve ekrana kar.

const SNOWFLAKES = 40;
const LIGHTS = 32;
const LIGHT_COLORS = ["#f0525b", "#ffc46b", "#5fc08c", "#8cc9e8"];

const HAT_SVG = `<svg viewBox="0 0 96 80" width="35" height="29">
<path d="M17 56C19 29 37 8 59 10c16 1 25 15 27 30l-9 2c-2-8-7-14-14-16 5 8 8 18 9 30Z" fill="#c8323c"/>
<path d="M40 52c2-14 9-24 23-26 5 8 8 18 9 30Z" fill="#9e2430"/>
<path d="M11 55q34-14 68 0 8 6 1 14Q45 56 10 69 3 61 11 55Z" fill="#f3f6f4"/>
<path d="M12 66q33-13 66 0" fill="none" stroke="#c9d6d0" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="83" cy="45" r="8.5" fill="#f3f6f4"/>
</svg>`;

function svgUrl(svg) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Bir kablo sarkması iki ışık genişliğindedir, çubukla birlikte esner.
const WIRE = svgUrl(
  "<svg xmlns='http://www.w3.org/2000/svg' width='90' height='8' viewBox='0 0 90 8' preserveAspectRatio='none'><path d='M0 1Q45 11 90 1' fill='none' stroke='#5b7476' stroke-width='1.2'/></svg>",
);

const SNOW_CAP = svgUrl(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 16'><path d='M1 9C1 4 6 2 12 3c5-4 13-3 17 0 6-3 13-3 17 1 6-2 16-1 17 4 0 4-4 4-6 3-2 5-7 4-8 0-4 2-8 1-10-1-2 5-8 5-9 0-4 2-9 2-12 0-2 4-8 3-9 0-4 2-8 2-8-1Z' fill='#f3f6f4'/></svg>",
);

const CHRISTMAS_CSS = `
[data-testid="user-widget-link"] { position: relative; overflow: visible !important; }
#songsnip-hat { position: absolute; top: -8px; left: 6px; z-index: 1; line-height: 0; pointer-events: none; }
#songsnip-hat svg { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.5)); }
.Root__now-playing-bar { position: relative; }
#songsnip-lights {
  position: absolute; inset: 0 0 auto; height: 8px; display: flex; pointer-events: none;
  background: ${WIRE} 0 0 / ${200 / LIGHTS}% 100% repeat-x;
}
#songsnip-lights i {
  position: relative; flex: 1; height: 14px; color: var(--light); opacity: 0.4; transition: opacity 0.4s;
}
#songsnip-lights i::before, #songsnip-lights i::after { content: ""; position: absolute; left: 50%; translate: -50%; }
#songsnip-lights i::before { top: 2px; width: 4px; height: 4px; border-radius: 1px; background: #2b3b3d; }
#songsnip-lights i::after { top: 5px; width: 7px; height: 9px; border-radius: 50%; background: currentColor; }
#songsnip-lights i[data-state="lit"] { opacity: 1; }
#songsnip-lights i[data-state="lit"]::after { box-shadow: 0 1px 8px 1px currentColor; }
#songsnip-lights i[data-state="off"] { opacity: 1; color: #34474a; }
html #songsnip-marker { background: #ffc46b; }
html #songsnip-marker::before, html #songsnip-marker::after { background: #ffc46b; }
.main-coverSlotCollapsed-container::after {
  content: ""; position: absolute; top: -11%; left: -2%; width: 104%; aspect-ratio: 4; pointer-events: none;
  background: ${SNOW_CAP} center / contain no-repeat;
}
#songsnip-snow { position: fixed; inset: 0; z-index: 50; overflow: hidden; pointer-events: none; }
#songsnip-snow i {
  position: absolute; top: -10px; border-radius: 50%; background: #fff;
  animation: songsnip-fall linear infinite;
}
@keyframes songsnip-fall { to { transform: translate(var(--drift), calc(100vh + 20px)); } }
@media (prefers-reduced-motion: reduce) {
  #songsnip-snow { display: none; }
  #songsnip-lights i { transition: none; }
}
`;

// Kullanıcı seçim yapmadıysa (null) tema sadece aralık ayında açıktır.
export function isChristmasOn(settings, date = new Date()) {
  return settings.christmas ?? date.getMonth() === 11;
}

export function makeSnowflake(random = Math.random) {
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

// Işık dizisi şarkının tamamıdır: çalınan yer yanar, sırası gelmeyen soluk durur,
// kesitin dışı ve atlanan yerler sönük kalır.
export function lightStates(count, segment, duration, position) {
  return Array.from({ length: count }, (_, i) => {
    const at = ((i + 0.5) / count) * duration;
    const inside = (part) => at >= part.start && at < part.end;
    if (segment && (!inside(segment) || segment.skips?.some(inside))) return "off";
    return at <= position ? "lit" : "wait";
  });
}

export function updateLights(segment, duration, position) {
  const lights = document.getElementById("songsnip-lights");
  if (!lights) return;
  lightStates(LIGHTS, segment, duration, position).forEach((state, i) => {
    const light = lights.children[i];
    if (light.dataset.state !== state) light.dataset.state = state;
  });
}

function buildLights() {
  const lights = document.createElement("div");
  lights.id = "songsnip-lights";
  lights.setAttribute("aria-hidden", "true");
  for (let i = 0; i < LIGHTS; i++) {
    const light = document.createElement("i");
    light.style.setProperty("--light", LIGHT_COLORS[i % LIGHT_COLORS.length]);
    lights.append(light);
  }
  return lights;
}

function buildSnow() {
  const snow = document.createElement("div");
  snow.id = "songsnip-snow";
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
export function applyChristmas(settings) {
  const on = isChristmasOn(settings);
  const style = document.getElementById("songsnip-christmas-style");
  const snow = document.getElementById("songsnip-snow");
  const lights = document.getElementById("songsnip-lights");
  let hat = document.getElementById("songsnip-hat");

  if (!on) {
    style?.remove();
    snow?.remove();
    hat?.remove();
    lights?.remove();
    return;
  }

  if (!style) {
    const node = document.createElement("style");
    node.id = "songsnip-christmas-style";
    node.textContent = CHRISTMAS_CSS;
    document.head.append(node);
  }

  const profile = document.querySelector('[data-testid="user-widget-link"]');
  if (profile && hat?.parentElement !== profile) {
    if (!hat) {
      hat = document.createElement("span");
      hat.id = "songsnip-hat";
      hat.setAttribute("aria-hidden", "true");
      hat.innerHTML = HAT_SVG;
    }
    profile.append(hat);
  }

  if (!lights) document.querySelector(".Root__now-playing-bar")?.append(buildLights());

  if (settings.snow && !snow) document.body.append(buildSnow());
  if (!settings.snow) snow?.remove();
}
