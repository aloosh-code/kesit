import assert from "node:assert/strict";
import { test } from "node:test";
import { backgroundCss, coverUrl } from "../src/background.js";
import { isChristmasOn, lightStates, makeSnowflake } from "../src/christmas.js";
import { markerPosition, skipPositions } from "../src/marker.js";
import { cleanSettings, createStore, DEFAULT_SETTINGS, MIN_DIM } from "../src/store.js";
import { formatTime, parseTime } from "../src/time.js";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return { get: (key) => data[key] ?? null, set: (key, value) => { data[key] = value; } };
}

test("süre metnini okur", () => {
  assert.equal(parseTime("1:23"), 83_000);
  assert.equal(parseTime(" 1:23,5 "), 83_500);
  assert.equal(parseTime("83"), 83_000);
  assert.equal(parseTime("1:02:03"), 3_723_000);
});

test("hatalı süre metnini reddeder", () => {
  for (const text of ["", "abc", "1:75", "-5", "1:2:3:4", "1:", ":30", "1:99:00"]) {
    assert.equal(parseTime(text), null, text);
  }
});

test("yazılan süre geri okununca aynı kalır", () => {
  for (const ms of [0, 5_000, 59_900, 83_500, 600_000, 3_723_000]) {
    assert.equal(parseTime(formatTime(ms)), ms);
  }
});

test("kesit kaydedilir, yeniden açılınca durur, silinir", () => {
  const storage = memoryStorage();
  const segment = { start: 1000, end: 9000, after: "loop" };
  assert.equal(createStore(storage).setSegment("spotify:track:a", segment), true);

  const reopened = createStore(storage);
  assert.deepEqual(reopened.getSegment("spotify:track:a"), segment);
  reopened.removeSegment("spotify:track:a");
  assert.equal(createStore(storage).getSegment("spotify:track:a"), null);
});

test("bozuk depo verisi uygulamayı düşürmez", () => {
  const store = createStore(memoryStorage({
    "kesit:segments": '{"a":{"start":5,"end":1},"b":null,"c":{"start":0,"end":9000}}',
    "kesit:settings": "{bozuk",
  }));
  assert.equal(store.getSegment("a"), null);
  assert.equal(store.getSegment("b"), null);
  assert.equal(store.getSegment("c").after, "next");
  assert.equal(store.getSegment("toString"), null);
  assert.deepEqual(store.getSettings(), DEFAULT_SETTINGS);
});

test("depo doluysa false döner ve eski ayar kalır", () => {
  const store = createStore({ get: () => null, set: () => { throw new Error("dolu"); } });
  assert.equal(store.updateSettings({ dim: 10 }), false);
  assert.equal(store.getSettings().dim, DEFAULT_SETTINGS.dim);
});

test("kesit ilerleme çubuğunda doğru yere düşer", () => {
  assert.deepEqual(markerPosition({ start: 15_000, end: 30_000 }, 60_000), { left: 25, width: 25 });
  assert.deepEqual(markerPosition({ start: 30_000, end: 90_000 }, 60_000), { left: 50, width: 50 });
});

test("arka plan kapalıyken CSS üretmez", () => {
  assert.equal(backgroundCss(DEFAULT_SETTINGS, "", false), "");
});

test("arka plan ayarları CSS'e yansır", () => {
  const css = backgroundCss({ ...DEFAULT_SETTINGS, background: "cover", dim: 40, blur: 8 }, "https://x.test/a.jpg");
  assert.match(css, /url\("https:\/\/x\.test\/a\.jpg"\)/);
  assert.match(css, /rgba\(18, 18, 18, 0\.4\)/);
  assert.match(css, /blur\(8px\)/);
});

test("Noel teması seçilmediyse sadece aralıkta açık", () => {
  const december = new Date(2026, 11, 24);
  const july = new Date(2026, 6, 1);
  assert.equal(isChristmasOn(cleanSettings({}), december), true);
  assert.equal(isChristmasOn(cleanSettings({}), july), false);
  assert.equal(isChristmasOn(cleanSettings({ christmas: false }), december), false);
  assert.equal(isChristmasOn(cleanSettings({ christmas: true }), july), true);
});

