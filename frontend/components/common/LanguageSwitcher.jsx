/**
 * ============================================
 * LANGUAGE SWITCHER COMPONENT
 * ============================================
 * 
 * Dropdown pour changer de langue
 * Support FR/AR/EN avec flags
 * Change automatiquement dir="rtl" pour arabe
 */

'use client';

import { useTranslation } from '../../hooks/useTranslation';

export default function LanguageSwitcher() {
  const { locale, changeLocale, locales, localeLabels, localeFlags } = useTranslation();

  return (
    <div className="relative group">
      {/* Current Language Button */}
      <button 
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
        aria-label="Change language"
      >
        <span className="text-xl" role="img" aria-label={localeLabels[locale]}>
          {localeFlags[locale]}
        </span>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
          {localeLabels[locale]}
        </span>
        <svg 
          className="w-4 h-4 text-gray-500 transition-transform group-hover:rotate-180 duration-200" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {/* Dropdown Menu */}
      <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden">
        {locales.map((loc) => (
          <button
            key={loc}
            onClick={() => changeLocale(loc)}
            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150 ${
              locale === loc 
                ? 'bg-primary-50 dark:bg-primary-900 text-primary-600 dark:text-primary-400' 
                : 'text-gray-700 dark:text-gray-200'
            }`}
            aria-label={`Switch to ${localeLabels[loc]}`}
          >
            <span className="text-xl" role="img" aria-label={localeLabels[loc]}>
              {localeFlags[loc]}
            </span>
            <span className="font-medium">{localeLabels[loc]}</span>
            {locale === loc && (
              <svg 
                className="w-5 h-5 ml-auto text-primary-600 dark:text-primary-400" 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path 
                  fillRule="evenodd" 
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                  clipRule="evenodd" 
                />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
