/**
 * ============================================
 * MIDDLEWARE - GESTION DES ERREURS
 * ============================================
 * 
 * Middleware global pour gérer toutes les erreurs de l'application
 * avec un format de réponse JSON standardisé
 * 
 * @module middleware/errorHandler
 */

/**
 * Classe d'erreur personnalisée pour l'application
 * Permet de créer des erreurs avec un status code HTTP
 */
class AppError extends Error {
  constructor(message, statusCode, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Middleware de gestion des erreurs global
 * Capture et formate toutes les erreurs de l'application
 * 
 * @param {Error} err - L'erreur capturée
 * @param {Object} req - Requête Express
 * @param {Object} res - Réponse Express
 * @param {Function} next - Fonction next (non utilisée mais requise par Express)
 * 
 * @example
 * // Dans server.js ou app.js
 * const { errorHandler } = require('./middleware/errorHandler');
 * app.use(errorHandler);
 */
const errorHandler = (err, req, res, next) => {
  // Copier l'erreur pour éviter de modifier l'objet original
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;
  
  // Déterminer le status code (500 par défaut)
  const statusCode = err.statusCode || err.status || 500;
  
  // Préparer la réponse d'erreur de base
  const errorResponse = {
    success: false,
    status: error.status || 'error',
    message: error.message || 'Erreur interne du serveur',
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method
  };
  
  // ==================== Logs en Mode Développement ====================
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (isDevelopment || process.env.LOG_ERRORS === 'true') {
    // Log coloré de l'erreur dans la console
    console.error('\n' + '='.repeat(70));
    console.error('\x1b[31m%s\x1b[0m', '❌ ERREUR CAPTURÉE');
    console.error('='.repeat(70));
    console.error('\x1b[33m%s\x1b[0m', `📍 Route: ${req.method} ${req.originalUrl}`);
    console.error('\x1b[33m%s\x1b[0m', `⚠️  Status: ${statusCode}`);
    console.error('\x1b[33m%s\x1b[0m', `💬 Message: ${error.message}`);
    
    if (error.details) {
      console.error('\x1b[36m%s\x1b[0m', '📋 Détails:', JSON.stringify(error.details, null, 2));
    }
    
    if (req.body && Object.keys(req.body).length > 0) {
      console.error('\x1b[35m%s\x1b[0m', '📦 Body:', JSON.stringify(req.body, null, 2));
    }
    
    console.error('\x1b[31m%s\x1b[0m', '📚 Stack Trace:');
    console.error(error.stack);
    console.error('='.repeat(70) + '\n');
  }
  
  // ==================== Gestion des Erreurs Spécifiques ====================
  
  // Erreur de validation Mongoose (si MongoDB est utilisé)
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    errorResponse.message = 'Erreur de validation des données';
    errorResponse.details = errors;
    return res.status(400).json(errorResponse);
  }
  
  // Erreur de cast Mongoose (ID invalide)
  if (err.name === 'CastError') {
    errorResponse.message = `Ressource non trouvée avec l'ID: ${err.value}`;
    return res.status(404).json(errorResponse);
  }
  
  // Erreur de clé dupliquée (MongoDB)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    errorResponse.message = `${field} existe déjà`;
    errorResponse.details = { field, value: err.keyValue[field] };
    return res.status(409).json(errorResponse);
  }
  
  // Erreur JWT - Token invalide
  if (err.name === 'JsonWebTokenError') {
    errorResponse.message = 'Token invalide. Veuillez vous reconnecter.';
    return res.status(401).json(errorResponse);
  }
  
  // Erreur JWT - Token expiré
  if (err.name === 'TokenExpiredError') {
    errorResponse.message = 'Votre session a expiré. Veuillez vous reconnecter.';
    return res.status(401).json(errorResponse);
  }
  
  // Erreur XML Parse
  if (err.name === 'XMLParseError' || err.message.includes('XML')) {
    errorResponse.message = 'Erreur lors du traitement des données XML';
    if (isDevelopment) {
      errorResponse.details = err.message;
    }
    return res.status(500).json(errorResponse);
  }
  
  // Erreur de validation XSD
  if (err.name === 'XSDValidationError') {
    errorResponse.message = 'Les données ne respectent pas le schéma de validation';
    errorResponse.details = err.details || err.message;
    return res.status(400).json(errorResponse);
  }
  
  // ==================== Réponse Finale ====================
  
  // En mode développement, inclure la stack trace et les détails
  if (isDevelopment) {
    errorResponse.stack = error.stack;
    if (error.details) {
      errorResponse.details = error.details;
    }
  }
  
  // En production, ne pas exposer les détails sensibles
  if (!isDevelopment && statusCode === 500) {
    errorResponse.message = 'Une erreur est survenue. Veuillez réessayer plus tard.';
  }
  
  // Envoyer la réponse d'erreur
  res.status(statusCode).json(errorResponse);
};

/**
 * Middleware pour gérer les routes non trouvées (404)
 * À utiliser avant le middleware errorHandler
 * 
 * @param {Object} req - Requête Express
 * @param {Object} res - Réponse Express
 * @param {Function} next - Fonction next
 * 
 * @example
 * app.use(notFound);
 * app.use(errorHandler);
 */
const notFound = (req, res, next) => {
  const error = new AppError(
    `Route non trouvée: ${req.method} ${req.originalUrl}`,
    404
  );
  next(error);
};

/**
 * Wrapper asynchrone pour les routes
 * Capture automatiquement les erreurs des fonctions async et les passe à errorHandler
 * 
 * @param {Function} fn - Fonction async du contrôleur
 * @returns {Function} - Middleware Express
 * 
 * @example
 * router.get('/users', asyncHandler(async (req, res) => {
 *   const users = await User.find();
 *   res.json(users);
 * }));
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ==================== Exports ====================
module.exports = {
  errorHandler,
  notFound,
  asyncHandler,
  AppError
};
