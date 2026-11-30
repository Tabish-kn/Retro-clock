/**
 * Pomodoro Focus Timer Manager with Local Productivity History & Timer Chaining
 */
import { state } from './state.js';
import { audioSystem } from './audio.js';

export class PomodoroManager {
  constructor() {
    this.phaseBadge = document.getElementById('pomodoro-phase-badge');
    this.sessionCounter = document.getElementById('pomodoro-session-counter');
    this.displayMinutes = document.getElementById('pomodoro-display-minutes');
    this.displaySeconds = document.getElementById('pomodoro-display-seconds');
    this.progressRing = document.getElementById('pomodoro-progress-circle');

    this.startBtn = document.getElementById('pomodoro-start-btn');
    this.skipBtn = document.getElementById('pomodoro-skip-btn');
    this.resetBtn = document.getElementById('pomodoro-reset-btn');
    this.presetButtons = document.querySelectorAll('.pomodoro-preset-btn');
    this.taskInput = document.getElementById('pomodoro-task-input');
    this.historyList = document.getElementById('pomodoro-history-list');
    
    // Stats elements
    this.statTotalSessions = document.getElementById('pomo-stat-total-sessions');
    this.statTotalMinutes = document.getElementById('pomo-stat-total-minutes');
    this.statTodaySessions = document.getElementById('pomo-stat-today-sessions');

    this.phases = {
      FOCUS: 'Focus',
      SHORT_BREAK: 'Short Break',
      LONG_BREAK: 'Long Break'
    };

    this.currentPhase = this.phases.FOCUS;
    this.completedSessions = 0;
    this.totalDurationMs = 25 * 60 * 1000;
    this.remainingMs = this.totalDurationMs;
    this.endTime = 0;
    this.timerId = null;
    this.isRunning = false;

    this.circleCircumference = 552.92;

    this.init();
  }

  init() {
    this.syncConfig();
    this.bindEvents();
    this.updateDisplay(this.remainingMs);
    this.renderStats();
  }

  syncConfig() {
    const config = state.get('pomodoro') || {};
    if (this.currentPhase === this.phases.FOCUS) {
      this.totalDurationMs = (config.workTime || 25) * 60 * 1000;
    } else if (this.currentPhase === this.phases.SHORT_BREAK) {
      this.totalDurationMs = (config.shortBreak || 5) * 60 * 1000;
    } else if (this.currentPhase === this.phases.LONG_BREAK) {
      this.totalDurationMs = (config.longBreak || 15) * 60 * 1000;
    }
    this.remainingMs = this.totalDurationMs;
  }

