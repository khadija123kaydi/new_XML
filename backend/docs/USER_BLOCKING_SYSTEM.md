# Système de Blocage des Utilisateurs

## Vue d'ensemble

Le système de blocage permet à l'administrateur de bloquer/débloquer les comptes patients pour empêcher les abus de réservation. Un patient bloqué ne peut plus :
- Se connecter à l'application
- Prendre de nouveaux rendez-vous
- Modifier ses rendez-vous existants
- Annuler ses rendez-vous

## Champ XML `actif`

### Structure dans `users.xml`

Chaque utilisateur possède un champ `<actif>` qui détermine si son compte est actif :

```xml
<user>
  <id>user_004</id>
  <nom>Ouahlim</nom>
  <prenom>Fatima</prenom>
  <email>fatima.ouahlim@gmail.com</email>
  <role>patient</role>
  <!-- ... autres champs ... -->
  <actif>false</actif>  <!-- Compte bloqué -->
</user>
```

### Valeurs possibles

- `true` ou `"true"` : Compte actif (par défaut)
- `false` ou `"false"` : Compte bloqué

## Fonctionnement Backend

### 1. Vérification à la connexion

**Route** : `POST /api/auth/login`  
**Fichier** : `backend/src/routes/auth.js`

Lors de la connexion, le système vérifie si le compte est actif :

```javascript
// Vérifier si l'utilisateur est actif
if (user.actif === 'false') {
  return res.status(403).json({
    success: false,
    message: 'Votre compte a été désactivé. Contactez un administrateur.'
  });
}
```

**Code HTTP** : `403 Forbidden`  
**Message** : "Votre compte a été désactivé. Contactez un administrateur."

### 2. Modification du statut

**Route** : `PUT /api/users/:id`  
**Fichier** : `backend/src/routes/users.js`

L'administrateur peut modifier le champ `actif` via l'API :

```javascript
// Exemple de requête
PUT /api/users/user_004
{
  "actif": false  // Pour bloquer
}

PUT /api/users/user_004
{
  "actif": true   // Pour débloquer
}
```

### 3. Création d'utilisateur

**Route** : `POST /api/users`  
**Fichier** : `backend/src/routes/users.js`

Par défaut, tous les nouveaux comptes sont créés avec `actif: true` :

```javascript
const newUser = {
  id,
  ...userData,
  password: hashedPassword,
  dateInscription: new Date().toISOString(),
  actif: 'true',  // Actif par défaut
  derniereConnexion: ''
};
```

## Fonctionnement Frontend

### 1. Vérification à la connexion

**Fichier** : `frontend/contexts/AuthContext.js`

Le contexte d'authentification vérifie le statut `actif` après une connexion réussie :

```javascript
const { token, user } = response.data;

// Vérifier si le compte est actif
if (user.actif === false) {
  setError('🚫 Votre compte est bloqué. Contactez l\'administration.');
  return { success: false, error: '🚫 Votre compte est bloqué...' };
}
```

### 2. Blocage de la prise de rendez-vous

**Fichier** : `frontend/app/dashboard/book-appointment/page.js`

#### Affichage d'un message d'avertissement

```javascript
{user?.actif === false && (
  <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6 mb-6">
    <h3>🚫 Compte bloqué</h3>
    <p>Votre compte a été bloqué par l'administration...</p>
  </div>
)}
```

#### Désactivation du formulaire

```javascript
<div className={`bg-white rounded-2xl ${user?.actif === false ? 'opacity-50 pointer-events-none' : ''}`}>
  <form onSubmit={handleSubmit}>
    {/* Formulaire désactivé visuellement */}
  </form>
</div>
```

#### Vérification à la soumission

```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Vérifier si le compte est bloqué
  if (user?.actif === false) {
    setToast({
      type: 'error',
      message: '🚫 Votre compte est bloqué. Contactez l\'administration.'
    });
    return;
  }
  
  // ... reste du code
};
```

### 3. Blocage de la modification de rendez-vous

**Fichier** : `frontend/app/dashboard/my-appointments/page.js`

```javascript
const handleEditSubmit = async () => {
  // Vérifier si le compte est bloqué
  if (user?.actif === false) {
    setToast({
      type: 'error',
      message: '🚫 Votre compte est bloqué. Contactez l\'administration.'
    });
    return;
  }
  
  // ... reste du code
};
```

