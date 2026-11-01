export type SoundscapeId =
  | 'sanctuary-pad'
  | 'gentle-rain'
  | 'mountain-wind'
  | 'ocean-waves'
  | 'still-waters-chord'
  | 'silence';

export interface SoundscapeMeta {
  id: SoundscapeId;
  name: string;
  description: string;
  category: 'procedural' | 'silence';
  license: string;
}

export const SOUNDSCAPES: SoundscapeMeta[] = [
  {
    id: 'sanctuary-pad',
    name: 'Sanctuary Warm Pad',
    description: 'Warm, detuned harmonic drone in D major for prayer & contemplation',
    category: 'procedural',
    license: 'CC0 / Built-in Web Audio Synth',
  },
  {
    id: 'gentle-rain',
    name: 'Gentle Rain',
    description: 'Soft low-pass filtered rainfall soundscape',
    category: 'procedural',
    license: 'CC0 / Built-in Web Audio Synth',
  },
  {
    id: 'ocean-waves',
    name: 'Galilee Ocean Waves',
    description: 'Rhythmic 8-second wave swells for breathing and stillness',
    category: 'procedural',
    license: 'CC0 / Built-in Web Audio Synth',
  },
  {
    id: 'mountain-wind',
    name: 'Horeb Mountain Wind',
    description: 'Slow resonant breeze across high ridges',
    category: 'procedural',
    license: 'CC0 / Built-in Web Audio Synth',
  },
  {
    id: 'still-waters-chord',
    name: 'Still Waters Harp Pad',
    description: 'Fifths and octave harmonic shimmer with gentle movement',
    category: 'procedural',
    license: 'CC0 / Built-in Web Audio Synth',
  },
  {
    id: 'silence',
    name: 'Pure Silence (Bells Only)',
    description: 'Silent meditation timer with start, interval, and completion bells',
    category: 'silence',
    license: 'Public Domain',
  },
];

export type BellPreset =
  | 'gentle-bell'
  | 'singing-bowl'
  | 'morning-chime'
  | 'harp-arpeggio';

export class WebAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private bellGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: Array<ReturnType<typeof setInterval>> = [];
  private masterVolume = 0.75;
  private isDucked = false;
  private currentSoundscape: SoundscapeId | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.bellGain = this.ctx.createGain();

      this.masterGain.gain.value = this.masterVolume;
      this.ambientGain.gain.value = 1.0;
      this.bellGain.gain.value = 0.9;

      this.ambientGain.connect(this.masterGain);
      this.bellGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startSoundscape(id: SoundscapeId): void {
    this.stopSoundscape();
    const ctx = this.ensureContext();
    this.currentSoundscape = id;

    if (id === 'silence' || !this.ambientGain) return;

    this.ambientGain.gain.cancelScheduledValues(ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(0.01, ctx.currentTime);
    const targetGain = this.isDucked ? 0.25 : 1.0;
    this.ambientGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 2.0);

    if (id === 'sanctuary-pad' || id === 'still-waters-chord') {
      const freqs =
        id === 'sanctuary-pad'
          ? [146.83, 220.0, 293.66, 369.99] // D3, A3, D4, F#4
          : [130.81, 196.0, 261.63, 392.0, 493.88]; // Cmaj9

      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const subGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = (Math.random() - 0.5) * 8;

        filter.type = 'lowpass';
        filter.frequency.value = 600;

        subGain.gain.value = 0.14 / freqs.length;

        osc.connect(filter);
        filter.connect(subGain);
        subGain.connect(this.ambientGain);
        osc.start();
        this.activeNodes.push(osc, filter, subGain);
      }
      return;
    }

    // Noise-based procedural soundscapes (rain, wind, ocean)
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 1.8; // Brown/pink warmth
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = ctx.createBiquadFilter();
    const envGain = ctx.createGain();

    if (id === 'gentle-rain') {
      filter.type = 'lowpass';
      filter.frequency.value = 850;
      envGain.gain.value = 0.28;
    } else if (id === 'mountain-wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 3.5;
      envGain.gain.value = 0.35;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    } else if (id === 'ocean-waves') {
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      envGain.gain.value = 0.15;

      const waveLfo = ctx.createOscillator();
      const waveGain = ctx.createGain();
      waveLfo.frequency.value = 0.12; // ~8.3s wave cycle
      waveGain.gain.value = 0.12;
      waveLfo.connect(waveGain);
      waveGain.connect(envGain.gain);
      waveLfo.start();
      this.activeNodes.push(waveLfo, waveGain);
    }

    whiteNoise.connect(filter);
    filter.connect(envGain);
    envGain.connect(this.ambientGain);
    whiteNoise.start();
    this.activeNodes.push(whiteNoise, filter, envGain);
  }

  public stopSoundscape(fadeOutSeconds = 0.5): void {
    for (const timer of this.activeTimers) clearInterval(timer);
    this.activeTimers = [];

    if (!this.ctx || !this.ambientGain || this.activeNodes.length === 0) {
      this.currentSoundscape = null;
      return;
    }

    const nodesToStop = [...this.activeNodes];
    this.activeNodes = [];
    this.currentSoundscape = null;

    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSeconds);

    setTimeout(() => {
      for (const node of nodesToStop) {
        try {
          if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
            (node as AudioScheduledSourceNode).stop();
          }
          node.disconnect();
        } catch {
          // Ignore already stopped nodes
        }
      }
    }, fadeOutSeconds * 1000 + 50);
  }

  /**
   * Ducks background meditation audio to 25% while TTS is speaking,
   * and restores smoothly to 100% when TTS pauses or finishes.
   */
  public setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(ducked ? 0.25 : 1.0, now + 0.6);
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  /**
   * Plays a synthesized bell or alarm chime using Web Audio harmonics.
   */
  public playBell(preset: BellPreset = 'singing-bowl'): void {
    const ctx = this.ensureContext();
    if (!this.bellGain) return;

    const now = ctx.currentTime;

    if (preset === 'harp-arpeggio' || preset === 'morning-chime') {
      const notes =
        preset === 'morning-chime'
          ? [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
          : [440, 554.37, 659.25, 880, 1108.73]; // A4 major triad arpeggio

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;

        const startAt = now + idx * 0.16;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(0.25, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, startAt + 2.6);

        osc.connect(gain);
        gain.connect(this.bellGain!);
        osc.start(startAt);
        osc.stop(startAt + 2.7);
      });
      return;
    }

    // Singing bowl or gentle temple bell
    const partials =
      preset === 'singing-bowl'
        ? [256, 512, 768 * 1.004]
        : [528, 1056, 1584];

    partials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const peak = 0.28 / (i + 1);
      const decay = preset === 'singing-bowl' ? 4.8 : 2.8;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + decay);

      osc.connect(gain);
      gain.connect(this.bellGain!);
      osc.start(now);
      osc.stop(now + decay + 0.1);
    });
  }
}

let singletonAudio: WebAudioEngine | null = null;

export function getAudioEngine(): WebAudioEngine {
  if (!singletonAudio) {
    singletonAudio = new WebAudioEngine();
  }
  return singletonAudio;
}
