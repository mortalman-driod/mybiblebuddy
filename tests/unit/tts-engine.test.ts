import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  CURATED_VOICE_PROFILES,
  WebSpeechEngine,
} from '@/engines/tts/web-speech-engine';
import { HybridTtsEngine } from '@/engines/tts/hybrid-tts-engine';
import {
  VOXCHRONOS_PERSONAS,
  VOXCHRONOS_ACCENTS,
  isVoxChronosVoice,
  parseVoxChronosURI,
} from '@/engines/tts/voxchronos-voices';
import {
  normalizeDocumentText,
  ensureValidWavBytes,
  createAudioBlob,
} from '@/engines/tts/voxchronos-normalizer';

describe('WebSpeechEngine - Curated Pastoral & Devotional Voices', () => {
  it('contains all 6 curated free profiles including Nigerian English', () => {
    const uris = CURATED_VOICE_PROFILES.map((p) => p.voiceURI);
    expect(uris).toContain('preset:caleb-pastor');
    expect(uris).toContain('preset:christopher-baritone');
    expect(uris).toContain('preset:hannah-teacher');
    expect(uris).toContain('preset:esther-soaking');
    expect(uris).toContain('preset:emmanuel-nigerian-pastor');
    expect(uris).toContain('preset:ngozi-nigerian-devotional');
  });

  it('configures contemplative pastoral rate and warm baritone pitch multipliers', () => {
    const caleb = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === 'preset:caleb-pastor');
    expect(caleb).toBeDefined();
    expect(caleb?.rateMultiplier).toBe(0.93);
    expect(caleb?.pitchMultiplier).toBe(0.86);

    const christopher = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === 'preset:christopher-baritone');
    expect(christopher).toBeDefined();
    expect(christopher?.rateMultiplier).toBe(0.92);
    expect(christopher?.pitchMultiplier).toBe(0.84);

    const emmanuel = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === 'preset:emmanuel-nigerian-pastor');
    expect(emmanuel).toBeDefined();
    expect(emmanuel?.lang).toBe('en-NG');
    expect(emmanuel?.rateMultiplier).toBe(0.94);
    expect(emmanuel?.pitchMultiplier).toBe(0.88);

    const ngozi = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === 'preset:ngozi-nigerian-devotional');
    expect(ngozi).toBeDefined();
    expect(ngozi?.lang).toBe('en-NG');
    expect(ngozi?.gender).toBe('female');
  });

  it('exposes curated profiles plus clean device native default in getVoices', async () => {
    const engine = new WebSpeechEngine();
    const voices = await engine.getVoices();
    expect(voices.length).toBe(8); // 7 curated profiles + 1 device default
    expect(voices[0].voiceURI).toBe('voxchronos:announcer-studio-master:lagos-nigerian');
    expect(voices[0].default).toBe(true);
    expect(voices.some((v) => v.voiceURI === 'preset:caleb-pastor')).toBe(true);
    expect(voices.some((v) => v.voiceURI === 'preset:system-default')).toBe(true);
  });
});

