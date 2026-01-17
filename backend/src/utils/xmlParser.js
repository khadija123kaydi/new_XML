/**
 * ============================================
 * UTILITAIRE - PARSER XML
 * ============================================
 * 
 * Fonctions pour lire, écrire et manipuler des fichiers XML
 * Utilise xml2js pour la conversion XML ↔ JavaScript
 * 
 * @module utils/xmlParser
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const xml2js = require('xml2js');

/**
 * Lire et parser un fichier XML en objet JavaScript
 * 
 * @param {string} filePath - Chemin vers le fichier XML
 * @returns {Promise<Object>} - Promesse résolue avec l'objet parsé
 * 
 * @example
 * const data = await readXMLFile('./data/xml/users.xml');
 * console.log(data.users.user); // Tableau des utilisateurs
 */
const readXMLFile = async (filePath) => {
  try {
    // Vérifier que le fichier existe
    if (!fsSync.existsSync(filePath)) {
      throw new Error(`Fichier non trouvé: ${filePath}`);
    }
    
    // Lire le contenu du fichier
    const xmlContent = await fs.readFile(filePath, 'utf8');
    
    // Parser le XML en objet JavaScript
    const parser = new xml2js.Parser({
      explicitArray: false,  // Ne pas créer de tableau pour un seul élément
      mergeAttrs: true,      // Fusionner les attributs avec les éléments
      trim: true             // Supprimer les espaces blancs
    });
    
    const result = await parser.parseStringPromise(xmlContent);
    
    return result;
    
  } catch (error) {
    // Gestion des erreurs spécifiques
    if (error.code === 'ENOENT') {
      throw new Error(`Fichier XML non trouvé: ${filePath}`);
    } else if (error.message && error.message.includes('Non-whitespace')) {
      throw new Error(`Erreur de parsing XML: Le fichier contient du XML invalide - ${error.message}`);
    } else if (error instanceof xml2js.ValidationError) {
      throw new Error(`Erreur de validation XML: ${error.message}`);
    } else {
      throw new Error(`Erreur lors de la lecture du fichier XML: ${error.message}`);
    }
  }
};

/**
 * Convertir un objet JavaScript en XML et écrire dans un fichier
 * 
 * @param {string} filePath - Chemin vers le fichier XML
 * @param {Object} data - Objet JavaScript à convertir
 * @param {boolean} createBackup - Créer une sauvegarde avant d'écrire (défaut: true)
 * @returns {Promise<void>}
 * 
 * @example
 * const data = { users: { user: [...] } };
 * await writeXMLFile('./data/xml/users.xml', data);
 */
const writeXMLFile = async (filePath, data, createBackup = true) => {
  try {
    // Créer un backup si le fichier existe et createBackup est true
    if (createBackup && fsSync.existsSync(filePath)) {
      const backupPath = `${filePath}.backup`;
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupWithTimestamp = `${filePath}.backup.${timestamp}`;
      
      // Copier le fichier actuel vers le backup
      await fs.copyFile(filePath, backupPath);
      
      // Créer aussi un backup avec timestamp
      await fs.copyFile(filePath, backupWithTimestamp);
      
      console.log(`Backup créé: ${backupPath}`);
    }
    
    // Convertir l'objet JavaScript en XML
    const builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' },
      renderOpts: { pretty: true, indent: '  ' },
      headless: false
    });
    
    const xml = builder.buildObject(data);
    
    // S'assurer que le dossier parent existe
    const dir = path.dirname(filePath);
    if (!fsSync.existsSync(dir)) {
      await fs.mkdir(dir, { recursive: true });
    }
    
    // Écrire le fichier XML
    await fs.writeFile(filePath, xml, 'utf8');
    
    console.log(`Fichier XML écrit avec succès: ${filePath}`);
    
  } catch (error) {
    // Restaurer le backup en cas d'erreur
    if (createBackup && fsSync.existsSync(`${filePath}.backup`)) {
      try {
        await fs.copyFile(`${filePath}.backup`, filePath);
        console.log('Backup restauré suite à une erreur');
      } catch (restoreError) {
        console.error('Erreur lors de la restauration du backup:', restoreError.message);
      }
    }
    
    throw new Error(`Erreur lors de l'écriture du fichier XML: ${error.message}`);
  }
};

