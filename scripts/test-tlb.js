const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishTLBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('TLB XML total bytes:', data.length);
    const bookRegex = /<book\s+number="(\d+)"/g;
    const books = [];
    let m;
    while ((m = bookRegex.exec(data)) !== null) {
      books.push(m[1]);
    }
    console.log('TLB books count:', books.length, 'IDs:', books.slice(0, 5), '...', books.slice(-5));

    const verseRegex = /<verse\s+number="(\d+)">([\s\S]*?)<\/verse>/g;
    let verseCount = 0;
    let firstVerse = '';
    let lastVerse = '';
    while ((m = verseRegex.exec(data)) !== null) {
      verseCount++;
      if (verseCount === 1) firstVerse = m[2];
      lastVerse = m[2];
    }
    console.log('TLB total verses count:', verseCount);
    console.log('First verse:', firstVerse.trim());
    console.log('Last verse:', lastVerse.trim());
  });
}).on('error', err => console.error(err));
