export type VoiceGender = 'female' | 'male';

export type AcousticVoiceCode = 'Kore' | 'Zephyr' | 'Fenrir' | 'Charon' | 'Puck';

export type EngineQualityMode = 'studio-master' | 'low-latency-stream';

export interface VoxChronosVoicePersona {
  id: string;
  name: string;
  shortName: string;
  studioCode: string;
  internalVoiceCode: AcousticVoiceCode;
  gender: VoiceGender;
  registerLabel: string;
  fundamentalFreqHz: [number, number];
  formantSignature: string;
  timbreSummary: string;
  recommendedRole: string;
  avatarEmoji: string;
  baseWarmth: number;
  baseCrispness: number;
}

export interface VoxChronosAccentProfile {
  id: string;
  name: string;
  shortLabel: string;
  flagEmoji: string;
  region: string;
  localeCode: string;
  phoneticSignature: string;
  vowelShiftRule: string;
  prosodyContour: string;
  directivePrompt: string;
  formantOffsetHz: [number, number];
  rhythmicSyllableTiming: 'stress-timed' | 'syllable-timed' | 'mora-timed';
}

export type EmotionPresetId =
  | 'sacred_liturgical'
  | 'warm_empathetic'
  | 'neutral_broadcast'
  | 'reflective_intimate'
  | 'urgent_command'
  | 'enthusiastic_keynote'
  | 'conversational_natural';

export interface EmotionalModulation {
  presetId: EmotionPresetId;
  intensity: number; // 0 to 100
  warmth: number; // 0 to 100
  expressiveness: number; // 0 to 100
  crispness: number; // 0 to 100
}

export interface SynthesisConfig {
  voiceId: string;
  genderFilter: VoiceGender | 'all';
  engineTier: EngineQualityMode;
  accentId: string;
  tempoMultiplier: number;
  pitchLockEnabled: boolean;
  emotion: EmotionalModulation;
  scriptText: string;
}

export const VOXCHRONOS_PERSONAS: VoxChronosVoicePersona[] = [
  {
    id: 'marcus-male-baritone',
    name: 'Marcus — Resonant Baritone',
    shortName: 'Marcus',
    studioCode: 'VC-MARCUS-M1',
    internalVoiceCode: 'Fenrir',
    gender: 'male',
    registerLabel: 'Lyric Baritone',
    fundamentalFreqHz: [98, 138],
    formantSignature: 'F1 410Hz · F2 1320Hz',
    timbreSummary: 'Deep chest authority, controlled transient attack, reverent biblical presence',
    recommendedRole: 'Holy Scripture & Liturgical Reading, Keynotes & Long-Form Classics',
    avatarEmoji: '✝️',
    baseWarmth: 78,
    baseCrispness: 85,
  },
  {
    id: 'elena-female-contralto',
    name: 'Elena — Warm Contralto',
    shortName: 'Elena',
    studioCode: 'VC-ELENA-F2',
    internalVoiceCode: 'Zephyr',
    gender: 'female',
    registerLabel: 'Contralto',
    fundamentalFreqHz: [165, 210],
    formantSignature: 'F1 480Hz · F2 1690Hz',
    timbreSummary: 'Rich chest resonance, velvet lower harmonics, intimate micro-inflections',
    recommendedRole: 'Devotionals, Scripture Soaking, Christian Classics & Audiobooks',
    avatarEmoji: '🕊️',
    baseWarmth: 88,
    baseCrispness: 76,
  },
  {
    id: 'julian-male-bass',
    name: 'Julian — Deep Bass-Baritone',
    shortName: 'Julian',
    studioCode: 'VC-JULIAN-M2',
    internalVoiceCode: 'Charon',
    gender: 'male',
    registerLabel: 'Bass-Baritone',
    fundamentalFreqHz: [85, 122],
    formantSignature: 'F1 380Hz · F2 1210Hz',
    timbreSummary: 'Grounded low-end fundamental with measured, unhurried cadence',
    recommendedRole: 'Prophets, Psalms, Solemn Chapters & Historical Classics',
    avatarEmoji: '📜',
    baseWarmth: 84,
    baseCrispness: 80,
  },
  {
    id: 'clara-female-soprano',
    name: 'Clara — Clear Narrative Voice',
    shortName: 'Clara',
    studioCode: 'VC-CLARA-F1',
    internalVoiceCode: 'Kore',
    gender: 'female',
    registerLabel: 'Mezzo-Soprano',
    fundamentalFreqHz: [195, 245],
    formantSignature: 'F1 520Hz · F2 1850Hz',
    timbreSummary: 'Articulate, crystalline upper-mid presence with natural breath control',
    recommendedRole: 'Clarity, Youth Scripture, Gospels & Narrative Audiobooks',
    avatarEmoji: '✨',
    baseWarmth: 72,
    baseCrispness: 88,
  },
  {
    id: 'liam-male-tenor',
    name: 'Liam — Agile Tenor',
    shortName: 'Liam',
    studioCode: 'VC-LIAM-M3',
    internalVoiceCode: 'Puck',
    gender: 'male',
    registerLabel: 'Light Tenor',
    fundamentalFreqHz: [125, 168],
    formantSignature: 'F1 450Hz · F2 1490Hz',
    timbreSummary: 'Quick transient articulation, bright conversational energy, expressive pitch arc',
    recommendedRole: 'Daily Meditations, Exhortations & Interactive Briefings',
    avatarEmoji: '⚡',
    baseWarmth: 68,
    baseCrispness: 92,
  },
  {
    id: 'announcer-studio-master',
    name: 'Announcer — Golden Age Studio Master',
    shortName: 'Announcer',
    studioCode: 'VC-ANNOUNCER-M4',
    internalVoiceCode: 'Fenrir',
    gender: 'male',
    registerLabel: 'Dramatic Orator Baritone',
    fundamentalFreqHz: [110, 160],
    formantSignature: 'F1 450Hz · F2 1520Hz · F3 2600Hz',
    timbreSummary: 'Resonant, authoritative, broadcast-grade orator timbre with commanding sacred presence, trained with custom Colab acoustic prompt embeddings',
    recommendedRole: 'Sacred Scripture Narration, Epic Devotionals, Biblical Lector & Audiobooks',
    avatarEmoji: '🎙️',
    baseWarmth: 86,
    baseCrispness: 91,
  },
];

