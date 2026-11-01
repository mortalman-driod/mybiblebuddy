export interface HuggingFaceVoiceProfile {
  id: string;
  voiceURI: string;
  name: string;
  title: string;
  model: 'kokoro-82m' | 'mms-tts' | 'speecht5';
  avatarEmoji: string;
  gender: 'male' | 'female';
  lang: string;
  description: string;
  recommendedRole: string;
}

export const HUGGINGFACE_VOICE_PROFILES: HuggingFaceVoiceProfile[] = [
  // --- BROTHERS & PASTORS ---
  {
    id: 'am_adam',
    voiceURI: 'hf:kokoro:am_adam',
    name: 'Brother Adam',
    title: 'Warm American Baritone',
    model: 'kokoro-82m',
    avatarEmoji: '🎙️',
    gender: 'male',
    lang: 'en-US',
    description: 'Rich, natural chest resonance with steady pacing. Perfect for reading epistles and devotional teaching.',
    recommendedRole: 'Holy Bible & Study Reading',
  },
  {
    id: 'am_michael',
    voiceURI: 'hf:kokoro:am_michael',
    name: 'Pastor Michael',
    title: 'Reverent Scripture Narrator',
    model: 'kokoro-82m',
    avatarEmoji: '📖',
    gender: 'male',
    lang: 'en-US',
    description: 'Measured, contemplative pastoral cadence with deep reverence for scripture readings.',
    recommendedRole: 'Scripture Companion & Meditation',
  },
  {
    id: 'am_onyx',
    voiceURI: 'hf:kokoro:am_onyx',
    name: 'Brother Onyx',
    title: 'Deep Resonant Bass-Baritone',
    model: 'kokoro-82m',
    avatarEmoji: '⚡',
    gender: 'male',
    lang: 'en-US',
    description: 'Authoritative, calm, and grounded lower-chest tone. Ideal for Psalms, Proverbs, and prophetic texts.',
    recommendedRole: 'Psalms & Prophetic Books',
  },
  {
    id: 'bm_george',
    voiceURI: 'hf:kokoro:bm_george',
    name: 'Elder George',
    title: 'Dignified British Proclamation',
    model: 'kokoro-82m',
    avatarEmoji: '📜',
    gender: 'male',
    lang: 'en-GB',
    description: 'Timeless British literary clarity reminiscent of classical cathedral lectors and Spurgeon classics.',
    recommendedRole: 'Christian Classics & KJV',
  },
  {
    id: 'bm_daniel',
    voiceURI: 'hf:kokoro:bm_daniel',
    name: 'Brother Daniel',
    title: 'Classic British Lector',
    model: 'kokoro-82m',
    avatarEmoji: '🕯️',
    gender: 'male',
    lang: 'en-GB',
    description: 'Gentle, scholarly articulation with soothing cadence suitable for quiet evening study.',
    recommendedRole: 'Evening Reflections',
  },
  {
    id: 'mms_pcm',
    voiceURI: 'hf:mms:pcm',
    name: 'Pastor Chidi',
    title: 'Nigerian English Cadence',
    model: 'mms-tts',
    avatarEmoji: '🇳🇬',
    gender: 'male',
    lang: 'en-NG',
    description: 'Warm, familiar West African pastoral inflection grounded in Nigerian faith traditions.',
    recommendedRole: 'Nigerian Devotionals & Testimonies',
  },
  {
    id: 'mms_eng',
    voiceURI: 'hf:mms:eng',
    name: 'Pastor David',
    title: 'African English Lector',
    model: 'mms-tts',
    avatarEmoji: '🌍',
    gender: 'male',
    lang: 'en',
    description: 'Clear, rhythmic English narrator grounded in African church fellowship.',
    recommendedRole: 'Global Scripture Reading',
  },

  // --- SISTERS & DEVOTIONAL VOICES ---
  {
    id: 'af_heart',
    voiceURI: 'hf:kokoro:af_heart',
    name: 'Sister Grace',
    title: 'Gentle Scripture Soaking',
    model: 'kokoro-82m',
    avatarEmoji: '🌸',
    gender: 'female',
    lang: 'en-US',
    description: 'Incomparably tender, comforting, and crystalline voice for quiet prayer and scripture meditation.',
    recommendedRole: 'Morning Devotions & Promises',
  },
  {
    id: 'af_bella',
    voiceURI: 'hf:kokoro:af_bella',
    name: 'Sister Bella',
    title: 'Peaceful Morning Prayer',
    model: 'kokoro-82m',
    avatarEmoji: '🕊️',
    gender: 'female',
    lang: 'en-US',
    description: 'Warm, peaceful, and uplifting tone for quiet time prayer and meditation on the Word.',
    recommendedRole: 'Quiet Time Prayer',
  },
  {
    id: 'af_sarah',
    voiceURI: 'hf:kokoro:af_sarah',
    name: 'Sister Sarah',
    title: 'Soft Contemplative Reflection',
    model: 'kokoro-82m',
    avatarEmoji: '🌿',
    gender: 'female',
    lang: 'en-US',
    description: 'Soft-spoken, restorative cadence that quiets anxious thoughts before sleep.',
    recommendedRole: 'Evening Soaking & Sleep',
  },
  {
    id: 'bf_emma',
    voiceURI: 'hf:kokoro:bf_emma',
    name: 'Sister Emma',
    title: 'Warm British Devotional',
    model: 'kokoro-82m',
    avatarEmoji: '✨',
    gender: 'female',
    lang: 'en-GB',
    description: 'Cultured, gentle British cadence for reading Christian classics and morning devotionals.',
    recommendedRole: 'Library Classics & Devotion',
  },
  {
    id: 'af_nicole',
    voiceURI: 'hf:kokoro:af_nicole',
    name: 'Sister Nicole',
    title: 'Whisper of Peace & Intimate Prayer',
    model: 'kokoro-82m',
    avatarEmoji: '🕯️',
    gender: 'female',
    lang: 'en-US',
    description: 'Gentle, soothing bedside prayer cadence for soaking in God’s secret place and night peace.',
    recommendedRole: 'Night Watch & Secret Place',
  },
  {
    id: 'af_sky',
    voiceURI: 'hf:kokoro:af_sky',
    name: 'Sister Sky',
    title: 'Bright Devotion & Morning Praise',
    model: 'kokoro-82m',
    avatarEmoji: '☀️',
    gender: 'female',
    lang: 'en-US',
    description: 'Joyful, uplifting, and crystal clear tone to begin the day rejoicing in the Lord.',
    recommendedRole: 'Morning Gratitude & Praise',
  },
  {
    id: 'af_jessica',
    voiceURI: 'hf:kokoro:af_jessica',
    name: 'Sister Jessica',
    title: 'Clear Scripture Teaching',
    model: 'kokoro-82m',
    avatarEmoji: '📖',
    gender: 'female',
    lang: 'en-US',
    description: 'Balanced, articulate teaching cadence for unpacking theological epistles and deep book study.',
    recommendedRole: 'Deep Bible Study & Teaching',
  },
];

export function isHuggingFaceVoice(voiceURI?: string | null): boolean {
  if (!voiceURI) return false;
  return voiceURI.startsWith('hf:kokoro:') || voiceURI.startsWith('hf:mms:') || voiceURI.startsWith('hf:speecht5:');
}

export function getHuggingFaceVoiceByURI(voiceURI: string): HuggingFaceVoiceProfile | undefined {
  return HUGGINGFACE_VOICE_PROFILES.find((v) => v.voiceURI === voiceURI);
}

export function getDefaultHuggingFaceVoice(gender?: 'male' | 'female' | 'system'): HuggingFaceVoiceProfile {
  if (gender === 'female') {
    return HUGGINGFACE_VOICE_PROFILES.find((v) => v.id === 'af_heart') || HUGGINGFACE_VOICE_PROFILES[7];
  }
  return HUGGINGFACE_VOICE_PROFILES.find((v) => v.id === 'am_adam') || HUGGINGFACE_VOICE_PROFILES[0];
}
