/**
 * Accurate Retro Analog & Digital Clock Engine with Advanced Hand & Dial Designer
 */
import { state } from './state.js';
import { audioSystem } from './audio.js';

export class RetroClockEngine {
  constructor() {
    // DOM Elements
    this.clockEl = document.getElementById('main-retro-clock');
    this.analogHour = document.getElementById('clock-hour');
    this.analogMinute = document.getElementById('clock-minutes');
    this.analogSecond = document.getElementById('clock-seconds');
    this.clockCircle = document.getElementById('clock-circle');
    this.clockDialMarkers = document.getElementById('clock-dial-markers');
    
    // Digital DOM
    this.txtHour = document.getElementById('text-hour');
    this.txtMinute = document.getElementById('text-minutes');
    this.txtSecond = document.getElementById('text-seconds');
    this.txtSecondSep = document.getElementById('text-second-sep');
    this.txtAmPm = document.getElementById('text-ampm');
    
    // Date DOM
    this.dayWeek = document.getElementById('date-day-week');
    this.dateFull = document.getElementById('date-full');
    this.tzBadge = document.getElementById('clock-timezone-badge');
    
    this.lastSecond = -1;
    this.lastChimedHour = -1;
    this.rafId = null;
    this.isRunning = false;

    this.days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    this.daysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    this.months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    this.monthsFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    this.init();
  }

  init() {
    this.renderDialMarkers();
    this.applyHandStyles();
    this.bindEvents();
    this.start();
  }

