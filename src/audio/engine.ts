import {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  BiquadFilterNode,
  GainNode,
  OscillatorNode,
} from 'react-native-audio-api';

import type { BackgroundId } from './programs';

export type BeatMode = 'binaural' | 'isochronic';

export type Mix = {
  /** 0..1 */
  beat: number;
  solfeggio: number;
  background: number;
};

const FADE_SEC = 4;
const PAUSE_FADE_SEC = 0.35;
const MODE_FADE_SEC = 1.5;

/**
 * Real-time tone generator.
 *
 * Binaural: two sine tones, hard-panned left/right, `carrier ± beat/2`.
 * Isochronic: one carrier tone whose amplitude pulses at the beat frequency,
 * audible on a phone speaker without stereo separation.
 * Both chains run at once and are cross-faded, so the mode can change
 * mid-session (headphones plugged in or out) without a gap.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private pauseToken = 0;

  private beatBus!: GainNode;
  private binauralGain!: GainNode;
  private isoGain!: GainNode;
  private oscL!: OscillatorNode;
  private oscR!: OscillatorNode;
  private isoCarrier!: OscillatorNode;
  private isoAm!: GainNode;
  private lfo!: OscillatorNode;

  private solfBus!: GainNode;
  private solfOscs: { osc: OscillatorNode; gain: GainNode; hz: number }[] = [];

  private bgBus!: GainNode;
  private bgNodes: { stop: () => void } | null = null;

  private noiseCache = new Map<string, AudioBuffer>();

  private carrier = 200;
  /** Fundamental of the singing-bowl background; chakra programs tune it to their note. */
  private bowlRoot = 110;
  private beat = 6;
  private mode: BeatMode = 'binaural';
  private mix: Mix = { beat: 0.7, solfeggio: 0.35, background: 0.4 };

  get running() {
    return this.ctx != null;
  }

  private noBeat = false;

  async start(opts: {
    carrier: number;
    beat: number;
    mode: BeatMode;
    solfeggio: number[];
    background: BackgroundId;
    mix: Mix;
    bowl?: number;
    /** no brainwave beat at all: only Solfeggio and/or background */
    noBeat?: boolean;
  }) {
    await this.stop(0);
    this.bowlRoot = opts.bowl ?? 110;
    this.noBeat = !!opts.noBeat;
    const ctx = new AudioContext();
    this.ctx = ctx;
    if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
    this.carrier = opts.carrier;
    this.beat = opts.beat;
    this.mode = opts.mode;
    this.mix = opts.mix;

    const now = ctx.currentTime;
    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(0.9, now + FADE_SEC);
    this.master.connect(ctx.destination);

    // Beat layer
    this.beatBus = ctx.createGain();
    this.beatBus.gain.value = this.noBeat ? 0 : this.curve(opts.mix.beat) * 0.5;
    this.beatBus.connect(this.master);

    this.binauralGain = ctx.createGain();
    this.isoGain = ctx.createGain();
    this.binauralGain.gain.value = opts.mode === 'binaural' ? 1 : 0;
    this.isoGain.gain.value = opts.mode === 'isochronic' ? 1 : 0;
    this.binauralGain.connect(this.beatBus);
    this.isoGain.connect(this.beatBus);

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -1;
    panR.pan.value = 1;
    this.oscL = ctx.createOscillator();
    this.oscR = ctx.createOscillator();
    this.oscL.type = 'sine';
    this.oscR.type = 'sine';
    this.oscL.frequency.value = this.carrier - this.beat / 2;
    this.oscR.frequency.value = this.carrier + this.beat / 2;
    this.oscL.connect(panL);
    this.oscR.connect(panR);
    panL.connect(this.binauralGain);
    panR.connect(this.binauralGain);

    // Isochronic: carrier * (0.5 + 0.5 * pulse(beat))
    this.isoCarrier = ctx.createOscillator();
    this.isoCarrier.type = 'sine';
    this.isoCarrier.frequency.value = this.carrier;
    this.isoAm = ctx.createGain();
    this.isoAm.gain.value = 0.5;
    this.isoCarrier.connect(this.isoAm);
    this.isoAm.connect(this.isoGain);

    this.lfo = ctx.createOscillator();
    this.lfo.setPeriodicWave(this.softSquare(ctx));
    this.lfo.frequency.value = this.beat;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.5;
    this.lfo.connect(lfoDepth);
    lfoDepth.connect(this.isoAm.gain);

    this.oscL.start();
    this.oscR.start();
    this.isoCarrier.start();
    this.lfo.start();

    // Solfeggio layer
    this.solfBus = ctx.createGain();
    this.solfBus.gain.value = this.curve(opts.mix.solfeggio) * 0.25;
    this.solfBus.connect(this.master);
    this.setSolfeggio(opts.solfeggio);

    // Background layer
    this.bgBus = ctx.createGain();
    this.bgBus.gain.value = this.curve(opts.mix.background) * 0.6;
    this.bgBus.connect(this.master);
    this.setBackground(opts.background);
  }

  /** Short fade out before suspending, so pausing never clicks. */
  async pause() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const token = ++this.pauseToken;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + PAUSE_FADE_SEC);
    await new Promise((r) => setTimeout(r, PAUSE_FADE_SEC * 1000 + 40));
    // a resume during the fade wins: don't suspend under it
    if (token === this.pauseToken && this.ctx === ctx) await ctx.suspend().catch(() => undefined);
  }

  /** Resumes silent and fades back in. */
  async resume() {
    const ctx = this.ctx;
    if (!ctx) return;
    ++this.pauseToken;
    if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.9, now + PAUSE_FADE_SEC);
  }

  /** Fades out and releases the audio context. */
  async stop(fadeSec = FADE_SEC) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.ctx = null;
    if (fadeSec > 0 && ctx.state === 'running') {
      const now = ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0, now + fadeSec);
      await new Promise((r) => setTimeout(r, fadeSec * 1000 + 100));
    }
    this.bgNodes?.stop();
    this.bgNodes = null;
    this.solfOscs = [];
    try {
      await ctx.close();
    } catch {
      // already closed
    }
  }

  setBeat(hz: number, rampSec = 0.5) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.beat = hz;
    const t = ctx.currentTime + rampSec;
    this.oscL.frequency.linearRampToValueAtTime(this.carrier - hz / 2, t);
    this.oscR.frequency.linearRampToValueAtTime(this.carrier + hz / 2, t);
    this.lfo.frequency.linearRampToValueAtTime(hz, t);
  }

  setCarrier(hz: number, rampSec = 0.5) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.carrier = hz;
    const t = ctx.currentTime + rampSec;
    this.oscL.frequency.linearRampToValueAtTime(hz - this.beat / 2, t);
    this.oscR.frequency.linearRampToValueAtTime(hz + this.beat / 2, t);
    this.isoCarrier.frequency.linearRampToValueAtTime(hz, t);
  }

  /** Cross-fades between binaural and isochronic without stopping. */
  setMode(mode: BeatMode) {
    const ctx = this.ctx;
    this.mode = mode;
    if (!ctx) return;
    const now = ctx.currentTime;
    const ramp = (g: GainNode, v: number) => {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(v, now + MODE_FADE_SEC);
    };
    ramp(this.binauralGain, mode === 'binaural' ? 1 : 0);
    ramp(this.isoGain, mode === 'isochronic' ? 1 : 0);
  }

  setMix(mix: Mix) {
    const ctx = this.ctx;
    this.mix = mix;
    if (!ctx) return;
    const t = ctx.currentTime + 0.15;
    this.beatBus.gain.linearRampToValueAtTime(this.noBeat ? 0 : this.curve(mix.beat) * 0.5, t);
    this.solfBus.gain.linearRampToValueAtTime(this.curve(mix.solfeggio) * 0.25, t);
    this.bgBus.gain.linearRampToValueAtTime(this.curve(mix.background) * 0.6, t);
  }

  setSolfeggio(freqs: number[]) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const same = freqs.length === this.solfOscs.length && freqs.every((hz, i) => this.solfOscs[i].hz === hz);
    if (same) return;
    // fade old tones out
    for (const s of this.solfOscs) {
      s.gain.gain.cancelScheduledValues(now);
      s.gain.gain.setValueAtTime(s.gain.gain.value, now);
      s.gain.gain.linearRampToValueAtTime(0, now + 3);
      s.osc.stop(now + 3.1);
    }
    this.solfOscs = freqs.map((hz) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1 / Math.max(1, freqs.length), now + 3);
      osc.connect(gain);
      gain.connect(this.solfBus);
      osc.start();
      return { osc, gain, hz };
    });
  }

  setBackground(id: BackgroundId) {
    const ctx = this.ctx;
    if (!ctx) return;
    const old = this.bgNodes;
    this.bgNodes = id === 'none' ? null : this.buildBackground(ctx, id);
    old?.stop();
  }

  /** A soft gong at the end of a session. */
  gong() {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    [1, 2.76, 5.4].forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = 196 * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.25 / (i + 1), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 6);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 6.2);
    });
  }

  // ---------------------------------------------------------------------------

  /** Perceptual volume curve for sliders. */
  private curve(v: number) {
    return Math.pow(Math.min(1, Math.max(0, v)), 2);
  }

  /** Odd harmonics give a rounded pulse, which reads as a clear isochronic beat. */
  private softSquare(ctx: AudioContext) {
    const n = 8;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k += 2) imag[k] = (4 / (Math.PI * k)) * 0.9;
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  private noise(ctx: AudioContext, color: 'white' | 'pink' | 'brown'): AudioBuffer {
    const key = `${color}-${ctx.sampleRate}`;
    const cached = this.noiseCache.get(key);
    if (cached) return cached;
    const seconds = 6;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = new Float32Array(length);
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0,
        last = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        if (color === 'white') {
          data[i] = w * 0.5;
        } else if (color === 'pink') {
          // Paul Kellet's refined method
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        } else {
          last = (last + 0.02 * w) / 1.02;
          data[i] = last * 3.5;
        }
      }
      // short crossfade so the loop point does not click
      const fade = Math.floor(ctx.sampleRate * 0.05);
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[length - fade + i] * (1 - t);
      }
      buffer.copyToChannel(data, ch);
    }
    this.noiseCache.set(key, buffer);
    return buffer;
  }

  private buildBackground(ctx: AudioContext, id: BackgroundId): { stop: () => void } {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(1, now + 3);
    out.connect(this.bgBus);
    const sources: (OscillatorNode | AudioBufferSourceNode)[] = [];
    const timers: ReturnType<typeof setInterval>[] = [];

    const noiseSource = (
      color: 'white' | 'pink' | 'brown',
      filter?: { type: BiquadFilterNode['type']; hz: number; q?: number },
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise(ctx, color);
      src.loop = true;
      let node: GainNode | BiquadFilterNode | AudioBufferSourceNode = src;
      if (filter) {
        const f = ctx.createBiquadFilter();
        f.type = filter.type;
        f.frequency.value = filter.hz;
        f.Q.value = filter.q ?? 0.7;
        src.connect(f);
        node = f;
      }
      sources.push(src);
      src.start();
      return node;
    };

    const swell = (target: GainNode, rateHz: number, depth: number) => {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rateHz;
      const d = ctx.createGain();
      d.gain.value = depth;
      lfo.connect(d);
      d.connect(target.gain);
      lfo.start();
      sources.push(lfo);
    };

    const drone = (partials: [number, number][], shimmer = 0.07) => {
      const g = ctx.createGain();
      g.gain.value = 0.6;
      for (const [hz, amp] of partials) {
        const osc = ctx.createOscillator();
        osc.frequency.value = hz;
        const pg = ctx.createGain();
        pg.gain.value = amp;
        osc.connect(pg);
        pg.connect(g);
        osc.start();
        sources.push(osc);
      }
      swell(g, shimmer, 0.3);
      g.connect(out);
    };

    switch (id) {
      case 'white':
        noiseSource('white', { type: 'lowpass', hz: 9000 }).connect(out);
        break;
      case 'pink':
        noiseSource('pink').connect(out);
        break;
      case 'brown':
        noiseSource('brown').connect(out);
        break;
      case 'rain':
        noiseSource('pink', { type: 'highpass', hz: 600 }).connect(out);
        break;
      case 'ocean': {
        const g = ctx.createGain();
        g.gain.value = 0.55;
        noiseSource('brown', { type: 'lowpass', hz: 900 }).connect(g);
        swell(g, 0.09, 0.45);
        g.connect(out);
        break;
      }
      case 'forest': {
        const g = ctx.createGain();
        g.gain.value = 0.6;
        noiseSource('pink', { type: 'bandpass', hz: 1800, q: 0.4 }).connect(g);
        swell(g, 0.05, 0.3);
        g.connect(out);
        break;
      }
      case 'cafe':
        noiseSource('pink', { type: 'lowpass', hz: 1400 }).connect(out);
        break;
      case 'night': {
        const g = ctx.createGain();
        g.gain.value = 0.7;
        noiseSource('brown', { type: 'lowpass', hz: 450 }).connect(g);
        swell(g, 0.04, 0.2);
        g.connect(out);
        break;
      }
      case 'bowls': {
        // Singing bowl: inharmonic partials (measured ratios of hand-hammered bowls ≈ 1 : 2.71 : 5.15 : 8.4),
        // each paired with a twin a fraction of a Hz away, which gives the slow "wah-wah" beating of a real bowl.
        const f = this.bowlRoot;
        drone(
          [
            [f, 0.14],
            [f + 0.7, 0.1],
            [f * 2.71, 0.06],
            [f * 2.71 + 1.1, 0.04],
            [f * 5.15, 0.02],
          ],
          0.05,
        );
        const strike = () => {
          const t = ctx.currentTime;
          [
            [1, 0.3, 14],
            [2.71, 0.16, 10],
            [5.15, 0.07, 6],
            [8.4, 0.03, 3.5],
          ].forEach(([ratio, amp, decay]) => {
            for (const detune of [0, 0.6 + ratio * 0.3]) {
              const osc = ctx.createOscillator();
              osc.frequency.value = f * ratio + detune;
              const g = ctx.createGain();
              g.gain.setValueAtTime(0, t);
              g.gain.linearRampToValueAtTime(amp / 2, t + 0.008);
              g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
              osc.connect(g);
              g.connect(out);
              osc.start(t);
              osc.stop(t + decay + 0.1);
            }
          });
        };
        strike();
        timers.push(setInterval(strike, 12000));
        break;
      }
      case 'pad':
        drone(
          [
            [130.81, 0.14],
            [196, 0.1],
            [261.63, 0.08],
            [329.63, 0.05],
            [131.6, 0.1],
          ],
          0.08,
        );
        break;
      case 'bells':
        drone(
          [
            [523.25, 0.05],
            [523.25 * 2.4, 0.025],
            [659.25, 0.04],
            [784, 0.03],
          ],
          0.2,
        );
        break;
      default:
        break;
    }

    return {
      stop: () => {
        timers.forEach(clearInterval);
        const t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0, t + 2);
        for (const s of sources) {
          try {
            s.stop(t + 2.1);
          } catch {
            // already stopped
          }
        }
      },
    };
  }
}
