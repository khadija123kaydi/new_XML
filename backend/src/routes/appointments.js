/**
 * ============================================
 * ROUTES - RENDEZ-VOUS
 * ============================================
 * 
 * Routes CRUD pour la gestion des rendez-vous médicaux
 * 
 * @module routes/appointments
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const colors = require('colors');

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
const { validateAppointmentData } = require('../utils/xmlValidator');

// Import du pattern Observer
const { AppointmentSubject, initializeObservers } = require('../patterns/Observer');

// Chemins des fichiers XML
const APPOINTMENTS_XML_PATH = path.join(__dirname, '../data/xml/appointments.xml');
const USERS_XML_PATH = path.join(__dirname, '../data/xml/users.xml');

// Initialiser le subject (Singleton)
let appointmentSubject = null;

// Fonction pour obtenir ou créer l'instance du subject
const getAppointmentSubject = () => {
  if (!appointmentSubject) {
    appointmentSubject = AppointmentSubject.getInstance();
  }
  return appointmentSubject;
};

/**
 * Générer un ID unique pour un rendez-vous
 * Format: rdv-{timestamp}-{random}
 */
const generateAppointmentId = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `rdv-${timestamp}-${random}`;
};

/**
 * Trier les rendez-vous par date décroissante
 */
const sortAppointmentsByDate = (appointments, ascending = false) => {
  return appointments.sort((a, b) => {
    const dateA = new Date(a.dateHeure);
    const dateB = new Date(b.dateHeure);
    return ascending ? dateA - dateB : dateB - dateA;
  });
};

/**
 * Vérification automatique et annulation des rendez-vous dépassés
 * Règle de gestion : Si un RDV a dépassé son heure de fin + 30 min de grâce
 * et n'est pas marqué comme 'termine', il passe automatiquement en 'annule'
 * 
 * @param {Array} appointments - Liste des rendez-vous à vérifier
 * @returns {Object} - { updated: Array, count: number }
 */
const autoCheckAndCancelExpiredAppointments = (appointments) => {
  const now = new Date();
  const GRACE_PERIOD_MINUTES = 30;
  const updatedAppointments = [];
  let cancelledCount = 0;

  appointments.forEach(apt => {
    // Ignorer les RDV déjà terminés ou annulés
    if (apt.status === 'termine' || apt.status === 'annule') {
      updatedAppointments.push(apt);
      return;
    }

    // Calculer l'heure de fin du RDV + période de grâce
    const [year, month, day] = apt.date.split('-').map(Number);
    const [hours, minutes] = apt.heure.split(':').map(Number);
    const duree = parseInt(apt.duree) || 30;
    
    const appointmentEnd = new Date(year, month - 1, day, hours, minutes);
    appointmentEnd.setMinutes(appointmentEnd.getMinutes() + duree + GRACE_PERIOD_MINUTES);

    // Si le RDV a dépassé son heure de fin + grâce, l'annuler automatiquement
    if (now > appointmentEnd) {
      console.log(colors.yellow(`⏰ Auto-annulation: RDV ${apt.id} dépassé (${apt.date} ${apt.heure})`));
      updatedAppointments.push({
        ...apt,
        status: 'annule',
        notes: apt.notes 
          ? `${apt.notes}\n[Système] Annulé automatiquement - Créneau dépassé sans validation`
          : '[Système] Annulé automatiquement - Créneau dépassé sans validation',
        dateModification: now.toISOString()
      });
      cancelledCount++;
    } else {
      updatedAppointments.push(apt);
    }
  });

  if (cancelledCount > 0) {
    console.log(colors.green(`✅ ${cancelledCount} rendez-vous annulé(s) automatiquement`));
  }

  return { updated: updatedAppointments, count: cancelledCount };
};

