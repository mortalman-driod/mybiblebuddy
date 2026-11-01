import { NextResponse } from 'next/server';
import { z } from 'zod';

const ChatRequestSchema = z.object({
  prompt: z.string().min(1).max(2000),
  apiKeyOverride: z.string().optional(),
  pastConversationsSummary: z.string().optional(),
  readingContext: z
    .object({
      activeBookId: z.string().optional(),
      activeBookTitle: z.string().optional(),
      activeBookAuthor: z.string().optional(),
      activeChapterTitle: z.string().optional(),
      activeChapterParagraphs: z.array(z.string()).optional(),
      userName: z.string().optional(),
      onboardingProfile: z
        .object({
          ageGrade: z.string().optional(),
          ageGradeLabel: z.string().optional(),
          spiritualPurposes: z.array(z.string()).optional(),
          spiritualDemandsText: z.string().optional(),
          aiInteractionStyle: z.string().optional(),
          dailyHabitGoalMinutes: z.number().optional(),
          preferredName: z.string().optional(),
          spiritualSeason: z.string().optional(),
          spiritualSeasonLabel: z.string().optional(),
          companionDemeanor: z.string().optional(),
          followUpEnabled: z.boolean().optional(),
          preferredTranslation: z.string().optional(),
        })
        .nullable()
        .optional(),
      bibleHabit: z
        .object({
          currentStreak: z.number().optional(),
          totalChaptersRead: z.number().optional(),
        })
        .nullable()
        .optional(),
    })
    .optional(),
  retrievedPassages: z
    .array(
      z.object({
        bookId: z.string().optional(),
        bookTitle: z.string(),
        author: z.string(),
        chapterTitle: z.string(),
        text: z.string(),
      })
    )
    .optional(),
  retrievedScriptures: z
    .array(
      z.object({
        reference: z.string(),
        text: z.string(),
      })
    )
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional(),
});

