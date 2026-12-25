/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import { CHRISTMAS_THEME } from '../config/theme';

/**
 * Bulletproof Mobile & WeChat Polyphonic Audio Engine:
 * - Plays the stereo orchestral BGM via a native HTMLAudioElement triggered SYNCHRONOUSLY
 *   inside the user tap gesture (zero async await before .play(), preventing Chrome/Safari/WeChat
 *   autoplay blocking!).
 * - Exposes audio.currentTime directly so the 3.20s tree climax bloom locks tightly to the score.
 * - Layers G-Major consonant harmonic interactive chimes via Web Audio API (unlocked on tap).
 */
export class SoundEngine {
  private bgmEl: HTMLAudioElement | null = null;
  private introEl: HTMLAudioElement | null = null;
  private introFadeTimer = 0;
  private ctx: AudioContext | null = null;
  private sfxMaster: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private isPlayingBgm = false;
  private isMuted = false;

  private readonly gMajorHarmonicPairs: [number, number][] = [
    [392.00, 587.33],   // G4 + D5
    [440.00, 659.25],   // A4 + E5
    [493.88, 739.99],   // B4 + F#5
    [587.33, 880.00],   // D5 + A5
    [659.25, 987.77],   // E5 + B5
    [739.99, 1174.66],  // F#5 + D6
    [783.99, 1174.66],  // G5 + D6
    [987.77, 1479.98],  // B5 + F#6
  ];

  private ensureBgmElement(): HTMLAudioElement {
    if (!this.bgmEl) {
      const audio = new Audio(CHRISTMAS_THEME.bgmUrl);
      audio.preload = 'auto';
      audio.volume = 0.92;
      audio.setAttribute('playsinline', 'true');
      audio.setAttribute('webkit-playsinline', 'true');

      // Seamless musical loop back to main orchestral theme at 3.20s (never restarts intro!)
      audio.addEventListener('timeupdate', () => {
        if (this.isPlayingBgm && audio.currentTime >= CHRISTMAS_THEME.loopEndSec) {
          audio.currentTime = CHRISTMAS_THEME.loopStartSec;
        }
      });
      audio.addEventListener('ended', () => {
        if (this.isPlayingBgm && !this.isMuted) {
          audio.currentTime = CHRISTMAS_THEME.loopStartSec;
          void audio.play().catch(() => {});
        }
      });

      this.bgmEl = audio;
    }
    return this.bgmEl;
  }

  private ensureSfxContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.sfxMaster = this.ctx.createGain();
        this.sfxMaster.gain.value = this.isMuted ? 0 : 1.0;
        this.sfxMaster.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.42;

