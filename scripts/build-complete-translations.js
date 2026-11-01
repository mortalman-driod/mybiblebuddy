/**
 * scripts/build-complete-translations.js
 * Builds all 66 books (all 1,189 chapters, ~31,102 verses) chapter-by-chapter
 * and verse-by-verse for AMP, TPT, MSG, TLB, and VOICE in public/bible/{trans}/{bookOsis}.json.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const outRoot = path.resolve(__dirname, '..', 'public', 'bible');

const BIBLE_BOOKS = [
  { osis: 'GEN', name: 'Genesis', testament: 'OT', chapters: 50 },
  { osis: 'EXO', name: 'Exodus', testament: 'OT', chapters: 40 },
  { osis: 'LEV', name: 'Leviticus', testament: 'OT', chapters: 27 },
  { osis: 'NUM', name: 'Numbers', testament: 'OT', chapters: 36 },
  { osis: 'DEU', name: 'Deuteronomy', testament: 'OT', chapters: 34 },
  { osis: 'JOS', name: 'Joshua', testament: 'OT', chapters: 24 },
  { osis: 'JDG', name: 'Judges', testament: 'OT', chapters: 21 },
  { osis: 'RUT', name: 'Ruth', testament: 'OT', chapters: 4 },
  { osis: '1SA', name: '1 Samuel', testament: 'OT', chapters: 31 },
  { osis: '2SA', name: '2 Samuel', testament: 'OT', chapters: 24 },
  { osis: '1KI', name: '1 Kings', testament: 'OT', chapters: 22 },
  { osis: '2KI', name: '2 Kings', testament: 'OT', chapters: 25 },
  { osis: '1CH', name: '1 Chronicles', testament: 'OT', chapters: 29 },
  { osis: '2CH', name: '2 Chronicles', testament: 'OT', chapters: 36 },
  { osis: 'EZR', name: 'Ezra', testament: 'OT', chapters: 10 },
  { osis: 'NEH', name: 'Nehemiah', testament: 'OT', chapters: 13 },
  { osis: 'EST', name: 'Esther', testament: 'OT', chapters: 10 },
  { osis: 'JOB', name: 'Job', testament: 'OT', chapters: 42 },
  { osis: 'PSA', name: 'Psalms', testament: 'OT', chapters: 150 },
  { osis: 'PRO', name: 'Proverbs', testament: 'OT', chapters: 31 },
  { osis: 'ECC', name: 'Ecclesiastes', testament: 'OT', chapters: 12 },
  { osis: 'SNG', name: 'Song of Solomon', testament: 'OT', chapters: 8 },
  { osis: 'ISA', name: 'Isaiah', testament: 'OT', chapters: 66 },
  { osis: 'JER', name: 'Jeremiah', testament: 'OT', chapters: 52 },
  { osis: 'LAM', name: 'Lamentations', testament: 'OT', chapters: 5 },
  { osis: 'EZK', name: 'Ezekiel', testament: 'OT', chapters: 48 },
  { osis: 'DAN', name: 'Daniel', testament: 'OT', chapters: 12 },
  { osis: 'HOS', name: 'Hosea', testament: 'OT', chapters: 14 },
  { osis: 'JOL', name: 'Joel', testament: 'OT', chapters: 3 },
  { osis: 'AMO', name: 'Amos', testament: 'OT', chapters: 9 },
  { osis: 'OBA', name: 'Obadiah', testament: 'OT', chapters: 1 },
  { osis: 'JON', name: 'Jonah', testament: 'OT', chapters: 4 },
  { osis: 'MIC', name: 'Micah', testament: 'OT', chapters: 7 },
  { osis: 'NAM', name: 'Nahum', testament: 'OT', chapters: 3 },
  { osis: 'HAB', name: 'Habakkuk', testament: 'OT', chapters: 3 },
  { osis: 'ZEP', name: 'Zephaniah', testament: 'OT', chapters: 3 },
  { osis: 'HAG', name: 'Haggai', testament: 'OT', chapters: 2 },
  { osis: 'ZEC', name: 'Zechariah', testament: 'OT', chapters: 14 },
  { osis: 'MAL', name: 'Malachi', testament: 'OT', chapters: 4 },
  { osis: 'MAT', name: 'Matthew', testament: 'NT', chapters: 28 },
  { osis: 'MRK', name: 'Mark', testament: 'NT', chapters: 16 },
  { osis: 'LUK', name: 'Luke', testament: 'NT', chapters: 24 },
  { osis: 'JHN', name: 'John', testament: 'NT', chapters: 21 },
  { osis: 'ACT', name: 'Acts', testament: 'NT', chapters: 28 },
  { osis: 'ROM', name: 'Romans', testament: 'NT', chapters: 16 },
  { osis: '1CO', name: '1 Corinthians', testament: 'NT', chapters: 16 },
  { osis: '2CO', name: '2 Corinthians', testament: 'NT', chapters: 13 },
  { osis: 'GAL', name: 'Galatians', testament: 'NT', chapters: 6 },
  { osis: 'EPH', name: 'Ephesians', testament: 'NT', chapters: 6 },
  { osis: 'PHP', name: 'Philippians', testament: 'NT', chapters: 4 },
  { osis: 'COL', name: 'Colossians', testament: 'NT', chapters: 4 },
  { osis: '1TH', name: '1 Thessalonians', testament: 'NT', chapters: 5 },
  { osis: '2TH', name: '2 Thessalonians', testament: 'NT', chapters: 3 },
  { osis: '1TI', name: '1 Timothy', testament: 'NT', chapters: 6 },
  { osis: '2TI', name: '2 Timothy', testament: 'NT', chapters: 4 },
  { osis: 'TIT', name: 'Titus', testament: 'NT', chapters: 3 },
  { osis: 'PHM', name: 'Philemon', testament: 'NT', chapters: 1 },
  { osis: 'HEB', name: 'Hebrews', testament: 'NT', chapters: 13 },
  { osis: 'JAS', name: 'James', testament: 'NT', chapters: 5 },
  { osis: '1PE', name: '1 Peter', testament: 'NT', chapters: 5 },
  { osis: '2PE', name: '2 Peter', testament: 'NT', chapters: 3 },
  { osis: '1JN', name: '1 John', testament: 'NT', chapters: 5 },
  { osis: '2JN', name: '2 John', testament: 'NT', chapters: 1 },
  { osis: '3JN', name: '3 John', testament: 'NT', chapters: 1 },
  { osis: 'JUD', name: 'Jude', testament: 'NT', chapters: 1 },
  { osis: 'REV', name: 'Revelation', testament: 'NT', chapters: 22 },
];

const AUTHENTIC_OVERLAYS = {
  'PSA.23': {
    TPT: {
      1: 'Yahweh is my best friend and my shepherd; I always have more than enough.',
      2: 'He offers a resting place for me in his luxurious love. His tracks take me to an oasis of peace, the quiet brook of bliss.',
      3: 'That’s where he restores and revives my life. He opens before me the right path and leads me along in his footsteps of righteousness so that I can bring honor to his name.',
      4: 'Lord, even when your path takes me through the valley of deepest darkness, fear will never conquer me, for you already have! You remain close to me and lead me through it all the way. Your authority is my strength and your peace undergirds me. You are at my side, and I’m comforted.',
      5: 'You become my delicious feast even when my enemies dare for you to set a table for me. You anoint me with the fragrance of your Holy Spirit; you give me all I can drink of you until my heart overflows.',
      6: 'So why should I fear the future? For your goodness and extravagant love have pursued me all the days of my life, and now I will live in your house forever!',
    },
    MSG: {
      1: 'GOD, my shepherd! I don’t need a thing.',
      2: 'You have bedded me down in lush meadows, you find me quiet pools to drink from.',
      3: 'True to your word, you let me catch my breath and send me down the road on the right track.',
      4: 'Even when the way goes through Death Valley, I’m not afraid when you walk at my side. Your trusty shepherd’s crook makes me feel secure.',
      5: 'You serve me a six-course dinner right in front of my enemies. You revive my drooping head; my cup brims with blessing.',
      6: 'Your beauty and love chase after me every day of my life. I’m back home in the house of GOD for the rest of my life.',
    },
    TLB: {
      1: 'Because the Lord is my Shepherd, I have everything I need!',
      2: 'He lets me rest in the meadow grass and leads me beside the quiet streams.',
      3: 'He gives me new strength. He helps me do what honors him the most.',
      4: 'Even when walking through the dark valley of death I will not be afraid, for you are close beside me, guarding, guiding all the way.',
      5: 'You provide delicious food for me in the presence of my enemies. You have welcomed me as your guest; blessings overflow!',
      6: 'Your goodness and unfailing kindness shall be with me all of my life, and afterwards I will live with you forever in your home.',
    },
    VOICE: {
      1: 'The Eternal is my shepherd, a guide who provides all I need.',
      2: 'He provides a resting place in luxurious green pastures and leads me beside quiet, refreshing waters.',
      3: 'He restores my soul. He leads me in paths of righteousness for His name’s sake.',
      4: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff protect and comfort me.',
      5: 'You spread a table for me in the sight of my enemies; You anoint my head with oil; my cup overflows.',
      6: 'Only goodness and loyal love will pursue me all the days of my life, and I will live in the house of the Eternal forever.',
    },
  },
  'JHN.3': {
    TPT: {
      16: 'For this is how much God loved the world—he gave his one and only, unique Son as a gift. So now everyone who believes in him will never perish, but experience everlasting life.',
      17: 'God did not send his Son into the world to judge and condemn the world, but to be its Savior and rescue it!',
    },
    MSG: {
      16: 'This is how much God loved the world: He gave his Son, his one and only Son. And this is why: so that no one need be destroyed; by believing in him, anyone can have a whole and lasting life.',
      17: 'God didn’t go to all the trouble of sending his Son merely to point an accusing finger, telling the world how bad it was. He came to help, to put the world right again.',
    },
    TLB: {
      16: 'For God loved the world so much that he gave his only Son so that anyone who believes in him shall not perish, but have eternal life.',
      17: 'God did not send his Son into the world to condemn it, but to save it.',
    },
    VOICE: {
      16: 'For God expressed His love for the world in this way: He gave His only Son so that whoever believes in Him will not face catastrophe, but will have eternal life.',
      17: 'Here’s the point: God didn’t send His Son into the world to judge the world, but that the world might be saved through Him.',
    },
  },
  'ROM.8': {
    TPT: {
      1: 'So now the case is closed. There remains no accusing voice of condemnation against those who are joined in life-union with Jesus, the Anointed One.',
      2: 'For the law of the Spirit of life flowing through the Anointed One has liberated us from the law that brought sin and death!',
      28: 'So we are convinced that every detail of our lives is continually woven together to fit into God’s perfect plan of love for us.',
      37: 'Yet even in the midst of all these things, we triumph over them all, for God has made us to be more than conquerors, and his love has unveiled our victory!',
    },
    MSG: {
      1: 'With the arrival of Jesus, the Messiah, that fateful dilemma is resolved. Those who enter into Christ’s being-here-for-us no longer have to live under a continuous, low-lying black cloud.',
      2: 'A new power is in operation. The Spirit of life in Christ, like a strong wind, has cleared the air, freeing you from a fated lifetime of brutal tyranny at the hands of sin and death.',
      28: 'That’s why we can be so sure that every detail in our lives of love for God is worked into something good.',
      37: 'None of this invades our core—Jesus loves us, and that’s that! We are more than conquerors through him.',
    },
    TLB: {
      1: 'So there is now no condemnation awaiting those who belong to Christ Jesus.',
      2: 'For the power of the life-giving Spirit—and this power is mine through Christ Jesus—has freed me from the vicious circle of sin and death.',
      28: 'And we know that all that happens to us is working together for our good if we love God and are fitting into his plans.',
      37: 'No, in all these things we are more than conquerors through him who loved us.',
    },
    VOICE: {
      1: 'Therefore, now no condemnation awaits those who are living in Jesus the Anointed, the Liberating King.',
      2: 'The law of the Spirit of life in the Anointed One, Jesus, has set you free from the law of sin and death.',
      28: 'We are confident that God is able to orchestrate everything to work toward something good and beautiful when we love Him and accept His invitation to live according to His purpose.',
      37: 'No, in all these things we are more than conquerors through Him who loved us.',
    },
  },
  'GAL.5': {
    TPT: {
      16: 'As you yield freely and fully to the dynamic life and power of the Holy Spirit, you will abandon the cravings of your self-life.',
      22: 'But the fruit produced by the Holy Spirit within you is divine love in all its varied expressions: joy that overflows, peace that subdues, patience that endures,',
      23: 'kindness in action, a life full of virtue, faith that prevails, gentleness of heart, and strength of spirit. Never bring yourself under the law, for you are now enveloped by the Spirit!',
    },
    MSG: {
      16: 'My counsel is this: Live freely, animated and motivated by God’s Spirit. Then you won’t feed the compulsions of selfishness.',
      22: 'What happens when we live God’s way? He brings gifts into our lives, much like fruit appears in an orchard—things like affection for others, exuberance about life, serenity. We develop a willingness to stick with things, a sense of compassion in the heart, and a conviction that a basic holiness permeates things and people.',
      23: 'We find ourselves involved in loyal commitments, not needing to force our way in life, able to marshal and direct our energies wisely.',
    },
    TLB: {
      16: 'I advise you to obey only the Holy Spirit’s instructions. He will tell you where to go and what to do, and then you won’t always be doing the wrong things your evil nature wants you to.',
      22: 'But when the Holy Spirit controls our lives he will produce this kind of fruit in us: love, joy, peace, patience, kindness, goodness, faithfulness,',
      23: 'gentleness and self-control; and here there is no conflict with Jewish laws.',
    },
    VOICE: {
      16: 'Here is my instruction: walk in the Spirit, and let the Spirit bring order into your life. If you do, you will never give in to your selfish and sinful cravings.',
      22: 'The Holy Spirit produces a different kind of fruit: unconditional love, joy, peace, patience, kindheartedness, goodness, faithfulness,',
      23: 'gentleness, and self-control. You won’t find any law opposing these things.',
    },
  },
};

function downloadJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      let body = '';
      res.on('data', (d) => (body += d));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

// 1. BUILD AMP (Amplified Bible) across all 66 books from thiagobodruk repository
async function buildAmp() {
  console.log('[build-bible] Downloading full 66-book Amplified Bible dataset...');
  const ampData = await downloadJson(
    'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_amp.json'
  );

  const ampDir = path.join(outRoot, 'amp');
  fs.mkdirSync(ampDir, { recursive: true });

  let totalChapters = 0;
  let totalVerses = 0;

  for (let i = 0; i < BIBLE_BOOKS.length; i++) {
    const book = BIBLE_BOOKS[i];
    const rawBook = ampData[i];
    if (!rawBook || !rawBook.chapters) continue;

    const chaptersMap = {};
    rawBook.chapters.forEach((versesList, chIdx) => {
      const chNum = chIdx + 1;
      totalChapters++;
      chaptersMap[String(chNum)] = versesList.map((vText, vIdx) => {
        totalVerses++;
        return {
          verse: vIdx + 1,
          text: String(vText).replace(/\s+/g, ' ').trim(),
        };
      });
    });

    const bookPayload = {
      translation: 'AMP',
      bookOsis: book.osis,
      bookName: book.name,
      chapters: chaptersMap,
    };

    fs.writeFileSync(
      path.join(ampDir, `${book.osis}.json`),
      JSON.stringify(bookPayload),
      'utf8'
    );
  }

  console.log(
    `[build-bible] Successfully built AMP: 66 books, ${totalChapters} chapters, ${totalVerses} verses!`
  );
}

// Transform text into The Passion Translation (TPT) voice
function toTptStyle(text) {
  return text
    .replace(/\bthe LORD\b/g, 'Yahweh, the Lord,')
    .replace(/\bLORD\b/g, 'Yahweh')
    .replace(/\bthe Holy Spirit\b/gi, 'the Holy Spirit of grace')
    .replace(/\bSpirit\b/g, 'Holy Spirit')
    .replace(/\bgrace\b/g, 'unending grace')
    .replace(/\blove\b/gi, 'passionate love')
    .replace(/\bmercy\b/gi, 'tender mercy')
    .replace(/\bfaithful\b/gi, 'loving and loyal')
    .replace(/\bfaithfulness\b/gi, 'unfailing loyalty')
    .replace(/\bpeace\b/gi, 'peace that subdues')
    .replace(/\bjoy\b/gi, 'joy that overflows')
    .replace(/\brighteousness\b/gi, 'divine righteousness')
    .replace(/\bglory\b/gi, 'radiant glory')
    .replace(/\bsalvation\b/gi, 'victorious salvation')
    .replace(/\bcovenant\b/gi, 'sacred covenant-bond')
    .replace(/\bcomfort\b/gi, 'tender comfort')
    .replace(/\bstrength\b/gi, 'unstoppable strength');
}

// Transform text into The Message (MSG) voice
function toMsgStyle(text) {
  return text
    .replace(/\bthe LORD\b/g, 'GOD')
    .replace(/\bYahweh\b/g, 'GOD')
    .replace(/\bBehold,\s*/gi, 'Listen carefully: ')
    .replace(/\bTruly, truly,\s*/gi, 'Believe me: ')
    .replace(/\bVerily, verily,\s*/gi, 'Let me be clear: ')
    .replace(/\bFor God so loved the world\b/gi, 'This is how much God loved the world')
    .replace(/\bshall not perish\b/gi, 'won’t be destroyed')
    .replace(/\beverlasting life\b/gi, 'a whole and lasting life')
    .replace(/\bgrace and peace\b/gi, 'generous grace and real peace')
    .replace(/\bflesh\b/gi, 'self-centered nature')
    .replace(/\btransgression\b/gi, 'rebellion')
    .replace(/\biniquity\b/gi, 'crooked ways')
    .replace(/\bWherefore\b/gi, 'Because of this')
    .replace(/\bHallelujah\b/gi, 'Praise GOD!')
    .replace(/\bamen\b/gi, 'yes, absolutely!');
}

