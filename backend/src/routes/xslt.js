/**
 * ============================================
 * ROUTES - TRANSFORMATIONS XSLT
 * ============================================
 * 
 * Routes pour générer HTML et PDF depuis XML via XSLT
 * 
 * @module routes/xslt
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const colors = require('colors');
const xml2js = require('xml2js');

// Import des utilitaires
const XSLTTransformer = require('../utils/xsltTransformer');
const { readXMLFile, findById } = require('../utils/xmlParser');

// Chemins des fichiers
const APPOINTMENTS_XML_PATH = path.join(__dirname, '../data/xml/appointments.xml');
const LIST_XSLT_PATH = path.join(__dirname, '../data/xslt/appointments-list.xslt');
const CALENDAR_XSLT_PATH = path.join(__dirname, '../data/xslt/appointments-calendar.xslt');

// Instance du transformer
const transformer = XSLTTransformer.getInstance();

// ============================================
// GET /api/xslt/appointments/html
// Transforme appointments.xml en HTML tableau
// ============================================
/**
 * @route   GET /api/xslt/appointments/html
 * @desc    Génère une liste HTML des rendez-vous
 * @access  Public (devrait être protégé)
 */
router.get('/appointments/html', async (req, res) => {
  try {
    console.log(colors.cyan('📄 GET /api/xslt/appointments/html - Génération liste HTML...'));
    
    // Transformer XML → HTML
    const html = await transformer.transform(APPOINTMENTS_XML_PATH, LIST_XSLT_PATH);
    
    console.log(colors.green('✅ Liste HTML générée'));
    
    // Retourner le HTML
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/xslt/appointments/html: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du HTML',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/xslt/appointments/calendar
// Transforme appointments.xml en calendrier HTML
// ============================================
/**
 * @route   GET /api/xslt/appointments/calendar
 * @desc    Génère un calendrier HTML des rendez-vous
 * @access  Public (devrait être protégé)
 */
router.get('/appointments/calendar', async (req, res) => {
  try {
    console.log(colors.cyan('📅 GET /api/xslt/appointments/calendar - Génération calendrier...'));
    
    // Transformer XML → HTML
    const html = await transformer.transform(APPOINTMENTS_XML_PATH, CALENDAR_XSLT_PATH);
    
    console.log(colors.green('✅ Calendrier HTML généré'));
    
    // Retourner le HTML
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/xslt/appointments/calendar: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du calendrier',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/xslt/appointments/pdf
// Génère un PDF de tous les rendez-vous
// ============================================
/**
 * @route   GET /api/xslt/appointments/pdf
 * @desc    Génère et télécharge un PDF de tous les rendez-vous
 * @query   {string} type - Type de vue: 'list' (défaut) ou 'calendar'
 * @access  Public (devrait être protégé)
 */
router.get('/appointments/pdf', async (req, res) => {
  try {
    const { type = 'list' } = req.query;
    
    console.log(colors.cyan(`📄 GET /api/xslt/appointments/pdf?type=${type} - Génération PDF...`));
    
    // Choisir le template XSLT
    const xsltPath = type === 'calendar' ? CALENDAR_XSLT_PATH : LIST_XSLT_PATH;
    const filename = type === 'calendar' ? 'calendrier-rendez-vous.pdf' : 'liste-rendez-vous.pdf';
    
    // Générer le PDF en buffer
    const pdfBuffer = await transformer.transformToBuffer(APPOINTMENTS_XML_PATH, xsltPath);
    
    console.log(colors.green(`✅ PDF généré (${pdfBuffer.length} bytes)`));
    
    // Retourner le PDF
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length
    });
    
    res.send(pdfBuffer);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/xslt/appointments/pdf: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du PDF',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/xslt/appointments/custom
// Génère HTML pour rendez-vous sélectionnés
// ============================================
/**
 * @route   POST /api/xslt/appointments/custom
 * @desc    Génère un HTML pour des rendez-vous spécifiques
 * @body    {Array<string>} appointmentIds - IDs des rendez-vous
 * @body    {string} type - Type de vue: 'list' ou 'calendar'
 * @access  Public (devrait être protégé)
 */
router.post('/appointments/custom', async (req, res) => {
  try {
    const { appointmentIds, type = 'list' } = req.body;
    
    console.log(colors.cyan(`📄 POST /api/xslt/appointments/custom - ${appointmentIds?.length || 0} RDV`));
    
    // Valider les données
    if (!appointmentIds || !Array.isArray(appointmentIds) || appointmentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'appointmentIds requis (tableau non vide)'
      });
    }
    
    // Lire les données XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Extraire tous les rendez-vous
    let allAppointments = xmlData.appointments.appointment;
    if (!Array.isArray(allAppointments)) {
      allAppointments = allAppointments ? [allAppointments] : [];
    }
    
    // Filtrer les rendez-vous sélectionnés
    const filteredAppointments = allAppointments.filter(appt => 
      appointmentIds.includes(appt.id)
    );
    
    if (filteredAppointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Aucun rendez-vous trouvé avec les IDs fournis'
      });
    }
    
    console.log(colors.blue(`   ${filteredAppointments.length} rendez-vous filtrés`));
    
    // Créer un nouveau XML avec seulement les RDV filtrés
    const filteredXML = {
      appointments: {
        appointment: filteredAppointments
      }
    };
    
    // Convertir en string XML
    const builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });
    const xmlString = builder.buildObject(filteredXML);
    
    // Choisir le template XSLT
    const xsltPath = type === 'calendar' ? CALENDAR_XSLT_PATH : LIST_XSLT_PATH;
    
    // Transformer
    const html = await transformer.transformFromString(xmlString, xsltPath);
    
    console.log(colors.green('✅ HTML personnalisé généré'));
    
    // Retourner le HTML
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/xslt/appointments/custom: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du HTML personnalisé',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/xslt/appointments/:id/pdf
// Génère PDF pour un seul rendez-vous
// ============================================
/**
 * @route   GET /api/xslt/appointments/:id/pdf
 * @desc    Génère un PDF pour un rendez-vous spécifique
 * @param   {string} id - ID du rendez-vous
 * @access  Public (devrait être protégé)
 */
router.get('/appointments/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(colors.cyan(`📄 GET /api/xslt/appointments/${id}/pdf - Génération PDF...`));
    
    // Lire les données XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Trouver le rendez-vous
    const appointment = findById(xmlData, id, 'appointment');
    
    if (!appointment) {
      console.log(colors.yellow(`⚠️  Rendez-vous ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Rendez-vous avec l'ID ${id} non trouvé`
      });
    }
    
    // Créer un XML avec seulement ce RDV
    const singleXML = {
      appointments: {
        appointment: [appointment]
      }
    };
    
    // Convertir en string XML
    const builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });
    const xmlString = builder.buildObject(singleXML);
    
    // Générer le PDF
    const pdfBuffer = await transformer.transformStringToBuffer(xmlString, LIST_XSLT_PATH);
    
    console.log(colors.green(`✅ PDF généré pour RDV ${id}`));
    
    // Nom du fichier
    const filename = `rendez-vous-${id}.pdf`;
    
    // Retourner le PDF
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length
    });
    
    res.send(pdfBuffer);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/xslt/appointments/:id/pdf: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du PDF',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/xslt/appointments/custom/pdf
// Génère PDF pour rendez-vous sélectionnés
// ============================================
/**
 * @route   POST /api/xslt/appointments/custom/pdf
 * @desc    Génère un PDF pour des rendez-vous spécifiques
 * @body    {Array<string>} appointmentIds - IDs des rendez-vous
 * @body    {string} type - Type de vue: 'list' ou 'calendar'
 * @access  Public (devrait être protégé)
 */
router.post('/appointments/custom/pdf', async (req, res) => {
  try {
    const { appointmentIds, type = 'list' } = req.body;
    
    console.log(colors.cyan(`📄 POST /api/xslt/appointments/custom/pdf - ${appointmentIds?.length || 0} RDV`));
    
    // Valider les données
    if (!appointmentIds || !Array.isArray(appointmentIds) || appointmentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'appointmentIds requis (tableau non vide)'
      });
    }
    
    // Lire les données XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Extraire tous les rendez-vous
    let allAppointments = xmlData.appointments.appointment;
    if (!Array.isArray(allAppointments)) {
      allAppointments = allAppointments ? [allAppointments] : [];
    }
    
    // Filtrer les rendez-vous sélectionnés
    const filteredAppointments = allAppointments.filter(appt => 
      appointmentIds.includes(appt.id)
    );
    
    if (filteredAppointments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Aucun rendez-vous trouvé avec les IDs fournis'
      });
    }
    
    console.log(colors.blue(`   ${filteredAppointments.length} rendez-vous filtrés`));
    
    // Créer un nouveau XML avec seulement les RDV filtrés
    const filteredXML = {
      appointments: {
        appointment: filteredAppointments
      }
    };
    
    // Convertir en string XML
    const builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });
    const xmlString = builder.buildObject(filteredXML);
    
    // Choisir le template XSLT
    const xsltPath = type === 'calendar' ? CALENDAR_XSLT_PATH : LIST_XSLT_PATH;
    const filename = type === 'calendar' ? 'calendrier-selection.pdf' : 'liste-selection.pdf';
    
    // Générer le PDF
    const pdfBuffer = await transformer.transformStringToBuffer(xmlString, xsltPath);
    
    console.log(colors.green(`✅ PDF personnalisé généré (${pdfBuffer.length} bytes)`));
    
    // Retourner le PDF
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.length
    });
    
    res.send(pdfBuffer);
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/xslt/appointments/custom/pdf: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du PDF personnalisé',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