        this.reverbNode = this.createHallReverb(this.ctx, 2.0);
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.42;
        this.sfxGain.connect(this.sfxMaster);
        this.sfxGain.connect(this.reverbNode);
        this.reverbNode.connect(wetGain);
        wetGain.connect(this.sfxMaster);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createHallReverb(ctx: AudioContext, durationSec: number): ConvolverNode {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const env = Math.exp(-2.6 * t) * (1 - Math.exp(-60 * t));
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private ensureIntroElement(): HTMLAudioElement {
    if (!this.introEl) {
      const audio = new Audio('./audio/christmas-intro.mp3');
      audio.preload = 'auto';
      audio.loop = true;
      audio.volume = 0.78;
      audio.setAttribute('playsinline', 'true');
      audio.setAttribute('webkit-playsinline', 'true');
      this.introEl = audio;
    }
    return this.introEl;
  }

  /**
   * 必须在第一次用户 pointerdown/click 手势内同步调用：
   * iOS Safari / WhatsApp / Telegram / 微信内置浏览器只在用户手势里允许创建并 resume AudioContext。
   */
  public unlockFromGesture(): void {
    try {
      const ctx = this.ensureSfxContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* noop */
    }
  }

  /**
   * Preload main orchestral MP3 + delicate celesta/harp opening prelude MP3!
   * Act 0 plays the crystalline Jingle Bells verse music-box prelude (zero humming drone!),
   * then hands off seamlessly with zero overlap to the full orchestral chorus when user taps the star!
   */
  public preload(): void {
    const el = this.ensureBgmElement();
    el.load();
    const intro = this.ensureIntroElement();
    intro.load();

    // Try opening celesta prelude immediately (succeeds when autoplay is allowed)
    this.tryStartOpeningAmbient();

    // WeChat built-in browser auto-unlock hook!
    const unlockWeChat = () => {
      if (!this.isPlayingBgm && !this.isMuted) {
        this.tryStartOpeningAmbient();
      }
    };
    document.addEventListener('WeixinJSBridgeReady', unlockWeChat, false);
  }

  /** Crystalline G-Major celesta & concert harp Christmas prelude during Act 0 (ZERO drone hum!) */
  public tryStartOpeningAmbient(): void {
    if (this.isMuted || this.isPlayingBgm) return;
    const intro = this.ensureIntroElement();
    if (!intro.paused) return;
    window.clearInterval(this.introFadeTimer);
    intro.muted = this.isMuted;
    intro.volume = 0.78;
    const p = intro.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Browser deferred autoplay until first gesture — stay clean & silent until tap!
      });
    }
  }

  /** Smooth 160ms crossfade-out & hard stop of opening prelude so it NEVER overlaps the tree score! */
  public stopOpeningAmbient(): void {
    const intro = this.introEl;
    if (!intro) return;
    window.clearInterval(this.introFadeTimer);
    if (intro.paused) {
      try { intro.currentTime = 0; } catch { /* noop */ }
      return;
    }
    let vol = intro.volume;
    this.introFadeTimer = window.setInterval(() => {
      vol = Math.max(0, vol - 0.16);
      intro.volume = vol;
      if (vol <= 0.01) {
        window.clearInterval(this.introFadeTimer);
        intro.pause();
        try { intro.currentTime = 0; } catch { /* noop */ }
        intro.volume = 0.78;
      }
    }, 30);
  }

  /** Silky descending celestial sparkle sweep when the opening meteor streaks across the aurora */
  public playMeteorStreakSfx(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Descending ethereal harp/chime cascade
    const notes = [1479.98, 1174.66, 987.77, 739.99, 587.33];
    notes.forEach((f, i) => {
      this.playWarmBellTone(f, now + i * 0.085, 1.35, 0.085 - i * 0.008);
    });
  }

  /** Delicate crystal water-drop chord when the falling star lands on the mirror lake */
  public playMeteorLandingSfx(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [392.0, 587.33, 739.99, 987.77].forEach((f, i) => {
      this.playWarmBellTone(f, now + i * 0.025, 2.2, 0.11);
    });
  }

  /**
   * MUST be called synchronously inside a user pointer/click handler
   * so Chrome, Safari, WeChat, and embedded webviews unlock audio reliably!
   */
  public startOrchestralScore(): void {
    this.ensureSfxContext();
    this.stopOpeningAmbient();
    const audio = this.ensureBgmElement();
    if (this.isPlayingBgm && !audio.paused) return;

    this.isPlayingBgm = true;
    audio.muted = this.isMuted;
    audio.volume = 0.92;
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata not yet loaded; starts at 0 anyway
    }
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Retry cleanly on next touch/click if browser deferred
        const retry = () => {
          if (!this.isMuted && this.bgmEl && this.bgmEl.paused) {
            void this.bgmEl.play().catch(() => {});
          }
          window.removeEventListener('pointerdown', retry);
        };
        window.addEventListener('pointerdown', retry, { once: true });
      });
    }
  }

  public getScoreTime(): number {
    if (!this.bgmEl || !this.isPlayingBgm) return 0;
    return this.bgmEl.currentTime || 0;
  }

  public toggleMute(): boolean {
    const audio = this.ensureBgmElement();
    this.ensureSfxContext();

    // If audio was somehow still paused when user taps the speaker button, resume unmuted!
    if (audio.paused && !this.isMuted) {
      this.isPlayingBgm = true;
      audio.muted = false;
      void audio.play().catch(() => {});
      return false;
    }

    this.isMuted = !this.isMuted;
    audio.muted = this.isMuted;
    if (this.introEl) {
      this.introEl.muted = this.isMuted;
    }
    if (!this.isMuted && audio.paused && this.isPlayingBgm) {
      void audio.play().catch(() => {});
    }
    if (this.sfxMaster && this.ctx) {
      this.sfxMaster.gain.setTargetAtTime(this.isMuted ? 0.0 : 1.0, this.ctx.currentTime, 0.06);
    }
    return this.isMuted;
  }

  public get muted(): boolean {
    return this.isMuted;
  }

  /** Luxury Parisian champagne-sparkler firework bloom + warm G-Major celestial chord */
  public playFireworkBloom(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.62);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const crackle = Math.random() < 0.08 ? 1.0 : 0.22;
      data[i] = (Math.random() * 2 - 1) * crackle * Math.exp(-5.4 * t);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 5600;
    hp.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);

    const chord = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    chord.forEach((f, idx) => {
      this.playWarmBellTone(f, now + idx * 0.028, 2.0, 0.12 - idx * 0.012);
    });
  }

  public playStarChime(index: number, intensity = 0.7): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const pair = this.gMajorHarmonicPairs[Math.abs(index) % this.gMajorHarmonicPairs.length];
    const vol = Math.min(0.24, 0.09 + intensity * 0.13);

    pair.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      harm.frequency.setValueAtTime(freq * 2.002, now);

      const hGain = ctx.createGain();
      hGain.gain.value = 0.14;

      const v = idx === 0 ? vol : vol * 0.56;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(v, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      osc.connect(gain);
      harm.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now + idx * 0.012);
      harm.start(now + idx * 0.012);
      osc.stop(now + 1.55);
      harm.stop(now + 1.55);
    });
  }

  public playUnwrapMagic(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [392.0, 493.88, 587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((freq, i) => {
      this.playWarmBellTone(freq, ctx.currentTime + i * 0.055, 1.8, 0.14 - i * 0.01);
    });
  }

  public playLaunchWish(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const chord = [392.0, 493.88, 587.33, 739.99, 987.77, 1174.66];
    chord.forEach((freq, i) => {
      this.playWarmBellTone(freq, ctx.currentTime + i * 0.048, 2.2, 0.15);
    });
  }

  public playEchoChord(): void {
    if (this.isMuted) return;
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 987.77].forEach((freq, i) => {
      this.playWarmBellTone(freq, now + i * 0.035, 1.7, 0.13);
    });
  }

  public playDustSparkle(normY: number): void {
    if (this.isMuted) return;
    const idx = Math.floor(Math.max(0, Math.min(0.99, normY)) * this.gMajorHarmonicPairs.length);
    this.playStarChime(idx, 0.35);
  }

  private playWarmBellTone(freq: number, startTime: number, dur: number, vol: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    const g2 = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2.0, startTime);
    g2.gain.value = 0.22;

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.sfxGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.05);
    osc2.stop(startTime + dur + 0.05);
  }
}

export const soundEngine = new SoundEngine();
