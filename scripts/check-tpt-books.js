const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    // split by <book
    const bookChunks = data.split(/<book\s+number="(\d+)"/);
    // bookChunks[0] is preamble, then alternating [bookNum, bookContent]
    console.log('Book chunks length:', bookChunks.length);
    const summary = [];
    for (let i = 1; i < bookChunks.length; i += 2) {
      const bNum = bookChunks[i];
      const content = bookChunks[i+1];
      const verses = [...content.matchAll(/<verse\s+number="(\d+)">([\s\S]*?)<\/verse>/g)];
      summary.push({ book: bNum, verses: verses.length, sample: verses[0] ? verses[0][2].slice(0, 50) : 'EMPTY' });
    }
    console.log('Book summary:', summary.filter(s => s.verses === 0).length, 'empty books');
    console.log('Non-empty books:', summary.filter(s => s.verses > 0).length);
    console.log(summary.map(s => `${s.book}: ${s.verses}`).join(', '));
  });
}).on('error', err => console.error(err));