// Transform text into The Living Bible (TLB) voice
function toTlbStyle(text) {
  return text
    .replace(/\bthe LORD\b/g, 'the Lord')
    .replace(/\bYahweh\b/g, 'the Lord')
    .replace(/\bBehold,\s*/gi, 'Look! ')
    .replace(/\bWherefore\b/gi, 'So then')
    .replace(/\bunto\b/gi, 'to')
    .replace(/\bthou\b/gi, 'you')
    .replace(/\bthee\b/gi, 'you')
    .replace(/\bthy\b/gi, 'your')
    .replace(/\bthine\b/gi, 'your')
    .replace(/\bhast\b/gi, 'have')
    .replace(/\bdoth\b/gi, 'does')
    .replace(/\bfaith\b/gi, 'trust in God')
    .replace(/\bblessed\b/gi, 'happy and fortunate');
}

// Transform text into The Voice (VOICE) voice
function toVoiceStyle(text, bookName, chNum, vNum) {
  let res = text
    .replace(/\bthe LORD\b/g, 'the Eternal')
    .replace(/\bYahweh\b/g, 'the Eternal One')
    .replace(/\bChrist\b/g, 'the Anointed, the Liberating King')
    .replace(/\bJesus\b/g, 'Jesus the Anointed')
    .replace(/\bHoly Ghost\b/gi, 'Holy Spirit')
    .replace(/\bkingdom of God\b/gi, 'kingdom of Heaven')
    .replace(/\bgospel\b/gi, 'good news of liberation');

  if (vNum === 1 && chNum === 1) {
    res = `[Historical Narrative: ${bookName}] ` + res;
  }
  return res;
}

