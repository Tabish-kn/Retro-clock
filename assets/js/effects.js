/**
 * Retro Visual Effects Manager (CRT, Scanlines, Film Grain, Glow, Vignette, Glass)
 */
import { state } from './state.js';

export class RetroEffectsManager {
  constructor() {
    this.container = document.getElementById('retro-fx-layer');
    this.init();
  }

  init() {
    this.syncEffects();
    state.on('effects', () => this.syncEffects());
    state.on('theme', () => this.syncThemeClass());
    state.on('caseStyle', () => this.syncCaseClass());
    state.on('colorMode', () => this.syncColorMode());
    state.on('customTheme', () => this.syncCustomTheme());
    state.on('accessibility', () => this.syncAccessibility());
    state.on('clockSize', () => this.syncClockSize());

    this.syncThemeClass();
    this.syncCaseClass();
    this.syncColorMode();
    this.syncCustomTheme();
    this.syncAccessibility();
    this.syncClockSize();
  }

  syncEffects() {
    if (!this.container) return;
    const fx = state.get('effects') || {};
    
    this.container.classList.toggle('fx-crt', Boolean(fx.crt));
    this.container.classList.toggle('fx-scanlines', Boolean(fx.scanlines));
    this.container.classList.toggle('fx-grain', Boolean(fx.grain));
    this.container.classList.toggle('fx-glow', Boolean(fx.glow));
    this.container.classList.toggle('fx-vignette', Boolean(fx.vignette));
    this.container.classList.toggle('fx-glass', Boolean(fx.glass));
  }

  syncThemeClass() {
    const theme = state.get('theme') || 'classic-cream';
    const body = document.body;
    
    // Remove all previous theme classes
    const classes = Array.from(body.classList).filter(c => c.startsWith('theme-'));
    classes.forEach(c => body.classList.remove(c));
    
    body.classList.add(`theme-${theme}`);
  }

  syncCaseClass() {
    const caseStyle = state.get('caseStyle') || 'classic-plastic';
    const clockEl = document.querySelector('.clock');
    if (!clockEl) return;

    const classes = Array.from(clockEl.classList).filter(c => c.startsWith('case-'));
    classes.forEach(c => clockEl.classList.remove(c));

    clockEl.classList.add(`case-${caseStyle}`);
  }

  syncClockSize() {
    const size = state.get('clockSize') || 'medium';
    const clockEl = document.querySelector('.clock');
    if (!clockEl) return;

    const classes = Array.from(clockEl.classList).filter(c => c.startsWith('clock-size-'));
    classes.forEach(c => clockEl.classList.remove(c));

    clockEl.classList.add(`clock-size-${size}`);
  }

  syncColorMode() {
    const mode = state.get('colorMode') || 'system';
    const root = document.documentElement;

    root.removeAttribute('data-color-mode');
    if (mode === 'light' || mode === 'dark') {
      root.setAttribute('data-color-mode', mode);
    } else if (mode === 'auto') {
      // Auto based on hour (6 AM - 6 PM = light, else dark)
      const h = new Date().getHours();
      const isDay = h >= 6 && h < 18;
      root.setAttribute('data-color-mode', isDay ? 'light' : 'dark');
    }
  }

  syncCustomTheme() {
    const theme = state.get('theme');
    if (theme !== 'custom') return;

    const custom = state.get('customTheme') || {};
    const root = document.documentElement;

    if (custom.bg) root.style.setProperty('--custom-bg', custom.bg);
    if (custom.caseBg) root.style.setProperty('--custom-case-bg', custom.caseBg);
    if (custom.faceBg) root.style.setProperty('--custom-face-bg', custom.faceBg);
    if (custom.textPrimary) root.style.setProperty('--custom-text-primary', custom.textPrimary);
    if (custom.textSecondary) root.style.setProperty('--custom-text-secondary', custom.textSecondary);
    if (custom.border) root.style.setProperty('--custom-border', custom.border);
    if (custom.handHour) root.style.setProperty('--custom-hand-hour', custom.handHour);
    if (custom.handMin) root.style.setProperty('--custom-hand-min', custom.handMin);
    if (custom.handSec) root.style.setProperty('--custom-hand-sec', custom.handSec);
    if (custom.accent) root.style.setProperty('--custom-accent', custom.accent);
    if (custom.shadow) root.style.setProperty('--custom-shadow', custom.shadow);
  }

  syncAccessibility() {
    const a11y = state.get('accessibility') || {};
    const body = document.body;

    body.classList.toggle('a11y-high-contrast', Boolean(a11y.highContrast));
    body.classList.toggle('a11y-reduced-motion', Boolean(a11y.reducedMotion));
    body.classList.toggle('a11y-large-text', Boolean(a11y.largeText));
  }
}
