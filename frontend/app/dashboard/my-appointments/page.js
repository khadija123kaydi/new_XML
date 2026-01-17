/**
 * ============================================
 * MY APPOINTMENTS PAGE - GESTION COMPLÈTE
 * ============================================
 * 
 * Page pour gérer les rendez-vous du patient
 * Avec modification, annulation et notifications
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useTranslation } from '../../../hooks/useTranslation';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import { createAppointmentNotification } from '../../../utils/notifications';
import { downloadRecu, downloadHistorique } from '../../../utils/exportUtils';
import AutoTranslate from '../../../components/common/AutoTranslate';

export default function MyAppointmentsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { t, getDayName, getMonthName } = useTranslation();
  
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [downloadingRecu, setDownloadingRecu] = useState(null); // ID du RDV en cours de téléchargement
  
  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  
  // Edit form states
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editDuration, setEditDuration] = useState(30);
  const [editMotif, setEditMotif] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Fetch appointments
  useEffect(() => {
    fetchAppointments();
  }, [user]);

  const fetchAppointments = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const response = await api.get('/appointments');
      const allAppointments = response.data.data || [];
      
      // Filter by patient
      const myAppointments = allAppointments.filter(apt => 
        apt.patientId === user.id && 
        apt.status !== 'termine' && 
        apt.status !== 'annule'
      );
      
      // Sort by date
      myAppointments.sort((a, b) => new Date(`${a.date}T${a.heure}`) - new Date(`${b.date}T${b.heure}`));
      
      setAppointments(myAppointments);
    } catch (error) {
      console.error('Erreur chargement RDV:', error);
      setToast({ type: 'error', message: 'Erreur lors du chargement des rendez-vous' });
    } finally {
      setLoading(false);
    }
  };

  // Open edit modal
  const handleEditClick = async (appointment) => {
    setSelectedAppointment(appointment);
    setEditDate(appointment.date);
    setEditTime(appointment.heure);
    setEditDuration(parseInt(appointment.duree));
    setEditMotif(appointment.motif);
    setEditNotes(appointment.notes || '');
    setShowEditModal(true);
    
    // Load available slots for the current date
    await loadAvailableSlots(appointment.medecinId, appointment.date, appointment.id);
  };

  // Load available slots
  const loadAvailableSlots = async (medecinId, date, excludeAppointmentId = null) => {
    setIsLoadingSlots(true);
    try {
      // Get unavailable periods from localStorage
      const unavailableData = localStorage.getItem(`unavailable_${medecinId}`);
      const unavailable = unavailableData ? JSON.parse(unavailableData) : [];
      
      const dateUnavailable = unavailable.filter(slot => {
        const slotStart = new Date(slot.startDate);
        const slotEnd = new Date(slot.endDate);
        const selected = new Date(date);
        return selected >= slotStart && selected <= slotEnd;
      });
      
      // Get existing appointments
      const response = await api.get('/appointments');
      const allAppointments = response.data.data || [];
      
      const dateAppointments = allAppointments.filter(apt => 
        apt.medecinId === medecinId && 
        apt.date === date &&
        apt.status !== 'annule' &&
        apt.id !== excludeAppointmentId // Exclude current appointment being edited
      );
      
      // Calculate available slots
      const slots = calculateAvailableSlots(dateUnavailable, dateAppointments);
      setAvailableSlots(slots);
    } catch (error) {
      console.error('Erreur chargement créneaux:', error);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  // Calculate available time slots
  const calculateAvailableSlots = (unavailable, appointments) => {
    const slots = [];
    const startHour = 8;
    const endHour = 18;
    const interval = 30;

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += interval) {
        const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        const isAvailable = checkTimeSlotAvailability(timeStr, unavailable, appointments);
        
        slots.push({
          time: timeStr,
          available: isAvailable
        });
      }
    }

    return slots;
  };

  // Check if time slot is available
  const checkTimeSlotAvailability = (timeStr, unavailable, appointments) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const slotTime = hours * 60 + minutes;

    // Check unavailable periods
    for (const slot of unavailable) {
      const [startHours, startMinutes] = slot.startTime.split(':').map(Number);
      const [endHours, endMinutes] = slot.endTime.split(':').map(Number);
      const startTime = startHours * 60 + startMinutes;
      const endTime = endHours * 60 + endMinutes;

      if (slotTime >= startTime && slotTime < endTime) {
        return false;
      }
    }

    // Check existing appointments
    for (const apt of appointments) {
      const [aptHours, aptMinutes] = apt.heure.split(':').map(Number);
      const aptStartTime = aptHours * 60 + aptMinutes;
      const aptEndTime = aptStartTime + parseInt(apt.duree);

      if (slotTime >= aptStartTime && slotTime < aptEndTime) {
        return false;
      }
    }

    return true;
  };

  // Handle date change in edit modal
  const handleEditDateChange = async (newDate) => {
    setEditDate(newDate);
    setEditTime(''); // Reset time when date changes
    await loadAvailableSlots(selectedAppointment.medecinId, newDate, selectedAppointment.id);
  };

  // Submit edit
  const handleEditSubmit = async () => {
    // Vérifier si le compte est bloqué
    if (user?.actif === false || user?.actif === 'false') {
      setToast({
        type: 'error',
        message: '🚫 Votre compte est bloqué. Contactez l\'administration.'
      });
      return;
    }

    if (!editDate || !editTime || !editMotif.trim()) {
      setToast({ type: 'error', message: 'Veuillez remplir tous les champs obligatoires' });
      return;
    }

    try {
      const updatedData = {
        date: editDate,
        heure: editTime,
        duree: editDuration,
        motif: editMotif.trim(),
        notes: editNotes.trim(),
        dateModification: new Date().toISOString(),
        actorId: user.id,
        actorRole: user.role
      };

      await api.put(`/appointments/${selectedAppointment.id}`, updatedData);
      
      // Créer une notification pour le médecin
      createAppointmentNotification(
        selectedAppointment.medecinId,
        {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          avatar: user.avatar
        },
        {
          id: selectedAppointment.id,
          date: editDate,
          heure: editTime,
          duree: editDuration,
          motif: editMotif
        },
        'modified'
      );
      
      setToast({ type: 'success', message: '✅ Rendez-vous modifié avec succès! Notification envoyée au médecin.' });
      setShowEditModal(false);
      fetchAppointments();
    } catch (error) {
      console.error('Erreur modification RDV:', error);
      setToast({ type: 'error', message: error.response?.data?.message || 'Erreur lors de la modification' });
    }
  };

  // Open cancel modal
  const handleCancelClick = (appointment) => {
    setSelectedAppointment(appointment);
    setShowCancelModal(true);
  };

  // Confirm cancel
  const handleCancelConfirm = async () => {
    // Vérifier si le compte est bloqué
    if (user?.actif === false || user?.actif === 'false') {
      setToast({
        type: 'error',
        message: '🚫 Votre compte est bloqué. Contactez l\'administration.'
      });
      setShowCancelModal(false);
      return;
    }

    try {
      await api.put(`/appointments/${selectedAppointment.id}`, {
        status: 'annule',
        dateModification: new Date().toISOString(),
        actorId: user.id,
        actorRole: user.role
      });
      
      // Créer une notification pour le médecin
      createAppointmentNotification(
        selectedAppointment.medecinId,
        {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          avatar: user.avatar
        },
        {
          id: selectedAppointment.id,
          date: selectedAppointment.date,
          heure: selectedAppointment.heure,
          duree: selectedAppointment.duree,
          motif: selectedAppointment.motif
        },
        'cancelled'
      );
      
      setToast({ type: 'success', message: '✅ Rendez-vous annulé. Notification envoyée au médecin.' });
      setShowCancelModal(false);
      fetchAppointments();
    } catch (error) {
      console.error('Erreur annulation RDV:', error);
      setToast({ type: 'error', message: error.response?.data?.message || 'Erreur lors de l\'annulation' });
    }
  };

  // Télécharger le reçu d'un rendez-vous
  const handleDownloadRecu = async (appointmentId) => {
    try {
      setDownloadingRecu(appointmentId);
      await downloadRecu(appointmentId, 'pdf');
      setToast({ type: 'success', message: '✅ Reçu PDF téléchargé avec succès!' });
    } catch (error) {
      console.error('Erreur téléchargement reçu:', error);
      setToast({ type: 'error', message: `❌ ${error.message || 'Erreur lors du téléchargement du reçu'}` });
    } finally {
      setDownloadingRecu(null);
    }
  };

  // Télécharger l'historique complet
  const handleDownloadHistorique = async () => {
    try {
      await downloadHistorique(user.id, 'pdf');
      setToast({ type: 'success', message: '✅ Historique PDF téléchargé avec succès!' });
    } catch (error) {
      console.error('Erreur téléchargement historique:', error);
      setToast({ type: 'error', message: `❌ ${error.message || 'Erreur lors du téléchargement de l\'historique'}` });
    }
  };

  // Format date
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const dayName = getDayName(date.getDay(), false);
    const monthName = getMonthName(date.getMonth(), false);
    return `${dayName} ${date.getDate()} ${monthName} ${date.getFullYear()}`;
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const badges = {
      'en_attente': { label: `⏳ ${t('appointments.pending')}`, class: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
      'confirme': { label: `✅ ${t('appointments.confirmed')}`, class: 'bg-green-100 text-green-800 border-green-300' },
      'en_cours': { label: `🔄 ${t('appointments.inProgress')}`, class: 'bg-blue-100 text-blue-800 border-blue-300' }
    };
    
    const badge = badges[status] || { label: status, class: 'bg-gray-100 text-gray-800 border-gray-300' };
    return <span className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${badge.class}`}>{badge.label}</span>;
  };

  // Show toasts
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header
        title={
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <span>{t('myAppointments.title')}</span>
          </div>
        }
        subtitle={t('myAppointments.subtitle')}
      />

      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header avec bouton Export */}
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">{t('myAppointments.upcoming')}</h2>
          
          <button
            onClick={handleDownloadHistorique}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            {t('myAppointments.exportHistory')}
          </button>
        </div>

        {/* Appointments list */}
        {appointments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-16 text-center">
            <div className="relative inline-block mb-6">
              <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-3xl flex items-center justify-center">
                <svg className="w-16 h-16 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">{t('myAppointments.noAppointments')}</h3>
            <p className="text-gray-500 mb-8 text-lg">{t('myAppointments.emptyAgenda')}</p>
            <button
              onClick={() => router.push('/dashboard/book-appointment')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-2xl hover:scale-105 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              {t('appointments.bookAppointment')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {appointments.map(apt => (
              <div key={apt.id} className="bg-white rounded-2xl shadow-xl border-2 border-blue-100 p-6 hover:shadow-2xl hover:border-blue-300 transition-all duration-300">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                      {getStatusBadge(apt.status)}
                      <span className="text-xs text-gray-400 font-mono bg-gray-100 px-3 py-1 rounded-full">
                        #{apt.id.slice(-8)}
                      </span>
                    </div>
                    
                    <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <AutoTranslate text={apt.motif} />
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                      <div className="flex items-center gap-3 text-gray-700 bg-gradient-to-r from-blue-50 to-cyan-50 px-4 py-3 rounded-xl border border-blue-100">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="font-bold">{formatDate(apt.date)}</span>
                      </div>
                      
                      <div className="flex items-center gap-3 text-gray-700 bg-gradient-to-r from-blue-50 to-cyan-50 px-4 py-3 rounded-xl border border-blue-100">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="font-bold">{apt.heure}</span>
                        <span className="text-sm text-gray-500">({apt.duree} {t('common.min')})</span>
                      </div>
                    </div>
                    
                    {apt.notes && (
                      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 border-2 border-yellow-200 shadow-sm">
                        <p className="text-sm font-bold text-yellow-900 mb-2 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          {t('appointments.notes')}:
                        </p>
                        <p className="text-gray-900"><AutoTranslate text={apt.notes} /></p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-3 ml-6">
                    {/* Bouton Télécharger Reçu */}
                    <button
                      onClick={() => handleDownloadRecu(apt.id)}
                      disabled={downloadingRecu === apt.id}
                      className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {downloadingRecu === apt.id ? (
                        <>
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          {t('myAppointments.downloading')}
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          {t('myAppointments.downloadReceipt')}
                        </>
                      )}
                    </button>
                  
                    <button
                      onClick={() => handleEditClick(apt)}
                      className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      {t('myAppointments.modify')}
                    </button>
                    
                    <button
                      onClick={() => handleCancelClick(apt)}
                      className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      {t('myAppointments.cancel')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900">{t('appointments.editAppointment')}</h3>
              <p className="text-gray-600">{t('appointments.appointmentDetails')}</p>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Date */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.date')} *</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => handleEditDateChange(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>

              {/* Time slots */}
              {editDate && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">{t('appointments.time')} * {isLoadingSlots && `(${t('common.loading')})`}</label>
                  <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                    {availableSlots.map(slot => (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => slot.available && setEditTime(slot.time)}
                        disabled={!slot.available}
                        className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                          editTime === slot.time
                            ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                            : slot.available
                            ? 'bg-green-50 text-green-700 border-2 border-green-200 hover:bg-green-100'
                            : 'bg-red-50 text-red-400 border-2 border-red-200 cursor-not-allowed opacity-50'
                        }`}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Duration */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.duration')} *</label>
                <select
                  value={editDuration}
                  onChange={(e) => setEditDuration(parseInt(e.target.value))}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                >
                  <option value={30}>30 {t('common.minutes')}</option>
                  <option value={45}>45 {t('common.minutes')}</option>
                  <option value={60}>1 {t('appointments.time')}</option>
                  <option value={90}>1h30</option>
                </select>
              </div>

              {/* Motif */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.reason')} *</label>
                <input
                  type="text"
                  value={editMotif}
                  onChange={(e) => setEditMotif(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Notes</label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleEditSubmit}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">{t('appointments.cancelAppointment')} ?</h3>
              <p className="text-gray-600 mb-6 text-center">
                {t('appointments.cancelAppointment')} ? {t('appointments.appointmentCancelled')}
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
                >
                  {t('common.no')}
                </button>
                <button
                  onClick={handleCancelConfirm}
                  className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700"
                >
                  {t('common.yes')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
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
