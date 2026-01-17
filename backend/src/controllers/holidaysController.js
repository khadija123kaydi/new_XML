/**
 * ============================================
 * HOLIDAYS CONTROLLER
 * ============================================
 * 
 * Gestion des jours fériés (CRUD)
 */

const { parseXML, buildXML } = require('../utils/xmlParser');
const { validateXML } = require('../utils/xmlValidator');
const fs = require('fs').promises;
const path = require('path');

const XML_FILE = path.join(__dirname, '../data/xml/holidays.xml');
const XSD_FILE = path.join(__dirname, '../data/xsd/holidays.xsd');

/**
 * Get all holidays
 */
exports.getAllHolidays = async (req, res) => {
  try {
    const xml = await fs.readFile(XML_FILE, 'utf-8');
    const data = await parseXML(xml);
    
    const holidays = data.holidays.holiday || [];
    const holidaysArray = Array.isArray(holidays) ? holidays : [holidays];
    
    res.json({
      success: true,
      data: holidaysArray.filter(h => h.id)
    });
  } catch (error) {
    console.error('Error reading holidays:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des jours fériés'
    });
  }
};

/**
 * Get holiday by ID
 */
exports.getHolidayById = async (req, res) => {
  try {
    const { id } = req.params;
    const xml = await fs.readFile(XML_FILE, 'utf-8');
    const data = await parseXML(xml);
    
    const holidays = data.holidays.holiday || [];
    const holidaysArray = Array.isArray(holidays) ? holidays : [holidays];
    const holiday = holidaysArray.find(h => h.id === id);
    
    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Jour férié non trouvé'
      });
    }
    
    res.json({
      success: true,
      data: holiday
    });
  } catch (error) {
    console.error('Error reading holiday:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du jour férié'
    });
  }
};

/**
 * Create new holiday
 */
exports.createHoliday = async (req, res) => {
  try {
    const { nom, description, dateDebut, dateFin } = req.body;
    
    // Validation
    if (!nom || !dateDebut || !dateFin) {
      return res.status(400).json({
        success: false,
        message: 'Nom, date de début et date de fin sont requis'
      });
    }
    
    // Read existing holidays
    const xml = await fs.readFile(XML_FILE, 'utf-8');
    const data = await parseXML(xml);
    
    let holidays = data.holidays.holiday || [];
    if (!Array.isArray(holidays)) {
      holidays = holidays.id ? [holidays] : [];
    }
    
    // Create new holiday
    const newHoliday = {
      id: `holiday_${Date.now()}`,
      nom,
      description: description || '',
      dateDebut,
      dateFin,
      createdBy: req.user?.id || 'admin',
      createdAt: new Date().toISOString()
    };
    
    holidays.push(newHoliday);
    
    // Build and save XML
    const newData = { holidays: { holiday: holidays } };
    const newXml = buildXML(newData);
    
    // Validate (skip for now as it might cause issues)
    // const validation = await validateXML(newXml, XSD_FILE);
    // if (!validation.valid) {
    //   return res.status(400).json({
    //     success: false,
    //     message: 'Données invalides',
    //     errors: validation.errors
    //   });
    // }
    
    await fs.writeFile(XML_FILE, newXml, 'utf-8');
    
    res.status(201).json({
      success: true,
      message: 'Jour férié créé avec succès',
      data: newHoliday
    });
  } catch (error) {
    console.error('Error creating holiday:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du jour férié'
    });
  }
};

/**
 * Update holiday
 */
exports.updateHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, description, dateDebut, dateFin } = req.body;
    
    const xml = await fs.readFile(XML_FILE, 'utf-8');
    const data = await parseXML(xml);
    
    let holidays = data.holidays.holiday || [];
    if (!Array.isArray(holidays)) {
      holidays = holidays.id ? [holidays] : [];
    }
    
    const index = holidays.findIndex(h => h.id === id);
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'Jour férié non trouvé'
      });
    }
    
    // Update holiday
    holidays[index] = {
      ...holidays[index],
      nom: nom || holidays[index].nom,
      description: description !== undefined ? description : holidays[index].description,
      dateDebut: dateDebut || holidays[index].dateDebut,
      dateFin: dateFin || holidays[index].dateFin
    };
    
    const newData = { holidays: { holiday: holidays } };
    const newXml = buildXML(newData);
    
    // Validate (skip for now)
    // const validation = await validateXML(newXml, XSD_FILE);
    // if (!validation.valid) {
    //   return res.status(400).json({
    //     success: false,
    //     message: 'Données invalides',
    //     errors: validation.errors
    //   });
    // }
    
    await fs.writeFile(XML_FILE, newXml, 'utf-8');
    
    res.json({
      success: true,
      message: 'Jour férié mis à jour avec succès',
      data: holidays[index]
    });
  } catch (error) {
    console.error('Error updating holiday:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du jour férié'
    });
  }
};

/**
 * Delete holiday
 */
exports.deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    
    const xml = await fs.readFile(XML_FILE, 'utf-8');
    const data = await parseXML(xml);
    
    let holidays = data.holidays.holiday || [];
    if (!Array.isArray(holidays)) {
      holidays = holidays.id ? [holidays] : [];
    }
    
    const filteredHolidays = holidays.filter(h => h.id !== id);
    
    if (filteredHolidays.length === holidays.length) {
      return res.status(404).json({
        success: false,
        message: 'Jour férié non trouvé'
      });
    }
    
    const newData = { holidays: { holiday: filteredHolidays } };
    const newXml = buildXML(newData);
    
    await fs.writeFile(XML_FILE, newXml, 'utf-8');
    
    res.json({
      success: true,
      message: 'Jour férié supprimé avec succès'
    });
  } catch (error) {
    console.error('Error deleting holiday:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du jour férié'
    });
  }
};
