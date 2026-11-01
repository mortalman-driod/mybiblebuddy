const fs = require('fs');
const path = require('path');

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function main() {
  const rawPath = path.join(__dirname, '..', 'morneve_raw.txt');
  if (!fs.existsSync(rawPath)) {
    console.error('File not found:', rawPath);
    process.exit(1);
  }

  const content = fs.readFileSync(rawPath, 'utf8');

  // Header regex matches: Morning, January 1 or Evening, December 31
  const headerRegex = /^(Morning|Evening),\s+([A-Za-z]+)\s+(\d{1,2})/gm;
  const headerMatches = [];
  let m;
  while ((m = headerRegex.exec(content)) !== null) {
    headerMatches.push({
      period: m[1].toLowerCase(),
      monthName: m[2],
      month: MONTH_NAMES.indexOf(m[2]) + 1,
      day: parseInt(m[3], 10),
      index: m.index,
      headerLength: m[0].length,
    });
  }

  console.log(`Found ${headerMatches.length} raw headers.`);

  // Organize by date key: MM-DD (e.g. 01-01, 12-31)
  const entriesByDate = new Map();

  for (let i = 0; i < headerMatches.length; i++) {
    const cur = headerMatches[i];
    const next = headerMatches[i + 1];

    let rawText = content.slice(cur.index + cur.headerLength, next ? next.index : undefined);

    if (i === headerMatches.length - 1) {
      const idx = rawText.indexOf('Indexes');
      if (idx !== -1) {
        rawText = rawText.slice(0, idx);
      }
    }

    // Clean CCEL artifacts
    rawText = rawText.replace(/_{5,}/g, '');
    rawText = rawText.replace(/\[\d+\]\s*Go To (Morning|Evening) Reading/gi, '');
    rawText = rawText.replace(/\[\d+\]/g, ''); // strip footnote anchor numbers

    // Parse scripture verse, reference, and meditation body
    const lines = rawText.split('\n').map((l) => l.trim());

    // Filter down to non-empty lines
    const paragraphs = [];
    let currentPara = [];

    for (const line of lines) {
      if (!line) {
        if (currentPara.length > 0) {
          paragraphs.push(currentPara.join(' '));
          currentPara = [];
        }
      } else {
        currentPara.push(line);
      }
    }
    if (currentPara.length > 0) {
      paragraphs.push(currentPara.join(' '));
    }

    if (paragraphs.length === 0) {
      console.warn(`Empty content for ${cur.monthName} ${cur.day} ${cur.period}`);
      continue;
    }

    // Usually paragraphs[0] is the quoted verse (or verse + ref)
    // paragraphs[1] is the scripture reference (if separate) or body
    let verse = '';
    let ref = '';
    let bodyStartIndex = 1;

    const p0 = paragraphs[0];

    // Check if p0 has quotation marks
    if (p0.startsWith('"') || p0.startsWith('“')) {
      verse = p0.replace(/^["“]/, '').replace(/["”]$/, '').trim();
      // Check if reference is in paragraphs[1]
      if (paragraphs.length > 1) {
        const p1 = paragraphs[1];
        // Typical bible ref pattern: Book Chapter:Verse(s)
        // e.g. "Joshua 5:12", "Song of Solomon 1:4", "1 Corinthians 15:20"
        if (p1.length < 50 && (p1.includes(':') || /\d/.test(p1))) {
          ref = p1.trim();
          bodyStartIndex = 2;
        } else {
          // If p1 is not a ref, maybe ref was at the end of p0 like: "..." --Psalm 138:5
          const dashIdx = verse.lastIndexOf('--');
          if (dashIdx !== -1) {
            ref = verse.slice(dashIdx + 2).trim();
            verse = verse.slice(0, dashIdx).trim();
          }
          bodyStartIndex = 1;
        }
      }
    } else {
      // Verse without quotes or different format
      const dashIdx = p0.lastIndexOf('--');
      if (dashIdx !== -1) {
        ref = p0.slice(dashIdx + 2).trim();
        verse = p0.slice(0, dashIdx).trim();
        bodyStartIndex = 1;
      } else if (paragraphs.length > 1 && paragraphs[1].length < 50 && paragraphs[1].includes(':')) {
        verse = p0;
        ref = paragraphs[1];
        bodyStartIndex = 2;
      } else {
        verse = p0;
        bodyStartIndex = 1;
      }
    }

    // Clean verse if it still ends with quotation marks or dashes
    verse = verse.replace(/^["“\s]+|["”\s]+$/g, '');
    ref = ref.replace(/^[-–—\s]+|[-–—\s]+$/g, '');

    const bodyParagraphs = paragraphs.slice(bodyStartIndex);
    const body = bodyParagraphs.join('\n\n').trim();

    const monthStr = String(cur.month).padStart(2, '0');
    const dayStr = String(cur.day).padStart(2, '0');
    const dateId = `${monthStr}-${dayStr}`;

    if (!entriesByDate.has(dateId)) {
      entriesByDate.set(dateId, {
        id: dateId,
        month: cur.month,
        day: cur.day,
        monthName: cur.monthName,
        dateString: `${cur.monthName} ${cur.day}`,
        morning: null,
        evening: null,
      });
    }

    const dayObj = entriesByDate.get(dateId);
    dayObj[cur.period] = {
      reference: ref,
      verse: verse,
      text: body,
      readingLengthMinutes: Math.max(1, Math.ceil(body.split(/\s+/).length / 200)),
    };
  }

  console.log(`Organized ${entriesByDate.size} calendar days.`);

  // Validate coverage
  let incompleteDays = 0;
  for (const [id, dayObj] of entriesByDate.entries()) {
    if (!dayObj.morning || !dayObj.evening) {
      console.warn(`Incomplete day: ${id} Morning: ${!!dayObj.morning}, Evening: ${!!dayObj.evening}`);
      incompleteDays++;
    }
  }

  console.log(`Incomplete days: ${incompleteDays}`);

  // Write output to public/devotionals/morning-and-evening.json
  const outDir = path.join(__dirname, '..', 'public', 'devotionals');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const allEntries = Array.from(entriesByDate.values());
  const outFile = path.join(outDir, 'morning-and-evening.json');
  fs.writeFileSync(outFile, JSON.stringify(allEntries, null, 2), 'utf8');

  console.log(`Successfully wrote ${allEntries.length} daily entries to ${outFile}`);
  console.log(`File size: ${(fs.statSync(outFile).size / 1024 / 1024).toFixed(2)} MB`);
}

main();
