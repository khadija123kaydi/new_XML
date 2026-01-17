/**
 * ============================================
 * ROUTES - UTILISATEURS
 * ============================================
 * 
 * Routes CRUD pour la gestion des utilisateurs
 * 
 * @module routes/users
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const colors = require('colors');
const bcrypt = require('bcrypt');

// Import des utilitaires
const { 
  readXMLFile, 
  writeXMLFile, 
  findById, 
  filterByField,
  addElement,
  updateElement,
  deleteElement 
} = require('../utils/xmlParser');
const { validateUserData } = require('../utils/xmlValidator');

// Chemin du fichier XML des utilisateurs
const USERS_XML_PATH = path.join(__dirname, '../data/xml/users.xml');

// Nombre de rounds pour bcrypt (10 est un bon compromis sécurité/performance)
const SALT_ROUNDS = 10;

/**
 * Générer un ID unique pour un utilisateur
 * Format: {role}-{nom}-{prenom}
 */
const generateUserId = (nom, prenom, role) => {
  const timestamp = Date.now();
  const nomClean = nom.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const prenomClean = prenom.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return `${role}-${prenomClean}-${nomClean}-${timestamp}`;
};

/**
 * Supprimer le mot de passe d'un utilisateur ou d'une liste d'utilisateurs
 */
