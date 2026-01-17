/**
 * ============================================
 * DESIGN PATTERN - OBSERVER
 * ============================================
 * 
 * Implémentation du pattern Observer pour la gestion
 * des notifications de rendez-vous médicaux
 * 
 * @module patterns/Observer
 */

const fs = require('fs').promises;
const path = require('path');
const colors = require('colors');
const { readXMLFile } = require('../utils/xmlParser');
const { findById } = require('../utils/xmlParser');

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Récupère les informations d'un utilisateur par son ID
 * 
 * @param {string} userId - ID de l'utilisateur
 * @returns {Promise<Object|null>} - Informations utilisateur (nom, prénom, avatar, role) ou null
 */
async function getUserInfo(userId) {
  try {
    const USERS_XML_PATH = path.join(__dirname, '../data/xml/users.xml');
    const xmlData = await readXMLFile(USERS_XML_PATH);
    const user = findById(xmlData, userId, 'user');
    
    if (!user) {
      return null;
    }
    
    return {
      nom: user.nom || '',
      prenom: user.prenom || '',
      avatar: user.avatar || null,
      role: user.role || ''
    };
  } catch (error) {
    console.error(colors.red(`❌ Erreur récupération utilisateur ${userId}: ${error.message}`));
    return null;
  }
}

// ============================================
// SERVICES
// ============================================

/**
 * Service de notification
 * Simule l'envoi de notifications (email, SMS, push, etc.)
 */
class NotificationService {
  /**
   * Envoie une notification à un utilisateur
   * 
   * @param {string} userId - ID de l'utilisateur
   * @param {string} message - Message à envoyer
   * @param {string} type - Type de notification (email, sms, push)
   * @param {Object} metadata - Métadonnées supplémentaires
   * @param {Object} actorInfo - Informations sur l'acteur (nom, prénom, avatar, role)
   * @returns {Promise<boolean>} - Succès de l'envoi
   */
  static async send(userId, message, type = 'email', metadata = {}, actorInfo = {}) {
    try {
      // Simulation d'envoi de notification
      // En production, intégrer un service réel (SendGrid, Twilio, Firebase, etc.)
      
      console.log(colors.magenta(`📧 [NOTIFICATION ${type.toUpperCase()}]`));
      console.log(colors.white(`   Destinataire: ${userId}`));
      console.log(colors.white(`   Message: ${message}`));
      console.log(colors.white(`   Type: ${type}`));
      if (actorInfo.nom) {
        console.log(colors.white(`   Acteur: ${actorInfo.prenom} ${actorInfo.nom}`));
      }
      console.log(colors.gray(`   Timestamp: ${new Date().toISOString()}`));
      
      // Store notification in JSON file for in-app notifications
      try {
        const notificationsPath = path.join(__dirname, '../data/notifications.json');
        
        // Read existing notifications
        let notifications = [];
        try {
          const data = await fs.readFile(notificationsPath, 'utf8');
          notifications = JSON.parse(data);
        } catch (error) {
          if (error.code !== 'ENOENT') {
            throw error;
          }
          // File doesn't exist, will be created
        }
        
        // Create new notification with actor info
        const newNotification = {
          id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId,
          message,
          type,
          read: false,
          timestamp: new Date().toISOString(),
          metadata: metadata || {},
          // Actor information for display
          actor: actorInfo.nom ? {
            nom: actorInfo.nom,
            prenom: actorInfo.prenom || '',
            avatar: actorInfo.avatar || null,
            role: actorInfo.role || ''
          } : null,
        };
        
        // Add to array
        notifications.push(newNotification);
        
        // Write back to file
        await fs.writeFile(notificationsPath, JSON.stringify(notifications, null, 2));
        
        console.log(colors.green(`   ✓ Notification stored in database`));
      } catch (error) {
        console.log(colors.red(`   ✗ Failed to store notification: ${error.message}`));
      }
      
      // Simuler un délai d'envoi
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return true;
    } catch (error) {
      console.error(colors.red(`❌ Erreur envoi notification: ${error.message}`));
      return false;
    }
  }
}

/**
 * Service de logging
 * Gère l'écriture des logs pour audit et statistiques
 */
class LoggingService {
  static logFilePath = path.join(__dirname, '../../logs/observers.log');
  
