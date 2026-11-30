/**
 * Retro Alarm Clock Manager with recurrence, snooze, and audio synthesis
 */
import { state } from './state.js';
import { audioSystem } from './audio.js';

export class AlarmManager {
  constructor() {
    this.container = document.getElementById('alarm-list');
    this.emptyState = document.getElementById('alarm-empty');
    this.nextAlarmBadge = document.getElementById('next-alarm-badge');
    this.ringingModal = document.getElementById('alarm-ringing-modal');
    this.ringingTitle = document.getElementById('alarm-ringing-title');
    this.snoozeBtn = document.getElementById('alarm-snooze-btn');
    this.stopBtn = document.getElementById('alarm-stop-btn');

    this.checkInterval = null;
    this.activeRingingAlarm = null;
    this.snoozedAlarms = new Map(); // id -> timestamp
    this.lastCheckedMinuteKey = '';
    this.dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    this.init();
  }

  init() {
    this.render();
    this.bindEvents();
    this.startLoop();
  }

  bindEvents() {
    state.on('alarms', () => {
      this.render();
      this.updateNextAlarmBadge();
    });
    state.on('is12Hour', () => this.render());

    if (this.snoozeBtn) {
      this.snoozeBtn.addEventListener('click', () => this.snoozeActiveAlarm());
    }

    if (this.stopBtn) {
      this.stopBtn.addEventListener('click', () => this.stopActiveAlarm());
    }
  }

  startLoop() {
    this.checkInterval = setInterval(() => {
      this.checkAlarms();
      this.updateNextAlarmBadge();
    }, 1000);
  }

  addAlarm(alarmData) {
    const alarms = [...state.alarms];
    const newAlarm = {
      id: 'alm_' + Date.now(),
      time: alarmData.time || '08:00',
      label: alarmData.label || 'Alarm',
      enabled: true,
      sound: alarmData.sound || 'retro-beep',
      days: alarmData.days || [1, 2, 3, 4, 5],
      snoozeMinutes: alarmData.snoozeMinutes || 5
    };
    alarms.push(newAlarm);
    state.alarms = alarms;
    state.saveToStorage();
    state.emit('alarms', alarms);
  }

  updateAlarm(id, updatedData) {
    const alarms = state.alarms.map(a => (a.id === id ? { ...a, ...updatedData } : a));
    state.alarms = alarms;
    state.saveToStorage();
    state.emit('alarms', alarms);
  }

  deleteAlarm(id) {
    const alarms = state.alarms.filter(a => a.id !== id);
    state.alarms = alarms;
    state.saveToStorage();
    state.emit('alarms', alarms);
  }

  toggleAlarm(id) {
    const alarms = state.alarms.map(a => {
      if (a.id === id) return { ...a, enabled: !a.enabled };
      return a;
    });
    state.alarms = alarms;
    state.saveToStorage();
    state.emit('alarms', alarms);
  }

