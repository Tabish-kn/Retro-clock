/**
 * World Clock Engine with IANA Timezone support, Timeline Comparisons & Day/Night calculation
 */
import { state } from './state.js';

export const POPULAR_TIMEZONES = [
  { city: 'London', country: 'United Kingdom', timezone: 'Europe/London' },
  { city: 'New York', country: 'United States', timezone: 'America/New_York' },
  { city: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo' },
  { city: 'Mumbai', country: 'India', timezone: 'Asia/Kolkata' },
  { city: 'Dubai', country: 'United Arab Emirates', timezone: 'Asia/Dubai' },
  { city: 'Paris', country: 'France', timezone: 'Europe/Paris' },
  { city: 'Sydney', country: 'Australia', timezone: 'Australia/Sydney' },
  { city: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore' },
  { city: 'Los Angeles', country: 'United States', timezone: 'America/Los_Angeles' },
  { city: 'Chicago', country: 'United States', timezone: 'America/Chicago' },
  { city: 'Toronto', country: 'Canada', timezone: 'America/Toronto' },
  { city: 'Berlin', country: 'Germany', timezone: 'Europe/Berlin' },
  { city: 'Hong Kong', country: 'Hong Kong', timezone: 'Asia/Hong_Kong' },
  { city: 'Seoul', country: 'South Korea', timezone: 'Asia/Seoul' },
  { city: 'São Paulo', country: 'Brazil', timezone: 'America/Sao_Paulo' },
  { city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo' },
  { city: 'Johannesburg', country: 'South Africa', timezone: 'Africa/Johannesburg' },
  { city: 'Bangkok', country: 'Thailand', timezone: 'Asia/Bangkok' },
  { city: 'Auckland', country: 'New Zealand', timezone: 'Pacific/Auckland' },
  { city: 'Honolulu', country: 'United States', timezone: 'Pacific/Honolulu' }
];

export function getAllSearchableTimezones() {
  const popularSet = new Set(POPULAR_TIMEZONES.map(t => t.timezone));
  const results = [...POPULAR_TIMEZONES];
  if (typeof Intl.supportedValuesOf === 'function') {
    try {
      const allZones = Intl.supportedValuesOf('timeZone');
      allZones.forEach(tz => {
        if (!popularSet.has(tz)) {
          const parts = tz.split('/');
          const city = parts[parts.length - 1].replace(/_/g, ' ');
          const region = parts.length > 1 ? parts[0].replace(/_/g, ' ') : 'UTC';
          results.push({ city, country: region, timezone: tz });
        }
      });
    } catch (e) {
      // Fallback to POPULAR_TIMEZONES only
    }
  }
  return results;
}

export class WorldClockManager {
  constructor() {
    this.container = document.getElementById('world-clock-grid');
    this.emptyState = document.getElementById('world-clock-empty');
    this.scrubberInput = document.getElementById('wc-time-scrubber');
    this.scrubberReadout = document.getElementById('wc-scrubber-readout');
    this.scrubberResetBtn = document.getElementById('wc-scrubber-reset');
    this.timeOffsetMinutes = 0;
    this.updateInterval = null;
    this.init();
  }

  init() {
    this.render();
    this.bindScrubber();
    this.startLoop();
    state.on('worldClocks', () => this.render());
    state.on('is12Hour', () => this.render());
  }

  bindScrubber() {
    if (this.scrubberInput) {
      this.scrubberInput.addEventListener('input', (e) => {
        this.timeOffsetMinutes = parseInt(e.target.value, 10) || 0;
        this.updateScrubberReadout();
        this.updateLiveTimes();
      });
    }
    if (this.scrubberResetBtn) {
      this.scrubberResetBtn.addEventListener('click', () => {
        this.timeOffsetMinutes = 0;
        if (this.scrubberInput) this.scrubberInput.value = '0';
        this.updateScrubberReadout();
        this.updateLiveTimes();
      });
    }
    this.updateScrubberReadout();
  }

  updateScrubberReadout() {
    if (!this.scrubberReadout) return;
    if (this.timeOffsetMinutes === 0) {
      this.scrubberReadout.textContent = 'Live (Now)';
      if (this.scrubberResetBtn) this.scrubberResetBtn.disabled = true;
      return;
    }
    if (this.scrubberResetBtn) this.scrubberResetBtn.disabled = false;
    const refTime = new Date(Date.now() + this.timeOffsetMinutes * 60 * 1000);
    const sign = this.timeOffsetMinutes > 0 ? '+' : '-';
    const absMins = Math.abs(this.timeOffsetMinutes);
    const hrs = Math.floor(absMins / 60);
    const mins = absMins % 60;
    const offsetStr = mins > 0 ? `${sign}${hrs}h ${mins}m` : `${sign}${hrs}h`;
    const localTimeStr = refTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: Boolean(state.get('is12Hour'))
    });
    this.scrubberReadout.textContent = `${offsetStr} (${localTimeStr})`;
  }

  startLoop() {
    this.updateInterval = setInterval(() => {
      this.updateLiveTimes();
    }, 1000);
  }

  addCity(cityObj) {
    const exists = state.worldClocks.some(c => c.timezone === cityObj.timezone && c.city === cityObj.city);
    if (exists) {
      return false;
    }
    const clocks = [...state.worldClocks];
    const newClock = {
      id: 'wc_' + Date.now(),
      city: cityObj.city,
      country: cityObj.country,
      timezone: cityObj.timezone,
      favorite: false,
      pinned: false
    };
    clocks.push(newClock);
    state.worldClocks = clocks;
    state.saveToStorage();
    state.emit('worldClocks', clocks);
    return true;
  }

  removeCity(id) {
    const clocks = state.worldClocks.filter(c => c.id !== id);
    state.worldClocks = clocks;
    state.saveToStorage();
    state.emit('worldClocks', clocks);
  }

  toggleFavorite(id) {
    const clocks = state.worldClocks.map(c => {
      if (c.id === id) return { ...c, favorite: !c.favorite };
      return c;
    });
    clocks.sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
    state.worldClocks = clocks;
    state.saveToStorage();
    state.emit('worldClocks', clocks);
  }

  togglePin(id) {
    const clocks = state.worldClocks.map(c => {
      if (c.id === id) return { ...c, pinned: !c.pinned };
      return c;
    });
    clocks.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    state.worldClocks = clocks;
    state.saveToStorage();
    state.emit('worldClocks', clocks);
  }

  renameCity(id, newName) {
    if (!newName || !newName.trim()) return;
    const clocks = state.worldClocks.map(c => {
      if (c.id === id) return { ...c, city: newName.trim() };
      return c;
    });
    state.worldClocks = clocks;
    state.saveToStorage();
    state.emit('worldClocks', clocks);
  }

  render() {
    if (!this.container) return;
    const clocks = state.worldClocks || [];

    if (clocks.length === 0) {
      this.container.innerHTML = '';
      if (this.emptyState) this.emptyState.style.display = 'block';
      return;
    }

    if (this.emptyState) this.emptyState.style.display = 'none';
    this.container.innerHTML = '';

    clocks.forEach(clock => {
      const card = this.createClockCard(clock);
      this.container.appendChild(card);
    });

    this.updateLiveTimes();
  }

  createClockCard(clock) {
    const card = document.createElement('div');
    card.className = `world-card ${clock.favorite ? 'world-card--favorite' : ''} ${clock.pinned ? 'world-card--pinned' : ''}`;
    card.id = `world-card-${clock.id}`;
    card.dataset.id = clock.id;
    card.dataset.timezone = clock.timezone;

    card.innerHTML = `
      <div class="world-card__header">
        <div class="world-card__info">
          <div class="world-card__city-row">
            <h3 class="world-card__city">${this.escapeHtml(clock.city)}</h3>
            <button class="world-card__pin-btn" title="${clock.pinned ? 'Unpin' : 'Pin to top'}" aria-label="Pin ${this.escapeHtml(clock.city)}">
              ${clock.pinned ? '📌' : '📍'}
            </button>
            <button class="world-card__fav-btn" title="Toggle Favorite" aria-label="Favorite ${this.escapeHtml(clock.city)}">
              ${clock.favorite ? '★' : '☆'}
            </button>
          </div>
          <span class="world-card__country">${this.escapeHtml(clock.country)}</span>
        </div>
        <div class="world-card__status" aria-label="Day or night indicator">
          <span class="world-card__sun-moon">☀️</span>
          <span class="world-card__daynight-text">Day</span>
        </div>
      </div>

      <div class="world-card__body">
        <div class="world-card__mini-analog" aria-hidden="true">
          <div class="world-card__mini-face">
            <div class="world-card__mini-hour"></div>
            <div class="world-card__mini-min"></div>
            <div class="world-card__mini-pin"></div>
          </div>
        </div>

        <div class="world-card__time-info">
          <div class="world-card__digital-time">--:--</div>
          <div class="world-card__date-offset">
            <span class="world-card__offset-tag">+0h</span>
            <span class="world-card__date-str">Today</span>
          </div>
        </div>
      </div>

      <div class="world-card__footer">
        <button class="world-card__rename-btn" title="Rename">Rename</button>
        <button class="world-card__remove-btn" title="Remove">Remove</button>
      </div>
    `;

    const favBtn = card.querySelector('.world-card__fav-btn');
    favBtn.addEventListener('click', () => this.toggleFavorite(clock.id));

    const pinBtn = card.querySelector('.world-card__pin-btn');
    pinBtn.addEventListener('click', () => this.togglePin(clock.id));

    const removeBtn = card.querySelector('.world-card__remove-btn');
    removeBtn.addEventListener('click', () => {
      if (confirm(`Remove ${clock.city} from World Clocks?`)) {
        this.removeCity(clock.id);
      }
    });

    const renameBtn = card.querySelector('.world-card__rename-btn');
    renameBtn.addEventListener('click', () => {
      const newName = prompt(`Rename ${clock.city} to:`, clock.city);
      if (newName) this.renameCity(clock.id, newName);
    });

    return card;
  }

  updateLiveTimes() {
    if (!this.container) return;
    const cards = this.container.querySelectorAll('.world-card');
    const is12Hour = state.get('is12Hour');
    const now = new Date(Date.now() + this.timeOffsetMinutes * 60 * 1000);
    const localComparable = new Date(now.toLocaleString('en-US'));

    cards.forEach(card => {
      const tz = card.dataset.timezone;
      if (!tz) return;

      try {
        const formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hour12: false,
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
          second: 'numeric'
        });

        const parts = formatter.formatToParts(now);
        const map = {};
        parts.forEach(p => { map[p.type] = p.value; });

        let h = parseInt(map.hour, 10);
        if (h === 24) h = 0;
        const m = parseInt(map.minute, 10);

        const isDay = h >= 6 && h < 18;
        const isWorkHours = h >= 9 && h < 18;
        const sunMoonEl = card.querySelector('.world-card__sun-moon');
        const dayNightTextEl = card.querySelector('.world-card__daynight-text');
        if (sunMoonEl) sunMoonEl.textContent = isDay ? '☀️' : '🌙';
        if (dayNightTextEl) {
          dayNightTextEl.textContent = this.timeOffsetMinutes !== 0
            ? (isWorkHours ? 'Work' : (isDay ? 'Day' : 'Night'))
            : (isDay ? 'Day' : 'Night');
        }
        card.classList.toggle('world-card--night', !isDay);
        card.classList.toggle('world-card--work', this.timeOffsetMinutes !== 0 && isWorkHours);

        const hourDeg = (h % 12) * 30 + m * 0.5;
        const minDeg = m * 6;
        const miniHour = card.querySelector('.world-card__mini-hour');
        const miniMin = card.querySelector('.world-card__mini-min');
        if (miniHour) miniHour.style.transform = `rotate(${hourDeg}deg)`;
        if (miniMin) miniMin.style.transform = `rotate(${minDeg}deg)`;

        let displayHour = h;
        let ampm = '';
        if (is12Hour) {
          ampm = displayHour >= 12 ? ' PM' : ' AM';
          displayHour = displayHour % 12;
          if (displayHour === 0) displayHour = 12;
        }
        const hourStr = String(displayHour).padStart(2, '0');
        const minStr = String(m).padStart(2, '0');
        const digitalEl = card.querySelector('.world-card__digital-time');
        if (digitalEl) digitalEl.textContent = `${hourStr}:${minStr}${ampm}`;

        const dateStrEl = card.querySelector('.world-card__date-str');
        if (dateStrEl) dateStrEl.textContent = `${map.month} ${map.day}`;

        // Accurate minute-precision offset calculation
        const targetDate = new Date(now.toLocaleString('en-US', { timeZone: tz }));
        const diffMinutesTotal = Math.round((targetDate.getTime() - localComparable.getTime()) / (1000 * 60));
        const diffHours = Math.floor(Math.abs(diffMinutesTotal) / 60);
        const diffMinsRemainder = Math.abs(diffMinutesTotal) % 60;
        const sign = diffMinutesTotal >= 0 ? '+' : '-';

        const offsetTag = card.querySelector('.world-card__offset-tag');
        if (offsetTag) {
          if (diffMinutesTotal === 0) {
            offsetTag.textContent = 'Same time';
          } else {
            const minFormatted = diffMinsRemainder > 0 ? `:${String(diffMinsRemainder).padStart(2, '0')}` : '';
            offsetTag.textContent = `${sign}${diffHours}${minFormatted} hrs`;
          }
        }
      } catch (e) {
        console.warn('Error calculating timezone for', tz, e);
      }
    });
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
