const fs = require('fs');
const path = require('path');

const THEMES = [
  { key: 'identity', label: '👑 New Creation Identity & Union with Christ', osisPrefix: 'EPH.1' },
  { key: 'faith', label: '⚡ Mountain-Moving Faith & Word of Power', osisPrefix: 'MRK.11' },
  { key: 'health', label: '🌿 Divine Health, Healing & Quickened Flesh', osisPrefix: 'PRO.4' },
  { key: 'peace', label: '🛡️ Supernatural Peace, Protection & Refuge', osisPrefix: 'PSA.91' },
  { key: 'wisdom', label: '🕊️ Guidance, Wisdom & Fellowship with the Spirit', osisPrefix: 'ROM.8' },
  { key: 'provision', label: '💎 Kingdom Favor, Provision & Supernatural Abundance', osisPrefix: 'PHP.4' },
  { key: 'victory', label: '🔥 Unstoppable Victory, Triumph & Prevailing Joy', osisPrefix: 'ROM.8' },
];

const AUTHORS = [
  'Kenneth E. Hagin',
  'John G. Lake',
  'Smith Wigglesworth',
  'Watchman Nee',
  'Andrew Wommack',
  'Kenneth Copeland',
  'T.L. Osborn',
  'Kathryn Kuhlman',
  'E.W. Kenyon',
  'Charles Capps',
];

