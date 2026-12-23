import assert from "node:assert/strict";
import { test } from "node:test";
import { followPlayback, resumePlayback, seekingTo, startPlayback, step, validateSegment } from "../src/segment.js";

const DURATION = 200_000;
const NEXT = { start: 42_000, end: 178_000, after: "next" };
const LOOP = { ...NEXT, after: "loop" };

// Küçük bir sahte oynatıcı: komutları uygular, 100 ms'de bir bildirim gönderir.
function play({ segment, from = 0, ms, state = startPlayback(0), tick = 100, repeatOne = false }) {
  let position = from;
  const commands = [];
  for (let now = 0; now <= ms; now += tick) {
    const result = step(state, { segment, position, duration: DURATION, now });
    state = result.state;
    if (result.command) {
      commands.push({ ...result.command, at: position });
      if (result.command.type === "seek") position = result.command.to;
      if (result.command.type === "next") break;
    }
    position += tick;
    if (repeatOne && position >= DURATION) position = 0;
  }
  return { commands, position, state };
}

test("şarkı başlayınca kesitin başına bir kez sarar", () => {
  const { commands } = play({ segment: NEXT, ms: 10_000 });
  assert.deepEqual(commands, [{ type: "seek", to: 42_000, at: 0 }]);
});

test("kesitin sonunda sonraki şarkıya geçer", () => {
  const { commands } = play({ segment: NEXT, ms: 200_000 });
  assert.deepEqual(commands.map((c) => c.type), ["seek", "next"]);
  assert.equal(commands[1].at, 178_000);
});

test("tekrar modunda sondan başa döner", () => {
  const { commands } = play({ segment: LOOP, ms: 300_000 });
  assert.deepEqual(commands.map((c) => c.to), [42_000, 42_000, 42_000]);
});

test("kesit yoksa hiçbir komut vermez", () => {
  assert.deepEqual(play({ segment: null, ms: 190_000 }).commands, []);
});

test("önceki şarkıdan kalan konum yanlış komut üretmez", () => {
  const late = step(startPlayback(0), { segment: NEXT, position: 190_000, duration: DURATION, now: 100 });
  assert.equal(late.command, null);
  const real = step(late.state, { segment: NEXT, position: 200, duration: DURATION, now: 200 });
  assert.deepEqual(real.command, { type: "seek", to: 42_000 });
});

test("sarma gecikirse aynı komutu tekrar göndermez", () => {
  let { state } = step(startPlayback(0), { segment: NEXT, position: 0, duration: DURATION, now: 0 });
  for (const now of [100, 200, 300]) {
    const result = step(state, { segment: NEXT, position: now, duration: DURATION, now });
    assert.equal(result.command, null);
    state = result.state;
  }
});

test("kullanıcı elle sonun ötesine sararsa karışmaz", () => {
  const state = followPlayback(100_000, 0);
  const { commands } = play({ segment: NEXT, from: 185_000, ms: 10_000, state });
  assert.deepEqual(commands, []);
});

test("kullanıcı elle başın öncesine sararsa karışmaz", () => {
  const state = followPlayback(100_000, 0);
  const result = step(state, { segment: NEXT, position: 5_000, duration: DURATION, now: 100 });
  assert.equal(result.command, null);
});

test("bildirimler seyrekleşse de sonu kaçırmaz", () => {
  const state = followPlayback(170_000, 0);
  const result = step(state, { segment: NEXT, position: 180_000, duration: DURATION, now: 10_000 });
  assert.deepEqual(result.command, { type: "next" });
});

test("tek şarkı tekrarında kesit yeniden uygulanır", () => {
  const segment = { start: 42_000, end: DURATION, after: "next" };
  const { commands } = play({ segment, ms: 170_000, repeatOne: true });
  assert.deepEqual(commands.map((c) => c.to), [42_000, 42_000]);
});

test("son, şarkının kendi sonuysa döngü yine çalışır", () => {
  const segment = { start: 42_000, end: DURATION, after: "loop" };
  const { commands } = play({ segment, ms: 170_000 });
  assert.deepEqual(commands.map((c) => c.to), [42_000, 42_000]);
});

