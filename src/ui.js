// Eklenti menüsü. Şarkı adları textContent ile yazılır, HTML olarak yorumlanmaz.
import { isChristmasOn } from "./christmas.js";
import { t } from "./i18n.js";
import { MIN_DIM } from "./store.js";
import { formatTime, parseTime } from "./time.js";

const MAX_IMAGE_SIDE = 1920;

const MENU_CSS = `
.songsnip { display: grid; gap: 28px; font-size: 14px; color: var(--spice-text, #fff); }
.songsnip section { display: grid; gap: 14px; }
.songsnip h2 { margin: 0; font-size: 16px; font-weight: 700; }
.songsnip p { margin: 0; }
.songsnip .songsnip-muted { color: var(--spice-subtext, #b3b3b3); }
.songsnip .songsnip-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
.songsnip label { display: grid; gap: 6px; }
.songsnip label.songsnip-check { display: flex; align-items: center; gap: 8px; }
.songsnip input[type="text"], .songsnip select {
  height: 36px; box-sizing: border-box; padding: 0 10px; font: inherit; color: inherit;
  background: #2a2a2a; border: 1px solid #727272; border-radius: 4px;
}
.songsnip input[type="text"] { width: 96px; font-variant-numeric: tabular-nums; }
.songsnip input[type="range"] { width: 180px; accent-color: var(--spice-button, #1ed760); }
.songsnip button {
  height: 36px; padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer;
  color: inherit; background: transparent; border: 1px solid #727272; border-radius: 18px;
}
.songsnip button.songsnip-primary { color: #000; background: var(--spice-button, #1ed760); border-color: transparent; }
.songsnip :focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.songsnip .songsnip-bar { position: relative; height: 8px; border-radius: 4px; background: #4d4d4d; }
.songsnip .songsnip-range { position: absolute; inset-block: 0; border-radius: 4px; background: var(--spice-button, #1ed760); }
.songsnip .songsnip-skip-range { position: absolute; inset-block: 0; background: #ff5c6c; }
.songsnip h3 { margin: 0; font-size: 14px; font-weight: 700; }
.songsnip .songsnip-skips { display: grid; gap: 10px; }
.songsnip .songsnip-skips:empty { display: none; }
.songsnip input.songsnip-seek {
  position: absolute; top: -8px; left: -8px; width: calc(100% + 16px); height: 24px; margin: 0;
  appearance: none; background: transparent; cursor: pointer;
}
.songsnip input.songsnip-seek::-webkit-slider-runnable-track { background: transparent; }
.songsnip input.songsnip-seek::-webkit-slider-thumb {
  appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px #000;
}
.songsnip .songsnip-error { min-height: 20px; color: #ff8a94; }
.songsnip [hidden] { display: none; }
`;

