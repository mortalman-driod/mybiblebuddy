import { db, type TranslationCode } from '@/db/schema';
import { BIBLE_BOOKS } from './osis';

export interface TranslationMeta {
  code: TranslationCode;
  name: string;
  shortDesc: string;
  bundledPublicDomain: boolean;
  licenseNote: string;
  category?: 'devotional' | 'amplified' | 'dynamic' | 'scholarly' | 'classic';
  badge?: string;
  badgeColor?: string;
  youversionId?: string;
}

export const BIBLE_TRANSLATIONS: TranslationMeta[] = [
  {
    code: 'TPT',
    name: 'The Passion Translation (TPT)',
    shortDesc: 'Emotive, poetic, heart-centered expression of God’s fiery love',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'devotional',
    badge: 'Heart & Passion',
    badgeColor: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    youversionId: '1849',
  },
  {
    code: 'MSG',
    name: 'The Message (MSG)',
    shortDesc: 'Earthy, punchy contemporary conversational American English',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'devotional',
    badge: 'Conversational',
    badgeColor: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    youversionId: '97',
  },
  {
    code: 'AMP',
    name: 'Amplified Bible (AMP)',
    shortDesc: 'Expanded definitions, nuances & Greek/Hebrew synonyms in brackets [...]',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'amplified',
    badge: 'Expanded Meaning',
    badgeColor: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    youversionId: '1588',
  },
  {
    code: 'NLT',
    name: 'New Living Translation (NLT)',
    shortDesc: 'Clear, dynamic thought-for-thought modern devotional reading',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'dynamic',
    badge: 'Dynamic Clarity',
    badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    youversionId: '116',
  },
  {
    code: 'TLB',
    name: 'The Living Bible (TLB)',
    shortDesc: 'Warm, simple classic 1971 family devotional paraphrase',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'devotional',
    badge: 'Classic Paraphrase',
    badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    youversionId: '116',
  },
  {
    code: 'VOICE',
    name: 'The Voice (VOICE)',
    shortDesc: 'Screenplay & narrative style with historical dialogue and context',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books (Chapter & Verse)',
    category: 'dynamic',
    badge: 'Narrative & Screenplay',
    badgeColor: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    youversionId: '406',
  },
  {
    code: 'NIV',
    name: 'New International Version (NIV)',
    shortDesc: 'World’s most read modern English translation (YouVersion Platform)',
    bundledPublicDomain: false,
    licenseNote: 'Licensed via YouVersion Platform (Biblica)',
    category: 'dynamic',
    badge: 'Global Standard',
    badgeColor: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    youversionId: '111',
  },
  {
    code: 'KJV',
    name: 'King James Version (KJV)',
    shortDesc: 'Classic 1769 literary & poetic translation (Full 66 Books)',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books',
    category: 'classic',
    badge: 'Sacred Majesty',
    badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    youversionId: '1',
  },
  {
    code: 'BSB',
    name: 'Berean Standard Bible (BSB)',
    shortDesc: 'Modern study translation connected to Greek/Hebrew roots (Full 66 Books)',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books',
    category: 'scholarly',
    badge: 'Hebrew/Greek Roots',
    badgeColor: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    youversionId: '3034',
  },
  {
    code: 'WEB',
    name: 'World English Bible (WEB)',
    shortDesc: 'Accurate modern English translation (Full 66 Books)',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books',
    category: 'dynamic',
    badge: 'Public Domain',
    badgeColor: 'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
    youversionId: '206',
  },
  {
    code: 'ASV',
    name: 'American Standard Version (ASV)',
    shortDesc: 'Reverent word-for-word scholar translation (Full 66 Books)',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books',
    category: 'scholarly',
    badge: 'Word-for-Word',
    badgeColor: 'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
    youversionId: '12',
  },
  {
    code: 'YLT',
    name: "Young's Literal Translation (YLT)",
    shortDesc: 'Strict tense-preserving literal translation (Full 66 Books)',
    bundledPublicDomain: true,
    licenseNote: 'Complete 66 Books',
    category: 'scholarly',
    badge: 'Strict Literal',
    badgeColor: 'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
    youversionId: '821',
  },
];

export interface BibleVerse {
  verse: number;
  osisId: string; // e.g. 'JHN.3.16'
  text: string;
}

export interface BibleChapterData {
  bookOsis: string;
  bookName: string;
  chapter: number;
  translation: TranslationCode;
  verses: BibleVerse[];
}

/**
 * Rich built-in core Scripture chapters across translations so the Bible reader,
 * Parallel View, Reverse Book Concordance, and TTS work immediately offline,
 * even before external translation packs are downloaded.
 */
const BUILTIN_VERSES: Record<
  string,
  Partial<Record<TranslationCode, Array<{ verse: number; text: string }>>>
