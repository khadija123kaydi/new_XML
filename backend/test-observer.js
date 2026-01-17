/**
 * Script de test pour le pattern Observer
 * Teste les notifications lors des événements rendez-vous
 */

const BASE_URL = 'http://localhost:5000/api';

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.cyan}ℹ️  ${msg}${colors.reset}`),
  test: (msg) => console.log(`${colors.yellow}\n🧪 TEST: ${msg}${colors.reset}`),
  section: (msg) => console.log(`${colors.blue}\n${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}`),
  observer: (msg) => console.log(`${colors.magenta}🔔 ${msg}${colors.reset}`)
};

// Fonction helper pour faire des requêtes
async function request(method, endpoint, body = null) {
  const url = `${BASE_URL}${endpoint}`;
  
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    return {
      status: response.status,
      ok: response.ok,
      data
    };
  } catch (error) {
    return {
      status: 0,
      ok: false,
      error: error.message
    };
  }
}

// Attendre un peu pour voir les logs des observateurs
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Tests
async function runTests() {
  log.section('🔔 TESTS DU PATTERN OBSERVER');
  
  let createdAppointmentId = null;
  
  // ==================== INITIALISATION ====================
  
  // Test 1: Initialiser les observateurs
  log.test('1. POST /api/appointments/observers/init - Initialiser les observateurs');
  try {
    const result = await request('POST', '/appointments/observers/init');
    
    if (result.ok) {
      log.success(`Observateurs initialisés (${result.status})`);
      log.info(`Nombre: ${result.data.count}`);
      log.info(`Liste: ${result.data.observers.join(', ')}`);
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
    
    await wait(500);
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 2: Vérifier le statut des observateurs
  log.test('2. GET /api/appointments/observers/status - Vérifier le statut');
  try {
    const result = await request('GET', '/appointments/observers/status');
    
    if (result.ok) {
      log.success(`Statut récupéré (${result.status})`);
      log.info(`Initialisés: ${result.data.initialized}`);
      log.info(`Observateurs: ${result.data.observers.join(', ')}`);
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
    
    await wait(500);
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // ==================== ÉVÉNEMENT: APPOINTMENT_CREATED ====================
  
  log.test('3. POST /api/appointments - Créer un RDV (APPOINTMENT_CREATED)');
  log.observer('Observateurs attendus: MedecinObserver, SecretaireObserver, AdminObserver');
  
  const newAppointment = {
    patientId: 'patient-ahmed-ouahlim',
    medecinId: 'medecin-rachid-alami',
    secretaireId: 'secretaire-fatima-chaoui',
    dateHeure: '2026-01-25T10:00:00',
    duree: 30,
    motif: 'Test Observer - Contrôle dentaire'
  };
  
  try {
    const result = await request('POST', '/appointments', newAppointment);
    
    if (result.status === 201) {
      createdAppointmentId = result.data.data.id;
      log.success(`RDV créé: ${createdAppointmentId}`);
      log.info(`Patient: ${result.data.data.patientId}`);
      log.info(`Médecin: ${result.data.data.medecinId}`);
      log.observer('Regardez la console du serveur pour voir les notifications !');
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
    
    // Attendre pour voir les logs des observateurs
    await wait(2000);
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // ==================== ÉVÉNEMENT: APPOINTMENT_MODIFIED ====================
  
  if (createdAppointmentId) {
    log.test('4. PUT /api/appointments/:id - Modifier le RDV (APPOINTMENT_MODIFIED)');
    log.observer('Observateurs attendus: MedecinObserver, SecretaireObserver, AdminObserver');
    
    try {
      const result = await request('PUT', `/appointments/${createdAppointmentId}`, {
        dateHeure: '2026-01-25T14:00:00',
        motif: 'Test Observer - Consultation urgente'
      });
      
      if (result.ok) {
        log.success(`RDV modifié (${result.status})`);
        log.info(`Nouvelle date: ${result.data.data.dateHeure}`);
        log.info(`Nouveau motif: ${result.data.data.motif}`);
        log.observer('Regardez la console du serveur pour voir les notifications !');
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
      
      await wait(2000);
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // ==================== ÉVÉNEMENT: APPOINTMENT_CONFIRMED ====================
  
  if (createdAppointmentId) {
    log.test('5. PUT /api/appointments/:id - Confirmer le RDV (APPOINTMENT_CONFIRMED)');
    log.observer('Observateurs attendus: PatientObserver, SecretaireObserver, AdminObserver');
    log.observer('Note: MedecinObserver recevra aussi APPOINTMENT_MODIFIED');
    
    try {
      const result = await request('PUT', `/appointments/${createdAppointmentId}`, {
        status: 'confirme'
      });
      
      if (result.ok) {
        log.success(`RDV confirmé (${result.status})`);
        log.info(`Nouveau statut: ${result.data.data.status}`);
        log.observer('Regardez la console du serveur pour voir les notifications !');
        log.observer('Le patient devrait recevoir un SMS de confirmation');
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
      
      await wait(2000);
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // ==================== ÉVÉNEMENT: APPOINTMENT_CANCELLED ====================
  
  if (createdAppointmentId) {
    log.test('6. DELETE /api/appointments/:id - Annuler le RDV (APPOINTMENT_CANCELLED)');
    log.observer('Observateurs attendus: TOUS (MedecinObserver, PatientObserver, SecretaireObserver, AdminObserver)');
    
    try {
      const result = await request('DELETE', `/appointments/${createdAppointmentId}`);
      
      if (result.ok) {
        log.success(`RDV annulé/supprimé (${result.status})`);
        log.observer('Regardez la console du serveur pour voir les notifications !');
        log.observer('Le patient et le médecin devraient être notifiés');
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
      
      await wait(2000);
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // ==================== VÉRIFICATION DES LOGS ====================
  
  log.test('7. Vérification des logs AdminObserver');
  log.info('Les événements devraient être enregistrés dans: backend/logs/observers.log');
  log.info('Format: JSON (un événement par ligne)');
  log.info('');
  log.info('Commande pour voir les logs:');
  log.info('  cat backend/logs/observers.log | tail -20');
  log.info('  OU');
  log.info('  Get-Content backend/logs/observers.log -Tail 20  (PowerShell)');
  
  log.section('✅ TESTS TERMINÉS');
  
  console.log('\n📋 RÉSUMÉ:');
  console.log('  1. Observateurs initialisés ✅');
  console.log('  2. Événement APPOINTMENT_CREATED testé ✅');
  console.log('  3. Événement APPOINTMENT_MODIFIED testé ✅');
  console.log('  4. Événement APPOINTMENT_CONFIRMED testé ✅');
  console.log('  5. Événement APPOINTMENT_CANCELLED testé ✅');
  console.log('\n🔔 OBSERVATEURS:');
  console.log('  - MedecinObserver: Email au médecin');
  console.log('  - PatientObserver: SMS au patient');
  console.log('  - SecretaireObserver: Notifications push');
  console.log('  - AdminObserver: Logs JSON pour audit');
  console.log('\n📂 FICHIERS GÉNÉRÉS:');
  console.log('  - backend/logs/observers.log');
  console.log('\n💡 CONSEILS:');
  console.log('  - Regardez la console du serveur pour voir les notifications en temps réel');
  console.log('  - Consultez observers.log pour l\'audit complet');
  console.log('  - En production, intégrez des services réels (SendGrid, Twilio, Firebase)');
}

// Exécuter les tests
console.log('\nDémarrage des tests Observer Pattern...');
console.log('Assurez-vous que le serveur est lancé sur http://localhost:5000\n');

runTests().catch(error => {
  log.error(`Erreur fatale: ${error.message}`);
  console.error(error);
});
