/**
 * UI Controller: Navigation, Modals, Drawer, Command Palette, Toasts, PWA Install & Shortcuts
 */
import { state } from './state.js';
import { POPULAR_TIMEZONES } from './world-clock.js';

export class UIManager {
  constructor(appContext) {
    this.app = appContext;
    
    // Navigation & Layout
    this.navButtons = document.querySelectorAll('.nav-tab-btn');
    this.views = document.querySelectorAll('.view-section');
    this.widgetButtons = document.querySelectorAll('.widget-mode-btn');
    this.layoutSelect = document.getElementById('set-layout-preset');
    this.quickControls = document.getElementById('quick-controls-bar');
    this.networkStatusBadge = document.getElementById('network-status-badge');

    // Drawer / Modals
    this.settingsDrawer = document.getElementById('settings-drawer');
    this.settingsBtn = document.getElementById('settings-open-btn');
    this.settingsCloseBtn = document.getElementById('settings-close-btn');
    this.settingsSearchInput = document.getElementById('settings-search-input');
    this.settingsTabs = document.querySelectorAll('.settings-tab-btn');
    this.settingsPanels = document.querySelectorAll('.settings-panel');

    // Command Palette
    this.cmdPaletteModal = document.getElementById('command-palette-modal');
    this.cmdPaletteBtn = document.getElementById('cmd-palette-open-btn');
    this.cmdPaletteCloseBtn = document.getElementById('cmd-palette-close-btn');
    this.cmdPaletteInput = document.getElementById('cmd-palette-input');
    this.cmdPaletteList = document.getElementById('cmd-palette-list');

    // Nightstand Mode
    this.nightstandOverlay = document.getElementById('nightstand-overlay');
    this.nightstandToggleBtn = document.getElementById('nightstand-toggle-btn');
    this.nightstandExitBtn = document.getElementById('nightstand-exit-btn');

    // PWA Install
    this.pwaInstallBtn = document.getElementById('pwa-install-btn');
    this.deferredPrompt = null;

    // Modals
    this.addCityModal = document.getElementById('add-city-modal');
    this.addCityBtn = document.getElementById('add-city-btn');
    this.addCityCloseBtn = document.getElementById('add-city-close-btn');
    this.addCitySearch = document.getElementById('city-search-input');
    this.citySuggestions = document.getElementById('city-suggestions-list');

    this.addAlarmModal = document.getElementById('add-alarm-modal');
    this.addAlarmBtn = document.getElementById('add-alarm-btn');
    this.addAlarmCloseBtn = document.getElementById('add-alarm-close-btn');
    this.alarmForm = document.getElementById('alarm-form');

    this.shortcutsModal = document.getElementById('shortcuts-modal');
    this.shortcutsBtn = document.getElementById('shortcuts-open-btn');
    this.shortcutsCloseBtn = document.getElementById('shortcuts-close-btn');

    this.aboutModal = document.getElementById('about-modal');
    this.aboutBtn = document.getElementById('about-open-btn');
    this.aboutCloseBtn = document.getElementById('about-close-btn');

    this.fullscreenBtn = document.getElementById('fullscreen-toggle-btn');
    this.shareBtn = document.getElementById('share-config-btn');
    this.resetSettingsBtn = document.getElementById('reset-settings-btn');
    this.exportSettingsBtn = document.getElementById('export-settings-btn');
    this.importFileInput = document.getElementById('import-settings-file');
    this.clearPomoHistoryBtn = document.getElementById('clear-pomo-history-btn');

    this.toastContainer = document.getElementById('toast-container');

    this.commands = [
      { name: 'Switch to Main Clock', shortcut: 'C', action: () => this.switchView('clock') },
      { name: 'Switch to World Clock', shortcut: 'W', action: () => this.switchView('world') },
      { name: 'Switch to Alarms', shortcut: 'A', action: () => this.switchView('alarm') },
      { name: 'Switch to Stopwatch', shortcut: 'S', action: () => this.switchView('stopwatch') },
      { name: 'Switch to Countdown Timer', shortcut: 'T', action: () => this.switchView('timer') },
      { name: 'Switch to Pomodoro Focus', shortcut: 'P', action: () => this.switchView('pomodoro') },
      { name: 'Toggle Fullscreen', shortcut: 'F', action: () => this.toggleFullscreen() },
      { name: 'Toggle Nightstand Mode', shortcut: 'N', action: () => this.toggleNightstand() },
      { name: 'Toggle Midnight / Light Theme', shortcut: 'D', action: () => this.toggleDarkTheme() },
      { name: 'Toggle Seconds Display', shortcut: '', action: () => { state.set('showSeconds', !state.get('showSeconds')); } },
      { name: 'Theme: Classic Cream', shortcut: '', action: () => state.set('theme', 'classic-cream') },
      { name: 'Theme: Midnight', shortcut: '', action: () => state.set('theme', 'midnight') },
      { name: 'Theme: Orange Retro (Braun 1970s)', shortcut: '', action: () => state.set('theme', 'orange-retro') },
      { name: 'Theme: Green Terminal (CRT)', shortcut: '', action: () => state.set('theme', 'green-terminal') },
      { name: 'Theme: Cyber Retro', shortcut: '', action: () => state.set('theme', 'cyber-retro') },
      { name: 'Toggle CRT Scanline Effect', shortcut: '', action: () => state.set('effects.crt', !state.get('effects.crt')) },
      { name: 'Keep Screen Awake (Wake Lock)', shortcut: '', action: () => state.set('keepAwake', !state.get('keepAwake')) },
      { name: 'Open Settings Drawer', shortcut: '', action: () => this.openDrawer() },
      { name: 'Export Settings as JSON', shortcut: '', action: () => this.exportSettingsBtn?.click() },
      { name: 'Copy Share Link', shortcut: '', action: () => this.shareBtn?.click() }
    ];

    this.init();
  }

