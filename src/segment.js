// Kesme mantığı. Spotify'ı hiç bilmez: konumu alır, ne yapılacağını söyler.
// Bu sayede Spotify açmadan test edilebilir.

export const MIN_LENGTH_MS = 3000;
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
export function cleanSkips(raw, start, end) {
  if (!Array.isArray(raw)) return [];
  const skips = arrangeSkips(raw.filter((s) => s && Number.isFinite(s.start) && Number.isFinite(s.end)), start, end);
  return leavesEnough(skips, start, end) ? skips : [];
}

// Atlama kesitin başına ya da sonuna değiyorsa çalınan aralık o kadar kısalır.
export function playedRange({ start, end, skips = [] }) {
  const range = { start, end };
  if (skips.length > 0) {
    if (skips[0].start - start < JOIN_MS) range.start = skips[0].end;
    if (end - skips.at(-1).end < JOIN_MS) range.end = skips.at(-1).start;
  }
  return range;
}

// Hata olursa error, i18n.js içindeki metnin anahtarıdır.
export function validateSegment({ start, end, after, skips = [] }, duration) {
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
export function startPlayback(now) {
  return { phase: "starting", since: now };
}

// Zaten çalan bir şarkıyı izlemeye devam etme durumu (ör. duraklatmadan dönüş).
export function followPlayback(position, now) {
  return { phase: "playing", last: position, lastAt: now };
}

// Eklentinin kendi başlattığı sarmanın yerine varmasını bekleme durumu.
export function seekingTo(target, now) {
  return { phase: "seeking", since: now, target };
}

// "Önceki" düğmesi şarkı ilerlemişken şarkıyı değiştirmez, konumu sıfıra çeker.
function isRestart(state, position) {
  return state.phase === "playing" && position < RESTART_MS && state.last - position > RESTART_MS;
}

// Duraklatmadan dönüş. Saat yeniden kurulmazsa duraklamada yapılan
// elle sarma "çalarak geçildi" sanılır.
export function resumePlayback(state, position, now) {
  if (state.phase !== "playing") return state;
  return isRestart(state, position) ? startPlayback(now) : { ...state, last: position, lastAt: now };
}

function seekTo(target, now) {
  return { state: seekingTo(target, now), command: { type: "seek", to: target } };
}

// Bir ilerleme bildirimi işler: { state: yeni durum, command: null | seek | next | back }
export function step(state, { segment, position, duration, now }) {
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