// ============================================
// GET /api/appointments
// Liste tous les rendez-vous avec filtres optionnels
// ============================================
/**
 * @route   GET /api/appointments
 * @desc    Récupère tous les rendez-vous avec filtres optionnels
 * @query   {string} status - Filtrer par statut (confirme, en_attente, annule, termine)
 * @query   {string} medecinId - Filtrer par ID du médecin
 * @query   {string} patientId - Filtrer par ID du patient
 * @query   {string} secretaireId - Filtrer par ID de la secrétaire
 * @query   {string} sort - Ordre de tri (asc ou desc, défaut: desc)
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.get('/', async (req, res) => {
  try {
    console.log(colors.cyan('📋 GET /api/appointments - Récupération des rendez-vous...'));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Extraire les rendez-vous
    let appointments = xmlData.appointments.appointment;
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(appointments)) {
      appointments = appointments ? [appointments] : [];
    }
    
    // ⏰ VÉRIFICATION AUTOMATIQUE : Annuler les RDV dépassés non validés
    const autoCheckResult = autoCheckAndCancelExpiredAppointments(appointments);
    appointments = autoCheckResult.updated;
    
    // Si des RDV ont été annulés automatiquement, sauvegarder dans le XML
    if (autoCheckResult.count > 0) {
      xmlData.appointments.appointment = appointments;
      await writeXMLFile(APPOINTMENTS_XML_PATH, xmlData);
      console.log(colors.green(`💾 Fichier XML mis à jour avec ${autoCheckResult.count} annulation(s) automatique(s)`));
    }
    
    // Appliquer les filtres
    const { status, medecinId, patientId, secretaireId, sort } = req.query;
    
    if (status) {
      appointments = appointments.filter(appt => appt.status === status);
      console.log(colors.yellow(`   Filtre status: ${status} (${appointments.length} résultats)`));
    }
    
    if (medecinId) {
      appointments = appointments.filter(appt => appt.medecinId === medecinId);
      console.log(colors.yellow(`   Filtre medecinId: ${medecinId} (${appointments.length} résultats)`));
    }
    
    if (patientId) {
      appointments = appointments.filter(appt => appt.patientId === patientId);
      console.log(colors.yellow(`   Filtre patientId: ${patientId} (${appointments.length} résultats)`));
    }
    
    if (secretaireId) {
      appointments = appointments.filter(appt => appt.secretaireId === secretaireId);
      console.log(colors.yellow(`   Filtre secretaireId: ${secretaireId} (${appointments.length} résultats)`));
    }
    
    // Trier par date
    const sortOrder = sort === 'asc';
    appointments = sortAppointmentsByDate(appointments, sortOrder);
    
    console.log(colors.green(`✅ ${appointments.length} rendez-vous trouvés`));
    
    // Réponse
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
      filters: { status, medecinId, patientId, secretaireId },
      sort: sort || 'desc'
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/appointments: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des rendez-vous',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/appointments/:id
// Récupère un rendez-vous par ID
// ============================================
/**
 * @route   GET /api/appointments/:id
 * @desc    Récupère un rendez-vous par son ID
 * @param   {string} id - ID du rendez-vous
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(colors.cyan(`📋 GET /api/appointments/${id} - Récupération...`));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Chercher le rendez-vous
    const appointment = findById(xmlData, id, 'appointment');
    
    if (!appointment) {
      console.log(colors.yellow(`⚠️  Rendez-vous ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Rendez-vous avec l'ID ${id} non trouvé`
      });
    }
    
    console.log(colors.green(`✅ Rendez-vous ${id} trouvé`));
    
    res.status(200).json({
      success: true,
      data: appointment
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/appointments/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du rendez-vous',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/appointments
// Crée un nouveau rendez-vous
// ============================================
/**
 * @route   POST /api/appointments
 * @desc    Crée un nouveau rendez-vous
 * @body    {Object} Données du rendez-vous (sans ID et dateCreation)
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.post('/', async (req, res) => {
  try {
    console.log(colors.cyan('📋 POST /api/appointments - Création d\'un rendez-vous...'));
    
    const appointmentData = req.body;
    
    // Générer un ID unique
    const id = generateAppointmentId();
    
    // Ajouter les champs automatiques
    const newAppointment = {
      id,
      ...appointmentData,
      status: appointmentData.status || 'en_attente',
      dateCreation: new Date().toISOString()
    };
    
    // Valider les données
    const validation = validateAppointmentData(newAppointment);
    
    if (!validation.valid) {
      console.error(colors.red('❌ Validation échouée:'));
      validation.errors.forEach(err => console.error(colors.red(`   - ${err}`)));
      
      return res.status(400).json({
        success: false,
        message: 'Données du rendez-vous invalides',
        errors: validation.errors
      });
    }
    
    // Vérifier que le patient et médecin existent
    try {
      const usersData = await readXMLFile(USERS_XML_PATH);
      
      const patient = findById(usersData, newAppointment.patientId, 'user');
      const medecin = findById(usersData, newAppointment.medecinId, 'user');
      
      if (!patient) {
        return res.status(404).json({
          success: false,
          message: `Patient avec l'ID ${newAppointment.patientId} non trouvé`
        });
      }
      
      if (!medecin) {
        return res.status(404).json({
          success: false,
          message: `Médecin avec l'ID ${newAppointment.medecinId} non trouvé`
        });
      }
      
      // Vérifier les rôles
      if (patient.role !== 'patient') {
        return res.status(400).json({
          success: false,
          message: 'L\'utilisateur spécifié comme patient n\'a pas le rôle patient'
        });
      }
      
      if (medecin.role !== 'medecin') {
        return res.status(400).json({
          success: false,
          message: 'L\'utilisateur spécifié comme médecin n\'a pas le rôle médecin'
        });
      }
      
      // Si secrétaire fourni, vérifier qu'il existe et a le bon rôle
      if (newAppointment.secretaireId) {
        const secretaire = findById(usersData, newAppointment.secretaireId, 'user');
        
        if (!secretaire) {
          return res.status(404).json({
            success: false,
            message: `Secrétaire avec l'ID ${newAppointment.secretaireId} non trouvé`
          });
        }
        
        if (secretaire.role !== 'secretaire') {
          return res.status(400).json({
            success: false,
            message: 'L\'utilisateur spécifié comme secrétaire n\'a pas le rôle secrétaire'
          });
        }
      } else {
        // Si pas de secrétaire, utiliser le premier disponible ou laisser vide
        const allUsers = usersData.users.user;
        const secretaires = Array.isArray(allUsers) 
          ? allUsers.filter(u => u.role === 'secretaire')
          : (allUsers && allUsers.role === 'secretaire' ? [allUsers] : []);
        
        if (secretaires.length > 0) {
          newAppointment.secretaireId = secretaires[0].id;
        } else {
          // Pas de secrétaire disponible, laisser vide
          newAppointment.secretaireId = 'user_003'; // ID par défaut
        }
      }
      
    } catch (userError) {
      console.error(colors.red(`❌ Erreur lors de la vérification des utilisateurs: ${userError.message}`));
      return res.status(500).json({
        success: false,
        message: 'Erreur lors de la vérification des utilisateurs'
      });
    }
    
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Ajouter le nouveau rendez-vous
    const updatedData = addElement(xmlData, newAppointment, 'appointment');
    
    // Écrire dans le fichier
    await writeXMLFile(APPOINTMENTS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Rendez-vous ${id} créé avec succès`));
    
    // Notifier les observateurs
    try {
      const subject = getAppointmentSubject();
      await subject.notify('APPOINTMENT_CREATED', newAppointment);
    } catch (notifyError) {
      console.error(colors.yellow(`⚠️  Erreur notification: ${notifyError.message}`));
      // Ne pas bloquer la création si la notification échoue
    }
    
    res.status(201).json({
      success: true,
      message: 'Rendez-vous créé avec succès',
      data: newAppointment
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/appointments: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du rendez-vous',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// PUT /api/appointments/:id
// Modifie un rendez-vous existant
// ============================================
/**
 * @route   PUT /api/appointments/:id
 * @desc    Modifie un rendez-vous existant
 * @param   {string} id - ID du rendez-vous
 * @body    {Object} Modifications à appliquer
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    console.log(colors.cyan(`📋 PUT /api/appointments/${id} - Modification...`));
    
    // Extraire actorId et actorRole (qui a fait la modification)
    const actorId = updates.actorId || updates.patientId;
    const actorRole = updates.actorRole || 'patient';
    
    // Empêcher la modification de l'ID et de la date de création
    delete updates.id;
    delete updates.dateCreation;
    delete updates.actorId; // Ne pas stocker dans le XML
    delete updates.actorRole; // Ne pas stocker dans le XML
    
    // Ajouter la date de modification
    updates.dateModification = new Date().toISOString();
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Vérifier que le rendez-vous existe
    const existing = findById(xmlData, id, 'appointment');
    
    if (!existing) {
      console.log(colors.yellow(`⚠️  Rendez-vous ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Rendez-vous avec l'ID ${id} non trouvé`
      });
    }
    
    // Fusionner les données
    const updatedAppointment = { ...existing, ...updates };
    
    // Valider les données mises à jour
    const validation = validateAppointmentData(updatedAppointment);
    
    if (!validation.valid) {
      console.error(colors.red('❌ Validation échouée:'));
      validation.errors.forEach(err => console.error(colors.red(`   - ${err}`)));
      
      return res.status(400).json({
        success: false,
        message: 'Données du rendez-vous invalides après modification',
        errors: validation.errors
      });
    }
    
    // Mettre à jour le rendez-vous
    const updatedData = updateElement(xmlData, id, updates, 'appointment');
    
    // Écrire dans le fichier
    await writeXMLFile(APPOINTMENTS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Rendez-vous ${id} modifié avec succès par ${actorRole} (${actorId})`));
    
    // Notifier les observateurs AVEC les infos de l'acteur
    try {
      const subject = getAppointmentSubject();
      
      // Notification générale de modification
      await subject.notify('APPOINTMENT_MODIFIED', {
        ...updatedAppointment,
        previousStatus: existing.status,
        actorId,
        actorRole
      });
      
      // Si le statut change à "confirmé", envoyer une notification spécifique
      if (updates.status === 'confirme' && existing.status !== 'confirme') {
        await subject.notify('APPOINTMENT_CONFIRMED', {
          ...updatedAppointment,
          actorId,
          actorRole
        });
      }
    } catch (notifyError) {
      console.error(colors.yellow(`⚠️  Erreur notification: ${notifyError.message}`));
      // Ne pas bloquer la modification si la notification échoue
    }
    
    res.status(200).json({
      success: true,
      message: 'Rendez-vous modifié avec succès',
      data: updatedAppointment
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur PUT /api/appointments/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du rendez-vous',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// DELETE /api/appointments/:id
// Supprime un rendez-vous
// ============================================
/**
 * @route   DELETE /api/appointments/:id
 * @desc    Supprime un rendez-vous
 * @param   {string} id - ID du rendez-vous
 * @access  Public (sera protégé avec JWT plus tard)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { actorId, actorRole } = req.body || {};
    
    console.log(colors.cyan(`📋 DELETE /api/appointments/${id} - Suppression...`));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Vérifier que le rendez-vous existe
    const existing = findById(xmlData, id, 'appointment');
    
    if (!existing) {
      console.log(colors.yellow(`⚠️  Rendez-vous ${id} non trouvé`));
      return res.status(404).json({
        success: false,
        message: `Rendez-vous avec l'ID ${id} non trouvé`
      });
    }
    
    // Supprimer le rendez-vous
    const updatedData = deleteElement(xmlData, id, 'appointment');
    
    // Écrire dans le fichier
    await writeXMLFile(APPOINTMENTS_XML_PATH, updatedData);
    
    console.log(colors.green(`✅ Rendez-vous ${id} supprimé par ${actorRole || 'utilisateur'} (${actorId || 'inconnu'})`));
    
    // Notifier les observateurs AVEC les infos de l'acteur
    try {
      const subject = getAppointmentSubject();
      await subject.notify('APPOINTMENT_CANCELLED', {
        ...existing,
        status: 'annule',
        actorId: actorId || existing.patientId,
        actorRole: actorRole || 'patient'
      });
    } catch (notifyError) {
      console.error(colors.yellow(`⚠️  Erreur notification: ${notifyError.message}`));
      // Ne pas bloquer la suppression si la notification échoue
    }
    
    res.status(200).json({
      success: true,
      message: 'Rendez-vous supprimé avec succès',
      data: existing
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur DELETE /api/appointments/:id: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du rendez-vous',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// POST /api/appointments/cleanup
// Nettoyage manuel des rendez-vous dépassés
// ============================================
/**
 * @route   POST /api/appointments/cleanup
 * @desc    Lance manuellement le nettoyage des RDV dépassés non validés
 * @access  Public (devrait être protégé - admin/médecin uniquement)
 */
