// Gerçek Spotify olmadan denemek için Spicetify'ın küçük bir taklidi. Ses çalmaz.
(() => {
  // Dil: adresteki ?lang=en ya da ?lang=tr, yoksa tarayıcının dili.
  const locale = new URLSearchParams(location.search).get("lang") ?? navigator.language;
  const english = !locale.toLowerCase().startsWith("tr");
  document.documentElement.lang = english ? "en" : "tr";
  if (english) {
    document.title = "SongSnip demo";
    for (const node of document.querySelectorAll("[data-en]")) node.textContent = node.dataset.en;
    for (const node of document.querySelectorAll("[data-en-label]")) node.setAttribute("aria-label", node.dataset.enLabel);
  }

  const cover = (a, b) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><rect width='600' height='600' fill='${a}'/><circle cx='420' cy='200' r='230' fill='${b}'/></svg>`,
    ).replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;

  const tracks = [
    { uri: "demo:track:1", name: "Sabah Vapuru", artist: "Örnek Grup", duration: 60_000, cover: cover("#14532d", "#fbbf24") },
    { uri: "demo:track:2", name: "Uzun Giriş", artist: "Deneme Üçlüsü", duration: 45_000, cover: cover("#1e3a8a", "#fb7185") },
    { uri: "demo:track:3", name: "Gece Otobüsü", artist: "Örnek Grup", duration: 50_000, cover: cover("#3b0764", "#22d3ee") },
  ];

  const listeners = {};
  let index = 0;
  let paused = true;
  let base = 0;
  let since = Date.now();

  const progress = () => Math.min(tracks[index].duration, paused ? base : base + Date.now() - since);
  const emit = (type, data) => (listeners[type] ?? []).forEach((callback) => callback(Object.assign(new Event(type), { data })));

  function moveTo(position) {
    base = position;
    since = Date.now();
  }

  function setTrack(next) {
    index = (next + tracks.length) % tracks.length;
    moveTo(0);
    const { uri, name, cover: image } = tracks[index];
    Player.data = { item: { uri, name, metadata: { image_xlarge_url: image } }, isPaused: paused };
    render();
    emit("songchange", Player.data);
  }

  function setPaused(value) {
    base = progress();
    since = Date.now();
    paused = value;
    Player.data = { ...Player.data, isPaused: paused };
    render();
    emit("onplaypause", Player.data);
  }

  const Player = {
    data: null,
    getProgress: progress,
    getDuration: () => tracks[index].duration,
    // Gerçeğindeki gibi: 0-1 arası yüzde, üstü milisaniyedir.
    seek: (p) => {
      moveTo(p <= 1 ? p * tracks[index].duration : p);
      renderTime();
    },
    next: () => setTrack(index + 1),
    // Gerçeğindeki gibi: şarkı 3 saniyeyi geçtiyse başa alır, geçmediyse önceki şarkıyı açar.
    back: () => (progress() > 3000 ? Player.seek(0) : setTrack(index - 1)),
    isPlaying: () => !paused,
    play: () => setPaused(false),
    addEventListener: (type, callback) => (listeners[type] ??= []).push(callback),
  };

  class Button {
    constructor(label, icon, onClick) {
      this.element = Object.assign(document.createElement("button"), { title: label, innerHTML: icon });
      this.element.setAttribute("aria-label", label);
      this.element.className = "icon-button";
      this.element.onclick = () => onClick(this);
      document.querySelector("#extension-slot").prepend(this.element);
    }
    set label(text) {
      this.element.title = text;
      this.element.setAttribute("aria-label", text);
    }
    set active(value) {
      this.element.classList.toggle("active", value);
    }
  }

  const dialog = document.querySelector("dialog");
  const PopupModal = {
    display({ title, content }) {
      dialog.querySelector("h1").textContent = title;
      dialog.querySelector("main").replaceChildren(content);
      dialog.showModal();
    },
    hide: () => dialog.close(),
  };
  dialog.addEventListener("close", () => dialog.querySelector("main").replaceChildren());
  dialog.querySelector("#close").onclick = () => dialog.close();

  const toast = document.querySelector("#toast");
  function showNotification(message) {
    toast.textContent = message;
    clearTimeout(showNotification.timer);
    showNotification.timer = setTimeout(() => { toast.textContent = ""; }, 2500);
  }

  const time = (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
  const seekBar = document.querySelector("#seek");

  function render() {
    document.querySelector("#title").textContent = tracks[index].name;
    document.querySelector("#artist").textContent = tracks[index].artist;
    document.querySelector("#cover").src = tracks[index].cover;
    document.querySelector("#play").textContent = paused ? (english ? "Play" : "Çal") : (english ? "Pause" : "Duraklat");
    document.querySelectorAll("#tracks button").forEach((row, i) => row.setAttribute("aria-current", String(i === index)));
    renderTime();
  }

  function renderTime() {
    seekBar.max = tracks[index].duration;
    seekBar.value = progress();
    document.querySelector("#fill").style.width = `${(progress() / tracks[index].duration) * 100}%`;
    document.querySelector("#time").textContent = `${time(progress())} / ${time(tracks[index].duration)}`;
  }

  tracks.forEach((track, i) => {
    const row = Object.assign(document.createElement("button"), { textContent: `${track.name} · ${track.artist} · ${time(track.duration)}` });
    row.onclick = () => { setTrack(i); if (paused) setPaused(false); };
    document.querySelector("#tracks").append(row);
  });
  document.querySelector("#play").onclick = () => setPaused(!paused);
  document.querySelector("#previous").onclick = () => Player.back();
  document.querySelector("#next").onclick = () => Player.next();
  seekBar.oninput = () => Player.seek(Math.max(2, Number(seekBar.value)));

  setInterval(() => {
    if (paused) return;
    if (progress() >= tracks[index].duration) Player.next();
    renderTime();
    emit("onprogress", progress());
  }, 100);

  setTrack(0);
  globalThis.Spicetify = {
    Player,
    Playbar: { Button },
    PopupModal,
    showNotification,
    Locale: { _locale: locale },
    LocalStorage: {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
    },
  };
})();
