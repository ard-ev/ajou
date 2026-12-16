import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import de from './locales/de';
import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import it from './locales/it';

export const LANGUAGES = ['en', 'de', 'es', 'it', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];
export type LanguageSetting = Language | 'system';

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  it: 'Italiano',
  fr: 'Français',
};

export function systemLanguage(): Language {
  for (const l of getLocales()) {
    const code = (l.languageCode ?? '').toLowerCase();
    if ((LANGUAGES as readonly string[]).includes(code)) return code as Language;
  }
  return 'en';
}

export function resolveLanguage(setting: LanguageSetting): Language {
  return setting === 'system' ? systemLanguage() : setting;
}

// eslint-disable-next-line import/no-named-as-default-member
i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    de: { translation: de },
    es: { translation: es },
    it: { translation: it },
    fr: { translation: fr },
  },
  lng: systemLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

/** Prompt of the day. Pass the language from useTranslation so a component re-renders when it changes. */
export function dailyPrompt(dayIndex: number, lng: string = i18n.language): string {
  // eslint-disable-next-line import/no-named-as-default-member
  const list = i18n.t('prompts', { lng, returnObjects: true }) as unknown as string[];
  return list[dayIndex % list.length];
}

/** Home headline for the day (two lines), rotates through the list. */
export function dailyHeadline(dayIndex: number, lng: string = i18n.language): [string, string] {
  // eslint-disable-next-line import/no-named-as-default-member
  const list = i18n.t('headlines', { lng, returnObjects: true }) as unknown as [string, string][];
  return Array.isArray(list) && list.length ? list[dayIndex % list.length] : ['', ''];
}

/** True if `text` is one of the built-in prompts in any language. */
export function isKnownPrompt(text: string): boolean {
  return Object.keys(i18n.options.resources ?? {}).some((lng) =>
    // eslint-disable-next-line import/no-named-as-default-member
    (i18n.t('prompts', { lng, returnObjects: true }) as unknown as string[]).includes(text),
  );
}

export default i18n;
