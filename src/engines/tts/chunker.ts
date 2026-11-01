import type { TtsChunk } from './types';

const COMMON_ABBREVIATIONS = new Set([
  'mr.',
  'mrs.',
  'ms.',
  'dr.',
  'prof.',
  'st.',
  'rev.',
  'fr.',
  'sr.',
  'jr.',
  'vs.',
  'v.',
  'ch.',
  'pt.',
  'vol.',
  'no.',
  'p.',
  'pp.',
  'gen.',
  'ex.',
  'lev.',
  'num.',
  'deut.',
  'josh.',
  'judg.',
  'sam.',
  'chron.',
  'neh.',
  'ps.',
  'prov.',
  'eccl.',
  'isa.',
  'jer.',
  'ezek.',
  'dan.',
  'matt.',
  'mk.',
  'lk.',
  'jn.',
  'rom.',
  'cor.',
  'gal.',
  'eph.',
  'phil.',
  'col.',
  'thess.',
  'tim.',
  'heb.',
  'jas.',
  'pet.',
  'e.g.',
  'i.e.',
  'etc.',
]);

/**
 * Splits a single oversized sentence (> maxChars) at clause punctuation first (; : — ,),
 * and if a segment still exceeds maxChars, splits at the nearest space without ever
 * breaking inside a word.
 */
export function splitOversizedSentence(sentence: string, maxChars = 220): string[] {
  const trimmed = sentence.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  // Step 1: Split on major clause separators while keeping the delimiter attached
  const clauseParts = trimmed
    .split(/(?<=[;:—–,])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const results: string[] = [];
  let buffer = '';

  const pushOversizedByWords = (segment: string) => {
    const words = segment.split(/\s+/).filter(Boolean);
    let currentLine = '';
    for (const word of words) {
      if (!currentLine) {
        currentLine = word;
      } else if (currentLine.length + 1 + word.length <= maxChars) {
        currentLine += ' ' + word;
      } else {
        results.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      results.push(currentLine);
    }
  };

  for (const part of clauseParts) {
    if (part.length > maxChars) {
      if (buffer) {
        results.push(buffer);
        buffer = '';
      }
      pushOversizedByWords(part);
    } else if (!buffer) {
      buffer = part;
    } else if (buffer.length + 1 + part.length <= maxChars) {
      buffer += ' ' + part;
    } else {
      results.push(buffer);
      buffer = part;
    }
  }

  if (buffer) {
    results.push(buffer);
  }

  return results;
}

/**
 * Segments text into sentences using Intl.Segmenter while recombining false splits
 * after common abbreviations (e.g., "Mr.", "St.", "Rev.", "v.").
 */
export function segmentSentences(text: string, locale = 'en'): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  let rawSegments: string[] = [];

  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' });
    for (const item of segmenter.segment(normalized)) {
      const s = item.segment.trim();
      if (s) rawSegments.push(s);
    }
  } else {
    rawSegments = normalized
      .split(/(?<=[.!?]["'”’)]?)\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Recombine segments that ended with an abbreviation like "Mr." or "St." or "T.L."
  const merged: string[] = [];
  for (const seg of rawSegments) {
    if (merged.length > 0) {
      const prev = merged[merged.length - 1];
      const lastWord = prev.split(/\s+/).pop()?.toLowerCase() ?? '';
      const isInitials = /^(?:[a-z]\.){1,3}$/i.test(lastWord);
      if (COMMON_ABBREVIATIONS.has(lastWord) || isInitials) {
        merged[merged.length - 1] = `${prev} ${seg}`;
        continue;
      }
    }
    merged.push(seg);
  }

  return merged;
}

/**
 * Pure function to convert an array of paragraphs (or a single string wrapped in an array)
 * into TTS chunks of at most `maxChars` (~220 characters) suitable for Web Speech API.
 */
export function chunkParagraphsForTts(
  paragraphs: string[],
  maxChars = 220,
  locale = 'en'
): TtsChunk[] {
  const chunks: TtsChunk[] = [];
  let globalIndex = 0;

  paragraphs.forEach((para, paragraphIndex) => {
    const sentences = segmentSentences(para, locale);
    let currentBuffer = '';
    let currentOffset = 0;
    let runningOffset = 0;

    const flushBuffer = () => {
      if (currentBuffer.trim()) {
        chunks.push({
          index: globalIndex++,
          text: currentBuffer.trim(),
          paragraphIndex,
          startCharOffset: currentOffset,
        });
        currentBuffer = '';
      }
    };

    for (const sentence of sentences) {
      if (sentence.length > maxChars) {
        flushBuffer();
        const subChunks = splitOversizedSentence(sentence, maxChars);
        for (const sub of subChunks) {
          chunks.push({
            index: globalIndex++,
            text: sub,
            paragraphIndex,
            startCharOffset: runningOffset,
          });
          runningOffset += sub.length + 1;
        }
        currentOffset = runningOffset;
      } else if (!currentBuffer) {
        currentBuffer = sentence;
        currentOffset = runningOffset;
        runningOffset += sentence.length + 1;
      } else if (currentBuffer.length + 1 + sentence.length <= maxChars) {
        currentBuffer += ' ' + sentence;
        runningOffset += sentence.length + 1;
      } else {
        flushBuffer();
        currentBuffer = sentence;
        currentOffset = runningOffset;
        runningOffset += sentence.length + 1;
      }
    }

    flushBuffer();
  });

  return chunks;
}

/**
 * Convenience wrapper for a single block of text (splits by double newline into paragraphs).
 */
export function chunkTextForTts(
  text: string,
  maxChars = 220,
  locale = 'en'
): TtsChunk[] {
  if (!text || !text.trim()) return [];
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return chunkParagraphsForTts(paragraphs, maxChars, locale);
}