  /**
   * Écrit une entrée de log
   * 
   * @param {Object} entry - Entrée de log
   * @returns {Promise<boolean>} - Succès de l'écriture
   */
  static async log(entry) {
    try {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        ...entry
      };
      
      const logLine = JSON.stringify(logEntry) + '\n';
      
      // Créer le dossier logs s'il n'existe pas
      const logDir = path.dirname(this.logFilePath);
      try {
        await fs.mkdir(logDir, { recursive: true });
      } catch (err) {
        // Le dossier existe déjà
      }
      
      // Écrire dans le fichier
      await fs.appendFile(this.logFilePath, logLine, 'utf8');
      
      console.log(colors.blue(`📝 [LOG] ${entry.event} - ${entry.message}`));
      
      return true;
    } catch (error) {
      console.error(colors.red(`❌ Erreur écriture log: ${error.message}`));
      return false;
    }
  }
}

// ============================================
// PATTERN OBSERVER - CLASSES DE BASE
// ============================================

/**
 * Classe Subject (Singleton)
 * Gère la liste des observateurs et les notifications
 */
class AppointmentSubject {
  static instance = null;
  
  /**
   * Constructeur privé (Singleton)
   */
  constructor() {
    if (AppointmentSubject.instance) {
      return AppointmentSubject.instance;
    }
    
    this.observers = [];
    AppointmentSubject.instance = this;
    
    console.log(colors.cyan('🔔 AppointmentSubject initialisé (Singleton)'));
  }
  
  /**
   * Récupère l'instance unique (Singleton)
   * 
   * @returns {AppointmentSubject}
   */
  static getInstance() {
    if (!AppointmentSubject.instance) {
      AppointmentSubject.instance = new AppointmentSubject();
    }
    return AppointmentSubject.instance;
  }
  
  /**
   * Attache un observateur
   * 
   * @param {Observer} observer - L'observateur à attacher
   */
  attach(observer) {
    if (!this.observers.includes(observer)) {
      this.observers.push(observer);
      console.log(colors.green(`✅ Observer attaché: ${observer.name}`));
    }
  }
  
  /**
   * Détache un observateur
   * 
   * @param {Observer} observer - L'observateur à détacher
   */
  detach(observer) {
    const index = this.observers.indexOf(observer);
    if (index > -1) {
      this.observers.splice(index, 1);
      console.log(colors.yellow(`⚠️  Observer détaché: ${observer.name}`));
    }
  }
  
  /**
   * Notifie tous les observateurs d'un événement
   * 
   * @param {string} event - Type d'événement
   * @param {Object} data - Données de l'événement
   */
  async notify(event, data) {
    console.log(colors.cyan(`\n🔔 [EVENT] ${event}`));
    console.log(colors.gray(`   Data: ${JSON.stringify(data, null, 2)}`));
    console.log(colors.gray(`   Observateurs: ${this.observers.length}`));
    
    // Notifier tous les observateurs
    const notifications = this.observers.map(observer => 
      observer.update(event, data)
    );
    
    await Promise.all(notifications);
  }
  
  /**
   * Liste tous les observateurs attachés
   * 
   * @returns {Array<string>} - Noms des observateurs
   */
  listObservers() {
    return this.observers.map(o => o.name);
  }
}

/**
 * Classe Observer de base (abstraite)
 * Tous les observateurs concrets doivent hériter de cette classe
 */
class Observer {
  /**
   * @param {string} name - Nom de l'observateur
   */
  constructor(name) {
    this.name = name;
  }
  
  /**
   * Méthode abstraite appelée lors d'une notification
   * Doit être overridée par les classes filles
   * 
   * @param {string} event - Type d'événement
   * @param {Object} data - Données de l'événement
   */
  async update(event, data) {
    throw new Error('La méthode update() doit être implémentée par les classes filles');
  }
}

// ============================================
// OBSERVATEURS CONCRETS
// ============================================

/**
 * Observateur pour les médecins
 * Reçoit les notifications concernant leurs rendez-vous
 */
class MedecinObserver extends Observer {
  /**
   * Événements écoutés par les médecins
   */
  static EVENTS = [
    'APPOINTMENT_CREATED',
    'APPOINTMENT_CANCELLED',
    'APPOINTMENT_MODIFIED',
    'APPOINTMENT_CONFIRMED'  // Ajouté pour que le médecin soit notifié quand la secrétaire confirme
  ];
  
  constructor() {
    super('MedecinObserver');
  }
  
