/**
 * ============================================
 * I18N CONFIGURATION
 * ============================================
 * 
 * Configuration for internationalization
 * Supports: French (fr), Arabic (ar), English (en)
 */

export const i18nConfig = {
  // Available locales
  locales: ['fr', 'ar', 'en'],
  
  // Default locale
  defaultLocale: 'fr',
  
  // Locale labels
  localeLabels: {
    fr: 'Français',
    ar: 'العربية',
    en: 'English',
  },
  
  // Locale flags (emoji)
  localeFlags: {
    fr: '🇫🇷',
    ar: '🇲🇦',
    en: '🇬🇧',
  },
  
  // RTL languages
  rtlLocales: ['ar'],
  
  // Fallback locale
  fallbackLocale: 'fr',
};

export default i18nConfig;
