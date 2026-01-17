/**
 * ============================================
 * UTILITAIRE - VALIDATION XML/XSD
 * ============================================
 * 
 * Fonctions de validation XML avec XSD et validation
 * des données avant insertion dans les fichiers XML
 * 
 * @module utils/xmlValidator
 */

const fs = require('fs');
const path = require('path');
const { DOMParser } = require('xmldom');
const { validateXML } = require('xsd-schema-validator');

/**
 * Valider un fichier XML contre un schéma XSD
 * 
 * @param {string} xmlPath - Chemin vers le fichier XML
 * @param {string} xsdPath - Chemin vers le fichier XSD
 * @returns {Object} - { valid: boolean, errors: Array }
 * 
 * @example
 * const result = validateXMLSchema('./users.xml', './users.xsd');
 * if (result.valid) {
 *   console.log('XML valide');
 * } else {
 *   console.error('Erreurs:', result.errors);
 * }
 */
const validateXMLSchema = (xmlPath, xsdPath) => {
  try {
    // Vérifier que les fichiers existent
    if (!fs.existsSync(xmlPath)) {
      return {
        valid: false,
        errors: [`Fichier XML non trouvé: ${xmlPath}`]
      };
    }
    
    if (!fs.existsSync(xsdPath)) {
      return {
        valid: false,
        errors: [`Fichier XSD non trouvé: ${xsdPath}`]
      };
    }
    
    // Utiliser xsd-schema-validator pour valider
    // Note: Cette fonction est synchrone dans xsd-schema-validator
    try {
      validateXML(xmlPath, xsdPath, (err, result) => {
        if (err) {
          throw err;
        }
      });
      
      return {
        valid: true,
        errors: []
      };
    } catch (validationError) {
      // Extraire le message d'erreur
      const errorMessage = validationError.message || validationError.toString();
      
      return {
        valid: false,
        errors: [errorMessage]
      };
    }
    
  } catch (error) {
    return {
      valid: false,
      errors: [{
        message: `Erreur lors de la validation: ${error.message}`,
        stack: error.stack
      }]
    };
  }
};

/**
 * Valider les données d'un rendez-vous avant insertion
 * 
 * @param {Object} data - Données du rendez-vous
 * @param {string} data.patientId - ID du patient (requis)
 * @param {string} data.medecinId - ID du médecin (requis)
 * @param {string} data.secretaireId - ID de la secrétaire (requis)
 * @param {string} data.date - Date au format YYYY-MM-DD (requis)
 * @param {string} data.heure - Heure au format HH:MM (requis)
 * @param {number} data.duree - Durée en minutes (requis, 15-180)
 * @param {string} data.status - Statut (optionnel, par défaut: en_attente)
 * @param {string} data.motif - Motif de consultation (optionnel, max 500 car.)
 * @param {string} data.notes - Notes (optionnel)
 * @returns {Object} - { valid: boolean, errors: Array }
 * 
 * @example
 * const appointmentData = {
 *   patientId: 'user_004',
 *   medecinId: 'user_002',
 *   secretaireId: 'user_003',
 *   date: '2026-01-20',
 *   heure: '10:00',
 *   duree: 30,
 *   status: 'en_attente',
 *   motif: 'Consultation dentaire'
 * };
 * const result = validateAppointmentData(appointmentData);
 */
