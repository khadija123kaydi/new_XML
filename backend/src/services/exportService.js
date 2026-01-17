/**
 * ============================================
 * SERVICE D'EXPORT AVEC XSLT
 * ============================================
 * 
 * Service pour exporter des documents via XSLT
 * et générer des PDF
 */

const fs = require('fs').promises;
const path = require('path');
const { DOMParser, XMLSerializer } = require('xmldom');
const puppeteer = require('puppeteer');
const xpathFilterService = require('./xpathFilterService');

// Utiliser xslt4node pour les transformations XSLT
let xslt4node;
try {
  xslt4node = require('xslt4node');
} catch (e) {
  console.warn('⚠️ xslt4node non installé, utilisation de la méthode alternative');
}

class ExportService {
  /**
   * Transforme XML en HTML via templates JavaScript
   * (Alternative à XSLT qui ne fonctionne pas bien sur Windows)
   * 
   * @param {string} xmlContent - Contenu XML
   * @param {string} xsltFileName - Nom du fichier template
   * @param {Object} parameters - Paramètres
   * @returns {string} - HTML résultant
   */
  async transformWithXSLT(xmlContent, xsltFileName, parameters = {}) {
    try {
      console.log(`🔄 Transformation ${xsltFileName}...`);
      
      // Parser le XML
      const xmlDoc = new DOMParser().parseFromString(xmlContent, 'text/xml');
      const appointments = xmlDoc.getElementsByTagName('appointment');
      
      // Convertir en tableau d'objets
      const appointmentsArray = [];
      for (let i = 0; i < appointments.length; i++) {
        const apt = appointments[i];
        const aptObj = {};
        
        for (let j = 0; j < apt.childNodes.length; j++) {
          const child = apt.childNodes[j];
          if (child.nodeType === 1) { // Element node
            aptObj[child.nodeName] = child.textContent;
          }
        }
        
        appointmentsArray.push(aptObj);
      }
      
      console.log(`✅ ${appointmentsArray.length} rendez-vous parsés depuis le XML`);
      if (appointmentsArray.length > 0) {
        console.log(`📋 Premier rendez-vous parsé:`, JSON.stringify(appointmentsArray[0], null, 2));
      } else {
        console.warn(`⚠️ Aucun rendez-vous dans le XML ! Vérifiez le contenu XML.`);
        console.log(`📄 Extrait du XML (premiers 500 caractères):`, xmlContent.substring(0, 500));
      }
      
      // Générer le HTML selon le template
      if (xsltFileName === 'recu-rdv.xslt') {
        return this.generateRecuHTML(appointmentsArray[0]);
      } else if (xsltFileName === 'historique-patient.xslt') {
        return this.generateHistoriqueHTML(appointmentsArray, parameters);
      } else if (xsltFileName === 'export-global.xslt') {
        console.log(`📊 Génération HTML avec ${appointmentsArray.length} rendez-vous`);
        return this.generateGlobalHTML(appointmentsArray, parameters);
      }
      
      throw new Error(`Template inconnu: ${xsltFileName}`);
    } catch (error) {
      console.error('❌ Erreur transformation:', error);
      throw new Error(`Erreur lors de la transformation: ${error.message}`);
    }
  }
  
  /**
   * Génère le HTML pour un reçu
   */
  async generateRecuHTML(appointment, lang = 'fr') {
    // Traduire si nécessaire
    if (lang !== 'fr') {
      const translationService = require('./translationService');
      if (appointment.motif) {
        appointment.motif = await translationService.translateText(appointment.motif, lang);
      }
      if (appointment.notes) {
        appointment.notes = await translationService.translateText(appointment.notes, lang);
      }
    }
    
    const direction = lang === 'ar' ? 'rtl' : 'ltr';
    const fontFamily = lang === 'ar' ? "'Cairo', 'Tajawal', sans-serif" : "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
    
    return this._generateRecuHTMLContent(appointment, direction, fontFamily);
  }
  
