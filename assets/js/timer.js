/**
 * Countdown Timer Manager with Custom Presets, Visual Styles & Audio Alert
 */
import { state } from './state.js';
import { audioSystem } from './audio.js';

export class TimerManager {
  constructor() {
    this.hoursInput = document.getElementById('timer-hours');
    this.minutesInput = document.getElementById('timer-minutes');
    this.secondsInput = document.getElementById('timer-seconds');
    
    this.displayHours = document.getElementById('timer-display-hours');
    this.displayMinutes = document.getElementById('timer-display-minutes');
    this.displaySeconds = document.getElementById('timer-display-seconds');
    this.progressRing = document.getElementById('timer-progress-circle');
    this.progressBar = document.getElementById('timer-progress-bar');
    this.presetsContainer = document.getElementById('timer-presets-container');

    this.startBtn = document.getElementById('timer-start-btn');
    this.resetBtn = document.getElementById('timer-reset-btn');
    this.savePresetBtn = document.getElementById('timer-save-preset-btn');
    this.quickAdjustButtons = document.querySelectorAll('.timer-adjust-btn');

    this.totalDurationMs = 5 * 60 * 1000;
    this.remainingMs = this.totalDurationMs;
    this.endTime = 0;
    this.timerId = null;
    this.isRunning = false;

    this.circleCircumference = 552.92;

    this.init();
  }

  init() {
    this.renderPresets();
    this.bindEvents();
    this.updateDisplay(this.remainingMs);
  }

  renderPresets() {
    if (!this.presetsContainer) return;
    this.presetsContainer.innerHTML = '';

    const presets = state.timerPresets || [];
    presets.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'timer-preset-btn';
      btn.textContent = p.name;
      btn.dataset.mins = p.mins;
      btn.addEventListener('click', () => {
        this.setDuration(p.mins * 60 * 1000);
      });
      this.presetsContainer.appendChild(btn);
    });
  }

  bindEvents() {
    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => this.toggleStart());
    }
    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => this.reset());
    }
    if (this.savePresetBtn) {
      this.savePresetBtn.addEventListener('click', () => {
        const mins = Math.round(this.remainingMs / 60000);
        if (mins > 0) {
          const name = prompt('Preset name:', `${mins} min`);
          if (name) {
            state.addTimerPreset(name, mins);
            this.renderPresets();
            if (window.showToast) window.showToast(`Saved preset "${name}"`);
          }
        }
      });
    }

    state.on('timerPresets', () => this.renderPresets());

    // Quick adjustments (+1m, +5m, -1m, etc.)
    this.quickAdjustButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const deltaSec = parseInt(btn.dataset.seconds, 10);
        if (!isNaN(deltaSec)) {
          this.adjustTime(deltaSec * 1000);
        }
      });
    });

    // Direct input adjustments
    const onInputChange = () => {
      const h = parseInt(this.hoursInput?.value || 0, 10);
      const m = parseInt(this.minutesInput?.value || 0, 10);
      const s = parseInt(this.secondsInput?.value || 0, 10);
      const total = (h * 3600 + m * 60 + s) * 1000;
      if (total > 0) {
        this.setDuration(total);
      }
    };

    [this.hoursInput, this.minutesInput, this.secondsInput].forEach(inp => {
      if (inp) inp.addEventListener('change', onInputChange);
    });

    // Page Visibility API
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.isRunning) {
        const now = performance.now();
        this.remainingMs = Math.max(0, this.endTime - now);
        this.updateDisplay(this.remainingMs);
        if (this.remainingMs <= 0) {
          this.complete();
        }
      }
    });
  }

  setDuration(ms) {
    if (this.isRunning) this.pause();
    this.totalDurationMs = ms;
    this.remainingMs = ms;
    this.syncInputs(ms);
    this.updateDisplay(ms);
  }

  adjustTime(deltaMs) {
    this.remainingMs = Math.max(0, this.remainingMs + deltaMs);
    if (!this.isRunning) {
      this.totalDurationMs = this.remainingMs;
      this.syncInputs(this.remainingMs);
    } else {
      this.endTime += deltaMs;
    }
    this.updateDisplay(this.remainingMs);
  }

  syncInputs(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    if (this.hoursInput) this.hoursInput.value = h;
    if (this.minutesInput) this.minutesInput.value = m;
    if (this.secondsInput) this.secondsInput.value = s;
  }

  toggleStart() {
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
  }

  start() {
    if (this.remainingMs <= 0) {
      const h = parseInt(this.hoursInput?.value || 0, 10);
      const m = parseInt(this.minutesInput?.value || 0, 10);
      const s = parseInt(this.secondsInput?.value || 0, 10);
      const total = (h * 3600 + m * 60 + s) * 1000;
      if (total <= 0) return;
      this.setDuration(total);
    }

    this.isRunning = true;
    this.endTime = performance.now() + this.remainingMs;

    if (this.startBtn) {
      this.startBtn.textContent = 'Pause';
      this.startBtn.classList.add('btn--pause');
    }

    const tick = () => {
      if (!this.isRunning) return;
      const now = performance.now();
      this.remainingMs = Math.max(0, this.endTime - now);
      this.updateDisplay(this.remainingMs);

      if (this.remainingMs <= 0) {
        this.complete();
      } else {
        this.timerId = requestAnimationFrame(tick);
      }
    };
    this.timerId = requestAnimationFrame(tick);
  }

  pause() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.timerId) {
      cancelAnimationFrame(this.timerId);
      this.timerId = null;
    }
    if (this.startBtn) {
      this.startBtn.textContent = 'Resume';
      this.startBtn.classList.remove('btn--pause');
    }
  }

  reset() {
    this.pause();
    this.remainingMs = this.totalDurationMs;
    this.updateDisplay(this.remainingMs);

    if (this.startBtn) {
      this.startBtn.textContent = 'Start';
      this.startBtn.classList.remove('btn--pause');
    }
  }

  complete() {
    this.pause();
    this.remainingMs = 0;
    this.updateDisplay(0);

    audioSystem.playTimerComplete();

    const container = document.getElementById('timer-container');
    if (container) {
      container.classList.add('timer-complete-pulse');
      setTimeout(() => container.classList.remove('timer-complete-pulse'), 4000);
    }

    if (window.showToast) {
      window.showToast('⏰ Countdown Timer Finished!');
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('⏰ Retro Timer Complete', {
          body: 'Your countdown timer has finished!',
          icon: 'favicon.svg'
        });
      } catch (e) {}
    }
  }

  updateDisplay(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (this.displayHours) {
      this.displayHours.textContent = hours > 0 ? `${String(hours).padStart(2, '0')}:` : '';
      this.displayHours.style.display = hours > 0 ? 'inline' : 'none';
    }
    if (this.displayMinutes) this.displayMinutes.textContent = String(minutes).padStart(2, '0');
    if (this.displaySeconds) this.displaySeconds.textContent = String(seconds).padStart(2, '0');

    const ratio = this.totalDurationMs > 0 ? (this.remainingMs / this.totalDurationMs) : 0;

    if (this.progressRing) {
      const offset = this.circleCircumference * (1 - ratio);
      this.progressRing.style.strokeDashoffset = offset;
    }

    if (this.progressBar) {
      this.progressBar.style.width = `${ratio * 100}%`;
    }
  }
}
