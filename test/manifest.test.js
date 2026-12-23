import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);

test("Marketplace'in aradığı alanlar var ve gösterdiği dosyalar duruyor", async () => {
  const [manifest] = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
  assert.ok(manifest.name.trim());
  assert.ok(manifest.description.trim());
  for (const file of [manifest.main, manifest.preview, manifest.readme]) {
    assert.ok((await readFile(new URL(file, root))).length > 0, file);
  }
});
