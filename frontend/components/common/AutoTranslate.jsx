/**
 * ============================================
 * COMPOSANT - TRADUCTION AUTOMATIQUE
 * ============================================
 * 
 * Traduit automatiquement le texte selon la langue
 */

import { useState, useEffect } from 'react';
import { useTranslation } from '../../hooks/useTranslation';

export function AutoTranslate({ text, field = 'text', className = '' }) {
  const { locale } = useTranslation();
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
    
    setLoading(true);
    
    // Traduire via API
    fetch('http://localhost:5000/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, targetLang: locale })
    })
      .then(res => res.json())
      .then(data => {
        setTranslated(data.translated || text);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erreur traduction:', error);
        setTranslated(text);
        setLoading(false);
      });
  }, [text, locale]);
  
  if (loading) {
    return <span className={`${className} opacity-50`}>{text}</span>;
  }
  
  return <span className={className}>{translated}</span>;
}

export default AutoTranslate;
