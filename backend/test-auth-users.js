/**
 * Script de test pour les routes Auth et Users
 * Teste l'authentification, la création d'utilisateurs, etc.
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
  section: (msg) => console.log(`${colors.blue}\n${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}`)
};

// Fonction helper pour faire des requêtes
async function request(method, endpoint, body = null, token = null) {
  const url = `${BASE_URL}${endpoint}`;
  
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }
  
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
  log.section('🔐 TESTS DES ROUTES AUTH & USERS');
  
  let authToken = null;
  let createdUserId = null;
  
  // ==================== TESTS AUTH ====================
  
  // Test 1: Login avec des credentials valides
  log.test('1. POST /api/auth/login - Connexion admin');
  try {
    const result = await request('POST', '/auth/login', {
      email: 'admin@medical.ma',
      password: 'Admin@2025!'
    });
    
    if (result.status === 200 && result.data.token) {
      authToken = result.data.token;
      log.success(`Connexion réussie (${result.status})`);
      log.info(`Token reçu: ${authToken.substring(0, 30)}...`);
      log.info(`Utilisateur: ${result.data.user.nom} ${result.data.user.prenom}`);
      log.info(`Rôle: ${result.data.user.role}`);
    } else {
      log.error(`Échec connexion (${result.status}): ${result.data.message}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 2: Login avec des credentials invalides
  log.test('2. POST /api/auth/login - Credentials invalides');
  try {
    const result = await request('POST', '/auth/login', {
      email: 'admin@medical.ma',
      password: 'WrongPassword'
    });
    
    if (result.status === 401) {
      log.success(`Erreur correctement détectée (${result.status})`);
      log.info(`Message: ${result.data.message}`);
    } else {
      log.error(`Devrait retourner 401, reçu ${result.status}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 3: GET /api/auth/me - Profil utilisateur
  if (authToken) {
    log.test('3. GET /api/auth/me - Récupérer le profil');
    try {
      const result = await request('GET', '/auth/me', null, authToken);
      
      if (result.ok) {
        log.success(`Profil récupéré (${result.status})`);
        log.info(`ID: ${result.data.data.id}`);
        log.info(`Email: ${result.data.data.email}`);
        log.info(`Rôle: ${result.data.data.role}`);
        
        // Vérifier que le mot de passe n'est pas retourné
        if (result.data.data.password) {
          log.error('⚠️  Le mot de passe est retourné (risque de sécurité)');
        } else {
          log.success('Mot de passe bien exclu de la réponse');
        }
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 4: GET /api/auth/me sans token
  log.test('4. GET /api/auth/me - Sans token (doit échouer)');
  try {
    const result = await request('GET', '/auth/me');
    
    if (result.status === 401) {
      log.success(`Accès refusé correctement (${result.status})`);
      log.info(`Message: ${result.data.message}`);
    } else {
      log.error(`Devrait retourner 401, reçu ${result.status}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 5: POST /api/auth/verify - Vérifier le token
  if (authToken) {
    log.test('5. POST /api/auth/verify - Vérifier la validité du token');
    try {
      const result = await request('POST', '/auth/verify', null, authToken);
      
      if (result.ok) {
        log.success(`Token valide (${result.status})`);
        log.info(`Utilisateur: ${result.data.user.email}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // ==================== TESTS USERS ====================
  
  // Test 6: GET /api/users - Liste tous les utilisateurs
  log.test('6. GET /api/users - Liste tous les utilisateurs');
  try {
    const result = await request('GET', '/users');
    
    if (result.ok) {
      log.success(`${result.data.count} utilisateurs trouvés (${result.status})`);
      
      // Vérifier qu'aucun mot de passe n'est retourné
      const hasPassword = result.data.data.some(user => user.password);
      if (hasPassword) {
        log.error('⚠️  Des mots de passe sont retournés (risque de sécurité)');
      } else {
        log.success('Aucun mot de passe retourné');
      }
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 7: GET /api/users?role=medecin - Filtrer par rôle
  log.test('7. GET /api/users?role=medecin - Filtrer les médecins');
  try {
    const result = await request('GET', '/users?role=medecin');
    
    if (result.ok) {
      log.success(`${result.data.count} médecin(s) trouvé(s) (${result.status})`);
      
      // Vérifier que tous sont bien des médecins
      const allMedecins = result.data.data.every(user => user.role === 'medecin');
      if (allMedecins) {
        log.success('Tous les utilisateurs sont bien des médecins');
      } else {
        log.error('Certains utilisateurs ne sont pas des médecins');
      }
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 8: POST /api/users - Créer un utilisateur
  log.test('8. POST /api/users - Créer un patient');
  const newUser = {
    nom: 'Test',
    prenom: 'Utilisateur',
    email: `test.user.${Date.now()}@medical.ma`,
    password: 'Test@2025!',
    role: 'patient',
    genre: 'homme',
    adresse: '123 Rue Test, Casablanca',
    dateNaissance: '1995-03-20',
    telephone: '0612345678'
  };
  
  try {
    const result = await request('POST', '/users', newUser);
    
    if (result.status === 201) {
      createdUserId = result.data.data.id;
      log.success(`Utilisateur créé: ${createdUserId} (${result.status})`);
      log.info(`Email: ${result.data.data.email}`);
      log.info(`Rôle: ${result.data.data.role}`);
      
      // Vérifier que le mot de passe n'est pas retourné
      if (result.data.data.password) {
        log.error('⚠️  Le mot de passe est retourné (risque de sécurité)');
      } else {
        log.success('Mot de passe bien exclu de la réponse');
      }
    } else {
      log.error(`Erreur ${result.status}: ${result.data.message}`);
      if (result.data.errors) {
        result.data.errors.forEach(err => console.log(`     - ${err}`));
      }
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 9: POST /api/users - Email déjà utilisé
  log.test('9. POST /api/users - Email en doublon (doit échouer)');
  try {
    const result = await request('POST', '/users', {
      ...newUser,
      prenom: 'Autre'
    });
    
    if (result.status === 400) {
      log.success(`Doublon correctement détecté (${result.status})`);
      log.info(`Message: ${result.data.message}`);
    } else {
      log.error(`Devrait retourner 400, reçu ${result.status}`);
    }
  } catch (error) {
    log.error(`Erreur: ${error.message}`);
  }
  
  // Test 10: GET /api/users/:id - Récupérer un utilisateur
  if (createdUserId) {
    log.test(`10. GET /api/users/${createdUserId} - Récupérer l'utilisateur`);
    try {
      const result = await request('GET', `/users/${createdUserId}`);
      
      if (result.ok) {
        log.success(`Utilisateur trouvé (${result.status})`);
        log.info(`Nom: ${result.data.data.nom} ${result.data.data.prenom}`);
        log.info(`Email: ${result.data.data.email}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 11: PUT /api/users/:id - Modifier l'utilisateur
  if (createdUserId) {
    log.test(`11. PUT /api/users/${createdUserId} - Modifier le téléphone`);
    try {
      const result = await request('PUT', `/users/${createdUserId}`, {
        telephone: '0698765432'
      });
      
      if (result.ok) {
        log.success(`Utilisateur modifié (${result.status})`);
        log.info(`Nouveau téléphone: ${result.data.data.telephone}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 12: DELETE /api/users/:id - Désactiver l'utilisateur
  if (createdUserId) {
    log.test(`12. DELETE /api/users/${createdUserId} - Désactiver`);
    try {
      const result = await request('DELETE', `/users/${createdUserId}`);
      
      if (result.ok) {
        log.success(`Utilisateur désactivé (${result.status})`);
        log.info(`Actif: ${result.data.data.actif}`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  // Test 13: POST /api/auth/logout
  if (authToken) {
    log.test('13. POST /api/auth/logout - Déconnexion');
    try {
      const result = await request('POST', '/auth/logout', null, authToken);
      
      if (result.ok) {
        log.success(`Déconnexion réussie (${result.status})`);
      } else {
        log.error(`Erreur ${result.status}: ${result.data.message}`);
      }
    } catch (error) {
      log.error(`Erreur: ${error.message}`);
    }
  }
  
  log.section('✅ TESTS TERMINÉS');
}

// Exécuter les tests
console.log('\nDémarrage des tests Auth & Users...');
console.log('Assurez-vous que le serveur est lancé sur http://localhost:5000\n');

runTests().catch(error => {
  log.error(`Erreur fatale: ${error.message}`);
  console.error(error);
});
