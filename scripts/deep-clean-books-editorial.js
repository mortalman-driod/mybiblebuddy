const fs = require('fs');
const path = require('path');

const BOOKS_DIR = path.join(__dirname, '..', 'public', 'books-data', 'books');
const MANIFEST_PATH = path.join(__dirname, '..', 'public', 'books-data', 'manifest.json');

// Canonical title and author corrections
const TITLE_AUTHOR_MAP = {
  'bk-11-f8b2320c02': { title: 'Colossians: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-13-12e20d0cd8': { title: 'Ephesians: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-15-fca0eec84b': { title: 'Explanation of the Book of Revelation', author: 'Ministry Classic' },
  'bk-16-ce3f65ebd5': { title: 'Galatians: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-17-e0a2c8196f': { title: 'The Genesis Flood', author: 'Henry M. Morris & John C. Whitcomb' },
  'bk-18-c4e2f94016': { title: "Jezebel: The Untold Story of the Bible's Harlot Queen", author: 'Lesley Hazleton' },
  'bk-22-59de617cc9': { title: 'Matthew: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-23-35dd3889d2': { title: 'Philippians: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-24-5c55b1b381': { title: 'Revelation Commentary', author: 'Andrew Wommack' },
  'bk-25-527da6bb38': { title: 'Romans: Life for Today Bible Commentary', author: 'Andrew Wommack' },
  'bk-27-573baa78a8': { title: 'The Book of First & Second Thessalonians', author: 'Andrew Wommack' },
  'bk-28-48e589f238': { title: 'The Esther Anointing: Becoming a Woman of Prayer and Influence', author: 'Michelle McClain-Walters' },
  'bk-45-d3297a115a': { title: 'A Study of Personal Evangelism', author: 'Gene Taylor' },
  'bk-56-23d15eb568': { title: 'The Faith of Our Fathers', author: 'James Cardinal Gibbons' },
  'bk-59-dfa024f4ee': { title: 'George Müller: Man of Faith and Miracles', author: 'Basil Miller' },
  'bk-62-1a0bfb0fa7': { title: 'How to Make Your Faith Work', author: 'Dag Heward-Mills' },
  'bk-65-fea04f2c53': { title: 'The Real Faith', author: 'Kenneth E. Hagin' },
  'bk-67-8382dd8cf6': { title: 'Exceedingly Growing Faith', author: 'Kenneth E. Hagin' },
  'bk-75-48c1077e9a': { title: "God's Generals: Evan Roberts", author: 'Roberts Liardon' },
  'bk-80-d8fecc2c5f': { title: "God's Generals: The Missionaries", author: 'Roberts Liardon' },
  'bk-84-638b3dc633': { title: "God's Generals: Why They Succeeded and Why Some Failed", author: 'Roberts Liardon' },
  'bk-85-2a90602752': { title: 'Azusa Street Revival', author: 'Roberts Liardon' },
  'bk-91-d6f925cf75': { title: 'Healing the Sick', author: 'T.L. Osborn' },
  'bk-93-106f24de91': { title: 'How to Heal the Sick', author: 'Charles and Frances Hunter' },
  'bk-95-eacacf5336': { title: 'Healing Belongs to Us', author: 'Kenneth E. Hagin' },
  'bk-96-74a9607273': { title: 'Redeemed From Poverty, Sickness, and Spiritual Death', author: 'Kenneth E. Hagin' },
  'bk-97-ea2f84f1de': { title: 'The Key to Scriptural Healing', author: 'Kenneth E. Hagin' },
  'bk-105-45d444ac83': { title: "How to Find, Follow, and Fulfill God's Will", author: 'Andrew Wommack' },
  'bk-110-3a736629d1': { title: 'Tune in to the Voice of God', author: 'Kenneth Copeland' },
  'bk-112-0c3a906a47': { title: 'Baptism in the Holy Spirit', author: 'Derek Prince' },
  'bk-114-96a636db93': { title: 'Baptism in the Holy Spirit', author: 'Reinhard Bonnke' },
  'bk-118-b8a116afa8': { title: 'Holy Spirit: Revelation and Revolution', author: 'Reinhard Bonnke' },
  'bk-129-31730e35ba': { title: 'Why Tongues?', author: 'Kenneth E. Hagin' },
  'bk-135-843ac9b1af': { title: 'School of the Spirit: Operating Powerfully in the Spirit Realm', author: 'Roberts Liardon' },
  'bk-136-7a54cf0ff3': { title: 'Seven Things the Holy Spirit Will Do in You', author: 'Chris Oyakhilome' },
  'bk-137-27e0e678e9': { title: 'Seventy Reasons for Speaking in Tongues', author: 'Dr. Bill Hamon' },
  'bk-146-5c7b8fcea6': { title: 'The Holy Spirit, Governor of the Kingdom', author: 'Dr. Myles Munroe' },
  'bk-148-8ea564bbef': { title: 'The Most Important Person on Earth', author: 'Dr. Myles Munroe' },
  'bk-150-214c366224': { title: 'The Reality of the Person of the Holy Spirit', author: 'Rodney Howard-Browne' },
  'bk-152-18489d6932': { title: 'The Seven Spirits of God', author: 'Chris Oyakhilome' },
  'bk-155-b53dd20649': { title: 'The Communion of the Holy Spirit', author: 'Watchman Nee' },
  'bk-156-81316833aa': { title: 'Welcome, Holy Spirit', author: 'Benny Hinn' },
  'bk-157-9eed69c8f4': { title: 'Why Should I Speak in Tongues?', author: 'Charles and Frances Hunter' },
  'bk-158-2e3cd4ccaa': { title: 'Your Power in the Holy Spirit', author: 'John G. Lake' },
  'bk-159-ae24ee26b7': { title: 'School of the Spirit: Operating Powerfully in the Spirit Realm', author: 'Roberts Liardon' },
};

// Check if a paragraph is pure OCR junk or copyright charter block
function isJunkParagraph(p) {
  if (!p || typeof p !== 'string') return true;
  const trimmed = p.trim();
  if (trimmed.length === 0) return true;

  // Charter class graduates block or ISBN/cataloging junk
  if (trimmed.includes('Dedicated to the 1994 Spirit Life Bible College charter class graduates') ||
      trimmed.includes('Max Charles Achey James Raymond Hoffman')) {
    return true;
  }
  if (trimmed.includes('Creation House Strang Communications Company 600 Rinehart Road Lake Mary')) {
    return true;
  }
  if (trimmed.includes('<! — No extractable or OCR-recog') || trimmed.includes('No extractable or OCR')) {
    return true;
  }

  // Garbage like "oo A & Gee \ = Hs ' 7 ee me et H- “ a x : ns te Po ne - a‘ F"
  // or "ill Bg tt hte hUtlUCU rlUlUrl i a m.! — i a ee eo oe! mem Be"
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 5) {
    let singleOrWeirdCharTokens = 0;
    for (const w of words) {
      if (w.length <= 2 && !/^(a|i|in|on|at|by|to|of|as|or|an|is|it|we|he|my|so|no|go|do|if|up|us)$/i.test(w)) {
        singleOrWeirdCharTokens++;
      } else if (/[\\|=_~^#*<>{}]/.test(w)) {
        singleOrWeirdCharTokens++;
      }
    }
    if (singleOrWeirdCharTokens / words.length > 0.45) {
      return true;
    }
  }

  // Very short strings with mostly non-alphabetic chars
  if (trimmed.length < 15 && !/[a-zA-Z]{3,}/.test(trimmed)) {
    return true;
  }

  return false;
}

// Fix missing drop caps at the start of a paragraph
function fixDropCap(text) {
  let s = text.trim();

  // Pattern: "s a kid in school..." -> "As a kid in school..."
  s = s.replace(/^s\s+(a|an|the|we|I|you|he|she|it|they|though|far|well|matter|much)\b/i, (m, nextWord) => `As ${nextWord}`);
  
  // "pen your Bible..." -> "Open your Bible..."
  s = s.replace(/^pen\s+(your|the|our|his|her|their|my|a|unto)\b/i, (m, nextWord) => `Open ${nextWord}`);
  
  // "fter your salvation..." -> "After your salvation..."
  s = s.replace(/^fter\s+/i, 'After ');

  // "n the beginning..." -> "In the beginning..."
  s = s.replace(/^n\s+(the|a|an|this|that|these|those|my|our|his|her|their|order|fact|truth|addition|other|Christ|God|Scripture|prayer)\b/i, (m, nextWord) => `In ${nextWord}`);

  // "hen I was..." -> "When I was..."
  s = s.replace(/^hen\s+/i, 'When ');
  s = s.replace(/^henever\s+/i, 'Whenever ');

  // "t is..." -> "It is..."
  s = s.replace(/^t\s+(is|was|will|has|had|seems|makes|takes|came|did|does|should|could|would)\b/i, (m, nextWord) => `It ${nextWord}`);

  // "our life should..." -> "Your life should..."
  s = s.replace(/^our\s+(life|heart|mind|body|spirit|walk|calling|eyes|hands|faith|father|mother)\b/i, (m, nextWord) => `Your ${nextWord}`);

  // "he Holy Spirit..." -> "The Holy Spirit..."
  s = s.replace(/^he\s+(Lord|Holy|Bible|Spirit|Father|Son|Word|Church|power|presence|glory|first|second|last|greatest|reason|key|truth|devil|enemy|problem|answer|name|day|hour|moment|message|anointing)\b/i, (m, nextWord) => `The ${nextWord}`);

  // "any people..." -> "Many people..."
  s = s.replace(/^any\s+(people|Christians|believers|times|things|of|leaders|pastors|scholars)\b/i, (m, nextWord) => `Many ${nextWord}`);

  // "very Christian..." -> "Every Christian..."
  s = s.replace(/^very\s+(Christian|person|believer|man|woman|day|time|one|thing|child|saint|believer)\b/i, (m, nextWord) => `Every ${nextWord}`);
  s = s.replace(/^veryone\b/i, 'Everyone');
  s = s.replace(/^verybody\b/i, 'Everybody');

  // "here is..." -> "There is..."
  s = s.replace(/^here\s+(is|are|was|were|will|has)\b/i, (m, nextWord) => `There ${nextWord}`);

  // "now ye not..." -> "Know ye not..."
  s = s.replace(/^now\s+ye\s+not\b/i, 'Know ye not');

  // "nd God said..." -> "And God said..."
  s = s.replace(/^nd\s+(God|the|Jesus|he|they|we|I|then)\b/i, (m, nextWord) => `And ${nextWord}`);

  // "ut God..." -> "But God..."
  s = s.replace(/^ut\s+(God|the|Jesus|he|they|we|I|if|when)\b/i, (m, nextWord) => `But ${nextWord}`);

  // "od is..." -> "God is..."
  s = s.replace(/^od\s+(is|was|will|has|said|loves|created|wants)\b/i, (m, nextWord) => `God ${nextWord}`);

  // "esus..." -> "Jesus..."
  s = s.replace(/^esus\s+/i, 'Jesus ');
  s = s.replace(/^hrist\s+/i, 'Christ ');
  s = s.replace(/^aul\s+/i, 'Paul ');

  // "e are..." -> "We are..."
  s = s.replace(/^e\s+(are|must|can|cannot|have|will|should|need)\b/i, (m, nextWord) => `We ${nextWord}`);

  // "o not..." -> "Do not..."
  s = s.replace(/^o\s+(not|you)\b/i, (m, nextWord) => `Do ${nextWord}`);

  // Stray single lowercase letter before capital letter: e.g. "od About the Author" -> "About the Author"
  s = s.replace(/^[a-z]{1,2}\s+([A-Z][a-z]+)/, (m, capWord) => capWord);

  // If first character is lowercase, capitalize it
  if (s.length > 0 && /^[a-z]/.test(s)) {
    s = s.charAt(0).toUpperCase() + s.slice(1);
  }

  return s;
}

// Clean embedded running headers and typographical symbols from a paragraph
function cleanParagraphContent(text, headerTokens) {
  let s = text;

  // 1. Remove empty brackets and OCR symbols
  s = s.replace(/\[\s*\]/g, '');
  s = s.replace(/【\s*】/g, '');
  s = s.replace(/^[—\-_~•|*]+\s*/, '');
  s = s.replace(/\s*[—\-_~•|*]+$/, '');

  // 2. Remove known running page headers injected mid-sentence
  // e.g. "A Study of Personal Evangelism Gene Taylor 4"
  s = s.replace(/(?:^|\s*)A Study of Personal Evangelism(?:\s+Gene\s+Taylor)?(?:\s+\d+)?(?:\s*|$)/gi, ' ');
  s = s.replace(/(?:^|\s*)Gene Taylor\s+\d+(?:\s*|$)/gi, ' ');

  // For specific header tokens of this book
  for (const token of headerTokens) {
    if (!token || token.length < 5) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    
    // Header between two lowercase words: "...into the [School of the Spirit] church..."
    const midSentenceRegex = new RegExp('(\\b[a-z]{2,}\\s+)' + escaped + '(\\s+[a-z]{2,}\\b)', 'gi');
    s = s.replace(midSentenceRegex, '$1$2');

    // Header at end of sentence before another sentence: "...walk with God. [Your Ark of Safety] But living in..."
    const sentenceBoundaryRegex = new RegExp('([.?!]\\s+)' + escaped + '(\\s+[A-Z])', 'g');
    s = s.replace(sentenceBoundaryRegex, '$1$2');

    // Header between a lowercase word and uppercase start of next sentence: "...wanted to be with [Your Ark of Safety] man."
    const gluedBoundaryRegex = new RegExp('(\\b[a-z]{2,}\\s+)' + escaped + '(\\s+[a-z]{2,}\\b)', 'gi');
    s = s.replace(gluedBoundaryRegex, '$1$2');
  }

  // 3. Fix broken hyphenated line wraps (e.g. "forni- cation" -> "fornication")
  s = s.replace(/\b([a-zA-Z]{2,})-\s+([a-zA-Z]{2,})\b/g, '$1$2');

  // 4. Normalize spaces around punctuation
  s = s.replace(/\s+([.,;:!?])/g, '$1');
  s = s.replace(/([.,;:!?])(?=[a-zA-Z])/g, '$1 ');
  s = s.replace(/\s{2,}/g, ' ');

  // 5. Fix drop caps
  s = fixDropCap(s);

  return s.trim();
}

function processAllBooks() {
  console.log('--- Starting Deep Editorial Clean of All 159 Books ---');

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error('Manifest not found:', MANIFEST_PATH);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  let totalParagraphsCleaned = 0;
  let totalJunkRemoved = 0;
  let totalDropCapsFixed = 0;
  let totalHeadersRemoved = 0;

  manifest.books = manifest.books.map((b) => {
    const bookFilePath = path.join(BOOKS_DIR, `${b.id}.json`);
    if (!fs.existsSync(bookFilePath)) {
      console.warn(`Book file missing: ${bookFilePath}`);
      return b;
    }

    const bookData = JSON.parse(fs.readFileSync(bookFilePath, 'utf8'));

    // Apply canonical title/author if registered
    if (TITLE_AUTHOR_MAP[b.id]) {
      b.title = TITLE_AUTHOR_MAP[b.id].title;
      b.author = TITLE_AUTHOR_MAP[b.id].author;
      bookData.title = TITLE_AUTHOR_MAP[b.id].title;
      bookData.author = TITLE_AUTHOR_MAP[b.id].author;
    } else {
      // General cleanup of title
      b.title = b.title.replace(/\[\s*\]/g, '').replace(/^[—\-_~•|*]+\s*/, '').trim();
      bookData.title = b.title;
    }

    // Build header tokens for this book to strip out of paragraphs
    const headerTokens = new Set();
    if (bookData.title && bookData.title.length > 5) {
      headerTokens.add(bookData.title);
      // Main sub-title parts
      bookData.title.split(/[:—–-]/).forEach((part) => {
        const pTrim = part.trim();
        if (pTrim.length > 6) headerTokens.add(pTrim);
      });
    }
    if (bookData.author && bookData.author.length > 4 && bookData.author !== 'Ministry Classic') {
      headerTokens.add(bookData.author);
    }
    // Also add chapter titles
    bookData.chapters.forEach((c) => {
      if (c.title && c.title.length > 5 && !c.title.startsWith('Chapter')) {
        headerTokens.add(c.title);
      }
    });

    // Special common running headers for known scanned books
    if (b.id === 'bk-135-843ac9b1af' || b.id === 'bk-159-ae24ee26b7') {
      headerTokens.add('School of the Spirit');
      headerTokens.add('Your Ark of Safety');
      headerTokens.add('The Bell Is Ringing');
      headerTokens.add('The Sin Barrier');
      headerTokens.add('ROBERTS LIARDON');
      headerTokens.add('Creation House');
    }

    const tokenList = Array.from(headerTokens);

    // Process chapters and paragraphs
    let totalParas = 0;
    bookData.chapters.forEach((chap) => {
      // Clean chapter title
      if (chap.title) {
        chap.title = chap.title.replace(/\[\s*\]/g, '').replace(/^[—\-_~•|*]+\s*/, '').trim();
      }

      const cleanedParas = [];
      for (const p of chap.paragraphs) {
        if (isJunkParagraph(p)) {
          totalJunkRemoved++;
          continue;
        }

        const original = p;
        const cleaned = cleanParagraphContent(p, tokenList);

        if (cleaned.length < 5) {
          totalJunkRemoved++;
          continue;
        }

        if (cleaned !== original) {
          totalParagraphsCleaned++;
          if (cleaned.length > original.length) {
            totalDropCapsFixed++;
          } else if (cleaned.length < original.length) {
            totalHeadersRemoved++;
          }
        }

        cleanedParas.push(cleaned);
      }
      chap.paragraphs = cleanedParas;
      totalParas += cleanedParas.length;
    });

    bookData.paragraphCount = totalParas;
    b.paragraphCount = totalParas;

    // Refresh summary snippet if old snippet was dirty
    if (bookData.chapters.length > 0 && bookData.chapters[0].paragraphs.length > 0) {
      const firstValid = bookData.chapters[0].paragraphs.find((p) => p.length > 40) || bookData.chapters[0].paragraphs[0];
      bookData.summarySnippet = firstValid.slice(0, 240) + '...';
      b.summarySnippet = bookData.summarySnippet;
    }

    fs.writeFileSync(bookFilePath, JSON.stringify(bookData, null, 2), 'utf8');
    return b;
  });

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`--- Deep Editorial Clean Completed ---`);
  console.log(`Total paragraphs cleaned/adjusted: ${totalParagraphsCleaned}`);
  console.log(`Total junk OCR paragraphs purged: ${totalJunkRemoved}`);
  console.log(`Total running headers/breaks removed: ${totalHeadersRemoved}`);
  console.log(`Manifest updated with 159 clean titles.`);
}

processAllBooks();
