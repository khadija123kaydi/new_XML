# 📄 Système XSLT - Résumé complet

## ✅ Ce qui a été créé

### 1. **Templates XSLT**

#### `src/data/xslt/appointments-list.xslt` (280+ lignes)
Template pour liste professionnelle des rendez-vous.

**Caractéristiques:**
- ✅ HTML5 complet avec DOCTYPE
- ✅ CSS moderne intégré (Grid layout, Flexbox)
- ✅ Tableau responsive avec 6 colonnes
- ✅ Tri automatique par date croissante
- ✅ Badges colorés par statut:
  - Confirmé: Vert (#d1fae5)
  - En attente: Orange (#fef3c7)
  - Annulé: Rouge (#fee2e2)
  - Terminé: Gris (#e5e7eb)
- ✅ Statistiques en header (total, confirmés, en attente, annulés)
- ✅ Footer avec date de génération
- ✅ Print-friendly (styles @media print)
- ✅ Design moderne avec dégradés et ombres

**Colonnes du tableau:**
1. Date et Heure
2. Patient
3. Médecin
4. Motif
5. Durée
6. Statut

---

#### `src/data/xslt/appointments-calendar.xslt` (400+ lignes)
Template pour vue calendrier moderne.

**Caractéristiques:**
- ✅ Groupement automatique par jour (XSLT key)
- ✅ Cards modernes avec box-shadow et border-radius
- ✅ Grid responsive (1 col mobile, 2-3 cols desktop)
- ✅ Header par jour avec nombre de RDV
- ✅ Icons emoji partout (📅 🕐 👤 👨‍⚕️ ⏱️ 💬)
- ✅ Badges de statut colorés
- ✅ Heure en gros et visible
- ✅ Motif dans une box jaune spéciale
- ✅ Effets hover sophistiqués
- ✅ Bordure colorée selon statut
- ✅ Design "wow" avec dégradés

**Structure par jour:**
```
📆 Date
   📋 X rendez-vous
   
   [Card 1] 🕐 10:00
            👤 Patient
            👨‍⚕️ Médecin
            ⏱️ Durée
            💬 Motif
            Badge Statut
   
   [Card 2] ...
```

---

### 2. **Classe XSLTTransformer** (Singleton)

#### `src/utils/xsltTransformer.js` (350+ lignes)

**Méthodes principales:**

**1. transform(xmlPath, xsltPath)**
```javascript
const html = await transformer.transform(
  './data/xml/appointments.xml',
  './data/xslt/appointments-list.xslt'
);
```
- Lit les fichiers XML et XSLT
- Applique la transformation
- Retourne HTML en string

**2. transformFromString(xmlString, xsltPath)**
```javascript
const html = await transformer.transformFromString(
  xmlData,
  './template.xslt'
);
```
- XML en string (utile pour données filtrées)
- Même transformation
- Retourne HTML

**3. transformToPDF(xmlPath, xsltPath, outputPath)**
```javascript
const pdfPath = await transformer.transformToPDF(
  './data.xml',
  './template.xslt',
  './output.pdf'
);
```
- Transform XML → HTML → PDF
- Utilise Puppeteer
- Sauvegarde dans un fichier
- Retourne le chemin

**4. transformToBuffer(xmlPath, xsltPath)**
```javascript
const pdfBuffer = await transformer.transformToBuffer(
  './data.xml',
  './template.xslt'
);
```
- Retourne PDF en Buffer
- Pour téléchargement direct
- Pas de fichier temporaire

**5. transformStringToBuffer(xmlString, xsltPath)**
```javascript
const pdfBuffer = await transformer.transformStringToBuffer(
  xmlData,
  './template.xslt'
);
```
- XML string → HTML → PDF Buffer
- Pour données filtrées

**Technologies utilisées:**
- `xmldom` - Parsing XML/XSLT
- `xslt-processor` - Transformation XSLT
- `puppeteer` - HTML → PDF
- Pattern Singleton

**Gestion d'erreurs:**
- ✅ Vérification existence fichiers
- ✅ Validation parsing XML/XSLT
- ✅ Fermeture automatique de Puppeteer
- ✅ Logs colorés détaillés
- ✅ Try/catch partout

---

### 3. **Routes XSLT**

#### `src/routes/xslt.js` (350+ lignes)

**Routes disponibles:**

**1. GET /api/xslt/appointments/html**
```bash
curl http://localhost:5000/api/xslt/appointments/html
```
- Transforme tous les RDV en liste HTML
- Content-Type: text/html
- Affichable directement dans navigateur

**2. GET /api/xslt/appointments/calendar**
```bash
curl http://localhost:5000/api/xslt/appointments/calendar
```
- Transforme en calendrier HTML
- Vue groupée par jour
- Design moderne

**3. GET /api/xslt/appointments/pdf?type=list**
```bash
curl http://localhost:5000/api/xslt/appointments/pdf?type=list -o liste.pdf
curl http://localhost:5000/api/xslt/appointments/pdf?type=calendar -o calendrier.pdf
```
- Génère PDF de tous les RDV
- Query param `type`: 'list' (défaut) ou 'calendar'
- Téléchargement automatique
- Content-Disposition: attachment

**4. POST /api/xslt/appointments/custom**
```bash
curl -X POST http://localhost:5000/api/xslt/appointments/custom \
  -H "Content-Type: application/json" \
  -d '{
    "appointmentIds": ["rdv-1", "rdv-2", "rdv-3"],
    "type": "list"
  }'
```
- Filtre les RDV sélectionnés
- Transforme seulement ceux-là
- Retourne HTML
- Body: `{ appointmentIds: [...], type: 'list'|'calendar' }`

**5. GET /api/xslt/appointments/:id/pdf**
```bash
curl http://localhost:5000/api/xslt/appointments/rdv-123/pdf -o rdv.pdf
```
- PDF pour un seul RDV
- Utile pour confirmation
- 404 si RDV non trouvé

**6. POST /api/xslt/appointments/custom/pdf**
```bash
curl -X POST http://localhost:5000/api/xslt/appointments/custom/pdf \
  -H "Content-Type: application/json" \
  -d '{
    "appointmentIds": ["rdv-1", "rdv-2"],
    "type": "calendar"
  }' -o selection.pdf
```
- PDF pour RDV sélectionnés
- Combine filtrage + PDF
- Body: `{ appointmentIds: [...], type: 'list'|'calendar' }`

---

### 4. **Dépendances ajoutées**

#### package.json
```json
{
  "dependencies": {
    "puppeteer": "^21.6.1",
    "xslt-processor": "^1.1.0"
  }
}
```

**Installation:**
```bash
cd backend
npm install puppeteer xslt-processor
```

**Note:** Puppeteer télécharge automatiquement Chromium (~300MB)

---

## 🚀 Utilisation

### 1. Installation
```bash
cd backend
npm install
```

### 2. Tester les transformations

**HTML Liste:**
```bash
# Dans le navigateur
http://localhost:5000/api/xslt/appointments/html
```

**HTML Calendrier:**
```bash
http://localhost:5000/api/xslt/appointments/calendar
```

**PDF Liste:**
```bash
curl http://localhost:5000/api/xslt/appointments/pdf -o liste.pdf
```

**PDF Calendrier:**
```bash
curl http://localhost:5000/api/xslt/appointments/pdf?type=calendar -o calendrier.pdf
```

---

### 3. Cas d'usage

#### Générer un rapport mensuel
```javascript
// Frontend
const response = await fetch('http://localhost:5000/api/xslt/appointments/pdf?type=list');
const blob = await response.blob();
const url = window.URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'rapport-mensuel.pdf';
a.click();
```

#### Confirmation de RDV par email
```javascript
// Backend - Dans un service email
const pdfBuffer = await XSLTTransformer.getInstance().transformToBuffer(
  appointmentsXmlPath,
  listXsltPath
);

// Attacher le PDF à l'email
await sendEmail({
  to: patientEmail,
  subject: 'Confirmation de rendez-vous',
  attachments: [{
    filename: 'confirmation.pdf',
    content: pdfBuffer
  }]
});
```

#### Export sélectif pour impression
```javascript
// Sélectionner des RDV dans l'interface
const selectedIds = ['rdv-1', 'rdv-5', 'rdv-8'];

// Générer PDF uniquement pour ces RDV
const response = await fetch('http://localhost:5000/api/xslt/appointments/custom/pdf', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    appointmentIds: selectedIds,
    type: 'calendar'
  })
});

const blob = await response.blob();
// ... télécharger
```

---

## 🎨 Design & Style

### Liste HTML
- **Couleurs:** Dégradé violet/bleu (#667eea → #764ba2)
- **Police:** System fonts (Apple, Segoe UI, Roboto)
- **Layout:** Grid responsive
- **Effets:** Hover avec scale et shadow
- **Print:** Optimisé pour impression

### Calendrier HTML
- **Couleurs:** Même palette + couleurs vives par statut
- **Cards:** Box-shadow, border-radius 16px
- **Grid:** 1 col mobile, 2-3 cols desktop
- **Animations:** Transform + transitions
- **Icons:** Emoji pour une touche moderne

---

## 📊 Exemples de sortie

### Statistiques (Liste)
```
┌─────────────────────┐
│  Total RDV     10   │
│  Confirmés      6   │
│  En attente     3   │
│  Annulés        1   │
└─────────────────────┘
```

### Calendrier (Groupement)
```
📆 2026-01-20
   📋 3 rendez-vous
   
   ┌──────────────────┐
   │ 🕐 10:00         │
   │ 👤 Patient-001   │
   │ 👨‍⚕️ Médecin-A    │
   │ ⏱️ 30 min        │
   │ ✓ Confirmé       │
   └──────────────────┘
   
   ┌──────────────────┐
   │ 🕐 14:00         │
   │ ...              │
   └──────────────────┘
```

---

## ⚙️ Configuration

### Options PDF (Puppeteer)
```javascript
{
  format: 'A4',
  printBackground: true,
  margin: {
    top: '20px',
    right: '20px',
    bottom: '20px',
    left: '20px'
  }
}
```

### Personnalisation

**Changer les couleurs:**
Éditer les templates XSLT, section `<style>`

**Ajouter des champs:**
Modifier le template XSLT, ajouter dans `<tbody>` :
```xml
<td>
  <xsl:value-of select="nouveauChamp"/>
</td>
```

**Changer le format PDF:**
Dans `xsltTransformer.js`, méthode `transformToPDF`:
```javascript
await page.pdf({
  format: 'Letter', // ou 'Legal', 'A3', etc.
  landscape: true,  // Mode paysage
  ...
});
```

---

## 🔒 Sécurité

### À implémenter en production:

**1. Authentification**
```javascript
router.get('/appointments/pdf', authMiddleware, authorize(['admin', 'secretaire']), ...);
```

**2. Limite de taille**
```javascript
// Limiter le nombre de RDV dans custom
if (appointmentIds.length > 100) {
  return res.status(400).json({
    message: 'Maximum 100 rendez-vous par PDF'
  });
}
```

**3. Rate limiting**
```javascript
const rateLimit = require('express-rate-limit');

const pdfLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10 // 10 PDFs max par IP
});

router.get('/appointments/pdf', pdfLimiter, ...);
```

**4. Timeout Puppeteer**
```javascript
await page.setContent(html, {
  waitUntil: 'networkidle0',
  timeout: 30000 // 30 secondes max
});
```

---

## 🐛 Résolution de problèmes

### Puppeteer ne se lance pas

**Windows:**
```bash
# Installer les dépendances
npm install puppeteer --save
```

**Linux:**
```bash
# Installer les dépendances Chrome
sudo apt-get install -y \
  libnss3 \
  libatk1.0-0 \
  libatk-bridge2.0-0 \
  libcups2 \
  libdrm2 \
  libxkbcommon0 \
  libxcomposite1 \
  libxdamage1 \
  libxfixes3 \
  libxrandr2 \
  libgbm1 \
  libasound2
```

### Erreur "Failed to launch chrome"

Utiliser le mode sandbox:
```javascript
browser = await puppeteer.launch({
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage'
  ]
});
```

### PDF vide ou incomplet

Augmenter le timeout:
```javascript
await page.setContent(html, {
  waitUntil: 'networkidle0',
  timeout: 60000 // 1 minute
});
```

---

## 📈 Performance

### Optimisations

**1. Réutiliser l'instance Puppeteer**
```javascript
// Garder le browser ouvert
let browserInstance = null;

async function getBrowser() {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch(...);
  }
  return browserInstance;
}
```

**2. Cache des templates**
```javascript
const templateCache = new Map();

function loadTemplate(path) {
  if (templateCache.has(path)) {
    return templateCache.get(path);
  }
  const content = fs.readFileSync(path, 'utf8');
  templateCache.set(path, content);
  return content;
}
```

**3. Queue de génération**
```javascript
const Queue = require('bull');
const pdfQueue = new Queue('pdf-generation');

pdfQueue.process(async (job) => {
  const { xmlPath, xsltPath, userId } = job.data;
  const pdf = await transformer.transformToBuffer(xmlPath, xsltPath);
  // Notifier l'utilisateur
  return pdf;
});
```

---

## 🔜 Améliorations futures

- [ ] Templates personnalisables (upload XSLT custom)
- [ ] Watermark sur les PDFs
- [ ] Signature numérique des PDFs
- [ ] Export Excel/CSV
- [ ] Génération asynchrone avec notifications
- [ ] Preview HTML avant génération PDF
- [ ] Multi-langue dans les templates
- [ ] QR code sur chaque RDV (pour check-in)
- [ ] Graphiques et statistiques visuelles
- [ ] Templates pour autres entités (users, stats, etc.)

---

**Version:** 1.0.0  
**Date:** 2026-01-12  
**Statut:** ✅ Fonctionnel  
**Technologies:** XSLT 1.0, Puppeteer, xmldom
