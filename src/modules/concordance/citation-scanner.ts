import { getBookMeta } from '@/modules/bible/osis';

export interface DetectedCitation {
  osisId: string; // e.g., 'GAL.5.16'
  rawMatch: string;
}

const CITATION_REGEX =
  /\b((?:[123]|I{1,3}|First|Second|Third)?\s*(?:Genesis|Gen|Exodus|Exod|Ex|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|Samuel|Sam|Kings|Kgs|Chronicles|Chron|Ezra|Nehemiah|Neh|Esther|Job|Psalms|Psalm|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song of Solomon|Song of Songs|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Hab|Zephaniah|Haggai|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Jn|Acts|Romans|Rom|Corinthians|Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|Thessalonians|Thess|Timothy|Tim|Titus|Philemon|Hebrews|Heb|James|Jas|Peter|Pet|Jude|Revelation|Rev)\.?)[\s\u00A0]+(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/gi;

/**
 * Scans a paragraph of book text and returns all unique OSIS verse citations
 * (e.g., "Galatians 5:16" -> "GAL.5.16", "Hebrews 11:1" -> "HEB.11.1").
 */
export function extractScriptureCitationsFromText(text: string): DetectedCitation[] {
  if (!text || text.length < 5) return [];

  const results = new Map<string, DetectedCitation>();
  let match: RegExpExecArray | null;

  CITATION_REGEX.lastIndex = 0;
  while ((match = CITATION_REGEX.exec(text)) !== null) {
    const [fullMatch, rawBook, rawChapter, rawVerseStart] = match;
    const meta = getBookMeta(rawBook);
    if (!meta) continue;

    const chapter = parseInt(rawChapter, 10);
    const verse = parseInt(rawVerseStart, 10);
    if (isNaN(chapter) || isNaN(verse) || chapter < 1 || chapter > meta.chapters) {
      continue;
    }

    const osisId = `${meta.osis}.${chapter}.${verse}`;
    if (!results.has(osisId)) {
      results.set(osisId, {
        osisId,
        rawMatch: fullMatch.trim(),
      });
    }
  }

  return Array.from(results.values());
}
