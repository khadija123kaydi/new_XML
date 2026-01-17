/**
 * ============================================
 * MIDDLEWARE - TRADUCTION AUTOMATIQUE
 * ============================================
 * 
 * Traduit automatiquement les données sortantes
 */

const translationService = require('../services/translationService');

// Cache de traductions pour éviter les appels répétés
const translationCache = new Map();

/**
 * Génère une clé de cache
 */
function getCacheKey(text, targetLang) {
  return `${text}_${targetLang}`;
}

/**
 * Traduit avec cache
 */
async function translateWithCache(text, targetLang) {
  const key = getCacheKey(text, targetLang);
  
  if (translationCache.has(key)) {
    return translationCache.get(key);
  }
  
  const translated = await translationService.translateText(text, targetLang);
  translationCache.set(key, translated);
  
  return translated;
}

/**
 * Middleware qui traduit automatiquement les réponses
 */
async function autoTranslateMiddleware(req, res, next) {
  // Récupérer la langue depuis les headers ou query
  const lang = req.query.lang || req.headers['accept-language']?.split(',')[0]?.substring(0, 2) || 'fr';
  
  // Stocker la langue dans req pour y accéder partout
  req.userLang = lang;
  
  // Intercepter res.json pour traduire avant d'envoyer
  const originalJson = res.json.bind(res);
  
  res.json = async function(data) {
    // Ne traduire que si langue non-française
    if (lang !== 'fr' && data && typeof data === 'object') {
      try {
        data = await translateResponseData(data, lang);
      } catch (error) {
        console.error('Erreur traduction automatique:', error);
      }
    }
    
    return originalJson(data);
  };
  
  next();
}

/**
 * Traduit récursivement les données de réponse
 */
async function translateResponseData(data, lang) {
  if (Array.isArray(data)) {
    return await Promise.all(data.map(item => translateResponseData(item, lang)));
  }
  
  if (data && typeof data === 'object') {
    const translated = { ...data };
    
    // Champs à traduire automatiquement
    const fieldsToTranslate = ['nom', 'prenom', 'motif', 'notes', 'description'];
    
    for (const field of fieldsToTranslate) {
      if (translated[field] && typeof translated[field] === 'string') {
        translated[field] = await translateWithCache(translated[field], lang);
      }
    }
    
    // Traduire les statuts
    if (translated.status) {
      translated.statusLabel = translationService.getStatusTranslation(translated.status, lang);
    }
    
    // Traduire les rôles
    if (translated.role) {
      translated.roleLabel = translationService.getRoleTranslation(translated.role, lang);
    }
    
    return translated;
  }
  
  return data;
}

module.exports = { autoTranslateMiddleware, translateWithCache };