export const VOXCHRONOS_ACCENTS: VoxChronosAccentProfile[] = [
  {
    id: 'lagos-nigerian',
    name: 'Nigerian Educated English (Lagos)',
    shortLabel: 'Nigerian (Lagos)',
    flagEmoji: '🇳🇬',
    region: 'Lagos, Nigeria',
    localeCode: 'en-NG',
    phoneticSignature: 'Syllable-timed cadence · Full vowel quality · Resonant chest projection',
    vowelShiftRule: 'Minimal schwa reduction in unstressed syllables, distinct monophthongal tense vowels, resonant projection',
    prosodyContour: 'Tonal syllable-timed rhythm with deliberate weight on every syllable and warm projection',
    directivePrompt:
      'Speak with an articulate Lagos Nigerian English accent: syllable-timed rhythm with full unreduced vowels in unstressed syllables, resonant chest projection, and dignified melodic cadence.',
    formantOffsetHz: [-40, -50],
    rhythmicSyllableTiming: 'syllable-timed',
  },
  {
    id: 'rp-british',
    name: 'Received Pronunciation (UK)',
    shortLabel: 'British (RP)',
    flagEmoji: '🇬🇧',
    region: 'London & Southern England',
    localeCode: 'en-GB',
    phoneticSignature: 'Non-rhotic /r/ · Elongated /ɑː/ · Crisp alveolar /t/',
    vowelShiftRule: 'TRAP-BATH split (/ɑː/), rounded LOT vowel (/ɒ/), glottal-free intervocalic plosives',
    prosodyContour: 'High-falling nuclear pitch accent with measured descending stepping head',
    directivePrompt:
      'Speak with an authentic British Received Pronunciation (London RP) accent: non-rhotic post-vocalic R, elongated broad A in bath/chance, crisp un-flapped alveolar T consonants, and poised descending intonation.',
    formantOffsetHz: [-25, 65],
    rhythmicSyllableTiming: 'stress-timed',
  },
  {
    id: 'general-american',
    name: 'General American (Broadcast)',
    shortLabel: 'American (Standard)',
    flagEmoji: '🇺🇸',
    region: 'North America Broadcast',
    localeCode: 'en-US',
    phoneticSignature: 'Full rhotic /ɹ/ · Intervocalic alveolar flap [ɾ] · Merged LOT-PALM',
    vowelShiftRule: 'Rhotic retroflexion on all post-vocalic R, intervocalic T/D flapping, raised TRAP before nasals',
    prosodyContour: 'Balanced mid-level declarative pitch contour with clear stress-timed content words',
    directivePrompt:
      'Speak with a natural General American broadcast accent: full rhotic R coloration, smooth intervocalic T flapping, open unrounded LOT vowel, and balanced stress-timed cadence.',
    formantOffsetHz: [0, 0],
    rhythmicSyllableTiming: 'stress-timed',
  },
  {
    id: 'dublin-irish',
    name: 'Hiberno-English (Dublin)',
    shortLabel: 'Irish (Dublin)',
    flagEmoji: '🇮🇪',
    region: 'Dublin, Ireland',
    localeCode: 'en-IE',
    phoneticSignature: 'Soft dental fricatives [t̪/d̪] · Musical rising-falling lilt · Clear /l/',
    vowelShiftRule: 'Monophthongized FACE (/eː/) and GOAT (/oː/), fronted STRUT vowel, palatalized velars',
    prosodyContour: 'Melodic low-rising nuclear tones on declaratives with warm rhythmic elasticity',
    directivePrompt:
      'Speak with an authentic Dublin Irish (Hiberno-English) accent: melodic rising-falling cadence, light clear L in all syllable positions, monophthongal FACE and GOAT vowels, and warm dentalized TH articulation.',
    formantOffsetHz: [15, 95],
    rhythmicSyllableTiming: 'stress-timed',
  },
  {
    id: 'sydney-australian',
    name: 'Cultivated Australian (Sydney)',
    shortLabel: 'Australian (Sydney)',
    flagEmoji: '🇦🇺',
    region: 'New South Wales, Australia',
    localeCode: 'en-AU',
    phoneticSignature: 'Non-rhotic · Diphthongized FLEECE & GOOSE · Fronted START vowel',
    vowelShiftRule: 'Raised DRESS and TRAP vowels, centralized KIT vowel, wide diphthong glide on FACE',
    prosodyContour: 'Fluid phrase-final intonation with crisp mid-register vowel projection',
    directivePrompt:
      'Speak with a natural Cultivated Sydney Australian accent: non-rhotic R, bright fronted broad A in start/dance, raised front vowels in dress/trap, and characteristic Australian diphthong glides.',
    formantOffsetHz: [35, 110],
    rhythmicSyllableTiming: 'stress-timed',
  },
  {
    id: 'parisian-french-en',
    name: 'Parisian French-Inflected English',
    shortLabel: 'French (Parisian)',
    flagEmoji: '🇫🇷',
    region: 'Île-de-France, France',
    localeCode: 'fr-FR',
    phoneticSignature: 'Uvular /ʁ/ trace · Phrase-final oxytonic stress · Rounded front vowels',
    vowelShiftRule: 'Tense pure vowels without off-glides, softened H-onset, phrase-final syllable lengthening',
    prosodyContour: 'Syllable-timed flow culminating in gentle phrase-final pitch rise and oxytonic emphasis',
    directivePrompt:
      'Speak English with a refined Parisian French accent: subtle uvular R inflection, pure tense vowels without diphthong off-glides, gentle H-dropping, and syllable-timed phrase-final stress.',
    formantOffsetHz: [20, -35],
    rhythmicSyllableTiming: 'syllable-timed',
  },
  {
    id: 'mumbai-indian-en',
    name: 'Cosmopolitan Indian English (Mumbai)',
    shortLabel: 'Indian (Mumbai)',
    flagEmoji: '🇮🇳',
    region: 'Maharashtra, India',
    localeCode: 'en-IN',
    phoneticSignature: 'Light retroflex apical /ʈ ɖ/ · Labiodental approximant [ʋ] · Syllable-timed',
    vowelShiftRule: 'Monophthongal /eː/ and /oː/ in FACE and GOAT, unaspirated voiceless plosives',
    prosodyContour: 'Crisp syllable-timed delivery with expressive pitch modulation on auxiliary and focus words',
    directivePrompt:
      'Speak with a polished Mumbai Cosmopolitan Indian English accent: gentle retroflex T and D consonants, monophthongal O and E vowels, smooth labiodental V/W approximants, and fluid syllable-timed pacing.',
    formantOffsetHz: [10, 45],
    rhythmicSyllableTiming: 'syllable-timed',
  },
  {
    id: 'tokyo-japanese-en',
    name: 'Tokyo Mora-Timed English',
    shortLabel: 'Japanese (Tokyo)',
    flagEmoji: '🇯🇵',
    region: 'Kanto, Japan',
    localeCode: 'ja-JP',
    phoneticSignature: 'Mora-timed isochrony · Unaspirated stops · Crisp palatalization',
    vowelShiftRule: 'Unrounded high back vowel [ɯ] in GOOSE, clean 5-vowel formant targets',
    prosodyContour: 'Pitch-accented mora timing with calm, precise articulation and restrained dynamic variance',
    directivePrompt:
      'Speak English with a subtle, articulate Tokyo Japanese accent: mora-timed syllable cadence, unrounded high back U vowels, crisp unaspirated stops, and calm pitch-accented intonation.',
    formantOffsetHz: [30, 80],
    rhythmicSyllableTiming: 'mora-timed',
  },
];

