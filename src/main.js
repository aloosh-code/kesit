// Giriş noktası: kesme mantığını, depoyu ve menüyü Spicetify'a bağlar.
import { applyBackground, coverUrl } from "./background.js";
import { applyChristmas, updateLights } from "./christmas.js";
import { pickLanguage, setLanguage, t } from "./i18n.js";
import { showMarker } from "./marker.js";
import { followPlayback, playedRange, resumePlayback, seekingTo, startPlayback, step, validateSegment } from "./segment.js";
import { createStore } from "./store.js";
import { buildMenu } from "./ui.js";

const ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 2.5H2v11h2M12 2.5h2v11h-2M5 8h6"/></svg>';

function start() {
  const { Player } = Spicetify;
  const store = createStore(Spicetify.LocalStorage);
  let playback = startPlayback(Date.now());

  function getTrack() {
    const item = Player.data?.item;
    const duration = Player.getDuration();
    if (!item?.uri || !(duration > 0)) return null;
    return { uri: item.uri, name: item.name || item.metadata?.title || t("unnamedTrack"), duration };
  }

  function applyLanguage() {
    setLanguage(pickLanguage(store.getSettings().language, Spicetify.Locale?._locale || navigator.language));
  }

  function refresh() {
    const track = getTrack();
    applyLanguage();
    if (button.label !== t("title")) button.label = t("title");
    button.active = Boolean(track && store.getSegment(track.uri));
    applyBackground(store.getSettings(), coverUrl(Player.data?.item));
    applyChristmas(store.getSettings());
    drawMarker();
  }

  function drawMarker() {
    const track = getTrack();
    const segment = track && store.getSettings().enabled ? store.getSegment(track.uri) : null;
    showMarker(segment, track?.duration);
    updateLights(segment, track?.duration, Player.getProgress());
  }

  // Spotify çubukları yeniden oluşturursa eklediğimiz parçalar silinir, geri koy.
  function restorePlaybar() {
    if (!button.element.isConnected) {
      document.querySelector(".main-nowPlayingBar-extraControls")?.prepend(button.element);
    }
    applyChristmas(store.getSettings());
    drawMarker();
  }

  const app = {
    store,
    getTrack,
    getPosition: () => Player.getProgress(),
    // seek(1) "%100" demek olduğu için çok küçük değerleri sıfıra çek.
    seek(ms) {
      const target = ms <= 1 ? 0 : Math.round(ms);
      playback = seekingTo(target, Date.now());
      Player.seek(target);
    },
    play: () => {
      if (!Player.isPlaying()) Player.play();
    },

    // Aşağıdakiler hata metni döndürür, sorun yoksa null.
    saveSegment(track, input) {
      const result = validateSegment(input, track.duration);
      if (!result.ok) return t(result.error);
      if (!store.setSegment(track.uri, result.segment)) return t("storageFull");

      if (getTrack()?.uri === track.uri) {
        const position = Player.getProgress();
        const range = playedRange(result.segment);
        const outside = position < range.start || position >= range.end;
        if (outside && store.getSettings().enabled) app.seek(range.start);
        else playback = followPlayback(position, Date.now());
      }
      refresh();
      Spicetify.showNotification(t("saved"));
      return null;
    },
    removeSegment(track) {
      if (!store.removeSegment(track.uri)) return t("storageFull");
      refresh();
      return null;
    },
    loadBackup(text) {
      const result = store.importBackup(text);
      if (result.error) return t(result.error);
      refresh();
      Spicetify.showNotification(t("backupLoaded").replace("{count}", result.count));
      return null;
    },
    notify: (text) => Spicetify.showNotification(text),
    changeSettings(changes) {
      if (!store.updateSettings(changes)) return t("storageFull");
      refresh();
      return null;
    },
  };

  applyLanguage();
  const button = new Spicetify.Playbar.Button(t("title"), ICON, () => {
    Spicetify.PopupModal.display({ title: t("title"), content: buildMenu(app), isLarge: true });
  });

  setInterval(restorePlaybar, 1000);

  Player.addEventListener("songchange", () => {
    playback = startPlayback(Date.now());
    refresh();
  });

  // Duraklatılınca ilerleme bildirimi kesilir, dönüşte durumu tazele.
  Player.addEventListener("onplaypause", () => {
    playback = resumePlayback(playback, Player.getProgress(), Date.now());
  });

  Player.addEventListener("onprogress", (event) => {
    const track = getTrack();
    if (!track) return;

    const segment = store.getSettings().enabled ? store.getSegment(track.uri) : null;
    const result = step(playback, { segment, position: event.data, duration: track.duration, now: Date.now() });
    playback = result.state;
    if (result.command?.type === "seek") Player.seek(result.command.to);
    if (result.command?.type === "next") Player.next();
    if (result.command?.type === "back") Player.back();
  });

  refresh();
}

// Spotify açılırken Spicetify parçaları sırayla yüklenir, hepsi hazır olana dek bekle.
(function waitForSpicetify() {
  const s = globalThis.Spicetify;
  const ready = s?.Player?.data && s.LocalStorage && s.Playbar?.Button && s.PopupModal && s.showNotification;
  if (ready && document.body) start();
  else setTimeout(waitForSpicetify, 200);
})();
