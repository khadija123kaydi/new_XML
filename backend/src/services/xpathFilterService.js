/**
 * ============================================
 * SERVICE DE FILTRAGE XPATH
 * ============================================
 * 
 * Service pour construire et exécuter des requêtes XPath
 * sur les documents XML
 */

const xpath = require('xpath');
const { DOMParser } = require('xmldom');
const fs = require('fs').promises;
const path = require('path');

class XPathFilterService {
  /**
   * Construit une requête XPath selon les filtres
   * 
   * @param {Object} filters - Filtres à appliquer
   * @returns {string} - Expression XPath
   */
  buildXPathQuery(filters = {}) {
    let conditions = [];
    
    // Filtre par statut
    if (filters.status) {
      conditions.push(`status='${filters.status}'`);
    }
    
    // Filtre par patient
    if (filters.patientId) {
      conditions.push(`patientId='${filters.patientId}'`);
    }
    
    // Filtre par médecin
    if (filters.medecinId) {
      conditions.push(`medecinId='${filters.medecinId}'`);
    }
    
    // Filtre par secrétaire
    if (filters.secretaireId) {
      conditions.push(`secretaireId='${filters.secretaireId}'`);
    }
    
    // Filtre par date - TOUJOURS utiliser une égalité exacte pour une date unique
    // Si dateDebut = dateFin (même date), utiliser une égalité exacte
    if (filters.dateDebut && filters.dateFin && filters.dateDebut === filters.dateFin) {
      conditions.push(`date='${filters.dateDebut}'`);
    } else if (filters.date) {
      // Si seulement date est défini, utiliser une égalité exacte
      conditions.push(`date='${filters.date}'`);
    } else {
      // Sinon, utiliser les filtres de plage de dates (pour les plages)
      if (filters.dateDebut) {
        conditions.push(`date >= '${filters.dateDebut}'`);
      }
      
      if (filters.dateFin) {
        conditions.push(`date <= '${filters.dateFin}'`);
      }
    }
    
    // Filtre par motif (recherche partielle)
    if (filters.motif) {
      conditions.push(`contains(motif, '${filters.motif}')`);
    }
    
    // Filtre par nom de patient (recherche partielle)
    if (filters.patientNom) {
      conditions.push(`contains(patientId, '${filters.patientNom}')`);
    }
    
    // Construire l'expression XPath
    let xpathQuery = '//appointment';
    
    if (conditions.length > 0) {
      xpathQuery += '[' + conditions.join(' and ') + ']';
    }
    
    console.log(`🔍 XPath Query construite: ${xpathQuery}`);
    console.log(`📋 Conditions:`, conditions);
    
    return xpathQuery;
  }
  
  /**
   * Exécute une requête XPath sur un fichier XML
   * 
   * @param {string} xmlFilePath - Chemin vers le fichier XML
   * @param {string} xpathQuery - Expression XPath
   * @returns {Array} - Résultats de la requête
   */
  async executeXPathQuery(xmlFilePath, xpathQuery) {
    try {
      // Lire le fichier XML
      const xmlContent = await fs.readFile(xmlFilePath, 'utf-8');
      
      // Parser le XML
      const doc = new DOMParser().parseFromString(xmlContent);
      
      // Exécuter la requête XPath
      const nodes = xpath.select(xpathQuery, doc);
      console.log(`📊 Nombre de nœuds trouvés par XPath: ${nodes.length}`);
      
      // Convertir les nœuds en objets JavaScript
      const results = nodes.map(node => this.nodeToObject(node));
      console.log(`📦 Nombre de résultats convertis: ${results.length}`);
      if (results.length > 0) {
        console.log(`📋 Premier résultat:`, JSON.stringify(results[0], null, 2));
      }
      
      return results;
    } catch (error) {
      console.error('❌ Erreur XPath:', error);
      throw new Error(`Erreur lors de l'exécution de la requête XPath: ${error.message}`);
    }
  }
  