const validateAppointmentData = (data) => {
  const errors = [];
  
  // Vérifier que data est un objet
  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errors: ['Les données doivent être un objet']
    };
  }
  
  // ==================== Champs Requis ====================
  
  // Patient ID
  if (!data.patientId || typeof data.patientId !== 'string' || data.patientId.trim() === '') {
    errors.push({
      field: 'patientId',
      message: 'Le champ patientId est requis et doit être une chaîne non vide'
    });
  }
  
  // Médecin ID
  if (!data.medecinId || typeof data.medecinId !== 'string' || data.medecinId.trim() === '') {
    errors.push({
      field: 'medecinId',
      message: 'Le champ medecinId est requis et doit être une chaîne non vide'
    });
  }
  
  // Secrétaire ID (optionnel - sera assigné automatiquement si absent)
  // Pas de validation requise ici car géré dans la route
  
  // Date
  if (!data.date) {
    errors.push({
      field: 'date',
      message: 'Le champ date est requis'
    });
  } else {
    // Valider le format de la date (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(data.date)) {
      errors.push({
        field: 'date',
        message: 'Le format de la date doit être YYYY-MM-DD'
      });
    } else {
      // Vérifier que c'est une date valide
      const dateObj = new Date(data.date);
      if (isNaN(dateObj.getTime())) {
        errors.push({
          field: 'date',
          message: 'La date fournie n\'est pas valide'
        });
      }
    }
  }
  
  // Heure
  if (!data.heure) {
    errors.push({
      field: 'heure',
      message: 'Le champ heure est requis'
    });
  } else {
    // Valider le format de l'heure (HH:MM) et horaires 08:00-18:00
    const heureRegex = /^(0[8-9]|1[0-7]):[0-5][0-9]$/;
    if (!heureRegex.test(data.heure)) {
      errors.push({
        field: 'heure',
        message: 'L\'heure doit être au format HH:MM entre 08:00 et 18:00'
      });
    }
  }
  
  // Durée
  if (!data.duree) {
    errors.push({
      field: 'duree',
      message: 'Le champ duree est requis'
    });
  } else {
    const duree = Number(data.duree);
    if (isNaN(duree)) {
      errors.push({
        field: 'duree',
        message: 'La durée doit être un nombre'
      });
    } else if (duree < 15 || duree > 180) {
      errors.push({
        field: 'duree',
        message: 'La durée doit être entre 15 et 180 minutes'
      });
    }
  }
  
  // ==================== Champs Optionnels ====================
  
  // Status (optionnel, par défaut: en_attente)
  if (data.status) {
    const validStatuses = ['confirme', 'en_attente', 'annule', 'termine'];
    if (!validStatuses.includes(data.status)) {
      errors.push({
        field: 'status',
        message: `Le statut doit être l'un des suivants: ${validStatuses.join(', ')}`
      });
    }
  }
  
  // Motif (optionnel, max 500 caractères)
  if (data.motif) {
    if (typeof data.motif !== 'string') {
      errors.push({
        field: 'motif',
        message: 'Le motif doit être une chaîne de caractères'
      });
    } else if (data.motif.length > 500) {
      errors.push({
        field: 'motif',
        message: 'Le motif ne peut pas dépasser 500 caractères'
      });
    }
  }
  
  // Notes (optionnel)
  if (data.notes && typeof data.notes !== 'string') {
    errors.push({
      field: 'notes',
      message: 'Les notes doivent être une chaîne de caractères'
    });
  }
  
  // Retourner le résultat
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Valider les données d'un utilisateur avant insertion
 * 
 * @param {Object} data - Données de l'utilisateur
 * @param {string} data.nom - Nom de famille (requis)
 * @param {string} data.prenom - Prénom (requis)
 * @param {string} data.email - Email (requis, format valide)
 * @param {string} data.password - Mot de passe (requis, min 8 car.)
 * @param {string} data.role - Rôle (requis: admin, medecin, secretaire, patient)
 * @param {string} data.genre - Genre (requis: homme, femme)
 * @param {string} data.specialite - Spécialité (requis si role=medecin)
 * @param {string} data.dateNaissance - Date de naissance (optionnel pour patient)
 * @param {string} data.adresse - Adresse (optionnel pour patient)
 * @param {string} data.telephone - Téléphone (optionnel)
 * @returns {Object} - { valid: boolean, errors: Array }
 * 
 * @example
 * const userData = {
 *   nom: 'Alami',
 *   prenom: 'Rachid',
 *   email: 'r.alami@example.com',
 *   password: 'Password123!',
 *   role: 'medecin',
 *   genre: 'homme',
 *   specialite: 'Dentiste',
 *   telephone: '0612345678'
 * };
 * const result = validateUserData(userData);
 */