test("Noel gecesi, sadece başka arka plan seçilmediyse gelir", () => {
  assert.match(backgroundCss(DEFAULT_SETTINGS, "", true), /url\("data:image\/svg\+xml,/);
  const color = backgroundCss({ ...DEFAULT_SETTINGS, background: "color" }, "", true);
  assert.doesNotMatch(color, /data:image/);
});

test("koyuluk okunmayacak kadar düşürülemez", () => {
  assert.equal(cleanSettings({ dim: 0 }).dim, MIN_DIM);
  const css = backgroundCss({ ...DEFAULT_SETTINGS, background: "cover", dim: MIN_DIM }, "https://x.test/a.jpg");
  assert.match(css, /now-playing-bar \{ background: rgba\(0, 0, 0, 0\.6\)/);
});

test("kar taneleri geçerli CSS değerleri üretir", () => {
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const flake = makeSnowflake(random);
    assert.match(flake.left, /^\d+(\.\d)?%$/);
    assert.match(flake.delay, /^-\d+(\.\d)?s$/);
    assert.ok(parseFloat(flake.duration) >= 9);
  }
});

test("ayarlara CSS kodu sızdırılamaz", () => {
  const store = createStore(memoryStorage());
  store.updateSettings({ color: "red;} body{display:none", image: 'data:image/png;base64,x") } *{' });
  assert.equal(store.getSettings().color, DEFAULT_SETTINGS.color);
  assert.equal(store.getSettings().image, "");
});

test("Spotify kapak adresini tarayıcının açabileceği adrese çevirir", () => {
  const track = (image_url) => ({ metadata: { image_url } });
  assert.equal(coverUrl(track("spotify:image:ab12")), "https://i.scdn.co/image/ab12");
  assert.equal(coverUrl(track('https://x.test/") evil')), "");
  assert.equal(coverUrl(null), "");
});

test("atlanacak yerler saklanır, bozuk olanlar ayıklanır", () => {
  const storage = memoryStorage({
    "kesit:segments": JSON.stringify({
      a: { start: 0, end: 60_000, after: "next", skips: [{ start: 9_000, end: 12_000 }, { start: 8, end: 2 }, null, "x"] },
      b: { start: 0, end: 60_000, after: "next", skips: "bozuk" },
      c: { start: 0, end: 60_000, after: "next", skips: [{ start: 0, end: 60_000 }] },
    }),
  });
  const store = createStore(storage);
  assert.deepEqual(store.getSegment("a").skips, [{ start: 9_000, end: 12_000 }]);
  assert.equal(store.getSegment("b").skips, undefined);
  assert.equal(store.getSegment("c").skips, undefined); // hiç ses kalmazdı
});

test("atlanacak yerler işaretin içinde doğru yere düşer", () => {
  const segment = { start: 20_000, end: 60_000, skips: [{ start: 30_000, end: 40_000 }] };
  assert.deepEqual(skipPositions(segment), [{ left: 25, width: 25 }]);
  assert.deepEqual(skipPositions({ start: 0, end: 10 }), []);
});

test("yedek başka bir bilgisayarda geri yüklenir", () => {
  const first = createStore(memoryStorage());
  const segment = { start: 1000, end: 60_000, after: "loop", skips: [{ start: 9_000, end: 12_000 }] };
  first.setSegment("spotify:track:a", segment);
  first.setSegment("spotify:track:b", { start: 0, end: 9000, after: "next" });

  const second = createStore(memoryStorage());
  assert.deepEqual(second.importBackup(first.exportBackup()), { count: 2 });
  assert.deepEqual(second.getSegment("spotify:track:a"), segment);
});

test("yedek yüklenince dosyada olmayan kesitler kalır", () => {
  const first = createStore(memoryStorage());
  first.setSegment("a", { start: 0, end: 9000, after: "next" });
  const second = createStore(memoryStorage());
  second.setSegment("a", { start: 0, end: 5000, after: "next" });
  second.setSegment("b", { start: 0, end: 7000, after: "next" });

  second.importBackup(first.exportBackup());
  assert.equal(second.getSegment("a").end, 9000);
  assert.equal(second.getSegment("b").end, 7000);
});

test("Kesit yedeği olmayan dosya reddedilir ve kesitler değişmez", () => {
  const store = createStore(memoryStorage());
  store.setSegment("a", { start: 0, end: 5000, after: "next" });
  const others = ["", "{bozuk", "null", "[]", '{"segments":{"a":{"start":0,"end":9000}}}', '{"app":"kesit","segments":{}}', '{"app":"kesit","segments":{"a":{"start":5,"end":1}}}'];
  for (const text of others) assert.deepEqual(store.importBackup(text), { error: "badBackup" }, text);
  assert.equal(store.getSegment("a").end, 5000);
});

test("yedek yüklenirken depo dolarsa haber verir", () => {
  const first = createStore(memoryStorage());
  first.setSegment("a", { start: 0, end: 9000, after: "next" });
  const full = createStore({ get: () => null, set: () => { throw new Error("dolu"); } });
  assert.deepEqual(full.importBackup(first.exportBackup()), { error: "storageFull" });
});

test("kayıtlı kesit sayısını bilir", () => {
  const store = createStore(memoryStorage());
  assert.equal(store.countSegments(), 0);
  store.setSegment("a", { start: 0, end: 9000, after: "next" });
  assert.equal(store.countSegments(), 1);
});

test("ışıklar şarkı ilerledikçe yanar", () => {
  assert.deepEqual(lightStates(4, null, 100, 0), ["wait", "wait", "wait", "wait"]);
  assert.deepEqual(lightStates(4, null, 100, 60), ["lit", "lit", "wait", "wait"]);
  assert.deepEqual(lightStates(4, null, 100, 100), ["lit", "lit", "lit", "lit"]);
});

test("kesilen ve atlanan yerlerin ışıkları sönük kalır", () => {
  const segment = { start: 200, end: 900, skips: [{ start: 400, end: 600 }] };
  assert.deepEqual(lightStates(10, segment, 1000, 700), ["off", "off", "lit", "lit", "off", "off", "lit", "wait", "wait", "off"]);
});

test("şarkı yokken ışıklar bekler", () => {
  assert.deepEqual(lightStates(2, null, undefined, undefined), ["wait", "wait"]);
});

test("eski adla (Kesit) kaydedilen kesitler ve ayarlar yeni sürümde durur", () => {
  const store = createStore(memoryStorage({
    "kesit:segments": '{"a":{"start":0,"end":9000,"after":"loop"}}',
    "kesit:settings": '{"dim":70}',
  }));
  assert.equal(store.getSegment("a").after, "loop");
  assert.equal(store.getSettings().dim, 70);
});

test("eski adla (Kesit) alınan yedek de yüklenir", () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(store.importBackup('{"app":"kesit","version":1,"segments":{"a":{"start":0,"end":9000}}}'), { count: 1 });
});

test("yeni yedekler SongSnip adını taşır", () => {
  assert.equal(JSON.parse(createStore(memoryStorage()).exportBackup()).app, "songsnip");
});