  checkAlarms() {
    const now = new Date();
    const currentDay = now.getDay();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    // Check snoozed alarms
    for (const [id, snoozeTime] of this.snoozedAlarms.entries()) {
      if (now.getTime() >= snoozeTime) {
        this.snoozedAlarms.delete(id);
        const alarm = state.alarms.find(a => a.id === id);
        if (alarm) this.triggerAlarm(alarm);
      }
    }

    const timeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
    const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${timeStr}`;
    if (this.lastCheckedMinuteKey === minuteKey) return;
    this.lastCheckedMinuteKey = minuteKey;

    state.alarms.forEach(alarm => {
      if (!alarm.enabled) return;
      if (alarm.time !== timeStr) return;

      // Check recurring days
      const isDaysArray = Array.isArray(alarm.days) && alarm.days.length > 0;
      if (!isDaysArray || alarm.days.includes(currentDay)) {
        this.triggerAlarm(alarm);
        // If it was a one-time alarm (empty days), disable after trigger
        if (!isDaysArray || alarm.days.length === 0) {
          this.updateAlarm(alarm.id, { enabled: false });
        }
      }
    });
  }

  triggerAlarm(alarm) {
    this.activeRingingAlarm = alarm;
    audioSystem.startAlarmLoop();

    if (this.ringingTitle) {
      this.ringingTitle.textContent = `${alarm.label || 'Alarm'} (${this.formatAlarmTime(alarm.time)})`;
    }
    if (this.ringingModal) {
      this.ringingModal.classList.add('modal--open');
      this.ringingModal.setAttribute('aria-hidden', 'false');
      this.stopBtn?.focus();
    }

    // Optional Notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`⏰ Retro Clock: ${alarm.label}`, {
          body: `It's ${alarm.time}! Time to wake up or attend your task.`,
          icon: 'favicon.svg'
        });
      } catch (e) {
        console.warn('Notification error', e);
      }
    }
  }

  snoozeActiveAlarm() {
    if (!this.activeRingingAlarm) return;
    const snoozeMins = this.activeRingingAlarm.snoozeMinutes || 5;
    const snoozeUntil = Date.now() + snoozeMins * 60 * 1000;
    this.snoozedAlarms.set(this.activeRingingAlarm.id, snoozeUntil);

    this.stopActiveAlarm();
    if (window.showToast) {
      window.showToast(`Alarm snoozed for ${snoozeMins} minutes`);
    }
  }

  stopActiveAlarm() {
    audioSystem.stopAlarmLoop();
    this.activeRingingAlarm = null;
    if (this.ringingModal) {
      this.ringingModal.classList.remove('modal--open');
      this.ringingModal.setAttribute('aria-hidden', 'true');
    }
  }

  updateNextAlarmBadge() {
    if (!this.nextAlarmBadge) return;
    const enabledAlarms = state.alarms.filter(a => a.enabled);

    if (enabledAlarms.length === 0) {
      this.nextAlarmBadge.textContent = 'No alarms active';
      this.nextAlarmBadge.classList.remove('badge--active');
      return;
    }

    const now = new Date();
    let minDiffMs = Infinity;
    let nextAlarm = null;

    enabledAlarms.forEach(alarm => {
      const [hStr, mStr] = alarm.time.split(':');
      const targetH = parseInt(hStr, 10);
      const targetM = parseInt(mStr, 10);

      // Check next 7 days for the closest match
      for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
        const testDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, targetH, targetM, 0);
        const testDay = testDate.getDay();

        const applies = !Array.isArray(alarm.days) || alarm.days.length === 0 || alarm.days.includes(testDay);
        if (applies && testDate.getTime() > now.getTime()) {
          const diff = testDate.getTime() - now.getTime();
          if (diff < minDiffMs) {
            minDiffMs = diff;
            nextAlarm = { ...alarm, targetDate };
          }
          break;
        }
      }
    });

    if (nextAlarm) {
      const diffHours = Math.floor(minDiffMs / (1000 * 60 * 60));
      const diffMins = Math.floor((minDiffMs % (1000 * 60 * 60)) / (1000 * 60));
      this.nextAlarmBadge.textContent = `Next in ${diffHours}h ${diffMins}m (${nextAlarm.time})`;
      this.nextAlarmBadge.classList.add('badge--active');
    } else {
      this.nextAlarmBadge.textContent = 'No upcoming alarm';
      this.nextAlarmBadge.classList.remove('badge--active');
    }
  }

  render() {
    if (!this.container) return;
    const alarms = state.alarms || [];

    if (alarms.length === 0) {
      this.container.innerHTML = '';
      if (this.emptyState) this.emptyState.style.display = 'block';
      return;
    }

    if (this.emptyState) this.emptyState.style.display = 'none';
    this.container.innerHTML = '';

    alarms.forEach(alarm => {
      const row = this.createAlarmRow(alarm);
      this.container.appendChild(row);
    });
  }

  createAlarmRow(alarm) {
    const row = document.createElement('div');
    row.className = `alarm-item ${alarm.enabled ? 'alarm-item--active' : ''}`;
    row.id = `alarm-item-${alarm.id}`;

    const daysText = this.formatDays(alarm.days);
    const displayTime = this.formatAlarmTime(alarm.time);

    row.innerHTML = `
      <div class="alarm-item__left">
        <div class="alarm-item__time-row">
          <span class="alarm-item__time">${displayTime}</span>
          <span class="alarm-item__label">${this.escapeHtml(alarm.label || 'Alarm')}</span>
        </div>
        <div class="alarm-item__recurrence">${daysText}</div>
      </div>
      <div class="alarm-item__right">
        <label class="retro-toggle" title="Enable/Disable Alarm">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} class="alarm-item__toggle-input" aria-label="Toggle alarm for ${displayTime}">
          <span class="retro-toggle__slider"></span>
        </label>
        <button class="alarm-item__del-btn" title="Delete Alarm" aria-label="Delete alarm for ${displayTime}">✕</button>
      </div>
    `;

    const toggle = row.querySelector('.alarm-item__toggle-input');
    toggle.addEventListener('change', () => this.toggleAlarm(alarm.id));

    const delBtn = row.querySelector('.alarm-item__del-btn');
    delBtn.addEventListener('click', () => {
      if (confirm(`Delete alarm "${alarm.label || alarm.time}"?`)) {
        this.deleteAlarm(alarm.id);
      }
    });

    return row;
  }

  formatAlarmTime(timeStr) {
    if (!timeStr || !state.get('is12Hour')) return timeStr;
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
  }

  formatDays(days) {
    if (!Array.isArray(days) || days.length === 0) return 'Once';
    if (days.length === 7) return 'Every day';
    if (days.length === 5 && days.includes(1) && days.includes(2) && days.includes(3) && days.includes(4) && days.includes(5)) {
      return 'Weekdays (Mon–Fri)';
    }
    if (days.length === 2 && days.includes(0) && days.includes(6)) {
      return 'Weekends (Sat–Sun)';
    }
    return days.map(d => this.dayNames[d]).join(', ');
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[m]);
  }
}