const validateUserData = (data) => {
  const errors = [];
  
  // Vérifier que data est un objet
  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errors: ['Les données doivent être un objet']
    };
  }
  
  // ==================== Champs Requis ====================
  
  // Nom
  if (!data.nom || typeof data.nom !== 'string' || data.nom.trim() === '') {
    errors.push({
      field: 'nom',
      message: 'Le champ nom est requis et doit être une chaîne non vide'
    });
  } else if (data.nom.length > 255) {
    errors.push({
      field: 'nom',
      message: 'Le nom ne peut pas dépasser 255 caractères'
    });
  }
  
  // Prénom
  if (!data.prenom || typeof data.prenom !== 'string' || data.prenom.trim() === '') {
    errors.push({
      field: 'prenom',
      message: 'Le champ prenom est requis et doit être une chaîne non vide'
    });
  } else if (data.prenom.length > 255) {
    errors.push({
      field: 'prenom',
      message: 'Le prénom ne peut pas dépasser 255 caractères'
    });
  }
  
  // Email
  if (!data.email || typeof data.email !== 'string' || data.email.trim() === '') {
    errors.push({
      field: 'email',
      message: 'Le champ email est requis et doit être une chaîne non vide'
    });
  } else {
    // Valider le format de l'email avec regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      errors.push({
        field: 'email',
        message: 'Le format de l\'email n\'est pas valide'
      });
    } else if (data.email.length > 255) {
      errors.push({
        field: 'email',
        message: 'L\'email ne peut pas dépasser 255 caractères'
      });
    }
  }
  
  // Password
  if (!data.password || typeof data.password !== 'string') {
    errors.push({
      field: 'password',
      message: 'Le champ password est requis et doit être une chaîne'
    });
  } else if (data.password.length < 8) {
    errors.push({
      field: 'password',
      message: 'Le mot de passe doit contenir au moins 8 caractères'
    });
  } else if (data.password.length > 255) {
    errors.push({
      field: 'password',
      message: 'Le mot de passe ne peut pas dépasser 255 caractères'
    });
  }
  
  // Rôle
  const validRoles = ['admin', 'medecin', 'secretaire', 'patient'];
  if (!data.role) {
    errors.push({
      field: 'role',
      message: 'Le champ role est requis'
    });
  } else if (!validRoles.includes(data.role)) {
    errors.push({
      field: 'role',
      message: `Le rôle doit être l'un des suivants: ${validRoles.join(', ')}`
    });
  }
  
  // Genre
  const validGenres = ['homme', 'femme'];
  if (!data.genre) {
    errors.push({
      field: 'genre',
      message: 'Le champ genre est requis'
    });
  } else if (!validGenres.includes(data.genre)) {
    errors.push({
      field: 'genre',
      message: `Le genre doit être l'un des suivants: ${validGenres.join(', ')}`
    });
  }
  
  // ==================== Champs Conditionnels ====================
  
  // Spécialité (requis si role = medecin)
  if (data.role === 'medecin') {
    if (!data.specialite || typeof data.specialite !== 'string' || data.specialite.trim() === '') {
      errors.push({
        field: 'specialite',
        message: 'Le champ specialite est requis pour un médecin'
      });
    } else if (data.specialite.length > 255) {
      errors.push({
        field: 'specialite',
        message: 'La spécialité ne peut pas dépasser 255 caractères'
      });
    }
  }
  
  // ==================== Champs Optionnels ====================
  
  // Date de naissance
  if (data.dateNaissance) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(data.dateNaissance)) {
      errors.push({
        field: 'dateNaissance',
        message: 'Le format de la date de naissance doit être YYYY-MM-DD'
      });
    } else {
      const dateObj = new Date(data.dateNaissance);
      if (isNaN(dateObj.getTime())) {
        errors.push({
          field: 'dateNaissance',
          message: 'La date de naissance fournie n\'est pas valide'
        });
      }
    }
  }
  
  // Adresse
  if (data.adresse && typeof data.adresse !== 'string') {
    errors.push({
      field: 'adresse',
      message: 'L\'adresse doit être une chaîne de caractères'
    });
  }
  
  // Téléphone
  if (data.telephone) {
    if (typeof data.telephone !== 'string') {
      errors.push({
        field: 'telephone',
        message: 'Le téléphone doit être une chaîne de caractères'
      });
    } else {
      // Valider le format du téléphone français/marocain
      const phoneRegex = /^(0|\+33|\+212)[1-9]([0-9]{2}){4}$|^0[1-9]( [0-9]{2}){4}$/;
      if (!phoneRegex.test(data.telephone)) {
        errors.push({
          field: 'telephone',
          message: 'Le format du numéro de téléphone n\'est pas valide'
        });
      }
    }
  }
  
  // Retourner le résultat
  return {
    valid: errors.length === 0,
    errors
  };
};

