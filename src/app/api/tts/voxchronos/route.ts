import { NextRequest, NextResponse } from 'next/server';
import {
  type SynthesisConfig,
  VOXCHRONOS_PERSONAS,
  VOXCHRONOS_ACCENTS,
} from '@/engines/tts/voxchronos-voices';
import {
  normalizeDocumentText,
  compileSynthesisPayload,
  ensureValidWavBytes,
} from '@/engines/tts/voxchronos-normalizer';

export const runtime = 'nodejs';

// High-capacity server-side LRU audio cache for zero-latency repeat & lookahead segment playback
interface CacheEntry {
  audioBuffer: Buffer;
  mimeType: string;
  sourceMode: 'master-bus' | 'studio-edge' | 'broadcast-bus';
  durationSec: number;
}

const synthesisLruCache = new Map<string, CacheEntry>();
const inFlightSyntheses = new Map<string, Promise<CacheEntry | null>>();
const MAX_CACHE_ENTRIES = 400;

function setCache(key: string, entry: CacheEntry) {
  if (synthesisLruCache.has(key)) {
    synthesisLruCache.delete(key);
  } else if (synthesisLruCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = synthesisLruCache.keys().next().value;
    if (oldestKey) synthesisLruCache.delete(oldestKey);
  }
  synthesisLruCache.set(key, entry);
}

function getApiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY;
  if (!key || key.trim() === '' || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key.trim();
}

/**
 * Resolves the dedicated Male or Female regional studio neural voice and SSML prosody contour
 * matching VoxChronos-Studio specifications.
 */
function resolveStudioNeuralVoice(
  personaId: string,
  gender: 'male' | 'female',
  localeCode: string,
  emotionPreset: string,
  tempoMultiplier: number
): { voice: string; lang: string; pitch: string; rate: string; volume: string } {
  const loc = (localeCode || 'en-GB').toLowerCase();

  let basePitchHz = 0;
  if (personaId === 'announcer-studio-master') basePitchHz = -6;
  else if (personaId === 'julian-male-bass') basePitchHz = -8;
  else if (personaId === 'marcus-male-baritone') basePitchHz = -4;
  else if (personaId === 'liam-male-tenor') basePitchHz = 2;
  else if (personaId === 'elena-female-contralto') basePitchHz = -5;
  else if (personaId === 'clara-female-soprano') basePitchHz = 1;

  let ratePct = 0;
  if (emotionPreset === 'sacred_liturgical') {
    ratePct = -3;
    basePitchHz -= 1;
  } else if (emotionPreset === 'reflective_intimate') {
    ratePct = -4;
    basePitchHz -= 1;
  } else if (emotionPreset === 'urgent_command') {
    ratePct = 4;
    basePitchHz += 1;
  } else if (emotionPreset === 'enthusiastic_keynote') {
    ratePct = 2;
    basePitchHz += 2;
  }

  if (tempoMultiplier !== 1.0) {
    ratePct += Math.round((tempoMultiplier - 1.0) * 100);
  }

  const pitch = `${basePitchHz >= 0 ? '+' : ''}${basePitchHz}Hz`;
  const rate = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;
  const volume = '+0%';

  if (loc.startsWith('en-us')) {
    if (gender === 'male') {
      const v =
        personaId === 'announcer-studio-master'
          ? 'en-US-AndrewNeural'
          : personaId === 'julian-male-bass'
          ? 'en-US-EricNeural'
          : personaId === 'liam-male-tenor'
          ? 'en-US-GuyNeural'
          : 'en-US-ChristopherNeural';
      return { voice: v, lang: 'en-US', pitch, rate, volume };
    }
    const v =
      personaId === 'elena-female-contralto'
        ? 'en-US-JennyNeural'
        : 'en-US-AriaNeural';
    return { voice: v, lang: 'en-US', pitch, rate, volume };
  }

  if (loc.startsWith('en-ie') || loc.startsWith('en-sc')) {
    return {
      voice: gender === 'male' ? 'en-IE-ConnorNeural' : 'en-IE-EmilyNeural',
      lang: 'en-IE',
      pitch,
      rate,
      volume,
    };
  }

  if (loc.startsWith('en-au') || loc.startsWith('en-za')) {
    return {
      voice: gender === 'male' ? 'en-AU-WilliamNeural' : 'en-AU-NatashaNeural',
      lang: 'en-AU',
      pitch,
      rate,
      volume,
    };
  }

  if (loc.startsWith('en-ng')) {
    return {
      voice: gender === 'male' ? 'en-NG-AbeoNeural' : 'en-NG-EzinneNeural',
      lang: 'en-NG',
      pitch,
      rate,
      volume,
    };
  }

  if (loc.startsWith('fr')) {
    return {
      voice: gender === 'male' ? 'fr-FR-HenriNeural' : 'fr-FR-DeniseNeural',
      lang: 'fr-FR',
      pitch,
      rate,
      volume,
    };
  }

  if (loc.startsWith('en-in')) {
    return {
      voice: gender === 'male' ? 'en-IN-PrabhatNeural' : 'en-IN-NeerjaNeural',
      lang: 'en-IN',
      pitch,
      rate,
      volume,
    };
  }

  if (loc.startsWith('ja')) {
    return {
      voice: gender === 'male' ? 'ja-JP-KeitaNeural' : 'ja-JP-NanamiNeural',
      lang: 'ja-JP',
      pitch,
      rate,
      volume,
    };
  }

  // Default: en-GB Received Pronunciation
  if (gender === 'male') {
    const v =
      personaId === 'announcer-studio-master'
        ? 'en-GB-RyanNeural'
        : personaId === 'julian-male-bass'
        ? 'en-GB-ThomasNeural'
        : 'en-GB-RyanNeural';
    return { voice: v, lang: 'en-GB', pitch, rate, volume };
  }
  const v =
    personaId === 'elena-female-contralto'
      ? 'en-GB-LibbyNeural'
      : 'en-GB-SoniaNeural';
  return { voice: v, lang: 'en-GB', pitch, rate, volume };
}