  /**
   * Traite les notifications pour les médecins
   * 
   * @param {string} event - Type d'événement
   * @param {Object} data - Données du rendez-vous
   */
  async update(event, data) {
    // Filtrer uniquement les événements concernés
    if (!MedecinObserver.EVENTS.includes(event)) {
      return;
    }
    
    const { medecinId, patientId, date, heure, id, motif, actorId, actorRole } = data;
    const dateHeure = date && heure ? `${date} à ${heure}` : 'Non spécifié';
    
    if (!medecinId) {
      return;
    }
    
    console.log(colors.blue(`\n[${this.name}] Événement: ${event} par ${actorRole || 'patient'}`));
    
    // Récupérer les informations de l'acteur (qui a fait l'action)
    let actorInfo = null;
    let actorName = 'Un utilisateur';
    
    if (actorId) {
      actorInfo = await getUserInfo(actorId);
      if (actorInfo) {
        if (actorRole === 'medecin') {
          actorName = `Dr. ${actorInfo.prenom} ${actorInfo.nom}`;
        } else if (actorRole === 'secretaire') {
          actorName = `${actorInfo.prenom} ${actorInfo.nom} (Secrétaire)`;
        } else {
          actorName = `${actorInfo.prenom} ${actorInfo.nom}`;
        }
      }
    } else if (patientId) {
      // Fallback: si pas d'actorId, utiliser le patient
      actorInfo = await getUserInfo(patientId);
      if (actorInfo) {
        actorName = `${actorInfo.prenom} ${actorInfo.nom}`;
      }
    }
    
    // Construire le message selon l'événement
    let message = '';
    
    switch (event) {
      case 'APPOINTMENT_CREATED':
        message = `${actorName} a créé un nouveau rendez-vous\n` +
                 `Date: ${dateHeure}\n` +
                 `Motif: ${motif || 'Non spécifié'}`;
        break;
        
      case 'APPOINTMENT_CANCELLED':
        message = `${actorName} a annulé un rendez-vous\n` +
                 `Date: ${dateHeure}`;
        break;
        
      case 'APPOINTMENT_MODIFIED':
        message = `${actorName} a modifié un rendez-vous\n` +
                 `Nouvelle date: ${dateHeure}`;
        break;
        
      case 'APPOINTMENT_CONFIRMED':
        // Message différent selon qui confirme
        if (actorRole === 'secretaire') {
          message = `Nouveau rendez-vous confirmé par ${actorName}\n` +
                   `Date: ${dateHeure}\n` +
                   `Motif: ${motif || 'Non spécifié'}`;
        } else {
          message = `${actorName} a confirmé un rendez-vous\n` +
                   `Date: ${dateHeure}\n` +
                   `Motif: ${motif || 'Non spécifié'}`;
        }
        break;
    }
    
    // Déterminer le type de notification pour l'interface
    let notificationType = 'appointment_created';
    if (event === 'APPOINTMENT_CANCELLED') {
      notificationType = 'appointment_cancelled';
    } else if (event === 'APPOINTMENT_MODIFIED') {
      notificationType = 'appointment_modified';
    }
    
    // Envoyer la notification au médecin avec les infos de l'acteur
    await NotificationService.send(
      medecinId,
      message,
      notificationType,
      { appointmentId: id, event },
      actorInfo || {}
    );
  }
}

/**
 * Observateur pour les patients
 * Reçoit les notifications concernant leurs rendez-vous
 */
class PatientObserver extends Observer {
  /**
   * Événements écoutés par les patients
   */
  static EVENTS = [
    'APPOINTMENT_CONFIRMED',
    'APPOINTMENT_CANCELLED',
    'APPOINTMENT_REMINDER'
  ];
  
  constructor() {
    super('PatientObserver');
  }
  
