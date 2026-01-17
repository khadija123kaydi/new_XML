# 📊 Données XML - Clinique Dentaire

Documentation des fichiers de données XML et leurs schémas XSD.

## 📁 Structure

```
data/
├── xml/                    # Fichiers de données
│   ├── users.xml          # Utilisateurs (6 utilisateurs)
│   └── appointments.xml   # Rendez-vous (10 rendez-vous)
│
├── xsd/                    # Schémas de validation
│   ├── users.xsd          # Schéma utilisateurs
│   └── appointments.xsd   # Schéma rendez-vous
│
└── xslt/                   # Transformations (à venir)
```

---

## 👥 Données Utilisateurs (users.xml)

### 📋 Résumé
- **Total**: 6 utilisateurs
- **1 Administrateur**: Karim Bennani
- **1 Médecin**: Dr. Rachid Alami (Dentiste)
- **1 Secrétaire**: Fatima Chaoui
- **3 Patients**: Ouahlim, Kaydi, Azaouaghe

### 🔐 Comptes de Test

| Rôle | Email | Nom Complet | Téléphone |
|------|-------|-------------|-----------|
| **Admin** | admin@clinique.ma | Karim Bennani | 0612345678 |
| **Médecin** | dr.alami@clinique.ma | Dr. Rachid Alami | 0661234567 |
| **Secrétaire** | secretaire@clinique.ma | Fatima Chaoui | 0623456789 |
| **Patient** | ahmed.ouahlim@gmail.com | Ahmed Ouahlim | 0634567890 |
| **Patient** | salma.kaydi@gmail.com | Salma Kaydi | 0645678901 |
| **Patient** | youssef.azaouaghe@gmail.com | Youssef Azaouaghe | 0656789012 |

**Mot de passe pour tous** : `Password123!` (haché en bcrypt)

### 📝 Structure Utilisateur

```xml
<user id="user_XXX">
  <nom>Nom de famille</nom>
  <prenom>Prénom</prenom>
  <email>email@example.com</email>
  <password>$2b$10$hash...</password>
  <role>admin|medecin|secretaire|patient</role>
  <genre>homme|femme</genre>
  
  <!-- Pour médecin uniquement -->
  <specialite>Dentiste</specialite>
  
  <!-- Pour patient uniquement -->
  <dateNaissance>YYYY-MM-DD</dateNaissance>
  <adresse>Adresse complète</adresse>
  
  <!-- Optionnel -->
  <telephone>06XXXXXXXX</telephone>
</user>
```

### ✅ Contraintes XSD (users.xsd)

| Champ | Type | Contraintes |
|-------|------|-------------|
| `id` | ID | Unique, requis |
| `nom` | String | 1-255 caractères |
| `prenom` | String | 1-255 caractères |
| `email` | Email | Format valide, unique |
| `password` | String | Min 8 caractères |
| `role` | Enum | admin, medecin, secretaire, patient |
| `genre` | Enum | homme, femme |
| `specialite` | String | Optionnel (requis pour médecin) |
| `dateNaissance` | Date | Optionnel (pour patient) |
| `adresse` | String | Optionnel (pour patient) |
| `telephone` | Phone | Format français (0XXXXXXXXX) |

---

## 📅 Données Rendez-vous (appointments.xml)

### 📋 Résumé
- **Total**: 10 rendez-vous
- **Période**: 06/01/2026 - 19/01/2026 (2 semaines)
- **Statuts**:
  - ✅ **4 Terminés** (rdv_001 à rdv_004)
  - ✅ **4 Confirmés** (rdv_005, rdv_006, rdv_008)
  - ⏳ **3 En attente** (rdv_007, rdv_009, rdv_010)
  - ❌ **1 Annulé** (rdv_003)

### 📊 Distribution des RDV

```
SEMAINE 1 (06/01 - 12/01)
├── Lun 06/01: 09:00 - Ouahlim (Détartrage) ✅ Terminé
├── Mar 07/01: 10:30 - Kaydi (Carie) ✅ Terminé
├── Mer 08/01: 14:00 - Azaouaghe (Contrôle) ❌ Annulé
├── Jeu 09/01: 11:00 - Ouahlim (Couronne) ✅ Terminé
└── Dim 12/01: 09:30 - Kaydi (Urgence) ✅ Confirmé

SEMAINE 2 (13/01 - 19/01)
├── Lun 13/01: 10:00 - Azaouaghe (Extraction) ✅ Confirmé
├── Mar 14/01: 14:30 - Ouahlim (Contrôle) ⏳ En attente
├── Mer 15/01: 15:00 - Kaydi (Blanchiment) ✅ Confirmé
├── Jeu 16/01: 11:30 - Azaouaghe (Appareil) ⏳ En attente
└── Dim 19/01: 16:00 - Ouahlim (Détartrage) ⏳ En attente
```

### 📝 Structure Rendez-vous

```xml
<appointment id="rdv_XXX">
  <patientId>user_XXX</patientId>
  <medecinId>user_XXX</medecinId>
  <secretaireId>user_XXX</secretaireId>
  <date>YYYY-MM-DD</date>
  <heure>HH:MM</heure>
  <duree>30</duree>
  <status>confirme|en_attente|annule|termine</status>
  <motif>Raison de la consultation</motif>
  <notes>Notes du médecin ou secrétaire</notes>
  <dateCreation>YYYY-MM-DDTHH:MM:SS</dateCreation>
  <dateModification>YYYY-MM-DDTHH:MM:SS</dateModification>
</appointment>
```

### ✅ Contraintes XSD (appointments.xsd)

