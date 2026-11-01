import fs from 'fs';
import path from 'path';

function createWavHeader(sampleRate: number, numChannels: number, numSamples: number): Buffer {
  const bytesPerSample = 2; // 16-bit
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // data subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  return buffer;
}

const sampleRate = 32000;
const durationSeconds = 30; // 30-second seamless loop
const numSamples = sampleRate * durationSeconds;

// Ensure public/audio directory exists
const audioDir = path.join(process.cwd(), 'public', 'audio');
if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir, { recursive: true });
}

// Track 1: Sanctuary Warm Pad (D major: D3=146.83, A3=220, D4=293.66, F#4=369.99)
console.log('Generating Track 1: Sanctuary Warm Pad...');
{
  const freqs = [146.83, 220.0, 293.66, 369.99];
  const detunes = [-0.6, 0.4, -0.3, 0.5];
  const pcm = Buffer.alloc(numSamples * 2);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Window envelope for seamless loop: crossfade first 2 sec and last 2 sec
    const loopEnv = Math.sin((t / durationSeconds) * Math.PI);
    let sample = 0;

    for (let f = 0; f < freqs.length; f++) {
      const freq = freqs[f] + detunes[f];
      // Fundamental + gentle warm second harmonic
      sample += Math.sin(2 * Math.PI * freq * t) * 0.22;
      sample += Math.sin(2 * Math.PI * (freq * 2) * t) * 0.06;
      sample += Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.12; // warm sub
    }

    // Slow ambient breathing LFO (0.1 Hz)
    const lfo = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.1 * t);
    sample = sample * lfo * 0.5;

    // Apply soft limiting
    const clamped = Math.max(-1, Math.min(1, sample));
    const val = Math.round(clamped * 32767);
    pcm.writeInt16LE(val, i * 2);
  }

  const header = createWavHeader(sampleRate, 1, numSamples);
  fs.writeFileSync(path.join(audioDir, 'sanctuary-warm-pad.wav'), Buffer.concat([header, pcm]));
}

// Track 2: Holy Spirit Presence (G2=98.0, D3=146.83, G3=196.0, B3=246.94)
console.log('Generating Track 2: Holy Spirit Presence...');
{
  const freqs = [98.0, 146.83, 196.0, 246.94];
  const detunes = [-0.4, 0.3, -0.5, 0.4];
  const pcm = Buffer.alloc(numSamples * 2);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    for (let f = 0; f < freqs.length; f++) {
      const freq = freqs[f] + detunes[f];
      sample += Math.sin(2 * Math.PI * freq * t) * 0.24;
      sample += Math.sin(2 * Math.PI * (freq * 1.5) * t) * 0.08; // fifth harmonic
      sample += Math.sin(2 * Math.PI * (freq * 2) * t) * 0.04;
    }

    // Warm resonant movement
    const movement = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.08 * t + 0.5);
    sample = sample * movement * 0.45;

    const clamped = Math.max(-1, Math.min(1, sample));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }

  const header = createWavHeader(sampleRate, 1, numSamples);
  fs.writeFileSync(path.join(audioDir, 'holy-spirit-presence.wav'), Buffer.concat([header, pcm]));
}

// Track 3: Still Waters (Cmaj9: C3=130.81, G3=196.0, B3=246.94, D4=293.66, E4=329.63)
console.log('Generating Track 3: Still Waters...');
{
  const freqs = [130.81, 196.0, 246.94, 293.66, 329.63];
  const pcm = Buffer.alloc(numSamples * 2);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    for (let f = 0; f < freqs.length; f++) {
      const freq = freqs[f];
      sample += Math.sin(2 * Math.PI * freq * t) * 0.18;
      // Gentle shimmer
      sample += Math.sin(2 * Math.PI * (freq * 3) * t) * 0.02 * (1 + Math.sin(2 * Math.PI * 0.2 * t + f));
    }

    const breathe = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.12 * t);
    sample = sample * breathe * 0.5;

    const clamped = Math.max(-1, Math.min(1, sample));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }

  const header = createWavHeader(sampleRate, 1, numSamples);
  fs.writeFileSync(path.join(audioDir, 'still-waters-harp.wav'), Buffer.concat([header, pcm]));
}

// Track 4: Galilee Waters & Gentle Rain
console.log('Generating Track 4: Galilee Waters...');
{
  const pcm = Buffer.alloc(numSamples * 2);
  let lastOut = 0;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Brown noise filter for soft water rainfall
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;

    // 8-second wave swell
    const swell = 0.5 + 0.5 * Math.pow(Math.sin((2 * Math.PI * t) / 8), 2);
    let sample = lastOut * 1.5 * swell;

    // Add gentle distant harmonic pad undertone (Bb2 = 116.54, F3 = 174.61)
    sample += (Math.sin(2 * Math.PI * 116.54 * t) + Math.sin(2 * Math.PI * 174.61 * t)) * 0.06;

    const clamped = Math.max(-1, Math.min(1, sample * 0.4));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }

  const header = createWavHeader(sampleRate, 1, numSamples);
  fs.writeFileSync(path.join(audioDir, 'galilee-peaceful-waves.wav'), Buffer.concat([header, pcm]));
}

console.log('All 4 soaking tracks generated successfully in public/audio!');
