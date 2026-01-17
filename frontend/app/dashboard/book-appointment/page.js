/**
 * ============================================
 * BOOK APPOINTMENT PAGE - PATIENTS
 * ============================================
 * 
 * Page pour que les patients prennent rendez-vous
 * Avec vérification des disponibilités en temps réel
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import { useRouter } from 'next/navigation';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import { createAppointmentNotification } from '../../../utils/notifications';

export default function BookAppointmentPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [duration, setDuration] = useState(30);
  const [motif, setMotif] = useState('');
  const [notes, setNotes] = useState('');
  
  const [unavailableSlots, setUnavailableSlots] = useState([]);
  const [existingAppointments, setExistingAppointments] = useState([]);
  const [availableTimeSlots, setAvailableTimeSlots] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({});
  const [isBlocked, setIsBlocked] = useState(false);
  const [holidays, setHolidays] = useState([]);

  // Charger les jours fériés
  useEffect(() => {
    const stored = localStorage.getItem('cabinetHolidays');
    if (stored) {
      setHolidays(JSON.parse(stored));
    }
  }, []);

  // Vérifier si le compte est actif
  useEffect(() => {
    if (user && (user.actif === false || user.actif === 'false')) {
      setIsBlocked(true);
      setToast({
        type: 'error',
        message: '🚫 Votre compte est bloqué. Vous ne pouvez pas prendre de rendez-vous. Contactez l\'administration.'
      });
    }
  }, [user]);

  // Fonction pour vérifier si une date est un jour férié
  const isHoliday = (date) => {
    return holidays.some(h => h.date === date);
  };

  // Fetch doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await api.get('/users');
        const allUsers = response.data.data || [];
        const doctorsList = allUsers.filter(u => u.role === 'medecin');
        setDoctors(doctorsList);
        
        // Sélectionner automatiquement le premier médecin (Dr. Alami Rachid par défaut)
        if (doctorsList.length > 0) {
          // Trouver Dr. Alami Rachid ou prendre le premier
          const defaultDoctor = doctorsList.find(d => d.nom === 'Alami' || d.nom === 'Rachid') || doctorsList[0];
          setSelectedDoctor(defaultDoctor.id);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des médecins:', error);
      }
    };

    fetchDoctors();
  }, []);

  // Fetch unavailable slots and existing appointments when doctor or date changes
  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;

    const fetchAvailability = async () => {
      try {
        // Récupérer les indisponibilités du médecin
        const unavailableData = localStorage.getItem(`unavailable_${selectedDoctor}`);
        const unavailable = unavailableData ? JSON.parse(unavailableData) : [];
        
        // Filtrer les indisponibilités pour la date sélectionnée
        const dateUnavailable = unavailable.filter(slot => {
          const slotStart = new Date(slot.startDate);
          const slotEnd = new Date(slot.endDate);
          const selected = new Date(selectedDate);
          return selected >= slotStart && selected <= slotEnd;
        });
        
        setUnavailableSlots(dateUnavailable);

        // Récupérer les rendez-vous existants
        const appointmentsRes = await api.get('/appointments');
        const allAppointments = appointmentsRes.data.data || [];
        
        // Filtrer pour le médecin et la date sélectionnés
        const dateAppointments = allAppointments.filter(apt => 
          apt.medecinId === selectedDoctor && 
          apt.date === selectedDate &&
          apt.status !== 'annule'
        );
        
        setExistingAppointments(dateAppointments);
        
        // Calculer les créneaux disponibles
        calculateAvailableSlots(dateUnavailable, dateAppointments);
        
      } catch (error) {
        console.error('Erreur lors de la vérification des disponibilités:', error);
      }
    };

    fetchAvailability();
  }, [selectedDoctor, selectedDate]);

  // Calculer les créneaux horaires disponibles
  const calculateAvailableSlots = (unavailable, appointments) => {
    const slots = [];
    const startHour = 8; // 8h
    const endHour = 18; // 18h
    const interval = 30; // 30 minutes

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += interval) {
        const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Vérifier si ce créneau est disponible
        const isAvailable = checkTimeSlotAvailability(timeStr, unavailable, appointments);
        
        slots.push({
          time: timeStr,
          available: isAvailable
        });
      }
    }

    setAvailableTimeSlots(slots);
  };

  // Vérifier si un créneau horaire est disponible
  const checkTimeSlotAvailability = (timeStr, unavailable, appointments) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const slotTime = hours * 60 + minutes; // En minutes depuis minuit

    // Vérifier les indisponibilités du médecin
    for (const slot of unavailable) {
      const [startHours, startMinutes] = slot.startTime.split(':').map(Number);
      const [endHours, endMinutes] = slot.endTime.split(':').map(Number);
      const startTime = startHours * 60 + startMinutes;
      const endTime = endHours * 60 + endMinutes;

      if (slotTime >= startTime && slotTime < endTime) {
        return false; // Indisponible
      }
    }

    // Vérifier les rendez-vous existants
    for (const apt of appointments) {
      const [aptHours, aptMinutes] = apt.heure.split(':').map(Number);
      const aptStartTime = aptHours * 60 + aptMinutes;
      const aptEndTime = aptStartTime + parseInt(apt.duree);

      if (slotTime >= aptStartTime && slotTime < aptEndTime) {
        return false; // Déjà réservé
      }
    }

    return true; // Disponible
  };

  // Vérifier si l'heure sélectionnée est disponible
  const isSelectedTimeAvailable = () => {
    if (!selectedTime) return true;
    
    const slot = availableTimeSlots.find(s => s.time === selectedTime);
    return slot ? slot.available : false;
  };

  // Gérer la soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Vérifier si le compte est bloqué
    if (user?.actif === false || user?.actif === 'false') {
      setToast({
        type: 'error',
        message: '🚫 Votre compte est bloqué. Contactez l\'administration pour plus d\'informations.'
      });
      return;
    }
    
    // Validation
    const newErrors = {};
    
    if (!selectedDoctor) newErrors.doctor = 'Veuillez sélectionner un médecin';
    if (!selectedDate) newErrors.date = 'Veuillez sélectionner une date';
    if (!selectedTime) newErrors.time = 'Veuillez sélectionner une heure';
    if (!motif.trim()) newErrors.motif = 'Veuillez indiquer le motif';
    
    // Vérifier que la date n'est pas dans le passé
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDateObj = new Date(selectedDate);
    selectedDateObj.setHours(0, 0, 0, 0);
    
    if (selectedDateObj < today) {
      newErrors.date = '❌ Vous ne pouvez pas prendre un rendez-vous dans le passé';
    }

    // Vérifier si la date est un jour férié
    if (isHoliday(selectedDate)) {
      newErrors.date = '🚫 Le cabinet est fermé ce jour (jour férié). Veuillez choisir une autre date.';
    }
    
    // Vérifier si l'heure est disponible
    if (selectedTime && !isSelectedTimeAvailable()) {
      newErrors.time = '❌ Ce créneau horaire n\'est pas disponible. Veuillez en choisir un autre.';
    }
    
    // Vérifier que la date/heure complète n'est pas dans le passé
    if (selectedTime) {
    const selectedDateTime = new Date(`${selectedDate}T${selectedTime}`);
      const now = new Date();
      if (selectedDateTime < now) {
        newErrors.time = '❌ L\'heure sélectionnée est déjà passée';
      }
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Vérifier les conflits de créneaux avec la durée
    if (selectedTime && duration) {
      const [hours, minutes] = selectedTime.split(':').map(Number);
      const startTime = hours * 60 + minutes;
      const endTime = startTime + parseInt(duration);
      
      for (const apt of existingAppointments) {
        const [aptH, aptM] = apt.heure.split(':').map(Number);
        const aptStart = aptH * 60 + aptM;
        const aptEnd = aptStart + parseInt(apt.duree);
        
        if ((startTime >= aptStart && startTime < aptEnd) || 
            (endTime > aptStart && endTime <= aptEnd) ||
            (startTime <= aptStart && endTime >= aptEnd)) {
          const maxDuration = aptStart - startTime;
          if (maxDuration > 0) {
            newErrors.duration = `❌ Conflit de créneau! Un rendez-vous existe à ${apt.heure}. Durée maximale: ${maxDuration} min.`;
          } else {
            newErrors.duration = `❌ Ce créneau est occupé par un rendez-vous à ${apt.heure} (${apt.duree} min)`;
          }
          setErrors(newErrors);
          return;
        }
      }
    }
    
    setLoading(true);
    
    try {
      // Créer le rendez-vous
      const appointmentData = {
        patientId: user.id,
        medecinId: selectedDoctor,
        date: selectedDate,
        heure: selectedTime,
        duree: duration,
        motif: motif.trim(),
        notes: notes.trim(),
        status: 'en_attente'
      };
      
      const response = await api.post('/appointments', appointmentData);
      
      if (response.data.success) {
        // Créer une notification pour le médecin
        createAppointmentNotification(
          selectedDoctor,
          {
            id: user.id,
            nom: user.nom,
            prenom: user.prenom,
            avatar: user.avatar
          },
          {
            id: response.data.data?.id || Date.now(),
            date: selectedDate,
            heure: selectedTime,
            duree: duration,
            motif: motif
          },
          'created'
        );
        
        setToast({ 
          type: 'success', 
          message: '✅ Rendez-vous créé avec succès! Redirection vers vos rendez-vous...' 
        });
        
        // Rediriger vers Mes RDV après 1.5 secondes
        setTimeout(() => {
          router.push('/dashboard/appointments');
        }, 1500);
      }
      
    } catch (error) {
      console.error('Erreur lors de la création du rendez-vous:', error);
      setToast({ 
        type: 'error', 
        message: error.response?.data?.message || 'Erreur lors de la création du rendez-vous' 
      });
    } finally {
      setLoading(false);
    }
  };

  // Afficher les toasts
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header
        title={t('booking.title')}
        subtitle={t('booking.subtitle')}
      />

      <div className="container mx-auto p-6 max-w-4xl">
        {/* Message de blocage si compte inactif */}
        {(user?.actif === false || user?.actif === 'false') && (
          <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6 mb-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="text-5xl">🚫</div>
              <div>
                <h3 className="text-xl font-bold text-red-800 mb-2">
                  {t('booking.accountBlocked')}
                </h3>
                <p className="text-red-700">
                  {t('booking.accountBlockedMessage')}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className={`bg-white rounded-2xl shadow-xl border border-gray-200 p-8 ${(user?.actif === false || user?.actif === 'false') ? 'opacity-50 pointer-events-none' : ''}`}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Sélection du médecin */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {t('booking.selectDoctor')} *
              </label>
              <select
                value={selectedDoctor || ''}
                onChange={(e) => setSelectedDoctor(e.target.value)}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 transition-all ${
                  errors.doctor ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-200'
                }`}
              >
                {doctors.map(doctor => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.prenom} {doctor.nom} - Dentiste
                  </option>
                ))}
              </select>
              {errors.doctor && <p className="mt-1 text-sm text-red-600">{errors.doctor}</p>}
            </div>

            {/* Sélection de la date */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {t('booking.selectDate')} *
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  const date = new Date(e.target.value);
                  const dayOfWeek = date.getDay();
                  // Bloquer samedi (6) et dimanche (0)
                  if (dayOfWeek === 0 || dayOfWeek === 6) {
                    alert('Le cabinet est fermé les samedis et dimanches. Veuillez choisir un autre jour.');
                    return;
                  }
                  setSelectedDate(e.target.value);
                  setSelectedTime(''); // Reset time when date changes
                }}
                min={new Date().toISOString().split('T')[0]}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 transition-all ${
                  errors.date ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-200'
                }`}
              />
              {selectedDate && (() => {
                const date = new Date(selectedDate);
                return date.getDay() === 0 || date.getDay() === 6;
              })() && (
                <div className="mt-2 bg-red-50 border-2 border-red-300 rounded-lg p-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm font-semibold text-red-800">
                    {t('booking.weekendClosed')}
                  </span>
                </div>
              )}
              {selectedDate && isHoliday(selectedDate) && (
                <div className="mt-2 bg-red-50 border-2 border-red-300 rounded-lg p-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm font-semibold text-red-800">
                    🚫 Cabinet fermé (jour férié) - {holidays.find(h => h.date === selectedDate)?.description}
                  </span>
                </div>
              )}
              {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date}</p>}
            </div>

            {/* Affichage des créneaux disponibles */}
            {selectedDate && availableTimeSlots.length > 0 && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  {t('booking.selectTime')} *
                </label>
                <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                  {availableTimeSlots.map(slot => (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => slot.available && setSelectedTime(slot.time)}
                      disabled={!slot.available}
                      className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                        selectedTime === slot.time
                          ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                          : slot.available
                          ? 'bg-green-50 text-green-700 border-2 border-green-200 hover:bg-green-100'
                          : 'bg-red-50 text-red-400 border-2 border-red-200 cursor-not-allowed opacity-50'
                      }`}
                    >
                      {slot.time}
                      {!slot.available && <span className="block text-xs">❌</span>}
                    </button>
                  ))}
                </div>
                {errors.time && <p className="mt-2 text-sm text-red-600">{errors.time}</p>}
                
                {/* Légende */}
                <div className="mt-4 flex gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-50 border-2 border-green-200 rounded"></div>
                    <span className="text-gray-600">{t('booking.available')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-50 border-2 border-red-200 rounded"></div>
                    <span className="text-gray-600">{t('booking.unavailable')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-600 rounded"></div>
                    <span className="text-gray-600">{t('booking.selected')}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Motif */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {t('booking.selectMotif')} *
              </label>
              <select
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 transition-all ${
                  errors.motif ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-200'
                }`}
              >
                <option value="">{t('booking.selectMotifPlaceholder')}</option>
                <option value="Consultation générale">{t('motifs.consultation')}</option>
                <option value="Détartrage et nettoyage">{t('motifs.cleaning')}</option>
                <option value="Urgence dentaire">{t('motifs.emergency')}</option>
                <option value="Pose de couronne">{t('motifs.crown')}</option>
                <option value="Extraction dentaire">{t('motifs.extraction')}</option>
                <option value="Traitement de canal">{t('motifs.rootCanal')}</option>
                <option value="Blanchiment dentaire">{t('motifs.whitening')}</option>
                <option value="Orthodontie">{t('motifs.orthodontics')}</option>
                <option value="Implant dentaire">{t('motifs.implant')}</option>
                <option value="Contrôle post-opératoire">{t('motifs.postOp')}</option>
                <option value="Autre">{t('motifs.other')}</option>
              </select>
              {errors.motif && <p className="mt-1 text-sm text-red-600">{errors.motif}</p>}
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {t('booking.additionalNotes')}
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder={t('booking.notesPlaceholder')}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200 transition-all"
              />
            </div>

            {/* Boutons */}
            <div className="flex gap-4 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
              >
                {t('booking.cancelButton')}
              </button>
              <button
                type="submit"
                disabled={loading || !isSelectedTimeAvailable()}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? t('actions.creating') : t('booking.confirmButton')}
              </button>
            </div>
          </form>
        </div>

        {/* Informations */}
        <div className="mt-6 bg-blue-50 border-l-4 border-blue-600 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">ℹ️ {t('booking.importantInfo')}</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• {t('booking.info1')}</li>
            <li>• {t('booking.info2')}</li>
            <li>• {t('booking.info3')}</li>
            <li>• {t('booking.info4')}</li>
          </ul>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl text-white font-semibold animate-slideInRight z-50 ${
            toast.type === 'success' ? 'bg-gradient-to-r from-green-600 to-green-500' : 'bg-gradient-to-r from-red-600 to-red-500'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
