// Kesme mantığı. Spotify'ı hiç bilmez: konumu alır, ne yapılacağını söyler.
// Bu sayede Spotify açmadan test edilebilir.

export const MIN_LENGTH_MS = 3000;

const START_TOLERANCE_MS = 250; // başa bu kadar yakınsak sarmaya gerek yok
const SETTLE_MS = 1500; // Spotify'ın yeni konumu bildirmesi için tanınan pay
const GIVE_UP_MS = 3000; // komut sonuç vermezse beklemeyi bırak
const TRACK_EDGE_MS = 2000; // şarkının en başı / en sonu sayılan aralık
const NATURAL_END_MS = 500; // bitişe bu kadar yakın son, şarkının kendi sonudur
const RESTART_MS = 1000; // "önceki" düğmesinden sonra konumun düştüğü aralık
const DOUBLE_PRESS_MS = 3000; // iki basış bu kadar yakınsa önceki şarkı isteniyordur

// Hata olursa error, i18n.js içindeki metnin anahtarıdır.
export function validateSegment({ start, end, after }, duration) {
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

  // Listenin ilk şarkısıysa gidecek yer yoktur, şarkı baştan başlamış sayılır.
  if (state.phase === "leaving") {
    if (now - state.since < GIVE_UP_MS) return wait;
    return step(startPlayback(now), { segment, position, duration, now });
  }

  // Tek şarkı tekrarında "songchange" gelmez, konum sondan başa döner.
  if (state.last >= duration - TRACK_EDGE_MS && position < TRACK_EDGE_MS) {
    return step(startPlayback(now), { segment, position, duration, now });
  }

  if (isRestart(state, position) && position < segment.start - START_TOLERANCE_MS) {
    // Kesitin başına dönünce konum hep ileride kalır, Spotify ikinci basışı da
    // "başa al" sayar. Önceki şarkıya biz geçmezsek düğme hep aynı şarkıda kalır.
    if (now - state.restartedAt <= DOUBLE_PRESS_MS) {
      return { state: { phase: "leaving", since: now }, command: { type: "back" } };
    }
    const restart = seekTo(segment.start, now);
    return { ...restart, state: { ...restart.state, restartedAt: now } };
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
