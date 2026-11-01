const fs = require('fs');

const passages = [
  { file: 'GEN.json', ch: '1', v: 1, label: 'Genesis 1:1' },
  { file: 'PSA.json', ch: '23', v: 1, label: 'Psalm 23:1' },
  { file: 'JHN.json', ch: '3', v: 16, label: 'John 3:16' },
  { file: 'ROM.json', ch: '8', v: 28, label: 'Romans 8:28' },
  { file: 'REV.json', ch: '22', v: 21, label: 'Revelation 22:21' }
];

const translations = ['amp', 'msg', 'nlt', 'tlb', 'tpt'];

for (const p of passages) {
  console.log(`\n=================== ${p.label} ===================`);
  for (const t of translations) {
    try {
      const j = JSON.parse(fs.readFileSync(`public/bible/${t}/${p.file}`, 'utf8'));
      const ch = j.chapters[p.ch] || [];
      const verseObj = ch.find(v => v.verse === p.v);
      console.log(`[${t.toUpperCase()}] ${verseObj ? verseObj.text : 'NOT FOUND'}`);
    } catch (e) {
      console.log(`[${t.toUpperCase()}] ERROR: ${e.message}`);
    }
  }
}
