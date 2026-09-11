/**
 * High-Precision Stopwatch using performance.now()
 */

export class StopwatchManager {
  constructor() {
    this.displayHours = document.getElementById('stopwatch-hours');
    this.displayMinutes = document.getElementById('stopwatch-minutes');
    this.displaySeconds = document.getElementById('stopwatch-seconds');
    this.displayMs = document.getElementById('stopwatch-ms');
    
    this.startBtn = document.getElementById('stopwatch-start-btn');
    this.lapBtn = document.getElementById('stopwatch-lap-btn');
    this.resetBtn = document.getElementById('stopwatch-reset-btn');
    this.lapList = document.getElementById('stopwatch-laps');

    this.startTime = 0;
    this.elapsedTime = 0;
    this.timerId = null;
    this.isRunning = false;
    this.laps = [];
    this.lastLapTime = 0;

    this.init();
  }

  init() {
    this.bindEvents();
    this.updateDisplay(0);
  }

  bindEvents() {
    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => this.toggleStart());
    }
    if (this.lapBtn) {
      this.lapBtn.addEventListener('click', () => this.recordLap());
    }
    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => this.reset());
    }
  }

  toggleStart() {
    if (this.isRunning) {
      this.pause();
    } else {
      this.start();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.startTime = performance.now() - this.elapsedTime;
    
    if (this.startBtn) {
      this.startBtn.textContent = 'Pause';
      this.startBtn.classList.add('btn--pause');
    }
    if (this.lapBtn) {
      this.lapBtn.disabled = false;
    }
    if (this.resetBtn) {
      this.resetBtn.disabled = false;
    }

    const tick = () => {
      if (!this.isRunning) return;
      this.elapsedTime = performance.now() - this.startTime;
      this.updateDisplay(this.elapsedTime);
      this.timerId = requestAnimationFrame(tick);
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
    this.elapsedTime = 0;
    this.lastLapTime = 0;
    this.laps = [];
    this.updateDisplay(0);
    this.renderLaps();

    if (this.startBtn) {
      this.startBtn.textContent = 'Start';
      this.startBtn.classList.remove('btn--pause');
    }
    if (this.lapBtn) {
      this.lapBtn.disabled = true;
    }
    if (this.resetBtn) {
      this.resetBtn.disabled = true;
    }
  }

  recordLap() {
    if (!this.isRunning && this.elapsedTime === 0) return;
    const currentElapsed = this.elapsedTime;
    const lapDelta = currentElapsed - this.lastLapTime;
    this.lastLapTime = currentElapsed;

    const lapObj = {
      index: this.laps.length + 1,
      totalTime: currentElapsed,
      lapTime: lapDelta
    };
    this.laps.unshift(lapObj); // newest first
    this.renderLaps();
  }

  updateDisplay(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((ms % 1000) / 10); // 2-digit ms

    if (this.displayHours) this.displayHours.textContent = String(hours).padStart(2, '0');
    if (this.displayMinutes) this.displayMinutes.textContent = String(minutes).padStart(2, '0');
    if (this.displaySeconds) this.displaySeconds.textContent = String(seconds).padStart(2, '0');
    if (this.displayMs) this.displayMs.textContent = String(milliseconds).padStart(2, '0');
  }

  renderLaps() {
    if (!this.lapList) return;
    this.lapList.innerHTML = '';

    if (this.laps.length === 0) return;

    // Identify fastest and slowest laps if more than 2 laps
    let fastestIndex = -1;
    let slowestIndex = -1;
    if (this.laps.length >= 2) {
      let minLap = Infinity;
      let maxLap = -Infinity;
      this.laps.forEach((lap, idx) => {
        if (lap.lapTime < minLap) {
          minLap = lap.lapTime;
          fastestIndex = idx;
        }
        if (lap.lapTime > maxLap) {
          maxLap = lap.lapTime;
          slowestIndex = idx;
        }
      });
    }

    this.laps.forEach((lap, idx) => {
      const row = document.createElement('div');
      row.className = 'lap-item';
      if (idx === fastestIndex) row.classList.add('lap-item--fastest');
      if (idx === slowestIndex) row.classList.add('lap-item--slowest');

      row.innerHTML = `
        <span class="lap-item__num">Lap ${lap.index}</span>
        <span class="lap-item__split">${this.formatTimeString(lap.lapTime)}</span>
        <span class="lap-item__total">${this.formatTimeString(lap.totalTime)}</span>
      `;
      this.lapList.appendChild(row);
    });
  }

  formatTimeString(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(2, '0')}`;
  }
}
