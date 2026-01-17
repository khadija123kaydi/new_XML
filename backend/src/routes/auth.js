/**
 * ============================================
 * ROUTES - AUTHENTIFICATION
 * ============================================
 * 
 * Routes pour l'authentification des utilisateurs
 * Login, logout, et récupération du profil
 * 
 * @module routes/auth
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const colors = require('colors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Import des utilitaires
const { readXMLFile, writeXMLFile, findById, updateElement } = require('../utils/xmlParser');
const { authMiddleware } = require('../middleware/auth');
const { validateUserData } = require('../utils/xmlValidator');

// Chemin du fichier XML des utilisateurs
const USERS_XML_PATH = path.join(__dirname, '../data/xml/users.xml');

// Nombre de rounds pour bcrypt
const SALT_ROUNDS = 10;

// Durée de validité du token (24 heures)
const TOKEN_EXPIRY = '24h';

/**
 * Supprimer le mot de passe d'un utilisateur
 */
const removePassword = (user) => {
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

// ============================================
// POST /api/auth/login
// Authentification d'un utilisateur
// ============================================
/**
 * @route   POST /api/auth/login
 * @desc    Authentifie un utilisateur et retourne un token JWT
 * @body    {string} email - Email de l'utilisateur
 * @body    {string} password - Mot de passe
 * @access  Public
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log(colors.cyan(`🔐 POST /api/auth/login - Tentative de connexion: ${email}`));
    
    // Validation des champs
    if (!email || !password) {
      console.log(colors.yellow('⚠️  Email ou mot de passe manquant'));
      return res.status(400).json({
        success: false,
        message: 'Email et mot de passe requis'
      });
    }
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    let users = xmlData.users.user;
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(users)) {
      users = users ? [users] : [];
    }
    
    // Chercher l'utilisateur par email
    const user = users.find(u => u.email === email);
    
    if (!user) {
      console.log(colors.red(`❌ Utilisateur non trouvé: ${email}`));
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }
    
    // Vérifier si l'utilisateur est actif
    if (user.actif === 'false') {
      console.log(colors.red(`❌ Compte désactivé: ${email}`));
      return res.status(403).json({
        success: false,
        message: 'Votre compte a été désactivé. Contactez un administrateur.'
      });
    }
    
    // Vérifier le mot de passe
    const passwordMatch = await bcrypt.compare(password, user.password);
    
    if (!passwordMatch) {
      console.log(colors.red(`❌ Mot de passe incorrect pour: ${email}`));
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }
    
    // Générer le token JWT
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom
    };
    
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: TOKEN_EXPIRY
    });
    
    // Mettre à jour la date de dernière connexion
    try {
      const updates = {
        derniereConnexion: new Date().toISOString()
      };
      const updatedData = updateElement(xmlData, user.id, updates, 'user');
      await writeXMLFile(USERS_XML_PATH, updatedData);
      console.log(colors.blue(`📅 Date de dernière connexion mise à jour pour ${email}`));
    } catch (updateError) {
      // Non critique, continuer quand même
      console.log(colors.yellow(`⚠️  Impossible de mettre à jour la date de connexion: ${updateError.message}`));
    }
    
    console.log(colors.green(`✅ Connexion réussie: ${email} (${user.role})`));
    
    // Retourner le token et les infos utilisateur (sans mot de passe)
    const userResponse = removePassword(user);
    
    res.status(200).json({
      success: true,
      message: 'Connexion réussie',
      token,
      user: userResponse
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/auth/login: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'authentification',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/auth/logout
// Déconnexion (logging uniquement, JWT stateless)
// ============================================
/**
 * @route   POST /api/auth/logout
 * @desc    Déconnecte un utilisateur (log l'action)
 * @access  Private (nécessite un token)
 */
router.post('/logout', authMiddleware, (req, res) => {
  try {
    console.log(colors.cyan(`🔐 POST /api/auth/logout - Déconnexion: ${req.user.email}`));
    
    // Note: Avec JWT stateless, on ne peut pas vraiment "invalider" un token
    // Le client doit simplement supprimer le token de son côté
    // On log juste l'action ici
    
    console.log(colors.green(`✅ Déconnexion enregistrée pour: ${req.user.email}`));
    
    res.status(200).json({
      success: true,
      message: 'Déconnexion réussie'
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/auth/logout: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la déconnexion',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/auth/me
// Récupère le profil de l'utilisateur connecté
// ============================================
/**
 * @route   GET /api/auth/me
 * @desc    Récupère le profil de l'utilisateur connecté
 * @access  Private (nécessite un token)
 */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    console.log(colors.cyan(`🔐 GET /api/auth/me - Profil: ${req.user.email}`));
    
    // Lire le fichier XML pour obtenir les données à jour
    const xmlData = await readXMLFile(USERS_XML_PATH);
    
    // Chercher l'utilisateur
    const user = findById(xmlData, req.user.id, 'user');
    
    if (!user) {
      console.log(colors.red(`❌ Utilisateur non trouvé: ${req.user.id}`));
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    // Vérifier si l'utilisateur est toujours actif
    if (user.actif === 'false') {
      console.log(colors.red(`❌ Compte désactivé: ${req.user.email}`));
      return res.status(403).json({
        success: false,
        message: 'Votre compte a été désactivé'
      });
    }
    
    // Supprimer le mot de passe
    const userResponse = removePassword(user);
    
    console.log(colors.green(`✅ Profil récupéré: ${req.user.email}`));
    
    res.status(200).json({
      success: true,
      data: userResponse
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/auth/me: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/auth/verify
// Vérifie la validité d'un token
// ============================================
/**
 * @route   POST /api/auth/verify
 * @desc    Vérifie la validité d'un token JWT
 * @access  Private (nécessite un token)
 */
router.post('/verify', authMiddleware, (req, res) => {
  try {
    console.log(colors.cyan(`🔐 POST /api/auth/verify - Vérification token: ${req.user.email}`));
    
    // Si on arrive ici, c'est que le token est valide (authMiddleware l'a vérifié)
    console.log(colors.green(`✅ Token valide pour: ${req.user.email}`));
    
    res.status(200).json({
      success: true,
      message: 'Token valide',
      user: req.user
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/auth/verify: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du token',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/auth/register
// Inscription d'un nouveau patient
// ============================================
/**
 * @route   POST /api/auth/register
 * @desc    Inscrit un nouveau patient dans le système
 * @body    {Object} userData - Données du nouveau patient
 * @access  Public
 */
router.post('/register', async (req, res) => {
  try {
    const userData = req.body;
    
    console.log(colors.cyan(`📝 POST /api/auth/register - Nouvelle inscription: ${userData.email}`));
    
    // Validation des champs obligatoires
    const requiredFields = ['prenom', 'nom', 'email', 'password', 'telephone', 'dateNaissance', 'genre', 'adresse'];
    const missingFields = requiredFields.filter(field => !userData[field]);
    
    if (missingFields.length > 0) {
      console.log(colors.yellow(`⚠️  Champs manquants: ${missingFields.join(', ')}`));
      return res.status(400).json({
        success: false,
        message: `Champs requis manquants: ${missingFields.join(', ')}`
      });
    }
    
    // Validation de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
      return res.status(400).json({
        success: false,
        message: 'Adresse email invalide'
      });
    }
    
    // Validation du téléphone (10 chiffres)
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(userData.telephone.replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Numéro de téléphone invalide (10 chiffres requis)'
      });
    }
    
    // Validation du mot de passe (min 6 caractères)
    if (userData.password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    let users = xmlData.users.user;
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(users)) {
      users = users ? [users] : [];
    }
    
    // Vérifier si l'email existe déjà
    const emailExists = users.some(u => {
      const email = Array.isArray(u.email) ? u.email[0] : u.email;
      return email === userData.email.toLowerCase();
    });
    
    if (emailExists) {
      console.log(colors.red(`❌ Email déjà utilisé: ${userData.email}`));
      return res.status(409).json({
        success: false,
        message: 'Cette adresse email est déjà utilisée'
      });
    }
    
    // Générer un ID unique pour le patient
    const timestamp = Date.now();
    const userId = `user_${String(users.length + 1).padStart(3, '0')}`;
    
    // Hasher le mot de passe
    console.log(colors.blue('🔒 Hashage du mot de passe...'));
    const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);
    
    // Créer le nouvel utilisateur avec la structure XML correcte
    const newUser = {
      id: userId,
      nom: userData.nom.trim(),
      prenom: userData.prenom.trim(),
      email: userData.email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'patient',
      genre: userData.genre,
      dateNaissance: userData.dateNaissance,
      adresse: userData.adresse.trim(),
      telephone: userData.telephone.replace(/\s/g, '')
    };
    
    // Valider les données avec le schéma XSD
    const validation = validateUserData(newUser);
    
    if (!validation.valid) {
      console.error(colors.red('❌ Validation XSD échouée:'));
      validation.errors.forEach(err => console.error(colors.red(`   - ${err}`)));
      
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: validation.errors
      });
    }
    
    // Ajouter le nouvel utilisateur
    users.push(newUser);
    xmlData.users.user = users;
    
    // Sauvegarder dans le fichier XML
    await writeXMLFile(USERS_XML_PATH, xmlData);
    
    console.log(colors.green(`✅ Nouveau patient inscrit: ${userId}`));
    
    // Générer un token JWT pour connexion automatique
    const token = jwt.sign(
      { 
        id: userId, 
        email: userData.email.toLowerCase(), 
        role: 'patient' 
      },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: TOKEN_EXPIRY }
    );
    
    // Retourner les données du nouvel utilisateur (sans mot de passe)
    const userResponse = {
      id: userId,
      prenom: userData.prenom.trim(),
      nom: userData.nom.trim(),
      email: userData.email.toLowerCase().trim(),
      telephone: userData.telephone.replace(/\s/g, ''),
      dateNaissance: userData.dateNaissance,
      genre: userData.genre,
      adresse: userData.adresse.trim(),
      role: 'patient'
    };
    
    res.status(201).json({
      success: true,
      message: 'Inscription réussie! Bienvenue au Cabinet Dentaire Dr. Rachid Alaoui',
      data: userResponse,
      token: token
    });
    
  } catch (error) {
    console.error(colors.red('❌ Erreur lors de l\'inscription:'), error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
