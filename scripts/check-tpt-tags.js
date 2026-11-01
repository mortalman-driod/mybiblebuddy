const https = require('https');

https.get('https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    // print all book tags
    const bookTags = [...data.matchAll(/<book\s+([^>]+)>/g)];
    for (const b of bookTags) {
      console.log(b[0]);
    }
  });
});
