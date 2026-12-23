# SongSnip

[Türkçe](README.md) | **English**

A [Spicetify](https://spicetify.app) extension for the Spotify desktop app. Play only the part of a song you want, and change the background.

**[Live demo](https://aloosh-code.github.io/songsnip/demo/?lang=en)**: try it in your browser with a fake player, no Spotify needed.

> **Tested with:** Windows 11, Spotify 1.3.14, Spicetify 2.46.7.

## Features

- **Sections:** Drag the white handle or type a time to choose a start and an end. The section applies every time that song plays.
- **Parts to skip:** Choose parts inside the section you don't want to hear, like a long talking bit. They show in red on the progress bar.
- **When the section ends:** Play the next song, or go back and repeat the section.
- **Background:** A solid color, the cover of the current song, or your own picture, with adjustable darkness and blur.
- **Christmas theme:** A snowy forest, a hat on your profile picture, and lights on the playback bar. The lights turn on as the song plays and stay off for the parts you cut or skip. If you never touch the setting, it turns on only in December.
- **Preview:** Hear the start and the last 3 seconds of a section before you save it.
- **Two languages:** Turkish and English. It follows Spotify's language, or you can choose one in the menu.
- **Backup:** Save your sections to a file and load them on another computer.
- **Local:** Your sections and settings stay on your computer.

## Install

### From the Marketplace

Open the Spicetify **Marketplace** in Spotify, search for **SongSnip** and press **Install**.

### By hand

1. [Install Spicetify](https://spicetify.app/docs/getting-started).
2. Copy `dist/songsnip.js` to the `%APPDATA%\spicetify\Extensions` folder.
3. Run these commands:

```powershell
spicetify config extensions songsnip.js
spicetify backup apply
```

To remove it, run `spicetify config extensions songsnip.js-` and then `spicetify apply`. `spicetify restore` puts Spotify back to its original state.

Spicetify modifies the Spotify app. Spotify's terms may not allow this, so use it at your own risk.

### Moving from Kesit

This extension used to be called Kesit. Turn the old one off first with `spicetify config extensions kesit.js-`, then install SongSnip. Don't keep both on. Your saved sections and old backups keep working.

## How it works

| File | What it does |
|---|---|
| `src/segment.js` | Looks at the position and decides: seek, next, back or wait |
| `src/store.js` | Saves sections and settings, backs up sections, and drops damaged data |
| `src/background.js` | Turns the settings into background CSS |
| `src/christmas.js` | Christmas theme |
| `src/scene.js` | Draws the forest for the Christmas theme |
| `src/marker.js` | Shows the section and skipped parts on Spotify's progress bar |
| `src/i18n.js` | Turkish and English text |
| `src/ui.js` | Menu |
| `src/main.js` | Connects the parts to Spicetify |

The decision logic is a state machine that knows nothing about Spotify, so it can be tested without opening the app. Some cases it handles:

- **Manual seeking:** If you seek outside the section or into a skipped part yourself, the extension stays out of the way. It can tell because the position moved further than the time that passed.
- **Previous button:** Pressing it mid-song starts the section, not the part you cut. Pressing it twice in a row goes to the previous song. The extension detects this when the position jumps back to the first second, so seeking there yourself also takes you to the section.
- **Stale position:** Right after a song change, the first update can still carry the previous song's position. It doesn't cause a wrong seek.
- **Repeat one:** Spicetify sends no "song changed" event in this mode. The extension watches for the position jumping from the end back to the start.
- **Disappearing button:** Spotify can rebuild the playback bar and drop the extension's button. The extension notices and puts it back.

## Development

You need Node.js 20 or newer and no other packages.

```powershell
npm test
npm run build
```

`demo/index.html` runs the extension with a fake player, so you don't need Spotify. Code comments are in Turkish.

## License

[MIT](LICENSE). This project is not affiliated with Spotify.