export const VOXCHRONOS_EMOTIONS: Record<
  EmotionPresetId,
  {
    label: string;
    description: string;
    defaultValues: Omit<EmotionalModulation, 'presetId'>;
    styleKeywords: string;
  }
> = {
  sacred_liturgical: {
    label: 'Reverent Scripture & Liturgical',
    description: 'Poised, unhurried cadence with deep chest resonance for Bibles, poetry, and solemn prose.',
    defaultValues: { intensity: 58, warmth: 90, expressiveness: 64, crispness: 86 },
    styleKeywords: 'reverent, poised, resonant liturgical narrator with deliberate clause pacing and dignified gravitas',
  },
  warm_empathetic: {
    label: 'Warm & Empathetic',
    description: 'Softened transients, enriched chest harmonics, and reassuring micro-pauses.',
    defaultValues: { intensity: 60, warmth: 92, expressiveness: 68, crispness: 72 },
    styleKeywords: 'deeply warm, empathetic, reassuring, gentle micro-inflections',
  },
  neutral_broadcast: {
    label: 'Neutral Studio Broadcast',
    description: 'Balanced dynamic range, transparent prosody, and authoritative studio clarity.',
    defaultValues: { intensity: 45, warmth: 65, expressiveness: 40, crispness: 85 },
    styleKeywords: 'balanced, composed, studio-grade broadcast neutrality',
  },
  reflective_intimate: {
    label: 'Reflective & Intimate',
    description: 'Close-mic proximity effect, subtle breathiness, and unhurried contemplative phrasing.',
    defaultValues: { intensity: 35, warmth: 88, expressiveness: 52, crispness: 65 },
    styleKeywords: 'intimate, close-mic reflective tone with natural breath texture and unhurried phrasing',
  },
  urgent_command: {
    label: 'Urgent & Decisive',
    description: 'Elevated subglottal pressure, rapid transient attack, and focused pitch contour.',
    defaultValues: { intensity: 88, warmth: 45, expressiveness: 75, crispness: 95 },
    styleKeywords: 'urgent, decisive, high-focus alert cadence with crisp consonant attack',
  },
  enthusiastic_keynote: {
    label: 'Enthusiastic Keynote',
    description: 'Wide pitch excursion, bright upper-formant projection, and engaging forward momentum.',
    defaultValues: { intensity: 82, warmth: 78, expressiveness: 90, crispness: 88 },
    styleKeywords: 'enthusiastic, bright, inspiring keynote speaker with dynamic pitch range',
  },
  conversational_natural: {
    label: 'Natural Conversational',
    description: 'Spontaneous prosodic rhythm with natural backchanneling and lively micro-dynamics.',
    defaultValues: { intensity: 65, warmth: 76, expressiveness: 78, crispness: 80 },
    styleKeywords: 'spontaneous, natural conversational flow with authentic human micro-hesitations',
  },
};

