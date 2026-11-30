/**
 * Screensaver & Screen Wake Lock Manager
 */
import { state } from './state.js';

export class ScreensaverManager {
  constructor() {
    this.screensaverEl = document.getElementById('screensaver-overlay');
    this.clockEl = null;
    this.timeEl = null;
    this.dateEl = null;
    this.isScreensaverActive = false;
    this.idleTimer = null;
    this.clockInterval = null;
    this.wakeLockSentinel = null;

    this.init();
  }

  init() {
    this.ensureScreensaverContent();
    this.resetIdleTimer();
    this.bindEvents();
    this.syncWakeLock();
  }

  ensureScreensaverContent() {
    if (!this.screensaverEl) return;
    if (!this.screensaverEl.querySelector('.screensaver-clock')) {
      this.screensaverEl.innerHTML = `
        <div class="screensaver-clock">
          <div class="screensaver-clock__time" id="screensaver-clock-time">--:--</div>
          <div class="screensaver-clock__date" id="screensaver-clock-date">---</div>
          <div class="screensaver-clock__hint">Move mouse or press any key to wake</div>
        </div>
      `;
    }
    this.clockEl = this.screensaverEl.querySelector('.screensaver-clock');
    this.timeEl = document.getElementById('screensaver-clock-time');
    this.dateEl = document.getElementById('screensaver-clock-date');
  }

  updateScreensaverClock() {
    if (!this.isScreensaverActive) return;
    const now = new Date();
    const is12Hour = state.get('is12Hour');
    let h = now.getHours();
    let suffix = '';
    if (is12Hour) {
      suffix = h >= 12 ? ' PM' : ' AM';
      h = h % 12 || 12;
    }
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = state.get('showSeconds') ? `:${String(now.getSeconds()).padStart(2, '0')}` : '';
    if (this.timeEl) {
      this.timeEl.textContent = `${String(h).padStart(2, '0')}:${m}${s}${suffix}`;
    }
    if (this.dateEl) {
      this.dateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      });
    }
    // Subtle burn-in protection drift every minute
    if (this.clockEl && now.getSeconds() === 0) {
      const dx = Math.round((Math.random() - 0.5) * 24);
      const dy = Math.round((Math.random() - 0.5) * 24);
      this.clockEl.style.transform = `translate(${dx}px, ${dy}px)`;
    }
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
    this.updateScreensaverClock();
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.clockInterval = setInterval(() => this.updateScreensaverClock(), 1000);
  }

  deactivateScreensaver() {
    this.isScreensaverActive = false;
    document.body.classList.remove('screensaver-active');
    if (this.screensaverEl) {
      this.screensaverEl.classList.remove('active');
    }
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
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
