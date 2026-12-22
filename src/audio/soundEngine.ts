/**
 * Studio-grade procedural Web Audio & Pixar-Style Animated English Voice Engine
 * for Fluff's Magic Snow Globe.
 * Features warm shimmer reverb, master dynamics compression, multi-partial acoustic
 * celesta/harp/bell synthesis, sleigh-bell percussion, filtered firework bursts, and
 * neural Gemini 3.8 Studio Voice (/api/tts) with soft, childlike Pixar character warmth.
 */

import { classifyFluffSpeechMood, type FluffSpeechMood } from '../game/globeState';
import type { StudyLanguage } from '../i18n/types';
import type { TtsMode } from '../types/snowGlobe';
import { findStaticVoiceUrl } from './staticVoiceLookup';

type SpeakingListener = (speaking: boolean) => void;
type VoiceErrorListener = (error: string | null) => void;

export interface SpeakOptions {
  lang?: StudyLanguage;
  mode?: TtsMode;
  mood?: FluffSpeechMood;
  bypassVoiceToggle?: boolean;
  /** Used for Intro Video narration so the story video ALWAYS has spoken audio even if Free Tier TTS is rate-limited */
  allowNaturalSpeechFallback?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

function cleanSpeechText(raw: string): string {
  // Preserve Unicode letters (áéíóúñãõçêô), numbers, and Spanish/Portuguese punctuation
  return raw
    .replace(/[^\p{L}\p{N}\s!?.,'¡¿…-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetSend: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private voiceEnabled = true;

  private ringTimer: number | null = null;
  private jingleTimer: number | null = null;
  private ambientTimer: number | null = null;
  private introScoreTimers: number[] = [];

  private speakingListeners = new Set<SpeakingListener>();
  private voiceErrorListeners = new Set<VoiceErrorListener>();

  // Neural Pixar Voice state & caches
  private wavBytesCache = new Map<string, ArrayBuffer>();
  private inFlightFetches = new Map<string, Promise<ArrayBuffer>>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activeBlobUrl: string | null = null;
  private activeAbort: AbortController | null = null;
  private activeOnEnd: (() => void) | null = null;
  private speechSeq = 0;
  private currentLang: StudyLanguage = 'en';
  private preloadedLangs = new Set<StudyLanguage>();

  public setLanguage(lang: StudyLanguage) {
    if (this.currentLang !== lang) {
      this.stopSpeech();
      this.currentLang = lang;
    }
  }

  public getLanguage(): StudyLanguage {
    return this.currentLang;
  }

  public onSpeakingChange(listener: SpeakingListener): () => void {
    this.speakingListeners.add(listener);
    return () => {
      this.speakingListeners.delete(listener);
    };
  }

  public onVoiceError(listener: VoiceErrorListener): () => void {
    this.voiceErrorListeners.add(listener);
    return () => {
      this.voiceErrorListeners.delete(listener);
    };
  }

  private emitSpeaking(active: boolean) {
    this.speakingListeners.forEach((fn) => fn(active));
  }

  private emitVoiceError(error: string | null) {
    this.voiceErrorListeners.forEach((fn) => fn(error));
  }

  public ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.82;

      // Dedicated Warm Pixar Vocal Bus (gentle clarity & soft silky air)
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = 1.18;

      const voiceHighPass = this.ctx.createBiquadFilter();
      voiceHighPass.type = 'highpass';
      voiceHighPass.frequency.value = 95;

      const voiceAirShelf = this.ctx.createBiquadFilter();
      voiceAirShelf.type = 'highshelf';
      voiceAirShelf.frequency.value = 4400;
      voiceAirShelf.gain.value = 1.8;

      this.voiceBus.connect(voiceHighPass);
      voiceHighPass.connect(voiceAirShelf);
      voiceAirShelf.connect(compressor);

      // Lush dual-tap warm shimmer delay network (warm hall ambience at minimal CPU)
      this.wetSend = this.ctx.createGain();
      this.wetSend.gain.value = 0.34;

      const delayA = this.ctx.createDelay(0.5);
      delayA.delayTime.value = 0.135;
      const delayB = this.ctx.createDelay(0.5);
      delayB.delayTime.value = 0.215;

      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 2800;

      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.32;

      this.wetSend.connect(delayA);
      this.wetSend.connect(delayB);
      delayA.connect(warmFilter);
      delayB.connect(warmFilter);
      warmFilter.connect(compressor);
      warmFilter.connect(feedback);
      feedback.connect(delayA);

      this.dryGain.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 1.5);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private routeNode(node: AudioNode, sendReverb = true) {
    if (!this.dryGain) return;
    node.connect(this.dryGain);
    if (sendReverb && this.wetSend) {
      node.connect(this.wetSend);
    }
  }

  /** Rich multi-partial Celesta / Magical Bell note */
  private playCelestaNote(freq: number, startTime: number, dur: number, vol = 0.14) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;

    const partials: Array<[number, number, number]> = [
      [1, 1.0, dur],
      [2, 0.28, dur * 0.65],
      [3.01, 0.11, dur * 0.42],
      [4.04, 0.04, dur * 0.25],
    ];

    partials.forEach(([ratio, weight, pDur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = ratio === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * ratio, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol * weight, startTime + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + pDur);

      osc.connect(gain);
      this.routeNode(gain, true);
      osc.start(startTime);
      osc.stop(startTime + pDur + 0.04);
    });
  }

  /** Warm plucked harp / pizzicato string note */
  private playWarmPluck(freq: number, startTime: number, dur: number, vol = 0.1) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, startTime + dur * 0.8);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.routeNode(gain, true);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  /** Crisp sleigh-bell shimmer percussion hit */
  private playSleighBell(startTime: number, vol = 0.045) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || this.muted) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6400 + Math.random() * 1400, startTime);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);

    src.connect(bp);
    bp.connect(gain);
    this.routeNode(gain, true);
    src.start(startTime, Math.random() * 1.2, 0.16);
  }

  /** Lush fairy-tale harp & celesta cascade when fixing an item */
  public playFix() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.055;
      this.playCelestaNote(f, t, 0.72, 0.13);
    });
    this.playWarmPluck(261.63, now, 0.85, 0.09);
    this.playWarmPluck(392.0, now + 0.11, 0.8, 0.08);
    this.playSleighBell(now + 0.22, 0.04);
  }

  /** Soft sparkle shimmer for wand clicks / UI delight */
  public playSparkle() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const base = 1174.66 + Math.random() * 350;
    this.playCelestaNote(base, now, 0.25, 0.045);
    this.playCelestaNote(base * 1.25, now + 0.04, 0.22, 0.035);
  }

  /** Dynamic resonant whoosh + playful spring landing for Carrot & Hat swap */
  public playWhoosh() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.28);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.62);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.22);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

    noise.connect(bp);
    bp.connect(nGain);
    this.routeNode(nGain, true);
    noise.start(now, 0, 0.66);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.3);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.56);
    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.linearRampToValueAtTime(0.09, now + 0.14);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(oGain);
    this.routeNode(oGain, true);
    osc.start(now);
    osc.stop(now + 0.6);

    this.playCelestaNote(880, now + 0.58, 0.32, 0.11);
  }

  /** Playful multi-syllable Fluff giggle / squeak */
  public playGiggle() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const chirps = [
      [480, 740, 0.0],
      [560, 880, 0.11],
      [620, 960, 0.22],
    ];
    chirps.forEach(([f1, f2, off]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f1, now + off);
      osc.frequency.exponentialRampToValueAtTime(f2, now + off + 0.085);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.11, now + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.105);
      osc.connect(g);
      this.routeNode(g, true);
      osc.start(now + off);
      osc.stop(now + off + 0.12);
    });
  }

  /** Realistic crystalline Snow Globe Shake + chaotic whimsical slide */
  public playMixUp() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 6; i++) {
      this.playSleighBell(now + i * 0.095, 0.06);
      this.playCelestaNote(680 + (i % 3) * 210 + Math.random() * 90, now + i * 0.08, 0.14, 0.06);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now + 0.2);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.52);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.68);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.94);

    g.gain.setValueAtTime(0.001, now + 0.2);
    g.gain.linearRampToValueAtTime(0.12, now + 0.26);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

    osc.connect(g);
    this.routeNode(g, true);
    osc.start(now + 0.2);
    osc.stop(now + 1.0);
  }

  /** Realistic firework sub-boom + sparkling crackle shower */
  public playFirework() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.32);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    sub.connect(subGain);
    this.routeNode(subGain, true);
    sub.start(now);
    sub.stop(now + 0.36);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + Math.random() * 900, now);
    bp.Q.value = 1.1;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(bp);
    bp.connect(nGain);
    this.routeNode(nGain, true);
    noise.start(now, Math.random() * 0.8, 0.44);

    for (let i = 0; i < 4; i++) {
      this.playCelestaNote(1500 + Math.random() * 900, now + 0.06 + i * 0.05, 0.22, 0.04);
    }
  }

  /** Joyous orchestral brass + glockenspiel fanfare for Student Medals */
  public playFanfare() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const melody: Array<[number, number, number]> = [
      [523.25, 0.0, 0.2],
      [659.25, 0.16, 0.2],
      [783.99, 0.32, 0.22],
      [1046.5, 0.5, 0.9],
    ];
    melody.forEach(([f, off, dur]) => {
      this.playCelestaNote(f, now + off, dur + 0.25, 0.16);
      this.playWarmPluck(f * 0.5, now + off, dur + 0.2, 0.12);
    });
    [523.25, 659.25, 783.99, 1318.51].forEach((f, i) => {
      this.playCelestaNote(f, now + 0.52 + i * 0.03, 1.0, 0.085);
    });
    this.playSleighBell(now + 0.52, 0.055);
  }

  /** Crisp bubble pop SFX for Challenge 1 & Challenge 5 */
  public playPop() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.065);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    this.routeNode(g, false);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Dramatic icy crystal FREEZE chime for Challenge 3 & Freeze Dance */
  public playFreeze() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const freqs = [1760, 1396.91, 1046.5, 2093];
    freqs.forEach((f, idx) => {
      this.playCelestaNote(f, now + idx * 0.03, 0.45, 0.11);
    });
    this.playSleighBell(now, 0.07);
  }

  /** Tactile wooden dice rattle for Challenge 1 */
  public playDiceRoll() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      this.playWarmPluck(280 + i * 65 + Math.random() * 60, now + i * 0.055, 0.09, 0.08);
    }
  }

  /** Crisp wooden peg click for Challenge 3 Action Wheel */
  public playWheelTick() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    this.playWarmPluck(720 + Math.random() * 120, now, 0.06, 0.065);
  }

  /** Musical pitched fairy-light chime for Challenge 6 colour sequence */
  public playBulbNote(bulbNumber: number) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = scale[(bulbNumber - 1) % scale.length] ?? 523.25;
    this.playCelestaNote(freq, ctx.currentTime, 0.42, 0.15);
  }

  /** Gentle marimba/celesta holiday ringtone for Incoming Call */
  public startRing() {
    this.stopRing();
    const playPattern = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      this.playCelestaNote(659.25, now, 0.35, 0.095);
      this.playCelestaNote(783.99, now + 0.16, 0.35, 0.095);
      this.playCelestaNote(1046.5, now + 0.32, 0.52, 0.105);
      this.playCelestaNote(783.99, now + 0.54, 0.4, 0.075);
    };
    playPattern();
    this.ringTimer = window.setInterval(playPattern, 2100);
  }

  public stopRing() {
    if (this.ringTimer !== null) {
      window.clearInterval(this.ringTimer);
      this.ringTimer = null;
    }
  }

  /** Cozy subtle fireplace crackle tick in the background cabin */
  public startFireplaceAmbience() {
    this.stopFireplaceAmbience();
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer) return;
      if (Math.random() > 0.45) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1800 + Math.random() * 2400;
      hp.Q.value = 2.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.018 * (0.5 + Math.random() * 0.7), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      src.connect(hp);
      hp.connect(g);
      this.routeNode(g, false);
      src.start(now, Math.random() * 1.5, 0.04);
    }, 420);
  }

  public stopFireplaceAmbience() {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  /** Festive multi-voice Jingle Bells music-box + pizzicato bass + sleigh bells */
  public startPartyMusic() {
    this.stopPartyMusic();
    const ctx = this.ensure();
    if (!ctx) return;

    const melody: Array<[number, number]> = [
      [659.25, 261.63], [659.25, 0], [659.25, 196.0], [0, 0],
      [659.25, 261.63], [659.25, 0], [659.25, 196.0], [0, 0],
      [659.25, 261.63], [783.99, 0], [523.25, 196.0], [587.33, 0],
      [659.25, 261.63], [0, 0], [0, 196.0], [0, 0],
      [698.46, 174.61], [698.46, 0], [698.46, 220.0], [698.46, 0],
      [698.46, 261.63], [659.25, 0], [659.25, 196.0], [659.25, 0],
      [659.25, 146.83], [587.33, 0], [587.33, 196.0], [659.25, 0],
      [587.33, 196.0], [0, 0], [783.99, 246.94], [0, 0],
    ];

    let step = 0;
    this.jingleTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const [lead, bass] = melody[step % melody.length];
      if (lead > 0) {
        this.playCelestaNote(lead, now, 0.34, 0.095);
      }
      if (bass > 0) {
        this.playWarmPluck(bass, now, 0.42, 0.085);
      }
      if (step % 2 === 1) {
        this.playSleighBell(now, 0.032);
      }
      step++;
    }, 205);
  }

  public stopPartyMusic() {
    if (this.jingleTimer !== null) {
      window.clearInterval(this.jingleTimer);
      this.jingleTimer = null;
    }
  }

  /** Fetch & cache studio Pixar WAV from /api/tts with browser CacheStorage + deduplication */
  private async fetchPixarWav(
    text: string,
    mode: TtsMode,
    mood: FluffSpeechMood,
    lang: StudyLanguage,
    signal?: AbortSignal
  ): Promise<ArrayBuffer | null> {
    const cacheKey = `pixar-v3::${lang}::${mode}::${mood}::${text.toLowerCase()}`;
    const cached = this.wavBytesCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const cacheUrl = `/__fluff_tts_cache_v3__/${encodeURIComponent(cacheKey)}`;

    let pending = this.inFlightFetches.get(cacheKey);
    if (!pending) {
      pending = (async (): Promise<ArrayBuffer> => {
        // 1. Check bundled static studio MP3 clips first (0ms CDN latency, $0 API quota!)
        const staticUrl = findStaticVoiceUrl(text, lang);
        if (staticUrl) {
          try {
            const staticRes = await fetch(staticUrl, { cache: 'force-cache' });
            if (staticRes.ok) {
              const staticBytes = await staticRes.arrayBuffer();
              if (staticBytes.byteLength > 256) {
                this.wavBytesCache.set(cacheKey, staticBytes);
                return staticBytes;
              }
            }
          } catch {
            // Fall through to live /api/tts if static asset fetch fails
          }
        }

        // 2. Check persistent browser CacheStorage (zero network/API calls across reloads)
        if (typeof caches !== 'undefined') {
          try {
            const store = await caches.open('fluff-pixar-voice-v3');
            const hit = await store.match(cacheUrl);
            if (hit) {
              const bytes = await hit.arrayBuffer();
              if (bytes.byteLength > 44) {
                this.wavBytesCache.set(cacheKey, bytes);
                return bytes;
              }
            }
          } catch {
            // Ignore CacheStorage unavailable in restricted iframes
          }
        }

        const timeoutCtrl = new AbortController();
        const timerId = window.setTimeout(() => timeoutCtrl.abort(), 9000);
        let res: Response;
        try {
          res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, mode, mood, lang }),
            signal: timeoutCtrl.signal,
          });
        } catch {
          return new ArrayBuffer(0);
        } finally {
          window.clearTimeout(timerId);
        }

        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          // Server signaled temporary rate-limit/fallback cleanly with 200 OK
          return new ArrayBuffer(0);
        }

        if (!res.ok) {
          return new ArrayBuffer(0);
        }

        const bytes = await res.arrayBuffer();
        if (bytes.byteLength <= 44) {
          return new ArrayBuffer(0);
        }
        this.wavBytesCache.set(cacheKey, bytes);

        if (typeof caches !== 'undefined') {
          try {
            const store = await caches.open('fluff-pixar-voice-v3');
            await store.put(
              cacheUrl,
              new Response(bytes.slice(0), {
                headers: { 'Content-Type': 'audio/wav' },
              })
            );
          } catch {
            // Ignore CacheStorage quota/iframe errors
          }
        }

        return bytes;
      })().finally(() => {
        this.inFlightFetches.delete(cacheKey);
      });
      this.inFlightFetches.set(cacheKey, pending);
    }

    if (!signal) {
      const buf = await pending;
      return buf.byteLength > 44 ? buf : null;
    }

    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
      signal.addEventListener('abort', onAbort, { once: true });
      pending!
        .then((b) => {
          signal.removeEventListener('abort', onAbort);
          resolve(b);
        })
        .catch((err) => {
          signal.removeEventListener('abort', onAbort);
          reject(err);
        });
    });
    return buf.byteLength > 44 ? buf : null;
  }

  /**
   * Sparkling 8-second Pixar-style Christmas Music-Box & Harp Score for the Intro Story Video.
   * Runs 100% locally in Web Audio so the intro video is NEVER silent.
   */
  public startIntroVideoScore() {
    this.stopIntroVideoScore();
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Playful festive celesta + harp story progression synced to the 7.5s snow globe video
    const events: Array<{ delayMs: number; notes: number[]; duration: number; vol: number; harp?: boolean }> = [
      // Beat 0 (0.0s - 2.3s): Magical wonder opening chord & twinkling celesta motif
      { delayMs: 40, notes: [523.25, 659.25, 783.99, 1046.5], duration: 1.1, vol: 0.085, harp: true },
      { delayMs: 420, notes: [1046.5], duration: 0.55, vol: 0.075 },
      { delayMs: 740, notes: [1174.66], duration: 0.5, vol: 0.07 },
      { delayMs: 1060, notes: [1318.51], duration: 0.65, vol: 0.08 },
      { delayMs: 1520, notes: [1567.98], duration: 0.75, vol: 0.075 },
      { delayMs: 1960, notes: [1318.51, 987.77], duration: 0.6, vol: 0.07 },
      // Beat 1 (2.35s - 4.6s): Silly snow-globe shake & playful magic swirl
      { delayMs: 2400, notes: [440, 523.25, 659.25, 880], duration: 0.9, vol: 0.085, harp: true },
      { delayMs: 2850, notes: [987.77], duration: 0.45, vol: 0.07 },
      { delayMs: 3200, notes: [880.0], duration: 0.45, vol: 0.07 },
      { delayMs: 3560, notes: [783.99], duration: 0.55, vol: 0.075 },
      { delayMs: 4050, notes: [659.25, 987.77], duration: 0.65, vol: 0.075 },
      // Beat 2 (4.65s - 7.4s): Hopeful Christmas adventure call-to-action finale
      { delayMs: 4720, notes: [587.33, 739.99, 880, 1174.66], duration: 1.0, vol: 0.085, harp: true },
      { delayMs: 5220, notes: [1046.5], duration: 0.48, vol: 0.075 },
      { delayMs: 5620, notes: [1174.66], duration: 0.48, vol: 0.075 },
      { delayMs: 6040, notes: [1318.51], duration: 0.55, vol: 0.08 },
      { delayMs: 6520, notes: [523.25, 659.25, 783.99, 1046.5, 1567.98], duration: 1.35, vol: 0.09, harp: true },
    ];

    events.forEach((ev) => {
      const id = window.setTimeout(() => {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        ev.notes.forEach((freq, idx) => {
          if (!this.ctx) return;
          const start = now + (ev.harp ? idx * 0.055 : 0);
          const osc = this.ctx.createOscillator();
          const overtone = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const overGain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          overtone.type = 'triangle';
          overtone.frequency.setValueAtTime(freq * 2, start);

          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(ev.vol, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + ev.duration);

          overGain.gain.setValueAtTime(0.0001, start);
          overGain.gain.linearRampToValueAtTime(ev.vol * 0.25, start + 0.015);
          overGain.gain.exponentialRampToValueAtTime(0.0001, start + ev.duration * 0.65);

          osc.connect(gain);
          overtone.connect(overGain);
          overGain.connect(gain);
          this.routeNode(gain, true);

          osc.start(start);
          overtone.start(start);
          osc.stop(start + ev.duration + 0.05);
          overtone.stop(start + ev.duration + 0.05);
        });
      }, ev.delayMs);
      this.introScoreTimers.push(id);
    });
  }

  public stopIntroVideoScore() {
    this.introScoreTimers.forEach((id) => window.clearTimeout(id));
    this.introScoreTimers = [];
  }

  /** Selects only a soft, warm, natural OS voice (strictly skipping robotic espeak/festival voices) */
  private pickSoftNaturalVoice(lang: StudyLanguage): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const prefix = lang === 'es' ? 'es' : lang === 'pt' ? 'pt' : 'en';
    const preferredRegion = lang === 'es' ? /es-(419|mx|us|co|ar|cl|pe)/i : lang === 'pt' ? /pt-br/i : /en-gb/i;
    const warmNames = /google|natural|neural|premium|enhanced|paulina|m[oó]nica|sofia|sabina|luciana|maria|samantha|serena|martha|karen|victoria|siri/i;
    const roboticNames = /espeak|festival|mbrola|flite|pico|eloquence|reed|shelley|grandpa|grandma|eddy|flo|rocko|sandy/i;

    const candidates = voices.filter((v) => {
      const l = (v.lang || '').toLowerCase();
      return l.startsWith(prefix) && !roboticNames.test(v.name || '');
    });
    if (candidates.length === 0) return null;

    const score = (v: SpeechSynthesisVoice): number => {
      let s = 0;
      if (preferredRegion.test(v.lang || '')) s += 5;
      if (warmNames.test(v.name || '')) s += 6;
      if (/female|mujer|feminina/i.test(v.name || '')) s += 2;
      if (v.localService === false) s += 2; // Cloud neural voices on Chrome/Edge
      return s;
    };

    candidates.sort((a, b) => score(b) - score(a));
    return candidates[0] ?? null;
  }

  /** Soft natural voice fallback used ONLY when Gemini Neural TTS is temporarily rate-limited on Intro Video */
  private speakWithNaturalFallback(
    text: string,
    lang: StudyLanguage,
    mood: FluffSpeechMood,
    mySeq: number,
    options: SpeakOptions
  ): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    const voice = this.pickSoftNaturalVoice(lang);
    if (!voice) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = voice;
      utter.lang = voice.lang || (lang === 'es' ? 'es-419' : lang === 'pt' ? 'pt-BR' : 'en-GB');
      utter.pitch = mood === 'celebrate' ? 1.24 : 1.16;
      utter.rate = 0.96;
      utter.volume = this.muted ? 0 : 0.95;

      utter.onstart = () => {
        if (mySeq === this.speechSeq) {
          this.emitSpeaking(true);
          options.onStart?.();
        }
      };
      const done = () => {
        if (mySeq === this.speechSeq) {
          this.activeOnEnd = null;
          this.emitSpeaking(false);
          options.onEnd?.();
        }
      };
      utter.onend = done;
      utter.onerror = done;

      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  /** Cute, soft, musical Pixar-creature vocal chirp (NEVER robotic speechSynthesis!) */
  private playPixarCreatureChirp(mood: FluffSpeechMood, mySeq: number, options: SpeakOptions) {
    const ctx = this.ensure();
    this.emitSpeaking(true);
    options.onStart?.();

    if (ctx && !this.muted) {
      const now = ctx.currentTime;
      const pattern =
        mood === 'celebrate'
          ? [
              [520, 780, 0.0],
              [660, 990, 0.14],
              [784, 1175, 0.28],
            ]
          : mood === 'oops'
            ? [
                [640, 440, 0.0],
                [520, 720, 0.16],
              ]
            : [
                [540, 760, 0.0],
                [620, 860, 0.14],
              ];

      pattern.forEach(([f1, f2, off]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f1, now + off);
        osc.frequency.exponentialRampToValueAtTime(f2, now + off + 0.11);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(0.11, now + off + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
        osc.connect(g);
        this.routeNode(g, true);
        osc.start(now + off);
        osc.stop(now + off + 0.16);
      });
    }

    window.setTimeout(() => {
      if (mySeq === this.speechSeq) {
        this.activeOnEnd = null;
        this.emitSpeaking(false);
        options.onEnd?.();
      }
    }, 680);
  }

  /** Pre-warm priority lines (such as intro video beats) and await completion */
  public async preloadPriorityLines(
    lines: readonly string[],
    lang: StudyLanguage = this.currentLang
  ): Promise<void> {
    if (typeof window === 'undefined') return;
    const queue = lines.map(cleanSpeechText).filter((s) => s.length > 0);
    for (const text of queue) {
      try {
        const mood = classifyFluffSpeechMood(text);
        await this.fetchPixarWav(text, 'fluff', mood, lang);
      } catch {
        break;
      }
    }
  }

  /** Gently pre-warm core Fluff phrases in the background for instant playback in class */
  public preloadLines(lines: readonly string[], lang: StudyLanguage = this.currentLang) {
    if (typeof window === 'undefined' || this.preloadedLangs.has(lang)) return;
    this.preloadedLangs.add(lang);

    const queue = lines.map(cleanSpeechText).filter((s) => s.length > 0);

    void (async () => {
      for (const text of queue) {
        try {
          const mood = classifyFluffSpeechMood(text);
          await this.fetchPixarWav(text, 'fluff', mood, lang);
          await new Promise((r) => window.setTimeout(r, 260));
        } catch {
          // Stop quiet preloading if network/API is unavailable
          break;
        }
      }
    })();
  }

  /** Soft, animated, childlike Pixar Studio Voice via Gemini 3.8 TTS (ES / PT / EN) */
  public async speak(text: string, options: SpeakOptions = {}): Promise<boolean> {
    if (this.muted) {
      options.onEnd?.();
      return false;
    }
    if (!this.voiceEnabled && !options.bypassVoiceToggle) {
      options.onEnd?.();
      return false;
    }
    if (typeof window === 'undefined') {
      options.onEnd?.();
      return false;
    }

    const clean = cleanSpeechText(text);
    if (!clean) {
      options.onEnd?.();
      return false;
    }

    const lang: StudyLanguage = options.lang ?? this.currentLang;
    const mode: TtsMode = options.mode ?? 'fluff';
    const mood: FluffSpeechMood = options.mood ?? classifyFluffSpeechMood(clean);

    this.stopSpeech();
    const mySeq = ++this.speechSeq;
    const abort = new AbortController();
    this.activeAbort = abort;
    this.activeOnEnd = options.onEnd ?? null;

    // Gentle pitch lift (~1.15 semitones) turns Zephyr into a tiny, soft, bubbly Pixar creature
    const playbackRate = mode === 'fluff' ? 1.07 : 1.0;

    try {
      const wavBytes = await this.fetchPixarWav(clean, mode, mood, lang, abort.signal);
      if (mySeq !== this.speechSeq || this.muted) {
        return false;
      }

      if (!wavBytes) {
        if (options.allowNaturalSpeechFallback) {
          const spokeNatural = this.speakWithNaturalFallback(clean, lang, mood, mySeq, options);
          if (spokeNatural) return true;
        }
        this.playPixarCreatureChirp(mood, mySeq, options);
        return false;
      }

      this.emitVoiceError(null);
      const ctx = this.ensure();

      if (ctx && this.voiceBus) {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        // Always copy ArrayBuffer because decodeAudioData detaches its input buffer
        const audioBuf = await ctx.decodeAudioData(wavBytes.slice(0));
        if (mySeq !== this.speechSeq || this.muted) {
          return false;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.playbackRate.value = playbackRate;
        source.connect(this.voiceBus);

        this.activeSource = source;
        this.emitSpeaking(true);
        options.onStart?.();

        await new Promise<void>((resolve) => {
          source.onended = () => {
            if (this.activeSource === source) {
              this.activeSource = null;
              this.activeOnEnd = null;
              this.emitSpeaking(false);
              options.onEnd?.();
            }
            resolve();
          };
          source.start(0);
        });
        return true;
      }

      // Fallback HTMLAudio playback if AudioContext is unavailable
      const blobUrl = URL.createObjectURL(new Blob([wavBytes], { type: 'audio/wav' }));
      const audio = new Audio(blobUrl);
      const pitchable = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchable.preservesPitch = false;
      pitchable.webkitPreservesPitch = false;
      audio.playbackRate = playbackRate;
      audio.volume = this.muted ? 0 : 1;

      this.activeHtmlAudio = audio;
      this.activeBlobUrl = blobUrl;

      await new Promise<void>((resolve) => {
        const finish = () => {
          if (this.activeHtmlAudio === audio) {
            this.activeHtmlAudio = null;
            this.activeOnEnd = null;
            this.emitSpeaking(false);
            options.onEnd?.();
          }
          if (this.activeBlobUrl === blobUrl) {
            URL.revokeObjectURL(blobUrl);
            this.activeBlobUrl = null;
          }
          resolve();
        };

        audio.onplay = () => {
          this.emitSpeaking(true);
          options.onStart?.();
        };
        audio.onended = finish;
        audio.onerror = finish;
        audio.play().catch(finish);
      });
      return true;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return false;
      }
      const message = err instanceof Error ? err.message : 'Unable to play studio voice.';
      console.warn('[Fluff Pixar Voice]', message);
      this.emitVoiceError(message);
      if (mySeq === this.speechSeq) {
        this.activeOnEnd = null;
        this.emitSpeaking(false);
        options.onEnd?.();
      }
      return false;
    }
  }

  /** Backward-compatible alias for speak() using the active study language */
  public speakEnglish(text: string, options: SpeakOptions = {}): Promise<boolean> {
    return this.speak(text, options);
  }

  public stopSpeech() {
    this.speechSeq += 1;

    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }

    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.activeSource = null;
    }

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
      } catch {
        // Ignore pause errors
      }
      this.activeHtmlAudio = null;
    }

    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }

    if (this.activeOnEnd) {
      const cb = this.activeOnEnd;
      this.activeOnEnd = null;
      cb();
    }

    this.emitSpeaking(false);
  }

  public setMuted(next: boolean) {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
    if (next) {
      this.stopSpeech();
      this.stopIntroVideoScore();
    }
  }

  public setVoiceEnabled(next: boolean) {
    this.voiceEnabled = next;
    if (!next) {
      this.stopSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }
}

export const soundEngine = new SoundEngine();