  /**
   * Traite les notifications pour les patients
   * 
   * @param {string} event - Type d'événement
   * @param {Object} data - Données du rendez-vous
   */
  async update(event, data) {
    // Filtrer uniquement les événements concernés
    if (!PatientObserver.EVENTS.includes(event)) {
      return;
    }
    
    const { patientId, medecinId, secretaireId, date, heure, id, motif, status, actorId, actorRole } = data;
    const dateHeure = date && heure ? `${date} à ${heure}` : 'Non spécifié';
    
    if (!patientId) {
      return;
    }
    
    console.log(colors.green(`\n[${this.name}] Événement: ${event} par ${actorRole || 'système'}`));
    
    // Récupérer les informations de l'acteur (qui a fait l'action)
    let actorInfo = null;
    let actorName = 'Le système';
    
    if (actorId && actorRole) {
      actorInfo = await getUserInfo(actorId);
      if (actorInfo) {
        if (actorRole === 'medecin') {
          actorName = `Dr. ${actorInfo.prenom} ${actorInfo.nom}`;
        } else if (actorRole === 'secretaire') {
          actorName = `${actorInfo.prenom} ${actorInfo.nom} (Secrétaire)`;
        } else {
          actorName = `${actorInfo.prenom} ${actorInfo.nom}`;
        }
      }
    } else {
      // Fallback: ancienne logique si actorId n'est pas fourni
      if (event === 'APPOINTMENT_CONFIRMED' || event === 'APPOINTMENT_CANCELLED') {
        if (secretaireId) {
          actorInfo = await getUserInfo(secretaireId);
          if (actorInfo) {
            actorName = `${actorInfo.prenom} ${actorInfo.nom} (Secrétaire)`;
          }
        } else if (medecinId) {
          actorInfo = await getUserInfo(medecinId);
          if (actorInfo) {
            actorName = `Dr. ${actorInfo.prenom} ${actorInfo.nom}`;
          }
        }
      }
    }
    
    // Construire le message selon l'événement
    let message = '';
    
    switch (event) {
      case 'APPOINTMENT_CONFIRMED':
        message = `${actorName} a confirmé votre rendez-vous\n` +
                 `Date: ${dateHeure}\n` +
                 `Motif: ${motif || 'Non spécifié'}\n` +
                 `Merci de vous présenter 10 minutes avant l'heure.`;
        break;
        
      case 'APPOINTMENT_CANCELLED':
        message = `${actorName} a annulé votre rendez-vous\n` +
                 `Date: ${dateHeure}\n` +
                 `Contactez-nous pour reprogrammer.`;
        break;
        
      case 'APPOINTMENT_REMINDER':
        const medecinInfo = medecinId ? await getUserInfo(medecinId) : null;
        const medecinName = medecinInfo ? `Dr. ${medecinInfo.prenom} ${medecinInfo.nom}` : 'Dr. Rachid Alaoui';
        message = `Rappel de rendez-vous\n` +
                 `Médecin: ${medecinName}\n` +
                 `Date: ${dateHeure}\n` +
                 `Motif: ${motif || 'Non spécifié'}\n` +
                 `Pensez à confirmer votre présence.`;
        break;
    }
    
    // Déterminer le type de notification pour l'interface
    let notificationType = event.toLowerCase().replace('_', '_');
    
    // Envoyer la notification au patient avec les infos de l'acteur
    await NotificationService.send(
      patientId,
      message,
      notificationType,
      { appointmentId: id, event },
      actorInfo || {}
    );
  }
}

/**
 * Observateur pour les secrétaires
 * Reçoit TOUTES les notifications pour gestion administrative
 */
class SecretaireObserver extends Observer {
  constructor() {
    super('SecretaireObserver');
  }
  