test("geçersiz kesitleri reddeder", () => {
  const check = (start, end) => validateSegment({ start, end }, DURATION).ok;
  assert.equal(check(null, 10_000), false);
  assert.equal(check(10_000, 12_000), false);
  assert.equal(check(20_000, 10_000), false);
  assert.equal(check(0, DURATION + 1), false);
  assert.equal(check(0, DURATION), true);
});

test("1 ms başlangıcı sıfıra çeker, çünkü seek(1) şarkının sonudur", () => {
  assert.equal(validateSegment({ start: 1, end: 10_000 }, DURATION).segment.start, 0);
});

// "Önceki" düğmesi şarkı ortasındayken konumu sıfıra çeker, şarkı değişmez.
test("önceki düğmesi şarkıyı başa alınca kesitin başına döner", () => {
  const result = step(followPlayback(90_000, 0), { segment: NEXT, position: 100, duration: DURATION, now: 200 });
  assert.deepEqual(result.command, { type: "seek", to: 42_000 });
});

test("önceki düğmesine arka arkaya basılınca önceki şarkıya geçer", () => {
  let now = 0;
  let state = followPlayback(90_000, now);
  const feed = (position) => {
    const result = step(state, { segment: NEXT, position, duration: DURATION, now: (now += 200) });
    state = result.state;
    return result.command;
  };
  assert.deepEqual(feed(0), { type: "seek", to: 42_000 });
  assert.equal(feed(42_100), null);
  assert.equal(feed(42_300), null);
  assert.deepEqual(feed(0), { type: "back" });
  assert.equal(feed(100), null); // önceki şarkı açılırken eski bildirimler gelebilir
});

test("önceki düğmesine uzun arayla basmak hep aynı şarkıyı başa alır", () => {
  const first = step(followPlayback(90_000, 0), { segment: NEXT, position: 0, duration: DURATION, now: 200 });
  const { state } = play({ segment: NEXT, from: 42_000, ms: 10_000, state: first.state });
  const second = step(state, { segment: NEXT, position: 0, duration: DURATION, now: 10_200 });
  assert.deepEqual(second.command, { type: "seek", to: 42_000 });
});

test("listede önceki şarkı yoksa kesitin başına döner", () => {
  const { commands } = play({ segment: NEXT, ms: 5_000, state: { phase: "leaving", since: 0 } });
  assert.deepEqual(commands.map((c) => [c.type, c.to]), [["seek", 42_000]]);
});

test("menüden başa sarmak önceki düğmesi sanılmaz", () => {
  let state = seekingTo(0, 0);
  for (const [position, now] of [[90_000, 100], [50, 200], [250, 400], [2_000, 2_200]]) {
    const result = step(state, { segment: NEXT, position, duration: DURATION, now });
    assert.equal(result.command, null);
    state = result.state;
  }
});

test("duraklatılmışken başa alınan şarkı devam edince kesitten başlar", () => {
  const state = resumePlayback(followPlayback(90_000, 0), 0, 60_000);
  const result = step(state, { segment: NEXT, position: 100, duration: DURATION, now: 60_100 });
  assert.deepEqual(result.command, { type: "seek", to: 42_000 });
});

test("duraklatılmışken elle sarılan yerden devam eder", () => {
  const state = resumePlayback(followPlayback(90_000, 0), 180_000, 60_000);
  const result = step(state, { segment: NEXT, position: 180_100, duration: DURATION, now: 60_100 });
  assert.equal(result.command, null);
});

const SKIPS = { ...NEXT, skips: [{ start: 60_000, end: 80_000 }, { start: 100_000, end: 110_000 }] };

test("atlanacak yerlerin üstünden geçer", () => {
  const { commands } = play({ segment: SKIPS, ms: 200_000 });
  assert.deepEqual(commands.map((c) => [c.type, c.to, c.at]), [
    ["seek", 42_000, 0],
    ["seek", 80_000, 60_000],
    ["seek", 110_000, 100_000],
    ["next", undefined, 178_000],
  ]);
});

