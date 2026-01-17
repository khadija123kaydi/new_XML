/**
 * ============================================
 * I18N HOOK & PROVIDER
 * ============================================
 * 
 * Hook for translations and language switching
 */

'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { i18nConfig } from '../i18n/config';

// Import translations
import frTranslations from '../i18n/fr.json';
import arTranslations from '../i18n/ar.json';
import enTranslations from '../i18n/en.json';

const translations = {
  fr: frTranslations,
  ar: arTranslations,
  en: enTranslations,
};

// Create context
const I18nContext = createContext(undefined);

/**
 * I18n Provider Component
 */
export function I18nProvider({ children }) {
  const [locale, setLocale] = useState(i18nConfig.defaultLocale);
  const [isRTL, setIsRTL] = useState(false);

  // Load locale from localStorage on mount
  useEffect(() => {
    const savedLocale = localStorage.getItem('locale');
    if (savedLocale && i18nConfig.locales.includes(savedLocale)) {
      setLocale(savedLocale);
    }
  }, []);

  // Update RTL and document attributes when locale changes
  useEffect(() => {
    const rtl = i18nConfig.rtlLocales.includes(locale);
    setIsRTL(rtl);
    
    // Update document attributes
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    
    // Save to localStorage
    localStorage.setItem('locale', locale);
  }, [locale]);

  /**
   * Get translation by key
   * Supports nested keys with dot notation (e.g., "common.save")
   */
  const t = (key) => {
    const keys = key.split('.');
    let value = translations[locale];
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to default locale
        value = translations[i18nConfig.defaultLocale];
        for (const k2 of keys) {
          if (value && typeof value === 'object' && k2 in value) {
            value = value[k2];
          } else {
            return key; // Return key if not found
          }
        }
        break;
      }
    }
    
    return typeof value === 'string' ? value : key;
  };

  /**
   * Change current locale
   */
  const changeLocale = (newLocale) => {
    if (i18nConfig.locales.includes(newLocale)) {
      setLocale(newLocale);
    }
  };

  /**
   * Translate with automatic fallback for common phrases
   */
  const translate = (text) => {
    // If it's a key (contains dots), use t()
    if (typeof text === 'string' && text.includes('.')) {
      return t(text);
    }
    // Otherwise return as is (will be auto-translated by CSS if needed)
    return text;
  };

  // Helper functions for dates
  const getDayName = (dayIndex, short = true) => {
    const daysShort = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const daysLong = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const key = short ? `days.short.${daysShort[dayIndex]}` : `days.long.${daysLong[dayIndex]}`;
    return t(key);
  };

  const getMonthName = (monthIndex, short = false) => {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const monthsLong = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const key = short ? `months.short.${months[monthIndex]}` : `months.long.${monthsLong[monthIndex]}`;
    return t(key);
  };

  const value = {
    locale,
    t,
    translate,
    changeLocale,
    isRTL,
    getDayName,
    getMonthName,
    locales: i18nConfig.locales,
    localeLabels: i18nConfig.localeLabels,
    localeFlags: i18nConfig.localeFlags,
  };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

/**
 * Hook to use translations
 * 
 * @returns {Object} { locale, t, changeLocale, isRTL }
 * 
 * @example
 * const { t, changeLocale } = useTranslation();
 * return <button>{t('common.save')}</button>;
 */
export function useTranslation() {
  const context = useContext(I18nContext);
  
  if (context === undefined) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  
  return context;
}