### 4. Blocage de l'annulation de rendez-vous

**Fichier** : `frontend/app/dashboard/my-appointments/page.js`

```javascript
const handleCancelConfirm = async () => {
  // Vérifier si le compte est bloqué
  if (user?.actif === false) {
    setToast({
      type: 'error',
      message: '🚫 Votre compte est bloqué. Contactez l\'administration.'
    });
    setShowCancelModal(false);
    return;
  }
  
  // ... reste du code
};
```

### 5. Interface Administrateur

**Fichier** : `frontend/app/dashboard/admin/users/page.js`

#### Bouton Bloquer/Débloquer

```javascript
<button
  onClick={() => handleBlockUser(u.id, u.actif !== false)}
  className={`flex-1 px-4 py-2 rounded-xl font-semibold ${
    u.actif === false
      ? 'bg-green-100 text-green-700 hover:bg-green-200'
      : 'bg-red-100 text-red-700 hover:bg-red-200'
  }`}
>
  {u.actif === false ? '🔓 Débloquer' : '🔒 Bloquer'}
</button>
```

#### Badge de statut

```javascript
{u.actif === false && (
  <div className="mt-3 bg-red-50 border-2 border-red-200 rounded-xl p-3">
    <p className="text-sm font-bold text-red-800">
      🚫 Compte bloqué
    </p>
  </div>
)}
```

#### Fonction de blocage

```javascript
const handleBlockUser = async (userId, currentActif) => {
  try {
    await api.put(`/users/${userId}`, {
      actif: !currentActif
    });
    
    setToast({
      type: 'success',
      message: `✅ Utilisateur ${currentActif ? 'bloqué' : 'débloqué'} avec succès`
    });
    
    fetchUsers();
  } catch (error) {
    setToast({
      type: 'error',
      message: '❌ Erreur lors de l\'opération'
    });
  }
};
```

### 6. Interface Secrétaire

**Fichier** : `frontend/app/dashboard/secretary-manage/page.js`

#### Vérification lors de la création de RDV

```javascript
const handleSubmitCreate = async () => {
  // Vérifier si le patient est bloqué
  const selectedPatient = patients.find(p => p.id === formData.patientId);
  if (selectedPatient && selectedPatient.actif === false) {
    setToast({ 
      type: 'error', 
      message: '🚫 Ce patient est bloqué. Impossible de créer un rendez-vous.' 
    });
    return;
  }
  
  // ... reste du code
};
```

#### Indicateur visuel dans le sélecteur

```javascript
<select value={formData.patientId} onChange={...}>
  <option value="">Sélectionner un patient</option>
  {patients.map(p => (
    <option key={p.id} value={p.id} disabled={p.actif === false}>
      {p.prenom} {p.nom} {p.actif === false ? '🚫 (Bloqué)' : ''}
    </option>
  ))}
</select>

{formData.patientId && patients.find(p => p.id === formData.patientId)?.actif === false && (
  <p className="text-red-600 text-sm mt-2">⚠️ Ce patient est bloqué</p>
)}
```

## Cas d'usage

### Scénario 1 : Bloquer un patient

1. L'administrateur se connecte
2. Va dans "Gestion Utilisateurs"
3. Filtre par "Patients"
4. Clique sur "🔒 Bloquer" pour le patient concerné
5. Le patient reçoit immédiatement les restrictions

### Scénario 2 : Patient bloqué tente de se connecter

1. Le patient entre ses identifiants
2. Le backend vérifie `actif === 'false'`
3. Retourne une erreur 403
4. Le frontend affiche : "🚫 Votre compte est bloqué. Contactez l'administration."
5. La connexion est refusée

### Scénario 3 : Patient bloqué déjà connecté

1. Le patient est déjà connecté (avant le blocage)
2. Il tente de prendre un rendez-vous
3. Le frontend vérifie `user?.actif === false`
4. Affiche un message d'erreur
5. Le formulaire est désactivé visuellement

### Scénario 4 : Secrétaire tente de créer un RDV pour un patient bloqué

