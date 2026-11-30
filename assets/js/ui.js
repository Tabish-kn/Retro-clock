/**
 * UI Controller: Navigation, Modals, Drawer, Command Palette, Toasts, PWA Install & Shortcuts
 */
import { state } from './state.js';
import { POPULAR_TIMEZONES, getAllSearchableTimezones } from './world-clock.js';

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
    state.on('layoutPreset', () => this.syncLayoutPreset());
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
    if (this.pwaInstallBtn) {
      this.pwaInstallBtn.addEventListener('click', () => {
        if (!this.deferredPrompt) return;
        this.deferredPrompt.prompt();
        this.deferredPrompt.userChoice.then(() => {
          this.deferredPrompt = null;
          this.pwaInstallBtn.style.display = 'none';
        });
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      if (this.pwaInstallBtn) {
        this.pwaInstallBtn.style.display = 'inline-flex';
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
          settingRows.forEach(r => { r.style.display = ''; });
          const activeTab = document.querySelector('.settings-tab-btn.active');
          const target = activeTab?.dataset.panel || 'general';
          this.settingsPanels.forEach(p => {
            p.style.display = '';
            p.classList.toggle('active', p.id === `settings-panel-${target}`);
          });
          return;
        }

        this.settingsPanels.forEach(panel => {
          let hasMatch = false;
          panel.querySelectorAll('.setting-row').forEach(row => {
            const match = row.textContent.toLowerCase().includes(query);
            row.style.display = match ? 'flex' : 'none';
            if (match) hasMatch = true;
          });
          panel.style.display = hasMatch ? 'flex' : 'none';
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
    this.settingBindings = [
      // General
      { id: 'set-12hour', path: 'is12Hour', isCheckbox: true },
      { id: 'set-show-seconds', path: 'showSeconds', isCheckbox: true },
      { id: 'set-leading-zero', path: 'leadingZero', isCheckbox: true },
      { id: 'set-date-format', path: 'dateFormat' },
      { id: 'set-weekday-format', path: 'weekdayFormat' },
      { id: 'set-timezone', path: 'timezone' },
      { id: 'set-layout-preset', path: 'layoutPreset' },
      // Clock Face & Hands
      { id: 'set-clock-style', path: 'clockStyle' },
      { id: 'set-marker-type', path: 'markerType' },
      { id: 'set-marker-thickness', path: 'markerThickness' },
      { id: 'set-show-numerals', path: 'showNumerals', isCheckbox: true },
      { id: 'set-smooth-seconds', path: 'smoothSeconds', isCheckbox: true },
      { id: 'set-clock-size', path: 'clockSize' },
      { id: 'set-hand-style', path: 'handStyle' },
      { id: 'set-hand-thickness', path: 'handThickness' },
      // Appearance & Themes
      { id: 'set-theme', path: 'theme' },
      { id: 'set-color-mode', path: 'colorMode' },
      { id: 'set-case-style', path: 'caseStyle' },
      // Custom Theme colors
      { id: 'custom-color-bg', path: 'customTheme.bg' },
      { id: 'custom-color-case', path: 'customTheme.caseBg' },
      { id: 'custom-color-face', path: 'customTheme.faceBg' },
      { id: 'custom-color-text-pri', path: 'customTheme.textPrimary' },
      { id: 'custom-color-text-sec', path: 'customTheme.textSecondary' },
      { id: 'custom-color-border', path: 'customTheme.border' },
      { id: 'custom-color-hand-hour', path: 'customTheme.handHour' },
      { id: 'custom-color-hand-min', path: 'customTheme.handMin' },
      { id: 'custom-color-hand-sec', path: 'customTheme.handSec' },
      { id: 'custom-color-accent', path: 'customTheme.accent' },
      // Effects
      { id: 'fx-toggle-crt', path: 'effects.crt', isCheckbox: true },
      { id: 'fx-toggle-scanlines', path: 'effects.scanlines', isCheckbox: true },
      { id: 'fx-toggle-grain', path: 'effects.grain', isCheckbox: true },
      { id: 'fx-toggle-glow', path: 'effects.glow', isCheckbox: true },
      { id: 'fx-toggle-vignette', path: 'effects.vignette', isCheckbox: true },
      { id: 'fx-toggle-glass', path: 'effects.glass', isCheckbox: true },
      // Sounds
      { id: 'sound-toggle-master', path: 'sounds.master', isCheckbox: true },
      { id: 'sound-toggle-tick', path: 'sounds.tick', isCheckbox: true },
      { id: 'sound-toggle-hourly', path: 'sounds.hourlyChime', isCheckbox: true },
      { id: 'sound-toggle-alarm', path: 'sounds.alarm', isCheckbox: true },
      { id: 'sound-toggle-timer', path: 'sounds.timer', isCheckbox: true },
      { id: 'sound-toggle-pomodoro', path: 'sounds.pomodoro', isCheckbox: true },
      // Behavior
      { id: 'set-screensaver-timeout', path: 'screensaverTimeout', isNumber: true },
      { id: 'set-keep-awake', path: 'keepAwake', isCheckbox: true },
      { id: 'set-timer-chaining', path: 'timerChaining', isCheckbox: true },
      // Accessibility
      { id: 'a11y-toggle-contrast', path: 'accessibility.highContrast', isCheckbox: true },
      { id: 'a11y-toggle-motion', path: 'accessibility.reducedMotion', isCheckbox: true },
      { id: 'a11y-toggle-largetext', path: 'accessibility.largeText', isCheckbox: true }
    ];

    this.syncSettingsInputs();

    this.settingBindings.forEach(({ id, path, isCheckbox, isNumber }) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        let val = isCheckbox ? el.checked : el.value;
        if (isNumber) val = parseInt(val, 10);
        state.set(path, val);
        if (path === 'layoutPreset') this.syncLayoutPreset();
      });
    });
  }

  syncSettingsInputs() {
    if (!this.settingBindings) return;
    this.settingBindings.forEach(({ id, path, isCheckbox }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const curVal = state.get(path);
      if (isCheckbox) {
        el.checked = Boolean(curVal);
      } else {
        el.value = curVal !== undefined ? curVal : '';
      }
    });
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

    const allTimezones = getAllSearchableTimezones();

    const renderSuggestions = (query = '') => {
      this.citySuggestions.innerHTML = '';
      const filter = query.toLowerCase().trim();
      const sourceList = filter.length >= 2 ? allTimezones : POPULAR_TIMEZONES;
      
      const matches = sourceList.filter(item => {
        return !filter || item.city.toLowerCase().includes(filter) || item.country.toLowerCase().includes(filter) || item.timezone.toLowerCase().includes(filter);
      }).slice(0, 30);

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
            const added = this.app.worldClock.addCity(item);
            if (added) {
              window.showToast(`Added ${item.city}`);
            } else {
              window.showToast(`${item.city} is already in your World Clocks`);
            }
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
          this.syncSettingsInputs();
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
            this.syncSettingsInputs();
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

      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      const key = e.key.toUpperCase();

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