  _generateRecuHTMLContent(appointment, direction = 'ltr', fontFamily = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif") {
    const statusLabels = {
      'confirme': '✅ Confirmé',
      'en_attente': '⏳ En Attente',
      'termine': '✔️ Terminé',
      'annule': '❌ Annulé'
    };
    
    const statusColors = {
      'confirme': 'background: #d4edda; color: #155724;',
      'en_attente': 'background: #fff3cd; color: #856404;',
      'termine': 'background: #cce5ff; color: #004085;',
      'annule': 'background: #f8d7da; color: #721c24;'
    };
    
    return `<!DOCTYPE html>
<html dir="${direction}" lang="${direction === 'rtl' ? 'ar' : 'fr'}">
<head>
  <meta charset="UTF-8">
  <title>Reçu de Rendez-vous</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: ${fontFamily};
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 { font-size: 2.5em; margin-bottom: 10px; }
    .header p { font-size: 1.1em; opacity: 0.9; }
    .content { padding: 40px; }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      color: #667eea;
      font-size: 1.3em;
      font-weight: 700;
      margin-bottom: 15px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
    }
    .info-row {
      display: flex;
      padding: 15px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .info-label {
      font-weight: 600;
      color: #555;
      width: 200px;
    }
    .info-value {
      color: #333;
      flex: 1;
      font-weight: 500;
    }
    .status-badge {
      display: inline-block;
      padding: 8px 20px;
      border-radius: 25px;
      font-weight: 700;
      font-size: 0.9em;
      ${statusColors[appointment.status] || ''}
    }
    .footer {
      background: #f8f9fa;
      padding: 30px;
      text-align: center;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🦷 Reçu de Rendez-vous</h1>
      <p>Cabinet Dentaire</p>
    </div>
    
    <div class="content">
      <div class="section">
        <div class="section-title">Informations Patient</div>
        <div class="info-row">
          <div class="info-label">Nom Complet :</div>
          <div class="info-value">${appointment.patientPrenom || ''} ${appointment.patientNom || ''}</div>
        </div>
        <div class="info-row">
          <div class="info-label">ID Patient :</div>
          <div class="info-value">${appointment.patientId || ''}</div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Détails du Rendez-vous</div>
        <div class="info-row">
          <div class="info-label">Numéro RDV :</div>
          <div class="info-value"><strong>${appointment.id || ''}</strong></div>
        </div>
        <div class="info-row">
          <div class="info-label">Date :</div>
          <div class="info-value">${appointment.date || ''}</div>
        </div>
        <div class="info-row">
          <div class="info-label">Heure :</div>
          <div class="info-value">${appointment.heure || ''}</div>
        </div>
        <div class="info-row">
          <div class="info-label">Durée :</div>
          <div class="info-value">${appointment.duree || ''} minutes</div>
        </div>
        <div class="info-row">
          <div class="info-label">Médecin :</div>
          <div class="info-value">${appointment.medecinNom || ''}</div>
        </div>
        <div class="info-row">
          <div class="info-label">Motif :</div>
          <div class="info-value">${appointment.motif || ''}</div>
        </div>
        ${appointment.notes ? `<div class="info-row">
          <div class="info-label">Notes :</div>
          <div class="info-value">${appointment.notes}</div>
        </div>` : ''}
        <div class="info-row">
          <div class="info-label">Statut :</div>
          <div class="info-value">
            <span class="status-badge">${statusLabels[appointment.status] || appointment.status}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer">
      <p><strong>Cabinet Dentaire</strong> - Système de Gestion</p>
      <p style="margin-top: 10px;">Document généré automatiquement</p>
    </div>
  </div>
</body>
</html>`;
  }
  