  init() {
    this.setupToasts();
    this.setupNetworkStatus();
    this.setupPwaInstall();
    this.bindNavigation();
    this.bindSettingsDrawer();
    this.bindSettingsInputs();
    this.bindModals();
    this.bindCommandPalette();
    this.bindNightstand();
    this.bindCitySearch();
    this.bindAlarmForm();
    this.bindShortcuts();
    this.bindActionButtons();
    this.syncLayoutPreset();
    this.switchView(state.activeView || 'clock');
  }

  setupToasts() {
    window.showToast = (msg, duration = 3000) => {
      if (!this.toastContainer) return;
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = msg;
      this.toastContainer.appendChild(toast);

      requestAnimationFrame(() => toast.classList.add('toast--visible'));

      setTimeout(() => {
        toast.classList.remove('toast--visible');
        setTimeout(() => toast.remove(), 300);
      }, duration);
    };
  }

  setupNetworkStatus() {
    const update = () => {
      const isOnline = navigator.onLine;
      if (this.networkStatusBadge) {
        this.networkStatusBadge.textContent = isOnline ? 'Online' : 'Offline (Cached)';
        this.networkStatusBadge.className = `network-status-badge ${isOnline ? 'network-online' : 'network-offline'}`;
      }
    };

    window.addEventListener('online', () => {
      update();
      window.showToast('📶 Back Online');
    });
    window.addEventListener('offline', () => {
      update();
      window.showToast('📴 Offline Mode — Full features cached');
    });
    update();
  }

  setupPwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      if (this.pwaInstallBtn) {
        this.pwaInstallBtn.style.display = 'inline-flex';
        this.pwaInstallBtn.addEventListener('click', () => {
          this.deferredPrompt.prompt();
          this.deferredPrompt.userChoice.then(() => {
            this.deferredPrompt = null;
            this.pwaInstallBtn.style.display = 'none';
          });
        });
      }
    });

    window.addEventListener('appinstalled', () => {
      if (this.pwaInstallBtn) this.pwaInstallBtn.style.display = 'none';
      window.showToast('✅ Retro Clock App Installed!');
    });
  }

  bindNavigation() {
    this.navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view) this.switchView(view);
      });
    });

    this.widgetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        if (mode) this.setWidgetMode(mode);
      });
    });
  }

  switchView(viewName) {
    state.activeView = viewName;

    this.navButtons.forEach(b => {
      b.classList.toggle('nav-tab-btn--active', b.dataset.view === viewName);
      b.setAttribute('aria-selected', b.dataset.view === viewName ? 'true' : 'false');
    });

    this.views.forEach(v => {
      const isTarget = v.id === `view-${viewName}`;
      v.classList.toggle('view-section--active', isTarget);
      v.setAttribute('aria-hidden', !isTarget);
    });
  }

  setWidgetMode(mode) {
    state.widgetMode = mode;
    const clockEl = document.querySelector('.clock');
    if (!clockEl) return;

    ['widget-full', 'widget-minimal', 'widget-analog-only', 'widget-digital-only'].forEach(cls => {
      clockEl.classList.remove(cls);
    });

    clockEl.classList.add(`widget-${mode}`);
    this.widgetButtons.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    window.showToast(`Display Mode: ${mode}`);
  }

  syncLayoutPreset() {
    const preset = state.get('layoutPreset') || 'desk';
    const root = document.body;
    ['layout-desk', 'layout-wall', 'layout-travel', 'layout-nightstand', 'layout-minimal', 'layout-presentation']
      .forEach(c => root.classList.remove(c));
    root.classList.add(`layout-${preset}`);
  }

  bindCommandPalette() {
    const openCmd = () => {
      if (this.cmdPaletteModal) {
        this.cmdPaletteModal.classList.add('modal--open');
        this.cmdPaletteInput?.focus();
        this.renderCommands();
      }
    };

    if (this.cmdPaletteBtn) this.cmdPaletteBtn.addEventListener('click', openCmd);
    if (this.cmdPaletteCloseBtn) this.cmdPaletteCloseBtn.addEventListener('click', () => {
      this.cmdPaletteModal?.classList.remove('modal--open');
    });

    if (this.cmdPaletteInput) {
      this.cmdPaletteInput.addEventListener('input', (e) => {
        this.renderCommands(e.target.value);
      });
    }
  }

  renderCommands(filter = '') {
    if (!this.cmdPaletteList) return;
    this.cmdPaletteList.innerHTML = '';
    const q = filter.toLowerCase().trim();

    const matches = this.commands.filter(c => !q || c.name.toLowerCase().includes(q));

    if (matches.length === 0) {
      this.cmdPaletteList.innerHTML = '<div class="no-results" style="padding: 1rem; text-align: center;">No matching commands</div>';
      return;
    }

    matches.forEach(cmd => {
      const item = document.createElement('div');
      item.className = 'command-item';
      item.innerHTML = `
        <span class="command-name">${cmd.name}</span>
        ${cmd.shortcut ? `<kbd>${cmd.shortcut}</kbd>` : ''}
      `;
      item.addEventListener('click', () => {
        this.cmdPaletteModal?.classList.remove('modal--open');
        cmd.action();
      });
      this.cmdPaletteList.appendChild(item);
    });
  }

  bindNightstand() {
    const toggle = () => this.toggleNightstand();
    if (this.nightstandToggleBtn) this.nightstandToggleBtn.addEventListener('click', toggle);
    if (this.nightstandExitBtn) this.nightstandExitBtn.addEventListener('click', toggle);
  }

  toggleNightstand() {
    const isActive = document.body.classList.toggle('nightstand-mode');
    state.set('nightstand.enabled', isActive, false);
    if (isActive) {
      window.showToast('🌙 Nightstand Mode Active (Click screen or press Esc to exit)');
    }
  }

  toggleDarkTheme() {
    const cur = state.get('theme');
    const next = cur === 'midnight' ? 'classic-cream' : 'midnight';
    state.set('theme', next);
    window.showToast(`Theme: ${next}`);
  }

  bindSettingsDrawer() {
    if (this.settingsBtn) {
      this.settingsBtn.addEventListener('click', () => this.openDrawer());
    }
    if (this.settingsCloseBtn) {
      this.settingsCloseBtn.addEventListener('click', () => this.closeDrawer());
    }

    this.settingsTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.panel;
        this.settingsTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        this.settingsPanels.forEach(p => {
          p.classList.toggle('active', p.id === `settings-panel-${target}`);
        });
      });
    });

    if (this.settingsSearchInput) {
      this.settingsSearchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const settingRows = document.querySelectorAll('.setting-row');

        if (!query) {
          settingRows.forEach(r => r.style.display = '');
          return;
        }

        settingRows.forEach(row => {
          const text = row.textContent.toLowerCase();
          const match = text.includes(query);
          row.style.display = match ? 'flex' : 'none';
        });
      });
    }
  }

  openDrawer() {
    if (this.settingsDrawer) {
      this.settingsDrawer.classList.add('drawer--open');
      this.settingsDrawer.setAttribute('aria-hidden', 'false');
    }
  }

  closeDrawer() {
    if (this.settingsDrawer) {
      this.settingsDrawer.classList.remove('drawer--open');
      this.settingsDrawer.setAttribute('aria-hidden', 'true');
    }
  }

  bindSettingsInputs() {
    const bindVal = (id, statePath, isCheckbox = false) => {
      const el = document.getElementById(id);
      if (!el) return;

      const curVal = state.get(statePath);
      if (isCheckbox) {
        el.checked = Boolean(curVal);
      } else {
        el.value = curVal !== undefined ? curVal : '';
      }

      el.addEventListener('change', () => {
        const val = isCheckbox ? el.checked : el.value;
        state.set(statePath, val);
        if (statePath === 'layoutPreset') this.syncLayoutPreset();
      });
    };

    // General
    bindVal('set-12hour', 'is12Hour', true);
    bindVal('set-show-seconds', 'showSeconds', true);
    bindVal('set-leading-zero', 'leadingZero', true);
    bindVal('set-date-format', 'dateFormat');
    bindVal('set-weekday-format', 'weekdayFormat');
    bindVal('set-timezone', 'timezone');
    bindVal('set-layout-preset', 'layoutPreset');

    // Clock Face & Hands
    bindVal('set-clock-style', 'clockStyle');
    bindVal('set-marker-type', 'markerType');
    bindVal('set-marker-thickness', 'markerThickness');
    bindVal('set-show-numerals', 'showNumerals', true);
    bindVal('set-smooth-seconds', 'smoothSeconds', true);
    bindVal('set-clock-size', 'clockSize');
    bindVal('set-hand-style', 'handStyle');
    bindVal('set-hand-thickness', 'handThickness');

    // Appearance & Themes
    bindVal('set-theme', 'theme');
    bindVal('set-color-mode', 'colorMode');
    bindVal('set-case-style', 'caseStyle');

    // Custom Theme colors
    bindVal('custom-color-bg', 'customTheme.bg');
    bindVal('custom-color-case', 'customTheme.caseBg');
    bindVal('custom-color-face', 'customTheme.faceBg');
    bindVal('custom-color-text-pri', 'customTheme.textPrimary');
    bindVal('custom-color-text-sec', 'customTheme.textSecondary');
    bindVal('custom-color-border', 'customTheme.border');
    bindVal('custom-color-hand-hour', 'customTheme.handHour');
    bindVal('custom-color-hand-min', 'customTheme.handMin');
    bindVal('custom-color-hand-sec', 'customTheme.handSec');
    bindVal('custom-color-accent', 'customTheme.accent');

    // Effects
    bindVal('fx-toggle-crt', 'effects.crt', true);
    bindVal('fx-toggle-scanlines', 'effects.scanlines', true);
    bindVal('fx-toggle-grain', 'effects.grain', true);
    bindVal('fx-toggle-glow', 'effects.glow', true);
    bindVal('fx-toggle-vignette', 'effects.vignette', true);
    bindVal('fx-toggle-glass', 'effects.glass', true);

    // Sounds
    bindVal('sound-toggle-master', 'sounds.master', true);
    bindVal('sound-toggle-tick', 'sounds.tick', true);
    bindVal('sound-toggle-hourly', 'sounds.hourlyChime', true);
    bindVal('sound-toggle-alarm', 'sounds.alarm', true);
    bindVal('sound-toggle-timer', 'sounds.timer', true);
    bindVal('sound-toggle-pomodoro', 'sounds.pomodoro', true);
    
    // Behavior
    bindVal('set-screensaver-timeout', 'screensaverTimeout');
    bindVal('set-keep-awake', 'keepAwake', true);
    bindVal('set-timer-chaining', 'timerChaining', true);

    // Accessibility
    bindVal('a11y-toggle-contrast', 'accessibility.highContrast', true);
    bindVal('a11y-toggle-motion', 'accessibility.reducedMotion', true);
    bindVal('a11y-toggle-largetext', 'accessibility.largeText', true);
  }

  bindModals() {
    const setupModal = (openBtn, closeBtn, modal) => {
      if (openBtn) openBtn.addEventListener('click', () => {
        modal.classList.add('modal--open');
        modal.setAttribute('aria-hidden', 'false');
      });
      if (closeBtn) closeBtn.addEventListener('click', () => {
        modal.classList.remove('modal--open');
        modal.setAttribute('aria-hidden', 'true');
      });
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            modal.classList.remove('modal--open');
            modal.setAttribute('aria-hidden', 'true');
          }
        });
      }
    };

    setupModal(this.addCityBtn, this.addCityCloseBtn, this.addCityModal);
    setupModal(this.addAlarmBtn, this.addAlarmCloseBtn, this.addAlarmModal);
    setupModal(this.shortcutsBtn, this.shortcutsCloseBtn, this.shortcutsModal);
    setupModal(this.aboutBtn, this.aboutCloseBtn, this.aboutModal);
  }

  bindCitySearch() {
    if (!this.addCitySearch || !this.citySuggestions) return;

    const renderSuggestions = (query = '') => {
      this.citySuggestions.innerHTML = '';
      const filter = query.toLowerCase().trim();
      
      const matches = POPULAR_TIMEZONES.filter(item => {
        return !filter || item.city.toLowerCase().includes(filter) || item.country.toLowerCase().includes(filter);
      });

      if (matches.length === 0) {
        this.citySuggestions.innerHTML = '<div class="no-results">No matching cities found</div>';
        return;
      }

      matches.forEach(item => {
        const row = document.createElement('div');
        row.className = 'city-suggestion-item';
        row.innerHTML = `
          <div>
            <strong>${item.city}</strong>
            <span class="city-suggestion-country">${item.country}</span>
          </div>
          <span class="city-suggestion-tz">${item.timezone}</span>
        `;
        row.addEventListener('click', () => {
          if (this.app.worldClock) {
            this.app.worldClock.addCity(item);
            window.showToast(`Added ${item.city}`);
          }
          this.addCityModal.classList.remove('modal--open');
          this.addCitySearch.value = '';
        });
        this.citySuggestions.appendChild(row);
      });
    };

    this.addCitySearch.addEventListener('input', (e) => renderSuggestions(e.target.value));
    renderSuggestions();
  }

  bindAlarmForm() {
    if (!this.alarmForm) return;

    this.alarmForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const time = document.getElementById('alarm-form-time')?.value;
      const label = document.getElementById('alarm-form-label')?.value || 'Alarm';
      const sound = document.getElementById('alarm-form-sound')?.value || 'retro-beep';
      
      const dayCheckboxes = this.alarmForm.querySelectorAll('input[name="alarm-days"]:checked');
      const days = Array.from(dayCheckboxes).map(cb => parseInt(cb.value, 10));

      if (!time) return;

      if (this.app.alarm) {
        this.app.alarm.addAlarm({ time, label, sound, days });
        window.showToast(`Alarm set for ${time}`);
      }

      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }

      this.addAlarmModal.classList.remove('modal--open');
      this.alarmForm.reset();
    });
  }

  bindActionButtons() {
    if (this.fullscreenBtn) {
      this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
    }

    if (this.shareBtn) {
      this.shareBtn.addEventListener('click', () => {
        const url = state.generateShareUrl();
        navigator.clipboard.writeText(url).then(() => {
          window.showToast('🔗 Configuration link copied to clipboard!');
        }).catch(() => {
          prompt('Copy configuration link:', url);
        });
      });
    }

    if (this.resetSettingsBtn) {
      this.resetSettingsBtn.addEventListener('click', () => {
        if (confirm('Reset all settings to original retro defaults?')) {
          state.resetSettings();
          window.showToast('Settings reset to defaults');
          this.bindSettingsInputs();
        }
      });
    }

    if (this.exportSettingsBtn) {
      this.exportSettingsBtn.addEventListener('click', () => {
        const json = state.exportJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `retro-clock-settings-${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        window.showToast('Settings exported as JSON');
      });
    }

    if (this.importFileInput) {
      this.importFileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          const res = state.importJson(event.target.result);
          if (res.success) {
            window.showToast('Settings imported successfully!');
            this.bindSettingsInputs();
          } else {
            alert('Failed to import settings: ' + res.error);
          }
        };
        reader.readAsText(file);
      });
    }

    if (this.clearPomoHistoryBtn) {
      this.clearPomoHistoryBtn.addEventListener('click', () => {
        if (confirm('Clear local productivity history?')) {
          state.clearPomodoroHistory();
          window.showToast('Productivity history cleared');
        }
      });
    }
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        document.body.classList.add('is-fullscreen');
        window.showToast('Fullscreen enabled (Press Esc to exit)');
      }).catch((err) => {
        console.warn('Fullscreen API error', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        document.body.classList.remove('is-fullscreen');
      }).catch(() => {});
    }
  }

  bindShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Command Palette Trigger: Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.cmdPaletteModal?.classList.contains('modal--open')) {
          this.cmdPaletteModal.classList.remove('modal--open');
        } else {
          this.cmdPaletteModal?.classList.add('modal--open');
          this.cmdPaletteInput?.focus();
          this.renderCommands();
        }
        return;
      }

      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      const key = e.key.toUpperCase();

      if (e.key === 'Escape') {
        document.querySelectorAll('.modal--open').forEach(m => m.classList.remove('modal--open'));
        this.closeDrawer();
        if (document.body.classList.contains('nightstand-mode')) {
          this.toggleNightstand();
        }
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        return;
      }

      if (key === 'F') {
        e.preventDefault();
        this.toggleFullscreen();
      } else if (key === 'N') {
        e.preventDefault();
        this.toggleNightstand();
      } else if (key === 'C') {
        e.preventDefault();
        this.switchView('clock');
      } else if (key === 'W') {
        e.preventDefault();
        this.switchView('world');
      } else if (key === 'A') {
        e.preventDefault();
        this.switchView('alarm');
      } else if (key === 'S') {
        e.preventDefault();
        this.switchView('stopwatch');
      } else if (key === 'T') {
        e.preventDefault();
        this.switchView('timer');
      } else if (key === 'P') {
        e.preventDefault();
        this.switchView('pomodoro');
      } else if (key === 'D') {
        e.preventDefault();
        this.toggleDarkTheme();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (state.activeView === 'stopwatch' && this.app.stopwatch) {
          this.app.stopwatch.toggleStart();
        } else if (state.activeView === 'timer' && this.app.timer) {
          this.app.timer.toggleStart();
        } else if (state.activeView === 'pomodoro' && this.app.pomodoro) {
          this.app.pomodoro.toggleStart();
        }
      } else if (e.key === '?') {
        e.preventDefault();
        if (this.shortcutsModal) {
          this.shortcutsModal.classList.add('modal--open');
        }
      }
    });
  }
}