| Champ | Type | Contraintes |
|-------|------|-------------|
| `id` | ID | Unique, requis |
| `patientId` | IDREF | Référence vers user (role=patient) |
| `medecinId` | IDREF | Référence vers user (role=medecin) |
| `secretaireId` | IDREF | Référence vers user (role=secretaire) |
| `date` | Date | Format YYYY-MM-DD |
| `heure` | String | Format HH:MM (08:00-18:00) |
| `duree` | Integer | Min: 15, Max: 180 minutes |
| `status` | Enum | confirme, en_attente, annule, termine |
| `motif` | String | 1-500 caractères (optionnel) |
| `notes` | String | Optionnel |
| `dateCreation` | DateTime | Requis |
| `dateModification` | DateTime | Optionnel |

---

## 🔍 Exemples de Requêtes XPath

### Utilisateurs

```xpath
<!-- Tous les patients -->
//user[role='patient']

<!-- Médecin dentiste -->
//user[role='medecin' and specialite='Dentiste']

<!-- Utilisateurs actifs -->
//user[actif='true']

<!-- Email de l'admin -->
//user[role='admin']/email/text()
```

### Rendez-vous

```xpath
<!-- RDV confirmés -->
//appointment[status='confirme']

<!-- RDV de cette semaine -->
//appointment[date >= '2026-01-13' and date <= '2026-01-19']

<!-- RDV du patient Ouahlim -->
//appointment[patientId='user_004']

<!-- RDV terminés -->
//appointment[status='termine']

<!-- Durée totale des RDV confirmés -->
sum(//appointment[status='confirme']/duree)
```

---

## ✅ Validation XSD

### Valider users.xml

```javascript
const fs = require('fs');
const libxmljs = require('libxmljs2');

const xsd = fs.readFileSync('./xsd/users.xsd', 'utf8');
const xml = fs.readFileSync('./xml/users.xml', 'utf8');

const xsdDoc = libxmljs.parseXml(xsd);
const xmlDoc = libxmljs.parseXml(xml);

if (xmlDoc.validate(xsdDoc)) {
  console.log('✅ users.xml est valide');
} else {
  console.log('❌ Erreurs:', xmlDoc.validationErrors);
}
```

### Valider appointments.xml

```javascript
const xsd = fs.readFileSync('./xsd/appointments.xsd', 'utf8');
const xml = fs.readFileSync('./xml/appointments.xml', 'utf8');

const xsdDoc = libxmljs.parseXml(xsd);
const xmlDoc = libxmljs.parseXml(xml);

if (xmlDoc.validate(xsdDoc)) {
  console.log('✅ appointments.xml est valide');
} else {
  console.log('❌ Erreurs:', xmlDoc.validationErrors);
}
```

---

## 📈 Statistiques

### Utilisateurs
- **Total**: 6 utilisateurs
- **Administrateurs**: 1
- **Médecins**: 1 (Dentiste)
- **Secrétaires**: 1
- **Patients**: 3

### Rendez-vous
- **Total**: 10 rendez-vous
- **Durée moyenne**: 39 minutes
- **Durée totale**: 390 minutes (6h30)
- **Taux de confirmation**: 40%
- **Taux d'annulation**: 10%
- **Taux de complétion**: 40%

### Répartition par Patient
- **Ahmed Ouahlim**: 4 RDV (détartrage, couronne, contrôle, détartrage)
- **Salma Kaydi**: 3 RDV (carie, urgence, blanchiment)
- **Youssef Azaouaghe**: 3 RDV (contrôle annulé, extraction, appareil)

---

## 🎯 Cas d'Usage

### 1. Ajouter un Nouveau Patient

```xml
<user id="user_007">
  <nom>Idrissi</nom>
  <prenom>Amina</prenom>
  <email>amina.idrissi@gmail.com</email>
  <password>$2b$10$hash...</password>
  <role>patient</role>
  <genre>femme</genre>
  <dateNaissance>1995-06-12</dateNaissance>
  <adresse>34 Rue Moulay Youssef, Fès</adresse>
  <telephone>0667890123</telephone>
</user>
```

### 2. Créer un Rendez-vous

```xml
<appointment id="rdv_011">
  <patientId>user_007</patientId>
  <medecinId>user_002</medecinId>
  <secretaireId>user_003</secretaireId>
  <date>2026-01-20</date>
  <heure>10:00</heure>
  <duree>30</duree>
  <status>en_attente</status>
  <motif>Première consultation</motif>
  <dateCreation>2026-01-12T14:30:00</dateCreation>
</appointment>
```

### 3. Confirmer un Rendez-vous

```xml
<!-- Changer le status -->
<status>confirme</status>
<!-- Ajouter dateModification -->
<dateModification>2026-01-12T15:00:00</dateModification>
```

### 4. Annuler un Rendez-vous

```xml
<status>annule</status>
<notes>Annulé par le patient - raison familiale</notes>
<dateModification>2026-01-12T16:30:00</dateModification>
```

---

## 🔒 Sécurité

### Mots de passe
- Tous les mots de passe sont **hachés avec bcrypt**
- **Jamais stockés en clair**
- Hash généré avec : `bcrypt.hash(password, 10)`

### Références IDREF
- Les `patientId`, `medecinId`, `secretaireId` doivent **référencer des IDs existants**
- Validation automatique par le schéma XSD

### Unicité
- **ID utilisateur** : unique dans users.xml
- **Email** : unique dans users.xml
- **ID rendez-vous** : unique dans appointments.xml

---

## 📚 Ressources

- [XML Schema (XSD) Tutorial](https://www.w3schools.com/xml/schema_intro.asp)
- [XPath Tutorial](https://www.w3schools.com/xml/xpath_intro.asp)
- [XSLT Tutorial](https://www.w3schools.com/xml/xsl_intro.asp)
- [libxmljs2 Documentation](https://github.com/marudor/libxmljs2)

---

**Dernière mise à jour**: 12 janvier 2026  
**Version**: 1.0.0