const removePassword = (user) => {
  if (Array.isArray(user)) {
    return user.map(u => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
  } else {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
};

// ============================================
// GET /api/users
// Liste tous les utilisateurs
// ============================================
/**
 * @route   GET /api/users
 * @desc    Récupère tous les utilisateurs (sans mots de passe)
 * @query   {string} role - Filtrer par rôle (admin, medecin, secretaire, patient)
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.get('/', async (req, res) => {
  try {
    console.log(colors.cyan('👥 GET /api/users - Récupération des utilisateurs...'));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    
    // Extraire les utilisateurs
    let users = xmlData.users.user;
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(users)) {
      users = users ? [users] : [];
    }
    
    // Appliquer le filtre par rôle si fourni
    const { role } = req.query;
    
    if (role) {
      users = users.filter(user => user.role === role);
      console.log(colors.yellow(`   Filtre role: ${role} (${users.length} résultats)`));
    }
    
    // Supprimer les mots de passe
    users = removePassword(users);
    
    // Normaliser le champ actif (convertir string en boolean)
    users = users.map(user => ({
      ...user,
      actif: user.actif === 'true' || user.actif === true
    }));
    
    console.log(colors.green(`✅ ${users.length} utilisateurs trouvés`));
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
      filters: { role }
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/users: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/users/:id
// Récupère un utilisateur par ID
// ============================================
/**
 * @route   GET /api/users/:id
 * @desc    Récupère un utilisateur par son ID (sans mot de passe)
 * @param   {string} id - ID de l'utilisateur
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(colors.cyan(`👥 GET /api/users/${id} - Récupération...`));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    
    // Chercher l'utilisateur
    const user = findById(xmlData, id, 'user');
    
    if (!user) {
      console.log(colors.yellow(`⚠️  Utilisateur ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Utilisateur avec l'ID ${id} non trouvé`
      });
    }
    
    // Supprimer le mot de passe
    const userWithoutPassword = removePassword(user);
    
    // Normaliser le champ actif (convertir string en boolean)
    userWithoutPassword.actif = userWithoutPassword.actif === 'true' || userWithoutPassword.actif === true;
    
    console.log(colors.green(`✅ Utilisateur ${id} trouvé`));
    
    res.status(200).json({
      success: true,
      data: userWithoutPassword
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/users/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'utilisateur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/users
// Crée un nouvel utilisateur
// ============================================
/**
 * @route   POST /api/users
 * @desc    Crée un nouvel utilisateur
 * @body    {Object} Données de l'utilisateur
 * @access  Public (sera protégé avec JWT plus tard - admin uniquement)
 */
router.post('/', async (req, res) => {
  try {
    console.log(colors.cyan('👥 POST /api/users - Création d\'un utilisateur...'));
    
    const userData = req.body;
    
    // Valider les données
    const validation = validateUserData(userData);
    
    if (!validation.valid) {
      console.error(colors.red('❌ Validation échouée:'));
      validation.errors.forEach(err => console.error(colors.red(`   - ${err}`)));
      
      return res.status(400).json({
        success: false,
        message: 'Données de l\'utilisateur invalides',
        errors: validation.errors
      });
    }
    
    // Lire le fichier XML pour vérifier l'unicité de l'email
    const xmlData = await readXMLFile(USERS_XML_PATH);
    let users = xmlData.users.user;
    if (!Array.isArray(users)) {
      users = users ? [users] : [];
    }
    
    // Vérifier l'unicité de l'email
    const emailExists = users.some(user => user.email === userData.email);
    if (emailExists) {
      console.error(colors.red(`❌ Email déjà utilisé: ${userData.email}`));
      return res.status(400).json({
        success: false,
        message: 'Cet email est déjà utilisé'
      });
    }
    
    // Générer un ID unique
    const id = generateUserId(userData.nom, userData.prenom, userData.role);
    
    // Hasher le mot de passe si fourni
    let hashedPassword = userData.password;
    if (userData.password) {
      hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);
      console.log(colors.blue('🔒 Mot de passe hashé'));
    }
    
    // Créer le nouvel utilisateur
    const newUser = {
      id,
      ...userData,
      password: hashedPassword,
      dateInscription: new Date().toISOString(),
      actif: 'true',
      derniereConnexion: ''
    };
    
    // Ajouter l'utilisateur
    const updatedData = addElement(xmlData, newUser, 'user');
    
    // Écrire dans le fichier
    await writeXMLFile(USERS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Utilisateur ${id} créé avec succès`));
    
    // Retourner l'utilisateur sans le mot de passe
    const userResponse = removePassword(newUser);
    
    res.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès',
      data: userResponse
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/users: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l\'utilisateur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// PUT /api/users/:id
// Modifie un utilisateur existant
// ============================================
/**
 * @route   PUT /api/users/:id
 * @desc    Modifie un utilisateur existant
 * @param   {string} id - ID de l'utilisateur
 * @body    {Object} Modifications à appliquer
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    console.log(colors.cyan(`👥 PUT /api/users/${id} - Modification...`));
    
    // Empêcher la modification de l'ID et de la date d'inscription
    delete updates.id;
    delete updates.dateInscription;
    
    // Sécurité: Empêcher de modifier son propre rôle
    // TODO: Vérifier que l'ID de l'utilisateur connecté != id
    // Pour l'instant, on bloque toute modification de rôle
    if (updates.role) {
      console.log(colors.yellow('⚠️  Modification du rôle bloquée pour des raisons de sécurité'));
      delete updates.role;
    }
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    
    // Vérifier que l'utilisateur existe
    const existing = findById(xmlData, id, 'user');
    
    if (!existing) {
      console.log(colors.yellow(`⚠️  Utilisateur ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Utilisateur avec l'ID ${id} non trouvé`
      });
    }
    
    // Hasher le mot de passe si fourni
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, SALT_ROUNDS);
      console.log(colors.blue('🔒 Nouveau mot de passe hashé'));
    }
    
    // Fusionner les données
    const updatedUser = { ...existing, ...updates };
    
    // Valider les données mises à jour
    const validation = validateUserData(updatedUser);
    
    if (!validation.valid) {
      console.error(colors.red('❌ Validation échouée:'));
      validation.errors.forEach(err => console.error(colors.red(`   - ${err}`)));
      
      return res.status(400).json({
        success: false,
        message: 'Données de l\'utilisateur invalides après modification',
        errors: validation.errors
      });
    }
    
    // Mettre à jour l'utilisateur
    const updatedData = updateElement(xmlData, id, updates, 'user');
    
    // Écrire dans le fichier
    await writeXMLFile(USERS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Utilisateur ${id} modifié avec succès`));
    
    // Retourner sans le mot de passe
    const userResponse = removePassword(updatedUser);
    
    res.status(200).json({
      success: true,
      message: 'Utilisateur modifié avec succès',
      data: userResponse
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur PUT /api/users/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de l\'utilisateur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// DELETE /api/users/:id
// Désactive un utilisateur (soft delete)
// ============================================
/**
 * @route   DELETE /api/users/:id
 * @desc    Désactive un utilisateur (ne le supprime pas réellement)
 * @param   {string} id - ID de l'utilisateur
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(colors.cyan(`👥 DELETE /api/users/${id} - Désactivation...`));
    
    // TODO: Vérifier que l'utilisateur ne se supprime pas lui-même
    // if (req.user && req.user.id === id) {
    //   return res.status(403).json({
    //     success: false,
    //     message: 'Vous ne pouvez pas vous supprimer vous-même'
    //   });
    // }
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(USERS_XML_PATH);
    
    // Vérifier que l'utilisateur existe
    const existing = findById(xmlData, id, 'user');
    
    if (!existing) {
      console.log(colors.yellow(`⚠️  Utilisateur ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Utilisateur avec l'ID ${id} non trouvé`
      });
    }
    
    // Désactiver l'utilisateur (soft delete)
    const updates = { actif: 'false' };
    const updatedData = updateElement(xmlData, id, updates, 'user');
    
    // Écrire dans le fichier
    await writeXMLFile(USERS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Utilisateur ${id} désactivé avec succès`));
    
    // Retourner sans le mot de passe
    const userResponse = removePassword({ ...existing, actif: 'false' });
    
    res.status(200).json({
      success: true,
      message: 'Utilisateur désactivé avec succès',
      data: userResponse
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur DELETE /api/users/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la désactivation de l\'utilisateur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