  /**
   * Traite toutes les notifications pour les secrétaires
   * 
   * @param {string} event - Type d'événement
   * @param {Object} data - Données du rendez-vous
   */
  async update(event, data) {
    const { secretaireId, id, patientId, medecinId, date, heure, status, actorId, actorRole } = data;
    const dateHeure = date && heure ? `${date} à ${heure}` : 'Non spécifié';
    
    console.log(colors.yellow(`\n[${this.name}] Événement: ${event} par ${actorRole || 'système'}`));
    
    // NE PAS notifier la secrétaire si c'est ELLE qui a fait l'action
    if (actorRole === 'secretaire' && actorId === secretaireId) {
      console.log(colors.gray(`   ↳ Notification ignorée (la secrétaire ne se notifie pas elle-même)`));
      return;
    }
    
    // Récupérer les informations du patient et du médecin
    let patientInfo = null;
    let patientName = patientId || 'Inconnu';
    let medecinInfo = null;
    let medecinName = medecinId || 'Inconnu';
    
    if (patientId) {
      patientInfo = await getUserInfo(patientId);
      if (patientInfo) {
        patientName = `${patientInfo.prenom} ${patientInfo.nom}`;
      }
    }
    
    if (medecinId) {
      medecinInfo = await getUserInfo(medecinId);
      if (medecinInfo) {
        medecinName = `Dr. ${medecinInfo.prenom} ${medecinInfo.nom}`;
      }
    }
    
    // Récupérer les infos de l'acteur
    let actorInfo = null;
    let actorName = 'Un utilisateur';
    
    if (actorId && actorRole) {
      actorInfo = await getUserInfo(actorId);
      if (actorInfo) {
        if (actorRole === 'medecin') {
          actorName = `Dr. ${actorInfo.prenom} ${actorInfo.nom}`;
        } else if (actorRole === 'secretaire') {
          actorName = `${actorInfo.prenom} ${actorInfo.nom} (Secrétaire)`;
        } else {
          actorName = `${actorInfo.prenom} ${actorInfo.nom}`;
        }
      }
    }
    
    // Construire le message selon l'événement
    let message = '';
    
    switch (event) {
      case 'APPOINTMENT_CREATED':
        actorInfo = patientInfo;
        message = `${patientName} a créé un nouveau rendez-vous\n` +
                 `Médecin: ${medecinName}\n` +
                 `Date: ${dateHeure}`;
        break;
      case 'APPOINTMENT_MODIFIED':
        actorInfo = actorInfo || patientInfo;
        message = `${actorName} a modifié un rendez-vous\n` +
                 `Patient: ${patientName}\n` +
                 `Médecin: ${medecinName}\n` +
                 `Nouvelle date: ${dateHeure}`;
        break;
      case 'APPOINTMENT_CANCELLED':
        actorInfo = actorInfo || patientInfo;
        message = `${actorName} a annulé un rendez-vous\n` +
                 `Patient: ${patientName}\n` +
                 `Médecin: ${medecinName}\n` +
                 `Date: ${dateHeure}`;
        break;
      case 'APPOINTMENT_CONFIRMED':
        actorInfo = actorInfo || medecinInfo;
        message = `${actorName} a confirmé un rendez-vous\n` +
                 `Patient: ${patientName}\n` +
                 `Date: ${dateHeure}`;
        break;
      default:
        message = `[SYSTÈME] Événement: ${event}\n` +
                   `RDV ID: ${id}\n` +
                   `Patient: ${patientName}\n` +
                   `Médecin: ${medecinName}\n` +
                   `Date: ${dateHeure}\n` +
                   `Statut: ${status}`;
    }
    
    // Notifier la secrétaire responsable si spécifiée
    if (secretaireId) {
      await NotificationService.send(
        secretaireId,
        message,
        'push',
        { appointmentId: id, event },
        actorInfo || {}
      );
    }
  }
}

/**
 * DÉSACTIVÉ - AdminObserver
 * 
 * L'observateur Admin a été retiré du système.
 * Seuls medecin, patient et secretaire reçoivent des notifications.
 * 
 * Les logs sont toujours disponibles via LoggingService si besoin.
 */
// class AdminObserver extends Observer {
//   constructor() {
//     super('AdminObserver');
//   }
//   
//   async update(event, data) {
//     // Code désactivé
//   }
// }

// ============================================
// FONCTION D'INITIALISATION
// ============================================

/**
 * Initialise tous les observateurs
 * 
 * @returns {AppointmentSubject} - L'instance du subject
 */
function initializeObservers() {
  console.log(colors.cyan('\nInitialisation du système d\'observateurs...'));
  
  // Récupérer l'instance singleton
  const appointmentSubject = AppointmentSubject.getInstance();
  
  // Créer et attacher UNIQUEMENT les 3 observateurs (pas d'admin)
  const medecinObserver = new MedecinObserver();
  const patientObserver = new PatientObserver();
  const secretaireObserver = new SecretaireObserver();
  
  appointmentSubject.attach(medecinObserver);
  appointmentSubject.attach(patientObserver);
  appointmentSubject.attach(secretaireObserver);
  
  console.log(colors.green(`✅ ${appointmentSubject.observers.length} observateurs attachés`));
  console.log(colors.gray(`   - ${medecinObserver.name}`));
  console.log(colors.gray(`   - ${patientObserver.name}`));
  console.log(colors.gray(`   - ${secretaireObserver.name}`));
  
  return appointmentSubject;
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  // Classes principales
  AppointmentSubject,
  Observer,
  
  // Observateurs concrets (3 seulement: medecin, patient, secretaire)
  MedecinObserver,
  PatientObserver,
  SecretaireObserver,
  
  // Services
  NotificationService,
  LoggingService,
  
  // Fonction d'initialisation
  initializeObservers
};
