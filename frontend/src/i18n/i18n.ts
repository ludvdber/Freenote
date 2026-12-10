import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import fr from './fr.json';
import en from './en.json';

/**
 * Robots d'indexation et navigateurs headless (Googlebot, Bingbot, outils d'audit…).
 * Ils annoncent presque tous `en-US` : avec la détection navigateur seule, Google indexait la
 * version ANGLAISE d'un site destiné à des étudiants belges francophones.
 */
const BOT_UA = /bot|crawl|spider|slurp|googleother|google-inspectiontool|lighthouse|headless/i;

export function isBotUserAgent(ua: string): boolean {
  return BOT_UA.test(ua);
}

const detector = new LanguageDetector();
// Langue du navigateur, sauf pour un robot : il retombe sur `fallbackLng` (français). Un choix
// explicite (localStorage, posé par le sélecteur FR/EN) reste prioritaire pour tout le monde.
detector.addDetector({
  name: 'navigatorHuman',
  lookup: () => {
    if (typeof navigator === 'undefined' || isBotUserAgent(navigator.userAgent)) return undefined;
    return [...(navigator.languages ?? []), navigator.language].filter(Boolean);
  },
});

i18n
  .use(detector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
    },
    fallbackLng: 'fr',
    detection: {
      order: ['localStorage', 'navigatorHuman'],
      caches: ['localStorage'],
    },
    // Normalise la langue détectée : un navigateur en "fr-FR"/"fr-BE" doit donner
    // i18n.language === 'fr', sinon toutes les comparaisons strictes (formatDate,
    // legalContent, surlignage FR/EN de la navbar) basculent silencieusement en anglais.
    supportedLngs: ['fr', 'en'],
    load: 'languageOnly',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
