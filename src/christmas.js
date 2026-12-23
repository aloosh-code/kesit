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
export function applyChristmas(settings) {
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
