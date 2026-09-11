# ⏰ Retro Clock — Classic Analog Clock & Time Tools Suite

A premier, feature-packed **Retro Analog + Digital Clock & Time Utility Suite** built with pure **HTML5**, **CSS3 (Vanilla & SCSS)**, and **JavaScript (ES6 Modules)**.

Preserves the distinctive tactile aesthetic of a physical retro desk clock (horizontal pill body, warm off-white face, dark charcoal bevels, layered 3D extrusion, and red clock hands) while adding a comprehensive suite of world clocks, alarms, precision stopwatch, countdown timer, and Pomodoro focus utility.

---

## ✨ Features

### 🕒 1. Core Clock Engine
- **Accurate Analog Dial**: Continuous smooth second-hand sweep or discrete mechanical ticking step, fractional hour and minute hand positioning.
- **Configurable Face Styles**: Minimal, Classic, Retro, Modern, Roman Numerals (`I`–`XII`), Arabic Numerals (`1`–`12`), Minute Ticks, and Quarter markers (`12/3/6/9`).
- **Digital Display**: 12-hour (with AM/PM) or 24-hour mode, show/hide seconds, leading zero toggle.
- **Date & Calendar**: Multiple date formats (`Sep 11, 2026`, `11 Sep 2026`, `09/11/2026`, `YYYY-MM-DD`), full/short weekday.
- **Timezone Support**: Local system time, UTC, or searchable IANA timezones with live DST calculation.

### 🎨 2. Themes & 3D Case Styles
- **10 Built-in Retro Themes**:
  - *Classic Cream* (Original iconic Braun/Dieter Rams warm off-white)
  - *Midnight* (Deep obsidian with teal phosphor)
  - *Orange Retro* (1970s warm amber)
  - *Green Terminal* (CRT phosphor green)
  - *Blue Vintage* (Late-century cobalt blue)
  - *Red Alert* (Industrial warning console)
  - *Monochrome* (High-contrast Swiss minimalist)
  - *Warm Beige* (Scandinavian warm sand)
  - *Cyber Retro* (Synthwave 80s dusk)
  - *Sunset* (Golden hour warm tones)
- **Full Custom Theme Engine**: Customize background, case, face, primary/secondary text, border, hour/minute/second hands, and accents.
- **6 Physical Case Styles**: Classic Plastic (layered extrusion), Brushed Metal, Cream Bakelite, Dark Retro Studio, Glass Neumorphic, and Minimal Flat.
- **Retro Screen FX**: CRT screen curvature, scanlines, phosphor glow, and vignette overlays.

### 🌍 3. World Clock
- Add, search, favorite, rename, and remove global cities.
- Automatic day/night indicator with sun/moon icons and accessible text.
- Synchronized mini analog dials + digital readouts + hour offset relative to local time.

### ⏰ 4. Multi-Alarm Manager
- Create multiple alarms with custom labels and recurrence (Every day, Weekdays, Weekends, Custom days).
- Snooze (5m) and Stop controls.
- Web Audio API synthesized retro alarm beeps (no external audio downloads required).
- Next alarm countdown badge.

### ⏱️ 5. High-Precision Stopwatch
- Sub-millisecond timing using `performance.now()`.
- Lap recorder with split time, total time, and fastest/slowest lap highlighting.

### ⏳ 6. Countdown Timer & 🎯 Pomodoro
- **Timer**: Circular SVG progress ring, linear bar, quick presets (1m, 5m, 10m, 15m, 25m, 30m, 45m, 60m), and finish alarm chime.
- **Pomodoro Focus**: Work / Short Break / Long Break cycle manager with streak counter, auto-start options, and Zen acoustic bell.

### ⚙️ 7. Settings, Sharing & PWA
- **Searchable Settings Drawer**: Instant search across all configuration options.
- **JSON Import / Export & Reset**: Backup and restore configuration files safely.
- **Shareable URLs**: Share your theme and clock setup via URL query params (`?theme=midnight&case=brushed-metal`).
- **Screen Wake Lock**: Keep screen awake on supported devices.
- **Inactivity Screensaver**: Configurable ambient idle screensaver.
- **Progressive Web App (PWA)**: Works 100% offline via Service Worker (`sw.js`).

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| --- | --- |
| <kbd>C</kbd> | Switch to Clock view |
| <kbd>W</kbd> | Switch to World Clock view |
| <kbd>A</kbd> | Switch to Alarm view |
| <kbd>S</kbd> | Switch to Stopwatch view |
| <kbd>T</kbd> | Switch to Countdown Timer view |
| <kbd>P</kbd> | Switch to Pomodoro Focus view |
| <kbd>Space</kbd> | Start / Pause active timer or stopwatch |
| <kbd>F</kbd> | Toggle Fullscreen Mode |
| <kbd>D</kbd> | Toggle Midnight / Light Theme |
| <kbd>Esc</kbd> | Close drawer/modals or exit fullscreen |
| <kbd>?</kbd> | Open Shortcuts Help Dialog |

---

## 📂 Project Structure

```text
RETRO-CLOCK
│
├── assets
│   ├── css
│   │   └── styles.css          # Main design token & responsive CSS system
│   ├── js
│   │   ├── main.js             # Application orchestrator
│   │   ├── state.js            # Reactive state & LocalStorage manager
│   │   ├── audio.js            # Web Audio API sound synthesizer
│   │   ├── clock.js            # Core analog & digital clock engine
│   │   ├── world-clock.js      # World clock & IANA timezone manager
│   │   ├── alarm.js            # Alarm manager & recurrence scheduler
│   │   ├── stopwatch.js        # High-precision stopwatch
│   │   ├── timer.js            # Countdown timer with SVG progress
│   │   ├── pomodoro.js         # Pomodoro focus timer
│   │   ├── effects.js          # Retro CRT, scanlines & theme effects
│   │   ├── screensaver.js      # Idle screensaver & Wake Lock manager
│   │   └── ui.js               # Navigation, drawer, modals & shortcuts
│   ├── scss                    # SCSS source files
│   └── icons                   # PWA & vector icons
│
├── favicon.svg                 # Vector app icon
├── manifest.json               # Web App Manifest
├── sw.js                       # Service Worker for offline PWA
├── index.html                  # Accessible semantic HTML5 shell
├── LICENSE                     # MIT License
└── README.md
```

---

## 🚀 How to Run

- Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).
- Or use **VS Code Live Server** / `npx serve` for local development.

```bash
# Optional local static server:
npx serve .
```

---

## 🔒 Privacy & Security

- **No Tracking**: No cookies, analytics, or third-party tracking scripts.
- **Client-Side Only**: All data and preferences are stored locally in your browser via `localStorage`.

---

## 📄 License

This project is licensed under the MIT License.