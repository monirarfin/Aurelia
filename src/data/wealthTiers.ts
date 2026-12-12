import type { AppLanguage, UserProfile } from '../types';

export type WealthTierId =
  | 'bronze_patron'
  | 'silver_elite'
  | 'gold_sovereign'
  | 'emerald_baron'
  | 'sapphire_duke'
  | 'obsidian_imperator'
  | 'titanium_legend'
  | 'zirconium_apex';

export interface WealthTier {
  level: number;
  id: WealthTierId;
  minCoins: number;
  requireSpend: boolean;
  names: Record<AppLanguage, string>;
  perks: Record<AppLanguage, string>;
  accentHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  ringClass: string;
}

export const WEALTH_TIERS: WealthTier[] = [
  {
    level: 1,
    id: 'bronze_patron',
    minCoins: 500,
    requireSpend: false,
    names: {
      en: 'Bronze Aureate',
      bn: 'ব্রোঞ্জ অরিয়েট',
      hi: 'ब्रॉन्ज़ ऑरिएट',
      ur: 'برونز اوریٹ',
      ar: 'برونز أوريت',
    },
    perks: {
      en: 'Entry Elite badge unlocked at 500+ coins bought or spent',
      bn: '৫০০+ কয়েন কিনলে বা খরচ করলেই এলিট স্ট্যাটাস শুরু',
      hi: '500+ कॉइन खरीदने या खर्च करने पर एलीट बैज',
      ur: '500+ کوائنز خریدنے یا خرچ کرنے پر ایلیٹ بیج',
      ar: 'شارة النخبة الأولى عند شراء أو إنفاق 500+ عملة',
    },
    accentHex: '#D97706',
    badgeBgClass: 'bg-gradient-to-r from-amber-950/90 via-amber-800/70 to-amber-950/90',
    badgeTextClass: 'text-amber-200',
    badgeBorderClass: 'border-amber-500/60',
    ringClass: 'ring-1 ring-amber-500/40',
  },
  {
    level: 2,
    id: 'silver_elite',
    minCoins: 2000,
    requireSpend: true,
    names: {
      en: 'Sterling Elite',
      bn: 'স্টার্লিং এলিট',
      hi: 'स्टर्लिंग एलीट',
      ur: 'سٹرلنگ ایلیٹ',
      ar: 'ستيرلنغ إيليت',
    },
    perks: {
      en: '2,000+ coins gifted or spent · Sterling silver crest on profile',
      bn: '২,০০০+ কয়েন কিনে খরচ/গিফট করলে স্টার্লিং সিলভার ব্যাজ',
      hi: '2,000+ कॉइन खर्च/गिफ्ट करने पर स्टर्लिंग सिल्वर बैज',
      ur: '2,000+ کوائنز خرچ/تحفہ دینے پر سٹرلنگ سلور بیج',
      ar: 'إنفاق 2,000+ عملة يفتح شارة الفضة الفاخرة',
    },
    accentHex: '#CBD5E1',
    badgeBgClass: 'bg-gradient-to-r from-slate-900 via-slate-700/80 to-slate-900',
    badgeTextClass: 'text-slate-100',
    badgeBorderClass: 'border-slate-300/60',
    ringClass: 'ring-1 ring-slate-300/50',
  },
  {
    level: 3,
    id: 'gold_sovereign',
    minCoins: 5000,
    requireSpend: true,
    names: {
      en: 'Royal Gold',
      bn: 'রয়্যাল গোল্ড',
      hi: 'रॉयल गोल्ड',
      ur: 'رائل گولڈ',
      ar: 'الذهب الملكي',
    },
    perks: {
      en: '5,000+ coins spent · Luminous 24K Gold crown & live chat highlight',
      bn: '৫,০০০+ কয়েন খরচ/গিফটে ২৪কে রয়্যাল গোল্ড ক্রাউন ব্যাজ',
      hi: '5,000+ कॉइन खर्च पर रॉयल गोल्ड क्राउन बैज',
      ur: '5,000+ کوائنز خرچ پر رائل گولڈ کراؤن بیج',
      ar: 'إنفاق 5,000+ عملة يفتح تاج الذهب الملكي',
    },
    accentHex: '#F5C542',
    badgeBgClass: 'bg-gradient-to-r from-amber-950 via-yellow-600/35 to-amber-950',
    badgeTextClass: 'text-[#F5C542]',
    badgeBorderClass: 'border-[#F5C542]/75',
    ringClass: 'ring-1 ring-[#F5C542]/60',
  },
  {
    level: 4,
    id: 'emerald_baron',
    minCoins: 10000,
    requireSpend: true,
    names: {
      en: 'Emerald Baron',
      bn: 'এমেরাল্ড ব্যারন',
      hi: 'एमराल्ड बैरन',
      ur: 'ایمرالڈ بیرن',
      ar: 'بارون الزمرد',
    },
    perks: {
      en: '10,000+ coins spent · Imperial Emerald gem crest across discovery & live',
      bn: '১০,০০০+ কয়েন খরচ/গিফটে ইম্পেরিয়াল এমেরাল্ড জেম ব্যাজ',
      hi: '10,000+ कॉइन खर्च पर इम्पीरियल एमराल्ड बैज',
      ur: '10,000+ کوائنز خرچ پر ایمرالڈ جیم بیج',
      ar: 'إنفاق 10,000+ عملة يفتح وسام الزمرد الإمبراطوري',
    },
    accentHex: '#10B981',
    badgeBgClass: 'bg-gradient-to-r from-emerald-950 via-emerald-700/45 to-emerald-950',
    badgeTextClass: 'text-emerald-200',
    badgeBorderClass: 'border-emerald-400/75',
    ringClass: 'ring-1 ring-emerald-400/60',
  },
  {
    level: 5,
    id: 'sapphire_duke',
    minCoins: 30000,
    requireSpend: true,
    names: {
      en: 'Sapphire Duke',
      bn: 'স্যাফায়ার ডিউক',
      hi: 'सैफायर ड्यूक',
      ur: 'سیفائر ڈیوک',
      ar: 'دوق الياقوت',
    },
    perks: {
      en: '30,000+ coins spent · Royal Cobalt Sapphire crest & high-roller frame',
      bn: '৩০,০০০+ কয়েন খরচ/গিফটে রয়্যাল স্যাফায়ার ডিউক ব্যাজ',
      hi: '30,000+ कॉइन खर्च पर रॉयल सैफायर ड्यूक बैज',
      ur: '30,000+ کوائنز خرچ پر رائل سیفائر بیج',
      ar: 'إنفاق 30,000+ عملة يفتح وسام الياقوت الملكي',
    },
    accentHex: '#38BDF8',
    badgeBgClass: 'bg-gradient-to-r from-sky-950 via-cyan-700/45 to-indigo-950',
    badgeTextClass: 'text-sky-200',
    badgeBorderClass: 'border-sky-400/80',
    ringClass: 'ring-1 ring-sky-400/65',
  },
  {
    level: 6,
    id: 'obsidian_imperator',
    minCoins: 70000,
    requireSpend: true,
    names: {
      en: 'Obsidian Imperator',
      bn: 'অবসিডিয়ান ইম্পেরাটর',
      hi: 'ओब्सीडियन इम्पेरेटर',
      ur: 'اوبسیڈین امپریٹر',
      ar: 'إمبراطور الأوبسيديان',
    },
    perks: {
      en: '70,000+ coins spent · Crimson-Obsidian crest with VIP presence glow',
      bn: '৭০,০০০+ কয়েন খরচ/গিফটে ক্রিমসন-অবসিডিয়ান ইম্পেরাটর ব্যাজ',
      hi: '70,000+ कॉइन खर्च पर क्रिमसन-ओब्सीडियन इम्पेरेटर बैज',
      ur: '70,000+ کوائنز خرچ پر اوبسیڈین امپریٹر بیج',
      ar: 'إنفاق 70,000+ عملة يفتح شارة الأوبسيديان الإمبراطوري',
    },
    accentHex: '#FB7185',
    badgeBgClass: 'bg-gradient-to-r from-rose-950 via-rose-700/50 to-zinc-950',
    badgeTextClass: 'text-rose-200',
    badgeBorderClass: 'border-rose-400/80',
    ringClass: 'ring-2 ring-rose-400/60',
  },
  {
    level: 7,
    id: 'titanium_legend',
    minCoins: 100000,
    requireSpend: true,
    names: {
      en: 'Titanium Monarch',
      bn: 'টাইটানিয়াম মনার্ক',
      hi: 'टाइटेनियम मोनार्क',
      ur: 'ٹائٹینیم مونارک',
      ar: 'ملك التيتانيوم',
    },
    perks: {
      en: '100,000+ coins spent · Brushed Titanium crest & prestigious live entrance',
      bn: '১,০০,০০০+ কয়েন পার হলে টাইটানিয়াম মনার্ক এলিট ক্রাউন',
      hi: '1,00,000+ कॉइन खर्च पर टाइटेनियम मोनार्क एलीट बैज',
      ur: '1,00,000+ کوائنز پر ٹائٹینیم مونارک ایلیٹ بیج',
      ar: 'تجاوز 100,000 عملة يفتح تاج التيتانيوم الفاخر',
    },
    accentHex: '#A5B4FC',
    badgeBgClass: 'bg-gradient-to-r from-slate-900 via-indigo-800/65 to-slate-800',
    badgeTextClass: 'text-indigo-100',
    badgeBorderClass: 'border-indigo-300/85',
    ringClass: 'ring-2 ring-indigo-300/75',
  },
  {
    level: 8,
    id: 'zirconium_apex',
    minCoins: 200000,
    requireSpend: true,
    names: {
      en: 'Zirconium Apex',
      bn: 'জিরকোনিয়াম অ্যাপেক্স',
      hi: 'ज़िरकोनियम एपेक्स',
      ur: 'زرکونیم ایپیکس',
      ar: 'قمة الزركونيوم',
    },
    perks: {
      en: '200,000+ coins spent · Ultra-rare Prismatic Zirconium pinnacle emblem',
      bn: '২,০০,০০০+ কয়েন পার হলে সর্বোচ্চ বিরল জিরকোনিয়াম অ্যাপেক্স ব্যাজ',
      hi: '2,00,000+ कॉइन खर्च पर सर्वोच्च ज़िरकोनियम एपेक्स बैज',
      ur: '2,00,000+ کوائنز پر سب سے نایاب زرکونیم ایپیکس بیج',
      ar: 'تجاوز 200,000 عملة يفتح أندر وسام زركونيوم الأسطوري',
    },
    accentHex: '#22D3EE',
    badgeBgClass: 'bg-gradient-to-r from-cyan-950 via-fuchsia-800/55 to-amber-900/70',
    badgeTextClass: 'text-cyan-100',
    badgeBorderClass: 'border-cyan-300',
    ringClass: 'ring-2 ring-cyan-300/85',
  },
];