// ==================== Exports ====================
module.exports = {
  validateXMLSchema,
  validateAppointmentData,
  validateUserData
};

// ==================== TESTS UNITAIRES (Commentés) ====================

/*
// ============================================
// TESTS UNITAIRES
// ============================================

// Décommenter et exécuter avec: node xmlValidator.js

const assert = require('assert');

console.log('\n=== TESTS VALIDATION XML/XSD ===\n');

// Test 1: validateXMLSchema - Fichier valide
try {
  const result1 = validateXMLSchema(
    path.join(__dirname, '../data/xml/users.xml'),
    path.join(__dirname, '../data/xsd/users.xsd')
  );
  assert.strictEqual(result1.valid, true, 'users.xml devrait être valide');
  console.log('✓ Test 1 passé: users.xml est valide');
} catch (error) {
  console.error('✗ Test 1 échoué:', error.message);
}

// Test 2: validateXMLSchema - Fichier inexistant
try {
  const result2 = validateXMLSchema('inexistant.xml', 'inexistant.xsd');
  assert.strictEqual(result2.valid, false, 'Devrait être invalide');
  assert.ok(result2.errors.length > 0, 'Devrait avoir des erreurs');
  console.log('✓ Test 2 passé: Fichier inexistant détecté');
} catch (error) {
  console.error('✗ Test 2 échoué:', error.message);
}

console.log('\n=== TESTS VALIDATION RENDEZ-VOUS ===\n');

// Test 3: validateAppointmentData - Données valides
try {
  const validAppointment = {
    patientId: 'user_004',
    medecinId: 'user_002',
    secretaireId: 'user_003',
    date: '2026-01-20',
    heure: '10:00',
    duree: 30,
    status: 'en_attente',
    motif: 'Consultation dentaire'
  };
  const result3 = validateAppointmentData(validAppointment);
  assert.strictEqual(result3.valid, true, 'Devrait être valide');
  assert.strictEqual(result3.errors.length, 0, 'Ne devrait pas avoir d\'erreurs');
  console.log('✓ Test 3 passé: Rendez-vous valide accepté');
} catch (error) {
  console.error('✗ Test 3 échoué:', error.message);
}

// Test 4: validateAppointmentData - Données invalides (champs manquants)
try {
  const invalidAppointment = {
    patientId: 'user_004'
    // Autres champs manquants
  };
  const result4 = validateAppointmentData(invalidAppointment);
  assert.strictEqual(result4.valid, false, 'Devrait être invalide');
  assert.ok(result4.errors.length > 0, 'Devrait avoir des erreurs');
  console.log('✓ Test 4 passé: Champs manquants détectés');
} catch (error) {
  console.error('✗ Test 4 échoué:', error.message);
}

// Test 5: validateAppointmentData - Durée invalide
try {
  const invalidDuration = {
    patientId: 'user_004',
    medecinId: 'user_002',
    secretaireId: 'user_003',
    date: '2026-01-20',
    heure: '10:00',
    duree: 200 // > 180
  };
  const result5 = validateAppointmentData(invalidDuration);
  assert.strictEqual(result5.valid, false, 'Devrait être invalide');
  const durationError = result5.errors.find(e => e.field === 'duree');
  assert.ok(durationError, 'Devrait avoir une erreur sur la durée');
  console.log('✓ Test 5 passé: Durée invalide détectée');
} catch (error) {
  console.error('✗ Test 5 échoué:', error.message);
}

// Test 6: validateAppointmentData - Heure invalide
try {
  const invalidTime = {
    patientId: 'user_004',
    medecinId: 'user_002',
    secretaireId: 'user_003',
    date: '2026-01-20',
    heure: '20:00', // > 18:00
    duree: 30
  };
  const result6 = validateAppointmentData(invalidTime);
  assert.strictEqual(result6.valid, false, 'Devrait être invalide');
  const timeError = result6.errors.find(e => e.field === 'heure');
  assert.ok(timeError, 'Devrait avoir une erreur sur l\'heure');
  console.log('✓ Test 6 passé: Heure invalide détectée');
} catch (error) {
  console.error('✗ Test 6 échoué:', error.message);
}

console.log('\n=== TESTS VALIDATION UTILISATEUR ===\n');

// Test 7: validateUserData - Données valides
try {
  const validUser = {
    nom: 'Alami',
    prenom: 'Rachid',
    email: 'r.alami@example.com',
    password: 'Password123!',
    role: 'medecin',
    genre: 'homme',
    specialite: 'Dentiste',
    telephone: '0612345678'
  };
  const result7 = validateUserData(validUser);
  assert.strictEqual(result7.valid, true, 'Devrait être valide');
  assert.strictEqual(result7.errors.length, 0, 'Ne devrait pas avoir d\'erreurs');
  console.log('✓ Test 7 passé: Utilisateur valide accepté');
} catch (error) {
  console.error('✗ Test 7 échoué:', error.message);
}

// Test 8: validateUserData - Email invalide
try {
  const invalidEmail = {
    nom: 'Test',
    prenom: 'User',
    email: 'invalid-email',
    password: 'Password123!',
    role: 'patient',
    genre: 'homme'
  };
  const result8 = validateUserData(invalidEmail);
  assert.strictEqual(result8.valid, false, 'Devrait être invalide');
  const emailError = result8.errors.find(e => e.field === 'email');
  assert.ok(emailError, 'Devrait avoir une erreur sur l\'email');
  console.log('✓ Test 8 passé: Email invalide détecté');
} catch (error) {
  console.error('✗ Test 8 échoué:', error.message);
}

// Test 9: validateUserData - Médecin sans spécialité
try {
  const medecinNoSpeciality = {
    nom: 'Docteur',
    prenom: 'Test',
    email: 'doc@test.com',
    password: 'Password123!',
    role: 'medecin',
    genre: 'homme'
    // specialite manquante
  };
  const result9 = validateUserData(medecinNoSpeciality);
  assert.strictEqual(result9.valid, false, 'Devrait être invalide');
  const specialiteError = result9.errors.find(e => e.field === 'specialite');
  assert.ok(specialiteError, 'Devrait avoir une erreur sur la spécialité');
  console.log('✓ Test 9 passé: Spécialité manquante détectée pour médecin');
} catch (error) {
  console.error('✗ Test 9 échoué:', error.message);
}

// Test 10: validateUserData - Mot de passe trop court
try {
  const shortPassword = {
    nom: 'Test',
    prenom: 'User',
    email: 'test@example.com',
    password: 'Pass1!', // < 8 caractères
    role: 'patient',
    genre: 'femme'
  };
  const result10 = validateUserData(shortPassword);
  assert.strictEqual(result10.valid, false, 'Devrait être invalide');
  const passwordError = result10.errors.find(e => e.field === 'password');
  assert.ok(passwordError, 'Devrait avoir une erreur sur le mot de passe');
  console.log('✓ Test 10 passé: Mot de passe trop court détecté');
} catch (error) {
  console.error('✗ Test 10 échoué:', error.message);
}

console.log('\n=== FIN DES TESTS ===\n');

*/
