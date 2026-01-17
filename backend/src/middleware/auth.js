/**
 * ============================================
 * MIDDLEWARE - AUTHENTIFICATION JWT
 * ============================================
 * 
 * Middleware pour vérifier et valider les tokens JWT
 * 
 * @module middleware/auth
 */

const jwt = require('jsonwebtoken');
const colors = require('colors');

/**
 * Middleware d'authentification JWT
 * 
 * Vérifie le token JWT dans le header Authorization
 * Décode le token et ajoute les informations utilisateur à req.user
 * 
 * @param {Object} req - Requête Express
 * @param {Object} res - Réponse Express
 * @param {Function} next - Fonction next
 * 
 * @example
 * router.get('/protected', authMiddleware, (req, res) => {
 *   res.json({ user: req.user });
 * });
 */
const authMiddleware = (req, res, next) => {
  try {
    // Récupérer le header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      console.log(colors.yellow('⚠️  Aucun token fourni'));
      return res.status(401).json({
        success: false,
        message: 'Authentification requise. Aucun token fourni.'
      });
    }
    
    // Vérifier le format "Bearer <token>"
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      console.log(colors.yellow('⚠️  Format de token invalide'));
      return res.status(401).json({
        success: false,
        message: 'Format de token invalide. Utilisez: Bearer <token>'
      });
    }
    
    const token = parts[1];
    
    // Vérifier que le secret JWT est configuré
    if (!process.env.JWT_SECRET) {
      console.error(colors.red('❌ JWT_SECRET non configuré'));
      return res.status(500).json({
        success: false,
        message: 'Erreur de configuration du serveur'
      });
    }
    
    // Vérifier et décoder le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Ajouter les informations utilisateur à la requête
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      nom: decoded.nom,
      prenom: decoded.prenom
    };
    
    console.log(colors.green(`✅ Utilisateur authentifié: ${req.user.email} (${req.user.role})`));
    
    // Passer au middleware suivant
    next();
    
  } catch (error) {
    // Gestion des différents types d'erreurs JWT
    if (error.name === 'TokenExpiredError') {
      console.log(colors.yellow('⚠️  Token expiré'));
      return res.status(401).json({
        success: false,
        message: 'Token expiré. Veuillez vous reconnecter.',
        expired: true
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      console.log(colors.yellow('⚠️  Token invalide'));
      return res.status(401).json({
        success: false,
        message: 'Token invalide.'
      });
    }
    
    // Erreur générique
    console.error(colors.red(`❌ Erreur d'authentification: ${error.message}`));
    return res.status(401).json({
      success: false,
      message: 'Erreur d\'authentification',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Middleware d'autorisation par rôle
 * 
 * Vérifie que l'utilisateur a un des rôles autorisés
 * Doit être utilisé APRÈS authMiddleware
 * 
 * @param {Array<string>} allowedRoles - Rôles autorisés
 * @returns {Function} Middleware Express
 * 
 * @example
 * router.post('/appointments', authMiddleware, authorize(['admin', 'secretaire']), (req, res) => {
 *   // Seuls les admins et secrétaires peuvent accéder
 * });
 */
const authorize = (allowedRoles) => {
  return (req, res, next) => {
    // Vérifier que l'utilisateur est authentifié
    if (!req.user) {
      console.error(colors.red('❌ authorize() appelé sans authMiddleware'));
      return res.status(500).json({
        success: false,
        message: 'Erreur de configuration du serveur'
      });
    }
    
    // Vérifier le rôle
    if (!allowedRoles.includes(req.user.role)) {
      console.log(colors.yellow(`⚠️  Accès refusé: rôle ${req.user.role} non autorisé`));
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous n\'avez pas les permissions nécessaires.',
        requiredRoles: allowedRoles,
        userRole: req.user.role
      });
    }
    
    console.log(colors.green(`✅ Autorisation accordée: ${req.user.role}`));
    next();
  };
};

/**
 * Middleware optionnel d'authentification
 * 
 * Si un token est fourni, il est vérifié et l'utilisateur est ajouté à req.user
 * Si aucun token n'est fourni, la requête continue sans req.user
 * 
 * Utile pour les routes qui peuvent être accessibles avec ou sans authentification
 * 
 * @param {Object} req - Requête Express
 * @param {Object} res - Réponse Express
 * @param {Function} next - Fonction next
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  // Si aucun header, continuer sans authentification
  if (!authHeader) {
    return next();
  }
  
  try {
    const parts = authHeader.split(' ');
    
    if (parts.length === 2 && parts[0] === 'Bearer') {
      const token = parts[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        nom: decoded.nom,
        prenom: decoded.prenom
      };
      
      console.log(colors.green(`✅ Utilisateur authentifié (optionnel): ${req.user.email}`));
    }
  } catch (error) {
    // En cas d'erreur, continuer sans authentification
    console.log(colors.yellow('⚠️  Token optionnel invalide, continuation sans auth'));
  }
  
  next();
};

module.exports = {
  authMiddleware,
  authorize,
  optionalAuth
};
