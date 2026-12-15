import type {
  TtsChunk,
  TtsEngine,
  TtsEngineCallbacks,
  TtsPlaybackState,
  TtsSpeakOptions,
  TtsVoiceInfo,
} from './types';

export interface CuratedVoiceProfile {
  voiceURI: string;
  name: string;
  gender: 'male' | 'female';
  lang: string;
  pitchMultiplier: number;
  rateMultiplier: number;
  preferredKeywords: string[];
}

export const CURATED_VOICE_PROFILES: CuratedVoiceProfile[] = [
  {
    voiceURI: 'voxchronos:announcer-studio-master:lagos-nigerian',
    name: '🎙️ Announcer — Golden Age Studio Master',
    gender: 'male',
    lang: 'en-NG',
    pitchMultiplier: 0.84,
    rateMultiplier: 0.92,
    preferredKeywords: [
      'abeo',
      'nigerian',
      'andrew',
      'christopher',
      'ryan',
      'google uk english male',
      'daniel',
    ],
  },
  {
    voiceURI: 'preset:caleb-pastor',
    name: '🎙️ Pastor Caleb — Warm Pastoral Cadence',
    gender: 'male',
    lang: 'en-US',
    pitchMultiplier: 0.86,
    rateMultiplier: 0.93,
    preferredKeywords: [
      'google uk english male',
      'christopher online (natural)',
      'guy online (natural)',
      'eric online (natural)',
      'en-us-x-iol-network',
      'en-us-x-iom-network',
      'en-us-x-rjs-network',
      'daniel (enhanced)',
      'daniel',
      'arthur',
      'aaron',
      'oliver',
      'fred',
      'gordon',
      'rishi',
      'alex',
      'brian',
      'guy',
      'david',
      'christopher',
      'iol',
      'iom',
      'rjs',
      'male',
    ],
  },
  {
    voiceURI: 'preset:christopher-baritone',
    name: '🎙️ Brother Christopher — Deep Scripture Baritone',
    gender: 'male',
    lang: 'en-US',
    pitchMultiplier: 0.84,
    rateMultiplier: 0.92,
    preferredKeywords: [
      'christopher online (natural)',
      'guy online (natural)',
      'eric online (natural)',
      'google uk english male',
      'en-us-x-iol-network',
      'en-us-x-rjs-network',
      'en-us-x-iom-network',
      'daniel (enhanced)',
      'daniel',
      'arthur',
      'aaron',
      'oliver',
      'fred',
      'gordon',
      'david',
      'steffan',
      'rjs',
      'iol',
      'iom',
      'male',
    ],
  },
  {
    voiceURI: 'preset:hannah-teacher',
    name: '🎙️ Sister Hannah — Gentle Devotional (Female)',
    gender: 'female',
    lang: 'en-US',
    pitchMultiplier: 0.98,
    rateMultiplier: 0.93,
    preferredKeywords: [
      'jenny online (natural)',
      'aria online (natural)',
      'google uk english female',
      'google us english',
      'samantha (enhanced)',
      'victoria (enhanced)',
      'en-us-x-tpd-network',
      'en-us-x-apa-network',
      'jenny',
      'aria',
      'ava',
      'samantha',
      'victoria',
      'female',
      'tpd',
      'apa',
    ],
  },
  {
    voiceURI: 'preset:esther-soaking',
    name: '🎙️ Sister Esther — Contemplative Evening (Female)',
    gender: 'female',
    lang: 'en-GB',
    pitchMultiplier: 0.95,
    rateMultiplier: 0.89,
    preferredKeywords: [
      'libby online (natural)',
      'sonia online (natural)',
      'serena (enhanced)',
      'google uk english female',
      'en-gb-x-rjs-network',
      'hazel',
      'sonia',
      'libby',
      'serena',
      'martha',
      'karen',
      'moira',
      'female',
      'chf',
      'tpd',
    ],
  },
  {
    voiceURI: 'preset:emmanuel-nigerian-pastor',
    name: '🎙️ Pastor Emmanuel — Warm Nigerian Pastoral (Male, en-NG)',
    gender: 'male',
    lang: 'en-NG',
    pitchMultiplier: 0.88,
    rateMultiplier: 0.94,
    preferredKeywords: [
      'abeo online (natural)',
      'abeo',
      'google nigerian english',
      'en-ng-x-abeo-network',
      'en-ng',
      'nigeria',
      'nigerian',
      'pcm',
      'google uk english male',
      'daniel (enhanced)',
    ],
  },
  {
    voiceURI: 'preset:ngozi-nigerian-devotional',
    name: '🎙️ Sister Ngozi — Gentle Nigerian Devotional (Female, en-NG)',
    gender: 'female',
    lang: 'en-NG',
    pitchMultiplier: 1.02,
    rateMultiplier: 0.95,
    preferredKeywords: [
      'ezinne online (natural)',
      'ezinne',
      'google nigerian english',
      'en-ng-x-tpd-network',
      'en-ng',
      'nigeria',
      'nigerian',
      'tpd',
      'google uk english female',
      'samantha (enhanced)',
    ],
  },
];

