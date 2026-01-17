/**
 * ============================================
 * SERVEUR PRINCIPAL - API MEDICAL
 * ============================================
 * 
 * Serveur Express pour l'API de gestion de rendez-vous médicaux
 * 
 * @author Medical App Team
 * @version 1.0.0
 */

// ==================== Imports ====================
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Importer les middlewares personnalisés
const logger = require('./src/middleware/logger');
const { errorHandler, notFound } = require('./src/middleware/errorHandler');

// Importer les routes
const appointmentsRoutes = require('./src/routes/appointments');
const usersRoutes = require('./src/routes/users');
const authRoutes = require('./src/routes/auth');
// const xsltRoutes = require('./src/routes/xslt'); // DÉSACTIVÉ - Remplacé par exportRoutes
const notificationsRoutes = require('./src/routes/notifications');
const uploadRoutes = require('./src/routes/upload');
const holidaysRoutes = require('./src/routes/holidays');
const exportRoutes = require('./src/routes/export');

// Importer le système d'observateurs
const { initializeObservers } = require('./src/patterns/Observer');

// ==================== Configuration ====================
// Charger les variables d'environnement depuis le fichier .env
dotenv.config();

// Créer l'application Express
const app = express();

// Configuration du port (depuis .env ou 5000 par défaut)
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ==================== Middlewares Globaux ====================

/**
 * Middleware CORS
 * Permet les requêtes cross-origin depuis le frontend
 */
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: process.env.CORS_CREDENTIALS === 'true' || true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

/**
 * Middleware Body Parser
 * Parse les requêtes JSON et URL-encoded
 */
app.use(express.json({ 
  limit: process.env.BODY_LIMIT || '10mb' 
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: process.env.BODY_LIMIT || '10mb' 
}));

/**
 * Middleware de Logging Personnalisé
 * Utilise notre middleware logger pour afficher les requêtes avec couleurs
 * et sauvegarder optionnellement dans un fichier
 */
app.use(logger({
  console: true,
  file: process.env.LOG_TO_FILE === 'true',
  filename: 'app.log',
  colors: process.env.LOG_COLORS !== 'false'
}));

// ==================== Routes ====================

/**
 * Route de santé (Health Check)
 * Permet de vérifier que le serveur fonctionne correctement
 * 
 * @route GET /api/health
 * @returns {Object} - Status et timestamp
 */
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
    timestamp: Date.now(),
    environment: NODE_ENV,
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

/**
 * Route de bienvenue (racine de l'API)
 * 
 * @route GET /api
 * @returns {Object} - Message de bienvenue
 */
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Bienvenue sur l\'API de Gestion de Rendez-vous Médicaux',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      appointments: '/api/appointments',
      users: '/api/users',
      statistics: '/api/statistics'
    },
    documentation: 'Consultez le README.md pour plus d\'informations'
  });
});

/**
 * Routes API pour les rendez-vous
 * 
 * @route /api/appointments
 */
app.use('/api/appointments', appointmentsRoutes);

/**
 * Routes API pour les utilisateurs
 * 
 * @route /api/users
 */
app.use('/api/users', usersRoutes);

/**
 * Routes API pour l'authentification
 * 
 * @route /api/auth
 */
app.use('/api/auth', authRoutes);

/**
 * Routes API pour les transformations XSLT
 * 
 * @route /api/xslt
 * DÉSACTIVÉ - Remplacé par /api/export
 */
// app.use('/api/xslt', xsltRoutes);

/**
 * Routes API pour les notifications
 * 
 * @route /api/notifications
 */
app.use('/api/notifications', notificationsRoutes);

/**
 * Routes API pour l'upload de fichiers
 * 
 * @route /api/upload
 */
app.use('/api/upload', uploadRoutes);

/**
 * Routes API pour les jours fériés
 * 
 * @route /api/holidays
 */
app.use('/api/holidays', holidaysRoutes);

/**
 * Route - Export (XSLT/XPath)
 * 
 * @route /api/export
 */
app.use('/api/export', exportRoutes);

/**
 * Route - Traduction automatique
 * 
 * @route /api/translate
 */
const translateRoutes = require('./src/routes/translate');
app.use('/api/translate', translateRoutes);

// Servir les fichiers statiques du dossier uploads
app.use('/uploads', express.static('src/public/uploads'));

// ==================== Gestion des Erreurs ====================

/**
 * Route 404 - Route non trouvée
 * Utilise notre middleware notFound personnalisé
 */
app.use(notFound);

/**
 * Middleware de Gestion des Erreurs Global
 * Utilise notre middleware errorHandler personnalisé
 * Capture et formate toutes les erreurs de l'application
 */
app.use(errorHandler);

// ==================== Gestion des Erreurs Non Capturées ====================

/**
 * Gérer les promesses rejetées non capturées
 */
process.on('unhandledRejection', (reason, promise) => {
  console.error('\x1b[31m%s\x1b[0m', '❌ Unhandled Rejection:', reason);
  console.error('Promise:', promise);
  // En production, vous pourriez vouloir redémarrer le serveur
  // process.exit(1);
});

/**
 * Gérer les exceptions non capturées
 */
process.on('uncaughtException', (error) => {
  console.error('\x1b[31m%s\x1b[0m', '❌ Uncaught Exception:', error.message);
  console.error(error.stack);
  // Arrêter le serveur proprement
  process.exit(1);
});

// ==================== Démarrage du Serveur ====================

/**
 * Démarrer le serveur et écouter sur le port configuré
 */
const server = app.listen(PORT, () => {
  // Affichage avec style dans la console
  console.log('\n' + '='.repeat(60));
  console.log('\x1b[36m%s\x1b[0m', '🏥  SERVEUR API MEDICAL DÉMARRÉ');
  console.log('='.repeat(60));
  console.log('\x1b[32m%s\x1b[0m', `✓ Environnement: ${NODE_ENV}`);
  console.log('\x1b[32m%s\x1b[0m', `✓ Port: ${PORT}`);
  console.log('\x1b[32m%s\x1b[0m', `✓ URL: http://localhost:${PORT}`);
  console.log('\x1b[32m%s\x1b[0m', `✓ Health Check: http://localhost:${PORT}/api/health`);
  console.log('\x1b[32m%s\x1b[0m', `✓ CORS Origin: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);
  console.log('='.repeat(60));
  
  // Initialiser le système d'observateurs (Pattern Observer)
  console.log('\n');
  initializeObservers();
  console.log('\n');
  
  console.log('\x1b[33m%s\x1b[0m', '📝 Serveur prêt à recevoir des requêtes...\n');
});

/**
 * Gestion de l'arrêt gracieux du serveur
 */
process.on('SIGTERM', () => {
  console.log('\n\x1b[33m%s\x1b[0m', '⚠️  SIGTERM reçu, arrêt du serveur...');
  server.close(() => {
    console.log('\x1b[32m%s\x1b[0m', '✓ Serveur arrêté proprement');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n\x1b[33m%s\x1b[0m', '⚠️  SIGINT reçu (Ctrl+C), arrêt du serveur...');
  server.close(() => {
    console.log('\x1b[32m%s\x1b[0m', '✓ Serveur arrêté proprement');
    process.exit(0);
  });
});

// ==================== Export ====================
// Exporter l'app pour les tests
module.exports = app;
