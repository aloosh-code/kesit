import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { pickLanguage, setLanguage, t, TEXT } from "../src/i18n.js";
import { validateSegment } from "../src/segment.js";

test("iki dilde de aynı metinler var ve hiçbiri boş değil", () => {
  assert.deepEqual(Object.keys(TEXT.en).sort(), Object.keys(TEXT.tr).sort());
  for (const texts of Object.values(TEXT)) {
    for (const [key, text] of Object.entries(texts)) assert.ok(text.trim(), key);
  }
});

test("kodda kullanılan her metin tanımlı", async () => {
  for (const file of ["ui", "main"]) {
    const source = await readFile(new URL(`../src/${file}.js`, import.meta.url), "utf8");
    const keys = [...source.matchAll(/\bt\("(\w+)"\)/g)].map((match) => match[1]);
    assert.ok(keys.length > 0, file);
    for (const key of keys) assert.ok(Object.hasOwn(TEXT.en, key), `${file}.js: ${key}`);
  }
});

test("dil, seçime yoksa Spotify'ın diline göre belirlenir", () => {
  assert.equal(pickLanguage("auto", "tr"), "tr");
  assert.equal(pickLanguage("auto", "tr-TR"), "tr");
  assert.equal(pickLanguage("auto", "de"), "en");
  assert.equal(pickLanguage("auto", undefined), "en");
  assert.equal(pickLanguage("en", "tr"), "en");
  assert.equal(pickLanguage("tr", "en-US"), "tr");
});

test("kesit hataları iki dilde de gösterilebilir", () => {
  const errors = [
    validateSegment({ start: null, end: 5000 }, 60_000),
    validateSegment({ start: 0, end: 70_000 }, 60_000),
    validateSegment({ start: 5000, end: 6000 }, 60_000),
  ].map((result) => result.error);
  assert.equal(new Set(errors).size, 3);
  for (const language of ["tr", "en"]) {
    setLanguage(language);
    for (const error of errors) assert.equal(t(error), TEXT[language][error]);
  }
});
