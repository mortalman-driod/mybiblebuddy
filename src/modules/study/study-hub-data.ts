import type { BookCategory } from '@/db/schema';

export interface GrowthTrack {
  id: string;
  title: string;
  category: BookCategory;
  durationDays: number;
  subtitle: string;
  featuredAuthors: string[];
  days: Array<{
    day: number;
    title: string;
    scriptureOsis: string;
    scriptureRef: string;
    bookId: string;
    bookTitle: string;
    confession: string;
    actionStep: string;
  }>;
}

export const GROWTH_TRACKS: GrowthTrack[] = [
  {
    id: 'track-force-of-faith',
    title: '7-Day Mountain-Moving Faith & Patience',
    category: 'faith',
    durationDays: 7,
    subtitle: 'Master the spiritual laws of faith, grace, and patience',
    featuredAuthors: ['Kenneth Copeland', 'Kenneth E. Hagin', 'Andrew Wommack', 'Smith Wigglesworth'],
    days: [
      {
        day: 1,
        title: 'The Forces of the Recreated Human Spirit',
        scriptureOsis: 'GAL.5.16',
        scriptureRef: 'Galatians 5:16-25',
        bookId: 'seed-force-of-faith-copeland',
        bookTitle: 'The Force of Faith',
        confession: 'I am a spirit, I have a soul, and I live in a body. My recreated spirit is trained by the Word of God and rules over my mind and body in peace.',
        actionStep: 'Read Chapter 1 of The Force of Faith and meditate on Galatians 5:16.',
      },
      {
        day: 2,
        title: 'World-Overcoming Faith Is Inside You Now',
        scriptureOsis: '1JN.5.4',
        scriptureRef: '1 John 5:1-5',
        bookId: 'seed-force-of-faith-copeland',
        bookTitle: 'The Force of Faith',
        confession: 'God has dealt to me the measure of His own faith. I never say I lack faith—for whatsoever is born of God overcomes the world!',
        actionStep: 'Speak 1 John 5:4 aloud three times before starting your day.',
      },
      {
        day: 3,
        title: 'Faith-Filled Words & The Law of Life',
        scriptureOsis: 'MRK.11.23',
        scriptureRef: 'Mark 11:22-24',
        bookId: 'seed-force-of-faith-copeland',
        bookTitle: 'The Force of Faith',
        confession: 'I believe in my heart and speak with my mouth the promises of God. My words align with the law of the Spirit of life in Christ Jesus.',
        actionStep: 'Replace every expression of worry today with a specific promise from Scripture.',
      },
      {
        day: 4,
        title: 'Faith and Patience: The Power Twins',
        scriptureOsis: 'HEB.11.1',
        scriptureRef: 'Hebrews 11:1 & James 1:2-4',
        bookId: 'seed-force-of-faith-copeland',
        bookTitle: 'The Force of Faith',
        confession: 'I am not moved by what I see or feel. I am moved only by what I believe in God’s Word. Patience undergirds my faith until the full manifestation arrives!',
        actionStep: 'Listen to Chapter 2 of The Force of Faith using My Bible Buddy’s TTS player.',
      },
      {
        day: 5,
        title: 'Living in the Balance of Grace and Faith',
        scriptureOsis: 'ROM.8.2',
        scriptureRef: 'Ephesians 2:8 & Romans 5:2',
        bookId: 'seed-balance-grace-faith-wommack',
        bookTitle: 'Living in the Balance of Grace and Faith',
        confession: 'Grace is God’s finished provision in Christ; faith is my joyful reception of what He has already done.',
        actionStep: 'Journal one area where you have been striving in your own strength and rest in God’s grace.',
      },
      {
        day: 6,
        title: 'Seated With Christ in Heavenly Places',
        scriptureOsis: 'GAL.5.1',
        scriptureRef: 'Ephesians 1:3 & 2:6',
        bookId: 'seed-sit-walk-stand-nee',
        bookTitle: 'Sit, Walk, Stand',
        confession: 'My walk with God begins with a finished DONE. I am seated with Christ in heavenly places.',
        actionStep: 'Read Chapter 1 of Sit, Walk, Stand and write a reflection note.',
      },
      {
        day: 7,
        title: 'Boldness Like the Generals of Faith',
        scriptureOsis: 'HEB.11.6',
        scriptureRef: 'Hebrews 11:6',
        bookId: 'seed-gods-generals-liardon',
        bookTitle: "God's Generals",
        confession: 'God is the rewarder of those who diligently seek Him. The victory is mine now through Jesus Christ!',
        actionStep: 'Review your highlights from the week and set your daily My Bible Buddy alarm for next week.',
      },
    ],
  },
  {
    id: 'track-school-of-the-spirit',
    title: '7-Day School of the Spirit & Divine Direction',
    category: 'holy-spirit',
    durationDays: 7,
    subtitle: 'Cultivate fellowship with the Holy Spirit and hear God’s voice clearly',
    featuredAuthors: ['Kenneth E. Hagin', 'Benny Hinn', 'Watchman Nee', 'Reinhard Bonnke'],
    days: [
      {
        day: 1,
        title: 'Personal Fellowship With the Holy Spirit',
        scriptureOsis: 'JHN.3.8',
        scriptureRef: '2 Corinthians 13:14 & John 14:16',
        bookId: 'seed-good-morning-holy-spirit-hinn',
        bookTitle: 'Good Morning, Holy Spirit',
        confession: 'The Holy Spirit is my Comforter, Teacher, Helper, and Senior Partner. I welcome His fellowship today.',
        actionStep: 'Spend 10 minutes in the Meditation screen with the Sanctuary Warm Pad and John 14.',
      },
      {
        day: 2,
        title: 'The Lamp of the Lord: Your Recreated Spirit',
        scriptureOsis: 'ROM.8.14',
        scriptureRef: 'Romans 8:14-16 & Proverbs 20:27',
        bookId: 'seed-led-by-spirit-hagin',
        bookTitle: 'How You Can Be Led By The Spirit of God',
        confession: 'Because I am a child of God, I am led by the Spirit of God. My spirit is the lamp of the Lord.',
        actionStep: 'Read Chapter 1 of How You Can Be Led By The Spirit of God.',
      },
      {
        day: 3,
        title: 'Recognizing the Inward Witness of Peace',
        scriptureOsis: 'ROM.8.6',
        scriptureRef: 'Colossians 3:15 & Romans 8:6',
        bookId: 'seed-led-by-spirit-hagin',
        bookTitle: 'How You Can Be Led By The Spirit of God',
        confession: 'The peace of God rules as an umpire in my heart. I follow the inward witness of the Spirit in every decision.',
        actionStep: 'Read Chapter 2 of How You Can Be Led By The Spirit of God.',
      },
    ],
  },
  {
    id: 'track-healing-school',
    title: '7-Day Scriptural Healing & Wholeness School',
    category: 'healing',
    durationDays: 7,
    subtitle: 'Feed on God’s healing medicine in Proverbs 4:20-22 and Romans 8:2',
    featuredAuthors: ['John G. Lake', 'Kenneth E. Hagin', 'T.L. Osborn', 'Oral Roberts'],
    days: [
      {
        day: 1,
        title: 'God’s Words Are Medicine to All Your Flesh',
        scriptureOsis: 'PRO.4.20',
        scriptureRef: 'Proverbs 4:20-23',
        bookId: 'seed-divine-healing-lake',
        bookTitle: 'Divine Healing & Dominion',
        confession: 'God’s Words are spirit and life to me; they are health and medicine to all my flesh!',
        actionStep: 'Read Proverbs 4:20-23 in Parallel View (KJV + WEB/BSB) and listen to Divine Healing.',
      },
      {
        day: 2,
        title: 'The Law of the Spirit of Life in Christ Jesus',
        scriptureOsis: 'ROM.8.11',
        scriptureRef: 'Romans 8:2 & 8:11',
        bookId: 'seed-divine-healing-lake',
        bookTitle: 'Divine Healing & Dominion',
        confession: 'The same Spirit that raised Jesus from the dead dwells in me and quickens my mortal body!',
        actionStep: 'Meditate on Romans 8:11 and record a personal thanksgiving note.',
      },
    ],
  },
];