// Lightweight 1-second inaudible WAV data URI to keep the mobile audio session alive in background
const SILENT_AUDIO_TRACK_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export class WebSpeechEngine implements TtsEngine {
  private chunks: TtsChunk[] = [];
  private currentIndex = 0;
  private state: TtsPlaybackState = 'idle';
  private rate = 0.93; // Default contemplative pastoral cadence (0.92x - 0.94x)
  private pitch = 1.0;
  private voiceURI?: string = 'preset:caleb-pastor';
  private voiceGender: 'male' | 'female' | 'system' = 'male';
  private lang = 'en-US';
  private subscribers = new Set<TtsEngineCallbacks>();
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private wakeLock: WakeLockSentinel | null = null;
  private sessionId = 0;
  private silentAudio: HTMLAudioElement | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private currentMetadata?: {
    title?: string;
    author?: string;
    bookTitle?: string;
    chapterTitle?: string;
  };

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.silentAudio = new Audio(SILENT_AUDIO_TRACK_URI);
        this.silentAudio.loop = true;
      } catch {
        // Ignored if audio element is not supported
      }

      if ('speechSynthesis' in window) {
        try {
          const updateCache = () => {
            try {
              const v = window.speechSynthesis.getVoices();
              if (v && v.length > 0) {
                this.cachedVoices = v;
              }
            } catch {
              // Ignore
            }
          };
          updateCache();
          window.speechSynthesis.onvoiceschanged = updateCache;
          window.speechSynthesis.addEventListener?.('voiceschanged', updateCache);
        } catch {
          // Ignore
        }
      }
    }
  }

  private startSilentAudioSession(): void {
    if (this.silentAudio) {
      this.silentAudio.play().catch(() => {
        // Autoplay may be deferred until user gesture; ignore
      });
    }
  }

  private stopSilentAudioSession(): void {
    if (this.silentAudio) {
      try {
        this.silentAudio.pause();
        this.silentAudio.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  private updateMediaSession(isPlaying: boolean): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

      const meta = this.currentMetadata;
      if (meta) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: meta.chapterTitle || meta.title || 'Scripture & Book Reader',
          artist: meta.author || 'My Bible Buddy',
          album: meta.bookTitle || 'My Bible Buddy E-Reader',
          artwork: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
      }

      navigator.mediaSession.setActionHandler('play', () => this.resume());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () =>
        this.previousChunk()
      );
      navigator.mediaSession.setActionHandler('nexttrack', () =>
        this.nextChunk()
      );
    } catch {
      // MediaSession error ignored
    }
  }

  public async getVoices(): Promise<TtsVoiceInfo[]> {
    const curatedList: TtsVoiceInfo[] = CURATED_VOICE_PROFILES.map(
      (p, idx) => ({
        voiceURI: p.voiceURI,
        name: p.name,
        lang: p.lang,
        localService: true,
        default: idx === 0,
        gender: p.gender,
      })
    );

    // Provide a single clean device native fallback option without cluttering the UI with 50+ raw system voices
    curatedList.push({
      voiceURI: 'preset:system-default',
      name: '⚙️ Device Native Default',
      lang: 'en-US',
      localService: true,
      default: false,
      gender: 'system',
    });

    return curatedList;
  }

  public async speak(
    chunks: TtsChunk[],
    options?: TtsSpeakOptions
  ): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emitError('Text-to-speech is not supported in this browser.');
      return;
    }

    this.clearTimers();
    this.sessionId++;
    this.chunks = chunks;
    this.currentIndex = Math.max(
      0,
      Math.min(options?.startIndex ?? 0, Math.max(0, chunks.length - 1))
    );

    if (options?.rate !== undefined) this.rate = options.rate;
    if (options?.pitch !== undefined) this.pitch = options.pitch;
    if (options?.voiceURI !== undefined) {
      this.voiceURI = options.voiceURI;
      const eff = this.normalizeVoiceURI(options.voiceURI);
      const prof = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === eff);
      if (prof && options?.voiceGender === undefined) {
        this.voiceGender = prof.gender;
      }
    }
    if (options?.voiceGender !== undefined)
      this.voiceGender = options.voiceGender;
    if (options?.lang !== undefined) this.lang = options.lang;
    if (options?.metadata !== undefined)
      this.currentMetadata = options.metadata;

    if (chunks.length === 0) {
      this.setState('idle');
      this.emitEnd();
      return;
    }

    if (options?.sleepTimerMinutes && options.sleepTimerMinutes > 0) {
      this.sleepTimer = setTimeout(() => {
        this.pause();
      }, options.sleepTimerMinutes * 60 * 1000);
    }

    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    await this.acquireWakeLock();
    this.startSilentAudioSession();
    this.updateMediaSession(true);
    this.setState('speaking');
    this.speakCurrentChunk(this.sessionId);
  }

  private isFemaleVoice(v: SpeechSynthesisVoice): boolean {
    const combined = `${v.name} ${v.voiceURI || ''}`.toLowerCase();
    if (
      combined.includes('uk english male') ||
      combined.includes('us english male') ||
      combined.includes('english male') ||
      combined.includes('#male') ||
      combined.includes('(male)') ||
      combined.includes('[male]') ||
      combined.includes(' male ') ||
      (combined.includes('male') && !combined.includes('female'))
    ) {
      return false;
    }
    return (
      combined.includes('#female') ||
      combined.includes('female') ||
      combined.includes('(female)') ||
      combined.includes('[female]') ||
      combined.includes('google us english') ||
      combined.includes('google uk english female') ||
      combined.includes('google english (female') ||
      /\b(woman|zira|samantha|nora|siri|nicky|jenny|aria|victoria|karen|catherine|emma|ava|hazel|susan|sonia|libby|martha|moira|michelle|ana|natasha|hannah|esther|ezinne|ngozi|tessa|fiona|veena|allison|kate|stephanie|serena|yelda)\b/i.test(
        combined
      ) ||
      /en-(us|gb|au|in|ng)-x-(sfg|tpd|apa|chf|cfl|afc|ezinne)/i.test(combined)
    );
  }

  private isMaleVoice(v: SpeechSynthesisVoice): boolean {
    if (this.isFemaleVoice(v)) {
      return false;
    }
    const combined = `${v.name} ${v.voiceURI || ''}`.toLowerCase();
    return (
      combined.includes('#male') ||
      combined.includes(' male') ||
      combined.includes('(male)') ||
      combined.includes('[male]') ||
      combined.includes('uk english male') ||
      combined.includes('us english male') ||
      combined.includes('english male') ||
      /\b(guy|david|mark|george|daniel|oliver|richard|alex|brian|christopher|james|john|paul|arthur|aaron|fred|gordon|rishi|nate|evan|lee|malcolm|jamie|tom|albert|ralph|bruce|junior|steffan|roger|eric|caleb|solomon|abeo|emmanuel)\b/i.test(
        combined
      ) ||
      /en-(us|gb|au|in|ng)-x-(iol|iom|rjs|fis|afh|cxx|abeo)/i.test(combined) ||
      (combined.includes('google') && combined.includes('male'))
    );
  }

  private normalizeVoiceURI(uri?: string): string {
    if (!uri) return 'preset:caleb-pastor';
    if (uri === 'preset:google-pastoral' || uri === 'preset:warm-mentor') {
      return 'preset:caleb-pastor';
    }
    if (
      uri === 'preset:solomon-baritone' ||
      uri === 'preset:deep-scholar' ||
      uri === 'preset:british-classic'
    ) {
      return 'preset:christopher-baritone';
    }
    if (uri === 'preset:grace-narrator' || uri === 'preset:hannah-devotional') {
      return 'preset:hannah-teacher';
    }
    if (
      uri === 'preset:serene-meditation' ||
      uri === 'preset:bright-encourager' ||
      uri === 'preset:esther-contemplative'
    ) {
      return 'preset:esther-soaking';
    }
    if (uri === 'preset:emmanuel-pastor' || uri === 'preset:pastor-emmanuel') {
      return 'preset:emmanuel-nigerian-pastor';
    }
    if (uri === 'preset:ngozi-devotional' || uri === 'preset:sister-ngozi') {
      return 'preset:ngozi-nigerian-devotional';
    }
    return uri;
  }

  private scoreVoiceForProfile(
    v: SpeechSynthesisVoice,
    profile: CuratedVoiceProfile,
    requestedGender: 'male' | 'female' | 'system'
  ): number {
    const nameLower = v.name.toLowerCase();
    const uriLower = (v.voiceURI || '').toLowerCase();
    const combo = `${nameLower} ${uriLower}`;
    const langLower = v.lang.toLowerCase();

    let score = 0;

    // 1. High fidelity neural voice bonuses
    if (combo.includes('online (natural)')) score += 90;
    else if (combo.includes('(natural)')) score += 80;
    else if (combo.includes('natural')) score += 60;
    else if (combo.includes('enhanced')) score += 70;
    else if (combo.includes('network')) score += 65; // Android Google Speech Services network voices
    else if (combo.includes('google')) score += 55;
    else if (combo.includes('neural')) score += 60;
    else if (combo.includes('premium')) score += 50;

    // 2. Penalize robotic / legacy synthesizers
    if (combo.includes('espeak')) score -= 250;
    if (combo.includes('compact')) score -= 60;

    // 3. Gender alignment
    const targetGender = requestedGender !== 'system' ? requestedGender : profile.gender;
    const isMale = this.isMaleVoice(v);
    const isFemale = this.isFemaleVoice(v);

    if (targetGender === 'male') {
      if (isMale) score += 45;
      if (isFemale) score -= 75;
    } else if (targetGender === 'female') {
      if (isFemale) score += 45;
      if (isMale) score -= 75;
    }

    // 4. Preferred keyword matches for the profile
    for (let i = 0; i < profile.preferredKeywords.length; i++) {
      const kw = profile.preferredKeywords[i].toLowerCase();
      if (combo.includes(kw)) {
        score += Math.max(10, 60 - i * 3);
        break;
      }
    }

    // 5. Language matching (with Nigerian English en-NG and Commonwealth fallback awareness)
    const profileLangNormalized = profile.lang.toLowerCase().replace('_', '-');
    const voiceLangNormalized = langLower.replace('_', '-');

    if (voiceLangNormalized === profileLangNormalized) {
      score += 50;
    } else if (profileLangNormalized === 'en-ng') {
      // If profile is Nigerian, prioritize Commonwealth/British en-GB if en-NG is absent
      if (voiceLangNormalized === 'en-gb') {
        score += 25;
      } else if (voiceLangNormalized.startsWith('en')) {
        score += 15;
      }
    } else if (voiceLangNormalized.startsWith('en')) {
      score += 15;
    }

    return score;
  }

  public resolveVoiceAndTuning(rawVoices: SpeechSynthesisVoice[]): {
    voice?: SpeechSynthesisVoice;
    effectivePitch: number;
    effectiveRate: number;
    lang: string;
  } {
    const effectiveRawVoices =
      rawVoices.length > 0 ? rawVoices : this.cachedVoices;
    const enVoices = effectiveRawVoices.filter((v) =>
      v.lang.toLowerCase().startsWith('en')
    );
    const pool = enVoices.length > 0 ? enVoices : effectiveRawVoices;

    // Handle device default choice
    if (this.voiceURI === 'preset:system-default') {
      let defaultVoice: SpeechSynthesisVoice | undefined;
      if (this.voiceGender === 'male') {
        defaultVoice =
          pool.find((v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)) ??
          effectiveRawVoices.find(
            (v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)
          ) ??
          pool.find((v) => !this.isFemaleVoice(v)) ??
          effectiveRawVoices.find((v) => !this.isFemaleVoice(v));
      } else if (this.voiceGender === 'female') {
        defaultVoice =
          pool.find((v) => this.isFemaleVoice(v)) ??
          pool.find((v) => v.default) ??
          pool[0];
      } else {
        defaultVoice = pool.find((v) => v.default) ?? pool[0];
      }

      let effPitch = this.pitch;
      if (this.voiceGender === 'male') {
        const isActuallyMale =
          defaultVoice &&
          this.isMaleVoice(defaultVoice) &&
          !this.isFemaleVoice(defaultVoice);
        if (!isActuallyMale) {
          effPitch = Math.min(effPitch, 0.7);
          if (defaultVoice && this.isFemaleVoice(defaultVoice)) {
            defaultVoice = undefined;
          }
        }
      }

      return {
        voice: defaultVoice,
        effectivePitch: effPitch,
        effectiveRate: this.rate,
        lang: defaultVoice?.lang || this.lang,
      };
    }

    // Normalize voice URI (handling presets & aliases)
    const effectiveURI = this.normalizeVoiceURI(this.voiceURI);

    if (effectiveURI.startsWith('preset:')) {
      const profile =
        CURATED_VOICE_PROFILES.find((p) => p.voiceURI === effectiveURI) ??
        CURATED_VOICE_PROFILES[0];

      let matchedVoice: SpeechSynthesisVoice | undefined;

      if (pool.length > 0) {
        let candidates = pool;

        // If profile is Nigerian English, first check for any en-NG voices
        if (profile.lang === 'en-NG') {
          const nigerianVoices = pool.filter((v) => {
            const langLower = v.lang.toLowerCase().replace('_', '-');
            const isNigerianLang =
              langLower === 'en-ng' ||
              langLower.startsWith('en-ng-') ||
              langLower === 'pcm' ||
              langLower.startsWith('pcm-') ||
              langLower === 'eng-nga' ||
              langLower === 'en-nga';
            const isNigerianName = `${v.name} ${v.voiceURI || ''}`
              .toLowerCase()
              .includes('nigeri');
            return isNigerianLang || isNigerianName;
          });
          if (nigerianVoices.length > 0) {
            candidates = nigerianVoices;
          }
        }

        // Strict Gender Filtering for Mobile (iOS Safari & Android Chrome)
        const targetGender = profile.gender;

        if (targetGender === 'male') {
          // Strictly eliminate female models when male is selected
          const verifiedMaleCandidates = candidates.filter(
            (v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)
          );
          if (verifiedMaleCandidates.length > 0) {
            candidates = verifiedMaleCandidates;
          } else {
            // Search all effectiveRawVoices in case language pool was overly narrow
            const globalMaleVoices = effectiveRawVoices.filter(
              (v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)
            );
            if (globalMaleVoices.length > 0) {
              candidates = globalMaleVoices;
            } else {
              // No verified male voices found. Strictly exclude any female voices
              const neutralCandidates = candidates.filter(
                (v) => !this.isFemaleVoice(v)
              );
              candidates =
                neutralCandidates.length > 0
                  ? neutralCandidates
                  : effectiveRawVoices.filter((v) => !this.isFemaleVoice(v));
            }
          }
        } else if (targetGender === 'female') {
          const verifiedFemaleCandidates = candidates.filter(
            (v) => this.isFemaleVoice(v)
          );
          if (verifiedFemaleCandidates.length > 0) {
            candidates = verifiedFemaleCandidates;
          }
        }

        const scored = candidates
          .map((v) => ({
            voice: v,
            score: this.scoreVoiceForProfile(v, profile, targetGender),
          }))
          .sort((a, b) => b.score - a.score);

        matchedVoice = scored[0]?.voice;
      }

      // Ensure acoustic pastoral tuning
      let targetPitch = this.pitch * profile.pitchMultiplier;
      if (profile.gender === 'male') {
        const isActuallyMale =
          matchedVoice &&
          this.isMaleVoice(matchedVoice) &&
          !this.isFemaleVoice(matchedVoice);
        if (!isActuallyMale) {
          // If mobile device voice is neutral or only female exists, lower pitch down to 0.70x
          // to give unmistakable masculine baritone resonance
          targetPitch = Math.min(targetPitch, 0.7);
          // If the only voice found was actually female, do NOT bind utterance.voice to that female model!
          // Leaving voice undefined lets mobile OS synthesize with default voice shifted to masculine baritone.
          if (matchedVoice && this.isFemaleVoice(matchedVoice)) {
            matchedVoice = undefined;
          }
        }
      } else if (profile.gender === 'female' || this.voiceGender === 'female') {
        const isActuallyFemale = matchedVoice && this.isFemaleVoice(matchedVoice);
        if (!isActuallyFemale) {
          targetPitch = Math.max(targetPitch, 1.15);
        }
      }

      return {
        voice: matchedVoice,
        effectivePitch: Math.max(0.5, Math.min(1.5, targetPitch)),
        effectiveRate: Math.max(
          0.5,
          Math.min(2.0, this.rate * profile.rateMultiplier)
        ),
        lang: matchedVoice?.lang || profile.lang,
      };
    }

    // Direct system voiceURI selected
    if (this.voiceURI) {
      const selected = effectiveRawVoices.find((v) => v.voiceURI === this.voiceURI);
      if (selected) {
        let p = this.pitch;
        let v: SpeechSynthesisVoice | undefined = selected;
        if (this.voiceGender === 'male' && (!this.isMaleVoice(selected) || this.isFemaleVoice(selected))) {
          p = Math.min(p, 0.7);
          if (this.isFemaleVoice(selected)) {
            v = undefined;
          }
        } else if (this.voiceGender === 'female' && !this.isFemaleVoice(selected)) {
          p = Math.max(p, 1.08);
        }
        return {
          voice: v,
          effectivePitch: Math.max(0.5, Math.min(1.5, p)),
          effectiveRate: Math.max(0.5, Math.min(2.0, this.rate * 0.93)),
          lang: selected.lang || this.lang,
        };
      }
    }

    // Gender fallback
    let fallbackVoice: SpeechSynthesisVoice | undefined;
    let fallbackPitch = this.pitch * 0.86;
    if (this.voiceGender === 'male') {
      fallbackVoice =
        pool.find((v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)) ||
        effectiveRawVoices.find((v) => this.isMaleVoice(v) && !this.isFemaleVoice(v)) ||
        pool.find((v) => !this.isFemaleVoice(v)) ||
        effectiveRawVoices.find((v) => !this.isFemaleVoice(v));
      if (!fallbackVoice || !this.isMaleVoice(fallbackVoice) || this.isFemaleVoice(fallbackVoice)) {
        fallbackPitch = 0.7;
        if (fallbackVoice && this.isFemaleVoice(fallbackVoice)) {
          fallbackVoice = undefined;
        }
      }
    } else if (this.voiceGender === 'female') {
      fallbackVoice = pool.find((v) => this.isFemaleVoice(v)) || pool[0];
      fallbackPitch = this.pitch * 0.98;
      if (!fallbackVoice || !this.isFemaleVoice(fallbackVoice)) {
        fallbackPitch = 1.15;
      }
    } else {
      fallbackVoice = pool.find((v) => v.localService) ?? pool[0];
    }

    return {
      voice: fallbackVoice,
      effectivePitch: Math.max(0.5, Math.min(1.5, fallbackPitch)),
      effectiveRate: Math.max(0.5, Math.min(2.0, this.rate * 0.93)),
      lang: fallbackVoice?.lang || this.lang,
    };
  }

  public static tuneTextProsody(text: string): string {
    let tuned = text;

    // 1. Spacing after punctuation marks so the speech engine breathes naturally
    tuned = tuned.replace(/;(?=\S)/g, '; ');
    tuned = tuned.replace(/:(?=\S)/g, ': ');

    // 2. Expand common scripture/devotional abbreviations and verse ranges to natural spoken English
    tuned = tuned.replace(/\b(?:vs|vv)\.\s*(\d+)\s*[-–—]\s*(\d+)/gi, 'verses $1 to $2');
    tuned = tuned.replace(/\b(?:vs|vv)\.\s*(\d+)/gi, 'verses $1');
    tuned = tuned.replace(/\bv\.\s*(\d+)\s*[-–—]\s*(\d+)/gi, 'verses $1 to $2');
    tuned = tuned.replace(/\bv\.\s*(\d+)/gi, 'verse $1');
    tuned = tuned.replace(/\bch\.\s*(\d+)/gi, 'chapter $1');

    // 3. Em-dashes and en-dashes: replace with comma pause so speech engine produces a natural breath pause
    tuned = tuned.replace(/\s*[—–]\s*/g, ', ');

    // 4. Clean up any excess spaces
    tuned = tuned.replace(/\s{2,}/g, ' ').trim();

    return tuned;
  }

  public static calculateBreathingPauseMs(currentChunk: TtsChunk, nextChunk?: TtsChunk): number {
    if (!nextChunk) return 0;

    // 1. Paragraph / verse transition: 480ms contemplative breath & pause
    if (nextChunk.paragraphIndex !== currentChunk.paragraphIndex) {
      return 480;
    }

    const trimmed = currentChunk.text.trim();
    const lastChar = trimmed.slice(-1);

    // 2. Full sentence ending (period, question, exclamation): 240ms breath pause
    if (['.', '!', '?'].includes(lastChar)) {
      return 240;
    }

    // 3. Clause boundary (semicolon, colon, comma): 120ms micro-pause
    if ([',', ';', ':', '—', '–'].includes(lastChar)) {
      return 120;
    }

    // Default inter-chunk breath
    return 80;
  }

  private speakCurrentChunk(activeSessionId: number): void {
    if (activeSessionId !== this.sessionId || this.state !== 'speaking') {
      return;
    }

    if (this.currentIndex >= this.chunks.length) {
      this.clearTimers();
      this.releaseWakeLock();
      this.stopSilentAudioSession();
      this.updateMediaSession(false);
      this.setState('idle');
      this.emitEnd();
      return;
    }

    const chunk = this.chunks[this.currentIndex];
    const synth = window.speechSynthesis;
    synth.cancel();

    const rawVoices = synth.getVoices();
    const { voice, effectivePitch, effectiveRate, lang } =
      this.resolveVoiceAndTuning(rawVoices);

    const tunedText = WebSpeechEngine.tuneTextProsody(chunk.text);
    const utterance = new SpeechSynthesisUtterance(tunedText);
    utterance.rate = effectiveRate;
    utterance.pitch = effectivePitch;
    utterance.lang = lang;
    if (voice) utterance.voice = voice;

    // Watchdog timer to prevent speech engine stalls
    const estimatedSeconds = Math.max(2, tunedText.length / (10 * this.rate));
    const watchdogMs = Math.round((estimatedSeconds * 3 + 6) * 1000);
    this.clearWatchdog();
    this.watchdogTimer = setTimeout(() => {
      if (activeSessionId !== this.sessionId || this.state !== 'speaking') return;
      synth.cancel();
      this.emitChunkEnd(this.currentIndex, chunk);
      this.currentIndex++;
      this.speakCurrentChunk(activeSessionId);
    }, watchdogMs);

    utterance.onstart = () => {
      if (activeSessionId !== this.sessionId) return;
      this.emitChunkStart(this.currentIndex, chunk);
    };

    utterance.onboundary = (event: SpeechSynthesisEvent) => {
      if (activeSessionId !== this.sessionId) return;
      if (typeof event.charIndex === 'number') {
        this.emitBoundary(this.currentIndex, event.charIndex);
      }
    };

    utterance.onend = () => {
      if (activeSessionId !== this.sessionId || this.state !== 'speaking') return;
      this.clearWatchdog();
      this.emitChunkEnd(this.currentIndex, chunk);
      this.currentIndex++;

      if (this.currentIndex >= this.chunks.length) {
        this.clearTimers();
        this.releaseWakeLock();
        this.stopSilentAudioSession();
        this.updateMediaSession(false);
        this.setState('idle');
        this.emitEnd();
        return;
      }

      const nextChunk = this.chunks[this.currentIndex];
      const pauseMs = WebSpeechEngine.calculateBreathingPauseMs(chunk, nextChunk);

      if (pauseMs > 0) {
        this.pauseTimer = setTimeout(() => {
          if (activeSessionId !== this.sessionId || this.state !== 'speaking') return;
          this.speakCurrentChunk(activeSessionId);
        }, pauseMs);
      } else {
        this.speakCurrentChunk(activeSessionId);
      }
    };

    utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
      if (activeSessionId !== this.sessionId) return;
      if (event.error === 'canceled' || event.error === 'interrupted') {
        return;
      }
      this.clearWatchdog();
      this.emitError(`Speech synthesis error: ${event.error}`);
      if (this.state === 'speaking') {
        this.currentIndex++;
        this.speakCurrentChunk(activeSessionId);
      }
    };

    this.emitChunkStart(this.currentIndex, chunk);
    if (synth.paused) {
      synth.resume();
    }
    synth.speak(utterance);
  }

  public pause(): void {
    if (this.state !== 'speaking') return;
    this.sessionId++;
    this.clearTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.releaseWakeLock();
    this.stopSilentAudioSession();
    this.updateMediaSession(false);
    this.setState('paused');
  }

  public resume(): void {
    if (this.state !== 'paused' || this.chunks.length === 0) return;
    this.sessionId++;
    void this.acquireWakeLock();
    this.startSilentAudioSession();
    this.updateMediaSession(true);
    this.setState('speaking');
    this.speakCurrentChunk(this.sessionId);
  }

  public cancel(): void {
    this.sessionId++;
    this.clearTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.releaseWakeLock();
    this.stopSilentAudioSession();
    this.updateMediaSession(false);
    this.setState('idle');
  }

  public jumpToChunk(index: number): void {
    if (this.chunks.length === 0) return;
    this.clearTimers();
    const clamped = Math.max(0, Math.min(index, this.chunks.length - 1));
    this.currentIndex = clamped;
    if (this.state === 'speaking') {
      this.sessionId++;
      this.speakCurrentChunk(this.sessionId);
    } else if (this.state === 'paused') {
      this.emitChunkStart(this.currentIndex, this.chunks[this.currentIndex]);
    }
  }

  public nextChunk(): void {
    if (this.currentIndex < this.chunks.length - 1) {
      this.jumpToChunk(this.currentIndex + 1);
    }
  }

  public previousChunk(): void {
    if (this.currentIndex > 0) {
      this.jumpToChunk(this.currentIndex - 1);
    }
  }

  public setRate(rate: number): void {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
    if (this.state === 'speaking') {
      this.sessionId++;
      this.speakCurrentChunk(this.sessionId);
    }
  }

  public setPitch(pitch: number): void {
    this.pitch = Math.max(0.5, Math.min(1.5, pitch));
    if (this.state === 'speaking') {
      this.sessionId++;
      this.speakCurrentChunk(this.sessionId);
    }
  }

  public setVoice(voiceURI: string): void {
    this.voiceURI = voiceURI;
    const eff = this.normalizeVoiceURI(voiceURI);
    const prof = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === eff);
    if (prof) {
      this.voiceGender = prof.gender;
    }
    if (this.state === 'speaking') {
      this.sessionId++;
      this.speakCurrentChunk(this.sessionId);
    }
  }

  public setVoiceGender(gender: 'male' | 'female' | 'system'): void {
    this.voiceGender = gender;
    if (this.state === 'speaking') {
      this.sessionId++;
      this.speakCurrentChunk(this.sessionId);
    }
  }

  public getState(): TtsPlaybackState {
    return this.state;
  }

  public getCurrentChunkIndex(): number {
    return this.currentIndex;
  }

  public subscribe(callbacks: TtsEngineCallbacks): () => void {
    this.subscribers.add(callbacks);
    return () => {
      this.subscribers.delete(callbacks);
    };
  }

  private setState(state: TtsPlaybackState): void {
    this.state = state;
    for (const s of this.subscribers) {
      s.onStateChange?.(state);
    }
  }

  private emitChunkStart(index: number, chunk: TtsChunk): void {
    for (const s of this.subscribers) s.onChunkStart?.(index, chunk);
  }

  private emitChunkEnd(index: number, chunk: TtsChunk): void {
    for (const s of this.subscribers) s.onChunkEnd?.(index, chunk);
  }

  private emitBoundary(chunkIndex: number, charIndex: number): void {
    for (const s of this.subscribers) s.onBoundary?.(chunkIndex, charIndex);
  }

  private emitError(err: string): void {
    for (const s of this.subscribers) s.onError?.(err);
  }

  private emitEnd(): void {
    for (const s of this.subscribers) s.onEnd?.();
  }

  private clearTimers(): void {
    this.clearWatchdog();
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.sleepTimer) {
      clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private async acquireWakeLock(): Promise<void> {
    if (
      typeof navigator !== 'undefined' &&
      'wakeLock' in navigator &&
      !this.wakeLock
    ) {
      try {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      } catch {
        // WakeLock request error ignored
      }
    }
  }

  private releaseWakeLock(): void {
    if (this.wakeLock) {
      try {
        void this.wakeLock.release();
      } catch {
        // Ignore
      }
      this.wakeLock = null;
    }
  }
}

let sharedEngine: WebSpeechEngine | null = null;

export function getTtsEngine(): WebSpeechEngine {
  if (!sharedEngine) {
    sharedEngine = new WebSpeechEngine();
  }
  return sharedEngine;
}
