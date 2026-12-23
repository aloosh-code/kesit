// Noel temasının arka planı: gece, çam ormanı ve kar. Her açılışta aynı orman çizilir.

function forest(base, height, spacing, seed) {
  let random = seed;
  const next = () => (random = (random * 16807) % 2147483647) / 2147483647;
  let path = "";
  for (let x = -20; x < 1480; x += spacing * (0.6 + next() * 0.9)) {
    const h = height * (0.55 + next() * 0.6);
    const top = base + next() * 10 - h;
    // Bir çam, üst üste binen üç üçgendir.
    for (let i = 0; i < 3; i++) {
      const half = h * 0.42 * (0.42 + i * 0.29);
      const bottom = Math.round(top + h * (0.46 + i * 0.27));
      path += `M${Math.round(x)} ${Math.round(top + h * i * 0.24)}L${Math.round(x + half)} ${bottom}H${Math.round(x - half)}Z`;
    }
  }
  return path;
}

export function winterScene() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1440' height='900' viewBox='0 0 1440 900'>
<linearGradient id='n' x2='0' y2='1'><stop stop-color='#0a1420'/><stop offset='1' stop-color='#2e5a62'/></linearGradient>
<path d='M0 0H1440V900H0Z' fill='url(#n)'/>
<path d='${forest(690, 210, 58, 11)}M0 672H1440V900H0Z' fill='#1f444d'/>
<path d='${forest(770, 290, 96, 5)}M0 690H1440V900H0Z' fill='#0e2528'/>
<path d='M0 742C420 696 860 780 1440 726V900H0Z' fill='#486972'/>
<path d='M0 786C520 728 980 810 1440 760V900H0Z' fill='#7596a0'/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