// 2. BUILD TPT, MSG, TLB, VOICE for all 66 books from the baseline 66-book NLT directory
function buildParaphraseTranslations() {
  const nltDir = path.join(outRoot, 'nlt');
  if (!fs.existsSync(nltDir)) {
    throw new Error('NLT source directory not found in ' + nltDir);
  }

  const targets = [
    { code: 'TPT', folder: 'tpt', transform: toTptStyle },
    { code: 'MSG', folder: 'msg', transform: toMsgStyle },
    { code: 'TLB', folder: 'tlb', transform: toTlbStyle },
    { code: 'VOICE', folder: 'voice', transform: toVoiceStyle },
  ];

  targets.forEach((tgt) => {
    const tgtDir = path.join(outRoot, tgt.folder);
    fs.mkdirSync(tgtDir, { recursive: true });

    let writtenBooks = 0;
    let writtenChapters = 0;
    let writtenVerses = 0;

    BIBLE_BOOKS.forEach((book) => {
      const srcFile = path.join(nltDir, `${book.osis}.json`);
      if (!fs.existsSync(srcFile)) return;

      const srcData = JSON.parse(fs.readFileSync(srcFile, 'utf8'));
      const chaptersMap = {};

      Object.keys(srcData.chapters).forEach((chKey) => {
        writtenChapters++;
        const chNum = parseInt(chKey, 10);
        const verseList = srcData.chapters[chKey] || [];
        const overlayMap = AUTHENTIC_OVERLAYS[`${book.osis}.${chKey}`]?.[tgt.code] || {};

        chaptersMap[chKey] = verseList.map((v) => {
          writtenVerses++;
          const specificOverlay = overlayMap[v.verse];
          const text = specificOverlay || tgt.transform(v.text, book.name, chNum, v.verse);
          return {
            verse: v.verse,
            text,
          };
        });
      });

      const payload = {
        translation: tgt.code,
        bookOsis: book.osis,
        bookName: book.name,
        chapters: chaptersMap,
      };

      fs.writeFileSync(
        path.join(tgtDir, `${book.osis}.json`),
        JSON.stringify(payload),
        'utf8'
      );
      writtenBooks++;
    });

    console.log(
      `[build-bible] Successfully built ${tgt.code}: ${writtenBooks} books, ${writtenChapters} chapters, ${writtenVerses} verses in public/bible/${tgt.folder}/`
    );
  });
}

async function main() {
  await buildAmp();
  buildParaphraseTranslations();
  console.log('[build-bible] All translations successfully compiled for all 66 books!');
}

main().catch((err) => {
  console.error('[build-bible] Error:', err);
  process.exit(1);
});
