/**
 * ============================================
 * HOOK - TRADUCTION AUTOMATIQUE
 * ============================================
 */

import { useState, useEffect } from 'react';
import { useI18n } from '../contexts/I18nContext';

// Cache local pour éviter les appels répétés
const translationCache = new Map();

function getCacheKey(text, lang) {
  return `${text}_${lang}`;
}

export function useAutoTranslate(text) {
  const { locale, translateDynamic } = useI18n();
  const [translated, setTranslated] = useState(text);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    if (!text) {
      setTranslated('');
      return;
    }
    
    if (locale === 'fr') {
      setTranslated(text);
      return;
    }
    
    // Vérifier le cache
    const cacheKey = getCacheKey(text, locale);
    if (translationCache.has(cacheKey)) {
      setTranslated(translationCache.get(cacheKey));
      return;
    }
    
    setLoading(true);
    translateDynamic(text)
      .then(result => {
        translationCache.set(cacheKey, result);
        setTranslated(result);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erreur traduction:', error);
        setTranslated(text);
        setLoading(false);
      });
  }, [text, locale]);
  
  return { translated, loading, isTranslated: locale !== 'fr' };
}

/**
 * Hook pour traduire plusieurs textes
 */
export function useAutoTranslateBatch(texts) {
  const { locale } = useI18n();
  const [translations, setTranslations] = useState(texts);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    if (!texts || !texts.length || locale === 'fr') {
      setTranslations(texts);
      return;
    }
    
    setLoading(true);
    
    fetch('http://localhost:5000/api/translate/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, targetLang: locale })
    })
      .then(res => res.json())
      .then(data => {
        setTranslations(data.translations || texts);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erreur traduction batch:', error);
        setTranslations(texts);
        setLoading(false);
      });
  }, [texts, locale]);
  
  return { translations, loading };
}

export default useAutoTranslate;
