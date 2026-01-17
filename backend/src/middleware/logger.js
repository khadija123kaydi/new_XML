/**
 * ============================================
 * MIDDLEWARE - LOGGER
 * ============================================
 * 
 * Middleware pour logger toutes les requêtes HTTP
 * avec format coloré dans la console et sauvegarde optionnelle dans un fichier
 * 
 * @module middleware/logger
 */

const fs = require('fs');
const path = require('path');

/**
 * Codes couleurs ANSI pour le terminal
 */
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  
  // Couleurs de texte
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  
  // Couleurs de fond
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
};

/**
 * Obtenir la couleur selon la méthode HTTP
 * 
 * @param {string} method - Méthode HTTP (GET, POST, etc.)
 * @returns {string} - Code couleur ANSI
 */
const getMethodColor = (method) => {
  const methodColors = {
    GET: colors.green,
    POST: colors.yellow,
    PUT: colors.blue,
    DELETE: colors.red,
    PATCH: colors.magenta,
    OPTIONS: colors.cyan,
    HEAD: colors.dim,
  };
  return methodColors[method] || colors.white;
};

/**
 * Obtenir la couleur selon le status code HTTP
 * 
 * @param {number} statusCode - Code status HTTP
 * @returns {string} - Code couleur ANSI
 */
const getStatusColor = (statusCode) => {
  if (statusCode >= 200 && statusCode < 300) {
    return colors.green;  // Succès
  } else if (statusCode >= 300 && statusCode < 400) {
    return colors.cyan;   // Redirection
  } else if (statusCode >= 400 && statusCode < 500) {
    return colors.yellow; // Erreur client
  } else if (statusCode >= 500) {
    return colors.red;    // Erreur serveur
  }
  return colors.white;
};

/**
 * Formater la durée en millisecondes
 * 
 * @param {number} ms - Durée en millisecondes
 * @returns {string} - Durée formatée avec couleur
 */
const formatDuration = (ms) => {
  if (ms < 100) {
    return `${colors.green}${ms}ms${colors.reset}`;
  } else if (ms < 500) {
    return `${colors.yellow}${ms}ms${colors.reset}`;
  } else {
    return `${colors.red}${ms}ms${colors.reset}`;
  }
};

/**
 * Obtenir le timestamp formaté
 * 
 * @returns {string} - Timestamp au format HH:MM:SS
 */
