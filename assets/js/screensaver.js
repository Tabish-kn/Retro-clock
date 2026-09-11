/**
 * Screensaver & Screen Wake Lock Manager
 */
import { state } from './state.js';

export class ScreensaverManager {
  constructor() {
    this.screensaverEl = document.getElementById('screensaver-overlay');
    this.isScreensaverActive = false;
    this.idleTimer = null;
    this.wakeLockSentinel = null;

    this.init();
  }

  init() {
    this.resetIdleTimer();
    this.bindEvents();
    this.syncWakeLock();
  }

  bindEvents() {
    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach(evt => {
      window.addEventListener(evt, () => this.handleUserActivity(), { passive: true });
    });

    state.on('screensaverTimeout', () => this.resetIdleTimer());
    state.on('keepAwake', () => this.syncWakeLock());

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.get('keepAwake')) {
        this.requestWakeLock();
      }
    });
  }

  handleUserActivity() {
    if (this.isScreensaverActive) {
      this.deactivateScreensaver();
    }
    this.resetIdleTimer();
  }

  resetIdleTimer() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    const timeoutSec = state.get('screensaverTimeout');
    if (timeoutSec > 0 && !this.isScreensaverActive) {
      this.idleTimer = setTimeout(() => {
        this.activateScreensaver();
      }, timeoutSec * 1000);
    }
  }

  activateScreensaver() {
    this.isScreensaverActive = true;
    document.body.classList.add('screensaver-active');
    if (this.screensaverEl) {
      this.screensaverEl.classList.add('active');
    }
  }

  deactivateScreensaver() {
    this.isScreensaverActive = false;
    document.body.classList.remove('screensaver-active');
    if (this.screensaverEl) {
      this.screensaverEl.classList.remove('active');
    }
  }

  async syncWakeLock() {
    const keepAwake = state.get('keepAwake');
    if (keepAwake) {
      await this.requestWakeLock();
    } else {
      this.releaseWakeLock();
    }
  }

  async requestWakeLock() {
    if ('wakeLock' in navigator) {
      try {
        this.wakeLockSentinel = await navigator.wakeLock.request('screen');
        this.wakeLockSentinel.addEventListener('release', () => {
          this.wakeLockSentinel = null;
        });
      } catch (err) {
        console.warn('Wake Lock request failed or was rejected', err);
      }
    }
  }

  releaseWakeLock() {
    if (this.wakeLockSentinel) {
      this.wakeLockSentinel.release().catch(() => {});
      this.wakeLockSentinel = null;
    }
  }
}
