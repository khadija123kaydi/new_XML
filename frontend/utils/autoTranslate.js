/**
 * ============================================
 * UTILITAIRE - AUTO-TRADUCTION CLIENT
 * ============================================
 * 
 * Fonctions helper pour traduire automatiquement
 */

/**
 * Traduit un rendez-vous complet
 */
export async function translateAppointment(appointment, targetLang) {
  if (!appointment || targetLang === 'fr') return appointment;
  
  const translated = { ...appointment };
  
  try {
    const response = await fetch('http://localhost:5000/api/translate/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        texts: [
          appointment.motif || '',
          appointment.notes || ''
        ].filter(t => t),
        targetLang
      })
    });
    
    const data = await response.json();
    
    if (data.success && data.translations) {
      translated.motif = data.translations[0] || appointment.motif;
      translated.notes = data.translations[1] || appointment.notes;
    }
  } catch (error) {
    console.error('Erreur traduction appointment:', error);
  }
  
  return translated;
}

/**
 * Traduit un utilisateur complet
 */
export async function translateUser(user, targetLang) {
  if (!user || targetLang === 'fr') return user;
  
  const translated = { ...user };
  
  try {
    const response = await fetch('http://localhost:5000/api/translate/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        texts: [user.nom || '', user.prenom || ''],
        targetLang
      })
    });
    
    const data = await response.json();
    
    if (data.success && data.translations) {
      translated.nom = data.translations[0] || user.nom;
      translated.prenom = data.translations[1] || user.prenom;
    }
  } catch (error) {
    console.error('Erreur traduction user:', error);
  }
  
  return translated;
}

/**
 * Traduit une liste de rendez-vous
 */
export async function translateAppointments(appointments, targetLang) {
  if (!appointments || !appointments.length || targetLang === 'fr') {
    return appointments;
  }
  
  return await Promise.all(
    appointments.map(apt => translateAppointment(apt, targetLang))
  );
}

export default {
  translateAppointment,
  translateUser,
  translateAppointments
};
