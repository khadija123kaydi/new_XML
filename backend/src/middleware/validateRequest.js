/**
 * ============================================
 * MIDDLEWARE - VALIDATION DES REQUÊTES
 * ============================================
 * 
 * Middleware générique pour valider les données des requêtes HTTP
 * en utilisant des schémas de validation personnalisés
 * 
 * @module middleware/validateRequest
 */

const { AppError } = require('./errorHandler');

/**
 * Valider une adresse email
 * 
 * @param {string} email - Adresse email à valider
 * @returns {boolean} - True si valide, false sinon
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Valider un mot de passe
 * Règles: Au moins 8 caractères, contient au moins un caractère spécial
 * 
 * @param {string} password - Mot de passe à valider
 * @returns {boolean} - True si valide, false sinon
 */
const isValidPassword = (password) => {
  if (!password || password.length < 8) {
    return false;
  }
  // Au moins un caractère spécial
  const specialCharRegex = /[!@#$%^&*(),.?":{}|<>]/;
  return specialCharRegex.test(password);
};

/**
 * Valider une date
 * 
 * @param {string} dateString - Date au format string
 * @returns {boolean} - True si date valide, false sinon
 */
const isValidDate = (dateString) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

/**
 * Valider un numéro de téléphone
 * 
 * @param {string} phone - Numéro de téléphone
 * @returns {boolean} - True si valide, false sinon
 */
const isValidPhone = (phone) => {
  const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/;
  return phoneRegex.test(phone);
};

/**
 * Valider les données selon un schéma
 * 
 * @param {Object} data - Données à valider
 * @param {Object} schema - Schéma de validation
 * @returns {Object} - { isValid: boolean, errors: Array }
 * 
 * @example
 * const schema = {
 *   nom: { type: 'string', required: true },
 *   email: { type: 'email', required: true },
 *   age: { type: 'number', min: 18, max: 100 }
 * };
 */
const validateData = (data, schema) => {
  const errors = [];
  
  // Parcourir chaque champ du schéma
  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    
    // Vérifier si le champ est requis
    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push({
        field,
        message: `Le champ '${field}' est requis`,
        type: 'required',
      });
      continue;
    }
    
    // Si le champ n'est pas requis et est vide, passer au suivant
    if (!rules.required && (value === undefined || value === null || value === '')) {
      continue;
    }
    
    // Validation du type
    switch (rules.type) {
      case 'string':
        if (typeof value !== 'string') {
          errors.push({
            field,
            message: `Le champ '${field}' doit être une chaîne de caractères`,
            type: 'type',
          });
        } else {
          // Vérifier la longueur min
          if (rules.minLength && value.length < rules.minLength) {
            errors.push({
              field,
              message: `Le champ '${field}' doit contenir au moins ${rules.minLength} caractères`,
              type: 'minLength',
            });
          }
          // Vérifier la longueur max
          if (rules.maxLength && value.length > rules.maxLength) {
            errors.push({
              field,
              message: `Le champ '${field}' ne peut pas dépasser ${rules.maxLength} caractères`,
              type: 'maxLength',
            });
          }
          // Vérifier le pattern regex
          if (rules.pattern && !rules.pattern.test(value)) {
            errors.push({
              field,
              message: rules.patternMessage || `Le champ '${field}' ne respecte pas le format requis`,
              type: 'pattern',
            });
          }
        }
        break;
      
      case 'number':
        const num = Number(value);
        if (isNaN(num)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être un nombre`,
            type: 'type',
          });
        } else {
          // Vérifier la valeur min
          if (rules.min !== undefined && num < rules.min) {
            errors.push({
              field,
              message: `Le champ '${field}' doit être supérieur ou égal à ${rules.min}`,
              type: 'min',
            });
          }
          // Vérifier la valeur max
          if (rules.max !== undefined && num > rules.max) {
            errors.push({
              field,
              message: `Le champ '${field}' doit être inférieur ou égal à ${rules.max}`,
              type: 'max',
            });
          }
        }
        break;
      
      case 'email':
        if (!isValidEmail(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être une adresse email valide`,
            type: 'email',
          });
        }
        break;
      
      case 'password':
        if (!isValidPassword(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit contenir au moins 8 caractères et au moins un caractère spécial`,
            type: 'password',
          });
        }
        break;
      
      case 'date':
        if (!isValidDate(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être une date valide`,
            type: 'date',
          });
        }
        break;
      
      case 'phone':
        if (!isValidPhone(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être un numéro de téléphone valide`,
            type: 'phone',
          });
        }
        break;
      
      case 'enum':
        if (rules.values && !rules.values.includes(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être l'une des valeurs suivantes: ${rules.values.join(', ')}`,
            type: 'enum',
          });
        }
        break;
      
      case 'boolean':
        if (typeof value !== 'boolean') {
          errors.push({
            field,
            message: `Le champ '${field}' doit être un booléen (true/false)`,
            type: 'type',
          });
        }
        break;
      
      case 'array':
        if (!Array.isArray(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être un tableau`,
            type: 'type',
          });
        }
        break;
      
      case 'object':
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          errors.push({
            field,
            message: `Le champ '${field}' doit être un objet`,
            type: 'type',
          });
        }
        break;
      
      default:
        // Type non reconnu
        break;
    }
    
    // Validation personnalisée
    if (rules.custom && typeof rules.custom === 'function') {
      const customResult = rules.custom(value, data);
      if (customResult !== true) {
        errors.push({
          field,
          message: customResult || `Le champ '${field}' n'est pas valide`,
          type: 'custom',
        });
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Middleware de validation des requêtes
 * Valide les données de la requête selon le schéma fourni
 * 
 * @param {Object} schema - Schéma de validation
 * @param {string} source - Source des données à valider ('body', 'query', 'params')
 * @returns {Function} - Middleware Express
 * 
 * @example
 * // Dans une route
 * const { validateRequest } = require('./middleware/validateRequest');
 * 
 * const registerSchema = {
 *   nom: { type: 'string', required: true },
 *   prenom: { type: 'string', required: true },
 *   email: { type: 'email', required: true },
 *   password: { type: 'password', required: true },
 *   role: { type: 'enum', values: ['patient', 'medecin', 'secretaire'], required: true }
 * };
 * 
 * router.post('/register', validateRequest(registerSchema), userController.register);
 */
