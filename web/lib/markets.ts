/**
 * Mercados europeos (país del proyecto). `location` es el id de geo target de Google Ads que usa DataForSEO
 * y `lang` el idioma de búsqueda. Lo usan el panel y los scrapers (scrapers/src/dataforseo.ts).
 */
export interface Market {
  code: string;
  es: string;
  en: string;
  currency: string;
  location: number;
  lang: string;
}

export const COUNTRIES: Market[] = [
  { code: 'ES', es: 'España', en: 'Spain', currency: 'EUR', location: 2724, lang: 'es' },
  { code: 'PT', es: 'Portugal', en: 'Portugal', currency: 'EUR', location: 2620, lang: 'pt' },
  { code: 'FR', es: 'Francia', en: 'France', currency: 'EUR', location: 2250, lang: 'fr' },
  { code: 'IT', es: 'Italia', en: 'Italy', currency: 'EUR', location: 2380, lang: 'it' },
  { code: 'DE', es: 'Alemania', en: 'Germany', currency: 'EUR', location: 2276, lang: 'de' },
  { code: 'AT', es: 'Austria', en: 'Austria', currency: 'EUR', location: 2040, lang: 'de' },
  { code: 'NL', es: 'Países Bajos', en: 'Netherlands', currency: 'EUR', location: 2528, lang: 'nl' },
  { code: 'BE', es: 'Bélgica', en: 'Belgium', currency: 'EUR', location: 2056, lang: 'nl' },
  { code: 'IE', es: 'Irlanda', en: 'Ireland', currency: 'EUR', location: 2372, lang: 'en' },
  { code: 'GB', es: 'Reino Unido', en: 'United Kingdom', currency: 'GBP', location: 2826, lang: 'en' },
  { code: 'CH', es: 'Suiza', en: 'Switzerland', currency: 'CHF', location: 2756, lang: 'de' },
  { code: 'PL', es: 'Polonia', en: 'Poland', currency: 'PLN', location: 2616, lang: 'pl' },
  { code: 'SE', es: 'Suecia', en: 'Sweden', currency: 'SEK', location: 2752, lang: 'sv' },
  { code: 'DK', es: 'Dinamarca', en: 'Denmark', currency: 'DKK', location: 2208, lang: 'da' },
  { code: 'FI', es: 'Finlandia', en: 'Finland', currency: 'EUR', location: 2246, lang: 'fi' },
  { code: 'NO', es: 'Noruega', en: 'Norway', currency: 'NOK', location: 2578, lang: 'no' },
];

export const marketByCode = (code: string | null | undefined): Market => COUNTRIES.find((c) => c.code === (code ?? 'ES').toUpperCase()) ?? COUNTRIES[0];

/** Sectores: ver lib/taxonomy.ts (cada uno con sus tipos de producto). */
export { VERTICALS } from './taxonomy';
