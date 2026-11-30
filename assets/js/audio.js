/**
 * Web Audio API Sound Synthesizer for Retro Clock
 * Provides authentic vintage acoustic/electronic sounds with zero external audio assets.
 */
import { state } from './state.js';

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.isInitialized = false;
    this.activeAlarmInterval = null;
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
        this.isInitialized = true;
      }
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }

  ensureContext() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  getMasterVolume() {
    const sounds = state.get('sounds') || {};
    if (!sounds.master) return 0;
    return sounds.masterVolume !== undefined ? sounds.masterVolume : 0.8;
  }

  /**
   * Mechanical Tick / Tock sound
   * @param {boolean} isTock - if true, slightly lower pitch
   */
  playTick(isTock = false) {
    const sounds = state.get('sounds') || {};
    if (!sounds.master || !sounds.tick) return;
    this.ensureContext();
    if (!this.ctx) return;

    const masterVol = this.getMasterVolume();
    const tickVol = (sounds.tickVolume !== undefined ? sounds.tickVolume : 0.3) * masterVol;
    if (tickVol <= 0.001) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    // Noise/click burst simulation with fast pitch decay
    osc.type = 'triangle';
    const baseFreq = isTock ? 420 : 640;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.025);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, t);

    gain.gain.setValueAtTime(tickVol * 0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.03);
  }

  /**
   * Warm Hourly Chime (Vintage grandfather / mantle clock style)
   */
  playHourlyChime() {
    const sounds = state.get('sounds') || {};
    if (!sounds.master || !sounds.hourlyChime) return;
    this.ensureContext();
    if (!this.ctx) return;

    const masterVol = this.getMasterVolume();
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio

    notes.forEach((freq, idx) => {
      const noteTime = t + idx * 0.18;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.linearRampToValueAtTime(0.3 * masterVol, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.8);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.85);
    });
  }

  /**
   * Dual-tone retro electronic alarm beep
   */
  playAlarmBeep() {
    const sounds = state.get('sounds') || {};
    if (!sounds.master || !sounds.alarm) return;
    this.ensureContext();
    if (!this.ctx) return;

    const masterVol = this.getMasterVolume();
    const alarmVol = (sounds.alarmVolume !== undefined ? sounds.alarmVolume : 0.8) * masterVol;
    if (alarmVol <= 0.001) return;

    const t = this.ctx.currentTime;
    
    // Beep 1 (higher)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(880, t); // A5

    gain1.gain.setValueAtTime(0.2 * alarmVol, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.start(t);
    osc1.stop(t + 0.13);

    // Beep 2 (lower)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(1760, t + 0.15); // A6

    gain2.gain.setValueAtTime(0.2 * alarmVol, t + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    osc2.start(t + 0.15);
    osc2.stop(t + 0.3);
  }

  /**
   * Start looping alarm sound until stopped
   */
  startAlarmLoop() {
    this.stopAlarmLoop();
    this.playAlarmBeep();
    this.activeAlarmInterval = setInterval(() => {
      this.playAlarmBeep();
    }, 1000);
  }

  stopAlarmLoop() {
    if (this.activeAlarmInterval) {
      clearInterval(this.activeAlarmInterval);
      this.activeAlarmInterval = null;
    }
  }

  /**
   * Timer Completion Buzz / Chime
   */
  playTimerComplete() {
    const sounds = state.get('sounds') || {};
    if (!sounds.master || !sounds.timer) return;
    this.ensureContext();
    if (!this.ctx) return;

    const masterVol = this.getMasterVolume();
    const t = this.ctx.currentTime;
    const chords = [587.33, 739.99, 880.00]; // D5, F#5, A5

    chords.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.25 * masterVol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  /**
   * Pomodoro phase transition bell (Zen acoustic bell)
   */
  playPomodoroBell() {
    const sounds = state.get('sounds') || {};
    if (!sounds.master || !sounds.pomodoro) return;
    this.ensureContext();
    if (!this.ctx) return;

    const masterVol = this.getMasterVolume();
    const t = this.ctx.currentTime;
    const harmonics = [440, 880, 1320, 1760];

    harmonics.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const amplitude = (0.2 / (idx + 1)) * masterVol;
      gain.gain.setValueAtTime(amplitude, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 2.05);
    });
  }
}

export const audioSystem = new SoundSystem();

// Initialize audio on first user interaction
window.addEventListener('click', () => audioSystem.ensureContext(), { once: true });
window.addEventListener('keydown', () => audioSystem.ensureContext(), { once: true });
window.addEventListener('touchstart', () => audioSystem.ensureContext(), { once: true });
