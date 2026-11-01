import { describe, it, expect } from 'vitest';
import {
  chunkTextForTts,
  segmentSentences,
  splitOversizedSentence,
} from '@/engines/tts/chunker';
import {
  parseBibleReference,
  formatOsisReference,
} from '@/modules/bible/osis';
import { extractScriptureCitationsFromText } from '@/modules/concordance/citation-scanner';
import {
  parseBookFilenameAndCategory,
  reconstructChaptersFromPages,
} from '@/modules/library/pdf-extractor';
import { generateAlarmIcsContent } from '@/engines/alarms/ics-generator';
import {
  isSubstantiveParagraph,
  getCleanShortSnippet,
} from '@/modules/ai-chat/selah-ai-engine';

describe('Module 1: TTS Engine Sentence Chunker', () => {
  it('returns empty array for empty or whitespace input', () => {
    expect(chunkTextForTts('')).toEqual([]);
    expect(chunkTextForTts('   \n\n  ')).toEqual([]);
  });

  it('preserves common abbreviations like Mr., St., Dr., Rev., T.L. without false splits', () => {
    const input =
      'Dr. John G. Lake and Mr. Smith Wigglesworth ministered alongside Rev. T.L. Osborn in St. Louis.';
    const segments = segmentSentences(input);
    expect(segments.length).toBe(1);
    expect(segments[0]).toContain('Dr. John G. Lake');
    expect(segments[0]).toContain('St. Louis.');
  });

  it('splits oversized sentences (> 220 chars) at clause boundaries or spaces without breaking words', () => {
    const longSentence =
      'For the word of God is quick, and powerful, and sharper than any two-edged sword, piercing even to the dividing asunder of the soul and spirit, and of the joints and marrow; and is a discerner of the thoughts and intents of the heart, bringing life and health to all our flesh.';
    const chunks = splitOversizedSentence(longSentence, 120);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(120);
    }
    expect(chunks.join(' ')).toBe(longSentence);
  });

  it('chunks multi-paragraph text with verse numbers and quotes under 220 characters', () => {
    const passage = `1 John 5:4 says, "For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith."

Hebrews 11:1 declares: Now faith is the substance of things hoped for, the evidence of things not seen.`;
    const chunks = chunkTextForTts(passage, 220, 'en');
    expect(chunks.length).toBe(2);
    expect(chunks[0].paragraphIndex).toBe(0);
    expect(chunks[1].paragraphIndex).toBe(1);
    expect(chunks[0].text.length).toBeLessThanOrEqual(220);
  });
});

describe('Module 3: Bible Reference Parser & OSIS Formatter', () => {
  it('parses standard and shorthand Bible references accurately', () => {
    expect(parseBibleReference('John 3:16')).toEqual({
      bookOsis: 'JHN',
      bookName: 'John',
      chapter: 3,
      verseStart: 16,
      verseEnd: undefined,
      osisId: 'JHN.3.16',
    });

    expect(parseBibleReference('jn 3 16')?.osisId).toBe('JHN.3.16');
    expect(parseBibleReference('1 Cor 13')?.osisId).toBe('1CO.13');
    expect(parseBibleReference('Song of Songs 2:1-4')).toEqual({
      bookOsis: 'SNG',
      bookName: 'Song of Solomon',
      chapter: 2,
      verseStart: 1,
      verseEnd: 4,
      osisId: 'SNG.2.1',
    });
    expect(parseBibleReference('I John 5:4')?.osisId).toBe('1JN.5.4');
  });

  it('formats OSIS IDs back to readable citations', () => {
    expect(formatOsisReference('GAL.5.16')).toBe('Galatians 5:16');
    expect(formatOsisReference('1CO.13')).toBe('1 Corinthians 13');
  });
});

describe('Reverse Scripture Concordance Scanner', () => {
  it('detects multiple Scripture citations inside book paragraphs', () => {
    const para =
      'Romans 8:2 shows the law of life, while Galatians 5:16 and Hebrews 11:1 teach us to walk by faith.';
    const hits = extractScriptureCitationsFromText(para);
    const osisList = hits.map((h) => h.osisId);
    expect(osisList).toContain('ROM.8.2');
    expect(osisList).toContain('GAL.5.16');
    expect(osisList).toContain('HEB.11.1');
  });
});

