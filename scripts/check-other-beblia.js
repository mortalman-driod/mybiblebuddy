const https = require('https');

function checkFile(name) {
  return new Promise((resolve) => {
    https.get(`https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/${name}`, res => {
      let data = '';
      res.on('data', c => {
        data += c;
        if (data.length > 2000) {
          res.destroy();
          resolve({ name, status: res.statusCode, sample: data.slice(0, 300).replace(/\r?\n/g, ' ') });
        }
      });
      res.on('end', () => resolve({ name, status: res.statusCode, sample: data.slice(0, 300).replace(/\r?\n/g, ' ') }));
    }).on('error', e => resolve({ name, error: e.message }));
  });
}

async function run() {
  const files = ['EnglishESVBible.xml', 'EnglishNKJBible.xml', 'EnglishAmplifiedClassicBible.xml', 'EnglishCSBBible.xml'];
  for (const f of files) {
    const res = await checkFile(f);
    console.log(res);
  }
}
run();
