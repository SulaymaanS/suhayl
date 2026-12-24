import type { Method, Prayer } from './times';

interface Name {
  fr: string;
  wo: string;
  ar: string;
}

export const NAMES: Record<Prayer | 'sunrise', Name> = {
  fajr: { fr: 'Fajr', wo: 'Fajar', ar: 'الفجر' },
  sunrise: { fr: 'Lever du soleil', wo: '', ar: 'الشروق' },
  dhuhr: { fr: 'Dhuhr', wo: 'Tisbaar', ar: 'الظهر' },
  asr: { fr: 'Asr', wo: 'Takkusaan', ar: 'العصر' },
  maghrib: { fr: 'Maghrib', wo: 'Timis', ar: 'المغرب' },
  isha: { fr: 'Isha', wo: 'Géewé', ar: 'العشاء' },
};

export const METHOD_NAMES: Record<Method, { angles: string; origin: string }> = {
  mwl: { angles: '18° / 17°', origin: 'Ligue islamique mondiale' },
  isna: { angles: '15° / 15°', origin: 'Amérique du Nord' },
  france: { angles: '12° / 12°', origin: 'Musulmans de France' },
  makkah: { angles: '18,5° / 90 min', origin: 'La Mecque, Umm al-Qura' },
  egypt: { angles: '19,5° / 17,5°', origin: 'Égypte' },
};
