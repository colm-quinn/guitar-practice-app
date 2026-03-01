# 🎸 Guitar Practice App

Colm's personal guitar practice app — built with React + Electron.

## Quick start

```bash
# 1. Install dependencies (one-time)
npm install

# 2. Run as a desktop app
npm run electron:dev

# 3. Or run in your browser only
npm run dev
```

Then open http://localhost:5173 if using the browser mode.

## Build a distributable binary

```bash
# macOS (.dmg — works on both Intel and Apple Silicon)
npm run electron:build:mac

# Windows (.exe installer)
npm run electron:build:win

# Linux (.AppImage)
npm run electron:build:linux
```

The packaged app will appear in `dist-electron/`.

## Notes

- External links (JustinGuitar, YouTube) open in your default browser automatically.
- Audio (metronome, drum patterns, sample tracks) uses the Web Audio API — no internet needed.
- The app works fully offline once installed.