test("kesiti tekrar çalarken atlanacak yerleri her turda atlar", () => {
  const { commands } = play({ segment: { ...SKIPS, after: "loop" }, ms: 225_000 });
  assert.deepEqual(commands.map((c) => c.to), [42_000, 80_000, 110_000, 42_000, 80_000, 110_000, 42_000]);
});

test("başı ve sonu kesilmemiş şarkıda da atlar", () => {
  const segment = { start: 0, end: DURATION, after: "next", skips: [{ start: 60_000, end: 80_000 }] };
  assert.deepEqual(play({ segment, ms: 175_000 }).commands.map((c) => c.to), [80_000]);
});

test("kullanıcı elle atlanacak yere sararsa karışmaz", () => {
  const { commands } = play({ segment: SKIPS, from: 70_000, ms: 5_000, state: followPlayback(50_000, 0) });
  assert.deepEqual(commands, []);
});

test("atlama gecikirse aynı komutu tekrar göndermez", () => {
  let state = followPlayback(59_900, 0);
  const commands = [60_000, 60_100, 60_200, 80_050, 80_150].map((position, i) => {
    const result = step(state, { segment: SKIPS, position, duration: DURATION, now: (i + 1) * 100 });
    state = result.state;
    return result.command?.to ?? null;
  });
  assert.deepEqual(commands, [80_000, null, null, null, null]);
});

test("şarkının ilk saniyelerindeki atlama kaçırılmaz", () => {
  const segment = { start: 0, end: DURATION, after: "next", skips: [{ start: 1_000, end: 20_000 }] };
  assert.deepEqual(play({ segment, ms: 10_000 }).commands.map((c) => c.to), [20_000]);
});

test("kesitin başına değen atlama başlangıcı ileri alır", () => {
  const segment = { ...NEXT, skips: [{ start: 42_000, end: 50_000 }] };
  assert.deepEqual(play({ segment, ms: 5_000 }).commands.map((c) => c.to), [50_000]);
});

test("kesitin sonuna değen atlama kesiti erken bitirir", () => {
  const segment = { ...NEXT, skips: [{ start: 170_000, end: 178_000 }] };
  const { commands } = play({ segment, ms: 200_000 });
  assert.deepEqual(commands.map((c) => c.type), ["seek", "next"]);
  assert.equal(commands[1].at, 170_000);
});

const validate = (skips, start = 42_000, end = 178_000) => validateSegment({ start, end, after: "next", skips }, DURATION);

test("atlanacak yerler sıralanır ve üst üste binenler birleşir", () => {
  const { segment } = validate([{ start: 100_000, end: 110_000 }, { start: 60_000, end: 80_000 }, { start: 75_000, end: 90_000 }]);
  assert.deepEqual(segment.skips, [{ start: 60_000, end: 90_000 }, { start: 100_000, end: 110_000 }]);
});

test("kesitin dışında kalan atlamalar atılır, taşanlar kısalır", () => {
  const { segment } = validate([{ start: 5_000, end: 20_000 }, { start: 30_000, end: 50_000 }]);
  assert.deepEqual(segment.skips, [{ start: 42_000, end: 50_000 }]);
});

test("atlama yoksa kayda eklenmez", () => {
  assert.equal(Object.hasOwn(validate([]).segment, "skips"), false);
});

test("hatalı atlamaları reddeder", () => {
  assert.equal(validate([{ start: null, end: 50_000 }]).error, "badTime");
  assert.equal(validate([{ start: 50_000, end: DURATION + 1 }]).error, "endTooLate");
  assert.equal(validate([{ start: 50_000, end: 50_500 }]).error, "skipTooShort");
  assert.equal(validate([{ start: 60_000, end: 50_000 }]).error, "skipTooShort");
});

test("dinlenecek yer bırakmayan atlamaları reddeder", () => {
  assert.equal(validate([{ start: 43_000, end: 177_000 }]).error, "nothingLeft");
});