const getTimestamp = () => {
  const now = new Date();
  return now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

/**
 * Obtenir la date formatée pour les logs fichier
 * 
 * @returns {string} - Date au format YYYY-MM-DD HH:MM:SS
 */
const getFullTimestamp = () => {
  const now = new Date();
  return now.toLocaleString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

/**
 * Créer le dossier logs s'il n'existe pas
 */
const ensureLogDirectory = () => {
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  return logDir;
};

/**
 * Écrire un log dans un fichier
 * 
 * @param {string} logMessage - Message à écrire
 * @param {string} filename - Nom du fichier (par défaut: app.log)
 */
const writeToFile = (logMessage, filename = 'app.log') => {
  try {
    const logDir = ensureLogDirectory();
    const logFile = path.join(logDir, filename);
    
    // Ajouter le message avec un retour à la ligne
    fs.appendFileSync(logFile, logMessage + '\n', 'utf8');
  } catch (error) {
    console.error('Erreur lors de l\'écriture du log:', error.message);
  }
};

/**
 * Middleware de logging des requêtes HTTP
 * 
 * @param {Object} options - Options de configuration
 * @param {boolean} options.console - Afficher dans la console (défaut: true)
 * @param {boolean} options.file - Écrire dans un fichier (défaut: false)
 * @param {string} options.filename - Nom du fichier de log (défaut: app.log)
 * @param {boolean} options.colors - Utiliser les couleurs (défaut: true)
 * @returns {Function} - Middleware Express
 * 
 * @example
 * // Dans server.js
 * const logger = require('./middleware/logger');
 * app.use(logger({ console: true, file: true }));
 */
const logger = (options = {}) => {
  // Options par défaut
  const config = {
    console: options.console !== undefined ? options.console : true,
    file: options.file !== undefined ? options.file : false,
    filename: options.filename || 'app.log',
    colors: options.colors !== undefined ? options.colors : true,
  };
  
  return (req, res, next) => {
    // Capturer le moment de début de la requête
    const startTime = Date.now();
    
    // Écouter l'événement de fin de réponse
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const { method, originalUrl, ip, headers } = req;
      const { statusCode } = res;
      
      // Obtenir l'user agent
      const userAgent = headers['user-agent'] || 'Unknown';
      
      // ==================== Log Console ====================
      if (config.console) {
        const timestamp = getTimestamp();
        const methodColor = config.colors ? getMethodColor(method) : '';
        const statusColor = config.colors ? getStatusColor(statusCode) : '';
        const resetColor = config.colors ? colors.reset : '';
        const brightColor = config.colors ? colors.bright : '';
        
        // Construire le message de log coloré
        const logMessage = [
          `${brightColor}[${timestamp}]${resetColor}`,
          `${methodColor}${method.padEnd(7)}${resetColor}`,
          `${statusColor}${statusCode}${resetColor}`,
          `${originalUrl}`,
          formatDuration(duration),
          `${colors.dim}${ip}${resetColor}`,
        ].join(' ');
        
        console.log(logMessage);
        
        // En mode verbose, afficher aussi le user agent
        if (process.env.LOG_LEVEL === 'verbose' || process.env.LOG_LEVEL === 'debug') {
          console.log(`${colors.dim}   └─ User-Agent: ${userAgent}${resetColor}`);
        }
      }
      
      // ==================== Log Fichier ====================
      if (config.file) {
        const timestamp = getFullTimestamp();
        
        // Format du log pour le fichier (sans couleurs)
        const logMessage = [
          timestamp,
          method.padEnd(7),
          statusCode,
          originalUrl,
          `${duration}ms`,
          ip,
          userAgent,
        ].join(' | ');
        
        writeToFile(logMessage, config.filename);
      }
    });
    
    next();
  };
};

/**
 * Logger pour les erreurs
 * Écrit les erreurs dans un fichier error.log séparé
 * 
 * @param {Error} error - L'erreur à logger
 * @param {Object} req - Requête Express (optionnel)
 */
const logError = (error, req = null) => {
  const timestamp = getFullTimestamp();
  const errorMessage = [
    '='.repeat(80),
    `[${timestamp}] ERROR`,
    `Message: ${error.message}`,
    req ? `Route: ${req.method} ${req.originalUrl}` : '',
    req ? `IP: ${req.ip}` : '',
    `Stack: ${error.stack}`,
    '='.repeat(80),
  ].filter(Boolean).join('\n');
  
  writeToFile(errorMessage, 'error.log');
  
  // Afficher aussi dans la console en mode développement
  if (process.env.NODE_ENV === 'development') {
    console.error(`${colors.red}${errorMessage}${colors.reset}`);
  }
};

/**
 * Logger pour les événements importants
 * 
 * @param {string} message - Message à logger
 * @param {string} level - Niveau de log (info, warn, error)
 */
const logEvent = (message, level = 'info') => {
  const timestamp = getFullTimestamp();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  
  // Console avec couleur
  const levelColors = {
    info: colors.blue,
    warn: colors.yellow,
    error: colors.red,
    success: colors.green,
  };
  
  const color = levelColors[level] || colors.white;
  console.log(`${color}${logMessage}${colors.reset}`);
  
  // Fichier
  if (process.env.LOG_TO_FILE === 'true') {
    writeToFile(logMessage, 'events.log');
  }
};

// ==================== Exports ====================
module.exports = logger;
module.exports.logError = logError;
module.exports.logEvent = logEvent;
module.exports.writeToFile = writeToFile;
