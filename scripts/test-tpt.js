const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('TPT XML total bytes:', data.length);
    const bookRegex = /<book\s+number="(\d+)"/g;
    const books = [];
    let m;
    while ((m = bookRegex.exec(data)) !== null) {
      books.push(m[1]);
    }
    console.log('TPT books count:', books.length, 'IDs:', books);

    const verseRegex = /<verse\s+number="(\d+)">([\s\S]*?)<\/verse>/g;
    let verseCount = 0;
    let firstVerse = '';
    let lastVerse = '';
    while ((m = verseRegex.exec(data)) !== null) {
      verseCount++;
      if (verseCount === 1) firstVerse = m[2];
      lastVerse = m[2];
    }
    console.log('TPT total verses count:', verseCount);
    console.log('First verse in XML:', firstVerse.trim());
    console.log('Last verse in XML:', lastVerse.trim());
  });
}).on('error', err => console.error(err));
