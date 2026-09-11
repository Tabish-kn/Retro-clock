/**
 * Main Application Orchestrator for Retro Clock
 */
import { state } from './state.js';
import { audioSystem } from './audio.js';
import { RetroClockEngine } from './clock.js';
import { WorldClockManager } from './world-clock.js';
import { AlarmManager } from './alarm.js';
import { StopwatchManager } from './stopwatch.js';
import { TimerManager } from './timer.js';
import { PomodoroManager } from './pomodoro.js';
import { RetroEffectsManager } from './effects.js';
import { ScreensaverManager } from './screensaver.js';
import { UIManager } from './ui.js';

class RetroClockApp {
  constructor() {
    this.state = state;
    this.audio = audioSystem;
    this.clock = null;
    this.worldClock = null;
    this.alarm = null;
    this.stopwatch = null;
    this.timer = null;
    this.pomodoro = null;
    this.effects = null;
    this.screensaver = null;
    this.ui = null;
  }

  init() {
    // 1. Initialize Visual Effects & Themes First
    this.effects = new RetroEffectsManager();

    // 2. Initialize Core Clock Engine
    this.clock = new RetroClockEngine();

    // 3. Initialize Utility Modules
    this.worldClock = new WorldClockManager();
    this.alarm = new AlarmManager();
    this.stopwatch = new StopwatchManager();
    this.timer = new TimerManager();
    this.pomodoro = new PomodoroManager();

    // 4. Initialize Screensaver & Wake Lock
    this.screensaver = new ScreensaverManager();

    // 5. Initialize UI Coordinator
    this.ui = new UIManager(this);

    // 6. Register PWA Service Worker
    this.registerServiceWorker();

    console.log('⏰ Retro Clock v2.0 initialized successfully.');
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
          .then((reg) => {
            console.log('ServiceWorker registered with scope:', reg.scope);
          })
          .catch((err) => {
            console.info('ServiceWorker registration skipped/failed:', err);
          });
      });
    }
  }
}

// Bootstrap on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  window.retroApp = new RetroClockApp();
  window.retroApp.init();
});