  bindEvents() {
    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => this.toggleStart());
    }
    if (this.skipBtn) {
      this.skipBtn.addEventListener('click', () => this.skipPhase());
    }
    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => this.reset());
    }

    this.presetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.isRunning) {
          this.pause();
          if (this.startBtn) this.startBtn.textContent = 'Start';
        }
        const work = parseInt(btn.dataset.work, 10);
        const sBreak = parseInt(btn.dataset.short, 10);
        const lBreak = parseInt(btn.dataset.long, 10);

        this.presetButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        state.set('pomodoro.workTime', work, false);
        state.set('pomodoro.shortBreak', sBreak, false);
        state.set('pomodoro.longBreak', lBreak, true);

        this.syncConfig();
        this.updateDisplay(this.remainingMs);
      });
    });

    state.on('pomodoro', () => {
      if (!this.isRunning) {
        this.syncConfig();
        this.updateDisplay(this.remainingMs);
      }
    });

    state.on('pomodoroHistory', () => {
      this.renderStats();
    });

    // Page Visibility API
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.isRunning) {
        // Resync accurate remaining time
        const now = performance.now();
        this.remainingMs = Math.max(0, this.endTime - now);
        this.updateDisplay(this.remainingMs);
        if (this.remainingMs <= 0) {
          this.completePhase();
        }
      }
    });
  }

  toggleStart() {
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
  }

  start() {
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
        this.completePhase();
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
    this.syncConfig();
    this.updateDisplay(this.remainingMs);

    if (this.startBtn) {
      this.startBtn.textContent = 'Start';
      this.startBtn.classList.remove('btn--pause');
    }
  }

  completePhase() {
    this.pause();
    audioSystem.playPomodoroBell();

    const config = state.get('pomodoro') || {};
    const longInterval = config.longBreakInterval || 4;
    const isChaining = state.get('timerChaining') !== false;

    let nextAutoStart = false;

    if (this.currentPhase === this.phases.FOCUS) {
      this.completedSessions++;
      const durationMins = config.workTime || 25;
      const taskLabel = this.taskInput ? this.taskInput.value.trim() : '';
      state.addPomodoroRecord('Focus', durationMins, taskLabel);

      if (this.completedSessions % longInterval === 0) {
        this.currentPhase = this.phases.LONG_BREAK;
      } else {
        this.currentPhase = this.phases.SHORT_BREAK;
      }
      nextAutoStart = isChaining && config.autoStartBreaks;
      if (window.showToast) window.showToast('🎯 Focus session complete! Take a break.');
    } else {
      this.currentPhase = this.phases.FOCUS;
      nextAutoStart = isChaining && config.autoStartFocus;
      if (window.showToast) window.showToast('☕ Break complete! Back to focus.');
    }

    this.syncConfig();
    this.updateDisplay(this.remainingMs);
    this.renderStats();

    if (nextAutoStart) {
      this.start();
    } else {
      if (this.startBtn) {
        this.startBtn.textContent = 'Start ' + this.currentPhase;
        this.startBtn.classList.remove('btn--pause');
      }
    }
  }

  skipPhase() {
    this.pause();
    const config = state.get('pomodoro') || {};
    const longInterval = config.longBreakInterval || 4;

    if (this.currentPhase === this.phases.FOCUS) {
      this.completedSessions++;
      if (this.completedSessions % longInterval === 0) {
        this.currentPhase = this.phases.LONG_BREAK;
      } else {
        this.currentPhase = this.phases.SHORT_BREAK;
      }
    } else {
      this.currentPhase = this.phases.FOCUS;
    }

    this.syncConfig();
    this.updateDisplay(this.remainingMs);
    if (this.startBtn) {
      this.startBtn.textContent = 'Start';
      this.startBtn.classList.remove('btn--pause');
    }
  }

  renderStats() {
    const stats = state.getPomodoroStats();
    if (this.statTotalSessions) this.statTotalSessions.textContent = stats.totalSessions;
    if (this.statTotalMinutes) this.statTotalMinutes.textContent = `${stats.totalMinutes}m`;
    if (this.statTodaySessions) this.statTodaySessions.textContent = stats.todaySessions;
    this.renderHistory();
  }

  renderHistory() {
    if (!this.historyList) return;
    const records = (state.pomodoroHistory || []).slice(0, 8);
    if (records.length === 0) {
      this.historyList.innerHTML = '<div class="pomo-history-empty">No completed focus sessions yet.</div>';
      return;
    }
    this.historyList.innerHTML = '';
    records.forEach(rec => {
      const row = document.createElement('div');
      row.className = 'pomo-history-item';
      const timeStr = new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const labelEl = document.createElement('span');
      labelEl.className = 'pomo-history-label';
      labelEl.textContent = rec.label || rec.type || 'Focus';

      const metaEl = document.createElement('span');
      metaEl.className = 'pomo-history-meta';
      metaEl.textContent = `${rec.durationMinutes}m · ${timeStr}`;

      row.appendChild(labelEl);
      row.appendChild(metaEl);
      this.historyList.appendChild(row);
    });
  }

  updateDisplay(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (this.displayMinutes) this.displayMinutes.textContent = String(minutes).padStart(2, '0');
    if (this.displaySeconds) this.displaySeconds.textContent = String(seconds).padStart(2, '0');

    if (this.phaseBadge) {
      this.phaseBadge.textContent = this.currentPhase;
      this.phaseBadge.className = `badge pomodoro-badge pomodoro-badge--${this.currentPhase.toLowerCase().replace(/\s+/g, '-')}`;
    }

    if (this.sessionCounter) {
      const config = state.get('pomodoro') || {};
      const longInterval = config.longBreakInterval || 4;
      const cyclePos = (this.completedSessions % longInterval) + (this.currentPhase === this.phases.FOCUS ? 1 : 0);
      this.sessionCounter.textContent = `Session ${Math.min(cyclePos, longInterval)} of ${longInterval} (Total: ${this.completedSessions})`;
    }

    const ratio = this.totalDurationMs > 0 ? (this.remainingMs / this.totalDurationMs) : 0;
    if (this.progressRing) {
      const offset = this.circleCircumference * (1 - ratio);
      this.progressRing.style.strokeDashoffset = offset;
    }
  }
}