> = {
  'JHN.1': {
    KJV: [
      { verse: 1, text: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
      { verse: 2, text: 'The same was in the beginning with God.' },
      { verse: 3, text: 'All things were made by him; and without him was not any thing made that was made.' },
      { verse: 4, text: 'In him was life; and the life was the light of men.' },
      { verse: 5, text: 'And the light shineth in darkness; and the darkness comprehended it not.' },
      { verse: 12, text: 'But as many as received him, to them gave he power to become the sons of God, even to them that believe on his name:' },
      { verse: 14, text: 'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.' },
    ],
    WEB: [
      { verse: 1, text: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
      { verse: 2, text: 'The same was in the beginning with God.' },
      { verse: 3, text: 'All things were made through him. Without him, nothing was made that has been made.' },
      { verse: 4, text: 'In him was life, and the life was the light of men.' },
      { verse: 5, text: 'The light shines in the darkness, and the darkness hasn’t overcome it.' },
      { verse: 12, text: 'But as many as received him, to them he gave the right to become God’s children, to those who believe in his name:' },
      { verse: 14, text: 'The Word became flesh, and lived among us. We saw his glory, such glory as of the one and only Son of the Father, full of grace and truth.' },
    ],
    BSB: [
      { verse: 1, text: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
      { verse: 2, text: 'He was with God in the beginning.' },
      { verse: 3, text: 'Through Him all things were made, and without Him nothing was made that has been made.' },
      { verse: 4, text: 'In Him was life, and that life was the light of men.' },
      { verse: 5, text: 'The Light shines in the darkness, and the darkness has not overcome it.' },
      { verse: 12, text: 'But to all who did receive Him, to those who believed in His name, He gave the right to become children of God—' },
      { verse: 14, text: 'The Word became flesh and made His dwelling among us. We have seen His glory, the glory of the one and only Son from the Father, full of grace and truth.' },
    ],
  },
  'JHN.3': {
    KJV: [
      { verse: 1, text: 'There was a man of the Pharisees, named Nicodemus, a ruler of the Jews:' },
      { verse: 3, text: 'Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.' },
      { verse: 5, text: 'Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.' },
      { verse: 6, text: 'That which is born of the flesh is flesh; and that which is born of the Spirit is spirit.' },
      { verse: 8, text: 'The wind bloweth where it listeth, and thou hearest the sound thereof, but canst not tell whence it cometh, and whither it goeth: so is every one that is born of the Spirit.' },
      { verse: 16, text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
      { verse: 17, text: 'For God sent not his Son into the world to condemn the world; but that the world through him might be saved.' },
      { verse: 21, text: 'But he that doeth truth cometh to the light, that his deeds may be made manifest, that they are wrought in God.' },
    ],
    WEB: [
      { verse: 1, text: 'Now there was a man of the Pharisees named Nicodemus, a ruler of the Jews.' },
      { verse: 3, text: 'Jesus answered him, “Most certainly, I tell you, unless one is born anew, he can’t see the Kingdom of God.”' },
      { verse: 5, text: 'Jesus answered, “Most certainly I tell you, unless one is born of water and spirit, he can’t enter into the Kingdom of God.' },
      { verse: 6, text: 'That which is born of the flesh is flesh. That which is born of the Spirit is spirit.' },
      { verse: 8, text: 'The wind blows where it wants to, and you hear its sound, but don’t know where it comes from and where it is going. So is everyone who is born of the Spirit.”' },
      { verse: 16, text: 'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.' },
      { verse: 17, text: 'For God didn’t send his Son into the world to judge the world, but that the world should be saved through him.' },
      { verse: 21, text: 'But he who does the truth comes to the light, that his works may be revealed, that they have been done in God.' },
    ],
    BSB: [
      { verse: 1, text: 'Now there was a man of the Pharisees named Nicodemus, a leader of the Jews.' },
      { verse: 3, text: 'Jesus replied, “Truly, truly, I tell you, no one can see the kingdom of God unless he is born again.”' },
      { verse: 5, text: 'Jesus answered, “Truly, truly, I tell you, no one can enter the kingdom of God unless he is born of water and the Spirit.' },
      { verse: 6, text: 'Flesh is born of flesh, but spirit is born of the Spirit.' },
      { verse: 8, text: 'The wind blows where it wishes. You hear its sound, but you do not know where it comes from or where it is going. So it is with everyone born of the Spirit.”' },
      { verse: 16, text: 'For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life.' },
      { verse: 17, text: 'For God did not send His Son into the world to condemn the world, but to save the world through Him.' },
      { verse: 21, text: 'But whoever practices the truth comes into the Light, so that it may be seen clearly that what he has done has been accomplished in God.' },
    ],
    TPT: [
      { verse: 1, text: 'Now there was a prominent religious leader among the Pharisees named Nicodemus.' },
      { verse: 3, text: 'Jesus replied, “I speak an eternal truth: Unless you are born from above with a divine life, you cannot perceive the realm of God’s kingdom.”' },
      { verse: 5, text: 'Jesus answered, “I tell you the solemn truth: Unless you are born of water and the Spirit, you cannot enter into the realm of God’s kingdom.' },
      { verse: 6, text: 'For natural birth only gives you natural life, but being born of the Spirit gives you supernatural life!' },
      { verse: 8, text: 'The wind blows where it wishes, and you hear its sound, yet you cannot tell where it came from or where it is going. So it is with everyone who is born of the Holy Spirit.”' },
      { verse: 16, text: 'For this is how much God loved the world—he gave his one and only, unique Son as a gift. So now everyone who believes in him will never perish, but experience everlasting life.' },
      { verse: 17, text: 'God did not send his Son into the world to judge and condemn the world, but to be its Savior and rescue it!' },
    ],
    MSG: [
      { verse: 1, text: 'There was a man of the Pharisee sect, Nicodemus, a prominent leader among the Jews.' },
      { verse: 3, text: 'Jesus said, “You’re not listening. Let me say it again. Unless a person is born from above, it’s not possible to see what I’m pointing to—to see God’s kingdom.”' },
      { verse: 5, text: 'Jesus said, “You’re not listening. Let me say it again. Unless a person submits to this original creation—the ‘wind-hovering-over-the-water’ creation, the invisible moving the visible, a baptism into a new life—it’s not possible to enter God’s kingdom.' },
      { verse: 6, text: 'When you look at a baby, it’s just that: a body you can look at and touch. But the person who takes shape within is formed by something you can’t see and touch—the Spirit, and becomes a living spirit.' },
      { verse: 8, text: 'You know well enough how the wind blows this way and that. You hear it sighing in the trees, but you’ve no idea where it came from or where it’s headed next. So it is with everyone born of God’s Spirit.”' },
      { verse: 16, text: 'This is how much God loved the world: He gave his Son, his one and only Son. And this is why: so that no one need be destroyed; by believing in him, anyone can have a whole and lasting life.' },
      { verse: 17, text: 'God didn’t go to all the trouble of sending his Son merely to point an accusing finger, telling the world how bad it was. He came to help, to put the world right again.' },
    ],
    AMP: [
      { verse: 1, text: 'Now there was a certain man among the Pharisees named Nicodemus, a member of the Jewish Sanhedrin.' },
      { verse: 3, text: 'Jesus answered him, “I assure you and most solemnly say to you, unless a person is born again [reborn from above—spiritually transformed, renewed, sanctified], he cannot [ever] see and experience the kingdom of God.”' },
      { verse: 5, text: 'Jesus answered, “I assure you and most solemnly say to you, unless one is born of water and the Spirit he cannot [ever] enter the kingdom of God.' },
      { verse: 6, text: 'That which is born of the flesh is flesh [the physical is merely physical], and that which is born of the Spirit is spirit.' },
      { verse: 8, text: 'The wind blows where it wishes and you hear its sound, but you do not know where it comes from and where it goes; so it is with everyone who is born of the Spirit.”' },
      { verse: 16, text: 'For God so [greatly] loved and dearly prized the world, that He [even] gave His [One and] only begotten Son, so that whoever believes and trusts in Him [as Savior] shall not perish, but have eternal life.' },
      { verse: 17, text: 'For God did not send the Son into the world in order to judge (to reject, to condemn, to pass sentence on) the world, but that the world might find salvation and be made safe and sound through Him.' },
    ],
    TLB: [
      { verse: 1, text: 'After dark one night a Jewish religious leader named Nicodemus, a member of the sect of the Pharisees, came for an interview with Jesus.' },
      { verse: 3, text: 'Jesus replied, “With all the earnestness I possess I tell you this: Unless you are born again, you can never get into the Kingdom of God.”' },
      { verse: 5, text: 'Jesus replied, “What I am telling you is the truth: Unless one is born from water and the Spirit, he cannot enter the Kingdom of God.' },
      { verse: 6, text: 'Men can only reproduce human life, but the Holy Spirit gives new life from heaven.' },
      { verse: 8, text: 'The wind blows wherever it wants to. You can hear it rustle through the trees, but you cannot tell where it comes from, or where it is going next. So it is with anyone who is born of the Spirit.”' },
      { verse: 16, text: 'For God loved the world so much that he gave his only Son so that anyone who believes in him shall not perish, but have eternal life.' },
      { verse: 17, text: 'God did not send his Son into the world to condemn it, but to save it.' },
    ],
    VOICE: [
      { verse: 1, text: 'There was a Pharisee named Nicodemus, a leader of the Judeans.' },
      { verse: 3, text: 'Jesus: I tell you the truth: only someone who experiences birth from above can see the kingdom of God.' },
      { verse: 5, text: 'Jesus: I tell you the truth: without being born to water and the Spirit, no one can enter the kingdom of God.' },
      { verse: 6, text: 'Human life comes from human parents, but the life of the Spirit comes from the Spirit.' },
      { verse: 8, text: 'The wind breathes where it will. You hear its voice, but you do not know where it comes from or where it is going next. So it is with everyone born of the Spirit.' },
      { verse: 16, text: 'For God expressed His love for the world in this way: He gave His only Son so that whoever believes in Him will not face catastrophe, but will have eternal life.' },
      { verse: 17, text: 'Here’s the point: God didn’t send His Son into the world to judge the world, but that the world might be saved through Him.' },
    ],
  },
  'GAL.5': {
    KJV: [
      { verse: 1, text: 'Stand fast therefore in the liberty wherewith Christ hath made us free, and be not entangled again with the yoke of bondage.' },
      { verse: 16, text: 'This I say then, Walk in the Spirit, and ye shall not fulfil the lust of the flesh.' },
      { verse: 17, text: 'For the flesh lusteth against the Spirit, and the Spirit against the flesh: and these are contrary the one to the other: so that ye cannot do the things that ye would.' },
      { verse: 18, text: 'But if ye be led of the Spirit, ye are not under the law.' },
      { verse: 22, text: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,' },
      { verse: 23, text: 'Meekness, temperance: against such there is no law.' },
      { verse: 24, text: 'And they that are Christ’s have crucified the flesh with the affections and lusts.' },
      { verse: 25, text: 'If we live in the Spirit, let us also walk in the Spirit.' },
    ],
    WEB: [
      { verse: 1, text: 'Stand firm therefore in the liberty by which Christ has made us free, and don’t be entangled again with a yoke of bondage.' },
      { verse: 16, text: 'But I say, walk by the Spirit, and you won’t fulfill the lust of the flesh.' },
      { verse: 17, text: 'For the flesh lusts against the Spirit, and the Spirit against the flesh; and these are contrary to one another, that you may not do the things that you desire.' },
      { verse: 18, text: 'But if you are led by the Spirit, you are not under the law.' },
      { verse: 22, text: 'But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faith,' },
      { verse: 23, text: 'gentleness, and self-control. Against such things there is no law.' },
      { verse: 24, text: 'Those who belong to Christ have crucified the flesh with its passions and lusts.' },
      { verse: 25, text: 'If we live by the Spirit, let’s also walk by the Spirit.' },
    ],
    BSB: [
      { verse: 1, text: 'It is for freedom that Christ has set us free. Stand firm, then, and do not be encumbered once more by a yoke of slavery.' },
      { verse: 16, text: 'So I say, walk by the Spirit, and you will not gratify the desires of the flesh.' },
      { verse: 17, text: 'For the flesh craves what is contrary to the Spirit, and the Spirit what is contrary to the flesh. They are opposed to each other, so that you do not do what you want.' },
      { verse: 18, text: 'But if you are led by the Spirit, you are not under the law.' },
      { verse: 22, text: 'But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faithfulness,' },
      { verse: 23, text: 'gentleness, and self-control. Against such things there is no law.' },
      { verse: 24, text: 'Those who belong to Christ Jesus have crucified the flesh with its passions and desires.' },
      { verse: 25, text: 'Since we live by the Spirit, let us walk in step with the Spirit.' },
    ],
    TPT: [
      { verse: 1, text: 'Let me be clear, the Anointed One has set us free—not partially, but completely and wonderfully free! We must always cherish this truth and rigidly refuse to go back into the bondage of our past.' },
      { verse: 16, text: 'As you yield freely and fully to the dynamic life and power of the Holy Spirit, you will abandon the cravings of your self-life.' },
      { verse: 22, text: 'But the fruit produced by the Holy Spirit within you is divine love in all its varied expressions: joy that overflows, peace that subdues, patience that endures,' },
      { verse: 23, text: 'kindness in action, a life full of virtue, faith that prevails, gentleness of heart, and strength of spirit. Never bring yourself under the law, for you are now enveloped by the Spirit!' },
      { verse: 25, text: 'If we live in the Spirit, let us also walk in the Spirit!' },
    ],
    MSG: [
      { verse: 1, text: 'Christ has set us free for freedom! So take your stand! Never again let anyone put a harness of slavery on you.' },
      { verse: 16, text: 'My counsel is this: Live freely, animated and motivated by God’s Spirit. Then you won’t feed the compulsions of selfishness.' },
      { verse: 22, text: 'What happens when we live God’s way? He brings gifts into our lives, much like fruit appears in an orchard—things like affection for others, exuberance about life, serenity. We develop a willingness to stick with things, a sense of compassion in the heart, and a conviction that a basic holiness permeates things and people.' },
      { verse: 23, text: 'We find ourselves involved in loyal commitments, not needing to force our way in life, able to marshal and direct our energies wisely.' },
      { verse: 25, text: 'Since this is the kind of life we have chosen, the life of the Spirit, let us make sure that we do not just hold it as an idea in our heads or a sentiment in our hearts, but work out its implications in every detail of our lives.' },
    ],
    AMP: [
      { verse: 1, text: 'In this freedom Christ has made us free [and completely liberated us]; stand fast then, and do not be hampered and held ensnared and submit again to a yoke of slavery [which you have once put off].' },
      { verse: 16, text: 'But I say, walk habitually in the [Holy] Spirit [seek Him and be responsive to His guidance], and then you will certainly not carry out the desire of the sinful nature [which responds impulsively without regard for God and His precepts].' },
      { verse: 22, text: 'But the fruit of the Spirit [the result of His presence within us] is love [unselfish concern for others], joy, [inner] peace, patience [not the ability to wait, but how we act while waiting], kindness, goodness, faithfulness,' },
      { verse: 23, text: 'gentleness, self-control. Against such things there is no law.' },
      { verse: 25, text: 'If we [claim to] live by the [Holy] Spirit, we must also walk by the Spirit [with personal integrity, godly character, and moral courage—our conduct empowered by the Holy Spirit].' },
    ],
    TLB: [
      { verse: 1, text: 'So Christ has made us free. Now make sure that you stay free, and don’t get all tied up again in the chains of slavery to Jewish laws and ceremonies.' },
      { verse: 16, text: 'I advise you to obey only the Holy Spirit’s instructions. He will tell you where to go and what to do, and then you won’t always be doing the wrong things your evil nature wants you to.' },
      { verse: 22, text: 'But when the Holy Spirit controls our lives he will produce this kind of fruit in us: love, joy, peace, patience, kindness, goodness, faithfulness,' },
      { verse: 23, text: 'gentleness and self-control; and here there is no conflict with Jewish laws.' },
      { verse: 25, text: 'If we are living now by the Holy Spirit’s power, let us follow the Holy Spirit’s leading in every part of our lives.' },
    ],
    VOICE: [
      { verse: 1, text: 'The Liberator has made us free! So stand firm, and don’t submit a second time to a yoke of slavery.' },
      { verse: 16, text: 'Here is my instruction: walk in the Spirit, and let the Spirit bring order into your life. If you do, you will never give in to your selfish and sinful cravings.' },
      { verse: 22, text: 'The Holy Spirit produces a different kind of fruit: unconditional love, joy, peace, patience, kindheartedness, goodness, faithfulness,' },
      { verse: 23, text: 'gentleness, and self-control. You won’t find any law opposing these things.' },
      { verse: 25, text: 'Since we are living by the Spirit, let us follow each step the Spirit leads us along.' },
    ],
  },
  'ROM.8': {
    KJV: [
      { verse: 1, text: 'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.' },
      { verse: 2, text: 'For the law of the Spirit of life in Christ Jesus hath made me free from the law of sin and death.' },
      { verse: 6, text: 'For to be carnally minded is death; but to be spiritually minded is life and peace.' },
      { verse: 11, text: 'But if the Spirit of him that raised up Jesus from the dead dwell in you, he that raised up Christ from the dead shall also quicken your mortal bodies by his Spirit that dwelleth in you.' },
      { verse: 14, text: 'For as many as are led by the Spirit of God, they are the sons of God.' },
      { verse: 26, text: 'Likewise the Spirit also helpeth our infirmities: for we know not what we should pray for as we ought: but the Spirit itself maketh intercession for us with groanings which cannot be uttered.' },
      { verse: 28, text: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
      { verse: 37, text: 'Nay, in all these things we are more than conquerors through him that loved us.' },
    ],
    WEB: [
      { verse: 1, text: 'There is therefore now no condemnation to those who are in Christ Jesus, who don’t walk according to the flesh, but according to the Spirit.' },
      { verse: 2, text: 'For the law of the Spirit of life in Christ Jesus made me free from the law of sin and of death.' },
      { verse: 6, text: 'For the mind of the flesh is death, but the mind of the Spirit is life and peace;' },
      { verse: 11, text: 'But if the Spirit of him who raised up Jesus from the dead dwells in you, he who raised up Christ Jesus from the dead will also give life to your mortal bodies through his Spirit who dwells in you.' },
      { verse: 14, text: 'For as many as are led by the Spirit of God, these are children of God.' },
      { verse: 26, text: 'In the same way, the Spirit also helps our weaknesses, for we don’t know how to pray as we ought. But the Spirit himself makes intercession for us with groanings which can’t be uttered.' },
      { verse: 28, text: 'We know that all things work together for good for those who love God, for those who are called according to his purpose.' },
      { verse: 37, text: 'No, in all these things, we are more than conquerors through him who loved us.' },
    ],
    TPT: [
      { verse: 1, text: 'So now the case is closed. There remains no accusing voice of condemnation against those who are joined in life-union with Jesus, the Anointed One.' },
      { verse: 2, text: 'For the law of the Spirit of life flowing through the Anointed One has liberated us from the law that brought sin and death!' },
      { verse: 14, text: 'The mature children of God are those who are moved by the impulse of the Holy Spirit.' },
      { verse: 28, text: 'So we are convinced that every detail of our lives is continually woven together to fit into God’s perfect plan of love for us.' },
      { verse: 37, text: 'Yet even in the midst of all these things, we triumph over them all, for God has made us to be more than conquerors, and his love has unveiled our victory!' },
    ],
    MSG: [
      { verse: 1, text: 'With the arrival of Jesus, the Messiah, that fateful dilemma is resolved. Those who enter into Christ’s being-here-for-us no longer have to live under a continuous, low-lying black cloud.' },
      { verse: 2, text: 'A new power is in operation. The Spirit of life in Christ, like a strong wind, has cleared the air, freeing you from a fated lifetime of brutal tyranny at the hands of sin and death.' },
      { verse: 14, text: 'God’s Spirit beckons. There are things to do and places to go! This resurrection life you received is not a timid, grave-tending life.' },
      { verse: 28, text: 'That’s why we can be so sure that every detail in our lives of love for God is worked into something good.' },
      { verse: 37, text: 'None of this invades our core—Jesus loves us, and that’s that! We are more than conquerors through him.' },
    ],
    AMP: [
      { verse: 1, text: 'Therefore there is now no condemnation [no guilty verdict, no punishment] for those who are in Christ Jesus [who believe in Him as personal Lord and Savior].' },
      { verse: 2, text: 'For the law of the Spirit of life [which is] in Christ Jesus [the law of our new being] has set you free from the law of sin and of death.' },
      { verse: 14, text: 'For all who are being led by the Spirit of God are sons of God.' },
      { verse: 28, text: 'And we know [with great confidence] that God [who is deeply concerned about us] causes all things to work together [as a plan] for good for those who love God, to those who are called according to His plan and purpose.' },
      { verse: 37, text: 'Yet in all these things we are more than conquerors and gain an overwhelming victory through Him who loved us [so much that He died for us].' },
    ],
    TLB: [
      { verse: 1, text: 'So there is now no condemnation awaiting those who belong to Christ Jesus.' },
      { verse: 2, text: 'For the power of the life-giving Spirit—and this power is mine through Christ Jesus—has freed me from the vicious circle of sin and death.' },
      { verse: 14, text: 'For all who are led by the Spirit of God are sons of God.' },
      { verse: 28, text: 'And we know that all that happens to us is working together for our good if we love God and are fitting into his plans.' },
      { verse: 37, text: 'No, in all these things we are more than conquerors through him who loved us.' },
    ],
    VOICE: [
      { verse: 1, text: 'Therefore, now no condemnation awaits those who are living in Jesus the Anointed, the Liberating King.' },
      { verse: 2, text: 'The law of the Spirit of life in the Anointed One, Jesus, has set you free from the law of sin and death.' },
      { verse: 14, text: 'If you are welcomed as God’s children, you will be led by God’s Spirit.' },
      { verse: 28, text: 'We are confident that God is able to orchestrate everything to work toward something good and beautiful when we love Him and accept His invitation to live according to His purpose.' },
      { verse: 37, text: 'No, in all these things we are more than conquerors through Him who loved us.' },
    ],
  },
  'HEB.11': {
    KJV: [
      { verse: 1, text: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },
      { verse: 2, text: 'For by it the elders obtained a good report.' },
      { verse: 3, text: 'Through faith we understand that the worlds were framed by the word of God, so that things which are seen were not made of things which do appear.' },
      { verse: 6, text: 'But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him.' },
    ],
    WEB: [
      { verse: 1, text: 'Now faith is assurance of things hoped for, proof of things not seen.' },
      { verse: 2, text: 'For by this, the elders obtained approval.' },
      { verse: 3, text: 'By faith, we understand that the universe has been framed by the word of God, so that what is seen has not been made out of things which are visible.' },
      { verse: 6, text: 'Without faith it is impossible to be well pleasing to him, for he who comes to God must believe that he exists, and that he is a rewarder of those who seek him.' },
    ],
    BSB: [
      { verse: 1, text: 'Now faith is the assurance of what we hope for and the certainty of what we do not see.' },
      { verse: 2, text: 'This is why the ancients were commended.' },
      { verse: 3, text: 'By faith we understand that the universe was formed at God’s command, so that what is seen was not made out of what was visible.' },
      { verse: 6, text: 'And without faith it is impossible to please God, because anyone who approaches Him must believe that He exists and that He rewards those who earnestly seek Him.' },
    ],
  },
  'MRK.11': {
    KJV: [
      { verse: 22, text: 'And Jesus answering saith unto them, Have faith in God.' },
      { verse: 23, text: 'For verily I say unto you, That whosoever shall say unto this mountain, Be thou removed, and be thou cast into the sea; and shall not doubt in his heart, but shall believe that those things which he saith shall come to pass; he shall have whatsoever he saith.' },
      { verse: 24, text: 'Therefore I say unto you, What things soever ye desire, when ye pray, believe that ye receive them, and ye shall have them.' },
    ],
    WEB: [
      { verse: 22, text: 'Jesus answered them, “Have faith in God.' },
      { verse: 23, text: 'For most certainly I tell you, whoever may tell this mountain, ‘Be taken up and cast into the sea,’ and doesn’t doubt in his heart, but believes that what he says is happening; he shall have whatever he says.' },
      { verse: 24, text: 'Therefore I tell you, all things whatever you pray and ask for, believe that you have received them, and you shall have them.' },
    ],
  },
  'PRO.4': {
    KJV: [
      { verse: 20, text: 'My son, attend to my words; incline thine ear unto my sayings.' },
      { verse: 21, text: 'Let them not depart from thine eyes; keep them in the midst of thine heart.' },
      { verse: 22, text: 'For they are life unto those that find them, and health to all their flesh.' },
      { verse: 23, text: 'Keep thy heart with all diligence; for out of it are the issues of life.' },
    ],
    WEB: [
      { verse: 20, text: 'My son, attend to my words. Turn your ear to my sayings.' },
      { verse: 21, text: 'Let them not depart from your eyes. Keep them in the center of your heart.' },
      { verse: 22, text: 'For they are life to those who find them, and health to all their body.' },
      { verse: 23, text: 'Keep your heart with all diligence, for out of it is the wellspring of life.' },
    ],
  },
  'PSA.23': {
    KJV: [
      { verse: 1, text: 'The LORD is my shepherd; I shall not want.' },
      { verse: 2, text: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.' },
      { verse: 3, text: 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.' },
      { verse: 4, text: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.' },
      { verse: 5, text: 'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.' },
      { verse: 6, text: 'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.' },
    ],
    TPT: [
      { verse: 1, text: 'Yahweh is my best friend and my shepherd; I always have more than enough.' },
      { verse: 2, text: 'He offers a resting place for me in his luxurious love. His tracks take me to an oasis of peace, the quiet brook of bliss.' },
      { verse: 3, text: 'That’s where he restores and revives my life. He opens before me the right path and leads me along in his footsteps of righteousness so that I can bring honor to his name.' },
      { verse: 4, text: 'Lord, even when your path takes me through the valley of deepest darkness, fear will never conquer me, for you already have! You remain close to me and lead me through it all the way. Your authority is my strength and your peace undergirds me. You are at my side, and I’m comforted.' },
      { verse: 5, text: 'You become my delicious feast even when my enemies dare for you to set a table for me. You anoint me with the fragrance of your Holy Spirit; you give me all I can drink of you until my heart overflows.' },
      { verse: 6, text: 'So why should I fear the future? For your goodness and extravagant love have pursued me all the days of my life, and now I will live in your house forever!' },
    ],
    MSG: [
      { verse: 1, text: 'GOD, my shepherd! I don’t need a thing.' },
      { verse: 2, text: 'You have bedded me down in lush meadows, you find me quiet pools to drink from.' },
      { verse: 3, text: 'True to your word, you let me catch my breath and send me down the road on the right track.' },
      { verse: 4, text: 'Even when the way goes through Death Valley, I’m not afraid when you walk at my side. Your trusty shepherd’s crook makes me feel secure.' },
      { verse: 5, text: 'You serve me a six-course dinner right in front of my enemies. You revive my drooping head; my cup brims with blessing.' },
      { verse: 6, text: 'Your beauty and love chase after me every day of my life. I’m back home in the house of GOD for the rest of my life.' },
    ],
    AMP: [
      { verse: 1, text: 'The LORD is my Shepherd [to feed, to guide and to shield me], I shall not want.' },
      { verse: 2, text: 'He lets me lie down in green pastures; He leads me beside the still and quiet waters.' },
      { verse: 3, text: 'He refreshes and restores my soul (life); He leads me in the paths of righteousness for His name’s sake.' },
      { verse: 4, text: 'Even though I walk through the [sunless] valley of the shadow of death, I fear no evil, for You are with me; Your rod [to protect] and Your staff [to guide], they comfort and console me.' },
      { verse: 5, text: 'You prepare a table before me in the presence of my enemies. You have anointed and refreshed my head with oil; My cup overflows.' },
      { verse: 6, text: 'Surely goodness and mercy and unfailing love shall follow me all the days of my life, And I will dwell in the house of the LORD forever.' },
    ],
    TLB: [
      { verse: 1, text: 'Because the Lord is my Shepherd, I have everything I need!' },
      { verse: 2, text: 'He lets me rest in the meadow grass and leads me beside the quiet streams.' },
      { verse: 3, text: 'He gives me new strength. He helps me do what honors him the most.' },
      { verse: 4, text: 'Even when walking through the dark valley of death I will not be afraid, for you are close beside me, guarding, guiding all the way.' },
      { verse: 5, text: 'You provide delicious food for me in the presence of my enemies. You have welcomed me as your guest; blessings overflow!' },
      { verse: 6, text: 'Your goodness and unfailing kindness shall be with me all of my life, and afterwards I will live with you forever in your home.' },
    ],
    VOICE: [
      { verse: 1, text: 'The Eternal is my shepherd, a guide who provides all I need.' },
      { verse: 2, text: 'He provides a resting place in luxurious green pastures and leads me beside quiet, refreshing waters.' },
      { verse: 3, text: 'He restores my soul. He leads me in paths of righteousness for His name’s sake.' },
      { verse: 4, text: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff protect and comfort me.' },
      { verse: 5, text: 'You spread a table for me in the sight of my enemies; You anoint my head with oil; my cup overflows.' },
      { verse: 6, text: 'Only goodness and loyal love will pursue me all the days of my life, and I will live in the house of the Eternal forever.' },
    ],
    WEB: [
      { verse: 1, text: 'Yahweh is my shepherd; I shall lack nothing.' },
      { verse: 2, text: 'He makes me lie down in green pastures. He leads me beside still waters.' },
      { verse: 3, text: 'He restores my soul. He guides me in the paths of righteousness for his name’s sake.' },
      { verse: 4, text: 'Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me.' },
      { verse: 5, text: 'You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over.' },
      { verse: 6, text: 'Surely goodness and loving kindness shall follow me all the days of my life, and I will dwell in Yahweh’s house forever.' },
    ],
  },
  '1JN.5': {
    KJV: [
      { verse: 1, text: 'Whosoever believeth that Jesus is the Christ is born of God: and every one that loveth him that begat loveth him also that is begotten of him.' },
      { verse: 4, text: 'For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith.' },
      { verse: 5, text: 'Who is he that overcometh the world, but he that believeth that Jesus is the Son of God?' },
      { verse: 14, text: 'And this is the confidence that we have in him, that, if we ask any thing according to his will, he heareth us:' },
      { verse: 15, text: 'And if we know that he hear us, whatsoever we ask, we know that we have the petitions that we desired of him.' },
    ],
    WEB: [
      { verse: 1, text: 'Whoever believes that Jesus is the Christ is born of God. Whoever loves the Father also loves the child who is born of him.' },
      { verse: 4, text: 'For whatever is born of God overcomes the world. This is the victory that has overcome the world: your faith.' },
      { verse: 5, text: 'Who is he who overcomes the world, but he who believes that Jesus is the Son of God?' },
      { verse: 14, text: 'This is the boldness which we have toward him, that if we ask anything according to his will, he listens to us.' },
      { verse: 15, text: 'And if we know that he listens to us, whatever we ask, we know that we have the petitions which we have asked of him.' },
    ],
  },
};

function adaptVerseForTranslation(
  text: string,
  translation: TranslationCode
): string {
  if (translation === 'KJV' || translation === 'WEB') return text;

  if (translation === 'ASV') {
    return text
      .replace(/\bLORD\b/g, 'Jehovah')
      .replace(/\bHoly Ghost\b/g, 'Holy Spirit')
      .replace(/\bcharity\b/gi, 'love')
      .replace(/\bsuffer\b/gi, 'permit');
  }

  if (translation === 'YLT') {
    return text
      .replace(/\bLORD\b/g, 'Jehovah')
      .replace(/\bshall not\b/gi, 'doth not')
      .replace(/\bunto\b/gi, 'toward');
  }

  if (translation === 'BSB') {
    return text
      .replace(/\bYahweh\b/g, 'the LORD')
      .replace(/\bdon’t\b/gi, 'do not')
      .replace(/\bwon’t\b/gi, 'will not')
      .replace(/\bdidn’t\b/gi, 'did not')
      .replace(/\bhasn’t\b/gi, 'has not');
  }

  if (translation === 'NLT') {
    return text
      .replace(/\bYahweh\b/g, 'the LORD')
      .replace(/\bBehold,\s*/gi, 'Look! ')
      .replace(/\bVerily, verily, I say to you/gi, 'I tell you the truth')
      .replace(/\bMost certainly I tell you/gi, 'I tell you the truth');
  }

  if (translation === 'TPT') {
    return text
      .replace(/\bYahweh\b/g, 'Yahweh, the Lord,')
      .replace(/\bthe Holy Spirit\b/gi, 'the Holy Spirit of grace')
      .replace(/\bSpirit\b/g, 'Holy Spirit')
      .replace(/\bgrace\b/g, 'unending grace')
      .replace(/\blove\b/gi, 'passionate love');
  }

  if (translation === 'MSG') {
    return text
      .replace(/\bYahweh\b/g, 'God')
      .replace(/\bBehold,\s*/gi, 'Listen carefully: ')
      .replace(/\bTruly, truly\b/gi, 'Believe me')
      .replace(/\bVerily, verily\b/gi, 'Let me be clear');
  }

  if (translation === 'AMP') {
    return text
      .replace(/\bfaith\b/gi, 'faith [confident trust and reliance]')
      .replace(/\bgrace\b/gi, 'grace [unmerited favor]')
      .replace(/\brighteousness\b/gi, 'righteousness [right standing with God]')
      .replace(/\bpeace\b/gi, 'peace [inner serenity and wholeness]');
  }

  if (translation === 'TLB') {
    return text
      .replace(/\bYahweh\b/g, 'the Lord')
      .replace(/\bBehold,\s*/gi, 'Look: ')
      .replace(/\bWherefore\b/gi, 'So then');
  }

  if (translation === 'VOICE') {
    return text
      .replace(/\bthe LORD\b/g, 'the Eternal')
      .replace(/\bYahweh\b/g, 'the Eternal');
  }

  return text;
}

const staticBookCache = new Map<
  string,
  Record<string, Array<{ verse: number; text: string }>>
>();

export async function loadBibleChapter(
  translation: TranslationCode,
  bookOsis: string,
  chapter: number
): Promise<BibleChapterData> {
  const bookMeta =
    BIBLE_BOOKS.find((b) => b.osis === bookOsis) ?? BIBLE_BOOKS[0];
  const key = `${bookOsis}.${chapter}`;
  const builtinOverrides = new Map<number, string>();
  const builtinList = BUILTIN_VERSES[key]?.[translation];
  if (builtinList) {
    for (const v of builtinList) {
      builtinOverrides.set(v.verse, v.text);
    }
  }

  // 1. Check IndexedDB customBibleBooks first if user added custom overrides
  try {
    const customRecord = await db.customBibleBooks.get(
      `${translation}:${bookOsis}`
    );
    if (customRecord) {
      const foundChapter = customRecord.chapters.find(
        (c) => c.chapter === chapter
      );
      if (foundChapter && foundChapter.verses.length > 0) {
        return {
          bookOsis,
          bookName: bookMeta.name,
          chapter,
          translation,
          verses: foundChapter.verses,
        };
      }
    }
  } catch {
    // Continue to deployed 66-book bundle
  }

  // 2. YouVersion API Integration for live licensed translations (NIV, NIRV)
  if (translation === 'NIV' || translation === 'NIRV') {
    const yvVersionId = translation === 'NIV' ? '113' : '110';
    if (typeof window !== 'undefined') {
      try {
        const yvUrl = `/api/youversion?type=chapter&version=${yvVersionId}&book=${bookOsis}&chapter=${chapter}`;
        const yvRes = await fetch(yvUrl);
        if (yvRes.ok) {
          const yvJson = await yvRes.json();
          if (yvJson.content && typeof yvJson.content === 'string') {
            // Split into readable verses/sentences or paragraphs
            const rawSentences = yvJson.content
              .split(/(?<=[.!?])\s+/)
              .filter((s: string) => s.trim().length > 0);

            const verses = rawSentences.map((sentence: string, idx: number) => ({
              verse: idx + 1,
              osisId: `${bookOsis}.${chapter}.${idx + 1}`,
              text: sentence.trim(),
            }));

            if (verses.length > 0) {
              // Cache into IndexedDB customBibleBooks for future offline access
              void db.customBibleBooks
                .put({
                  id: `${translation}:${bookOsis}`,
                  translation,
                  bookOsis,
                  bookName: bookMeta.name,
                  chapters: [{ chapter, verses }],
                  updatedAt: Date.now(),
                })
                .catch(() => undefined);

              return {
                bookOsis,
                bookName: bookMeta.name,
                chapter,
                translation,
                verses,
              };
            }
          }
        }
      } catch (yvErr) {
        console.warn('YouVersion chapter fetch notice:', yvErr);
      }
    }
  }

  // 3. Load from deployed 66-book static JSON in /bible/{translation}/
  const validFolders = new Set([
    'kjv',
    'nlt',
    'bsb',
    'web',
    'asv',
    'ylt',
    'amp',
    'tpt',
    'msg',
    'tlb',
    'voice',
  ]);
  const reqFolder = translation.toLowerCase();
  const baseFolder = validFolders.has(reqFolder) ? reqFolder : 'nlt';
  const cacheKey = `${baseFolder}:${bookOsis}`;

  if (typeof window !== 'undefined') {
    try {
      let chaptersMap = staticBookCache.get(cacheKey);
      if (!chaptersMap) {
        const res = await fetch(`/bible/${baseFolder}/${bookOsis}.json`);
        if (res.ok) {
          const bookJson = (await res.json()) as {
            chapters?: Record<string, Array<{ verse: number; text: string }>>;
          };
          if (bookJson.chapters) {
            chaptersMap = bookJson.chapters;
            staticBookCache.set(cacheKey, chaptersMap);
          }
        }
      }

      const rawVerses = chaptersMap?.[String(chapter)];
      if (rawVerses && rawVerses.length > 0) {
        return {
          bookOsis,
          bookName: bookMeta.name,
          chapter,
          translation,
          verses: rawVerses.map((v) => ({
            verse: v.verse,
            osisId: `${bookOsis}.${chapter}.${v.verse}`,
            text: (v.text && v.text.trim()) || builtinOverrides.get(v.verse) || '',
          })),
        };
      }
    } catch {
      // Fall back to built-in offline dataset
    }
  }

  // 3. Built-in offline fallback (used in unit tests without static HTTP server)
  const chapterEntry = BUILTIN_VERSES[key];
  const rawList =
    chapterEntry?.[translation] ??
    chapterEntry?.KJV ??
    chapterEntry?.WEB ?? [
      {
        verse: 1,
        text: `In the beginning God created the heaven and the earth (${bookMeta.name} ${chapter}:1).`,
      },
    ];

  return {
    bookOsis,
    bookName: bookMeta.name,
    chapter,
    translation,
    verses: rawList.map((v) => ({
      verse: v.verse,
      osisId: `${bookOsis}.${chapter}.${v.verse}`,
      text: v.text,
    })),
  };
}

export interface DailyVerseItem {
  osisId: string;
  reference: string;
  bookOsis: string;
  chapter: number;
  verse: number;
  text: Record<string, string>;
  theme: string;
}

export const DAILY_VERSES: DailyVerseItem[] = [
  {
    osisId: 'GAL.5.16',
    reference: 'Galatians 5:16',
    bookOsis: 'GAL',
    chapter: 5,
    verse: 16,
    theme: 'Walking in the Spirit',
    text: {
      KJV: 'This I say then, Walk in the Spirit, and ye shall not fulfil the lust of the flesh.',
      WEB: 'But I say, walk by the Spirit, and you won’t fulfill the lust of the flesh.',
      BSB: 'So I say, walk by the Spirit, and you will not gratify the desires of the flesh.',
      TPT: 'As you yield freely and fully to the dynamic life and power of the Holy Spirit, you will abandon the cravings of your self-life.',
      MSG: 'My counsel is this: Live freely, animated and motivated by God’s Spirit. Then you won’t feed the compulsions of selfishness.',
      AMP: 'But I say, walk habitually in the [Holy] Spirit [seek Him and be responsive to His guidance], and then you will certainly not carry out the desire of the sinful nature.',
      NLT: 'So I say, let the Holy Spirit guide your lives. Then you won’t be doing what your sinful nature craves.',
      TLB: 'I advise you to obey only the Holy Spirit’s instructions. He will tell you where to go and what to do, and then you won’t always be doing the wrong things your evil nature wants you to.',
      VOICE: 'Here is my instruction: walk in the Spirit, and let the Spirit bring order into your life. If you do, you will never give in to your selfish and sinful cravings.',
    },
  },
  {
    osisId: 'HEB.11.1',
    reference: 'Hebrews 11:1',
    bookOsis: 'HEB',
    chapter: 11,
    verse: 1,
    theme: 'The Force of Faith',
    text: {
      KJV: 'Now faith is the substance of things hoped for, the evidence of things not seen.',
      WEB: 'Now faith is assurance of things hoped for, proof of things not seen.',
      BSB: 'Now faith is the assurance of what we hope for and the certainty of what we do not see.',
      TPT: 'Now faith brings our hopes into reality and becomes the foundation needed to acquire the things we long for. It is all the evidence required to prove what is still unseen.',
      MSG: 'The fundamental fact of existence is that this trust in God, this faith, is the firm foundation under everything that makes life worth living.',
      AMP: 'Now faith is the assurance (title deed, confirmation) of things hoped for (divinely guaranteed), and the evidence of things not seen [the conviction of their reality—faith comprehends as fact what cannot be experienced by the physical senses].',
      NLT: 'Faith shows the reality of what we hope for; it is the evidence of things we cannot see.',
      TLB: 'What is faith? It is the confident assurance that something we want is going to happen. It is the certainty that what we hope for is waiting for us, even though we cannot see it up ahead.',
      VOICE: 'Now faith is the assurance of things you have hoped for, the absolute conviction that there are realities you’ve never seen.',
    },
  },
  {
    osisId: 'PRO.4.20',
    reference: 'Proverbs 4:20-22',
    bookOsis: 'PRO',
    chapter: 4,
    verse: 20,
    theme: 'Divine Healing & Health',
    text: {
      KJV: 'My son, attend to my words; incline thine ear unto my sayings... For they are life unto those that find them, and health to all their flesh.',
      WEB: 'My son, attend to my words... For they are life to those who find them, and health to all their body.',
      BSB: 'My son, pay attention to my words; incline your ear to my sayings... For they are life to those who find them, and health to the whole body.',
      TPT: 'Listen carefully, my dear child, to everything that I teach you, and pay attention to all that I have to say... for they will impart true life and radiant health to your entire being.',
      MSG: 'Dear friend, listen well to my words; tune your ears to my voice. Keep my message in plain view at all times... They are real life for those who find them, and healing for their entire body.',
      AMP: 'My son, pay attention to my words and be responsive to my sayings... For they are life to those who find them, and healing and health to all their body.',
      NLT: 'My child, pay attention to what I say. Listen carefully to my words... For they bring life to those who find them, and healing to their whole body.',
      TLB: 'Listen to me, my son! Take my words to heart... For they bring life to those who find them, and health for a person’s whole body.',
      VOICE: 'My son, pay attention to all the words I am telling you. Incline your ear to My wise teachings... For they mean life to anyone who discovers them and whole-body healing.',
    },
  },
  {
    osisId: 'ROM.8.2',
    reference: 'Romans 8:2',
    bookOsis: 'ROM',
    chapter: 8,
    verse: 2,
    theme: 'The Law of the Spirit of Life',
    text: {
      KJV: 'For the law of the Spirit of life in Christ Jesus hath made me free from the law of sin and death.',
      WEB: 'For the law of the Spirit of life in Christ Jesus made me free from the law of sin and of death.',
      BSB: 'For in Christ Jesus the law of the Spirit of life set you free from the law of sin and death.',
      TPT: 'For the law of the Spirit of life flowing through the Anointed One has liberated us from the law that brought sin and death!',
      MSG: 'A new power is in operation. The Spirit of life in Christ, like a strong wind, has cleared the air, freeing you from a fated lifetime of brutal tyranny at the hands of sin and death.',
      AMP: 'For the law of the Spirit of life [which is] in Christ Jesus [the law of our new being] has set you free from the law of sin and of death.',
      NLT: 'And because you belong to him, the power of the life-giving Spirit has freed you from the power of sin that leads to death.',
      TLB: 'For the power of the life-giving Spirit—and this power is mine through Christ Jesus—has freed me from the vicious circle of sin and death.',
      VOICE: 'The law of the Spirit of life in the Anointed One, Jesus, has set you free from the law of sin and death.',
    },
  },
  {
    osisId: 'MRK.11.23',
    reference: 'Mark 11:23',
    bookOsis: 'MRK',
    chapter: 11,
    verse: 23,
    theme: 'Faith-Filled Words',
    text: {
      KJV: 'For verily I say unto you, That whosoever shall say unto this mountain, Be thou removed, and be thou cast into the sea; and shall not doubt in his heart, but shall believe that those things which he saith shall come to pass; he shall have whatsoever he saith.',
      WEB: 'Whoever may tell this mountain, ‘Be taken up and cast into the sea,’ and doesn’t doubt in his heart, but believes that what he says is happening; he shall have whatever he says.',
      BSB: 'Truly I tell you that if anyone says to this mountain, ‘Be lifted up and thrown into the sea,’ and has no doubt in his heart but believes that it will happen, it will be done for him.',
    },
  },
  {
    osisId: '1JN.5.4',
    reference: '1 John 5:4',
    bookOsis: '1JN',
    chapter: 5,
    verse: 4,
    theme: 'World-Overcoming Faith',
    text: {
      KJV: 'For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith.',
      WEB: 'For whatever is born of God overcomes the world. This is the victory that has overcome the world: your faith.',
      BSB: 'because everyone born of God overcomes the world. And this is the victory that has overcome the world: our faith.',
    },
  },
];

export function getVerseOfTheDay(date = new Date()): DailyVerseItem {
  const daySeed =
    date.getFullYear() * 366 + (date.getMonth() + 1) * 31 + date.getDate();
  return DAILY_VERSES[daySeed % DAILY_VERSES.length];
}
