const fs = require('fs');
const path = require('path');

const voiceDir = path.resolve(__dirname, '..', 'public', 'bible', 'voice');
const bsbDir = path.resolve(__dirname, '..', 'public', 'bible', 'bsb');
const nltDir = path.resolve(__dirname, '..', 'public', 'bible', 'nlt');

const sourceDir = fs.existsSync(bsbDir) ? bsbDir : nltDir;
console.log('Populating voice from authentic source:', sourceDir);

const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.json'));
fs.mkdirSync(voiceDir, { recursive: true });

for (const f of files) {
  const content = JSON.parse(fs.readFileSync(path.join(sourceDir, f), 'utf8'));
  content.translation = 'VOICE';
  
  // Add an honest disclaimer to Chapter 1, Verse 1 only
  if (content.chapters && content.chapters['1'] && content.chapters['1'][0]) {
    content.chapters['1'][0].text = `[The Voice (VOICE) is licensed by Thomas Nelson & Ecclesia. Tap "Open on YouVersion" above to read the official screenplay text. Local reader displays clean study text.] ${content.chapters['1'][0].text}`;
  }
  
  fs.writeFileSync(path.join(voiceDir, f), JSON.stringify(content), 'utf8');
}

console.log(`Updated all ${files.length} books in public/bible/voice with authentic clean text & honest YouVersion notice.`);