export interface FaithConfessionCard {
  id: string;
  category: BookCategory;
  title: string;
  declaration: string;
  scriptureRef: string;
  osisId: string;
  sourceBook: string;
  sourceAuthor: string;
}

export const DAILY_CONFESSIONS: FaithConfessionCard[] = [
  {
    id: 'conf-1',
    category: 'faith',
    title: 'Confession of World-Overcoming Faith',
    declaration:
      'I am not moved by what I see or by what I feel. I am moved only by what I believe in the Word of God. For whatsoever is born of God overcomes the world, and this is the victory that overcomes the world—even my faith! The victory is mine; I have it now!',
    scriptureRef: '1 John 5:4 & Mark 11:23',
    osisId: '1JN.5.4',
    sourceBook: 'The Force of Faith',
    sourceAuthor: 'Kenneth Copeland',
  },
  {
    id: 'conf-2',
    category: 'healing',
    title: 'Confession of Divine Health & Life',
    declaration:
      'The law of the Spirit of life in Christ Jesus has made me free from the law of sin, sickness, and death. Himself took my infirmities and bare my sicknesses, and by the stripes of Jesus I was healed. God’s Word is life to my spirit and health to all my flesh!',
    scriptureRef: 'Romans 8:2, 1 Peter 2:24 & Proverbs 4:22',
    osisId: 'PRO.4.20',
    sourceBook: 'Divine Healing & The Key to Scriptural Healing',
    sourceAuthor: 'John G. Lake & Kenneth E. Hagin',
  },
  {
    id: 'conf-3',
    category: 'holy-spirit',
    title: 'Confession of Spiritual Guidance',
    declaration:
      'I am a child of God; therefore I am led by the Spirit of God. My spirit is the lamp of the Lord. The Holy Spirit dwells within me, teaches me all things, guides me into all truth, and rules my heart with His unmistakable peace.',
    scriptureRef: 'Romans 8:14 & John 16:13',
    osisId: 'ROM.8.14',
    sourceBook: 'How You Can Be Led By The Spirit of God',
    sourceAuthor: 'Kenneth E. Hagin',
  },
  {
    id: 'conf-4',
    category: 'bible-commentary',
    title: 'Confession of Our Position in Christ',
    declaration:
      'I am blessed with all spiritual blessings in heavenly places in Christ. I have been raised up together with Him and seated in heavenly places. I rest in His finished work, walk worthy of my calling, and stand in the victory of the Lord.',
    scriptureRef: 'Ephesians 1:3, 2:6 & 6:10',
    osisId: 'GAL.5.1',
    sourceBook: 'Sit, Walk, Stand',
    sourceAuthor: 'Watchman Nee',
  },
  {
    id: 'conf-5',
    category: 'character-emotions',
    title: 'Confession of a Spirit-Controlled Temperament',
    declaration:
      'I walk in the Spirit and do not fulfill the lusts of the flesh. The fruit of the Spirit—love, joy, peace, patience, gentleness, goodness, faith, meekness, and self-control—governs my speech, my thoughts, and my emotions today.',
    scriptureRef: 'Galatians 5:16, 22-23',
    osisId: 'GAL.5.16',
    sourceBook: 'Managing Your Emotions & Spirit-Controlled Temperament',
    sourceAuthor: 'Joyce Meyer & Tim LaHaye',
  },
];