describe('WebSpeechEngine - Voice Scoring & Intelligent Resolution', () => {
  it('correctly resolves and scores high-fidelity online natural voices over robotic voices', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const mockVoices: SpeechSynthesisVoice[] = [
      {
        name: 'eSpeak English',
        voiceURI: 'espeak-en',
        lang: 'en-US',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft David Desktop - English (United States)',
        voiceURI: 'david-desktop',
        lang: 'en-US',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft Christopher Online (Natural) - English (United States)',
        voiceURI: 'ms-christopher-natural',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(mockVoices);
    expect(result.voice?.name).toContain('Christopher Online (Natural)');
    expect(result.effectivePitch).toBeCloseTo(0.86, 2);
    expect(result.effectiveRate).toBeCloseTo(0.93 * 0.93, 2); // 0.93 base * 0.93 multiplier
  });

  it('prioritizes Google and Android male network voices for pastoral profiles', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const mockVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Android Speech en-us-x-iol-network',
        voiceURI: 'en-us-x-iol-network',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Android Speech en-us-x-iol-local',
        voiceURI: 'en-us-x-iol-local',
        lang: 'en-US',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(mockVoices);
    expect(result.voice?.voiceURI).toBe('en-us-x-iol-network');
  });

  it('binds to Nigerian English en-NG voices and gracefully falls back to Commonwealth English', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:emmanuel-nigerian-pastor');

    // Scenario A: Nigerian voice available
    const nigerianVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Google US English',
        voiceURI: 'google-us',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft Abeo Online (Natural) - English (Nigeria)',
        voiceURI: 'ms-abeo-ng',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const resA = engine.resolveVoiceAndTuning(nigerianVoices);
    expect(resA.voice?.name).toContain('Abeo');
    expect(resA.lang).toBe('en-NG');

    // Scenario B: No en-NG installed -> fallback to Commonwealth/British en-GB
    const commonwealthVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Google UK English Male',
        voiceURI: 'google-uk-male',
        lang: 'en-GB',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Generic Speech',
        voiceURI: 'generic',
        lang: 'fr-FR',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];

    const resB = engine.resolveVoiceAndTuning(commonwealthVoices);
    expect(resB.voice?.name).toBe('Google UK English Male');
  });

  it('correctly resolves Sister Ngozi to female Nigerian voice over male Abeo and preserves gentle pitch', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:ngozi-nigerian-devotional');

    const voices: SpeechSynthesisVoice[] = [
      {
        name: 'Microsoft Abeo Online (Natural) - English (Nigeria)',
        voiceURI: 'ms-abeo-ng',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft Ezinne Online (Natural) - English (Nigeria)',
        voiceURI: 'ms-ezinne-ng',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(voices);
    // MUST pick Ezinne (Female), NEVER Abeo (Male)
    expect(result.voice?.name).toContain('Ezinne');
    expect(result.lang).toBe('en-NG');
    // Pitch MUST NOT be crushed to 0.74 male baritone
    expect(result.effectivePitch).toBeGreaterThanOrEqual(1.0);
    expect(result.effectivePitch).toBeCloseTo(1.02, 2);
  });

  it('gracefully falls back Sister Ngozi to Commonwealth female voice when en-NG is absent', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:ngozi-nigerian-devotional');

    const voices: SpeechSynthesisVoice[] = [
      {
        name: 'Google UK English Male',
        voiceURI: 'google-uk-male',
        lang: 'en-GB',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Google UK English Female',
        voiceURI: 'google-uk-female',
        lang: 'en-GB',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(voices);
    expect(result.voice?.name).toBe('Google UK English Female');
    expect(result.effectivePitch).toBeCloseTo(1.02, 2);
  });

  it('resolves Sister Hannah to female natural voice even if engine default gender was male', () => {
    const engine = new WebSpeechEngine();
    // Intentionally leave engine default gender without manual toggle
    engine.setVoice('preset:hannah-teacher');

    const voices: SpeechSynthesisVoice[] = [
      {
        name: 'Microsoft Christopher Online (Natural)',
        voiceURI: 'ms-christopher',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft Jenny Online (Natural)',
        voiceURI: 'ms-jenny',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(voices);
    expect(result.voice?.name).toContain('Jenny');
  });

  it('does not falsely treat ISO 639-2 "eng" voices as Nigerian English', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const voices: SpeechSynthesisVoice[] = [
      {
        name: 'Generic English Synthesizer',
        voiceURI: 'gen-eng',
        lang: 'eng',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(voices);
    expect(result.voice?.name).toBe('Generic English Synthesizer');
    // Pitch calibrated for Caleb
    expect(result.effectivePitch).toBeLessThanOrEqual(0.86);
  });

  it('normalizes legacy aliases and Cartesia URIs to curated free profiles', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:warm-mentor');

    const mockVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Google UK English Male',
        voiceURI: 'google-uk-male',
        lang: 'en-GB',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Google US English',
        voiceURI: 'google-us',
        lang: 'en-US',
        localService: false,
        default: true,
      } as SpeechSynthesisVoice,
    ];

    const resAlias = engine.resolveVoiceAndTuning(mockVoices);
    expect(resAlias.voice?.name).toBe('Google UK English Male');
    // Pitch calibrated for Caleb
    expect(resAlias.effectivePitch).toBeLessThanOrEqual(0.86);

    // Nigerian aliases
    engine.setVoice('preset:pastor-emmanuel');
    expect(engine['voiceURI']).toBe('preset:pastor-emmanuel');
    const resEmmanuel = engine.resolveVoiceAndTuning(mockVoices);
    expect(resEmmanuel.effectivePitch).toBeLessThanOrEqual(0.88);

    const maleVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Microsoft Abeo Online (Natural) - English (Nigeria)',
        voiceURI: 'ms-abeo-ng',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];
    const resEmmanuelMale = engine.resolveVoiceAndTuning(maleVoices);
    expect(resEmmanuelMale.effectivePitch).toBeCloseTo(0.88, 2);

    engine.setVoice('preset:sister-ngozi');
    const resNgozi = engine.resolveVoiceAndTuning(mockVoices);
    expect(resNgozi.effectivePitch).toBeGreaterThanOrEqual(1.0);
  });
});

