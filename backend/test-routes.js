/**
 * Script de test rapide pour les routes de l'API
 * Teste toutes les routes CRUD pour les rendez-vous
 */

const BASE_URL = 'http://localhost:5000/api';

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.cyan}ℹ️  ${msg}${colors.reset}`),
  test: (msg) => console.log(`${colors.yellow}\n🧪 TEST: ${msg}${colors.reset}`),
  section: (msg) => console.log(`${colors.blue}\n${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}`)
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

// Tests
async function runTests() {
  log.section('🏥 TESTS DES ROUTES API - RENDEZ-VOUS');
  
  let createdAppointmentId = null;
  
  // Test 1: Vérifier la santé du serveur
  log.test('1. Health Check');
  try {
    const result = await request('GET', '/health');
    if (result.ok && result.data.status === 'ok') {
      log.success(`Serveur opérationnel (${result.status})`);
      log.info(`Uptime: ${result.data.uptime.toFixed(2)}s`);
    } else {
      log.error('Le serveur ne répond pas correctement');
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 2: Lister tous les rendez-vous
  log.test('2. GET /api/appointments - Liste tous les rendez-vous');
  try {
    const result = await request('GET', '/appointments');
    if (result.ok) {
      log.success(`${result.data.count} rendez-vous trouvés (${result.status})`);
      console.log(`   Tri: ${result.data.sort}`);
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 3: Filtrer par status
  log.test('3. GET /api/appointments?status=confirme - Filtrer par statut');
  try {
    const result = await request('GET', '/appointments?status=confirme');
    if (result.ok) {
      log.success(`${result.data.count} rendez-vous confirmés (${result.status})`);
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 4: Créer un nouveau rendez-vous
  log.test('4. POST /api/appointments - Créer un rendez-vous');
  const newAppointment = {
    patientId: 'patient-ahmed-ouahlim',
    medecinId: 'medecin-rachid-alami',
    secretaireId: 'secretaire-fatima-chaoui',
    dateHeure: '2026-01-30T10:00:00',
    duree: 30,
    motif: 'Test automatique - Consultation de routine'
  };
  
  try {
    const result = await request('POST', '/appointments', newAppointment);
    if (result.status === 201) {
      createdAppointmentId = result.data.data.id;
      log.success(`Rendez-vous créé: ${createdAppointmentId} (${result.status})`);
      console.log(`   Patient: ${result.data.data.patientId}`);
      console.log(`   Médecin: ${result.data.data.medecinId}`);
      console.log(`   Date: ${result.data.data.dateHeure}`);
      console.log(`   Status: ${result.data.data.status}`);
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
      if (result.data.errors) {
        result.data.errors.forEach(err => console.log(`     - ${err}`));
      }
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 5: Récupérer un rendez-vous par ID
  if (createdAppointmentId) {
    log.test(`5. GET /api/appointments/${createdAppointmentId} - Récupérer par ID`);
    try {
      const result = await request('GET', `/appointments/${createdAppointmentId}`);
      if (result.ok) {
        log.success(`Rendez-vous trouvé (${result.status})`);
        console.log(`   ID: ${result.data.data.id}`);
        console.log(`   Status: ${result.data.data.status}`);
        console.log(`   Date création: ${result.data.data.dateCreation}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 6: Modifier un rendez-vous
  if (createdAppointmentId) {
    log.test(`6. PUT /api/appointments/${createdAppointmentId} - Modifier le rendez-vous`);
    const updates = {
      status: 'confirme',
      motif: 'Test automatique - Consultation confirmée'
    };
    
    try {
      const result = await request('PUT', `/appointments/${createdAppointmentId}`, updates);
      if (result.ok) {
        log.success(`Rendez-vous modifié (${result.status})`);
        console.log(`   Nouveau status: ${result.data.data.status}`);
        console.log(`   Date modification: ${result.data.data.dateModification}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 7: Tester la validation
  log.test('7. POST /api/appointments - Test de validation (données invalides)');
  const invalidAppointment = {
    patientId: 'patient-ahmed-ouahlim',
    // medecinId manquant (requis)
    secretaireId: 'secretaire-fatima-chaoui',
    dateHeure: '2026-01-30T07:00:00', // Heure invalide (avant 08:00)
    duree: 10, // Durée invalide (min 15)
    motif: 'Test de validation'
  };
  
  try {
    const result = await request('POST', '/appointments', invalidAppointment);
    if (result.status === 400) {
      log.success(`Validation fonctionne correctement (${result.status})`);
      console.log(`   Erreurs détectées:`);
      result.data.errors.forEach(err => console.log(`     - ${err}`));
    } else {
      log.error(`La validation n'a pas détecté les erreurs (${result.status})`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 8: Supprimer le rendez-vous de test
  if (createdAppointmentId) {
    log.test(`8. DELETE /api/appointments/${createdAppointmentId} - Supprimer le rendez-vous`);
    try {
      const result = await request('DELETE', `/appointments/${createdAppointmentId}`);
      if (result.ok) {
        log.success(`Rendez-vous supprimé (${result.status})`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 9: Vérifier que le rendez-vous a bien été supprimé
  if (createdAppointmentId) {
    log.test(`9. GET /api/appointments/${createdAppointmentId} - Vérifier la suppression`);
    try {
      const result = await request('GET', `/appointments/${createdAppointmentId}`);
      if (result.status === 404) {
        log.success(`Rendez-vous bien supprimé (404)`);
      } else {
        log.error(`Le rendez-vous existe encore (${result.status})`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  log.section('✅ TESTS TERMINÉS');
}

// Exécuter les tests
console.log('\nDémarrage des tests...');
console.log('Assurez-vous que le serveur est lancé sur http://localhost:5000\n');

runTests().catch(error => {
  log.error(`Erreur fatale: ${error.message}`);
  console.error(error);
});
