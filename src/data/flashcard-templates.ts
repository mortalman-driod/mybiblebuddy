export type FlashcardCategory =
  | 'All'
  | 'Scripture Memory'
  | 'Prayer & Quiet Time'
  | 'Reflection & Meditation'
  | 'Bible Study & Quiz'
  | 'People & Journey';

export interface FlashcardTemplate {
  id: string;
  name: string;
  category: 'Scripture Memory' | 'Prayer & Quiet Time' | 'Reflection & Meditation' | 'Bible Study & Quiz' | 'People & Journey';
  filename: string;
  image: string;
  isDark: boolean;
  textColor: string;
  refColor: string;
  accentColor: string;
  description: string;
}

export const FLASHCARD_TEMPLATES: FlashcardTemplate[] = [
  {
    id: 'celestial-1',
    name: 'Celestial Midnight',
    category: 'Scripture Memory',
    filename: 'Celestial scripture memory flashcard template-1.png',
    image: '/flashcards/Celestial scripture memory flashcard template-1.png',
    isDark: true,
    textColor: '#FDFBF7',
    refColor: '#FDE68A',
    accentColor: '#D4AF37',
    description: 'Deep starlight midnight blue with golden celestial accents',
  },
  {
    id: 'powder-blue-2',
    name: 'Powder Blue Haven',
    category: 'Scripture Memory',
    filename: 'Powder Blue Scripture Memory Flashcard-2.png',
    image: '/flashcards/Powder Blue Scripture Memory Flashcard-2.png',
    isDark: false,
    textColor: '#0F172A',
    refColor: '#1E3A8A',
    accentColor: '#38BDF8',
    description: 'Soft tranquil powder blue with serene sky tones',
  },
  {
    id: 'burgundy-3',
    name: 'Burgundy Classical',
    category: 'Scripture Memory',
    filename: 'Burgundy scripture memory flashcard template-3.png',
    image: '/flashcards/Burgundy scripture memory flashcard template-3.png',
    isDark: false,
    textColor: '#3B0715',
    refColor: '#831843',
    accentColor: '#9F1239',
    description: 'Rich royal burgundy border on ivory paper',
  },
  {
    id: 'emerald-4',
    name: 'Emerald Garden',
    category: 'Scripture Memory',
    filename: 'Emerald scripture memory flashcard-4.png',
    image: '/flashcards/Emerald scripture memory flashcard-4.png',
    isDark: true,
    textColor: '#FDFBF7',
    refColor: '#FDE68A',
    accentColor: '#10B981',
    description: 'Deep forest emerald with golden scripture flourishes',
  },
  {
    id: 'ivory-glass-5',
    name: 'Stained Glass Ivory',
    category: 'Scripture Memory',
    filename: 'Ivory stained-glass scripture memory card-5.png',
    image: '/flashcards/Ivory stained-glass scripture memory card-5.png',
    isDark: false,
    textColor: '#1C1917',
    refColor: '#B45309',
    accentColor: '#D97706',
    description: 'Delicate stained glass motifs on warm ivory parchment',
  },
  {
    id: 'arched-window-6',
    name: 'Cathedral Arch',
    category: 'Prayer & Quiet Time',
    filename: 'Prayer Flashcard with Arched Window-6.png',
    image: '/flashcards/Prayer Flashcard with Arched Window-6.png',
    isDark: false,
    textColor: '#0F172A',
    refColor: '#0369A1',
    accentColor: '#0284C7',
    description: 'Majestic cathedral arched window overlooking peaceful skies',
  },
  {
    id: 'deep-blue-7',
    name: 'Deep Blue Sanctuary',
    category: 'Prayer & Quiet Time',
    filename: 'Deep Blue Prayer Flashcard Template-7.png',
    image: '/flashcards/Deep Blue Prayer Flashcard Template-7.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#93C5FD',
    accentColor: '#60A5FA',
    description: 'Contemplative midnight blue sanctuary for prayer & intercession',
  },
  {
    id: 'sunrise-8',
    name: 'Golden Sunrise',
    category: 'Prayer & Quiet Time',
    filename: 'Prayer Sunrise Flashcard Template-8.png',
    image: '/flashcards/Prayer Sunrise Flashcard Template-8.png',
    isDark: false,
    textColor: '#381E11',
    refColor: '#B45309',
    accentColor: '#F59E0B',
    description: 'Warm morning dawn sunrise radiating peace and hope',
  },
  {
    id: 'warm-oat-9',
    name: 'Warm Oat Cream',
    category: 'Prayer & Quiet Time',
    filename: 'Prayer flashcard template in warm oat cream-9.png',
    image: '/flashcards/Prayer flashcard template in warm oat cream-9.png',
    isDark: false,
    textColor: '#29180C',
    refColor: '#854D0E',
    accentColor: '#B45309',
    description: 'Rustic warm linen and oat cream paper for morning devotions',
  },
  {
    id: 'gold-arch-10',
    name: 'Gold Arched Elegance',
    category: 'Prayer & Quiet Time',
    filename: 'Elegant prayer flashcard with gold arch-10.png',
    image: '/flashcards/Elegant prayer flashcard with gold arch-10.png',
    isDark: false,
    textColor: '#1F1B18',
    refColor: '#92400E',
    accentColor: '#D97706',
    description: 'Minimalist clean white card with an ornate golden sanctuary arch',
  },
  {
    id: 'cobalt-quiz-11',
    name: 'Royal Cobalt Study',
    category: 'Bible Study & Quiz',
    filename: 'Cobalt Bible Quiz Flashcard Template-11.png',
    image: '/flashcards/Cobalt Bible Quiz Flashcard Template-11.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#FEF08A',
    accentColor: '#38BDF8',
    description: 'Vibrant royal cobalt for Bible quiz and active study questions',
  },
  {
    id: 'quiz-parchment-12',
    name: 'Classic Quiz Parchment',
    category: 'Bible Study & Quiz',
    filename: 'Bible Quiz Flashcard Template-12.png',
    image: '/flashcards/Bible Quiz Flashcard Template-12.png',
    isDark: false,
    textColor: '#111827',
    refColor: '#4B5563',
    accentColor: '#374151',
    description: 'Clean parchment layout for scripture trivia and doctrine study',
  },
  {
    id: 'plum-puzzle-13',
    name: 'Imperial Plum',
    category: 'Bible Study & Quiz',
    filename: 'Plum puzzle Bible flashcard template-13.png',
    image: '/flashcards/Plum puzzle Bible flashcard template-13.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#FDE047',
    accentColor: '#C084FC',
    description: 'Rich imperial violet for thought-provoking Bible mysteries',
  },
  {
    id: 'mint-quiz-14',
    name: 'Fresh Mint Study',
    category: 'Bible Study & Quiz',
    filename: 'Mint Bible Quiz Flashcard Template-14.png',
    image: '/flashcards/Mint Bible Quiz Flashcard Template-14.png',
    isDark: false,
    textColor: '#064E3B',
    refColor: '#047857',
    accentColor: '#10B981',
    description: 'Invigorating light mint garden for active learning and reviews',
  },
  {
    id: 'charcoal-15',
    name: 'Charcoal Monolith',
    category: 'Bible Study & Quiz',
    filename: 'Charcoal Bible quiz flashcard template-15.png',
    image: '/flashcards/Charcoal Bible quiz flashcard template-15.png',
    isDark: true,
    textColor: '#F9FAFB',
    refColor: '#FDE68A',
    accentColor: '#9CA3AF',
    description: 'Deep modern slate charcoal for disciplined theological study',
  },
  {
    id: 'people-parchment-16',
    name: 'Ancient Patriarch Parchment',
    category: 'People & Journey',
    filename: 'Parchment Bible People Flashcard-16.png',
    image: '/flashcards/Parchment Bible People Flashcard-16.png',
    isDark: false,
    textColor: '#2A1B0E',
    refColor: '#78350F',
    accentColor: '#92400E',
    description: 'Aged biblical papyrus for patriarchs, prophets, and apostles',
  },
  {
    id: 'royal-purple-17',
    name: 'Royal Velvet Purple',
    category: 'People & Journey',
    filename: 'Royal Purple Bible Flashcard Template-17.png',
    image: '/flashcards/Royal Purple Bible Flashcard Template-17.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#FDE047',
    accentColor: '#A855F7',
    description: 'Majestic kingly purple highlighting the Kingdom and covenant',
  },
  {
    id: 'indigo-journey-18',
    name: 'Indigo Night Journey',
    category: 'People & Journey',
    filename: 'Indigo Bible Journey Flashcard-18.png',
    image: '/flashcards/Indigo Bible Journey Flashcard-18.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#93C5FD',
    accentColor: '#818CF8',
    description: 'Deep oceanic indigo for spiritual journeys, wilderness, and faith steps',
  },
  {
    id: 'desert-dunes-19',
    name: 'Desert Dunes Terracotta',
    category: 'People & Journey',
    filename: 'Desert Dunes Bible People Flashcard-19.png',
    image: '/flashcards/Desert Dunes Bible People Flashcard-19.png',
    isDark: false,
    textColor: '#3B1D11',
    refColor: '#9A3412',
    accentColor: '#EA580C',
    description: 'Warm sandy dunes reflecting the Holy Land landscape',
  },
  {
    id: 'sage-botanical-20',
    name: 'Sage Botanical',
    category: 'Reflection & Meditation',
    filename: 'Sage Botanical Bible Flashcard-20.png',
    image: '/flashcards/Sage Botanical Bible Flashcard-20.png',
    isDark: false,
    textColor: '#14291B',
    refColor: '#166534',
    accentColor: '#22C55E',
    description: 'Gentle olive leaves and botanical greenery for peace & renewal',
  },
  {
    id: 'blush-rose-21',
    name: 'Blush Rose Petal',
    category: 'Reflection & Meditation',
    filename: 'Blush Bible reflection flashcard-21.png',
    image: '/flashcards/Blush Bible reflection flashcard-21.png',
    isDark: false,
    textColor: '#4C0519',
    refColor: '#9F1239',
    accentColor: '#E11D48',
    description: 'Warm rose petal tint for God’s lovingkindness and grace',
  },
  {
    id: 'serene-aqua-22',
    name: 'Serene Living Waters',
    category: 'Reflection & Meditation',
    filename: 'Serene aqua reflection flashcard template-22.png',
    image: '/flashcards/Serene aqua reflection flashcard template-22.png',
    isDark: false,
    textColor: '#083344',
    refColor: '#0E7490',
    accentColor: '#06B6D4',
    description: 'Crystal living water reflections representing the Holy Spirit',
  },
  {
    id: 'warm-quill-23',
    name: 'Warm Quill & Scroll',
    category: 'Reflection & Meditation',
    filename: 'Warm quill reflection flashcard-23.png',
    image: '/flashcards/Warm quill reflection flashcard-23.png',
    isDark: false,
    textColor: '#231709',
    refColor: '#78350F',
    accentColor: '#B45309',
    description: 'Scholarly quill and scroll design for deep biblical meditation',
  },
  {
    id: 'oceanic-teal-24',
    name: 'Oceanic Deep Teal',
    category: 'Reflection & Meditation',
    filename: 'Deep teal reflection flashcard template-24.png',
    image: '/flashcards/Deep teal reflection flashcard template-24.png',
    isDark: true,
    textColor: '#FFFFFF',
    refColor: '#6EE7B7',
    accentColor: '#2DD4BF',
    description: 'Deep oceanic emerald-teal representing the depths of God’s wisdom',
  },
  {
    id: 'lavender-moon-25',
    name: 'Lavender Twilight',
    category: 'Reflection & Meditation',
    filename: 'Lavender Reflection Flashcard with Moon and Star-25.png',
    image: '/flashcards/Lavender Reflection Flashcard with Moon and Star-25.png',
    isDark: false,
    textColor: '#2E1065',
    refColor: '#581C87',
    accentColor: '#9333EA',
    description: 'Peaceful lavender evening sky with moon and star accents',
  },
];