describe('WebSpeechEngine - Punctuation Pacing, Prosody & Breathing Simulation', () => {
  it('expands scripture abbreviations to natural spoken English', () => {
    expect(WebSpeechEngine.tuneTextProsody('John 3:16; v. 16')).toBe(
      'John 3: 16; verse 16'
    );
    expect(WebSpeechEngine.tuneTextProsody('Read vs. 1-4 today')).toBe(
      'Read verses 1 to 4 today'
    );
    expect(WebSpeechEngine.tuneTextProsody('Study vv. 5–12 in ch. 2')).toBe(
      'Study verses 5 to 12 in chapter 2'
    );
  });

  it('replaces harsh em-dashes and adds breathing space after colons and semicolons', () => {
    const input = 'Grace—and truth;revealed:by Jesus—the Son.';
    const tuned = WebSpeechEngine.tuneTextProsody(input);
    expect(tuned).toBe('Grace, and truth; revealed: by Jesus, the Son.');
  });

  it('calculates proper contemplative breathing pauses between chunks', () => {
    const chunkA = { id: '1', text: 'Peace be unto you.', paragraphIndex: 0, index: 0, startCharOffset: 0 };
    const chunkB = { id: '2', text: 'And with thy spirit.', paragraphIndex: 0, index: 1, startCharOffset: 20 };
    const chunkParagraphBreak = { id: '3', text: 'New stanza begins.', paragraphIndex: 1, index: 2, startCharOffset: 42 };

    // Full stop sentence boundary -> 240ms breath
    expect(WebSpeechEngine.calculateBreathingPauseMs(chunkA, chunkB)).toBe(240);

    // Paragraph transition -> 480ms contemplative breath
    expect(WebSpeechEngine.calculateBreathingPauseMs(chunkB, chunkParagraphBreak)).toBe(480);

    // Clause boundary -> 120ms micro-pause
    const chunkComma = { id: '4', text: 'For God so loved the world,', paragraphIndex: 1, index: 3, startCharOffset: 62 };
    expect(WebSpeechEngine.calculateBreathingPauseMs(chunkComma, chunkParagraphBreak)).toBe(120);
  });
});