export interface GeneralProfile {
  id: string;
  name: string;
  era: string;
  title: string;
  region: string;
  keyScripture: string;
  osisId: string;
  summary: string;
  keyLesson: string;
  relatedBooksInWorkspace: string[];
  linkedSeedBookId: string;
}

export const GODS_GENERALS_PROFILES: GeneralProfile[] = [
  {
    id: 'gen-wigglesworth',
    name: 'Smith Wigglesworth',
    era: '1859 – 1947',
    title: 'The Apostle of Faith',
    region: 'Bradford, England & Global',
    keyScripture: 'Hebrews 11:6 & Mark 11:23',
    osisId: 'HEB.11.6',
    summary:
      'Formerly a humble English plumber who learned to read through the Bible with his wife Polly, Wigglesworth carried an unshakeable audacity of faith that saw the dead raised and thousands healed across continents.',
    keyLesson:
      'Great faith is not the product of human eloquence, but of feeding continuously on the Word of God and acting immediately on what God says.',
    relatedBooksInWorkspace: [
      'Smith Wigglesworth - Ever Increasing Faith',
      'Smith Wigglesworth - Faith That Prevails',
      'Smith Wigglesworth - The Apostles of Faith',
      "God's Generals: Smith Wigglesworth (Roberts Liardon)",
    ],
    linkedSeedBookId: 'seed-gods-generals-liardon',
  },
  {
    id: 'gen-lake',
    name: 'John G. Lake',
    era: '1870 – 1935',
    title: 'Apostle of Dominion & Healing Rooms',
    region: 'South Africa & Spokane, WA (USA)',
    keyScripture: 'Romans 8:2',
    osisId: 'ROM.8.2',
    summary:
      'Missionary to South Africa and founder of the Spokane Healing Rooms (1915–1920), where over 100,000 documented healings took place through the teaching of believers’ union with Christ.',
    keyLesson:
      'Christianity is the divine nature of God imparted to the human spirit—operating by the law of the Spirit of life in Christ Jesus.',
    relatedBooksInWorkspace: [
      'Divine Healing - John G. Lake',
      'John G. Lake On Healing',
      'Your Power In The Holy Spirit - John G. Lake',
      'The Baptism in the Holy Ghost - John G. Lake',
      'The Holy Ghost Made Manifest - John G. Lake',
    ],
    linkedSeedBookId: 'seed-divine-healing-lake',
  },
  {
    id: 'gen-evan-roberts',
    name: 'Evan Roberts',
    era: '1878 – 1951',
    title: 'Catalyst of the 1904–1905 Welsh Revival',
    region: 'Wales, United Kingdom',
    keyScripture: 'Acts 2:17 & Ephesians 4:30',
    osisId: 'JHN.3.8',
    summary:
      'A young coal miner and blacksmith apprentice whose prayer "Bend me, O Lord!" sparked the Welsh Revival, seeing over 100,000 souls converted in months and transforming the moral landscape of an entire nation.',
    keyLesson:
      'Four pillars of revival: (1) Confess all known sin, (2) Remove anything doubtful, (3) Obey the Holy Spirit promptly, (4) Confess Christ publicly.',
    relatedBooksInWorkspace: [
      "God's Generals: Evan Roberts (Roberts Liardon)",
      "God's Generals: The Revivalists (Roberts Liardon)",
    ],
    linkedSeedBookId: 'seed-gods-generals-liardon',
  },
  {
    id: 'gen-kuhlman',
    name: 'Kathryn Kuhlman',
    era: '1907 – 1976',
    title: 'Vessel of the Holy Spirit & Miracles',
    region: 'United States & Global',
    keyScripture: 'Zechariah 4:6 & 2 Corinthians 13:14',
    osisId: 'JHN.1.14',
    summary:
      'Pioneer of miracle services characterized by deep reverence, worship, and sensitivity to the Person of the Holy Spirit, influencing generations of ministers including Benny Hinn.',
    keyLesson:
      'God does not look for golden vessels or silver vessels; He looks for yielded vessels who guard the grieving of the Holy Spirit.',
    relatedBooksInWorkspace: [
      'The Greatest Power in the World - Kathryn Kuhlman',
      "The Lord's Healing Touch - Kathryn Kuhlman",
      "God's Generals: Why They Succeeded (Roberts Liardon)",
    ],
    linkedSeedBookId: 'seed-gods-generals-liardon',
  },
  {
    id: 'gen-osborn',
    name: 'T.L. Osborn',
    era: '1923 – 2013',
    title: 'Pioneer of Mass Miracle Evangelism',
    region: '70+ Nations Worldwide',
    keyScripture: 'Mark 16:15-20 & Romans 1:16',
    osisId: 'ROM.8.28',
    summary:
      'Together with his wife Daisy, T.L. Osborn preached to millions in open-air crusades across Africa, Asia, and Latin America, demonstrating that the living Christ confirms His Word before non-Christian multitudes.',
    keyLesson:
      'Healing and salvation are twin provisions of the Gospel designed to reach the unreached with the compassion of Jesus.',
    relatedBooksInWorkspace: [
      'Healing The Sick - T.L. Osborn',
      '100 Divine Healing Facts - T.L. Osborn',
      'Soulwinning - T.L. Osborn',
      'Legacy of Faith - T.L. Osborn',
      'Three Keys To The Book Of Acts - T.L. Osborn',
    ],
    linkedSeedBookId: 'seed-soulwinning-osborn',
  },
  {
    id: 'gen-hagin',
    name: 'Kenneth E. Hagin',
    era: '1917 – 2003',
    title: 'Father of the Modern Faith Movement',
    region: 'Tulsa, Oklahoma (RHEMA) & Global',
    keyScripture: 'Mark 11:23-24 & Romans 8:14',
    osisId: 'MRK.11.23',
    summary:
      'Raised from a bedridden teenage heart condition through the revelation of Mark 11:23-24, Hagin authored dozens of foundational classics on faith, healing, prayer, and being led by the Holy Spirit.',
    keyLesson:
      'Feed your spirit on the Word of God daily, distinguish between spirit, soul, and body, and follow the inward witness of the Holy Spirit.',
    relatedBooksInWorkspace: [
      'How You Can Be Led By The Spirit of God - Kenneth E. Hagin',
      'Mountain Moving Faith - Kenneth E. Hagin',
      'Exceedingly Growing Faith - Kenneth E. Hagin',
      'The Key to Scriptural Healing - Kenneth E. Hagin',
      'Plans, Purposes and Pursuits - Kenneth E. Hagin',
    ],
    linkedSeedBookId: 'seed-led-by-spirit-hagin',
  },
];