router.post('/cleanup', async (req, res) => {
  try {
    console.log(colors.cyan('🧹 POST /api/appointments/cleanup - Nettoyage manuel...'));
    
    // Lire le fichier XML
    const xmlData = await readXMLFile(APPOINTMENTS_XML_PATH);
    
    // Extraire les rendez-vous
    let appointments = xmlData.appointments.appointment;
    
    // S'assurer que c'est un tableau
    if (!Array.isArray(appointments)) {
      appointments = appointments ? [appointments] : [];
    }
    
    const totalBefore = appointments.length;
    const statusBefore = {
      confirme: appointments.filter(a => a.status === 'confirme').length,
      en_attente: appointments.filter(a => a.status === 'en_attente').length,
      termine: appointments.filter(a => a.status === 'termine').length,
      annule: appointments.filter(a => a.status === 'annule').length
    };
    
    // Appliquer la vérification automatique
    const autoCheckResult = autoCheckAndCancelExpiredAppointments(appointments);
    
    // Sauvegarder si des modifications ont été faites
    if (autoCheckResult.count > 0) {
      xmlData.appointments.appointment = autoCheckResult.updated;
      await writeXMLFile(APPOINTMENTS_XML_PATH, xmlData);
      
      const statusAfter = {
        confirme: autoCheckResult.updated.filter(a => a.status === 'confirme').length,
        en_attente: autoCheckResult.updated.filter(a => a.status === 'en_attente').length,
        termine: autoCheckResult.updated.filter(a => a.status === 'termine').length,
        annule: autoCheckResult.updated.filter(a => a.status === 'annule').length
      };
      
      console.log(colors.green(`✅ Nettoyage terminé: ${autoCheckResult.count} RDV annulé(s) automatiquement`));
      
      res.status(200).json({
        success: true,
        message: `${autoCheckResult.count} rendez-vous annulé(s) automatiquement`,
        data: {
          cancelled: autoCheckResult.count,
          totalAppointments: totalBefore,
          statusBefore,
          statusAfter,
          details: autoCheckResult.updated
            .filter((apt, idx) => appointments[idx]?.status !== apt.status)
            .map(apt => ({
              id: apt.id,
              date: apt.date,
              heure: apt.heure,
              patientId: apt.patientId,
              previousStatus: appointments.find(a => a.id === apt.id)?.status,
              newStatus: apt.status
            }))
        }
      });
    } else {
      console.log(colors.yellow('ℹ️  Aucun rendez-vous à annuler'));
      
      res.status(200).json({
        success: true,
        message: 'Aucun rendez-vous à annuler',
        data: {
          cancelled: 0,
          totalAppointments: totalBefore,
          statusBefore
        }
      });
    }
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/appointments/cleanup: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors du nettoyage des rendez-vous',
      error: error.message
    });
  }
});