describe('HybridTtsEngine - VoxChronos Studio, Pastoral Presets & Hugging Face Voices', () => {
  it('exposes VoxChronos studio voices with accent profiles and keeps pastoral voices and Hugging Face voices with 0 Cartesia', async () => {
    const hybrid = new HybridTtsEngine();
    const voices = await hybrid.getVoices();

    // VoxChronos studio voices are present
    const voxVoices = voices.filter((v) => v.voiceURI.startsWith('voxchronos:'));
    expect(voxVoices.length).toBeGreaterThanOrEqual(5);
    expect(
      voxVoices.some(
        (v) => v.voiceURI === 'voxchronos:marcus-male-baritone:lagos-nigerian'
      )
    ).toBe(true);

    // Curated pastoral & announcer profiles are present
    expect(
      voices.some((v) => v.voiceURI === 'voxchronos:announcer-studio-master:lagos-nigerian')
    ).toBe(true);
    expect(voices.some((v) => v.voiceURI === 'preset:caleb-pastor')).toBe(true);

    // Hugging Face open-weights models are present
    const hfVoices = voices.filter((v) => v.voiceURI.startsWith('hf:'));
    expect(hfVoices.length).toBeGreaterThan(0);

    // Cartesia voices are completely removed
    const cartesiaVoice = voices.find((v) => v.voiceURI.startsWith('cartesia:'));
    expect(cartesiaVoice).toBeUndefined();
  });
});

describe('WebSpeechEngine - Mobile Phone Male Voice Resolution (iOS Safari & Android Chrome)', () => {
  it('enforces male voice on Android Chrome by picking en-us-x-iol-network over en-us-x-sfg-network', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const androidVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Android Speech en-us-x-sfg-network',
        voiceURI: 'en-us-x-sfg-network',
        lang: 'en-US',
        localService: false,
        default: true,
      } as SpeechSynthesisVoice,
      {
        name: 'Android Speech en-us-x-iol-network',
        voiceURI: 'en-us-x-iol-network',
        lang: 'en-US',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(androidVoices);
    expect(result.voice?.voiceURI).toBe('en-us-x-iol-network');
    expect(result.effectivePitch).toBeCloseTo(0.86, 2);
  });

  it('enforces male voice on iOS Safari by picking Daniel/Arthur over Samantha (Enhanced)', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const iosVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Samantha (Enhanced)',
        voiceURI: 'com.apple.voice.enhanced.en-US.Samantha',
        lang: 'en-US',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
      {
        name: 'Daniel',
        voiceURI: 'com.apple.voice.compact.en-GB.Daniel',
        lang: 'en-GB',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Arthur',
        voiceURI: 'com.apple.voice.compact.en-US.Arthur',
        lang: 'en-US',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(iosVoices);
    expect(result.voice?.name).not.toBe('Samantha (Enhanced)');
    expect(['Arthur', 'Daniel']).toContain(result.voice?.name);
  });

  it('enforces strict 0.70x baritone pitch and leaves voice undefined when mobile has only female system voices', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const onlyFemaleVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Samantha',
        voiceURI: 'com.apple.speech.synthesis.voice.samantha',
        lang: 'en-US',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
      {
        name: 'Nicky',
        voiceURI: 'com.apple.speech.synthesis.voice.nicky',
        lang: 'en-US',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(onlyFemaleVoices);
    // When mobile device has only female voices, never bind to female model and drop pitch to <= 0.70x
    expect(result.voice).toBeUndefined();
    expect(result.effectivePitch).toBeLessThanOrEqual(0.70);
  });

  it('identifies Google US English as female and strictly avoids it for male profiles', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const voices: SpeechSynthesisVoice[] = [
      {
        name: 'Google US English',
        voiceURI: 'Google US English',
        lang: 'en-US',
        localService: false,
        default: true,
      } as SpeechSynthesisVoice,
      {
        name: 'Google UK English Male',
        voiceURI: 'Google UK English Male',
        lang: 'en-GB',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(voices);
    expect(result.voice?.name).toBe('Google UK English Male');
  });

  it('prioritizes standard iOS male voices like Alex over Samantha', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:caleb-pastor');

    const iosVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Samantha',
        voiceURI: 'com.apple.speech.synthesis.voice.samantha',
        lang: 'en-US',
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
      {
        name: 'Alex',
        voiceURI: 'com.apple.speech.synthesis.voice.Alex',
        lang: 'en-US',
        localService: true,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(iosVoices);
    expect(result.voice?.name).toBe('Alex');
  });

  it('Pastor Emmanuel selects male Abeo and avoids female tpd voice', () => {
    const engine = new WebSpeechEngine();
    engine.setVoice('preset:emmanuel-nigerian-pastor');

    const ngVoices: SpeechSynthesisVoice[] = [
      {
        name: 'Android Speech en-ng-x-tpd-network',
        voiceURI: 'en-ng-x-tpd-network',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft Abeo Online (Natural) - English (Nigeria)',
        voiceURI: 'ms-abeo-ng',
        lang: 'en-NG',
        localService: false,
        default: false,
      } as SpeechSynthesisVoice,
    ];

    const result = engine.resolveVoiceAndTuning(ngVoices);
    expect(result.voice?.name).toContain('Abeo');
  });
});

