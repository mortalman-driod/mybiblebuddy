import {
  type SynthesisConfig,
  type VoxChronosVoicePersona,
  type VoxChronosAccentProfile,
  VOXCHRONOS_PERSONAS,
  VOXCHRONOS_ACCENTS,
  VOXCHRONOS_EMOTIONS,
} from './voxchronos-voices';

export interface DocumentNormalizerOptions {
  repairPdfHyphens?: boolean;
  stripVerseNumbers?: boolean;
  expandBibleCitations?: boolean;
  stripAcademicBrackets?: boolean;
  insertBreathAtParagraphs?: boolean;
}

/**
 * Complete 66-book Old & New Testament abbreviation + full book name dictionary,
 * supporting both Arabic (1, 2, 3) and Roman numeral (I, II, III) prefixes.
 */
export const BIBLE_BOOK_EXPANSIONS: Record<string, string> = {
  // Old Testament (39 Books)
  'Gen(?:esis)?\\.?': 'Genesis',
  'Exod(?:us)?\\.?|Ex\\.?': 'Exodus',
  'Lev(?:iticus)?\\.?': 'Leviticus',
  'Num(?:bers)?\\.?': 'Numbers',
  'Deut(?:eronomy)?\\.?': 'Deuteronomy',
  'Josh(?:ua)?\\.?': 'Joshua',
  'Judg(?:es)?\\.?': 'Judges',
  'Ruth\\.?': 'Ruth',
  '(?:1|I)\\s*Sam(?:uel)?\\.?': 'First Samuel',
  '(?:2|II)\\s*Sam(?:uel)?\\.?': 'Second Samuel',
  '(?:1|I)\\s*(?:Kgs|Kings)\\.?': 'First Kings',
  '(?:2|II)\\s*(?:Kgs|Kings)\\.?': 'Second Kings',
  '(?:1|I)\\s*(?:Chr|Chron(?:icles)?)\\.?': 'First Chronicles',
  '(?:2|II)\\s*(?:Chr|Chron(?:icles)?)\\.?': 'Second Chronicles',
  'Ezra\\.?': 'Ezra',
  'Neh(?:emiah)?\\.?': 'Nehemiah',
  'Esth(?:er)?\\.?': 'Esther',
  'Job\\.?': 'Job',
  'Ps(?:a|alm|alms)?\\.?': 'Psalm',
  'Prov(?:erbs)?\\.?': 'Proverbs',
  'Eccl(?:esiastes)?\\.?': 'Ecclesiastes',
  'Song(?:\\s+of\\s+Solomon)?\\.?|Cant\\.?': 'Song of Solomon',
  'Isa(?:iah)?\\.?': 'Isaiah',
  'Jer(?:emiah)?\\.?': 'Jeremiah',
  'Lam(?:entations)?\\.?': 'Lamentations',
  'Ezek(?:iel)?\\.?': 'Ezekiel',
  'Dan(?:iel)?\\.?': 'Daniel',
  'Hos(?:ea)?\\.?': 'Hosea',
  'Joel\\.?': 'Joel',
  'Amos\\.?': 'Amos',
  'Obad(?:iah)?\\.?': 'Obadiah',
  'Jonah\\.?': 'Jonah',
  'Mic(?:ah)?\\.?': 'Micah',
  'Nah(?:um)?\\.?': 'Nahum',
  'Hab(?:akkuk)?\\.?': 'Habakkuk',
  'Zeph(?:aniah)?\\.?': 'Zephaniah',
  'Hag(?:gai)?\\.?': 'Haggai',
  'Zech(?:ariah)?\\.?': 'Zechariah',
  'Mal(?:achi)?\\.?': 'Malachi',
  // New Testament (27 Books)
  'Matt(?:hew)?\\.?|Mt\\.?': 'Matthew',
  'Mark\\.?|Mk\\.?': 'Mark',
  'Luke\\.?|Lk\\.?': 'Luke',
  'John\\.?|Jn\\.?': 'John',
  'Acts\\.?': 'Acts',
  'Rom(?:ans)?\\.?': 'Romans',
  '(?:1|I)\\s*Cor(?:inthians)?\\.?': 'First Corinthians',
  '(?:2|II)\\s*Cor(?:inthians)?\\.?': 'Second Corinthians',
  'Gal(?:atians)?\\.?': 'Galatians',
  'Eph(?:esians)?\\.?': 'Ephesians',
  'Phil(?:ippians)?\\.?': 'Philippians',
  'Col(?:ossians)?\\.?': 'Colossians',
  '(?:1|I)\\s*Thess(?:alonians)?\\.?': 'First Thessalonians',
  '(?:2|II)\\s*Thess(?:alonians)?\\.?': 'Second Thessalonians',
  '(?:1|I)\\s*Tim(?:othy)?\\.?': 'First Timothy',
  '(?:2|II)\\s*Tim(?:othy)?\\.?': 'Second Timothy',
  'Titus\\.?': 'Titus',
  'Phlm\\.?|Philem(?:on)?\\.?': 'Philemon',
  'Heb(?:rews)?\\.?': 'Hebrews',
  'Jas\\.?|James\\.?': 'James',
  '(?:1|I)\\s*Pet(?:er)?\\.?': 'First Peter',
  '(?:2|II)\\s*Pet(?:er)?\\.?': 'Second Peter',
  '(?:1|I)\\s*John\\.?': 'First John',
  '(?:2|II)\\s*John\\.?': 'Second John',
  '(?:3|III)\\s*John\\.?': 'Third John',
  'Jude\\.?': 'Jude',
  'Rev(?:elation)?\\.?': 'Revelation',
};

