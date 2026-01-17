/**
 * ============================================
 * ROUTES D'EXPORT
 * ============================================
 * 
 * Routes pour exporter des documents (PDF/HTML/XML)
 * avec XSLT et XPath
 */

const express = require('express');
const router = express.Router();
const exportService = require('../services/exportService');
const xpathFilterService = require('../services/xpathFilterService');
const { readXMLFile } = require('../utils/xmlParser');
const path = require('path');

const USERS_XML_PATH = path.join(__dirname, '../data/xml/users.xml');

/**
 * ============================================
 * GET /api/export/recu/:id
 * ============================================
 * Exporte le reçu d'un rendez-vous
 */
router.get('/recu/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'pdf' } = req.query;
    
    console.log(`📄 Export reçu RDV ${id} (format: ${format})`);
    
    const content = await exportService.exportRecuRdv(id, format);
    
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html');
      res.send(content);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="recu-${id}.pdf"`);
      res.send(content);
    }
  } catch (error) {
    console.error('Erreur export reçu:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'export du reçu',
      error: error.message
    });
  }
});

/**
 * ============================================
 * GET /api/export/historique/:patientId
 * ============================================
 * Exporte l'historique complet d'un patient
 */
router.get('/historique/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { format = 'pdf' } = req.query;
    
    console.log(`📊 Export historique patient ${patientId} (format: ${format})`);
    
    // Récupérer les infos du patient
    const usersData = await readXMLFile(USERS_XML_PATH);
    const users = Array.isArray(usersData.users.user) 
      ? usersData.users.user 
      : [usersData.users.user];
    
    const patient = users.find(u => u.id === patientId);
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient non trouvé'
      });
    }
    
    const patientInfo = {
      nom: patient.nom,
      prenom: patient.prenom
    };
    
    const content = await exportService.exportHistoriquePatient(patientId, patientInfo, format);
    
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html');
      res.send(content);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="historique-${patientId}.pdf"`);
      res.send(content);
    }
  } catch (error) {
    console.error('Erreur export historique:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'export de l\'historique',
      error: error.message
    });
  }
});

/**
 * ============================================
 * POST /api/export/global
 * ============================================
 * Exporte la liste globale avec filtres
 */
router.post('/global', async (req, res) => {
  try {
    const { filters = {}, format = 'pdf', exportUser = 'Système', locale = 'fr' } = req.body;
    
    console.log(`📊 Export global (format: ${format}, locale: ${locale}, filtres:`, filters, ')');
    
    const exportInfo = {
      userName: exportUser,
      locale: locale
    };
    
    const content = await exportService.exportGlobal(filters, exportInfo, format);
    
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html');
      res.send(content);
    } else if (format === 'xml') {
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Content-Disposition', 'attachment; filename="export-rendez-vous.xml"');
      res.send(content);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="export-rendez-vous.pdf"');
      res.send(content);
    }
  } catch (error) {
    console.error('Erreur export global:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'export global',
      error: error.message
    });
  }
});

/**
 * ============================================
 * POST /api/export/filter
 * ============================================
 * Filtre les rendez-vous avec XPath
 */
router.post('/filter', async (req, res) => {
  try {
    const { filters = {} } = req.body;
    
    console.log(`🔍 Filtrage XPath:`, filters);
    
    const results = await xpathFilterService.filterAppointments(filters);
    
    res.json({
      success: true,
      message: `${results.length} rendez-vous trouvés`,
      count: results.length,
      data: results
    });
  } catch (error) {
    console.error('Erreur filtrage:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du filtrage',
      error: error.message
    });
  }
});

/**
 * ============================================
 * GET /api/export/statistics
 * ============================================
 * Statistiques via XPath
 */
router.get('/statistics', async (req, res) => {
  try {
    const { patientId } = req.query;
    
    console.log(`📊 Statistiques XPath ${patientId ? `pour ${patientId}` : 'globales'}`);
    
    const stats = await xpathFilterService.getStatistics(patientId);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Erreur statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul des statistiques',
      error: error.message
    });
  }
});

/**
 * ============================================
 * POST /api/export/xpath/custom
 * ============================================
 * Requête XPath personnalisée (admin seulement)
 */
router.post('/xpath/custom', async (req, res) => {
  try {
    const { xmlFile, xpathQuery } = req.body;
    
    if (!xmlFile || !xpathQuery) {
      return res.status(400).json({
        success: false,
        message: 'xmlFile et xpathQuery sont requis'
      });
    }
    
    console.log(`🔍 Requête XPath personnalisée: ${xpathQuery}`);
    
    const results = await xpathFilterService.customQuery(xmlFile, xpathQuery);
    
    res.json({
      success: true,
      count: results.length,
      data: results
    });
  } catch (error) {
    console.error('Erreur requête XPath:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la requête XPath',
      error: error.message
    });
  }
});

module.exports = router;