/**
 * Stage 1: High-Speed Studio Neural Vocal Multiplexer (Microsoft Edge Cognitive Services)
 * Streams pristine 24kHz MP3 audio with 0 quota limits and immediate response.
 */
async function synthesizeWithEdgeTts(
  cleanText: string,
  spec: { voice: string; lang: string; pitch: string; rate: string; volume: string }
): Promise<Buffer | null> {
  try {
    const { EdgeTTS } = await import('node-edge-tts');
    const tts = new EdgeTTS({
      voice: spec.voice,
      lang: spec.lang,
      outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
      pitch: spec.pitch,
      rate: spec.rate,
      volume: spec.volume,
      timeout: 8000,
    });
    const chunks: Buffer[] = [];
    for await (const chunk of tts.streamAudio(cleanText)) {
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk);
      }
    }
    const buf = Buffer.concat(chunks);
    if (buf.length > 200) {
      return buf;
    }
    return null;
  } catch (err) {
    console.warn('Edge TTS synthesis warning:', err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Stage 3: Quota-Unlimited Acoustic Broadcast Bus Fallback
 */
async function synthesizeWithBroadcastBus(
  text: string,
  localeCode: string
): Promise<Buffer | null> {
  try {
    const tlMap: Record<string, string> = {
      'en-GB': 'en-GB',
      'en-US': 'en-US',
      'en-IE': 'en-IE',
      'en-AU': 'en-AU',
      'en-NG': 'en-NG',
      'fr-FR': 'fr',
      'en-IN': 'en-IN',
      'ja-JP': 'ja',
    };
    const tl = tlMap[localeCode] || 'en-GB';
    const clean = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return null;

    const words = clean.split(/\s+/);
    const clauses: string[] = [];
    let cur = '';
    for (const w of words) {
      if (!cur) cur = w;
      else if ((cur + ' ' + w).length <= 180) cur += ' ' + w;
      else {
        clauses.push(cur);
        cur = w;
      }
    }
    if (cur) clauses.push(cur);

    const parts: Buffer[] = [];
    for (const clause of clauses) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
        clause
      )}&tl=${encodeURIComponent(tl)}&client=tw-ob`;
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`Broadcast TTS HTTP ${res.status}`);
      parts.push(Buffer.from(await res.arrayBuffer()));
    }
    return Buffer.concat(parts);
  } catch (err) {
    console.warn('Broadcast TTS fallback warning:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';

    if (!rawText) {
      return NextResponse.json(
        { error: 'Text is required for VoxChronos voice synthesis.' },
        { status: 400 }
      );
    }

    const scriptText =
      body.skipNormalization === true
        ? rawText
        : normalizeDocumentText(rawText);

    const voiceId = body.voiceId || 'marcus-male-baritone';
    const accentId = body.accentId || 'lagos-nigerian';
    const tempoMultiplier = Math.max(
      0.5,
      Math.min(2.0, Number(body.tempoMultiplier || body.speed) || 1.0)
    );
    const emotionPreset = body.emotionPreset || 'sacred_liturgical';

    const persona =
      VOXCHRONOS_PERSONAS.find((p) => p.id === voiceId) ||
      VOXCHRONOS_PERSONAS[0];
    const accent =
      VOXCHRONOS_ACCENTS.find((a) => a.id === accentId) ||
      VOXCHRONOS_ACCENTS[0];

    const config: SynthesisConfig = {
      voiceId: persona.id,
      genderFilter: persona.gender,
      engineTier: 'studio-master',
      accentId: accent.id,
      tempoMultiplier,
      pitchLockEnabled: true,
      emotion: {
        presetId: emotionPreset,
        intensity: 58,
        warmth: 88,
        expressiveness: 65,
        crispness: 85,
      },
      scriptText,
    };

    const compiled = compileSynthesisPayload(config);
    const cacheKey = `${persona.id}:${accent.id}:${tempoMultiplier}:${emotionPreset}:${scriptText}`;

    // 1. Check server-side LRU cache
    let entry = synthesisLruCache.get(cacheKey);

    // 2. Check in-flight synthesis deduplication
    if (!entry && inFlightSyntheses.has(cacheKey)) {
      try {
        const inFlightResult = await inFlightSyntheses.get(cacheKey)!;
        if (inFlightResult) entry = inFlightResult;
      } catch {
        // Fall through on error
      }
    }

    if (!entry) {
      const taskPromise = (async (): Promise<CacheEntry | null> => {
        const cleanSpokenText = scriptText
          .replace(/<[^>]+>/g, ' ')
          .replace(/\|[^|]+\|/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (!cleanSpokenText) return null;

        let audioBuffer: Buffer | null = null;
        let mimeType = 'audio/mpeg';
        let sourceMode: 'master-bus' | 'studio-edge' | 'broadcast-bus' = 'studio-edge';

        // Stage 1: Studio Neural Vocal Multiplexer (Edge TTS)
        const neuralSpec = resolveStudioNeuralVoice(
          persona.id,
          persona.gender,
          accent.localeCode,
          emotionPreset,
          tempoMultiplier
        );

        const edgeBuf = await synthesizeWithEdgeTts(cleanSpokenText, neuralSpec);
        if (edgeBuf && edgeBuf.length > 200) {
          audioBuffer = edgeBuf;
          mimeType = 'audio/mpeg';
          sourceMode = 'studio-edge';
        }

        // Stage 2: Secondary Gemini Cloud TTS Cascade (if API key is present)
        if (!audioBuffer) {
          const apiKey = getApiKey();
          if (apiKey) {
            const modelCandidates = [
              'gemini-2.5-flash-preview-tts',
              'gemini-2.0-flash',
            ];

            for (const model of modelCandidates) {
              try {
                const geminiPayload = {
                  contents: [
                    {
                      role: 'user',
                      parts: [
                        {
                          text: `${compiled.styleDirective}\n\nRead the following passage aloud:\n"${compiled.decoratedText}"`,
                        },
                      ],
                    },
                  ],
                  generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: {
                          voiceName: compiled.internalVoiceCode,
                        },
                      },
                    },
                  },
                };

                const res = await fetch(
                  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(geminiPayload),
                    signal: AbortSignal.timeout(4500),
                  }
                );

                if (res.ok) {
                  const data = await res.json();
                  const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
                  if (inline?.data) {
                    const rawBuf = Buffer.from(inline.data, 'base64');
                    const verified = ensureValidWavBytes(new Uint8Array(rawBuf), 24000);
                    audioBuffer = Buffer.from(verified);
                    mimeType = 'audio/wav';
                    sourceMode = 'master-bus';
                    break;
                  }
                }
              } catch {
                // Try next candidate
              }
            }
          }
        }

        // Stage 3: Secondary Quota-Unlimited Acoustic Broadcast Bus Fallback
        if (!audioBuffer) {
          const broadcastBuf = await synthesizeWithBroadcastBus(
            cleanSpokenText,
            accent.localeCode
          );
          if (broadcastBuf && broadcastBuf.length > 200) {
            audioBuffer = broadcastBuf;
            mimeType = 'audio/mpeg';
            sourceMode = 'broadcast-bus';
          }
        }

        if (!audioBuffer) {
          return null;
        }

        const durationSec = Math.max(
          0.5,
          Math.round(
            (mimeType === 'audio/wav'
              ? (audioBuffer.length - 44) / 48000
              : audioBuffer.length / 12000) * 10
          ) / 10
        );

        const newEntry: CacheEntry = {
          audioBuffer,
          mimeType,
          sourceMode,
          durationSec,
        };
        setCache(cacheKey, newEntry);
        return newEntry;
      })();

      inFlightSyntheses.set(cacheKey, taskPromise);
      try {
        entry = (await taskPromise) ?? undefined;
      } finally {
        inFlightSyntheses.delete(cacheKey);
      }
    }

    if (!entry) {
      // Return 503 so client reader immediately falls back to native Web Speech API
      // NEVER returns a synthetic humming sine wave tone!
      return NextResponse.json(
        {
          error:
            'Voice synthesis service temporarily unavailable. Falling back to native device speech.',
        },
        { status: 503 }
      );
    }

    const acceptsJson = req.headers.get('accept')?.includes('application/json');
    if (acceptsJson) {
      return NextResponse.json({
        audioBase64: entry.audioBuffer.toString('base64'),
        mimeType: entry.mimeType,
        durationSec: entry.durationSec,
        cacheHit: synthesisLruCache.has(cacheKey),
        sourceMode: entry.sourceMode,
        voiceId: persona.id,
        accentId: accent.id,
        latencyMs: Date.now() - startTime,
      });
    }

    return new Response(new Uint8Array(entry.audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': entry.mimeType,
        'Content-Length': entry.audioBuffer.length.toString(),
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        'X-VoxChronos-Cache': synthesisLruCache.has(cacheKey) ? 'HIT' : 'MISS',
        'X-VoxChronos-Source': entry.sourceMode,
      },
    });
  } catch (error) {
    console.error('VoxChronos synthesis error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Internal error during voice synthesis.',
      },
      { status: 500 }
    );
  }
}
