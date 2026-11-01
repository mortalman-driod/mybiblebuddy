const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const bookRegex = /<book\s+number="(\d+)">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/g;
    let m;
    let count = 0;
    while ((m = bookRegex.exec(data)) !== null && count < 10) {
      count++;
      console.log(`TPT Book ${m[1]}: ${m[2].trim().slice(0, 60)}...`);
    }
    const jhnMatch = /<book\s+number="43">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/.exec(data);
    if (jhnMatch) console.log('TPT Book 43 (John):', jhnMatch[1].trim());
    const romMatch = /<book\s+number="45">[\s\S]*?<verse\s+number="1">([\s\S]*?)<\/verse>/.exec(data);
    if (romMatch) console.log('TPT Book 45 (Romans):', romMatch[1].trim());
  });
});
