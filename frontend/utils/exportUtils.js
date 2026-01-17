/**
 * ============================================
 * UTILITAIRES D'EXPORT
 * ============================================
 * 
 * Fonctions pour télécharger des fichiers exportés
 */

import api from './api';

/**
 * Télécharge un fichier blob
 * 
 * @param {Blob} blob - Blob à télécharger
 * @param {string} filename - Nom du fichier
 */
export const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};

/**
 * Télécharge le reçu d'un rendez-vous (PATIENT)
 * 
 * @param {string} appointmentId - ID du rendez-vous
 * @param {string} format - Format (pdf ou html)
 * @returns {Promise<void>}
 */
export const downloadRecu = async (appointmentId, format = 'pdf') => {
  try {
    console.log(`📥 Téléchargement reçu ${appointmentId} (format: ${format})`);
    
    const response = await fetch(
      `http://localhost:5000/api/export/recu/${appointmentId}?format=${format}`,
      { 
        method: 'GET',
        headers: {
          'Accept': format === 'pdf' ? 'application/pdf' : 'text/html'
        }
      }
    );
    
    if (!response.ok) {
      console.error(`❌ Erreur HTTP ${response.status}: ${response.statusText}`);
      const text = await response.text();
      console.error('Réponse serveur complète:', text);
      
      let errorData;
      try {
        errorData = JSON.parse(text);
      } catch {
        errorData = { message: text || 'Erreur inconnue' };
      }
      
      throw new Error(errorData.message || `Erreur HTTP ${response.status}`);
    }
    
    const blob = await response.blob();
    console.log(`✅ Blob reçu: ${blob.size} octets`);
    
    const extension = format === 'pdf' ? 'pdf' : 'html';
    downloadBlob(blob, `recu-${appointmentId}.${extension}`);
    
    return { success: true };
  } catch (error) {
    console.error('❌ Erreur download reçu:', error);
    throw error;
  }
};

/**
 * Télécharge l'historique complet d'un patient (PATIENT)
 * 
 * @param {string} patientId - ID du patient
 * @param {string} format - Format (pdf ou html)
 * @returns {Promise<void>}
 */
export const downloadHistorique = async (patientId, format = 'pdf') => {
  try {
    console.log(`📥 Téléchargement historique patient ${patientId} (format: ${format})`);
    
    const response = await fetch(
      `http://localhost:5000/api/export/historique/${patientId}?format=${format}`,
      { 
        method: 'GET',
        headers: {
          'Accept': format === 'pdf' ? 'application/pdf' : 'text/html'
        }
      }
    );
    
    if (!response.ok) {
      console.error(`❌ Erreur HTTP ${response.status}: ${response.statusText}`);
      const text = await response.text();
      console.error('Réponse serveur complète:', text);
      
      let errorData;
      try {
        errorData = JSON.parse(text);
      } catch {
        errorData = { message: text || 'Erreur inconnue' };
      }
      
      throw new Error(errorData.message || `Erreur HTTP ${response.status}`);
    }
    
    const blob = await response.blob();
    console.log(`✅ Blob reçu: ${blob.size} octets`);
    
    const extension = format === 'pdf' ? 'pdf' : 'html';
    downloadBlob(blob, `historique-medical-${patientId}.${extension}`);
    
    return { success: true };
  } catch (error) {
    console.error('❌ Erreur download historique:', error);
    throw error;
  }
};

/**
 * Exporte la liste globale avec filtres (SECRÉTAIRE)
 * 
 * @param {Object} filters - Filtres à appliquer
 * @param {string} format - Format (pdf, html ou xml)
 * @param {string} userName - Nom de l'utilisateur qui exporte
 * @returns {Promise<void>}
 */
export const exportGlobal = async (filters = {}, format = 'pdf', userName = 'Système') => {
  try {
    // Récupérer la langue actuelle depuis localStorage
    const locale = localStorage.getItem('locale') || 'fr';
    
    console.log('📤 Envoi export avec filtres:', JSON.stringify(filters));
    
    const response = await fetch(
      'http://localhost:5000/api/export/global',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filters,
          format,
          exportUser: userName,
          locale: locale // Passer la langue pour traduire le PDF
        })
      }
    );
    
    if (!response.ok) {
      throw new Error('Erreur lors de l\'export');
    }
    
    const blob = await response.blob();
    const extension = format === 'xml' ? 'xml' : format === 'html' ? 'html' : 'pdf';
    // Utiliser la date du filtre si disponible, sinon la date d'aujourd'hui
    const exportDate = filters.date || filters.dateDebut || new Date().toISOString().split('T')[0];
    console.log(`💾 Nom du fichier d'export: export-rendez-vous-${exportDate}.${extension}`);
    downloadBlob(blob, `export-rendez-vous-${exportDate}.${extension}`);
    
    return { success: true };
  } catch (error) {
    console.error('Erreur export global:', error);
    throw error;
  }
};

/**
 * Filtre les rendez-vous avec XPath (SECRÉTAIRE)
 * 
 * @param {Object} filters - Filtres XPath
 * @returns {Promise<Object>} - Résultats filtrés
 */
export const filterWithXPath = async (filters = {}) => {
  try {
    const response = await api.post('/export/filter', { filters });
    return response.data;
  } catch (error) {
    console.error('Erreur filtrage XPath:', error);
    throw error;
  }
};

/**
 * Récupère les statistiques via XPath
 * 
 * @param {string} patientId - ID patient (optionnel)
 * @returns {Promise<Object>} - Statistiques
 */
export const getXPathStatistics = async (patientId = null) => {
  try {
    const url = patientId 
      ? `/export/statistics?patientId=${patientId}`
      : '/export/statistics';
    
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    console.error('Erreur statistiques XPath:', error);
    throw error;
  }
};