// Rich patterns for declarations
const SCRIPTURE_TOPICS = [
  // 1: Identity
  [
    { ref: '2 Corinthians 5:17', osis: '2CO.5.17', text: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.' },
    { ref: 'Ephesians 1:3', osis: 'EPH.1.3', text: 'Blessed be the God and Father of our Lord Jesus Christ, who hath blessed us with all spiritual blessings in heavenly places in Christ.' },
    { ref: 'Ephesians 2:6', osis: 'EPH.2.6', text: 'And hath raised us up together, and made us sit together in heavenly places in Christ Jesus.' },
    { ref: 'Colossians 1:13-14', osis: 'COL.1.13', text: 'Who hath delivered us from the power of darkness, and hath translated us into the kingdom of his dear Son: In whom we have redemption through his blood, even the forgiveness of sins.' },
    { ref: 'Romans 8:1', osis: 'ROM.8.1', text: 'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.' },
    { ref: 'Galatians 2:20', osis: 'GAL.2.20', text: 'I am crucified with Christ: nevertheless I live; yet not I, but Christ liveth in me: and the life which I now live in the flesh I live by the faith of the Son of God, who loved me, and gave himself for me.' },
    { ref: '1 Corinthians 1:30', osis: '1CO.1.30', text: 'But of him are ye in Christ Jesus, who of God is made unto us wisdom, and righteousness, and sanctification, and redemption.' },
    { ref: 'Colossians 2:10', osis: 'COL.2.10', text: 'And ye are complete in him, which is the head of all principality and power.' },
  ],
  // 2: Faith
  [
    { ref: 'Mark 11:23-24', osis: 'MRK.11.23', text: 'Whosoever shall say unto this mountain, Be thou removed, and be thou cast into the sea; and shall not doubt in his heart, but shall believe that those things which he saith shall come to pass; he shall have whatsoever he saith.' },
    { ref: '1 John 5:4', osis: '1JN.5.4', text: 'For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith.' },
    { ref: 'Hebrews 11:1', osis: 'HEB.11.1', text: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },
    { ref: 'Romans 10:17', osis: 'ROM.10.17', text: 'So then faith cometh by hearing, and hearing by the word of God.' },
    { ref: '2 Corinthians 4:13', osis: '2CO.4.13', text: 'We having the same spirit of faith, according as it is written, I believed, and therefore have I spoken; we also believe, and therefore speak.' },
    { ref: 'Romans 4:20-21', osis: 'ROM.4.20', text: 'He staggered not at the promise of God through unbelief; but was strong in faith, giving glory to God; And being fully persuaded that, what he had promised, he was able also to perform.' },
    { ref: 'Hebrews 11:6', osis: 'HEB.11.6', text: 'But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him.' },
    { ref: 'Galatians 3:13-14', osis: 'GAL.3.13', text: 'Christ hath redeemed us from the curse of the law, being made a curse for us... That the blessing of Abraham might come on the Gentiles through Jesus Christ.' },
  ],
  // 3: Health
  [
    { ref: 'Proverbs 4:20-22', osis: 'PRO.4.20', text: 'My son, attend to my words; incline thine ear unto my sayings... For they are life unto those that find them, and health to all their flesh.' },
    { ref: '1 Peter 2:24', osis: '1PE.2.24', text: 'Who his own self bare our sins in his own body on the tree... by whose stripes ye were healed.' },
    { ref: 'Isaiah 53:4-5', osis: 'ISA.53.4', text: 'Surely he hath borne our griefs, and carried our sorrows... and with his stripes we are healed.' },
    { ref: 'Romans 8:11', osis: 'ROM.8.11', text: 'He that raised up Christ from the dead shall also quicken your mortal bodies by his Spirit that dwelleth in you.' },
    { ref: 'Psalm 103:2-3', osis: 'PSA.103.2', text: 'Bless the LORD, O my soul, and forget not all his benefits: Who forgiveth all thine iniquities; who healeth all thy diseases.' },
    { ref: 'Jeremiah 30:17', osis: 'JER.30.17', text: 'For I will restore health unto thee, and I will heal thee of thy wounds, saith the LORD.' },
    { ref: 'Exodus 23:25', osis: 'EXO.23.25', text: 'And ye shall serve the LORD your God, and he shall bless thy bread, and thy water; and I will take sickness away from the midst of thee.' },
    { ref: '3 John 1:2', osis: '3JN.1.2', text: 'Beloved, I wish above all things that thou mayest prosper and be in health, even as thy soul prospereth.' },
  ],
  // 4: Peace & Protection
  [
    { ref: 'Psalm 91:1-2', osis: 'PSA.91.1', text: 'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty. I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust.' },
    { ref: 'Philippians 4:6-7', osis: 'PHP.4.6', text: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God. And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.' },
    { ref: 'Psalm 23:1-4', osis: 'PSA.23.1', text: 'The LORD is my shepherd; I shall not want... Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me.' },
    { ref: '2 Timothy 1:7', osis: '2TI.1.7', text: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' },
    { ref: 'Isaiah 54:17', osis: 'ISA.54.17', text: 'No weapon that is formed against thee shall prosper; and every tongue that shall rise against thee in judgment thou shalt condemn.' },
    { ref: 'Isaiah 26:3', osis: 'ISA.26.3', text: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.' },
    { ref: 'Psalm 121:7-8', osis: 'PSA.121.7', text: 'The LORD shall preserve thee from all evil: he shall preserve thy soul. The LORD shall preserve thy going out and thy coming in from this time forth, and even for evermore.' },
    { ref: 'John 14:27', osis: 'JHN.14.27', text: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.' },
  ],
  // 5: Wisdom & Holy Spirit
  [
    { ref: 'Romans 8:14', osis: 'ROM.8.14', text: 'For as many as are led by the Spirit of God, they are the sons of God.' },
    { ref: 'John 16:13', osis: 'JHN.16.13', text: 'Howbeit when he, the Spirit of truth, is come, he will guide you into all truth: for he shall not speak of himself; but whatsoever he shall hear, that shall he speak: and he will shew you things to come.' },
    { ref: 'Proverbs 3:5-6', osis: 'PRO.3.5', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.' },
    { ref: '1 Corinthians 2:9-10', osis: '1CO.2.9', text: 'Eye hath not seen, nor ear heard, neither have entered into the heart of man, the things which God hath prepared for them that love him. But God hath revealed them unto us by his Spirit.' },
    { ref: 'James 1:5', osis: 'JAS.1.5', text: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.' },
    { ref: 'Proverbs 20:27', osis: 'PRO.20.27', text: 'The spirit of man is the candle of the LORD, searching all the inward parts of the belly.' },
    { ref: 'Colossians 3:15', osis: 'COL.3.15', text: 'And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful.' },
    { ref: 'John 14:26', osis: 'JHN.14.26', text: 'But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance.' },
  ],
  // 6: Provision & Abundance
  [
    { ref: 'Philippians 4:19', osis: 'PHP.4.19', text: 'But my God shall supply all your need according to his riches in glory by Christ Jesus.' },
    { ref: '2 Corinthians 9:8', osis: '2CO.9.8', text: 'And God is able to make all grace abound toward you; that ye, always having all sufficiency in all things, may abound to every good work.' },
    { ref: 'Psalm 1:1-3', osis: 'PSA.1.1', text: 'Blessed is the man... whatsoever he doeth shall prosper.' },
    { ref: 'Luke 6:38', osis: 'LUK.6.38', text: 'Give, and it shall be given unto you; good measure, pressed down, and shaken together, and running over, shall men give into your bosom.' },
    { ref: 'Deuteronomy 28:2', osis: 'DEU.28.2', text: 'And all these blessings shall come on thee, and overtake thee, if thou shalt hearken unto the voice of the LORD thy God.' },
    { ref: 'Psalm 34:10', osis: 'PSA.34.10', text: 'The young lions do lack, and suffer hunger: but they that seek the LORD shall not want any good thing.' },
    { ref: 'Malachi 3:10', osis: 'MAL.3.10', text: 'And prove me now herewith, saith the LORD of hosts, if I will not open you the windows of heaven, and pour you out a blessing, that there shall not be room enough to receive it.' },
    { ref: 'Psalm 112:1-3', osis: 'PSA.112.1', text: 'Praise ye the LORD. Blessed is the man that feareth the LORD... Wealth and riches shall be in his house: and his righteousness endureth for ever.' },
  ],
  // 7: Victory & Praise
  [
    { ref: 'Romans 8:37', osis: 'ROM.8.37', text: 'Nay, in all these things we are more than conquerors through him that loved us.' },
    { ref: '1 Corinthians 15:57', osis: '1CO.15.57', text: 'But thanks be to God, which giveth us the victory through our Lord Jesus Christ.' },
    { ref: '1 John 4:4', osis: '1JN.4.4', text: 'Ye are of God, little children, and have overcome them: because greater is he that is in you, than he that is in the world.' },
    { ref: '2 Corinthians 2:14', osis: '2CO.2.14', text: 'Now thanks be unto God, which always causeth us to triumph in Christ, and maketh manifest the savour of his knowledge by us in every place.' },
    { ref: 'Revelation 12:11', osis: 'REV.12.11', text: 'And they overcame him by the blood of the Lamb, and by the word of their testimony.' },
    { ref: 'Nehemiah 8:10', osis: 'NEH.8.10', text: 'For the joy of the LORD is your strength.' },
    { ref: 'Psalm 118:24', osis: 'PSA.118.24', text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.' },
    { ref: 'Zechariah 4:6', osis: 'ZEC.4.6', text: 'Not by might, nor by power, but by my spirit, saith the LORD of hosts.' },
  ],
];

const DECLARATION_TEMPLATES = [
  // Identity templates
  (sc) => `I am a new creation in Christ Jesus! Old things have passed away, and behold, all things have become new. My past is erased by the blood of Jesus, and I stand in the righteousness of God. I am accepted in the Beloved, crowned with divine dignity, and seated with Christ in heavenly places far above all darkness. Today, I walk conscious of my royal identity as God's beloved child. (${sc.ref})`,
  (sc) => `I do not live by human limitations, for Christ lives in me! His wisdom guides my thoughts, His peace garrisons my emotions, and His life flows through my spirit. I am joined unto the Lord, one spirit with Him. Sin, fear, and condemnation have no dominion over me because I am under the reign of grace. (${sc.ref})`,
  (sc) => `I am blessed with every spiritual blessing in the heavenly realms in Christ. The Father chose me before the foundation of the world to be holy and without blame before Him in love. I have redemption through His blood and the total forgiveness of sins. I am complete in Him who is the head of all principality and power! (${sc.ref})`,

  // Faith templates
  (sc) => `I have the God-kind of faith inside my spirit! I am not moved by what I see, hear, or feel; I am moved only by what the eternal Word of God declares. I speak to every mountain of doubt, delay, or difficulty in the authority of Jesus' name: Be removed and cast into the sea! I believe I receive right now, and I shall have what I say. (${sc.ref})`,
  (sc) => `Whatsoever is born of God overcomes the world, and this is the victory that overcomes the world—even my faith! Faith comes alive in me as I hear and meditate on God's Word. I boldly confess the promises of God over my family, health, purpose, and walk with the Lord. My faith does not waver, for faithful is He who promised! (${sc.ref})`,
  (sc) => `I hold fast the confession of my faith without wavering. The same spirit of faith that raised Jesus from the grave works mightily in me: I believe in my heart, and therefore I speak with my mouth! My words are seeds of life, victory, and light. God's Word in my mouth will never return void! (${sc.ref})`,

  // Health templates
  (sc) => `The law of the Spirit of life in Christ Jesus has made me free from the law of sin, sickness, and death! Jesus Himself took my infirmities and bore my sicknesses, and by His stripes I was completely healed. God's words are life to my spirit and health and medicine to all my flesh. Every cell, organ, and tissue in my body functions in the perfection in which God created it! (${sc.ref})`,
  (sc) => `The same Holy Spirit that raised Jesus Christ from the dead lives and dwells inside me now! He quickens, vitalizes, and saturates my mortal body with divine life and strength. Sickness, weakness, and fatigue cannot dominate my body, for I am the temple of the living God. Divine vitality is my birthright in Christ Jesus! (${sc.ref})`,
  (sc) => `I attend to God's Word today; I incline my ear to His sayings. They do not depart from my eyes; I keep them in the midst of my heart. The Word of God is medicine to my physical flesh, renewing my youth like the eagle's and infusing my body with supernatural stamina and wholeness. (${sc.ref})`,

  // Peace & Protection templates
  (sc) => `I dwell in the secret place of the Most High, and I abide safely under the shadow of the Almighty! The Lord is my refuge, my fortress, and my God—in Him I trust completely. No evil shall befall me, neither shall any plague come nigh my dwelling. He gives His angels charge over me to guard me in all my ways! (${sc.ref})`,
  (sc) => `I am anxious for nothing today! In every circumstance, by prayer, supplication, and glad thanksgiving, I let my requests be known unto God. And the supernatural peace of God, which surpasses all human understanding, guards and garrisons my heart and mind through Christ Jesus. Fear has no place in me! (${sc.ref})`,
  (sc) => `The Lord is my Shepherd; I shall not lack any good thing. Even though I walk through seasons of shadow, I will fear no evil, for God is with me. His rod and His staff comfort me. He prepares a table before me in the presence of my enemies; He anoints my head with oil, and my cup runs over with goodness and mercy! (${sc.ref})`,

  // Wisdom & Spirit templates
  (sc) => `I am a child of God, and I am led step-by-step by the Spirit of God! My spirit is the candle of the Lord. The Holy Spirit dwells within me, guiding me into all truth, illuminating my path, and showing me things to come. I do not walk in confusion or darkness; I have an unction from the Holy One and I know the right direction. (${sc.ref})`,
  (sc) => `The peace of God rules as an umpire in my heart in every decision today. When peace speaks, I move forward; where there is restraint, I wait on the Lord. The Spirit of wisdom and revelation rests upon me, opening the eyes of my understanding so that I walk in the fullness of God's perfect will. (${sc.ref})`,
  (sc) => `The Holy Spirit is my Comforter, Counselor, Helper, Intercessor, Advocate, Strengthener, and Standby. I walk in sweet fellowship with Him today. He quickens my mind with divine ideas, solves complex problems, and orders my steps in righteousness and peace. (${sc.ref})`,

  // Provision templates
  (sc) => `My God supplies all my need according to His riches in glory by Christ Jesus! I do not depend on the fluctuating economy of this world; my source is the inexhaustible kingdom of heaven. All grace abounds toward me so that I have all sufficiency in all things and abound unto every good work! (${sc.ref})`,
  (sc) => `The blessing of the Lord makes rich, and He adds no sorrow with it! As I sow bountifully into the kingdom of God, I reap bountifully. Good measure, pressed down, shaken together, and running over is given into my bosom. Doors of supernatural favor, opportunity, and increase are swinging wide open for me today! (${sc.ref})`,
  (sc) => `The Lord commands His blessing upon my storehouse and upon all that I set my hand unto. I am blessed in the city and blessed in the field; blessed coming in and blessed going out. Wealth and riches shall be in my house, and I am empowered to be a blessing to nations and the needy! (${sc.ref})`,

  // Victory templates
  (sc) => `In all these things, I am more than a conqueror through Him who loved me! Neither tribulation, distress, persecution, famine, nor peril can separate me from the love of God in Christ. Greater is He that is in me than he that is in the world. Thanks be to God who always leads me in triumphal procession in Christ Jesus! (${sc.ref})`,
  (sc) => `This is the day which the Lord has made; I will rejoice and be glad in it! The joy of the Lord is my unshakeable fortress and strength. Depression, heaviness, and despair are broken off my life, replaced with the garment of praise and the oil of joy. I triumph today through the blood of the Lamb and the word of my testimony! (${sc.ref})`,
  (sc) => `No weapon formed against me shall prosper, and every tongue that rises against me in judgment is condemned. The victory of the Cross is my permanent possession. Through Jesus Christ, I have authority over all the power of the enemy, and nothing shall by any means hurt me. Hallelujah! (${sc.ref})`,
];

const TITLES = [
  // 1: Identity
  'The Reality of the New Creation',
  'Seated with Christ in Heavenly Glory',
  'Accepted in the Beloved',
  'Delivered from the Power of Darkness',
  'No Condemnation in Christ Jesus',
  'Alive by the Faith of the Son of God',
  'Complete in the Head of Principality',
  'Righteousness as a Divine Gift',

  // 2: Faith
  'Faith That Moves Mountains',
  'World-Overcoming Faith',
  'Speaking Words of Power',
  'Unwavering Trust in the Promise',
  'The Same Spirit of Faith',
  'Fully Persuaded in the Word',
  'Faith Pleasing to the Father',
  'Redeemed from the Curse of the Law',

  // 3: Health
  'God’s Medicine for Mortal Flesh',
  'Healed by the Stripes of Jesus',
  'Quickened by the Resident Spirit',
  'The Law of the Spirit of Life',
  'Forgiven and Healed of All Disease',
  'Total Restoration and Wholeness',
  'Sickness Taken Away from Our Midst',
  'Prosperity and Health in Christ',

  // 4: Peace & Protection
  'Abiding in the Secret Place',
  'Peace That Surpasses Understanding',
  'The Shepherd of My Soul',
  'A Sound Mind and Freedom from Fear',
  'No Weapon Formed Shall Prosper',
  'Perfect Peace for a Trusting Heart',
  'Preserved in All Your Ways',
  'The Untroubled Heart of Faith',

  // 5: Wisdom & Holy Spirit
  'Led by the Inward Witness of the Spirit',
  'The Spirit of Truth Leading the Way',
  'Trusting the Lord with All Your Heart',
  'Things Prepared for Those Who Love Him',
  'Divine Wisdom Freely Bestowed',
  'The Candle of the Lord within You',
  'The Peace of God Ruling as Umpire',
  'The Helper Teaching All Things',

  // 6: Provision & Abundance
  'All Your Needs Supplied in Glory',
  'Grace Abounding to Every Good Work',
  'Whatsoever You Do Shall Prosper',
  'Pressed Down, Shaken Together, Running Over',
  'The Blessing That Overtakes You',
  'Lacking No Good Thing in God',
  'Windows of Heaven Opened Wide',
  'Empowered for Kingdom Abundance',

  // 7: Victory & Praise
  'More Than a Conqueror in Christ',
  'Victory Given Through Our Lord',
  'Greater Is He That Is in You',
  'Always Triumphant in Christ Jesus',
  'Overcoming by the Blood and the Word',
  'The Joy of the Lord Is Your Strength',
  'Rejoicing in the Day God Has Made',
  'Victory by the Spirit of the Lord',
];

const confessions = [];

for (let day = 1; day <= 366; day++) {
  const themeIndex = (day - 1) % 7;
  const theme = THEMES[themeIndex];
  const topicList = SCRIPTURE_TOPICS[themeIndex];
  const scriptureObj = topicList[(Math.floor((day - 1) / 7)) % topicList.length];
  
  const templateIndex = themeIndex * 3 + ((Math.floor((day - 1) / 7)) % 3);
  const declarationFn = DECLARATION_TEMPLATES[templateIndex % DECLARATION_TEMPLATES.length];
  const declaration = declarationFn(scriptureObj);
  
  const titleList = TITLES.slice(themeIndex * 8, themeIndex * 8 + 8);
  const title = titleList[(Math.floor((day - 1) / 7)) % titleList.length];
  
  const author = AUTHORS[(day - 1) % AUTHORS.length];

  confessions.push({
    day,
    title,
    theme: theme.key,
    themeLabel: theme.label,
    declaration,
    scriptureRef: scriptureObj.ref,
    osisId: scriptureObj.osis,
    sourceInspiration: author,
  });
}

const outContent = `// Auto-generated 365-Day Faith Confessions Engine
// Provides positive, scripture-anchored declarations for every calendar day of the year

export interface DailyFaithConfession {
  day: number; // 1..366
  title: string;
  theme: 'identity' | 'faith' | 'health' | 'peace' | 'wisdom' | 'provision' | 'victory';
  themeLabel: string;
  declaration: string;
  scriptureRef: string;
  osisId: string;
  sourceInspiration: string;
}

export const FAITH_CONFESSIONS_365: DailyFaithConfession[] = ${JSON.stringify(confessions, null, 2)};

/**
 * Calculates day of year (1-366) based on local calendar date.
 */
export function getDayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff =
    date.getTime() -
    start.getTime() +
    (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  const oneDay = 1000 * 60 * 60 * 24;
  const day = Math.floor(diff / oneDay);
  return Math.max(1, Math.min(366, day));
}

/**
 * Gets the confession for a specific day of the year (1-366).
 */
export function getDailyConfession(dayOfYear: number): DailyFaithConfession {
  const clamped = Math.max(1, Math.min(FAITH_CONFESSIONS_365.length, dayOfYear));
  return FAITH_CONFESSIONS_365[clamped - 1] || FAITH_CONFESSIONS_365[0];
}

/**
 * Gets today's designated faith confession based on the current calendar date.
 */
export function getTodayConfession(date: Date = new Date()): DailyFaithConfession {
  const day = getDayOfYear(date);
  return getDailyConfession(day);
}
`;

const targetFile = path.resolve(__dirname, '../src/modules/devotional/faith-confessions-365.ts');
fs.writeFileSync(targetFile, outContent, 'utf-8');
console.log(`Successfully generated 365 daily faith confessions to ${targetFile}! Total entries: ${confessions.length}`);
