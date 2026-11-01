import { NextRequest, NextResponse } from 'next/server';

// Server-side LRU audio cache for frequently played scriptures and prayers
interface CacheEntry {
  buffer: Buffer;
  contentType: string;
  timestamp: number;
}
const audioCache = new Map<string, CacheEntry>();
const MAX_CACHE_ITEMS = 300;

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

function ensureWavHeader(rawBuffer: Buffer, rawMime: string): { buffer: Buffer; mimeType: string } {
  if (rawMime.toLowerCase().includes('wav') && rawBuffer.slice(0, 4).toString('ascii') === 'RIFF') {
    return { buffer: rawBuffer, mimeType: 'audio/wav' };
  }
  if (
    rawMime.toLowerCase().includes('l16') ||
    rawMime.toLowerCase().includes('pcm') ||
    rawBuffer.slice(0, 4).toString('ascii') !== 'RIFF'
  ) {
    const sampleRate = 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = rawBuffer.length;
    const header = Buffer.alloc(44);

    header.write('RIFF', 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40);

    return {
      buffer: Buffer.concat([header, rawBuffer]),
      mimeType: 'audio/wav',
    };
  }
  return { buffer: rawBuffer, mimeType: rawMime };
}

function getVoiceStyleMapping(voice: string): { voiceName: string; style: string } {
  const isFemale = voice.startsWith('af_') || voice.startsWith('bf_');
  if (isFemale) {
    if (voice === 'af_heart' || voice === 'af_bella') {
      return {
        voiceName: 'Kore',
        style: 'Read reverently with tender warmth, soothing maternal peace, and sacred cadence for scripture reading.',
      };
    }
    if (voice === 'bf_emma') {
      return {
        voiceName: 'Aoede',
        style: 'Read with gentle British clarity, calm sacred cadence, and contemplative warmth for scripture reading.',
      };
    }
    return {
      voiceName: 'Kore',
      style: 'Read with quiet peace, gentle warmth, and sacred devotional cadence for quiet time prayer and meditation.',
    };
  }

  // Male
  if (voice === 'am_onyx') {
    return {
      voiceName: 'Fenrir',
      style: 'Read with deep, authoritative, resonant baritone and reverent solemnity for scripture reading.',
    };
  }
  if (voice === 'bm_george' || voice === 'bm_daniel') {
    return {
      voiceName: 'Puck',
      style: 'Read with dignified British clarity, calm classical cathedral lector cadence, and biblical reverence.',
    };
  }
  return {
    voiceName: 'Puck',
    style: 'Read with warm pastoral cadence, natural clarity, and deep reverence for Holy Scripture.',
  };
}

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => ({}));
    const {
      text,
      voiceId = 'am_adam',
      speed = 1.0,
    } = json;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Missing or invalid text parameter' }, { status: 400 });
    }

    // Clean text (remove excessive markdown asterisks / tags)
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#+\s+/g, '')
      .trim();

    // Map URI to Kokoro voice name
    let targetKokoroVoice = 'am_adam';
    const rawVoice = voiceId.replace('hf:kokoro:', '').replace('hf:', '').trim();

    if (rawVoice === 'mms:pcm' || rawVoice === 'mms_pcm') {
      targetKokoroVoice = 'am_adam';
    } else if (rawVoice === 'mms:eng' || rawVoice === 'mms_eng') {
      targetKokoroVoice = 'am_michael';
    } else {
      targetKokoroVoice = rawVoice || 'am_adam';
    }

    const cacheKey = `${targetKokoroVoice}:${speed}:${cleanText}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached.buffer), {
        status: 200,
        headers: {
          'Content-Type': cached.contentType,
          'Cache-Control': 'public, max-age=604800, stale-while-revalidate=2592000',
          'X-Cache': 'HIT',
          'X-Voice': targetKokoroVoice,
        },
      });
    }

    const apiKey = getApiKey();

    // 1. High-speed cloud synthesis (~2s latency, 0 queue wait) if API key is active
    if (apiKey) {
      const { voiceName, style } = getVoiceStyleMapping(targetKokoroVoice);
      const modelCandidates = ['gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];

      for (const model of modelCandidates) {
        try {
          const geminiPayload = {
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${style}\n\nRead the following passage:\n"${cleanText}"`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName,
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
              signal: AbortSignal.timeout(3500),
            }
          );

          if (res.ok) {
            const data = await res.json();
            const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
            if (inline?.data) {
              const rawBuf = Buffer.from(inline.data, 'base64');
              const { buffer: wavBuf, mimeType } = ensureWavHeader(rawBuf, inline.mimeType || 'audio/wav');

              // Store in LRU cache
              if (audioCache.size >= MAX_CACHE_ITEMS) {
                const oldestKey = audioCache.keys().next().value;
                if (oldestKey) audioCache.delete(oldestKey);
              }
              audioCache.set(cacheKey, {
                buffer: wavBuf,
                contentType: mimeType,
                timestamp: Date.now(),
              });

              return new NextResponse(new Uint8Array(wavBuf), {
                status: 200,
                headers: {
                  'Content-Type': mimeType,
                  'Cache-Control': 'public, max-age=604800, stale-while-revalidate=2592000',
                  'X-Cache': 'MISS',
                  'X-Voice': targetKokoroVoice,
                  'X-Engine': 'fast-cloud',
                },
              });
            }
          }
        } catch {
          // Continue to next candidate or fallback
        }
      }
    }

    // 2. Call Hugging Face Kokoro-TTS Space with strict 2.5s queue budget
    const sessionHash = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const speedVal = typeof speed === 'number' && speed >= 0.5 && speed <= 2.0 ? speed : 1.0;

    const joinRes = await fetch('https://hexgrad-kokoro-tts.hf.space/gradio_api/queue/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [cleanText, targetKokoroVoice, speedVal, false], // false = CPU generation
        fn_index: 4,
        session_hash: sessionHash,
      }),
      signal: AbortSignal.timeout(2500),
    });

    if (!joinRes.ok) {
      return NextResponse.json(
        { error: 'Narrator stream busy' },
        { status: 502 }
      );
    }

    // Read SSE stream with tight 3.0s budget
    const dataRes = await fetch(
      `https://hexgrad-kokoro-tts.hf.space/gradio_api/queue/data?session_hash=${sessionHash}`,
      { signal: AbortSignal.timeout(3000) }
    );

    if (!dataRes.ok || !dataRes.body) {
      return NextResponse.json(
        { error: 'Failed to open queue stream' },
        { status: 502 }
      );
    }

    const reader = dataRes.body.getReader();
    const decoder = new TextDecoder();
    let audioUrl: string | null = null;
    let streamBuffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      streamBuffer += decoder.decode(value, { stream: true });
      const lines = streamBuffer.split('\n');
      streamBuffer = lines.pop() || ''; // keep remainder

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;

        try {
          const parsed = JSON.parse(jsonStr);
          if (parsed.msg === 'process_completed') {
            const fileData = parsed.output?.data?.[0];
            if (fileData?.url) {
              audioUrl = fileData.url;
            }
            break;
          }
        } catch {
          // ignore unparseable partial SSE chunk
        }
      }

      if (audioUrl) break;
    }

    if (!audioUrl) {
      return NextResponse.json(
        { error: 'Queue busy' },
        { status: 503 }
      );
    }

    // Fetch the generated WAV audio
    const audioRes = await fetch(audioUrl, { signal: AbortSignal.timeout(5000) });
    if (!audioRes.ok) {
      return NextResponse.json(
        { error: 'Failed to download synthesized audio' },
        { status: 502 }
      );
    }

    const arrayBuffer = await audioRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = 'audio/wav';

    // Store in LRU cache
    if (audioCache.size >= MAX_CACHE_ITEMS) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey) audioCache.delete(oldestKey);
    }
    audioCache.set(cacheKey, {
      buffer,
      contentType,
      timestamp: Date.now(),
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=604800, stale-while-revalidate=2592000',
        'X-Cache': 'MISS',
        'X-Voice': targetKokoroVoice,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Voice synthesis error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
