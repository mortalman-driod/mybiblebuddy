const https = require('https');

function headOrSample(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => {
        data += chunk;
        if (data.length > 2000) {
          res.destroy();
          resolve({ status: res.statusCode, headers: res.headers, sample: data.slice(0, 1000) });
        }
      });
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, sample: data.slice(0, 1000) });
      });
      res.on('error', err => reject(err));
    }).on('error', err => reject(err));
  });
}

async function run() {
  const urls = {
    MSG: 'https://bolls.life/static/translations/MSG.json',
    AMP: 'https://bolls.life/static/translations/AMP.json',
    NLT: 'https://bolls.life/static/translations/NLT.json',
    TLB: 'https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishTLBible.xml',
    TPT: 'https://raw.githubusercontent.com/Beblia/Holy-Bible-XML-Format/master/EnglishPassionBible.xml'
  };

  for (const [k, u] of Object.entries(urls)) {
    try {
      const res = await headOrSample(u);
      console.log(`[${k}] status: ${res.status}, sample length: ${res.sample.length}`);
      console.log(`[${k}] preview: ${res.sample.slice(0, 200).replace(/\r?\n/g, ' ')}`);
    } catch (e) {
      console.error(`[${k}] error: ${e.message}`);
    }
  }
}

run();
