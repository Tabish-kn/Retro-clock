/**
 * Comprehensive State & LocalStorage Manager for Retro Clock
 * Supports versioned storage, migrations, presets, productivity history, and URL sync.
 */

const STORAGE_KEY = 'retro_clock_state_v2';

export const DEFAULT_SETTINGS = {
  version: 2,
  // General & Time format
  is12Hour: true,
  showSeconds: true,
  leadingZero: true,
  dateFormat: 'MMM DD, YYYY',
  weekdayFormat: 'full', // 'full', 'short', 'hidden'
  timezone: 'local',
  
  // Layout Presets & Display
  layoutPreset: 'desk', // 'desk', 'wall', 'travel', 'nightstand', 'minimal', 'presentation'
  displayMode: 'full', // 'full', 'minimal', 'analog-only', 'digital-only'
  nightstand: {
    enabled: false,
    color: 'amber' // 'amber', 'red', 'green', 'dim'
  },

  // Clock Appearance & Hand Designer
  clockStyle: 'retro', // 'minimal', 'classic', 'retro', 'modern', 'roman', 'arabic', 'ticks', 'none'
  markerType: 'all', // 'all', 'quarters', 'hours', 'ticks', 'none'
  showNumerals: true,
  smoothSeconds: true,
  clockSize: 'medium', // 'small', 'medium', 'large', 'xlarge', 'auto'
  handStyle: 'classic', // 'classic', 'modern', 'bauhaus', 'broad', 'pointer'
  handThickness: 'medium', // 'thin', 'medium', 'thick'
  markerThickness: 'medium', // 'thin', 'medium', 'thick'
  handHourColor: '',
  handMinColor: '',
  handSecColor: '',

  // Case & Themes
  theme: 'classic-cream', // 'classic-cream', 'midnight', 'orange-retro', 'green-terminal', 'blue-vintage', 'red-alert', 'monochrome', 'warm-beige', 'cyber-retro', 'sunset', 'custom'
  colorMode: 'system', // 'light', 'dark', 'system', 'auto'
  caseStyle: 'classic-plastic', // 'classic-plastic', 'brushed-metal', 'cream-retro', 'dark-retro', 'glass', 'minimal-flat'
  
  // Custom Theme Colors
  customTheme: {
    bg: '#c8c7be',
    caseBg: '#deddd0',
    faceBg: '#eae8dc',
    textPrimary: '#20221c',
    textSecondary: '#686b5e',
    border: '#2c2e26',
    handHour: '#d63031',
    handMin: '#d63031',
    handSec: '#e74c3c',
    accent: '#d63031',
    shadow: 'rgba(0,0,0,0.15)'
  },

  // Retro Visual Effects
  effects: {
    crt: false,
    scanlines: false,
    grain: false,
    glow: false,
    vignette: false,
    glass: false
  },

  // Audio / Sounds
  sounds: {
    master: true,
    tick: false,
    hourlyChime: false,
    alarm: true,
    timer: true,
    pomodoro: true,
    masterVolume: 0.8,
    tickVolume: 0.3,
    alarmVolume: 0.8
  },

  // Behavior
  screensaverTimeout: 300, // seconds: 30, 60, 300, 600, 0 (never)
  keepAwake: false,
  timerProgressStyle: 'circular', // 'circular', 'linear', 'analog', 'minimal'
  timerChaining: true,

  // Pomodoro
  pomodoro: {
    workTime: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartFocus: false
  },

  // Accessibility Presets & Features
  accessibility: {
    preset: 'standard', // 'standard', 'high-contrast', 'large-text', 'reduced-motion', 'max-readability'
    highContrast: false,
    reducedMotion: false,
    largeText: false,
    strongFocus: true
  }
};