const validateRequest = (schema, source = 'body') => {
  return (req, res, next) => {
    // Récupérer les données selon la source
    let dataToValidate;
    switch (source) {
      case 'body':
        dataToValidate = req.body;
        break;
      case 'query':
        dataToValidate = req.query;
        break;
      case 'params':
        dataToValidate = req.params;
        break;
      default:
        dataToValidate = req.body;
    }
    
    // Valider les données
    const { isValid, errors } = validateData(dataToValidate, schema);
    
    // Si la validation échoue, retourner une erreur 400
    if (!isValid) {
      return next(new AppError(
        'Erreur de validation des données',
        400,
        errors
      ));
    }
    
    // Si tout est valide, passer au middleware suivant
    next();
  };
};

/**
 * Schémas de validation pré-définis
 */
const schemas = {
  // Schéma pour la création d'un utilisateur
  createUser: {
    nom: { type: 'string', required: true, minLength: 2, maxLength: 50 },
    prenom: { type: 'string', required: true, minLength: 2, maxLength: 50 },
    email: { type: 'email', required: true },
    password: { type: 'password', required: true },
    role: { 
      type: 'enum', 
      values: ['admin', 'medecin', 'secretaire', 'patient'], 
      required: true 
    },
    genre: { 
      type: 'enum', 
      values: ['homme', 'femme'], 
      required: true 
    },
  },
  
  // Schéma pour la connexion
  login: {
    email: { type: 'email', required: true },
    password: { type: 'string', required: true },
  },
  
  // Schéma pour la création d'un rendez-vous
  createAppointment: {
    date: { type: 'date', required: true },
    heure: { type: 'string', required: true },
    patientId: { type: 'string', required: true },
    medecinId: { type: 'string', required: false },
  },
};

// ==================== Exports ====================
module.exports = validateRequest;
module.exports.validateData = validateData;
module.exports.schemas = schemas;
module.exports.isValidEmail = isValidEmail;
module.exports.isValidPassword = isValidPassword;
module.exports.isValidDate = isValidDate;
module.exports.isValidPhone = isValidPhone;
