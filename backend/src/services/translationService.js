/**
 * ============================================
 * SERVICE DE TRADUCTION AUTOMATIQUE
 * ============================================
 * 
 * Translittération et traduction automatique
 * FR → AR, EN → AR, etc.
 */

const axios = require('axios');

class TranslationService {
  /**
   * Translittère un texte français vers l'arabe (phonétique)
   * Ex: "Mohamed Alami" → "محمد العلمي"
   */
  transliterateToArabic(text) {
    if (!text) return '';
    
    // Mapping phonétique français → arabe
    const phoneticMap = {
      // Voyelles
      'a': 'ا', 'â': 'آ', 'e': 'ي', 'é': 'ي', 'è': 'ي', 'ê': 'ي',
      'i': 'ي', 'î': 'ي', 'o': 'و', 'ô': 'و', 'u': 'و', 'û': 'و',
      
      // Consonnes
      'b': 'ب', 'c': 'ك', 'd': 'د', 'f': 'ف', 'g': 'ج', 'h': 'ه',
      'j': 'ج', 'k': 'ك', 'l': 'ل', 'm': 'م', 'n': 'ن', 'p': 'ب',
      'q': 'ق', 'r': 'ر', 's': 'س', 't': 'ت', 'v': 'ف', 'w': 'و',
      'x': 'كس', 'y': 'ي', 'z': 'ز',
      
      // Digraphes spéciaux
      'ch': 'ش', 'kh': 'خ', 'gh': 'غ', 'th': 'ث', 'dh': 'ذ',
      'sh': 'ش', 'ou': 'و', 'ai': 'اي', 'ei': 'اي'
    };
    
    let result = text.toLowerCase();
    
    // Remplacer les digraphes d'abord
    result = result.replace(/ch/g, 'ش')
                   .replace(/kh/g, 'خ')
                   .replace(/gh/g, 'غ')
                   .replace(/sh/g, 'ش')
                   .replace(/th/g, 'ث')
                   .replace(/dh/g, 'ذ')
                   .replace(/ou/g, 'و')
                   .replace(/ai/g, 'اي')
                   .replace(/ei/g, 'اي');
    
    // Remplacer les caractères simples
    for (const [latin, arabic] of Object.entries(phoneticMap)) {
      if (latin.length === 1) {
        result = result.replace(new RegExp(latin, 'g'), arabic);
      }
    }
    
    // Nettoyer les caractères non arabes restants
    result = result.replace(/[^ا-ي\s]/g, '');
    
    return result.trim();
  }
  
  /**
   * Traduction de texte via API (Google Translate gratuit)
   * Utilise l'API publique non officielle
   */
  async translateText(text, targetLang = 'ar', sourceLang = 'auto') {
    if (!text) return '';
    
    try {
      // API Google Translate (non officielle, gratuite)
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      
      const response = await axios.get(url, { timeout: 3000 });
      
      if (response.data && response.data[0]) {
        return response.data[0].map(item => item[0]).join('');
      }
      
      // Fallback : translittération
      return this.transliterateToArabic(text);
      
    } catch (error) {
      console.warn('⚠️ Traduction API échouée, utilisation de la translittération:', error.message);
      // Fallback : translittération phonétique
      return this.transliterateToArabic(text);
    }
  }
  
  /**
   * Traduit un objet avec plusieurs champs
   */
  async translateObject(obj, fieldsToTranslate, targetLang = 'ar') {
    const translations = {};
    
    for (const field of fieldsToTranslate) {
      if (obj[field]) {
        translations[`${field}_ar`] = await this.translateText(obj[field], targetLang);
        translations[`${field}_en`] = await this.translateText(obj[field], 'en', 'fr');
      }
    }
    
    return { ...obj, ...translations };
  }
  
  /**
   * Traduit un nom complet (prénom + nom)
   */
  async translateFullName(prenom, nom, targetLang = 'ar') {
    const prenomTranslated = await this.translateText(prenom, targetLang);
    const nomTranslated = await this.translateText(nom, targetLang);
    
    return {
      prenom_ar: prenomTranslated,
      nom_ar: nomTranslated,
      prenom_en: await this.translateText(prenom, 'en', 'fr'),
      nom_en: await this.translateText(nom, 'en', 'fr')
    };
  }
  
  /**
   * Détecte la langue d'un texte
   */
  detectLanguage(text) {
    if (!text) return 'fr';
    
    // Détecter l'arabe
    if (/[\u0600-\u06FF]/.test(text)) {
      return 'ar';
    }
    
    // Par défaut français
    return 'fr';
  }
  
  /**
   * Obtient la version traduite d'un champ selon la langue
   */
  getTranslatedField(obj, fieldName, lang) {
    if (lang === 'ar' && obj[`${fieldName}_ar`]) {
      return obj[`${fieldName}_ar`];
    }
    
    if (lang === 'en' && obj[`${fieldName}_en`]) {
      return obj[`${fieldName}_en`];
    }
    
    // Fallback : version originale
    return obj[fieldName] || '';
  }
  
  /**
   * Traductions de statuts prédéfinis
   */
  getStatusTranslation(status, lang) {
    const translations = {
      'en_attente': {
        fr: 'En attente',
        en: 'Pending',
        ar: 'قيد الانتظار'
      },
      'confirme': {
        fr: 'Confirmé',
        en: 'Confirmed',
        ar: 'مؤكد'
      },
      'termine': {
        fr: 'Terminé',
        en: 'Completed',
        ar: 'منتهي'
      },
      'annule': {
        fr: 'Annulé',
        en: 'Cancelled',
        ar: 'ملغى'
      }
    };
    
    return translations[status]?.[lang] || status;
  }
  
  /**
   * Traductions de rôles prédéfinis
   */
  getRoleTranslation(role, lang) {
    const translations = {
      'admin': {
        fr: 'Administrateur',
        en: 'Administrator',
        ar: 'مسؤول'
      },
      'medecin': {
        fr: 'Médecin',
        en: 'Doctor',
        ar: 'طبيب'
      },
      'secretaire': {
        fr: 'Secrétaire',
        en: 'Secretary',
        ar: 'سكرتير'
      },
      'patient': {
        fr: 'Patient',
        en: 'Patient',
        ar: 'مريض'
      }
    };
    
    return translations[role]?.[lang] || role;
  }
}

module.exports = new TranslationService();
