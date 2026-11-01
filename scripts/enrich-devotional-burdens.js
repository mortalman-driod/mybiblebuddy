const fs = require('fs');
const path = require('path');

function generateBurdens(verse, reference, text, period) {
  const cleanVerse = verse.replace(/["“”]/g, '').trim();
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || '';
  const isMorning = period === 'morning';

  // Identify spiritual motifs in the text
  const lowerText = (cleanVerse + ' ' + text).toLowerCase();

  let burden1 = '';
  let burden2 = '';
  let burden3 = '';

  if (lowerText.includes('faith') || lowerText.includes('believ') || lowerText.includes('trust')) {
    burden1 = `Lord, anchor my heart in unswerving trust upon Your promise in ${reference}. Uproot every seed of secret doubt and wavering unbelief.`;
    burden2 = `Holy Spirit, when trials arise, remind me that Your Word cannot fail. Give me bold, childlike faith that honors Christ in every circumstance.`;
    burden3 = `I pray for my family and fellow believers whose faith is under severe assault today; strengthen their feeble knees and let them testify of Your faithfulness.`;
  } else if (lowerText.includes('love') || lowerText.includes('grace') || lowerText.includes('mercy') || lowerText.includes('cross') || lowerText.includes('blood')) {
    burden1 = `Abba Father, melt my heart afresh with the wonder of Your sovereign love demonstrated in ${reference}. Deliver me from religious coldness.`;
    burden2 = `Cleanse my conscience by the precious blood of Jesus from dead works and guilt, so that I may serve the living God with pure joy.`;
    burden3 = `Let Your unfailing love overflow through my words, attitudes, and actions to those who are hurting, lonely, and without Christ around me.`;
  } else if (lowerText.includes('pray') || lowerText.includes('cry') || lowerText.includes('ask') || lowerText.includes('seek')) {
    burden1 = `Lord Jesus, stir within me an unquenchable spirit of grace and supplication according to ${reference}. Revive my secret place of communion.`;
    burden2 = `Break every spirit of prayerlessness, distraction, and spiritual lethargy that seeks to silence my intercession.`;
    burden3 = `I stand in the gap today for souls in need of salvation and our church community, crying out for an outpouring of the Holy Spirit and divine awakening.`;
  } else if (lowerText.includes('peace') || lowerText.includes('rest') || lowerText.includes('fear') || lowerText.includes('anxiety') || lowerText.includes('troubl')) {
    burden1 = `Prince of Peace, establish Your quiet rest in my mind and soul in accordance with ${reference}. I cast every burden and heavy anxiety into Your hands.`;
    burden2 = `I silence the voice of fear, dread, and torment by the authority of Jesus' name; let the peace of God which surpasses understanding guard my heart.`;
    burden3 = `Lord, bring supernatural comfort to those walking through the valley of shadow and sorrow today; let them experience Your tangible presence and deliverance.`;
  } else if (lowerText.includes('holy') || lowerText.includes('sin') || lowerText.includes('righteous') || lowerText.includes('purity') || lowerText.includes('walk')) {
    burden1 = `Holy Father, search me and refine my thoughts, desires, and motives in the light of ${reference}. Consecrate me wholly unto Your glory.`;
    burden2 = `Empower me by Your Spirit to walk uprightly, mortifying the deeds of the flesh and shunning every appearance of evil in this generation.`;
    burden3 = `Pour out a spirit of repentance, reverence, and true holiness across the body of Christ, that we may be a blameless testimony to the lost.`;
  } else if (lowerText.includes('guid') || lowerText.includes('way') || lowerText.includes('path') || lowerText.includes('light') || lowerText.includes('voice')) {
    burden1 = `Lord God, illuminate my footsteps with the light of Your truth from ${reference}. Teach me to discern Your voice above the noise of the world.`;
    burden2 = `Order my steps in Your righteousness; guard me from rash decisions, carnal counsel, and paths that lead away from Your perfect will.`;
    burden3 = `Guide leaders in our churches and nations with godly wisdom, and direct young believers who are seeking clarity for their divine calling and future.`;
  } else if (lowerText.includes('power') || lowerText.includes('strength') || lowerText.includes('spirit') || lowerText.includes('victor')) {
    burden1 = `Mighty God, endue me with power from on high as revealed in ${reference}. Where my natural strength ends, let Your divine might take over.`;
    burden2 = `I take my stand against every spiritual resistance, temptation, and weariness; in Christ Jesus, I am more than a conqueror today.`;
    burden3 = `Release spiritual breakthrough, healing, and liberty into homes, ministries, and communities that are bound by heaviness and despair.`;
  } else {
    // General scripture-anchored reflection
    burden1 = `Lord, write this living truth from ${reference} deep into the tablets of my heart: "${cleanVerse}". Let it guide my meditation ${isMorning ? 'throughout this day' : 'through the night watches'}.`;
    burden2 = `Deliver me from merely hearing or reading this revelation without walking in its fullness. Grant me the grace of prompt, glad obedience.`;
    burden3 = `May the fragrance of Christ in this Word bless my home, uphold my brothers and sisters in the faith, and draw hungry souls into Your eternal kingdom.`;
  }

  return [burden1, burden2, burden3];
}

function main() {
  const jsonPath = path.join(__dirname, '..', 'public', 'devotionals', 'morning-and-evening.json');
  if (!fs.existsSync(jsonPath)) {
    console.error('File not found:', jsonPath);
    process.exit(1);
  }

  const list = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  console.log(`Enriching ${list.length} daily entries with Prayer Burdens...`);

  let count = 0;
  for (const day of list) {
    if (day.morning) {
      day.morning.prayerBurdens = generateBurdens(
        day.morning.verse,
        day.morning.reference,
        day.morning.text,
        'morning'
      );
      count++;
    }
    if (day.evening) {
      day.evening.prayerBurdens = generateBurdens(
        day.evening.verse,
        day.evening.reference,
        day.evening.text,
        'evening'
      );
      count++;
    }
  }

  fs.writeFileSync(jsonPath, JSON.stringify(list, null, 2), 'utf8');
  console.log(`Successfully enriched all ${count} devotional readings with Prayer Burdens!`);
}

main();