/**
 * Trouver un élément par ID dans les données XML
 * 
 * @param {Object} xmlData - Données XML parsées
 * @param {string} id - ID de l'élément à trouver
 * @param {string} elementName - Nom de l'élément (ex: 'user', 'appointment')
 * @returns {Object|null} - L'élément trouvé ou null
 * 
 * @example
 * const data = await readXMLFile('./data/xml/users.xml');
 * const user = findById(data, 'user_001', 'user');
 * if (user) {
 *   console.log(user.nom); // "Bennani"
 * }
 */
const findById = (xmlData, id, elementName) => {
  try {
    // Obtenir le nom de l'élément racine (ex: 'users', 'appointments')
    const rootName = Object.keys(xmlData)[0];
    
    if (!xmlData[rootName]) {
      return null;
    }
    
    // Obtenir les éléments (peut être un tableau ou un seul élément)
    let elements = xmlData[rootName][elementName];
    
    if (!elements) {
      return null;
    }
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(elements)) {
      elements = [elements];
    }
    
    // Chercher l'élément par ID
    const found = elements.find(element => element.id === id);
    
    return found || null;
    
  } catch (error) {
    console.error(`Erreur lors de la recherche par ID: ${error.message}`);
    return null;
  }
};

/**
 * Filtrer les éléments par un champ et sa valeur
 * 
 * @param {Object} xmlData - Données XML parsées
 * @param {string} field - Nom du champ à filtrer
 * @param {string|number|boolean} value - Valeur à rechercher
 * @param {string} elementName - Nom de l'élément (ex: 'user', 'appointment')
 * @returns {Array} - Tableau des éléments filtrés
 * 
 * @example
 * const data = await readXMLFile('./data/xml/appointments.xml');
 * const confirmes = filterByField(data, 'status', 'confirme', 'appointment');
 * console.log(`${confirmes.length} rendez-vous confirmés`);
 */
const filterByField = (xmlData, field, value, elementName) => {
  try {
    // Obtenir le nom de l'élément racine
    const rootName = Object.keys(xmlData)[0];
    
    if (!xmlData[rootName]) {
      return [];
    }
    
    // Obtenir les éléments
    let elements = xmlData[rootName][elementName];
    
    if (!elements) {
      return [];
    }
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(elements)) {
      elements = [elements];
    }
    
    // Filtrer les éléments
    const filtered = elements.filter(element => {
      // Gérer les champs imbriqués (ex: 'patient.nom')
      if (field.includes('.')) {
        const parts = field.split('.');
        let current = element;
        for (const part of parts) {
          current = current[part];
          if (current === undefined) {
            return false;
          }
        }
        return current === value;
      }
      
      // Comparaison simple
      return element[field] === value;
    });
    
    return filtered;
    
  } catch (error) {
    console.error(`Erreur lors du filtrage: ${error.message}`);
    return [];
  }
};

/**
 * Ajouter un élément aux données XML
 * 
 * @param {Object} xmlData - Données XML parsées
 * @param {Object} newElement - Nouvel élément à ajouter
 * @param {string} elementName - Nom de l'élément (ex: 'user', 'appointment')
 * @returns {Object} - Données XML mises à jour
 * 
 * @example
 * const data = await readXMLFile('./data/xml/users.xml');
 * const newUser = { id: 'user_007', nom: 'Idrissi', ... };
 * const updatedData = addElement(data, newUser, 'user');
 * await writeXMLFile('./data/xml/users.xml', updatedData);
 */
const addElement = (xmlData, newElement, elementName) => {
  try {
    const rootName = Object.keys(xmlData)[0];
    
    if (!xmlData[rootName]) {
      throw new Error(`Racine ${rootName} non trouvée`);
    }
    
    // Obtenir les éléments existants
    let elements = xmlData[rootName][elementName];
    
    // Si aucun élément n'existe, créer un tableau
    if (!elements) {
      xmlData[rootName][elementName] = [newElement];
    } else {
      // S'assurer que c'est un tableau
      if (!Array.isArray(elements)) {
        elements = [elements];
      }
      
      // Ajouter le nouvel élément
      elements.push(newElement);
      xmlData[rootName][elementName] = elements;
    }
    
    return xmlData;
    
  } catch (error) {
    throw new Error(`Erreur lors de l'ajout d'un élément: ${error.message}`);
  }
};

