// Kesme mantığı. Spotify'ı hiç bilmez: konumu alır, ne yapılacağını söyler.
// Bu sayede Spotify açmadan test edilebilir.

export const MIN_LENGTH_MS = 3000;

const START_TOLERANCE_MS = 250; // başa bu kadar yakınsak sarmaya gerek yok
const SETTLE_MS = 1500; // Spotify'ın yeni konumu bildirmesi için tanınan pay
const GIVE_UP_MS = 3000; // komut sonuç vermezse beklemeyi bırak
const TRACK_EDGE_MS = 2000; // şarkının en başı / en sonu sayılan aralık
const NATURAL_END_MS = 500; // bitişe bu kadar yakın son, şarkının kendi sonudur

export function validateSegment({ start, end, after }, duration) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return { ok: false, error: "Süreyi 1:23 biçiminde yaz." };
  }
  if (end > duration) {
    return { ok: false, error: "Bitiş, şarkının süresinden uzun olamaz." };
  }
  if (end - start < MIN_LENGTH_MS) {
    return { ok: false, error: "Bitiş, başlangıçtan en az 3 saniye sonra olmalı." };
  }
  // Spicetify'da seek(1) "1 ms" değil "%100" demek. 0 ve 1 aynı sayılır.
  const safeStart = start <= 1 ? 0 : Math.round(start);
  return {
    ok: true,
    segment: { start: safeStart, end: Math.round(end), after: after === "loop" ? "loop" : "next" },
  };
}

// Yeni bir şarkı başladığındaki durum.
export function startPlayback(now) {
  return { phase: "starting", since: now };
}

// Zaten çalan bir şarkıyı izlemeye devam etme durumu (ör. duraklatmadan dönüş).
export function followPlayback(position, now) {
  return { phase: "playing", last: position, lastAt: now };
}

function seekTo(target, now) {
  return { state: { phase: "seeking", since: now, target }, command: { type: "seek", to: target } };
}

// Bir ilerleme bildirimi işler: { state: yeni durum, command: null | seek | next }
export function step(state, { segment, position, duration, now }) {
  const follow = { state: followPlayback(position, now), command: null };
  const wait = { state, command: null };
  if (!segment) return follow;

  if (state.phase === "starting") {
    if (position < segment.start - START_TOLERANCE_MS) return seekTo(segment.start, now);
    // İlk bildirimler önceki şarkının konumunu taşıyabilir, biraz bekle.
    return now - state.since >= SETTLE_MS ? follow : wait;
  }

  if (state.phase === "seeking") {
    const arrived = Math.abs(position - state.target) <= SETTLE_MS;
    return arrived || now - state.since >= GIVE_UP_MS ? follow : wait;
  }

  if (state.phase === "ending") {
    return now - state.since >= GIVE_UP_MS ? follow : wait;
  }

  // Tek şarkı tekrarında "songchange" gelmez, konum sondan başa döner.
  if (state.last >= duration - TRACK_EDGE_MS && position < TRACK_EDGE_MS) {
    return step(startPlayback(now), { segment, position, duration, now });
  }

  const loops = segment.after === "loop";
  const endsNaturally = segment.end >= duration - NATURAL_END_MS;
  if (endsNaturally && !loops) return follow;

  const end = Math.min(segment.end, duration - NATURAL_END_MS);
  const crossedEnd = state.last < end && position >= end;
  // Konum geçen süreden çok ilerlediyse kullanıcı elle sarmıştır, karışma.
  const playedThere = position - state.last <= now - state.lastAt + 1000;
  if (!crossedEnd || !playedThere) return follow;

  if (loops) return seekTo(segment.start, now);
  return { state: { phase: "ending", since: now }, command: { type: "next" } };
}
