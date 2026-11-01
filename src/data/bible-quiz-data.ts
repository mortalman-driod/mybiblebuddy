export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type QuizCategory =
  | 'Old Testament & Law'
  | 'Gospels & Life of Jesus'
  | 'Acts & Early Church'
  | 'Epistles & Doctrine'
  | 'Wisdom, Poetry & Psalms'
  | 'Prophets & Miracles';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  question: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
  explanation: string;
  scriptureReference: string;
  bookOsis?: string;
  chapter?: number;
}

export const QUIZ_CATEGORIES: QuizCategory[] = [
  'Old Testament & Law',
  'Gospels & Life of Jesus',
  'Acts & Early Church',
  'Epistles & Doctrine',
  'Wisdom, Poetry & Psalms',
  'Prophets & Miracles',
];

export const BIBLE_QUIZ_QUESTIONS: QuizQuestion[] = [
  // --- Old Testament & Law ---
  {
    id: 'ot-1',
    category: 'Old Testament & Law',
    difficulty: 'beginner',
    question: 'How many days and nights did rain fall during the Great Flood with Noah?',
    options: ['7 days and 7 nights', '40 days and 40 nights', '100 days and 100 nights', '12 days and 12 nights'],
    correctAnswerIndex: 1,
    explanation: 'God told Noah that it would rain on the earth for forty days and forty nights, wiping out all living things from the face of the earth.',
    scriptureReference: 'Genesis 7:4',
    bookOsis: 'Gen',
    chapter: 7,
  },
  {
    id: 'ot-2',
    category: 'Old Testament & Law',
    difficulty: 'beginner',
    question: 'What weapon did David use to bring down the Philistine giant Goliath?',
    options: ['A bronze spear', 'A sling and a stone', 'An iron broadsword', 'A bow and arrow'],
    correctAnswerIndex: 1,
    explanation: 'David reached into his bag, took out a smooth stone, slung it, and struck the Philistine on the forehead, sinking the stone into his head.',
    scriptureReference: '1 Samuel 17:49',
    bookOsis: '1Sam',
    chapter: 17,
  },
  {
    id: 'ot-3',
    category: 'Old Testament & Law',
    difficulty: 'intermediate',
    question: 'What wood was Noah commanded to use when building the Ark?',
    options: ['Cedar of Lebanon', 'Acacia wood', 'Gopher wood', 'Olive wood'],
    correctAnswerIndex: 2,
    explanation: 'God commanded Noah: "Make thee an ark of gopher wood; rooms shalt thou make in the ark, and shalt pitch it within and without with pitch."',
    scriptureReference: 'Genesis 6:14',
    bookOsis: 'Gen',
    chapter: 6,
  },
  {
    id: 'ot-4',
    category: 'Old Testament & Law',
    difficulty: 'intermediate',
    question: 'What was the secret of Samson’s extraordinary physical strength under the Nazirite vow?',
    options: ['A magical golden belt', 'His uncut hair dedicated to God', 'Consuming only raw honey', 'Wearing lionskin armour'],
    correctAnswerIndex: 1,
    explanation: 'Samson confessed that no razor had ever touched his head because he had been a Nazirite dedicated to God from his mother’s womb.',
    scriptureReference: 'Judges 16:17',
    bookOsis: 'Judg',
    chapter: 16,
  },
  {
    id: 'ot-5',
    category: 'Old Testament & Law',
    difficulty: 'advanced',
    question: 'Who was the oldest recorded person in the Bible, living for 969 years?',
    options: ['Noah', 'Methuselah', 'Jared', 'Adam'],
    correctAnswerIndex: 1,
    explanation: 'Genesis 5:27 records: "And all the days of Methuselah were nine hundred sixty and nine years: and he died."',
    scriptureReference: 'Genesis 5:27',
    bookOsis: 'Gen',
    chapter: 5,
  },
  {
    id: 'ot-6',
    category: 'Old Testament & Law',
    difficulty: 'beginner',
    question: 'What sea did Moses stretch his hand over to allow the children of Israel to cross on dry ground?',
    options: ['The Dead Sea', 'The Sea of Galilee', 'The Red Sea', 'The Mediterranean Sea'],
    correctAnswerIndex: 2,
    explanation: 'The Lord drove the Red Sea back by a strong east wind all that night, dividing the waters so the Israelites walked through on dry land.',
    scriptureReference: 'Exodus 14:21-22',
    bookOsis: 'Exod',
    chapter: 14,
  },
  {
    id: 'ot-7',
    category: 'Old Testament & Law',
    difficulty: 'intermediate',
    question: 'What animal miraculously spoke to the prophet Balaam when an Angel blocked the road?',
    options: ['A camel', 'A donkey', 'A sheep', 'An ox'],
    correctAnswerIndex: 1,
    explanation: 'The Lord opened the mouth of the donkey, and she said to Balaam, "What have I done unto thee, that thou hast smitten me these three times?"',
    scriptureReference: 'Numbers 22:28',
    bookOsis: 'Num',
    chapter: 22,
  },

  // --- Gospels & Life of Jesus ---
  {
    id: 'gosp-1',
    category: 'Gospels & Life of Jesus',
    difficulty: 'beginner',
    question: 'In what town was the Lord Jesus Christ born?',
    options: ['Nazareth', 'Jerusalem', 'Bethlehem', 'Capernaum'],
    correctAnswerIndex: 2,
    explanation: 'Jesus was born in Bethlehem of Judea in the days of King Herod, fulfilling Micah’s ancient prophecy.',
    scriptureReference: 'Matthew 2:1',
    bookOsis: 'Matt',
    chapter: 2,
  },
  {
    id: 'gosp-2',
    category: 'Gospels & Life of Jesus',
    difficulty: 'beginner',
    question: 'What was Jesus’ first recorded public miracle?',
    options: ['Feeding the 5,000', 'Turning water into wine at Cana', 'Healing a blind beggar', 'Calming the storm on the lake'],
    correctAnswerIndex: 1,
    explanation: 'Jesus manifested His glory at the wedding at Cana in Galilee by turning water into the finest wine.',
    scriptureReference: 'John 2:1-11',
    bookOsis: 'John',
    chapter: 2,
  },
  {
    id: 'gosp-3',
    category: 'Gospels & Life of Jesus',
    difficulty: 'intermediate',
    question: 'Who climbed up into a sycamore tree in Jericho to see Jesus passing by?',
    options: ['Bartimaeus', 'Zacchaeus', 'Nicodemus', 'Jairus'],
    correctAnswerIndex: 1,
    explanation: 'Zacchaeus, a chief tax collector who was short in stature, ran ahead and climbed a sycamore tree to see Jesus, who invited Himself to his home.',
    scriptureReference: 'Luke 19:1-5',
    bookOsis: 'Luke',
    chapter: 19,
  },
  {
    id: 'gosp-4',
    category: 'Gospels & Life of Jesus',
    difficulty: 'intermediate',
    question: 'For how many pieces of silver did Judas Iscariot betray the Lord Jesus?',
    options: ['20 pieces of silver', '30 pieces of silver', '50 pieces of silver', '100 pieces of silver'],
    correctAnswerIndex: 1,
    explanation: 'The chief priests weighed out thirty pieces of silver for Judas to deliver Jesus into their hands.',
    scriptureReference: 'Matthew 26:15',
    bookOsis: 'Matt',
    chapter: 26,
  },
  {
    id: 'gosp-5',
    category: 'Gospels & Life of Jesus',
    difficulty: 'beginner',
    question: 'How many baskets of leftover fragments were gathered after Jesus fed the five thousand?',
    options: ['7 baskets', '10 baskets', '12 baskets', '3 baskets'],
    correctAnswerIndex: 2,
    explanation: 'After all ate and were filled, the disciples took up twelve baskets full of the broken pieces left over.',
    scriptureReference: 'Matthew 14:20',
    bookOsis: 'Matt',
    chapter: 14,
  },
  {
    id: 'gosp-6',
    category: 'Gospels & Life of Jesus',
    difficulty: 'advanced',
    question: 'What was the Hebrew name of the pool by the Sheep Gate with five porches where Jesus healed an invalid of 38 years?',
    options: ['Siloam', 'Bethesda', 'Gihon', 'Jordan'],
    correctAnswerIndex: 1,
    explanation: 'In Jerusalem by the Sheep Gate is a pool called Bethesda in Aramaic/Hebrew, surrounded by five covered colonnades.',
    scriptureReference: 'John 5:2',
    bookOsis: 'John',
    chapter: 5,
  },
  {
    id: 'gosp-7',
    category: 'Gospels & Life of Jesus',
    difficulty: 'intermediate',
    question: 'On what mountain did the Transfiguration of Jesus occur before Peter, James, and John?',
    options: ['Mount Sinai', 'Mount of Olives', 'Mount of Transfiguration (Hermon/Tabor)', 'Mount Carmel'],
    correctAnswerIndex: 2,
    explanation: 'Jesus led Peter, James, and John up onto a high mountain apart (traditionally recognized as Mt. Tabor or Mt. Hermon), where His face shone like the sun and His clothes became white as light.',
    scriptureReference: 'Matthew 17:1-2',
    bookOsis: 'Matt',
    chapter: 17,
  },

  // --- Acts & Early Church ---
  {
    id: 'acts-1',
    category: 'Acts & Early Church',
    difficulty: 'beginner',
    question: 'On what Jewish feast day did the Holy Spirit fall with the sound of a rushing mighty wind and tongues of fire?',
    options: ['Passover', 'Pentecost', 'Feast of Tabernacles', 'Yom Kippur (Day of Atonement)'],
    correctAnswerIndex: 1,
    explanation: 'When the Day of Pentecost was fully come, they were all with one accord in one place, and they were all filled with the Holy Ghost.',
    scriptureReference: 'Acts 2:1-4',
    bookOsis: 'Acts',
    chapter: 2,
  },
  {
    id: 'acts-2',
    category: 'Acts & Early Church',
    difficulty: 'beginner',
    question: 'Who was the first Christian martyr recorded in the Book of Acts?',
    options: ['Stephen', 'James, brother of John', 'Philip', 'Barnabas'],
    correctAnswerIndex: 0,
    explanation: 'Stephen, a man full of faith and the Holy Spirit, was stoned while praying: "Lord Jesus, receive my spirit."',
    scriptureReference: 'Acts 7:59-60',
    bookOsis: 'Acts',
    chapter: 7,
  },
  {
    id: 'acts-3',
    category: 'Acts & Early Church',
    difficulty: 'intermediate',
    question: 'On the road to which city did Saul (later Paul) see a blinding light and hear the voice of the risen Christ?',
    options: ['Antioch', 'Rome', 'Damascus', 'Tarsus'],
    correctAnswerIndex: 2,
    explanation: 'As Saul journeyed toward Damascus to arrest disciples, suddenly a light from heaven shone around him and Jesus called to him.',
    scriptureReference: 'Acts 9:3-5',
    bookOsis: 'Acts',
    chapter: 9,
  },
  {
    id: 'acts-4',
    category: 'Acts & Early Church',
    difficulty: 'intermediate',
    question: 'What was the nickname given to Joses, which translates to "Son of Encouragement"?',
    options: ['Timothy', 'Barnabas', 'Silas', 'Apollos'],
    correctAnswerIndex: 1,
    explanation: 'Joseph, a Levite from Cyprus, was called Barnabas by the apostles, which means "son of encouragement."',
    scriptureReference: 'Acts 4:36',
    bookOsis: 'Acts',
    chapter: 4,
  },
  {
    id: 'acts-5',
    category: 'Acts & Early Church',
    difficulty: 'advanced',
    question: 'What Roman centurion in Caesarea was the first recorded Gentile convert to receive the Holy Spirit through Peter?',
    options: ['Julius', 'Cornelius', 'Claudius Lysias', 'Longinus'],
    correctAnswerIndex: 1,
    explanation: 'Cornelius was a devout, God-fearing centurion in Caesarea whose prayers and alms came up for a memorial before God.',
    scriptureReference: 'Acts 10:1-4',
    bookOsis: 'Acts',
    chapter: 10,
  },
  {
    id: 'acts-6',
    category: 'Acts & Early Church',
    difficulty: 'intermediate',
    question: 'At midnight in Philippi, Paul and Silas were praying and singing hymns in prison when what happened?',
    options: ['An angel appeared and poisoned the guards', 'A great earthquake shook the foundations and open all doors', 'The magistrates came and apologized', 'A flood washed away the cells'],
    correctAnswerIndex: 1,
    explanation: 'Suddenly there was a great earthquake, so that the foundations of the prison were shaken: and immediately all the doors were opened, and every one’s bands were loosed.',
    scriptureReference: 'Acts 16:25-26',
    bookOsis: 'Acts',
    chapter: 16,
  },

  // --- Epistles & Doctrine ---
  {
    id: 'epist-1',
    category: 'Epistles & Doctrine',
    difficulty: 'beginner',
    question: 'According to Galatians 5:22-23, what is the first fruit of the Spirit listed?',
    options: ['Joy', 'Peace', 'Love', 'Patience (Longsuffering)'],
    correctAnswerIndex: 2,
    explanation: 'The Apostle Paul writes: "But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith..."',
    scriptureReference: 'Galatians 5:22',
    bookOsis: 'Gal',
    chapter: 5,
  },
  {
    id: 'epist-2',
    category: 'Epistles & Doctrine',
    difficulty: 'beginner',
    question: 'What is the full Armor of God described in Ephesians 6 designed to help believers do?',
    options: ['Conquer earthly territories', 'Stand firm against the wiles and schemes of the devil', 'Earn salvation by deeds', 'Predict the exact date of the end'],
    correctAnswerIndex: 1,
    explanation: 'Paul exhorts: "Put on the whole armor of God, that ye may be able to stand against the wiles of the devil."',
    scriptureReference: 'Ephesians 6:11',
    bookOsis: 'Eph',
    chapter: 6,
  },
  {
    id: 'epist-3',
    category: 'Epistles & Doctrine',
    difficulty: 'intermediate',
    question: 'In 1 Corinthians 13, which three eternal virtues remain, and which is the greatest?',
    options: ['Faith, Hope, and Charity (Love); the greatest is Love', 'Power, Wisdom, and Faith; the greatest is Faith', 'Knowledge, Prophecy, and Truth; the greatest is Truth', 'Grace, Mercy, and Peace; the greatest is Grace'],
    correctAnswerIndex: 0,
    explanation: 'And now abideth faith, hope, charity, these three; but the greatest of these is charity (divine love).',
    scriptureReference: '1 Corinthians 13:13',
    bookOsis: '1Cor',
    chapter: 13,
  },
  {
    id: 'epist-4',
    category: 'Epistles & Doctrine',
    difficulty: 'intermediate',
    question: 'In Romans 8:28, all things work together for good to whom?',
    options: ['To all righteous people who never sin', 'To them that love God, who are the called according to His purpose', 'Only to the apostles and prophets', 'To everyone regardless of faith'],
    correctAnswerIndex: 1,
    explanation: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
    scriptureReference: 'Romans 8:28',
    bookOsis: 'Rom',
    chapter: 8,
  },
  {
    id: 'epist-5',
    category: 'Epistles & Doctrine',
    difficulty: 'advanced',
    question: 'Which Epistle declares: "Faith without works is dead, being alone"?',
    options: ['James', 'Hebrews', 'Romans', '1 Peter'],
    correctAnswerIndex: 0,
    explanation: 'James emphasizes practical living faith: "Even so faith, if it hath not works, is dead, being alone."',
    scriptureReference: 'James 2:17',
    bookOsis: 'Jas',
    chapter: 2,
  },

  // --- Wisdom, Poetry & Psalms ---
  {
    id: 'wisd-1',
    category: 'Wisdom, Poetry & Psalms',
    difficulty: 'beginner',
    question: 'What is the very first verse of Psalm 23?',
    options: [
      '"The earth is the Lord’s, and the fulness thereof."',
      '"The LORD is my shepherd; I shall not want."',
      '"Create in me a clean heart, O God."',
      '"Bless the Lord, O my soul, and forget not all his benefits."',
    ],
    correctAnswerIndex: 1,
    explanation: 'Psalm 23:1 is David’s timeless declaration: "The LORD is my shepherd; I shall not want."',
    scriptureReference: 'Psalm 23:1',
    bookOsis: 'Ps',
    chapter: 23,
  },
  {
    id: 'wisd-2',
    category: 'Wisdom, Poetry & Psalms',
    difficulty: 'beginner',
    question: 'According to Proverbs 1:7 and Psalm 111:10, what is the beginning of wisdom and knowledge?',
    options: ['Human philosophy and learning', 'The fear of the LORD', 'Accumulating silver and gold', 'Traveling to many lands'],
    correctAnswerIndex: 1,
    explanation: 'Proverbs 1:7 states: "The fear of the LORD is the beginning of knowledge: but fools despise wisdom and instruction."',
    scriptureReference: 'Proverbs 1:7',
    bookOsis: 'Prov',
    chapter: 1,
  },
  {
    id: 'wisd-3',
    category: 'Wisdom, Poetry & Psalms',
    difficulty: 'intermediate',
    question: 'What is the longest chapter in the entire Bible?',
    options: ['Genesis 1', 'Psalm 119', 'Isaiah 53', 'Revelation 22'],
    correctAnswerIndex: 1,
    explanation: 'Psalm 119 is an acrostic psalm celebrating God’s law, precepts, and word with 176 verses.',
    scriptureReference: 'Psalm 119:1-176',
    bookOsis: 'Ps',
    chapter: 119,
  },
  {
    id: 'wisd-4',
    category: 'Wisdom, Poetry & Psalms',
    difficulty: 'intermediate',
    question: 'In Proverbs 31, what kind of person’s price is described as "far above rubies"?',
    options: ['A wise judge', 'A virtuous woman / wife of noble character', 'A faithful king', 'A loyal priest'],
    correctAnswerIndex: 1,
    explanation: 'Proverbs 31:10 asks: "Who can find a virtuous woman? for her price is far above rubies."',
    scriptureReference: 'Proverbs 31:10',
    bookOsis: 'Prov',
    chapter: 31,
  },
  {
    id: 'wisd-5',
    category: 'Wisdom, Poetry & Psalms',
    difficulty: 'advanced',
    question: 'What is the shortest psalm (and chapter) in the Bible, containing only 2 verses?',
    options: ['Psalm 117', 'Psalm 100', 'Psalm 134', 'Psalm 23'],
    correctAnswerIndex: 0,
    explanation: 'Psalm 117 has only two verses calling all nations and people to praise the Lord for His steadfast love and enduring faithfulness.',
    scriptureReference: 'Psalm 117:1-2',
    bookOsis: 'Ps',
    chapter: 117,
  },

  // --- Prophets & Miracles ---
  {
    id: 'prop-1',
    category: 'Prophets & Miracles',
    difficulty: 'beginner',
    question: 'Which prophet was swallowed by a great fish after fleeing God’s call to preach in Nineveh?',
    options: ['Hosea', 'Jonah', 'Amos', 'Micah'],
    correctAnswerIndex: 1,
    explanation: 'Now the Lord had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights.',
    scriptureReference: 'Jonah 1:17',
    bookOsis: 'Jonah',
    chapter: 1,
  },
  {
    id: 'prop-2',
    category: 'Prophets & Miracles',
    difficulty: 'beginner',
    question: 'Who was taken up into heaven by a whirlwind in a chariot of fire?',
    options: ['Elijah', 'Elisha', 'Moses', 'Enoch'],
    correctAnswerIndex: 0,
    explanation: 'As Elijah and Elisha walked and talked, behold, there appeared a chariot of fire, and horses of fire, and Elijah went up by a whirlwind into heaven.',
    scriptureReference: '2 Kings 2:11',
    bookOsis: '2Kgs',
    chapter: 2,
  },
  {
    id: 'prop-3',
    category: 'Prophets & Miracles',
    difficulty: 'intermediate',
    question: 'Which prophet was thrown into the lions’ den for praying to the God of Israel against King Darius’s decree?',
    options: ['Jeremiah', 'Ezekiel', 'Daniel', 'Habakkuk'],
    correctAnswerIndex: 2,
    explanation: 'Daniel continued praying three times a day as before, and was cast into the lions’ den, where God shut the lions’ mouths.',
    scriptureReference: 'Daniel 6:10-22',
    bookOsis: 'Dan',
    chapter: 6,
  },
  {
    id: 'prop-4',
    category: 'Prophets & Miracles',
    difficulty: 'intermediate',
    question: 'What did the prophet Ezekiel see in a vision in the valley that God commanded him to prophesy to, causing them to come alive?',
    options: ['Dry bones coming together and receiving breath', 'Flocks of sheep in green pastures', 'An army of bronze statues', 'Seven pillars of stone'],
    correctAnswerIndex: 0,
    explanation: 'God set Ezekiel in the midst of a valley full of dry bones, and commanded him to prophesy to the wind until breath entered them and they stood up an exceeding great army.',
    scriptureReference: 'Ezekiel 37:1-10',
    bookOsis: 'Ezek',
    chapter: 37,
  },
  {
    id: 'prop-5',
    category: 'Prophets & Miracles',
    difficulty: 'advanced',
    question: 'What three Hebrew young men were cast into the burning fiery furnace in Babylon and saw a fourth figure like the Son of God walking with them?',
    options: ['Shadrach, Meshach, and Abednego', 'Shem, Ham, and Japheth', 'Eliphaz, Bildad, and Zophar', 'Jonathan, Ahimaaz, and Hushai'],
    correctAnswerIndex: 0,
    explanation: 'Nebuchadnezzar was astonished when Shadrach, Meshach, and Abednego walked unbound in the fire, saying the form of the fourth was like the Son of God.',
    scriptureReference: 'Daniel 3:24-25',
    bookOsis: 'Dan',
    chapter: 3,
  },
  {
    id: 'prop-6',
    category: 'Prophets & Miracles',
    difficulty: 'intermediate',
    question: 'What prophet challenged the 450 prophets of Baal on Mount Carmel to a contest of fire from heaven?',
    options: ['Isaiah', 'Elijah', 'Samuel', 'Jeremiah'],
    correctAnswerIndex: 1,
    explanation: 'Elijah prayed to the God of Abraham, Isaac, and Israel, and fire of the Lord fell and consumed the burnt sacrifice, the wood, the stones, and the dust.',
    scriptureReference: '1 Kings 18:36-38',
    bookOsis: '1Kgs',
    chapter: 18,
  },
];