/**
 * Checks whether a voiceURI is a VoxChronos Studio voice
 * URI pattern: `voxchronos:{personaId}:{accentId}`
 */
export function isVoxChronosVoice(voiceURI: string): boolean {
  return typeof voiceURI === 'string' && voiceURI.startsWith('voxchronos:');
}

export function parseVoxChronosURI(voiceURI: string): {
  personaId: string;
  accentId: string;
  persona: VoxChronosVoicePersona;
  accent: VoxChronosAccentProfile;
} {
  const parts = voiceURI.replace(/^voxchronos:/, '').split(':');
  const personaId = parts[0] || 'marcus-male-baritone';
  const accentId = parts[1] || 'lagos-nigerian';

  const persona =
    VOXCHRONOS_PERSONAS.find((p) => p.id === personaId) ||
    VOXCHRONOS_PERSONAS[0];
  const accent =
    VOXCHRONOS_ACCENTS.find((a) => a.id === accentId) ||
    VOXCHRONOS_ACCENTS[0];

  return { personaId, accentId, persona, accent };
}

export function buildVoxChronosURI(personaId: string, accentId: string): string {
  return `voxchronos:${personaId}:${accentId}`;
}

export function getVoxChronosPersona(personaId: string): VoxChronosVoicePersona {
  return (
    VOXCHRONOS_PERSONAS.find((p) => p.id === personaId) ||
    VOXCHRONOS_PERSONAS[0]
  );
}

export function getVoxChronosAccent(accentId: string): VoxChronosAccentProfile {
  return (
    VOXCHRONOS_ACCENTS.find((a) => a.id === accentId) ||
    VOXCHRONOS_ACCENTS[0]
  );
}