describe('HuggingFaceVoiceProfiles - Open-Weights Free Voices', () => {
  it('contains curated Kokoro-82M and Meta MMS voice profiles', async () => {
    const { HUGGINGFACE_VOICE_PROFILES, isHuggingFaceVoice, getHuggingFaceVoiceByURI } = await import(
      '@/engines/tts/huggingface-voices'
    );

    expect(HUGGINGFACE_VOICE_PROFILES.length).toBeGreaterThanOrEqual(10);

    const uris = HUGGINGFACE_VOICE_PROFILES.map((p) => p.voiceURI);
    expect(uris).toContain('hf:kokoro:am_adam');
    expect(uris).toContain('hf:kokoro:am_michael');
    expect(uris).toContain('hf:kokoro:am_onyx');
    expect(uris).toContain('hf:kokoro:bm_george');
    expect(uris).toContain('hf:kokoro:af_heart');
    expect(uris).toContain('hf:kokoro:af_bella');
    expect(uris).toContain('hf:mms:pcm');

    // Test identifier utility
    expect(isHuggingFaceVoice('hf:kokoro:am_adam')).toBe(true);
    expect(isHuggingFaceVoice('hf:mms:pcm')).toBe(true);
    expect(isHuggingFaceVoice('preset:caleb-pastor')).toBe(false);
    expect(isHuggingFaceVoice('voxchronos:marcus-male-baritone:lagos-nigerian')).toBe(false);

    // Test profile lookup
    const adam = getHuggingFaceVoiceByURI('hf:kokoro:am_adam');
    expect(adam).toBeDefined();
    expect(adam?.gender).toBe('male');
    expect(adam?.model).toBe('kokoro-82m');

    const chidi = getHuggingFaceVoiceByURI('hf:mms:pcm');
    expect(chidi).toBeDefined();
    expect(chidi?.lang).toBe('en-NG');
    expect(chidi?.model).toBe('mms-tts');
  });

  it('exposes Hugging Face voices in HybridTtsEngine.getVoices() alongside WebSpeech voices', async () => {
    const engine = new HybridTtsEngine();
    const voices = await engine.getVoices();

    const hfVoices = voices.filter((v) => v.voiceURI.startsWith('hf:'));
    expect(hfVoices.length).toBeGreaterThanOrEqual(10);
    expect(hfVoices.some((v) => v.voiceURI === 'hf:kokoro:am_adam')).toBe(true);
    expect(hfVoices.some((v) => v.voiceURI === 'hf:mms:pcm')).toBe(true);

    // Curated web speech profiles are also present
    expect(voices.some((v) => v.voiceURI === 'preset:caleb-pastor')).toBe(true);
  });
});