/**
 * Mettre à jour un élément par ID
 * 
 * @param {Object} xmlData - Données XML parsées
 * @param {string} id - ID de l'élément à mettre à jour
 * @param {Object} updates - Modifications à appliquer
 * @param {string} elementName - Nom de l'élément
 * @returns {Object} - Données XML mises à jour
 * 
 * @example
 * const data = await readXMLFile('./data/xml/appointments.xml');
 * const updated = updateElement(data, 'rdv_001', { status: 'confirme' }, 'appointment');
 * await writeXMLFile('./data/xml/appointments.xml', updated);
 */
const updateElement = (xmlData, id, updates, elementName) => {
  try {
    const rootName = Object.keys(xmlData)[0];
    let elements = xmlData[rootName][elementName];
    
    if (!elements) {
      throw new Error(`Aucun élément ${elementName} trouvé`);
    }
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(elements)) {
      elements = [elements];
    }
    
    // Trouver l'index de l'élément
    const index = elements.findIndex(el => el.id === id);
    
    if (index === -1) {
      throw new Error(`Élément avec ID ${id} non trouvé`);
    }
    
    // Mettre à jour l'élément
    elements[index] = { ...elements[index], ...updates };
    
    xmlData[rootName][elementName] = elements;
    
    return xmlData;
    
  } catch (error) {
    throw new Error(`Erreur lors de la mise à jour: ${error.message}`);
  }
};

/**
 * Supprimer un élément par ID
 * 
 * @param {Object} xmlData - Données XML parsées
 * @param {string} id - ID de l'élément à supprimer
 * @param {string} elementName - Nom de l'élément
 * @returns {Object} - Données XML mises à jour
 * 
 * @example
 * const data = await readXMLFile('./data/xml/appointments.xml');
 * const updated = deleteElement(data, 'rdv_001', 'appointment');
 * await writeXMLFile('./data/xml/appointments.xml', updated);
 */
const deleteElement = (xmlData, id, elementName) => {
  try {
    const rootName = Object.keys(xmlData)[0];
    let elements = xmlData[rootName][elementName];
    
    if (!elements) {
      throw new Error(`Aucun élément ${elementName} trouvé`);
    }
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(elements)) {
      elements = [elements];
    }
    
    // Filtrer pour supprimer l'élément
    const filtered = elements.filter(el => el.id !== id);
    
    if (filtered.length === elements.length) {
      throw new Error(`Élément avec ID ${id} non trouvé`);
    }
    
    xmlData[rootName][elementName] = filtered;
    
    return xmlData;
    
  } catch (error) {
    throw new Error(`Erreur lors de la suppression: ${error.message}`);
  }
};

/**
 * Parse XML string to JavaScript object
 * 
 * @param {string} xmlString - XML string to parse
 * @returns {Promise<Object>} - Parsed object
 */
const parseXML = async (xmlString) => {
  try {
    const parser = new xml2js.Parser({
      explicitArray: false,
      mergeAttrs: true,
      trim: true
    });
    
    const result = await parser.parseStringPromise(xmlString);
    return result;
  } catch (error) {
    throw new Error(`Erreur lors du parsing XML: ${error.message}`);
  }
};

/**
 * Build XML string from JavaScript object
 * 
 * @param {Object} data - JavaScript object to convert
 * @returns {string} - XML string
 */
const buildXML = (data) => {
  try {
    const builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' },
      renderOpts: { pretty: true, indent: '  ' },
      headless: false
    });
    
    return builder.buildObject(data);
  } catch (error) {
    throw new Error(`Erreur lors de la construction XML: ${error.message}`);
  }
};

// ==================== Exports ====================
module.exports = {
  readXMLFile,
  writeXMLFile,
  findById,
  filterByField,
  addElement,
  updateElement,
  deleteElement,
  parseXML,
  buildXML
};
