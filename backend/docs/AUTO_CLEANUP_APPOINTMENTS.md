# 🧹 Système de Nettoyage Automatique des Rendez-vous

## 📋 Vue d'ensemble

Le système implémente une règle de gestion automatique qui annule les rendez-vous dépassés et non validés, garantissant l'intégrité des données dans l'historique médical.

## ⚙️ Règle de Gestion

### Logique d'Annulation Automatique

Un rendez-vous est automatiquement annulé si **TOUTES** ces conditions sont remplies :

1. ⏰ **Heure de fin dépassée** : L'heure actuelle > (heure de fin du RDV + 30 minutes de grâce)
2. ❌ **Statut non validé** : Le statut n'est PAS `termine`
3. ❌ **Statut non annulé** : Le statut n'est PAS déjà `annule`

### Période de Grâce

- **Durée** : 30 minutes après la fin prévue du rendez-vous
- **Objectif** : Laisser le temps au médecin de valider le RDV après la consultation

### Calcul de l'Heure de Fin

```javascript
Heure de fin = Heure de début + Durée du RDV + 30 minutes de grâce

Exemple :
- RDV à 14:00 pour 45 minutes
- Fin prévue : 14:45
- Fin avec grâce : 15:15
- Annulation auto si non validé après 15:15
```

## 🔄 Déclenchement Automatique

### Lors de la Consultation du Planning

La vérification s'exécute **automatiquement** à chaque appel de :

```
GET /api/appointments
```

**Processus** :
1. Lecture du fichier XML
2. Vérification de tous les RDV
3. Annulation des RDV dépassés
4. Sauvegarde automatique dans le XML
5. Retour des données mises à jour

**Avantages** :
- ✅ Transparent pour l'utilisateur
- ✅ Données toujours à jour
- ✅ Aucune action manuelle requise

## 🧹 Nettoyage Manuel

### Route Dédiée

Pour un nettoyage manuel (admin/médecin) :

```
POST /api/appointments/cleanup
```

**Réponse** :

```json
{
  "success": true,
  "message": "3 rendez-vous annulé(s) automatiquement",
  "data": {
    "cancelled": 3,
    "totalAppointments": 45,
    "statusBefore": {
      "confirme": 10,
      "en_attente": 8,
      "termine": 25,
      "annule": 2
    },
    "statusAfter": {
      "confirme": 7,
      "en_attente": 8,
      "termine": 25,
      "annule": 5
    },
    "details": [
      {
        "id": "rdv-123456-789",
        "date": "2026-01-10",
        "heure": "14:00",
        "patientId": "user_004",
        "previousStatus": "confirme",
        "newStatus": "annule"
      }
    ]
  }
}
```

## 📝 Traçabilité

### Logs Backend

Chaque annulation automatique génère des logs détaillés :

```bash
⏰ Auto-annulation: RDV rdv-123456-789 dépassé (2026-01-10 14:00)
✅ 3 rendez-vous annulé(s) automatiquement
💾 Fichier XML mis à jour avec 3 annulation(s) automatique(s)
```

### Notes dans le Rendez-vous

Un message est ajouté automatiquement dans les notes :

```
[Système] Annulé automatiquement - Créneau dépassé sans validation
```

## 🎯 Cas d'Usage

### Scénario 1 : RDV Oublié

```
RDV : 10/01/2026 à 14:00 (30 min)
Statut : confirme
Heure actuelle : 10/01/2026 à 15:00

Résultat : ✅ Annulé automatiquement
Raison : Dépassé de 30 min (14:00 + 30 min + 30 min grâce = 15:00)
```

### Scénario 2 : RDV Validé à Temps

```
RDV : 10/01/2026 à 14:00 (30 min)
Statut : termine (validé par le médecin à 14:35)
Heure actuelle : 10/01/2026 à 16:00

Résultat : ❌ Pas d'annulation
Raison : Déjà marqué comme terminé
```

### Scénario 3 : RDV Encore dans la Période de Grâce

```
RDV : 10/01/2026 à 14:00 (30 min)
Statut : confirme
Heure actuelle : 10/01/2026 à 14:55

Résultat : ❌ Pas d'annulation
Raison : Encore dans la période de grâce (jusqu'à 15:00)
```

### Scénario 4 : RDV Futur

```
RDV : 15/01/2026 à 14:00 (30 min)
Statut : en_attente
Heure actuelle : 10/01/2026 à 16:00

Résultat : ❌ Pas d'annulation
Raison : RDV dans le futur
```

## 🔧 Configuration

### Modifier la Période de Grâce

Dans `backend/src/routes/appointments.js` :

```javascript
const GRACE_PERIOD_MINUTES = 30; // Modifier cette valeur
```

### Désactiver la Vérification Automatique

Commenter ces lignes dans la route GET :

```javascript
// const autoCheckResult = autoCheckAndCancelExpiredAppointments(appointments);
// appointments = autoCheckResult.updated;
```

## 📊 Statistiques

Le système maintient l'intégrité des données en s'assurant que :

- ✅ Seuls les RDV explicitement validés restent en historique
- ✅ Les oublis sont automatiquement gérés
- ✅ Les statistiques reflètent la réalité
- ✅ Aucune intervention manuelle n'est requise

## 🚀 Avantages

1. **Automatisation** : Aucune action manuelle requise
2. **Intégrité** : Données toujours cohérentes
3. **Traçabilité** : Logs détaillés de chaque action
4. **Flexibilité** : Période de grâce configurable
5. **Performance** : Vérification rapide et efficace
6. **Transparence** : Notes ajoutées automatiquement

## ⚠️ Points d'Attention

- La vérification s'exécute à chaque consultation du planning
- Les RDV annulés automatiquement ne peuvent pas être restaurés
- La période de grâce de 30 minutes est un compromis raisonnable
- Les logs permettent de tracer toutes les annulations automatiques

## 📞 Support

Pour toute question ou modification de la règle de gestion, contacter l'équipe de développement.

---

**Version** : 1.0  
**Date** : Janvier 2026  
**Auteur** : Équipe Cabinet Médical
