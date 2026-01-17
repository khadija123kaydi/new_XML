/**
 * ============================================
 * ROUTES - TRADUCTION AUTOMATIQUE
 * ============================================
 */

const express = require('express');
const router = express.Router();
const translationService = require('../services/translationService');

/**
 * POST /api/translate
 * Traduit un texte
 */
router.post('/', async (req, res) => {
  try {
    const { text, targetLang = 'ar', sourceLang = 'fr' } = req.body;
    
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Texte requis'
      });
    }
    
    const translated = await translationService.translateText(text, targetLang, sourceLang);
    
    res.json({
      success: true,
      original: text,
      translated,
      targetLang
    });
    
  } catch (error) {
    console.error('Erreur traduction:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la traduction',
      error: error.message
    });
  }
});

/**
 * POST /api/translate/batch
 * Traduit plusieurs textes
 */
router.post('/batch', async (req, res) => {
  try {
    const { texts, targetLang = 'ar' } = req.body;
    
    if (!Array.isArray(texts)) {
      return res.status(400).json({
        success: false,
        message: 'Array de textes requis'
      });
    }
    
    const translations = await Promise.all(
      texts.map(text => translationService.translateText(text, targetLang))
    );
    
    res.json({
      success: true,
      translations
    });
    
  } catch (error) {
    console.error('Erreur traduction batch:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la traduction',
      error: error.message
    });
  }
});

module.exports = router;
