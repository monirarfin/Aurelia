import type { AppLanguage } from '../types';

export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  defaultLang: AppLanguage;
  timezones: string[];
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  {
    code: 'BD',
    name: 'Bangladesh',
    dialCode: '+880',
    defaultLang: 'bn',
    timezones: ['Asia/Dhaka'],
  },
  {
    code: 'IN',
    name: 'India',
    dialCode: '+91',
    defaultLang: 'hi',
    timezones: ['Asia/Kolkata', 'Asia/Calcutta'],
  },
  {
    code: 'PK',
    name: 'Pakistan',
    dialCode: '+92',
    defaultLang: 'ur',
    timezones: ['Asia/Karachi'],
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    dialCode: '+966',
    defaultLang: 'ar',
    timezones: ['Asia/Riyadh'],
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    defaultLang: 'ar',
    timezones: ['Asia/Dubai'],
  },
  {
    code: 'QA',
    name: 'Qatar',
    dialCode: '+974',
    defaultLang: 'ar',
    timezones: ['Asia/Qatar'],
  },
  {
    code: 'KW',
    name: 'Kuwait',
    dialCode: '+965',
    defaultLang: 'ar',
    timezones: ['Asia/Kuwait'],
  },
  {
    code: 'MY',
    name: 'Malaysia',
    dialCode: '+60',
    defaultLang: 'en',
    timezones: ['Asia/Kuala_Lumpur'],
  },
  {
    code: 'SG',
    name: 'Singapore',
    dialCode: '+65',
    defaultLang: 'en',
    timezones: ['Asia/Singapore'],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    defaultLang: 'en',
    timezones: ['Europe/London'],
  },
  {
    code: 'US',
    name: 'United States',
    dialCode: '+1',
    defaultLang: 'en',
    timezones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'],
  },
  {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    defaultLang: 'en',
    timezones: ['America/Toronto', 'America/Vancouver'],
  },
];

export function detectCountryFromBrowser(): CountryOption {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const byTz = COUNTRY_OPTIONS.find((c) => c.timezones.includes(tz));
    if (byTz) return byTz;

    const locale = navigator.language || '';
    const region = locale.split('-')[1]?.toUpperCase();
    const byRegion = COUNTRY_OPTIONS.find((c) => c.code === region);
    if (byRegion) return byRegion;
  } catch {
    // ignore browser detection fallback
  }
  return COUNTRY_OPTIONS[0];
}

export interface ResolvedLocationLanguage {
  code: string;
  languageName: string;
  nativeLabel: string;
  countryLabel: string;
}

const LANGUAGE_INFO_BY_CODE: Record<AppLanguage, { languageName: string; nativeLabel: string }> = {
  bn: { languageName: 'Bengali (Bangla)', nativeLabel: 'বাংলা' },
  hi: { languageName: 'Hindi', nativeLabel: 'हिन्दी' },
  ur: { languageName: 'Urdu', nativeLabel: 'اردو' },
  ar: { languageName: 'Arabic', nativeLabel: 'العربية' },
  en: { languageName: 'English', nativeLabel: 'English' },
};

const GLOBAL_COUNTRY_LANG_MAP: Record<
  string,
  { code: string; languageName: string; nativeLabel: string }