export const DEFAULT_WORLD_CLOCKS = [
  { id: 'london', city: 'London', country: 'United Kingdom', timezone: 'Europe/London', favorite: true, pinned: true },
  { id: 'newyork', city: 'New York', country: 'United States', timezone: 'America/New_York', favorite: true, pinned: true },
  { id: 'tokyo', city: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo', favorite: true, pinned: false },
  { id: 'mumbai', city: 'Mumbai', country: 'India', timezone: 'Asia/Kolkata', favorite: false, pinned: false },
  { id: 'sydney', city: 'Sydney', country: 'Australia', timezone: 'Australia/Sydney', favorite: false, pinned: false }
];

export const DEFAULT_ALARMS = [
  {
    id: 'alarm-1',
    time: '07:00',
    label: 'Morning Alarm',
    enabled: false,
    sound: 'retro-beep',
    days: [1, 2, 3, 4, 5], // Mon-Fri
    snoozeMinutes: 5
  }
];

export const DEFAULT_TIMER_PRESETS = [
  { id: 'p1', name: '1 min', mins: 1 },
  { id: 'p5', name: '5 min', mins: 5 },
  { id: 'p10', name: '10 min', mins: 10 },
  { id: 'p15', name: '15 min', mins: 15 },
  { id: 'p25', name: '25 min', mins: 25 },
  { id: 'p30', name: '30 min', mins: 30 },
  { id: 'p45', name: '45 min', mins: 45 },
  { id: 'p60', name: '60 min', mins: 60 }
];

class StateManager {
  constructor() {
    this.settings = this.clone(DEFAULT_SETTINGS);
    this.worldClocks = this.clone(DEFAULT_WORLD_CLOCKS);
    this.alarms = this.clone(DEFAULT_ALARMS);
    this.timerPresets = this.clone(DEFAULT_TIMER_PRESETS);
    this.pomodoroHistory = []; // local-only session logs
    this.activeView = 'clock';
    this.listeners = new Map();

    this.loadFromStorage();
    this.readUrlParams();
  }

  clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.settings) {
          this.settings = this.deepMerge(DEFAULT_SETTINGS, parsed.settings);
        }
        if (Array.isArray(parsed.worldClocks)) {
          this.worldClocks = parsed.worldClocks;
        }
        if (Array.isArray(parsed.alarms)) {
          this.alarms = parsed.alarms;
        }
        if (Array.isArray(parsed.timerPresets)) {
          this.timerPresets = parsed.timerPresets;
        }
        if (Array.isArray(parsed.pomodoroHistory)) {
          this.pomodoroHistory = parsed.pomodoroHistory;
        }
      }
    } catch (e) {
      console.warn('Could not load stored state, using in-memory defaults.', e);
    }
  }

  saveToStorage() {
    try {
      const payload = {
        version: 2,
        settings: this.settings,
        worldClocks: this.worldClocks,
        alarms: this.alarms,
        timerPresets: this.timerPresets,
        pomodoroHistory: this.pomodoroHistory
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Could not persist state to localStorage', e);
    }
  }

  deepMerge(target, source) {
    const output = { ...target };
    if (this.isObject(target) && this.isObject(source)) {
      Object.keys(source).forEach(key => {
        if (this.isObject(source[key])) {
          if (!(key in target)) {
            Object.assign(output, { [key]: source[key] });
          } else {
            output[key] = this.deepMerge(target[key], source[key]);
          }
        } else {
          Object.assign(output, { [key]: source[key] });
        }
      });
    }
    return output;
  }

  isObject(item) {
    return (item && typeof item === 'object' && !Array.isArray(item));
  }

  get(path) {
    const keys = path.split('.');
    let cur = this.settings;
    for (const key of keys) {
      if (cur === undefined || cur === null) return undefined;
      cur = cur[key];
    }
    return cur;
  }

  set(path, value, emit = true) {
    const keys = path.split('.');
    let cur = this.settings;
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!cur[k] || typeof cur[k] !== 'object') {
        cur[k] = {};
      }
      cur = cur[k];
    }
    cur[keys[keys.length - 1]] = value;
    this.saveToStorage();
    if (emit) {
      this.emit(path, value);
      if (keys.length > 1) {
        this.emit(keys[0], this.settings[keys[0]]);
      }
      this.emit('change', { path, value, settings: this.settings });
    }
  }

  // Pomodoro History Management
  addPomodoroRecord(type, durationMinutes, label = '') {
    const record = {
      id: 'pomo_' + Date.now(),
      timestamp: new Date().toISOString(),
      type: type || 'Focus',
      durationMinutes: durationMinutes || 25,
      label: typeof label === 'string' ? label.trim() : ''
    };
    this.pomodoroHistory.unshift(record);
    // Keep max 500 records locally
    if (this.pomodoroHistory.length > 500) {
      this.pomodoroHistory = this.pomodoroHistory.slice(0, 500);
    }
    this.saveToStorage();
    this.emit('pomodoroHistory', this.pomodoroHistory);
  }

  clearPomodoroHistory() {
    this.pomodoroHistory = [];
    this.saveToStorage();
    this.emit('pomodoroHistory', []);
  }

  getPomodoroStats() {
    const totalSessions = this.pomodoroHistory.filter(r => r.type === 'Focus').length;
    const totalMinutes = this.pomodoroHistory
      .filter(r => r.type === 'Focus')
      .reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
    
    // Today's sessions
    const todayStr = new Date().toISOString().slice(0, 10);
    const todaySessions = this.pomodoroHistory.filter(r => r.type === 'Focus' && r.timestamp.startsWith(todayStr)).length;

    return { totalSessions, totalMinutes, todaySessions };
  }

  // Custom Timer Preset Management
  addTimerPreset(name, mins) {
    const preset = {
      id: 'tp_' + Date.now(),
      name: name || `${mins} min`,
      mins: parseInt(mins, 10) || 5
    };
    this.timerPresets.push(preset);
    this.saveToStorage();
    this.emit('timerPresets', this.timerPresets);
  }

  removeTimerPreset(id) {
    this.timerPresets = this.timerPresets.filter(p => p.id !== id);
    this.saveToStorage();
    this.emit('timerPresets', this.timerPresets);
  }

  restoreDefaultTimerPresets() {
    this.timerPresets = [...DEFAULT_TIMER_PRESETS];
    this.saveToStorage();
    this.emit('timerPresets', this.timerPresets);
  }

  emitAllStateEvents() {
    Object.keys(this.settings).forEach(key => {
      this.emit(key, this.settings[key]);
    });
    this.emit('worldClocks', this.worldClocks);
    this.emit('alarms', this.alarms);
    this.emit('timerPresets', this.timerPresets);
    this.emit('pomodoroHistory', this.pomodoroHistory);
    this.emit('change', { path: 'all', settings: this.settings });
  }

  resetSettings() {
    this.settings = this.clone(DEFAULT_SETTINGS);
    this.worldClocks = this.clone(DEFAULT_WORLD_CLOCKS);
    this.alarms = this.clone(DEFAULT_ALARMS);
    this.timerPresets = this.clone(DEFAULT_TIMER_PRESETS);
    this.saveToStorage();
    this.emitAllStateEvents();
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(cb => {
        try {
          cb(data);
        } catch (err) {
          console.error(`Error in state listener for ${event}:`, err);
        }
      });
    }
  }

  readUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has('theme')) this.settings.theme = params.get('theme');
      if (params.has('case')) this.settings.caseStyle = params.get('case');
      if (params.has('clockStyle')) this.settings.clockStyle = params.get('clockStyle');
      if (params.has('format')) this.settings.is12Hour = (params.get('format') === '12h');
      if (params.has('seconds')) this.settings.showSeconds = (params.get('seconds') === 'true');
      if (params.has('tz')) this.settings.timezone = params.get('tz');
      if (params.has('crt')) this.settings.effects.crt = (params.get('crt') === 'true');
      if (params.has('layout')) this.settings.layoutPreset = params.get('layout');
      if (params.has('view')) this.activeView = params.get('view');
    } catch (e) {
      console.warn('Failed to parse URL params', e);
    }
  }

  generateShareUrl() {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('theme', this.settings.theme);
    url.searchParams.set('case', this.settings.caseStyle);
    url.searchParams.set('clockStyle', this.settings.clockStyle);
    url.searchParams.set('format', this.settings.is12Hour ? '12h' : '24h');
    url.searchParams.set('seconds', String(this.settings.showSeconds));
    if (this.settings.timezone !== 'local') {
      url.searchParams.set('tz', this.settings.timezone);
    }
    if (this.settings.layoutPreset !== 'desk') {
      url.searchParams.set('layout', this.settings.layoutPreset);
    }
    if (this.settings.effects.crt) url.searchParams.set('crt', 'true');
    return url.toString();
  }

  exportJson() {
    return JSON.stringify({
      exportDate: new Date().toISOString(),
      version: 2,
      settings: this.settings,
      worldClocks: this.worldClocks,
      alarms: this.alarms,
      timerPresets: this.timerPresets,
      pomodoroHistory: this.pomodoroHistory
    }, null, 2);
  }

  importJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON format.');
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        this.settings = this.deepMerge(DEFAULT_SETTINGS, parsed.settings);
      }
      if (Array.isArray(parsed.worldClocks)) {
        this.worldClocks = parsed.worldClocks;
      }
      if (Array.isArray(parsed.alarms)) {
        this.alarms = parsed.alarms;
      }
      if (Array.isArray(parsed.timerPresets)) {
        this.timerPresets = parsed.timerPresets;
      }
      if (Array.isArray(parsed.pomodoroHistory)) {
        this.pomodoroHistory = parsed.pomodoroHistory;
      }
      this.saveToStorage();
      this.emitAllStateEvents();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Malformed JSON' };
    }
  }
}

export const state = new StateManager();
