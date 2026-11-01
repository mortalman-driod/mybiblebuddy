const fs = require('fs');
const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishTLBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    // find book numbers and their first verse or chapter
    const bookRegex = /<book\s+number="(\d+)">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/g;
    let m;
    let count = 0;
    while ((m = bookRegex.exec(data)) !== null && count < 10) {
      count++;
      console.log(`Book ${m[1]}: ${m[2].trim().slice(0, 60)}...`);
    }
    // Also check book 40 (Matthew)
    const matMatch = /<book\s+number="40">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/.exec(data);
    if (matMatch) console.log('Book 40 (Matthew):', matMatch[1].trim());
    const jhnMatch = /<book\s+number="43">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/.exec(data);
    if (jhnMatch) console.log('Book 43 (John):', jhnMatch[1].trim());
  });
});