// ============================================
// POST /api/appointments/observers/init
// Initialise les observateurs
// ============================================
/**
 * @route   POST /api/appointments/observers/init
 * @desc    Initialise ou réinitialise les observateurs
 * @access  Public (devrait être protégé - admin uniquement)
 */
router.post('/observers/init', (req, res) => {
  try {
    console.log(colors.cyan('🔔 POST /api/appointments/observers/init - Initialisation...'));
    
    // Initialiser tous les observateurs
    const subject = initializeObservers();
    
    // Récupérer la liste des observateurs attachés
    const observers = subject.listObservers();
    
    console.log(colors.green(`✅ Observateurs initialisés avec succès`));
    
    res.status(200).json({
      success: true,
      message: 'Observateurs initialisés avec succès',
      observers: observers,
      count: observers.length
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur POST /api/appointments/observers/init: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'initialisation des observateurs',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// GET /api/appointments/observers/status
// Vérifie le statut des observateurs
// ============================================
/**
 * @route   GET /api/appointments/observers/status
 * @desc    Récupère le statut des observateurs
 * @access  Public (devrait être protégé - admin uniquement)
 */
router.get('/observers/status', (req, res) => {
  try {
    console.log(colors.cyan('🔔 GET /api/appointments/observers/status - Vérification...'));
    
    const subject = getAppointmentSubject();
    const observers = subject.listObservers();
    
    res.status(200).json({
      success: true,
      initialized: observers.length > 0,
      observers: observers,
      count: observers.length
    });
    
  } catch (error) {
    console.error(colors.red(`❌ Erreur GET /api/appointments/observers/status: ${error.message}`));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification des observateurs',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