/**
 * Deterministically generates a Daily 5-Question Challenge for any given day.
 * Everyone around the world gets the exact same daily questions on that calendar date!
 */
export function getDailyQuizQuestions(dateString: string): QuizQuestion[] {
  // Simple deterministic hash
  let hash = 0;
  for (let i = 0; i < dateString.length; i++) {
    hash = (hash << 5) - hash + dateString.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);

  const pool = [...BIBLE_QUIZ_QUESTIONS];
  const selected: QuizQuestion[] = [];
  const count = 5;

  for (let i = 0; i < count; i++) {
    const index = (positiveHash + i * 7) % pool.length;
    selected.push(pool[index]);
    pool.splice(index, 1);
  }

  return selected;
}

/**
 * Filter questions by Category and/or Difficulty, randomized.
 */
export function getRandomQuiz(
  category?: QuizCategory | 'All',
  difficulty?: QuizDifficulty | 'All',
  count = 10
): QuizQuestion[] {
  let filtered = [...BIBLE_QUIZ_QUESTIONS];

  if (category && category !== 'All') {
    filtered = filtered.filter((q) => q.category === category);
  }

  if (difficulty && difficulty !== 'All') {
    filtered = filtered.filter((q) => q.difficulty === difficulty);
  }

  // Shuffle
  const shuffled = filtered.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export interface QuizRank {
  title: string;
  badge: string;
  tier: 'crown' | 'gold' | 'silver' | 'bronze';
  message: string;
}

export function calculateQuizRank(score: number, total: number): QuizRank {
  const percentage = Math.round((score / total) * 100);

  if (percentage === 100) {
    return {
      title: 'Bible Scholar & General of Faith',
      badge: '👑 Master of the Word',
      tier: 'crown',
      message: 'Flawless victory! You know the Holy Scriptures with depth, precision, and passion.',
    };
  }
  if (percentage >= 80) {
    return {
      title: 'Diligent Disciple',
      badge: '⭐ Biblical Sage',
      tier: 'gold',
      message: 'Remarkable understanding! Your knowledge of the Word of God is inspiring.',
    };
  }
  if (percentage >= 60) {
    return {
      title: 'Faithful Student',
      badge: '🛡️ Armor of Truth',
      tier: 'silver',
      message: 'Well done! With steady reading and meditation, you are growing each day.',
    };
  }
  return {
    title: 'Seeker of Wisdom',
    badge: '🌱 Budding Faith',
    tier: 'bronze',
    message: 'Every question is a stepping stone. Review the scriptures and let God’s Word take deep root!',
  };
}