export interface WealthProgressSummary {
  totalSpent: number;
  totalGifted: number;
  totalPurchased: number;
  wealthScore: number;
  currentTier: WealthTier | null;
  nextTier: WealthTier;
  progressPercent: number;
  coinsToNext: number;
}

export function computeWealthFromNumbers(
  totalSpent = 0,
  totalPurchased = 0,
  totalGifted = 0
): WealthProgressSummary {
  const safeSpent = Math.max(0, Math.floor(totalSpent));
  const safePurchased = Math.max(0, Math.floor(totalPurchased));
  const safeGifted = Math.max(0, Math.floor(totalGifted));

  // Level 1 (500) unlocks on 500+ purchased OR spent; Levels 2–8 unlock strictly on real coins spent/gifted
  const wealthScore = safeSpent >= 500 ? safeSpent : safePurchased >= 500 ? 500 : safeSpent;

  let currentTier: WealthTier | null = null;
  for (const tier of WEALTH_TIERS) {
    const qualified = tier.requireSpend
      ? safeSpent >= tier.minCoins
      : safeSpent >= tier.minCoins || safePurchased >= tier.minCoins;
    if (qualified) {
      currentTier = tier;
    }
  }

  const currentIdx = currentTier ? WEALTH_TIERS.findIndex((t) => t.id === currentTier.id) : -1;
  const nextTier =
    currentIdx + 1 < WEALTH_TIERS.length
      ? WEALTH_TIERS[currentIdx + 1]
      : WEALTH_TIERS[WEALTH_TIERS.length - 1];

  if (currentTier && currentIdx === WEALTH_TIERS.length - 1) {
    return {
      totalSpent: safeSpent,
      totalGifted: safeGifted,
      totalPurchased: safePurchased,
      wealthScore,
      currentTier,
      nextTier,
      progressPercent: 100,
      coinsToNext: 0,
    };
  }

  const metricForNext = nextTier.requireSpend ? safeSpent : Math.max(safeSpent, safePurchased);
  const prevFloor = currentTier ? currentTier.minCoins : 0;
  const span = Math.max(1, nextTier.minCoins - prevFloor);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((metricForNext - prevFloor) / span) * 100))
  );
  const coinsToNext = Math.max(0, nextTier.minCoins - metricForNext);

  return {
    totalSpent: safeSpent,
    totalGifted: safeGifted,
    totalPurchased: safePurchased,
    wealthScore,
    currentTier,
    nextTier,
    progressPercent,
    coinsToNext,
  };
}

export function getUserWealthStatus(profile: Pick<
  UserProfile,
  'totalCoinsSpent' | 'totalCoinsPurchased' | 'totalGiftsSentCoins'
>): WealthProgressSummary {
  return computeWealthFromNumbers(
    profile.totalCoinsSpent || 0,
    profile.totalCoinsPurchased || 0,
    profile.totalGiftsSentCoins || 0
  );
}