1. La secrétaire sélectionne un patient dans la liste
2. Le patient bloqué apparaît avec "🚫 (Bloqué)"
3. Si elle tente de soumettre, le système affiche :
   "🚫 Ce patient est bloqué. Impossible de créer un rendez-vous."

### Scénario 5 : Débloquer un patient

1. L'administrateur clique sur "🔓 Débloquer"
2. Le champ `actif` passe à `true` dans le XML
3. Le patient peut à nouveau se connecter et prendre des rendez-vous

## Sécurité

### Multi-couches

Le système implémente une sécurité multi-couches :

1. **Backend** : Vérification à la connexion (auth.js)
2. **Frontend** : Vérification dans le contexte d'authentification
3. **Frontend** : Vérification dans chaque action (prise RDV, modification, annulation)
4. **Frontend** : Désactivation visuelle des formulaires

### Points de contrôle

- ✅ Connexion (backend + frontend)
- ✅ Prise de rendez-vous (patient)
- ✅ Modification de rendez-vous (patient)
- ✅ Annulation de rendez-vous (patient)
- ✅ Création de rendez-vous par secrétaire

## Messages d'erreur

| Contexte | Message |
|----------|---------|
| Connexion | 🚫 Votre compte est bloqué. Contactez l'administration. |
| Prise RDV | 🚫 Votre compte est bloqué. Contactez l'administration pour plus d'informations. |
| Modification RDV | 🚫 Votre compte est bloqué. Contactez l'administration. |
| Annulation RDV | 🚫 Votre compte est bloqué. Contactez l'administration. |
| Secrétaire (création) | 🚫 Ce patient est bloqué. Impossible de créer un rendez-vous. |

## Tests recommandés

### Test 1 : Blocage d'un patient

1. Créer un compte patient
2. Le bloquer via l'interface admin
3. Vérifier que `actif="false"` dans `users.xml`
4. Tenter de se connecter → Doit échouer
5. Débloquer le compte
6. Tenter de se connecter → Doit réussir

### Test 2 : Patient déjà connecté

1. Se connecter en tant que patient
2. Dans un autre onglet, bloquer le compte (admin)
3. Dans le premier onglet, tenter de prendre un RDV
4. Vérifier que le message d'erreur s'affiche
5. Vérifier que le formulaire est désactivé

### Test 3 : Secrétaire

1. Se connecter en tant que secrétaire
2. Aller dans "Gérer RDV"
3. Cliquer sur "Nouveau RDV"
4. Sélectionner un patient bloqué
5. Vérifier l'indicateur "🚫 (Bloqué)"
6. Tenter de soumettre → Doit échouer

## Maintenance

### Vérifier l'état des comptes

```bash
# Dans le fichier users.xml, chercher les comptes bloqués
grep -A 1 "<actif>false</actif>" backend/src/data/xml/users.xml
```

### Débloquer manuellement un compte

Éditer `backend/src/data/xml/users.xml` et changer :

```xml
<actif>false</actif>
```

en :

```xml
<actif>true</actif>
```

## Notes importantes

1. **Seuls les patients peuvent être bloqués** : Les comptes médecin, secrétaire et admin ne peuvent pas être bloqués via l'interface.

2. **Persistance** : Le statut `actif` est persisté dans le XML, donc survit aux redémarrages du serveur.

3. **Rendez-vous existants** : Les rendez-vous existants d'un patient bloqué ne sont pas automatiquement annulés. Le patient ne peut simplement plus en créer, modifier ou annuler.

4. **Déconnexion automatique** : Un patient bloqué n'est pas automatiquement déconnecté s'il est déjà connecté. Il doit rafraîchir la page ou se reconnecter pour que le blocage prenne pleinement effet.

5. **Notifications** : Aucune notification n'est envoyée au patient lorsqu'il est bloqué. Il le découvre lors de sa prochaine tentative de connexion ou d'action.

## Évolutions possibles

- [ ] Envoyer un email au patient lors du blocage
- [ ] Ajouter une raison de blocage dans le XML
- [ ] Historique des blocages/déblocages
- [ ] Blocage temporaire avec date d'expiration
- [ ] Déconnexion automatique lors du blocage (WebSocket)
- [ ] Annulation automatique des RDV futurs lors du blocage