> = {
  bangladesh: { code: 'bn', languageName: 'Bengali (Bangla)', nativeLabel: 'বাংলা' },
  bd: { code: 'bn', languageName: 'Bengali (Bangla)', nativeLabel: 'বাংলা' },
  india: { code: 'hi', languageName: 'Hindi', nativeLabel: 'हिन्दी' },
  in: { code: 'hi', languageName: 'Hindi', nativeLabel: 'हिन्दी' },
  pakistan: { code: 'ur', languageName: 'Urdu', nativeLabel: 'اردو' },
  pk: { code: 'ur', languageName: 'Urdu', nativeLabel: 'اردو' },
  'saudi arabia': { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  sa: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  'united arab emirates': { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  uae: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  ae: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  qatar: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  kuwait: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  egypt: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  oman: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  bahrain: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  jordan: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  iraq: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  morocco: { code: 'ar', languageName: 'Arabic', nativeLabel: 'العربية' },
  malaysia: { code: 'ms', languageName: 'Malay', nativeLabel: 'Bahasa Melayu' },
  indonesia: { code: 'id', languageName: 'Indonesian', nativeLabel: 'Bahasa Indonesia' },
  singapore: { code: 'en', languageName: 'English', nativeLabel: 'English' },
  'united kingdom': { code: 'en', languageName: 'English', nativeLabel: 'English' },
  uk: { code: 'en', languageName: 'English', nativeLabel: 'English' },
  'united states': { code: 'en', languageName: 'English', nativeLabel: 'English' },
  usa: { code: 'en', languageName: 'English', nativeLabel: 'English' },
  canada: { code: 'en', languageName: 'English', nativeLabel: 'English' },
  australia: { code: 'en', languageName: 'English', nativeLabel: 'English' },
  france: { code: 'fr', languageName: 'French', nativeLabel: 'Français' },
  germany: { code: 'de', languageName: 'German', nativeLabel: 'Deutsch' },
  spain: { code: 'es', languageName: 'Spanish', nativeLabel: 'Español' },
  mexico: { code: 'es', languageName: 'Spanish', nativeLabel: 'Español' },
  italy: { code: 'it', languageName: 'Italian', nativeLabel: 'Italiano' },
  portugal: { code: 'pt', languageName: 'Portuguese', nativeLabel: 'Português' },
  brazil: { code: 'pt', languageName: 'Portuguese', nativeLabel: 'Português' },
  japan: { code: 'ja', languageName: 'Japanese', nativeLabel: '日本語' },
  'south korea': { code: 'ko', languageName: 'Korean', nativeLabel: '한국어' },
  korea: { code: 'ko', languageName: 'Korean', nativeLabel: '한국어' },
  china: { code: 'zh', languageName: 'Chinese (Mandarin)', nativeLabel: '中文' },
  turkey: { code: 'tr', languageName: 'Turkish', nativeLabel: 'Türkçe' },
  russia: { code: 'ru', languageName: 'Russian', nativeLabel: 'Русский' },
  thailand: { code: 'th', languageName: 'Thai', nativeLabel: 'ไทย' },
  vietnam: { code: 'vi', languageName: 'Vietnamese', nativeLabel: 'Tiếng Việt' },
  nepal: { code: 'ne', languageName: 'Nepali', nativeLabel: 'नेपाली' },
  'sri lanka': { code: 'si', languageName: 'Sinhala', nativeLabel: 'සිංහල' },
  philippines: { code: 'tl', languageName: 'Filipino (Tagalog)', nativeLabel: 'Filipino' },
  iran: { code: 'fa', languageName: 'Persian (Farsi)', nativeLabel: 'فارسی' },
};

export function resolveLocationLanguage(
  country?: string,
  fallbackLang: AppLanguage = 'bn'
): ResolvedLocationLanguage {
  const trimmedCountry = (country || '').trim();
  const normalized = trimmedCountry.toLowerCase();

  if (normalized) {
    if (GLOBAL_COUNTRY_LANG_MAP[normalized]) {
      return {
        ...GLOBAL_COUNTRY_LANG_MAP[normalized],
        countryLabel: trimmedCountry,
      };
    }
    const matchedOption = COUNTRY_OPTIONS.find(
      (c) => c.name.toLowerCase() === normalized || c.code.toLowerCase() === normalized
    );
    if (matchedOption) {
      const info = LANGUAGE_INFO_BY_CODE[matchedOption.defaultLang];
      return {
        code: matchedOption.defaultLang,
        languageName: info.languageName,
        nativeLabel: info.nativeLabel,
        countryLabel: matchedOption.name,
      };
    }
    return {
      code: normalized.slice(0, 12),
      languageName: `the primary native language of ${trimmedCountry}`,
      nativeLabel: trimmedCountry,
      countryLabel: trimmedCountry,
    };
  }

  const detected = detectCountryFromBrowser();
  const fallback = LANGUAGE_INFO_BY_CODE[detected.defaultLang] || LANGUAGE_INFO_BY_CODE[fallbackLang];
  return {
    code: detected.defaultLang || fallbackLang,
    languageName: fallback.languageName,
    nativeLabel: fallback.nativeLabel,
    countryLabel: detected.name,
  };
}

