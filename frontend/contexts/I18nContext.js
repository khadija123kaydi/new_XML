/**
 * ============================================
 * CONTEXTE I18N MULTILINGUE avec RTL
 * ============================================
 */

import { createContext, useContext, useState, useEffect } from 'react';
import fr from '../i18n/fr.json';
import en from '../i18n/en.json';
import ar from '../i18n/ar.json';

const I18nContext = createContext();

export function I18nProvider({ children }) {
  const [locale, setLocale] = useState('fr');
  const [isRTL, setIsRTL] = useState(false);
  
  useEffect(() => {
    // Charger la langue depuis localStorage
    const savedLocale = localStorage.getItem('locale') || 'fr';
    setLocale(savedLocale);
    updateDirection(savedLocale);
  }, []);
  
  const updateDirection = (lang) => {
    const rtl = lang === 'ar';
    setIsRTL(rtl);
    
    // Appliquer RTL au document HTML
    if (typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
      
      // Ajouter une classe pour CSS spécifique RTL
      if (rtl) {
        document.body.classList.add('rtl');
        document.body.classList.remove('ltr');
      } else {
        document.body.classList.add('ltr');
        document.body.classList.remove('rtl');
      }
    }
  };
  
  const changeLocale = (newLocale) => {
    setLocale(newLocale);
    localStorage.setItem('locale', newLocale);
    updateDirection(newLocale);
    
    // Recharger la page pour appliquer les traductions partout
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };
  
  const translations = {
    fr,
    en,
    ar
  };
  
  const t = (key) => {
    const keys = key.split('.');
    let value = translations[locale];
    
    for (const k of keys) {
      value = value?.[k];
    }
    
    return value || key;
  };
  
  /**
   * Traduit du texte dynamique (du serveur)
   */
  const translateDynamic = async (text, field = 'text') => {
    if (!text || locale === 'fr') return text;
    
    try {
      const response = await fetch(`http://localhost:5000/api/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLang: locale })
      });
      
      const data = await response.json();
      return data.translated || text;
    } catch (error) {
      console.error('Erreur traduction:', error);
      return text;
    }
  };
  
  return (
    <I18nContext.Provider value={{ 
      locale, 
      changeLocale, 
      t, 
      isRTL,
      translateDynamic 
    }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    // Fallback si utilisé en dehors du provider
    return {
      locale: 'fr',
      changeLocale: () => {},
      t: (key) => key,
      isRTL: false,
      translateDynamic: (text) => text
    };
  }
  return context;
}