/**
 * Normalizes text for holy scripture and PDF reading
 * - Smooths broken PDF line-break hyphens and running page headers
 * - Expands scripture citations across all 66 books, Roman numerals, and verse ranges
 * - Strips raw verse numbers ([71:1], [1], bare verse numbers)
 * - Normalizes all-caps LORD and GOD
 * - Replaces typographic ligatures
 */
export function normalizeDocumentText(
  rawText: string,
  options: DocumentNormalizerOptions = {}
): string {
  const opts: Required<DocumentNormalizerOptions> = {
    repairPdfHyphens: options.repairPdfHyphens !== false,
    stripVerseNumbers: options.stripVerseNumbers !== false,
    expandBibleCitations: options.expandBibleCitations !== false,
    stripAcademicBrackets: options.stripAcademicBrackets !== false,
    insertBreathAtParagraphs: Boolean(options.insertBreathAtParagraphs),
  };

  let text = rawText || '';

  // 1. Unicode typographic ligatures
  text = text
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl');

  // 2. Repair PDF line-break hyphens (e.g., 'sanc-\n tuary' -> 'sanctuary') & running page footers
  if (opts.repairPdfHyphens) {
    text = text.replace(/([a-zA-Z])-\s*\r?\n\s*([a-z])/g, '$1$2');
    text = text.replace(/\bPage\s+\d+\s+of\s+\d+\b/gi, '');
    text = text.replace(/^\s*-\s*\d+\s*-\s*$/gm, '');
  }

  // 3. Expand all 66 Bible books + Roman numerals + en-dash/em-dash/hyphen verse ranges
  if (opts.expandBibleCitations) {
    for (const [pattern, fullBook] of Object.entries(BIBLE_BOOK_EXPANSIONS)) {
      const regex = new RegExp(
        `\\b(?:${pattern})\\s+(\\d+):(\\d+)(?:[-–—](\\d+))?\\b`,
        'g'
      );
      text = text.replace(regex, (_match, ch, v1, v2) => {
        if (v2) {
          return `${fullBook} chapter ${ch}, verses ${v1} through ${v2}`;
        }
        return `${fullBook} chapter ${ch}, verse ${v1}`;
      });
    }
    // Expand standalone v. / vv. references (e.g., "vv. 4-7" -> "verses 4 through 7", "v. 3" -> "verse 3")
    text = text.replace(/\bvv\.\s*(\d+)[-–—](\d+)\b/gi, 'verses $1 through $2');
    text = text.replace(/\bv\.\s*(\d+)\b/gi, 'verse $1');
  }

  // 4. Strip inline Scripture verse numbers ([71:1], [1], and bare leading verse numbers before capital letters)
  if (opts.stripVerseNumbers) {
    text = text.replace(/\[\d+:\d+\]/g, ' ');
    text = text.replace(/(?:^|\s)\d+:\d+(?=\s+[A-Z])/g, ' ');
    text = text.replace(/(?:^|(?<=[.!?;:\n]))\s*\[\d{1,3}\](?=\s+[A-Z"'\u201C\u2018])/gm, ' ');
    text = text.replace(/(?:^|\n)\s*\d{1,3}\s+(?=[A-Z"'\u201C\u2018])/g, '\n');
  }

  // 5. Normalize all-caps liturgical LORD / GOD in scripture so vocal engine never spells out L-O-R-D
  text = text.replace(/\bLORD\b/g, 'Lord');
  text = text.replace(/\bGOD\b/g, 'God');

  // 6. Strip academic / footnote reference numbers like [1] or [1, 2]
  if (opts.stripAcademicBrackets) {
    text = text.replace(/\[\d+(?:\s*,\s*\d+)*\]/g, '');
  }

  // 7. Natural paragraph pauses / breath marks
  if (opts.insertBreathAtParagraphs) {
    text = text.replace(/\bSelah\./g, 'Selah. <breath>');
    text = text.replace(/\r?\n\s*\r?\n+/g, ' <breath> ');
  } else {
    text = text.replace(/\r?\n\s*\r?\n+/g, '\n\n');
  }

  // 8. Collapse unnecessary whitespace
  text = text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n /g, '\n')
    .trim();

  return text;
}

/**
 * Compiles a rich synthesis payload with persona register, regional accent prosody, and emotional modulation
 */
export function compileSynthesisPayload(
  config: SynthesisConfig
): {
  persona: VoxChronosVoicePersona;
  accent: VoxChronosAccentProfile;
  internalVoiceCode: string;
  styleDirective: string;
  decoratedText: string;
  tempoMultiplier: number;
} {
  const persona =
    VOXCHRONOS_PERSONAS.find((v) => v.id === config.voiceId) ||
    VOXCHRONOS_PERSONAS[0];
  const accent =
    VOXCHRONOS_ACCENTS.find((a) => a.id === config.accentId) ||
    VOXCHRONOS_ACCENTS[0];
  const preset =
    VOXCHRONOS_EMOTIONS[config.emotion?.presetId] ||
    VOXCHRONOS_EMOTIONS.sacred_liturgical;

  const tempoMultiplier = Math.max(0.5, Math.min(2.0, config.tempoMultiplier || 1.0));
  const estimatedWpm = Math.round(150 * tempoMultiplier);

  const warmth = config.emotion?.warmth ?? preset.defaultValues.warmth;
  const intensity = config.emotion?.intensity ?? preset.defaultValues.intensity;
  const expressiveness = config.emotion?.expressiveness ?? preset.defaultValues.expressiveness;
  const crispness = config.emotion?.crispness ?? preset.defaultValues.crispness;

  const warmthDescriptor =
    warmth >= 75
      ? 'rich warm chest resonance'
      : warmth <= 35
      ? 'cool analytical tone'
      : 'balanced vocal warmth';

  const intensityDescriptor =
    intensity >= 75
      ? 'high emotional presence and projection'
      : intensity <= 35
      ? 'understated, subdued dynamic intensity'
      : 'measured, controlled emotional intensity';

  const expressivenessDescriptor =
    expressiveness >= 75
      ? 'melodic pitch contour and expressive phrasing'
      : expressiveness <= 35
      ? 'steady, reverent pitch level'
      : 'natural prosodic variation';

  const crispnessDescriptor =
    crispness >= 80
      ? 'ultra-crisp consonant articulation'
      : 'smooth legato consonant transitions';

  const tempoDirective =
    tempoMultiplier === 1.0
      ? 'Speak at a natural, reverent 150 WPM studio cadence.'
      : `Adjust speaking tempo to ${tempoMultiplier.toFixed(2)}x (${estimatedWpm} WPM) while preserving natural vocal formant pitch.`;

  const styleDirective = [
    `${persona.gender === 'female' ? 'Female' : 'Male'} ${persona.registerLabel} voice.`,
    accent.directivePrompt,
    `Vocal Dynamics: ${preset.styleKeywords}; ${intensityDescriptor}, ${warmthDescriptor}, ${expressivenessDescriptor}, and ${crispnessDescriptor}.`,
    tempoDirective,
  ].join(' ');

  return {
    persona,
    accent,
    internalVoiceCode: persona.internalVoiceCode,
    styleDirective,
    decoratedText: config.scriptText.trim(),
    tempoMultiplier,
  };
}

/**
 * Creates a valid RIFF WAV buffer from 16-bit mono PCM samples
 */
export function createWavFromPcm16(
  pcmSamples: Int16Array,
  sampleRate = 24000
): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmSamples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < pcmSamples.length; i++, offset += 2) {
    view.setInt16(offset, pcmSamples[i], true);
  }

  return new Uint8Array(buffer);
}

/**
 * Guarantees that any returned audio byte buffer (whether already a RIFF WAVE container,
 * an MP3 audio bitstream, or raw 24kHz 16-bit signed little-endian PCM audio/L16) is
 * properly handled without corrupting compressed audio frames into buzzing PCM noise.
 */
export function ensureValidWavBytes(rawBytes: Uint8Array, sampleRate = 24000): Uint8Array {
  // 1. Already a valid RIFF WAVE file
  if (
    rawBytes.byteLength >= 44 &&
    rawBytes[0] === 0x52 && // 'R'
    rawBytes[1] === 0x49 && // 'I'
    rawBytes[2] === 0x46 && // 'F'
    rawBytes[3] === 0x46 && // 'F'
    rawBytes[8] === 0x57 && // 'W'
    rawBytes[9] === 0x41 && // 'A'
    rawBytes[10] === 0x56 && // 'V'
    rawBytes[11] === 0x45 // 'E'
  ) {
    return rawBytes;
  }

  // 2. Already a valid MP3 audio stream (starts with ID3 tag or MP3 frame sync word 0xFFE / 0xFFF)
  // NEVER wrap compressed MP3 bytes in a WAV PCM container, which causes loud buzzing/humming!
  if (
    rawBytes.byteLength >= 4 &&
    ((rawBytes[0] === 0x49 && rawBytes[1] === 0x44 && rawBytes[2] === 0x33) ||
      (rawBytes[0] === 0xff && (rawBytes[1] & 0xe0) === 0xe0))
  ) {
    return rawBytes;
  }

  // 3. Raw 16-bit PCM audio (audio/L16) from Gemini or raw DSP: wrap with standard RIFF header
  const evenLength = rawBytes.byteLength - (rawBytes.byteLength % 2);
  const sampleCount = evenLength / 2;
  const pcm = new Int16Array(sampleCount);
  const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, evenLength);
  for (let i = 0; i < sampleCount; i++) {
    pcm[i] = view.getInt16(i * 2, true);
  }
  return createWavFromPcm16(pcm, sampleRate);
}

/**
 * Creates an HTML5-ready Audio Blob with the precise MIME type so mobile Safari and Chrome
 * decode it with zero transcoding delay and zero audio distortion.
 */
export function createAudioBlob(
  rawBytes: Uint8Array,
  sampleRate = 24000
): { blob: Blob; mimeType: string } {
  // RIFF WAVE
  if (
    rawBytes.byteLength >= 44 &&
    rawBytes[0] === 0x52 &&
    rawBytes[1] === 0x49 &&
    rawBytes[2] === 0x46 &&
    rawBytes[3] === 0x46
  ) {
    return {
      blob: new Blob([rawBytes.buffer as ArrayBuffer], { type: 'audio/wav' }),
      mimeType: 'audio/wav',
    };
  }

  // MP3 Audio
  if (
    rawBytes.byteLength >= 4 &&
    ((rawBytes[0] === 0x49 && rawBytes[1] === 0x44 && rawBytes[2] === 0x33) ||
      (rawBytes[0] === 0xff && (rawBytes[1] & 0xe0) === 0xe0))
  ) {
    return {
      blob: new Blob([rawBytes.buffer as ArrayBuffer], { type: 'audio/mpeg' }),
      mimeType: 'audio/mpeg',
    };
  }

  // Wrapped PCM WAVE
  const validWav = ensureValidWavBytes(rawBytes, sampleRate);
  return {
    blob: new Blob([validWav.buffer as ArrayBuffer], { type: 'audio/wav' }),
    mimeType: 'audio/wav',
  };
}

/**
 * Stitches multiple 24kHz 16-bit mono WAV buffers into a single seamless RIFF WAVE file
 * with an 8ms cosine fade-in/fade-out at segment boundaries and a natural inter-clause
 * breath pause (default 160ms) so full devotionals and Bible chapters never truncate or click.
 */
export function stitchMultipleWavBuffers(
  wavBuffers: Uint8Array[],
  interChunkPauseMs = 160,
  sampleRate = 24000
): Uint8Array {
  if (wavBuffers.length === 0) {
    return createWavFromPcm16(new Int16Array(0), sampleRate);
  }
  if (wavBuffers.length === 1) {
    return ensureValidWavBytes(wavBuffers[0], sampleRate);
  }

  const pauseSamples = Math.max(0, Math.floor((interChunkPauseMs / 1000) * sampleRate));
  const fadeSamples = Math.min(192, Math.floor(0.008 * sampleRate)); // 8ms smooth zero-crossing taper

  const pcmSegments: Int16Array[] = wavBuffers.map((raw) => {
    const validWav = ensureValidWavBytes(raw, sampleRate);
    const payloadByteLen = Math.max(0, validWav.byteLength - 44);
    const evenByteLen = payloadByteLen - (payloadByteLen % 2);
    const count = evenByteLen / 2;
    const samples = new Int16Array(count);
    const view = new DataView(validWav.buffer, validWav.byteOffset + 44, evenByteLen);
    for (let i = 0; i < count; i++) {
      samples[i] = view.getInt16(i * 2, true);
    }
    // Apply gentle 8ms fade-in and fade-out to eliminate inter-segment boundary clicks
    const actualFade = Math.min(fadeSamples, Math.floor(count / 4));
    for (let i = 0; i < actualFade; i++) {
      const gain = 0.5 * (1 - Math.cos((Math.PI * i) / actualFade));
      samples[i] = Math.round(samples[i] * gain);
      samples[count - 1 - i] = Math.round(samples[count - 1 - i] * gain);
    }
    return samples;
  });

  let totalSamples = 0;
  for (let i = 0; i < pcmSegments.length; i++) {
    totalSamples += pcmSegments[i].length;
    if (i < pcmSegments.length - 1) totalSamples += pauseSamples;
  }

  const merged = new Int16Array(totalSamples);
  let writePtr = 0;
  for (let i = 0; i < pcmSegments.length; i++) {
    merged.set(pcmSegments[i], writePtr);
    writePtr += pcmSegments[i].length;
    if (i < pcmSegments.length - 1) {
      writePtr += pauseSamples;
    }
  }

  return createWavFromPcm16(merged, sampleRate);
}

/**
 * Fallback to browser Web Speech API if neural audio download or decoding fails
 */
export function speakWithNativeSpeechFallback(
  text: string,
  persona: VoxChronosVoicePersona,
  accent: VoxChronosAccentProfile,
  tempoMultiplier: number,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) setTimeout(onEnd, 1200);
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const cleanText = text
      .replace(/<[^>]+>/g, ' ')
      .replace(/\|[^|]+\|/g, ' ')
      .trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = accent.localeCode || 'en-GB';
    utterance.rate = Math.max(0.5, Math.min(2.0, tempoMultiplier));
    utterance.pitch = persona.gender === 'female' ? 1.08 : 0.88;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const langPrefix = (accent.localeCode || 'en').split('-')[0].toLowerCase();
      const genderHint = persona.gender;
      const matched =
        voices.find(
          (v) =>
            v.lang.toLowerCase().includes((accent.localeCode || '').toLowerCase()) &&
            (genderHint === 'male'
              ? /male|daniel|david|james|arthur|george|oliver|guy|alex/i.test(v.name)
              : /female|kate|serena|samantha|victoria|hazel|zira|uk english female/i.test(
                  v.name
                ))
        ) ||
        voices.find((v) =>
          v.lang.toLowerCase().includes((accent.localeCode || '').toLowerCase())
        ) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (matched) utterance.voice = matched;
    }

    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    if (onEnd) setTimeout(onEnd, 1200);
    return false;
  }
}

/**
 * NOTE: Legacy mathematical tone synthesizer is deprecated and silenced.
 * To read scripture and devotionals naturally without buzzing or humming,
 * speech must always be rendered through Edge TTS or speakWithNativeSpeechFallback.
 */
export function synthesizeFormantPreviewWav(
  _config: SynthesisConfig
): { wavBytes: Uint8Array; durationSec: number; sampleRate: number } {
  const sampleRate = 24000;
  // Return clean silence instead of an audible 300Hz hum
  const silenceSamples = Math.floor(0.2 * sampleRate);
  const pcm = new Int16Array(silenceSamples);

  return {
    wavBytes: createWavFromPcm16(pcm, sampleRate),
    durationSec: 0.2,
    sampleRate,
  };
}