function el(tag, props = {}, ...children) {
  const { className, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function field(text, control) {
  return el("label", {}, el("span", { textContent: text }), control);
}

// Büyük fotoğraf depoya sığmaz, kaydetmeden önce küçült.
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = el("canvas", {
    width: Math.round(bitmap.width * scale),
    height: Math.round(bitmap.height * scale),
  });
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

// Kullanıcı pencereyi kapatırsa false döner.
async function saveTextFile(name, text) {
  if (!globalThis.showSaveFilePicker) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    el("a", { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  try {
    const handle = await showSaveFilePicker({
      suggestedName: name,
      types: [{ accept: { "application/json": [".json"] } }],
    });
    const file = await handle.createWritable();
    await file.write(text);
    await file.close();
    return true;
  } catch (error) {
    if (error.name === "AbortError") return false;
    throw error;
  }
}

function buildSegmentSection(app) {
  const track = app.getTrack();
  if (!track) {
    return {
      node: el("section", {}, el("h2", { textContent: t("segment") }),
        el("p", { className: "songsnip-muted", textContent: t("noTrack") })),
      update() {},
    };
  }

  const saved = app.store.getSegment(track.uri);
  const start = el("input", { type: "text", value: formatTime(saved?.start ?? 0) });
  const end = el("input", { type: "text", value: formatTime(saved?.end ?? track.duration) });
  const after = el("select", {},
    el("option", { value: "next", textContent: t("playNext") }),
    el("option", { value: "loop", textContent: t("loop") }));
  after.value = saved?.after ?? "next";

  const range = el("div", { className: "songsnip-range" });
  const skipRanges = el("div");
  const skipList = el("div", { className: "songsnip-skips" });
  let skipRows = [];
  const seek = el("input", { type: "range", className: "songsnip-seek", min: 0, max: track.duration, step: 100 });
  seek.setAttribute("aria-label", t("playhead"));
  const position = el("span", { className: "songsnip-muted" });
  const error = el("p", { className: "songsnip-error", role: "alert" });
  const remove = el("button", { type: "button", textContent: t("remove"), hidden: !saved });

  // Süre onda bire yuvarlanarak gösterildiği için bitiş, şarkıyı biraz aşabilir.
  function readEnd(input) {
    const ms = parseTime(input.value);
    const overshoot = ms !== null && ms > track.duration && ms - track.duration < 1000;
    return overshoot ? track.duration : ms;
  }

  function readTimes() {
    return {
      start: parseTime(start.value),
      end: readEnd(end),
      after: after.value,
      skips: skipRows.map((row) => ({ start: parseTime(row.start.value), end: readEnd(row.end) })),
    };
  }

  function placeOnBar(node, from, to) {
    node.hidden = from === null || to === null || from >= to;
    if (node.hidden) return;
    node.style.left = `${(from / track.duration) * 100}%`;
    node.style.right = `${Math.max(0, 100 - (to / track.duration) * 100)}%`;
  }

  function drawRange() {
    const times = readTimes();
    placeOnBar(range, times.start, times.end);
    skipRanges.replaceChildren(...times.skips.map((skip) => {
      const part = el("div", { className: "songsnip-skip-range" });
      placeOnBar(part, skip.start, skip.end);
      return part;
    }));
  }

  function addSkipRow(from, to) {
    const row = {
      start: el("input", { type: "text", value: formatTime(from), oninput: drawRange }),
      end: el("input", { type: "text", value: formatTime(to), oninput: drawRange }),
    };
    row.node = el("div", { className: "songsnip-row" },
      field(t("start"), row.start),
      el("button", { type: "button", textContent: t("setStart"), onclick: () => takePosition(row.start) }),
      field(t("end"), row.end),
      el("button", { type: "button", textContent: t("setEnd"), onclick: () => takePosition(row.end) }),
      el("button", {
        type: "button",
        textContent: t("removeSkip"),
        onclick: () => {
          skipRows = skipRows.filter((other) => other !== row);
          row.node.remove();
          addSkip.focus();
          drawRange();
        },
      }));
    skipRows.push(row);
    skipList.append(row.node);
    return row;
  }

  function showSkips(skips = []) {
    skipRows = [];
    skipList.replaceChildren();
    for (const skip of skips) addSkipRow(skip.start, skip.end);
    drawRange();
  }

  // Yeni satır dinlenen yerden başlar, 10 saniye sürer.
  const addSkip = el("button", {
    type: "button",
    textContent: t("addSkip"),
    onclick: () => {
      const from = Math.min(currentPosition(), Math.max(0, track.duration - 10_000));
      addSkipRow(from, Math.min(from + 10_000, track.duration)).start.focus();
      drawRange();
    },
  });

  // Sürüklerken ve Spotify yeni yere varana dek işaret kullanıcının bıraktığı yerde kalır.
  let dragging = false;
  let target = null;
  let targetAt = 0;

  function currentPosition() {
    if (dragging) return Number(seek.value);
    const real = app.getPosition();
    if (target !== null && (Math.abs(real - target) < 1000 || Date.now() - targetAt > 2000)) target = null;
    return target ?? real;
  }

  function showPosition() {
    const ms = currentPosition();
    if (!dragging) seek.value = ms;
    position.textContent = `${formatTime(ms)} / ${formatTime(track.duration)}`;
  }

  seek.oninput = () => {
    dragging = true;
    showPosition();
  };
  // Son 2 saniyeye sarmak şarkıyı hemen bitirirdi.
  function jumpTo(ms) {
    target = Math.max(0, Math.min(ms, track.duration - 2000));
    targetAt = Date.now();
    dragging = false;
    app.seek(target);
    showPosition();
  }
  seek.onchange = () => jumpTo(Number(seek.value));

  // Seçilen yeri kaydetmeden duymak için.
  function listenFrom(ms) {
    if (ms === null || app.getTrack()?.uri !== track.uri) return;
    jumpTo(ms);
    app.play();
  }

  // Menü açıkken şarkı değişmiş olabilir, başka şarkının konumunu alma.
  function takePosition(input) {
    if (app.getTrack()?.uri !== track.uri) {
      error.textContent = t("trackChangedReopen");
      return;
    }
    input.value = formatTime(currentPosition());
    error.textContent = "";
    drawRange();
  }

  function save() {
    error.textContent = app.saveSegment(track, readTimes()) ?? "";
    if (error.textContent) return;
    remove.hidden = false;
    showSkips(app.store.getSegment(track.uri).skips); // birleşen ya da kısalan yerler görünsün
  }

  start.oninput = drawRange;
  end.oninput = drawRange;
  remove.onclick = () => {
    error.textContent = app.removeSegment(track) ?? "";
    if (error.textContent) return;
    start.value = formatTime(0);
    end.value = formatTime(track.duration);
    remove.hidden = true;
    showSkips();
  };
  showSkips(saved?.skips);

  const node = el("section", {},
    el("h2", { textContent: t("segment") }),
    el("p", {}, el("strong", { textContent: track.name }), " ", position),
    el("div", { className: "songsnip-bar" }, range, skipRanges, seek),
    el("div", { className: "songsnip-row" },
      field(t("start"), start),
      el("button", { type: "button", textContent: t("setStart"), onclick: () => takePosition(start) }),
      field(t("end"), end),
      el("button", { type: "button", textContent: t("setEnd"), onclick: () => takePosition(end) })),
    el("div", { className: "songsnip-row" },
      el("button", { type: "button", textContent: t("hearStart"), onclick: () => listenFrom(readTimes().start) }),
      el("button", {
        type: "button",
        textContent: t("hearEnd"),
        onclick: () => {
          const { end: endMs } = readTimes();
          listenFrom(endMs === null ? null : endMs - 3000);
        },
      })),
    el("h3", { textContent: t("skips") }),
    el("p", { className: "songsnip-muted", textContent: t("skipsHint") }),
    skipList,
    el("div", { className: "songsnip-row" }, addSkip),
    el("div", { className: "songsnip-row" }, field(t("whenDone"), after)),
    error,
    el("div", { className: "songsnip-row" },
      el("button", { type: "button", className: "songsnip-primary", textContent: t("save"), onclick: save }),
      remove));

  return {
    node,
    update() {
      const same = app.getTrack()?.uri === track.uri;
      seek.hidden = !same;
      if (same) showPosition();
      else position.textContent = t("trackChanged");
    },
  };
}

function buildLookSection(app, rebuild) {
  const settings = app.store.getSettings();
  const error = el("p", { className: "songsnip-error", role: "alert" });
  const change = (changes) => { error.textContent = app.changeSettings(changes) ?? ""; };

  const mode = el("select", {},
    el("option", { value: "off", textContent: t("backgroundOff") }),
    el("option", { value: "color", textContent: t("backgroundColor") }),
    el("option", { value: "cover", textContent: t("backgroundCover") }),
    el("option", { value: "image", textContent: t("backgroundImage") }));
  mode.value = settings.background;

  const color = el("input", { type: "color", value: settings.color, oninput: () => change({ color: color.value }) });
  const file = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
  const dim = el("input", { type: "range", min: MIN_DIM, max: 95, value: settings.dim });
  const blur = el("input", { type: "range", min: 0, max: 40, value: settings.blur });
  dim.oninput = () => change({ dim: Number(dim.value) });
  blur.oninput = () => change({ blur: Number(blur.value) });

  const christmas = el("input", { type: "checkbox", checked: isChristmasOn(settings) });
  const snow = el("input", { type: "checkbox", checked: settings.snow });
  const christmasField = el("label", { className: "songsnip-check" }, christmas, el("span", { textContent: t("christmas") }));
  const snowField = el("label", { className: "songsnip-check" }, snow, el("span", { textContent: t("snow") }));

  const language = el("select", {},
    el("option", { value: "auto", textContent: t("languageAuto") }),
    el("option", { value: "tr", textContent: "Türkçe" }),
    el("option", { value: "en", textContent: "English" }));
  language.value = settings.language;
  language.onchange = () => {
    change({ language: language.value });
    if (!error.textContent) rebuild();
  };

  const colorField = field(t("color"), color);
  const fileField = field(t("pickImage"), file);
  const dimField = field(t("dim"), dim);
  const blurField = field(t("blur"), blur);

  function showFields() {
    colorField.hidden = mode.value !== "color";
    fileField.hidden = mode.value !== "image";
    dimField.hidden = mode.value === "off" && !christmas.checked;
    snowField.hidden = !christmas.checked;
    blurField.hidden = !["cover", "image"].includes(mode.value);
  }

  mode.onchange = () => {
    change({ background: mode.value });
    showFields();
  };
  christmas.onchange = () => {
    change({ christmas: christmas.checked });
    showFields();
  };
  snow.onchange = () => change({ snow: snow.checked });
  file.onchange = async () => {
    if (!file.files[0]) return;
    try {
      change({ image: await shrinkImage(file.files[0]) });
    } catch {
      error.textContent = t("badImage");
    }
  };
  showFields();

  return el("section", {},
    el("h2", { textContent: t("look") }),
    el("div", { className: "songsnip-row" }, field(t("background"), mode), colorField, fileField),
    el("div", { className: "songsnip-row" }, dimField, blurField),
    el("div", { className: "songsnip-row" }, christmasField, snowField),
    el("div", { className: "songsnip-row" }, field(t("language"), language)),
    error);
}

function buildBackupSection(app, rebuild) {
  const error = el("p", { className: "songsnip-error", role: "alert" });
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });

  async function save() {
    error.textContent = "";
    if (app.store.countSegments() === 0) {
      error.textContent = t("backupEmpty");
      return;
    }
    try {
      if (await saveTextFile("songsnip-backup.json", app.store.exportBackup())) app.notify(t("backupSaved"));
    } catch {
      error.textContent = t("backupFailed");
    }
  }

  file.onchange = async () => {
    if (!file.files[0]) return;
    const text = await file.files[0].text().catch(() => "");
    file.value = ""; // aynı dosya yeniden seçilebilsin
    error.textContent = app.loadBackup(text) ?? "";
    if (!error.textContent) rebuild();
  };

  return el("section", {},
    el("h2", { textContent: t("backup") }),
    el("p", { className: "songsnip-muted", textContent: t("backupHint") }),
    el("div", { className: "songsnip-row" },
      el("button", { type: "button", textContent: t("saveBackup"), onclick: save }),
      el("button", { type: "button", textContent: t("loadBackup"), onclick: () => file.click() }),
      file),
    error);
}

export function buildMenu(app) {
  if (!document.getElementById("songsnip-menu-style")) {
    document.head.append(el("style", { id: "songsnip-menu-style", textContent: MENU_CSS }));
  }

  const segment = buildSegmentSection(app);
  const enabled = el("input", { type: "checkbox", checked: app.store.getSettings().enabled });
  enabled.onchange = () => app.changeSettings({ enabled: enabled.checked });

  const rebuild = () => node.replaceWith(buildMenu(app));
  const node = el("div", { className: "songsnip" },
    segment.node,
    el("label", { className: "songsnip-check" }, enabled, el("span", { textContent: t("enabled") })),
    buildLookSection(app, rebuild),
    buildBackupSection(app, rebuild));

  segment.update();
  // Menü kapanınca (sayfadan kalkınca) saat de dursun.
  const timer = setInterval(() => (node.isConnected ? segment.update() : clearInterval(timer)), 200);
  return node;
}