describe('VoxChronos Voice Synthesis & Text Normalizer Engine', () => {
  it('contains all 6 studio personas (male & female)', () => {
    expect(VOXCHRONOS_PERSONAS.length).toBe(6);
    const ids = VOXCHRONOS_PERSONAS.map((p) => p.id);
    expect(ids).toContain('announcer-studio-master');
    expect(ids).toContain('marcus-male-baritone');
    expect(ids).toContain('elena-female-contralto');
    expect(ids).toContain('julian-male-bass');
    expect(ids).toContain('clara-female-soprano');
    expect(ids).toContain('liam-male-tenor');

    const marcus = VOXCHRONOS_PERSONAS.find((p) => p.id === 'marcus-male-baritone');
    expect(marcus?.gender).toBe('male');
    expect(marcus?.internalVoiceCode).toBe('Fenrir');

    const elena = VOXCHRONOS_PERSONAS.find((p) => p.id === 'elena-female-contralto');
    expect(elena?.gender).toBe('female');
    expect(elena?.internalVoiceCode).toBe('Zephyr');
  });

  it('contains 8 regional accent profiles including Lagos Nigerian, British RP, and American Broadcast', () => {
    expect(VOXCHRONOS_ACCENTS.length).toBe(8);
    const accentIds = VOXCHRONOS_ACCENTS.map((a) => a.id);
    expect(accentIds).toContain('lagos-nigerian');
    expect(accentIds).toContain('rp-british');
    expect(accentIds).toContain('general-american');
    expect(accentIds).toContain('dublin-irish');
    expect(accentIds).toContain('sydney-australian');
    expect(accentIds).toContain('parisian-french-en');
    expect(accentIds).toContain('mumbai-indian-en');
    expect(accentIds).toContain('tokyo-japanese-en');

    const lagos = VOXCHRONOS_ACCENTS.find((a) => a.id === 'lagos-nigerian');
    expect(lagos?.localeCode).toBe('en-NG');
    expect(lagos?.rhythmicSyllableTiming).toBe('syllable-timed');
  });

  it('validates URI parser and builder for VoxChronos', () => {
    const uri = 'voxchronos:marcus-male-baritone:lagos-nigerian';
    expect(isVoxChronosVoice(uri)).toBe(true);
    expect(isVoxChronosVoice('preset:caleb-pastor')).toBe(false);

    const parsed = parseVoxChronosURI(uri);
    expect(parsed.personaId).toBe('marcus-male-baritone');
    expect(parsed.accentId).toBe('lagos-nigerian');
    expect(parsed.persona.name).toContain('Marcus');
    expect(parsed.accent.name).toContain('Nigerian');
  });

  it('normalizes scripture citations, strips bracketed verse numbers, and repairs PDF hyphens', () => {
    // PDF hyphen repair
    const pdfText = 'The sanc-\n  tuary of God was filled with his glo-\n ry.';
    expect(normalizeDocumentText(pdfText)).toBe(
      'The sanctuary of God was filled with his glory.'
    );

    // Scripture citation expansion
    const citationText = 'Please read 1 Cor. 13:4-7 and John 3:16 for meditation.';
    const normalizedCitation = normalizeDocumentText(citationText);
    expect(normalizedCitation).toContain('First Corinthians chapter 13, verses 4 through 7');
    expect(normalizedCitation).toContain('John chapter 3, verse 16');

    // Verse bracket stripping
    const verseText = '[1:1] In the beginning God created the heaven and the earth.';
    expect(normalizeDocumentText(verseText)).toBe(
      'In the beginning God created the heaven and the earth.'
    );
  });

  it('guarantees valid RIFF headers for PCM without corrupting MP3 audio streams', () => {
    // 1. Raw PCM gets safely wrapped into a valid RIFF WAVE
    const rawPcm = new Uint8Array([0x00, 0x05, 0x10, 0xff, 0x20, 0x01, 0x00, 0x00]);
    const wrappedWav = ensureValidWavBytes(rawPcm, 24000);
    expect(wrappedWav.byteLength).toBe(44 + rawPcm.byteLength);

    const wavBlob = createAudioBlob(rawPcm, 24000);
    expect(wavBlob.mimeType).toBe('audio/wav');

    // 2. MP3 streams (starts with ID3 or 0xFF) remain untouched as audio/mpeg
    const fakeMp3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00]);
    const preservedMp3 = ensureValidWavBytes(fakeMp3, 24000);
    expect(preservedMp3.byteLength).toBe(fakeMp3.byteLength);

    const mp3Blob = createAudioBlob(fakeMp3, 24000);
    expect(mp3Blob.mimeType).toBe('audio/mpeg');
  });
});