  bindEvents() {
    state.on('clockStyle', () => this.renderDialMarkers());
    state.on('markerType', () => this.renderDialMarkers());
    state.on('showNumerals', () => this.renderDialMarkers());
    state.on('markerThickness', () => this.renderDialMarkers());
    state.on('handStyle', () => this.applyHandStyles());
    state.on('handThickness', () => this.applyHandStyles());
    state.on('timezone', () => this.updateClockTime());
    state.on('is12Hour', () => this.updateClockTime());
    state.on('showSeconds', () => this.updateClockTime());
    state.on('leadingZero', () => this.updateClockTime());
    state.on('dateFormat', () => this.updateClockTime());
    state.on('weekdayFormat', () => this.updateClockTime());
    state.on('accessibility', () => this.updateClockTime());

    // Page Visibility API Optimization
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (!this.isRunning) this.start();
        this.updateClockTime();
      } else {
        // Pause visual animation loop when tab is backgrounded
        this.stop();
      }
    });
  }

  start() {
    this.isRunning = true;
    const loop = () => {
      if (!this.isRunning) return;
      this.updateClockTime();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  applyHandStyles() {
    const handStyle = state.get('handStyle') || 'classic';
    const handThickness = state.get('handThickness') || 'medium';

    [this.analogHour, this.analogMinute, this.analogSecond].forEach(hand => {
      if (!hand) return;
      // Remove style classes
      ['hand-style-classic', 'hand-style-modern', 'hand-style-bauhaus', 'hand-style-broad', 'hand-style-pointer',
       'hand-thick-thin', 'hand-thick-medium', 'hand-thick-thick'].forEach(cls => hand.classList.remove(cls));

      hand.classList.add(`hand-style-${handStyle}`);
      hand.classList.add(`hand-thick-${handThickness}`);
    });
  }

  getTimeInTimezone() {
    const tz = state.get('timezone') || 'local';
    const now = new Date();

    if (tz === 'local') {
      return {
        date: now,
        hours: now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds(),
        milliseconds: now.getMilliseconds(),
        day: now.getDay(),
        month: now.getMonth(),
        dateNum: now.getDate(),
        year: now.getFullYear(),
        tzName: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
      };
    }

    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour12: false,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric'
      });
      const parts = formatter.formatToParts(now);
      const map = {};
      parts.forEach(p => { map[p.type] = p.value; });

      const d = new Date(now.toLocaleString('en-US', { timeZone: tz }));
      let hours = parseInt(map.hour, 10);
      if (hours === 24) hours = 0;

      return {
        date: d,
        hours: isNaN(hours) ? d.getHours() : hours,
        minutes: parseInt(map.minute, 10) || d.getMinutes(),
        seconds: parseInt(map.second, 10) || d.getSeconds(),
        milliseconds: now.getMilliseconds(),
        day: d.getDay(),
        month: d.getMonth(),
        dateNum: parseInt(map.day, 10) || d.getDate(),
        year: parseInt(map.year, 10) || d.getFullYear(),
        tzName: tz === 'UTC' ? 'UTC' : tz.split('/').pop().replace(/_/g, ' ')
      };
    } catch (e) {
      return {
        date: now,
        hours: now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds(),
        milliseconds: now.getMilliseconds(),
        day: now.getDay(),
        month: now.getMonth(),
        dateNum: now.getDate(),
        year: now.getFullYear(),
        tzName: 'Local'
      };
    }
  }

  updateClockTime() {
    const t = this.getTimeInTimezone();
    const smooth = state.get('smoothSeconds') && !state.get('accessibility.reducedMotion');
    const is12Hour = state.get('is12Hour');
    const showSeconds = state.get('showSeconds');
    const leadingZero = state.get('leadingZero');
    const dateFormat = state.get('dateFormat') || 'MMM DD, YYYY';
    const weekdayFormat = state.get('weekdayFormat') || 'full';

    // Second rotation
    const secFraction = smooth ? (t.seconds + t.milliseconds / 1000) : t.seconds;
    const secDeg = secFraction * 6;
    
    // Minute rotation
    const minDeg = t.minutes * 6 + (t.seconds / 60) * 6;

    // Hour rotation
    const hourDeg = (t.hours % 12) * 30 + (t.minutes / 60) * 30 + (t.seconds / 3600) * 30;

    // Analog Hands Transform
    if (this.analogHour) {
      this.analogHour.style.transform = `rotate(${hourDeg}deg)`;
    }
    if (this.analogMinute) {
      this.analogMinute.style.transform = `rotate(${minDeg}deg)`;
    }
    if (this.analogSecond) {
      this.analogSecond.style.display = showSeconds ? 'block' : 'none';
      this.analogSecond.style.transform = `rotate(${secDeg}deg)`;
    }

    // Audio tick on discrete second change
    if (t.seconds !== this.lastSecond) {
      this.lastSecond = t.seconds;
      if (t.seconds % 2 === 0) {
        audioSystem.playTick(false);
      } else {
        audioSystem.playTick(true);
      }

      // Check for hourly chime
      if (t.minutes === 0 && t.seconds === 0 && t.hours !== this.lastChimedHour) {
        this.lastChimedHour = t.hours;
        audioSystem.playHourlyChime();
      }
    }

    // Digital Time formatting
    let displayHour = t.hours;
    let ampm = '';

    if (is12Hour) {
      ampm = displayHour >= 12 ? 'PM' : 'AM';
      displayHour = displayHour % 12;
      if (displayHour === 0) displayHour = 12;
    }

    const hourStr = leadingZero ? String(displayHour).padStart(2, '0') : String(displayHour);
    const minStr = String(t.minutes).padStart(2, '0');
    const secStr = String(t.seconds).padStart(2, '0');

    if (this.txtHour) this.txtHour.textContent = hourStr;
    if (this.txtMinute) this.txtMinute.textContent = minStr;
    
    if (this.txtSecond) {
      this.txtSecond.textContent = secStr;
      this.txtSecond.style.display = showSeconds ? 'inline' : 'none';
    }
    if (this.txtSecondSep) {
      this.txtSecondSep.style.display = showSeconds ? 'inline' : 'none';
    }

    if (this.txtAmPm) {
      if (is12Hour) {
        this.txtAmPm.textContent = ampm;
        this.txtAmPm.style.display = 'inline-block';
      } else {
        this.txtAmPm.textContent = '';
        this.txtAmPm.style.display = 'none';
      }
    }

    // Date formatting
    if (this.dayWeek) {
      if (weekdayFormat === 'hidden') {
        this.dayWeek.textContent = '';
        this.dayWeek.style.display = 'none';
      } else if (weekdayFormat === 'short') {
        this.dayWeek.textContent = this.daysShort[t.day];
        this.dayWeek.style.display = 'block';
      } else {
        this.dayWeek.textContent = this.days[t.day];
        this.dayWeek.style.display = 'block';
      }
    }

    if (this.dateFull) {
      this.dateFull.textContent = this.formatDateString(t, dateFormat);
    }

    if (this.tzBadge) {
      this.tzBadge.textContent = t.tzName;
    }
  }

  formatDateString(t, format) {
    const mShort = this.months[t.month];
    const mNum = String(t.month + 1).padStart(2, '0');
    const dNum = String(t.dateNum).padStart(2, '0');
    const yNum = t.year;

    switch (format) {
      case 'DD MMM YYYY':
        return `${t.dateNum} ${mShort} ${yNum}`;
      case 'MM/DD/YYYY':
        return `${mNum}/${dNum}/${yNum}`;
      case 'DD/MM/YYYY':
        return `${dNum}/${mNum}/${yNum}`;
      case 'YYYY-MM-DD':
        return `${yNum}-${mNum}-${dNum}`;
      case 'MMM DD, YYYY':
      default:
        return `${mShort} ${t.dateNum}, ${yNum}`;
    }
  }

  renderDialMarkers() {
    if (!this.clockDialMarkers) return;
    this.clockDialMarkers.innerHTML = '';

    const style = state.get('clockStyle') || 'retro';
    const markerType = state.get('markerType') || 'all';
    const showNumerals = state.get('showNumerals');
    const thickness = state.get('markerThickness') || 'medium';

    if (style === 'none' || markerType === 'none') {
      return;
    }

    const romanNumerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const arabicNumerals = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

    for (let i = 0; i < 60; i++) {
      const isHour = i % 5 === 0;
      const hourIndex = i / 5;
      const isQuarter = isHour && (hourIndex === 0 || hourIndex === 3 || hourIndex === 6 || hourIndex === 9);

      if (markerType === 'quarters' && !isQuarter) continue;
      if (markerType === 'hours' && !isHour) continue;

      const angle = i * 6;
      const tick = document.createElement('div');
      tick.className = `clock__tick ${isHour ? 'clock__tick--hour' : 'clock__tick--minute'} tick-thick-${thickness}`;
      if (isQuarter) tick.classList.add('clock__tick--quarter');
      tick.style.transform = `rotate(${angle}deg)`;
      this.clockDialMarkers.appendChild(tick);
    }

    if (showNumerals && (style === 'classic' || style === 'roman' || style === 'arabic' || style === 'retro')) {
      const isRoman = style === 'roman';
      const numList = isRoman ? romanNumerals : arabicNumerals;

      for (let h = 0; h < 12; h++) {
        const isQuarter = (h === 0 || h === 3 || h === 6 || h === 9);
        if (markerType === 'quarters' && !isQuarter) continue;

        const numEl = document.createElement('div');
        numEl.className = 'clock__numeral';
        numEl.textContent = numList[h];

        const angleRad = (h * 30 - 90) * (Math.PI / 180);
        const radius = 37;
        const x = 50 + radius * Math.cos(angleRad);
        const y = 50 + radius * Math.sin(angleRad);

        numEl.style.left = `${x}%`;
        numEl.style.top = `${y}%`;

        this.clockDialMarkers.appendChild(numEl);
      }
    }
  }
}