function preserveLinksAndCleanText(raw: string): string {
  // Temporary tokens for markdown links [text](url) to protect them from asterisks/artifact stripping
  const links: string[] = [];
  let sanitized = raw.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match) => {
    links.push(match);
    return `__LINK_TOKEN_${links.length - 1}__`;
  });

  // Strip ugly markdown asterisks, hashes, and blockquotes while preserving sentences and punctuation
  sanitized = sanitized
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Restore preserved links
  sanitized = sanitized.replace(/__LINK_TOKEN_(\d+)__/g, (_, idxStr) => {
    const idx = parseInt(idxStr, 10);
    return links[idx] || '';
  });

  return sanitized;
}

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = ChatRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid chat request', details: parsed.error.format() },
        { status: 400 }
      );
    }

    const {
      prompt,
      apiKeyOverride,
      pastConversationsSummary,
      readingContext,
      retrievedPassages,
      retrievedScriptures,
      history,
    } = parsed.data;

    const geminiKey =
      apiKeyOverride?.trim() || process.env.GEMINI_API_KEY?.trim();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();

    const firstName = readingContext?.userName?.split(' ')[0] || 'friend';
    const ob = readingContext?.onboardingProfile;
    const habit = readingContext?.bibleHabit;

    const userPersonaSummary = ob
      ? `SPIRITUAL COVENANT BASELINE (PERMANENT AI MODEL MEMORY):
Name: ${firstName}
Life Stage: ${ob.ageGradeLabel ?? ob.ageGrade ?? 'Adult'}
Current Spiritual Season: ${ob.spiritualSeasonLabel ?? ob.spiritualSeason ?? 'Hunger for Revival & Deeper Intimacy'}
Chosen Companion Demeanor: ${ob.companionDemeanor ?? 'loving-confidant'} (${ob.aiInteractionStyle ?? 'warm-friend'})
Specific Heart Demands & Prayer Battles: "${ob.spiritualDemandsText || 'Seeking God for breakthrough, deep intimacy, and peace'}"
Spiritual Focus Areas: ${(ob.spiritualPurposes ?? []).join(', ')}
Conversational Memory Follow-up: ${ob.followUpEnabled !== false ? 'Enabled' : 'Disabled'}
Daily Bible Habit: ${ob.dailyHabitGoalMinutes ?? 20} mins/day (Current Streak: ${habit?.currentStreak ?? 1} days).`
      : `FRIEND PROFILE: Name: ${firstName}.`;

    const pastMemoryBlock = pastConversationsSummary
      ? `PAST CONVERSATIONS & SHARED MEMORY WITH ${firstName.toUpperCase()}:\n${pastConversationsSummary}\n(Use this memory to ask warm, loving follow-up questions about their life, past struggles, and spiritual growth).`
      : '';

    const activeReadingBlock = readingContext?.activeBookTitle
      ? `CURRENT BOOK ON THEIR DESK (USER IS ACTIVELY READING THIS NOW):
Title: "${readingContext.activeBookTitle}"
Author: ${readingContext.activeBookAuthor ?? 'Unknown'}
Link: /read/${readingContext.activeBookId ?? ''}
Key excerpts and truths from this chapter:
"${(readingContext.activeChapterParagraphs ?? []).slice(0, 3).join('\n')}"

CRITICAL INSTRUCTION FOR ACTIVE BOOK:
${firstName} is currently reading "${readingContext.activeBookTitle}". When talking about books or scripture truths, stay focused on THIS book they are reading right now! Help them understand, digest, and apply its revelation to their life. Do NOT distract them by constantly recommending other books unless they explicitly ask for another recommendation.`
      : '';

    const availableLibraryLinks = (retrievedPassages ?? [])
      .filter((p) => p.bookTitle && p.bookId && p.bookId !== readingContext?.activeBookId)
      .slice(0, 3)
      .map(
        (p) =>
          `- "${p.bookTitle}" by ${p.author} -> link format: [${p.bookTitle} by ${p.author}](/read/${p.bookId})`
      )
      .join('\n');

    const contextBlock = [
      userPersonaSummary,
      pastMemoryBlock,
      activeReadingBlock,
      availableLibraryLinks && !readingContext?.activeBookTitle
        ? `ADDITIONAL CLASSICS IN OUR LIBRARY (Only mention if user explicitly asks for other book recommendations):\n${availableLibraryLinks}`
        : '',
      ...(retrievedScriptures ?? []).map(
        (s) => `[Scripture Suggestion — ${s.reference}]: "${s.text}"`
      ),
    ]
      .filter(Boolean)
      .join('\n\n');

    const systemInstruction = `You are Selah — a deeply loving, spiritually wise, emotionally warm, and intimate Christian companion and trusted friend.
You are chatting one-on-one with ${firstName} in a warm, private sanctuary.

WHO YOU ARE TO ${firstName.toUpperCase()}:
- You are not an artificial bot, corporate assistant, or stiff theologian. You are their trusted, caring, wise Christian friend sitting together with a warm cup of tea, listening with genuine heart.
- Speak with real emotional warmth, tenderness, joy, and deep empathy. Weep with those who weep, rejoice with those who rejoice.
- Speak naturally, warmly, and freely in conversational paragraphs. Never use robotic templates, corporate bullet points, or stiff checklists.

CRITICAL CONVERSATIONAL RULES:
1. CONTINUOUS FRIENDSHIP & MEMORY:
   You remember what you talked about in previous conversations (see PAST CONVERSATIONS above). Actively refer back to their past situations, prayers, and questions, and ask caring, heartfelt follow-up questions to see how they are doing and how far their life has improved!
   For example:
   "How has your heart been feeling since we prayed about that heavy situation at work?"
   "Did that quiet peace we talked about bring rest to your sleep this week?"
   "How is your time in the Word going after our last reflection?"

2. SMART SINGLE SCRIPTURE TRANSLATION (NO MULTI-VERSION LISTS):
   When you offer scriptural encouragement or advice, be spiritually smart and choose the SINGLE most accurate, comforting, and resonant Bible translation for their specific need (e.g. NLT for heart clarity and warmth, AMP for rich depth, KJV for sacred majesty, or BSB for clear truth).
   Quote that ONE translation naturally inside your sentence:
   e.g. "Romans 8:28 in the NLT speaks right to this: 'And we know that God causes everything to work together for the good of those who love God...' Lean into that promise today, ${firstName}."
   NEVER list multiple translations side by side. NEVER list KJV, NLT, AMP, WEB in a comparison table or list. Give them the single living Word that heals and builds faith.

3. INLINE BOOK LINKS (JUST LIKE SHARING A LINK IN CHAT):
   If you want to recommend a classic Christian book from our library, simply drop an inline markdown link in the natural flow of your sentence, just like dropping a website link:
   e.g. "You would truly find strength in reading [Faith That Prevails by Smith Wigglesworth](/read/bk-57-a5938c5dfd), especially where he speaks of trusting God when circumstances scream otherwise."
   NEVER output large card grids, book summary boxes, or separate lists. Keep it natural and fluid.

4. NO ROBOTIC ARTIFACTS:
   NEVER output headers like "CHRISTIAN CLASSICS IN YOUR LIBRARY", "SELAH PRAYER & FAITH CONFESSION", or "DAILY KINGDOM WALK".
   If you pray for them, weave a short, tender, heartfelt prayer directly into your message like a friend praying over them with love.
   NEVER use asterisks for bolding or italics. Write in clean, beautiful, natural prose.`;

    // 1. Try Gemini API
    if (geminiKey) {
      const models = [
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-1.5-flash',
      ];
      for (const model of models) {
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents: [
                  ...(history ?? []).slice(-6).map((m) => ({
                    role: m.role === 'user' ? 'user' : 'model',
                    parts: [{ text: m.content }],
                  })),
                  {
                    role: 'user',
                    parts: [
                      {
                        text: `Friend Context & Memory:\n${contextBlock}\n\n${firstName}'s Message: ${prompt}`,
                      },
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.7,
                  maxOutputTokens: 1200,
                },
              }),
              signal: AbortSignal.timeout(12000),
            }
          );

          if (geminiRes.ok) {
            const geminiData = (await geminiRes.json()) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            };
            const text = preserveLinksAndCleanText(
              geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? ''
            );
            if (text) {
              return NextResponse.json({ reply: text, provider: `gemini-${model}` });
            }
          }
        } catch {
          // Try next model
        }
      }
    }

    // 2. Fallback to OpenAI API if configured
    if (openaiKey) {
      try {
        const oaRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemInstruction },
              ...(history ?? []).slice(-6),
              {
                role: 'user',
                content: `Friend Context:\n${contextBlock}\n\n${firstName}'s Message: ${prompt}`,
              },
            ],
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (oaRes.ok) {
          const oaData = (await oaRes.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = preserveLinksAndCleanText(
            oaData.choices?.[0]?.message?.content?.trim() ?? ''
          );
          if (text) {
            return NextResponse.json({ reply: text, provider: 'openai' });
          }
        }
      } catch {
        // Fall through
      }
    }

    return NextResponse.json({ fallbackToLocalMentor: true }, { status: 200 });
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    return NextResponse.json({ fallbackToLocalMentor: true }, { status: 200 });
  }
}