export function getTemplateById(id: string): FlashcardTemplate {
  return (
    FLASHCARD_TEMPLATES.find((t) => t.id === id) ?? FLASHCARD_TEMPLATES[0]
  );
}

/**
 * Intelligent selector for choosing the most thematic template based on passage mood.
 */
export function suggestTemplateForScripture(
  text: string,
  reference: string
): FlashcardTemplate {
  const lower = `${text} ${reference}`.toLowerCase();

  // Night, stars, heavens, cosmos, creation
  if (
    lower.includes('star') ||
    lower.includes('heavens') ||
    lower.includes('night') ||
    lower.includes('glory') ||
    lower.includes('psalm 19') ||
    lower.includes('genesis 1')
  ) {
    return getTemplateById('celestial-1');
  }

  // Prayer, intercession, sanctuary, petition, ask, seek
  if (
    lower.includes('pray') ||
    lower.includes('call upon') ||
    lower.includes('supplication') ||
    lower.includes('sanctuary') ||
    lower.includes('temple') ||
    lower.includes('matthew 6') ||
    lower.includes('philippians 4:6')
  ) {
    return getTemplateById('arched-window-6');
  }

  // Morning, dawn, sunrise, mercies new, light
  if (
    lower.includes('morning') ||
    lower.includes('sunrise') ||
    lower.includes('dawn') ||
    lower.includes('mercies') ||
    lower.includes('lamentations 3')
  ) {
    return getTemplateById('sunrise-8');
  }

  // Peace, still waters, rest, soul, shepherd
  if (
    lower.includes('peace') ||
    lower.includes('shepherd') ||
    lower.includes('still water') ||
    lower.includes('psalm 23') ||
    lower.includes('rest')
  ) {
    return getTemplateById('sage-botanical-20');
  }

  // Love, heart, grace, mercy, cross, blood, sacrifice
  if (
    lower.includes('love') ||
    lower.includes('grace') ||
    lower.includes('cross') ||
    lower.includes('john 3:16') ||
    lower.includes('beloved') ||
    lower.includes('romans 8')
  ) {
    return getTemplateById('burgundy-3');
  }

  // King, royalty, kingdom, majesty, reign
  if (
    lower.includes('king') ||
    lower.includes('kingdom') ||
    lower.includes('throne') ||
    lower.includes('reign') ||
    lower.includes('sovereign')
  ) {
    return getTemplateById('royal-purple-17');
  }

  // Deep wisdom, knowledge, spirit, truth
  if (
    lower.includes('wisdom') ||
    lower.includes('proverbs') ||
    lower.includes('understanding') ||
    lower.includes('depth')
  ) {
    return getTemplateById('oceanic-teal-24');
  }

  // Default elegant classical memory card
  return getTemplateById('ivory-glass-5');
}
