import { NextResponse } from 'next/server';
import { z } from 'zod';

const TranscribeRequestSchema = z.object({
  audioBase64: z.string().min(1, 'Audio data is required'),
  mimeType: z.string().optional().default('audio/webm'),
  language: z.string().optional().default('en-NG'),
  apiKeyOverride: z.string().optional(),
});

function sanitizeTranscript(text: string): string {
  if (!text) return '';
  return text
    .replace(/^(\*+|\#+|\>+)\s*/gm, '')
    .replace(/^\s*(Here is the transcription|Transcription|Transcript):\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .trim();
}

function deriveNoteTitle(transcript: string): string {
  if (!transcript || transcript.length < 5) return 'Spiritual Voice Note';
  const clean = transcript
    .replace(/[^\w\s-]/g, '')
    .trim();
  const words = clean.split(/\s+/).slice(0, 6).join(' ');
  if (!words) return 'Spiritual Voice Note';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = TranscribeRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid audio transcription payload', details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { audioBase64, mimeType, language, apiKeyOverride } = parsed.data;

    // Extract raw base64 if a data URL was passed
    let rawBase64 = audioBase64;
    let resolvedMimeType = mimeType || 'audio/webm';
    if (audioBase64.includes(';base64,')) {
      const parts = audioBase64.split(';base64,');
      const header = parts[0];
      rawBase64 = parts[1];
      const match = header.match(/data:([^;]+)/);
      if (match && match[1]) {
        resolvedMimeType = match[1];
      }
    }

    // Standardize mime type for Gemini (strip codec suffix if present)
    if (resolvedMimeType.includes('codecs=')) {
      resolvedMimeType = resolvedMimeType.split(';')[0].trim();
    }
    if (resolvedMimeType === 'audio/mp4' || resolvedMimeType === 'audio/m4a' || resolvedMimeType === 'audio/x-m4a') {
      resolvedMimeType = 'audio/mp4';
    } else if (resolvedMimeType.startsWith('audio/webm')) {
      resolvedMimeType = 'audio/webm';
    } else if (resolvedMimeType.startsWith('audio/ogg')) {
      resolvedMimeType = 'audio/ogg';
    } else if (resolvedMimeType.startsWith('audio/wav') || resolvedMimeType.startsWith('audio/x-wav')) {
      resolvedMimeType = 'audio/wav';
    } else if (resolvedMimeType.startsWith('audio/aac')) {
      resolvedMimeType = 'audio/aac';
    }

    const geminiKey = apiKeyOverride?.trim() || process.env.GEMINI_API_KEY?.trim();

    if (!geminiKey) {
      return NextResponse.json(
        {
          error: 'No AI transcription key configured.',
          transcript: '',
          success: false,
        },
        { status: 200 }
      );
    }

    const languageInstruction =
      language === 'en-NG'
        ? 'The speaker may speak Nigerian English, British English, or have a West African accent. Understand and transcribe colloquial expressions, church terminology, and local Christian phrasing accurately.'
        : language === 'en-GB'
        ? 'The speaker has a British English accent. Use standard British spelling and reverent punctuation.'
        : 'The speaker speaks in English. Transcribe clearly with reverent punctuation.';

    const systemPrompt = `You are a reverent, world-class Christian scribe and transcriptionist.
Your sole mission is to accurately transcribe the spoken words in the attached audio recording into clean, reverent, and readable prose.

CRITICAL INSTRUCTIONS:
1. Preserve Biblical names, Christian theological vocabulary, Bible book names, and Scripture references (e.g., Jesus Christ, Holy Spirit, Yahweh, Paul, Romans, Galatians, Ephesians, sanctification, righteousness, faith, grace, Andrew Murray, Kenneth Hagin, Charles Spurgeon) with proper capitalization and spelling.
2. ${languageInstruction}
3. Format the transcription with natural sentence structure, proper commas, periods, and capitalization.
4. Output ONLY the transcribed words. Do NOT include any meta-text, conversational greeting, introductory phrases like "Here is the transcription:", or markdown formatting.
5. If the audio is silent or only contains inaudible breathing or background noise, output exactly: [Quiet meditation / no speech detected].`;

    const candidateModels = [
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash',
    ];

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { text: systemPrompt },
                  {
                    inlineData: {
                      mimeType: resolvedMimeType,
                      data: rawBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 2048,
            },
          }),
          signal: AbortSignal.timeout(20000),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };

          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
          const transcript = sanitizeTranscript(rawText);

          if (transcript) {
            const titleSuggestion = deriveNoteTitle(transcript);
            return NextResponse.json({
              success: true,
              transcript,
              titleSuggestion,
              modelUsed: model,
            });
          }
        }
      } catch (modelErr) {
        console.warn(`Gemini transcription error with ${model}:`, modelErr);
        // Continue to fallback model
      }
    }

    return NextResponse.json(
      {
        success: false,
        transcript: '',
        error: 'Could not transcribe audio with available AI models. Please ensure your microphone recorded audible speech.',
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error('Transcription endpoint failed:', error);
    return NextResponse.json(
      {
        success: false,
        transcript: '',
        error: error instanceof Error ? error.message : 'Transcription service error',
      },
      { status: 500 }
    );
  }
}