  /**
   * Génère le HTML pour l'historique patient
   */
  generateHistoriqueHTML(appointments, parameters) {
    const statusLabels = {
      'confirme': '✅ Confirmé',
      'en_attente': '⏳ En Attente',
      'termine': '✔️ Terminé',
      'annule': '❌ Annulé'
    };
    
    const rows = appointments.map(apt => `
      <tr>
        <td><strong>${apt.date || ''}</strong></td>
        <td>${apt.heure || ''}</td>
        <td>${apt.medecinNom || ''}</td>
        <td>${apt.motif || ''}</td>
        <td>${apt.duree || ''} min</td>
        <td><span class="status-badge status-${apt.status}">${statusLabels[apt.status] || apt.status}</span></td>
      </tr>
    `).join('');
    
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Historique Médical</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 { font-size: 2.5em; margin-bottom: 10px; }
    .content { padding: 40px; }
    .patient-info {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 25px;
      border-radius: 15px;
      margin-bottom: 30px;
    }
    .patient-info h2 { color: #667eea; font-size: 1.5em; margin-bottom: 15px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    thead { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
    thead th { padding: 15px; text-align: left; }
    tbody tr { border-bottom: 1px solid #e0e0e0; }
    tbody tr:hover { background: #f8f9fa; }
    tbody td { padding: 15px; }
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      border-radius: 20px;
      font-weight: 700;
      font-size: 0.85em;
    }
    .status-confirme { background: #d4edda; color: #155724; }
    .status-en_attente { background: #fff3cd; color: #856404; }
    .status-termine { background: #cce5ff; color: #004085; }
    .status-annule { background: #f8d7da; color: #721c24; }
    .footer {
      background: #f8f9fa;
      padding: 30px;
      text-align: center;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📋 Historique Médical</h1>
      <p>Tous vos rendez-vous dentaires</p>
    </div>
    
    <div class="content">
      <div class="patient-info">
        <h2>🧑 Patient</h2>
        <p><strong>Nom :</strong> ${parameters.patientPrenom || ''} ${parameters.patientNom || ''}</p>
        <p><strong>ID :</strong> ${parameters.patientId || ''}</p>
      </div>
      
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Heure</th>
            <th>Médecin</th>
            <th>Motif</th>
            <th>Durée</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <p><strong>Cabinet Dentaire</strong> - Système de Gestion</p>
      <p style="margin-top: 10px;">Document généré automatiquement</p>
    </div>
  </div>
</body>
</html>`;
  }
  
  /**
   * Génère le HTML pour l'export global
   */
  generateGlobalHTML(appointments, parameters) {
    console.log(`📊 generateGlobalHTML appelé avec ${appointments.length} rendez-vous`);
    console.log(`📋 Paramètres:`, JSON.stringify(parameters, null, 2));
    
    const statusLabels = {
      'confirme': '✅ Confirmé',
      'en_attente': '⏳ En Attente',
      'termine': '✔️ Terminé',
      'annule': '❌ Annulé'
    };
    
    const stats = {
      confirme: appointments.filter(a => a.status === 'confirme').length,
      en_attente: appointments.filter(a => a.status === 'en_attente').length,
      termine: appointments.filter(a => a.status === 'termine').length,
      annule: appointments.filter(a => a.status === 'annule').length
    };
    
    console.log(`📊 Statistiques calculées:`, stats);
    console.log(`📋 Premier rendez-vous dans generateGlobalHTML:`, appointments.length > 0 ? JSON.stringify(appointments[0], null, 2) : 'Aucun');
    
    const rows = appointments.map(apt => `
      <tr>
        <td><strong>${apt.id || ''}</strong></td>
        <td>${apt.date || ''}</td>
        <td>${apt.heure || ''}</td>
        <td>${apt.patientPrenom || ''} ${apt.patientNom || ''}</td>
        <td>${apt.medecinNom || ''}</td>
        <td>${apt.motif || ''}</td>
        <td>${apt.duree || ''} min</td>
        <td><span class="status-badge status-${apt.status}">${statusLabels[apt.status] || apt.status}</span></td>
      </tr>
    `).join('');
    
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Export Global - Rendez-vous</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
    }
    .container {
      max-width: 1400px;
      margin: 0 auto;
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 { font-size: 2.5em; margin-bottom: 10px; }
    .content { padding: 40px; }
    .export-info {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 20px 30px;
      border-radius: 15px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      margin-bottom: 30px;
    }
    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 15px;
      text-align: center;
    }
    .stat-card .number { font-size: 2.5em; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 0.9em; }
    thead { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
    thead th { padding: 12px; text-align: left; }
    tbody tr { border-bottom: 1px solid #e0e0e0; }
    tbody tr:hover { background: #f8f9fa; }
    tbody td { padding: 10px; }
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      border-radius: 20px;
      font-weight: 700;
      font-size: 0.8em;
    }
    .status-confirme { background: #d4edda; color: #155724; }
    .status-en_attente { background: #fff3cd; color: #856404; }
    .status-termine { background: #cce5ff; color: #004085; }
    .status-annule { background: #f8d7da; color: #721c24; }
    .footer {
      background: #f8f9fa;
      padding: 30px;
      text-align: center;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Export Global des Rendez-vous</h1>
      <p>Liste complète des consultations du cabinet</p>
    </div>
    
    <div class="content">
      <div class="export-info">
        <div>
          <p><strong>Exporté par :</strong> ${parameters.exportUser || 'Système'}</p>
          ${parameters.filterStatus ? `<p><strong>Filtre statut :</strong> ${parameters.filterStatus}</p>` : ''}
        </div>
        <div style="text-align: right;">
          <p>Nombre total :</p>
          <p style="font-size: 2em; font-weight: 700; color: #667eea;">${appointments.length}</p>
        </div>
      </div>
      
      <div class="stats">
        <div class="stat-card">
          <div class="number">${stats.confirme}</div>
          <div>✅ Confirmés</div>
        </div>
        <div class="stat-card">
          <div class="number">${stats.en_attente}</div>
          <div>⏳ En Attente</div>
        </div>
        <div class="stat-card">
          <div class="number">${stats.termine}</div>
          <div>✔️ Terminés</div>
        </div>
        <div class="stat-card">
          <div class="number">${stats.annule}</div>
          <div>❌ Annulés</div>
        </div>
      </div>
      
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Date</th>
            <th>Heure</th>
            <th>Patient</th>
            <th>Médecin</th>
            <th>Motif</th>
            <th>Durée</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <p><strong>Cabinet Dentaire</strong> - Système de Gestion</p>
      <p style="margin-top: 10px;">Document généré automatiquement</p>
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Génère un PDF à partir de HTML
   * 
   * @param {string} html - Contenu HTML
   * @param {Object} options - Options PDF
   * @returns {Buffer} - PDF en buffer
   */
  async generatePDF(html, options = {}) {
    let browser;
    try {
      console.log('🚀 Lancement de Puppeteer...');
      
      browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox', 
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu'
        ],
        // Utiliser Chrome du système si disponible
        executablePath: process.env.CHROME_PATH || undefined
      });
      
      console.log('✅ Puppeteer lancé, création de la page...');
      
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      
      console.log('✅ Contenu HTML chargé, génération PDF...');
      
      const pdfOptions = {
        format: options.format || 'A4',
        printBackground: true,
        margin: options.margin || {
          top: '20mm',
          right: '15mm',
          bottom: '20mm',
          left: '15mm'
        },
        ...options
      };
      
      const pdfBuffer = await page.pdf(pdfOptions);
      
      console.log(`✅ PDF généré: ${pdfBuffer.length} octets`);
      
      return pdfBuffer;
    } catch (error) {
      console.error('❌ Erreur génération PDF:', error);
      console.error('Stack:', error.stack);
      
      // Si Puppeteer échoue, on suggère HTML
      throw new Error(`Impossible de générer le PDF (Puppeteer). Essayez le format HTML. Erreur: ${error.message}`);
    } finally {
      if (browser) {
        try {
          await browser.close();
        } catch (closeError) {
          console.warn('⚠️ Erreur fermeture browser:', closeError.message);
        }
      }
    }
  }
  
  /**
   * Enrichit un rendez-vous avec les noms des utilisateurs
   * 
   * @param {Object} appointment - Rendez-vous à enrichir
   * @returns {Object} - Rendez-vous enrichi
   */
  async enrichAppointment(appointment) {
    try {
      // Charger les utilisateurs
      const usersPath = path.join(__dirname, '../data/xml/users.xml');
      const usersXml = await fs.readFile(usersPath, 'utf-8');
      
      // Parser et chercher les utilisateurs
      const users = await xpathFilterService.customQuery('users.xml', '//user');
      
      // Trouver le patient
      const patient = users.find(u => u.id === appointment.patientId);
      if (patient) {
        appointment.patientNom = patient.nom || '';
        appointment.patientPrenom = patient.prenom || '';
      }
      
      // Trouver le médecin
      const medecin = users.find(u => u.id === appointment.medecinId);
      if (medecin) {
        appointment.medecinNom = `Dr. ${medecin.prenom} ${medecin.nom}`;
      }
      
      // Trouver la secrétaire
      if (appointment.secretaireId) {
        const secretaire = users.find(u => u.id === appointment.secretaireId);
        if (secretaire) {
          appointment.secretaireNom = `${secretaire.prenom} ${secretaire.nom}`;
        }
      }
      
      return appointment;
    } catch (error) {
      console.error('Erreur enrichissement:', error);
      return appointment; // Retourner sans enrichissement en cas d'erreur
    }
  }

  /**
   * Exporte un reçu de rendez-vous
   * 
   * @param {string} appointmentId - ID du rendez-vous
   * @param {string} format - Format de sortie ('html' ou 'pdf')
   * @returns {string|Buffer} - Contenu exporté
   */
  async exportRecuRdv(appointmentId, format = 'pdf') {
    try {
      console.log(`📄 Début export reçu ${appointmentId}`);
      
      // Filtrer pour obtenir uniquement ce rendez-vous (via XPath)
      const appointments = await xpathFilterService.customQuery(
        'appointments.xml',
        `//appointment[id='${appointmentId}']`
      );
      
      if (appointments.length === 0) {
        throw new Error('Rendez-vous non trouvé');
      }
      
      console.log(`✅ RDV trouvé:`, appointments[0]);
      
      // Enrichir avec les noms
      const enrichedAppointment = await this.enrichAppointment(appointments[0]);
      
      console.log(`✅ RDV enrichi:`, enrichedAppointment);
      
      // Reconstruire un XML avec uniquement ce rendez-vous
      const singleAppointmentXml = `<?xml version="1.0" encoding="UTF-8"?>
<appointments>
  ${this.objectToXml(enrichedAppointment, 'appointment')}
</appointments>`;
      
      console.log(`📝 XML généré:`, singleAppointmentXml.substring(0, 300));
      
      // Transformer avec XSLT
      const html = await this.transformWithXSLT(
        singleAppointmentXml,
        'recu-rdv.xslt'
      );
      
      console.log(`✅ HTML généré: ${html.length} caractères`);
      
      if (format === 'html') {
        return html;
      }
      
      // Générer PDF
      console.log(`📄 Génération PDF...`);
      const pdf = await this.generatePDF(html);
      console.log(`✅ PDF généré: ${pdf.length} octets`);
      
      return pdf;
    } catch (error) {
      console.error('❌ Erreur export reçu:', error);
      throw error;
    }
  }
  
  /**
   * Exporte l'historique complet d'un patient
   * 
   * @param {string} patientId - ID du patient
   * @param {Object} patientInfo - Infos du patient
   * @param {string} format - Format de sortie
   * @returns {string|Buffer} - Contenu exporté
   */
  async exportHistoriquePatient(patientId, patientInfo, format = 'pdf') {
    try {
      console.log(`📊 Début export historique patient ${patientId}`);
      
      // Récupérer tous les rendez-vous du patient
      const appointments = await xpathFilterService.customQuery(
        'appointments.xml',
        `//appointment[patientId='${patientId}']`
      );
      
      console.log(`✅ ${appointments.length} RDV trouvés pour le patient`);
      
      // Enrichir tous les rendez-vous
      const enrichedAppointments = await Promise.all(
        appointments.map(apt => this.enrichAppointment(apt))
      );
      
      // Reconstruire le XML avec les RDV enrichis
      const appointmentsXml = enrichedAppointments.map(apt => 
        this.objectToXml(apt, 'appointment')
      ).join('\n  ');
      
      const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<appointments>
  ${appointmentsXml}
</appointments>`;
      
      console.log(`📝 XML généré avec ${enrichedAppointments.length} RDV`);
      
      // Paramètres pour XSLT
      const parameters = {
        patientId: patientId,
        patientNom: patientInfo.nom || '',
        patientPrenom: patientInfo.prenom || ''
      };
      
      // Transformer avec XSLT
      const html = await this.transformWithXSLT(
        xmlContent,
        'historique-patient.xslt',
        parameters
      );
      
      console.log(`✅ HTML généré: ${html.length} caractères`);
      
      if (format === 'html') {
        return html;
      }
      
      console.log(`📄 Génération PDF...`);
      const pdf = await this.generatePDF(html, { format: 'A4' });
      console.log(`✅ PDF généré: ${pdf.length} octets`);
      
      return pdf;
    } catch (error) {
      console.error('❌ Erreur export historique:', error);
      throw error;
    }
  }
  
  /**
   * Exporte la liste globale des rendez-vous
   * 
   * @param {Object} filters - Filtres à appliquer
   * @param {Object} exportInfo - Infos sur l'export
   * @param {string} format - Format de sortie
   * @returns {string|Buffer} - Contenu exporté
   */
  async exportGlobal(filters = {}, exportInfo = {}, format = 'pdf') {
    try {
      console.log(`📊 Début export global (filtres:`, JSON.stringify(filters), `)`);
      console.log(`📅 Date dans les filtres: date=${filters.date}, dateDebut=${filters.dateDebut}, dateFin=${filters.dateFin}`);
      
      let appointments;
      
      // Si des filtres sont appliqués, utiliser XPath
      if (Object.keys(filters).length > 0) {
        // Filtrer avec XPath
        appointments = await xpathFilterService.filterAppointments(filters);
        console.log(`✅ ${appointments.length} RDV filtrés pour la date: ${filters.date || filters.dateDebut || 'toutes dates'}`);
      } else {
        // Charger tous les rendez-vous
        appointments = await xpathFilterService.customQuery('appointments.xml', '//appointment');
        console.log(`✅ ${appointments.length} RDV au total`);
      }
      
      // Enrichir tous les rendez-vous
      console.log(`📋 Avant enrichissement: ${appointments.length} rendez-vous`);
      if (appointments.length > 0) {
        console.log(`📋 Premier RDV avant enrichissement:`, JSON.stringify(appointments[0], null, 2));
      }
      
      let enrichedAppointments = await Promise.all(
        appointments.map(apt => this.enrichAppointment(apt))
      );
      
      // Filtrer les rendez-vous null ou undefined après enrichissement
      enrichedAppointments = enrichedAppointments.filter(apt => apt !== null && apt !== undefined);
      
      console.log(`✅ Tous les RDV enrichis: ${enrichedAppointments.length}`);
      if (enrichedAppointments.length > 0) {
        console.log(`📋 Premier RDV après enrichissement:`, JSON.stringify(enrichedAppointments[0], null, 2));
      } else {
        console.warn(`⚠️ Aucun RDV après enrichissement ! Vérifiez la méthode enrichAppointment.`);
      }
      
      // Filtrer par nom de patient si spécifié (après enrichissement)
      if (filters.patientName && filters.patientName.trim() !== '') {
        const patientNameLower = filters.patientName.toLowerCase().trim();
        enrichedAppointments = enrichedAppointments.filter(apt => {
          const fullName = `${apt.patientPrenom || ''} ${apt.patientNom || ''}`.toLowerCase();
          return fullName.includes(patientNameLower);
        });
        console.log(`✅ RDV filtrés par nom patient: ${enrichedAppointments.length}`);
      }
      
      // Reconstruire un XML avec les résultats enrichis
      console.log(`📝 Génération du XML avec ${enrichedAppointments.length} rendez-vous`);
      const appointmentsXml = enrichedAppointments.map(apt => 
        this.objectToXml(apt, 'appointment')
      ).join('\n  ');
      
      const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<appointments>
  ${appointmentsXml}
</appointments>`;
      
      console.log(`📄 XML généré (${xmlContent.length} caractères)`);
      console.log(`📄 Nombre de balises <appointment> dans le XML: ${(xmlContent.match(/<appointment>/g) || []).length}`);
      
      // Paramètres pour XSLT
      const locale = exportInfo.locale || 'fr';
      // Utiliser la date unique si disponible, sinon dateDebut/dateFin
      const exportDate = filters.date || filters.dateDebut || '';
      const parameters = {
        filterStatus: filters.status || '',
        filterDateDebut: exportDate || filters.dateDebut || '',
        filterDateFin: exportDate || filters.dateFin || '',
        exportUser: exportInfo.userName || 'Système',
        locale: locale
      };
      console.log(`📄 Paramètres XSLT - Date: ${exportDate}, DateDebut: ${parameters.filterDateDebut}, DateFin: ${parameters.filterDateFin}`);
      
      // Transformer avec XSLT
      const html = await this.transformWithXSLT(
        xmlContent,
        'export-global.xslt',
        parameters
      );
      
      console.log(`✅ HTML généré: ${html.length} caractères`);
      
      if (format === 'html') {
        return html;
      }
      
      if (format === 'xml') {
        return xmlContent;
      }
      
      console.log(`📄 Génération PDF paysage...`);
      const pdf = await this.generatePDF(html, { 
        format: 'A4',
        landscape: true 
      });
      console.log(`✅ PDF généré: ${pdf.length} octets`);
      
      return pdf;
    } catch (error) {
      console.error('❌ Erreur export global:', error);
      throw error;
    }
  }
  
  /**
   * Convertit un objet en XML
   * 
   * @param {Object} obj - Objet à convertir
   * @param {string} rootName - Nom de l'élément racine
   * @returns {string} - XML
   */
  objectToXml(obj, rootName) {
    let xml = `<${rootName}>`;
    
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null) {
        xml += `<${key}>${this.escapeXml(String(value))}</${key}>`;
      }
    }
    
    xml += `</${rootName}>`;
    return xml;
  }
  
  /**
   * Échappe les caractères XML
   * 
   * @param {string} str - Chaîne à échapper
   * @returns {string} - Chaîne échappée
   */
  escapeXml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}

module.exports = new ExportService();
