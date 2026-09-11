/**
 * Countdown Timer Manager with multiple visual styles and audio alert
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

    this.startBtn = document.getElementById('timer-start-btn');
    this.resetBtn = document.getElementById('timer-reset-btn');
    this.presetButtons = document.querySelectorAll('.timer-preset-btn');
    this.quickAdjustButtons = document.querySelectorAll('.timer-adjust-btn');

    this.totalDurationMs = 5 * 60 * 1000; // default 5 mins
    this.remainingMs = this.totalDurationMs;
    this.endTime = 0;
    this.timerId = null;
    this.isRunning = false;

    // Circumference of SVG circle (r = 88 => 2 * pi * 88 ~= 552.92)
    this.circleCircumference = 552.92;

    this.init();
  }

  init() {
    this.bindEvents();
    this.updateDisplay(this.remainingMs);
  }

  bindEvents() {
    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => this.toggleStart());
    }
    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => this.reset());
    }

    // Quick presets
    this.presetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.dataset.mins, 10);
        if (!isNaN(mins)) {
          this.setDuration(mins * 60 * 1000);
        }
      });
    });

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

    // Trigger visual celebration/alarm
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

    if (this.displayHours) this.displayHours.textContent = String(hours).padStart(2, '0');
    if (this.displayMinutes) this.displayMinutes.textContent = String(minutes).padStart(2, '0');
    if (this.displaySeconds) this.displaySeconds.textContent = String(seconds).padStart(2, '0');

    // Progress calculations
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