describe('Module 2: PDF Filename Cleaner & Paragraph Reconstructor', () => {
  it('strips (Naijasermons.com.ng) watermarks and extracts author & category', () => {
    const meta = parseBookFilenameAndCategory(
      'Force of Faith - Kenneth Copeland (Naijasermons.com.ng).pdf',
      'Books on FAITH\\FAITH'
    );
    expect(meta.title).toBe('Force of Faith');
    expect(meta.author).toBe('Kenneth Copeland');
    expect(meta.category).toBe('faith');
  });

  it('rejoins hyphenated line breaks and removes repeating page numbers', () => {
    const pages = [
      ['1', 'And the darkness compre-', 'hended it not.', '1'],
      ['2', 'CHAPTER 2', 'Patience undergirds faith.', '2'],
    ];
    const chapters = reconstructChaptersFromPages(pages, 'Force of Faith');
    expect(chapters.length).toBe(2);
    expect(chapters[0].paragraphs[0]).toContain('comprehended it not.');
  });
});

describe('Phone Alarm .ics Generator', () => {
  it('generates valid VCALENDAR with VALARM and deep link URL', () => {
    const ics = generateAlarmIcsContent([
      {
        id: 'test-1',
        label: 'Morning Bible Study',
        timeOfDay: '06:30',
        daysOfWeek: [1, 2, 3, 4, 5],
        enabled: true,
        actionType: 'read-bible',
        soundId: 'morning-chime',
        updatedAt: Date.now(),
        dirty: 0,
      },
    ]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('/bible?autoplay=true');
  });
});

describe('AI RAG Engine: OCR Noise & Diagram Filtering', () => {
  it('strictly rejects raw map diagram scans and junk token sequences', () => {
    const rawMapJunk = `RHODES CRETE & CYPRESS. ‘glomis ) Canda Cape Salmone & ‘ f Cape 7 Fair Havens Ny Paphos OENECIA Matala Sidon Damascus Tyre w jazareth MEDITERRANEAN SEA Pa Caesarea PB Samaria CYRENAICA we ‘a Alexandria EGYPT PAUL‘’S SECOND MISSIONARY JOURNEY oO 100 200 a ee) Distance in Miles Pauls Itinerary (Acts 15:36-18:22) - Crossed Asia Minor (Turkey) overland - Sailed across the Aegean Sea to Greece - Visited Philippi, Thessalonica, Athens and Corinth - Sailed across the Aegean Sea to Ephesus - Made a lengthy sea voyage to Judea and Jerusalem Philippi 7 Ty = forSs — —. — — a — — — — we —. a ee s 3 ale — _2 oe ae - >> - - a = M. hf? — ) aa aa = me + —: -. e - = - " Pee oo i) _- — —; ’ f. antl, - ia =< _ one a r ="; oe a = eS~S — /_ — -_-; —. = ee he Fe cat. ee:; = ms |`;
    expect(isSubstantiveParagraph(rawMapJunk)).toBe(false);
  });

  it('strictly rejects repeated ASCII line dashes and order form artifacts', () => {
    const repeatedDashes = `III. The Apostle Paul His Journeys ee — Sey } sn, L * Thesealonica fo a — - _ ws bees aS N`;
    expect(isSubstantiveParagraph(repeatedDashes)).toBe(false);

    const orderCatalog = `Item Code: 1036-C 4-CD album CHARIS BIBLE COLLEGE COLORADO SPRINGS CAMPUS 2 Timothy 2:2 And the things that thou hast heard of me`;
    expect(isSubstantiveParagraph(orderCatalog)).toBe(false);
  });

  it('accepts clean theological and pastoral prose from classic authors', () => {
    const validTheology = `Faith is born of the Word of God. When you believe in your heart and confess with your mouth what God has spoken, you place yourself in alignment with the covenant promises of Christ. Doubt must yield to the authority of Scripture.`;
    expect(isSubstantiveParagraph(validTheology)).toBe(true);

    const urquhartHealing = `The Church is to be the household of faith. Although each of us has a personal walk of faith with the Lord, we do so within the context of the Body of Christ to which, as believers, we belong. Every pastor and elder is called to reflect Jesus in the ministry of healing and restoration.`;
    expect(isSubstantiveParagraph(urquhartHealing)).toBe(true);
  });

  it('formats clean concise book snippets under character limit without mid-word cuts', () => {
    const longText =
      'The Blood Covenant is the legal bedrock of redemption. Righteousness is the ability to stand in the Presence of God the Father without guilt, condemnation, or a sense of inferiority, as though sin had never been.';
    const snippet = getCleanShortSnippet(longText, 100);
    expect(snippet.length).toBeLessThanOrEqual(104);
    expect(snippet.endsWith('...')).toBe(true);
    expect(snippet).not.toContain('**');
  });
});

