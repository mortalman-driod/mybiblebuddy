const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    // split by </book>
    const books = data.split('</book>');
    for (let i = 0; i < books.length - 1; i++) {
      const bBlock = books[i];
      const numMatch = bBlock.match(/<book\s+number="(\d+)">/);
      if (!numMatch) continue;
      const bNum = numMatch[1];
      const firstVerseMatch = bBlock.match(/<verse\s+number="1">([\s\S]*?)<\/verse>/);
      if (firstVerseMatch) {
        console.log(`Book ${bNum}: ${firstVerseMatch[1].trim().slice(0, 50)}...`);
      } else {
        console.log(`Book ${bNum}: [NO VERSES - UNTRANSLATED BY TPT]`);
      }
    }
  });
});