  /**
   * Filtre les rendez-vous selon les critères
   * 
   * @param {Object} filters - Filtres à appliquer
   * @returns {Array} - Rendez-vous filtrés
   */
  async filterAppointments(filters = {}) {
    const xmlFilePath = path.join(__dirname, '../data/xml/appointments.xml');
    const xpathQuery = this.buildXPathQuery(filters);
    
    console.log(`🔍 Requête XPath: ${xpathQuery}`);
    console.log(`📅 Filtres reçus:`, JSON.stringify(filters));
    
    const results = await this.executeXPathQuery(xmlFilePath, xpathQuery);
    console.log(`✅ Résultats XPath: ${results.length} rendez-vous trouvés`);
    
    return results;
  }
  
  /**
   * Filtre les utilisateurs selon les critères
   * 
   * @param {Object} filters - Filtres à appliquer
   * @returns {Array} - Utilisateurs filtrés
   */
  async filterUsers(filters = {}) {
    const xmlFilePath = path.join(__dirname, '../data/xml/users.xml');
    
    let conditions = [];
    
    if (filters.role) {
      conditions.push(`role='${filters.role}'`);
    }
    
    if (filters.actif !== undefined) {
      conditions.push(`actif='${filters.actif}'`);
    }
    
    if (filters.nom) {
      conditions.push(`contains(nom, '${filters.nom}')`);
    }
    
    let xpathQuery = '//user';
    if (conditions.length > 0) {
      xpathQuery += '[' + conditions.join(' and ') + ']';
    }
    
    console.log(`🔍 Requête XPath Users: ${xpathQuery}`);
    
    return await this.executeXPathQuery(xmlFilePath, xpathQuery);
  }
  
  /**
   * Compte les rendez-vous selon un filtre
   * 
   * @param {Object} filters - Filtres à appliquer
   * @returns {number} - Nombre de rendez-vous
   */
  async countAppointments(filters = {}) {
    const appointments = await this.filterAppointments(filters);
    return appointments.length;
  }
  
  /**
   * Statistiques avancées avec XPath
   * 
   * @param {string} patientId - ID du patient (optionnel)
   * @returns {Object} - Statistiques
   */
  async getStatistics(patientId = null) {
    const xmlFilePath = path.join(__dirname, '../data/xml/appointments.xml');
    const xmlContent = await fs.readFile(xmlFilePath, 'utf-8');
    const doc = new DOMParser().parseFromString(xmlContent);
    
    const baseFilter = patientId ? `[patientId='${patientId}']` : '';
    
    return {
      total: xpath.select(`count(//appointment${baseFilter})`, doc),
      confirme: xpath.select(`count(//appointment${baseFilter}[status='confirme'])`, doc),
      en_attente: xpath.select(`count(//appointment${baseFilter}[status='en_attente'])`, doc),
      annule: xpath.select(`count(//appointment${baseFilter}[status='annule'])`, doc),
      termine: xpath.select(`count(//appointment${baseFilter}[status='termine'])`, doc),
    };
  }
  
  /**
   * Convertit un nœud XML en objet JavaScript
   * 
   * @param {Node} node - Nœud XML
   * @returns {Object} - Objet JavaScript
   */
  nodeToObject(node) {
    const obj = {};
    
    // Parcourir les enfants
    if (node.childNodes) {
      for (let i = 0; i < node.childNodes.length; i++) {
        const child = node.childNodes[i];
        
        // Ignorer les nœuds texte vides
        if (child.nodeType === 3 && child.nodeValue.trim() === '') {
          continue;
        }
        
        // Nœud élément
        if (child.nodeType === 1) {
          const childName = child.nodeName;
          const childValue = child.textContent;
          obj[childName] = childValue;
        }
      }
    }
    
    return obj;
  }
  
  /**
   * Requête XPath personnalisée
   * 
   * @param {string} xmlFile - Nom du fichier XML
   * @param {string} customXPath - Expression XPath personnalisée
   * @returns {Array} - Résultats
   */
  async customQuery(xmlFile, customXPath) {
    const xmlFilePath = path.join(__dirname, `../data/xml/${xmlFile}`);
    
    // Validation basique de sécurité
    if (customXPath.includes('..') || customXPath.includes('document')) {
      throw new Error('Requête XPath non autorisée');
    }
    
    return await this.executeXPathQuery(xmlFilePath, customXPath);
  }
}

module.exports = new XPathFilterService();
