/**
 * ============================================
 * SECRETARY MANAGE APPOINTMENTS PAGE
 * ============================================
 * 
 * Interface complète pour la secrétaire
 * Créer, modifier, annuler les RDV des patients
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import AutoTranslate from '../../../components/common/AutoTranslate';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import { createAppointmentNotification } from '../../../utils/notifications';
import { exportGlobal } from '../../../utils/exportUtils';

export default function SecretaryManagePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [toast, setToast] = useState(null);
  
  // Unavailable slots
  const [unavailableSlots, setUnavailableSlots] = useState([]);
  const [holidays, setHolidays] = useState([]);
  
  // Form data
  const [formData, setFormData] = useState({
    patientId: '',
    medecinId: '',
    date: '',
    heure: '',
    duree: 30,
    motif: '',
    notes: '',
    status: 'en_attente'
  });
  
  const [availableSlots, setAvailableSlots] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // États pour l'export et le filtrage XPath
  const [showExportModal, setShowExportModal] = useState(false);
  // Format d'export fixé à PDF uniquement
  const exportFormat = 'pdf';
  const [xpathFilters, setXpathFilters] = useState({
    status: '',
    date: '', // Une seule date au lieu de dateDebut et dateFin
    patientName: ''
  });
  const [isExporting, setIsExporting] = useState(false);

  // Fetch data
  useEffect(() => {
    fetchData();
    // Charger les jours fériés
    const stored = localStorage.getItem('cabinetHolidays');
    if (stored) {
      setHolidays(JSON.parse(stored));
    }
  }, []);


  // Fonction pour vérifier si une date est un jour férié
  const isHoliday = (date) => {
    return holidays.some(h => h.date === date);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch appointments
      const aptsRes = await api.get('/appointments');
      const allAppointments = aptsRes.data.data || [];
      
      // Fetch users
      const usersRes = await api.get('/users?_t=' + Date.now());
      const allUsers = usersRes.data.data || [];
      
      // Separate patients and doctors
      const patientsList = allUsers.filter(u => u.role === 'patient');
      const doctorsList = allUsers.filter(u => u.role === 'medecin');
      
      setPatients(patientsList);
      setDoctors(doctorsList);
      
      // Enrich appointments
      const enrichedApts = allAppointments.map(apt => {
        const patient = allUsers.find(u => u.id === apt.patientId);
        const medecin = allUsers.find(u => u.id === apt.medecinId);
        
        return {
          ...apt,
          patientNom: patient ? `${patient.prenom} ${patient.nom}` : 'Inconnu',
          patientAvatar: patient?.avatar || null,
          medecinNom: medecin ? `Dr. ${medecin.prenom} ${medecin.nom}` : 'Inconnu',
          medecinAvatar: medecin?.avatar || null
        };
      });
      
      setAppointments(enrichedApts);
      setLoading(false);
    } catch (error) {
      console.error('Erreur chargement:', error);
      setToast({ type: 'error', message: 'Erreur lors du chargement des données' });
      setLoading(false);
    }
  };

  // Load unavailable slots
  const loadUnavailableSlots = () => {
    if (!formData.medecinId) return;
    
    const saved = localStorage.getItem(`unavailable_${formData.medecinId}`);
    if (saved) {
      const allUnavailable = JSON.parse(saved);
      setUnavailableSlots(allUnavailable);
    } else {
      setUnavailableSlots([]);
    }
  };

  useEffect(() => {
    loadUnavailableSlots();
  }, [formData.medecinId]);

  // Calculate available slots when date or doctor changes
  useEffect(() => {
    if (formData.date && formData.medecinId) {
      calculateAvailableSlots();
    }
  }, [formData.date, formData.medecinId]);

  const calculateAvailableSlots = async () => {
    try {
      // Get unavailable periods
      const unavailableData = localStorage.getItem(`unavailable_${formData.medecinId}`);
      const unavailable = unavailableData ? JSON.parse(unavailableData) : [];
      
      const dateUnavailable = unavailable.filter(slot => {
        const slotStart = new Date(slot.startDate);
        const slotEnd = new Date(slot.endDate);
        const selected = new Date(formData.date);
        return selected >= slotStart && selected <= slotEnd;
      });
      
      // Get existing appointments
      const dateAppointments = appointments.filter(apt =>
        apt.medecinId === formData.medecinId &&
        apt.date === formData.date &&
        apt.status !== 'annule' &&
        apt.id !== selectedAppointment?.id
      );
      
      // Generate slots
      const slots = [];
      for (let hour = 8; hour < 18; hour++) {
        for (let minute of [0, 30]) {
          const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
          const isAvailable = checkSlotAvailability(timeStr, dateUnavailable, dateAppointments);
          slots.push({ time: timeStr, available: isAvailable });
        }
      }
      
      setAvailableSlots(slots);
    } catch (error) {
      console.error('Erreur calcul créneaux:', error);
    }
  };

  const checkSlotAvailability = (timeStr, unavailable, appointments) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const slotTime = hours * 60 + minutes;

    // Check unavailable periods
    for (const slot of unavailable) {
      const [startH, startM] = slot.startTime.split(':').map(Number);
      const [endH, endM] = slot.endTime.split(':').map(Number);
      const startTime = startH * 60 + startM;
      const endTime = endH * 60 + endM;
      if (slotTime >= startTime && slotTime < endTime) return false;
    }

    // Check existing appointments
    for (const apt of appointments) {
      const [aptH, aptM] = apt.heure.split(':').map(Number);
      const aptStartTime = aptH * 60 + aptM;
      const aptEndTime = aptStartTime + parseInt(apt.duree);
      if (slotTime >= aptStartTime && slotTime < aptEndTime) return false;
    }

    return true;
  };

  // Handle create
  const handleCreate = () => {
    setFormData({
      patientId: '',
      medecinId: doctors[0]?.id || '',
      date: '',
      heure: '',
      duree: 30,
      motif: '',
      notes: '',
      status: 'en_attente'
    });
    setShowCreateModal(true);
  };

  const handleSubmitCreate = async () => {
    try {
      if (!formData.patientId || !formData.medecinId || !formData.date || !formData.heure || !formData.motif) {
        setToast({ type: 'error', message: 'Veuillez remplir tous les champs obligatoires' });
        return;
      }

      // Vérifier si le patient est bloqué
      const selectedPatient = patients.find(p => p.id === formData.patientId);
      if (selectedPatient && (selectedPatient.actif === false || selectedPatient.actif === 'false')) {
        setToast({ 
          type: 'error', 
          message: '🚫 Ce patient est bloqué. Impossible de créer un rendez-vous.' 
        });
        return;
      }

      // Vérifier que la date/heure n'est pas dans le passé
      const aptDateTime = new Date(`${formData.date}T${formData.heure}`);
      const now = new Date();
      if (aptDateTime < now) {
        setToast({ type: 'error', message: '❌ Impossible de créer un rendez-vous dans le passé!' });
        return;
      }

      // Vérifier si la date est un jour férié
      if (isHoliday(formData.date)) {
        const holiday = holidays.find(h => h.date === formData.date);
        setToast({ 
          type: 'error', 
          message: `🚫 Cabinet fermé ce jour (${holiday?.description}). Impossible de créer un rendez-vous.` 
        });
        return;
      }

      // Vérifier les conflits de créneaux
      const [hours, minutes] = formData.heure.split(':').map(Number);
      const startTime = hours * 60 + minutes;
      const endTime = startTime + parseInt(formData.duree);
      
      const conflicts = appointments.filter(apt =>
        apt.medecinId === formData.medecinId &&
        apt.date === formData.date &&
        apt.status !== 'annule'
      );
      
      for (const apt of conflicts) {
        const [aptH, aptM] = apt.heure.split(':').map(Number);
        const aptStart = aptH * 60 + aptM;
        const aptEnd = aptStart + parseInt(apt.duree);
        
        // Vérifier si les créneaux se chevauchent
        const hasOverlap = (startTime < aptEnd) && (endTime > aptStart);
        
        if (hasOverlap) {
          const maxDuration = aptStart - startTime;
          if (maxDuration > 0) {
            setToast({ 
              type: 'error', 
              message: `❌ ${t('errors.unknownError')} ${apt.heure} (${apt.duree} ${t('common.min')}). ${maxDuration} ${t('common.minutes')} ${t('common.max')}.` 
            });
          } else {
            setToast({ 
              type: 'error', 
              message: `❌ ${t('errors.unknownError')} ${apt.heure} (${apt.duree} ${t('common.min')}).` 
            });
          }
          return;
        }
      }

      const response = await api.post('/appointments', formData);
      
      if (response.data.success) {
        // Notification au médecin
        const patient = patients.find(p => p.id === formData.patientId);
        createAppointmentNotification(
          formData.medecinId,
          {
            id: patient.id,
            nom: patient.nom,
            prenom: patient.prenom,
            avatar: patient.avatar
          },
          {
            id: response.data.data?.id || Date.now(),
            date: formData.date,
            heure: formData.heure,
            duree: formData.duree,
            motif: formData.motif
          },
          'created'
        );
        
        setToast({ type: 'success', message: '✅ Rendez-vous créé avec succès!' });
        setShowCreateModal(false);
        fetchData();
      }
    } catch (error) {
      console.error('Erreur création:', error);
      setToast({ type: 'error', message: error.response?.data?.message || 'Erreur lors de la création' });
    }
  };

  // Handle edit
  const handleEdit = (apt) => {
    setSelectedAppointment(apt);
    setFormData({
      patientId: apt.patientId,
      medecinId: apt.medecinId,
      date: apt.date,
      heure: apt.heure,
      duree: apt.duree,
      motif: apt.motif,
      notes: apt.notes || '',
      status: apt.status
    });
    setShowEditModal(true);
  };

  const handleSubmitEdit = async () => {
    try {
      // Vérifier que la date/heure n'est pas dans le passé
      const aptDateTime = new Date(`${formData.date}T${formData.heure}`);
      const now = new Date();
      if (aptDateTime < now && formData.status !== 'annule' && formData.status !== 'termine') {
        setToast({ type: 'error', message: '❌ Impossible de modifier un rendez-vous avec une date/heure passée!' });
        return;
      }

      // Vérifier si la date est un jour férié
      if (isHoliday(formData.date) && formData.status !== 'annule' && formData.status !== 'termine') {
        const holiday = holidays.find(h => h.date === formData.date);
        setToast({ 
          type: 'error', 
          message: `🚫 Cabinet fermé ce jour (${holiday?.description}). Impossible de modifier le rendez-vous.` 
        });
        return;
      }

      // Vérifier les conflits de créneaux (sauf avec soi-même)
      const [hours, minutes] = formData.heure.split(':').map(Number);
      const startTime = hours * 60 + minutes;
      const endTime = startTime + parseInt(formData.duree);
      
      const conflicts = appointments.filter(apt =>
        apt.id !== selectedAppointment.id &&
        apt.medecinId === formData.medecinId &&
        apt.date === formData.date &&
        apt.status !== 'annule'
      );
      
      for (const apt of conflicts) {
        const [aptH, aptM] = apt.heure.split(':').map(Number);
        const aptStart = aptH * 60 + aptM;
        const aptEnd = aptStart + parseInt(apt.duree);
        
        // Vérifier si les créneaux se chevauchent : un chevauchement existe si
        // le début du nouveau RDV est avant la fin de l'existant ET
        // la fin du nouveau RDV est après le début de l'existant
        const hasOverlap = (startTime < aptEnd) && (endTime > aptStart);
        
        if (hasOverlap) {
          const maxDuration = aptStart - startTime;
          if (maxDuration > 0) {
            setToast({ 
              type: 'error', 
              message: `❌ ${t('errors.unknownError')} ${apt.heure} (${apt.duree} ${t('common.min')}). ${maxDuration} ${t('common.minutes')} ${t('common.max')}.` 
            });
          } else {
            setToast({ 
              type: 'error', 
              message: `❌ ${t('errors.unknownError')} ${apt.heure} (${apt.duree} ${t('common.min')}).` 
            });
          }
          return;
        }
      }

      await api.put(`/appointments/${selectedAppointment.id}`, {
        ...formData,
        dateModification: new Date().toISOString(),
        actorId: user.id,
        actorRole: user.role
      });
      
      // Notification
      const patient = patients.find(p => p.id === formData.patientId);
      createAppointmentNotification(
        formData.medecinId,
        {
          id: patient.id,
          nom: patient.nom,
          prenom: patient.prenom,
          avatar: patient.avatar
        },
        {
          id: selectedAppointment.id,
          date: formData.date,
          heure: formData.heure,
          duree: formData.duree,
          motif: formData.motif
        },
        'modified'
      );
      
      setToast({ type: 'success', message: '✅ Rendez-vous modifié avec succès!' });
      setShowEditModal(false);
      fetchData();
    } catch (error) {
      console.error('Erreur modification:', error);
      setToast({ type: 'error', message: 'Erreur lors de la modification' });
    }
  };

  // Handle delete
  const handleDelete = (apt) => {
    setSelectedAppointment(apt);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    try {
      await api.put(`/appointments/${selectedAppointment.id}`, {
        status: 'annule',
        dateModification: new Date().toISOString(),
        actorId: user.id,
        actorRole: user.role
      });
      
      // Notification
      const patient = patients.find(p => p.id === selectedAppointment.patientId);
      createAppointmentNotification(
        selectedAppointment.medecinId,
        {
          id: patient.id,
          nom: patient.nom,
          prenom: patient.prenom,
          avatar: patient.avatar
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
      
      setToast({ type: 'success', message: '✅ Rendez-vous annulé!' });
      setShowDeleteModal(false);
      fetchData();
    } catch (error) {
      console.error('Erreur annulation:', error);
      setToast({ type: 'error', message: 'Erreur lors de l\'annulation' });
    }
  };

  // ============================================
  // FONCTIONS D'EXPORT
  // ============================================
  
  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      // Construire les filtres pour l'export PDF
      const filters = {};
      
      // Filtre par statut (optionnel)
      if (xpathFilters.status) {
        filters.status = xpathFilters.status;
      }
      
      // Filtre par date unique (utiliser la date entrée par la secrétaire)
      if (xpathFilters.date) {
        // Utiliser la date exacte entrée par l'utilisateur
        filters.date = xpathFilters.date;
        filters.dateDebut = xpathFilters.date;
        filters.dateFin = xpathFilters.date;
        console.log(`📅 Date sélectionnée pour l'export: ${xpathFilters.date}`);
      } else {
        // Par défaut, exporter les rendez-vous d'aujourd'hui seulement si aucune date n'est sélectionnée
        const today = new Date().toISOString().split('T')[0];
        filters.date = today;
        filters.dateDebut = today;
        filters.dateFin = today;
        console.log(`📅 Aucune date sélectionnée, utilisation d'aujourd'hui: ${today}`);
      }
      
      // Filtre par patient (optionnel - si vide, exporte tous les patients pour la date)
      if (xpathFilters.patientName && xpathFilters.patientName.trim() !== '') {
        filters.patientName = xpathFilters.patientName.trim();
      }
      
      // Exporter en PDF avec les filtres
      console.log('📤 Envoi des filtres d\'export:', JSON.stringify(filters));
      await exportGlobal(filters, 'pdf', `${user.prenom} ${user.nom}`);
      
      setToast({ type: 'success', message: `✅ ${t('reports.exportPDF')} ${t('success.operationSuccess')}` });
      setShowExportModal(false);
      
    } catch (error) {
      console.error('Erreur export:', error);
      setToast({ type: 'error', message: `❌ ${t('errors.unknownError')} ${t('appointments.export')}` });
    } finally {
      setIsExporting(false);
    }
  };
  
  const resetExportFilters = () => {
    setXpathFilters({
      status: '',
      date: '',
      patientName: ''
    });
  };

  // Filter appointments
  const filteredAppointments = appointments.filter(apt => {
    const matchesSearch = !searchTerm || 
      apt.patientNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.motif.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || apt.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  // Toast auto-hide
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
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <span>{t('appointments.appointmentsManagement')}</span>
          </div>
        }
        subtitle={t('appointments.manageAppointments')}
      />

      <div className="p-6">
        {/* Actions Bar */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="flex-1">
              <input
                type="text"
                placeholder={t('appointments.searchByPatientOrReason')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
              />
            </div>
            
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
            >
              <option value="all">{t('appointments.allStatuses')}</option>
              <option value="en_attente">{t('appointments.pending')}</option>
              <option value="confirme">{t('appointments.confirmed')}</option>
              <option value="termine">{t('appointments.completed')}</option>
              <option value="annule">{t('appointments.cancelled')}</option>
            </select>

            <button
              onClick={() => setShowExportModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              {t('common.export')}
            </button>
            
            <button
              onClick={handleCreate}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              {t('appointments.newAppointment')}
            </button>
          </div>
        </div>

        {/* Appointments Table */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold">{t('appointments.patient')}</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">{t('appointments.date')}</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">{t('appointments.time')}</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">{t('appointments.reason')}</th>
                  <th className="px-6 py-4 text-left text-sm font-bold">{t('appointments.status')}</th>
                  <th className="px-6 py-4 text-center text-sm font-bold">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-blue-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? (
                          <img 
                            src={`http://localhost:5000${apt.patientAvatar}`}
                            alt={apt.patientNom}
                            className="w-10 h-10 rounded-xl object-cover border-2 border-blue-200"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextElementSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}
                        <div 
                          className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold"
                          style={{display: apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? 'none' : 'flex'}}
                        >
                          {apt.patientNom.charAt(0)}
                        </div>
                        <span className="font-semibold text-gray-900"><AutoTranslate text={apt.patientNom} /></span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-900 font-medium">{apt.date}</td>
                    <td className="px-6 py-4 text-gray-900 font-medium">{apt.heure}</td>
                    <td className="px-6 py-4 text-gray-700"><AutoTranslate text={apt.motif} /></td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        apt.status === 'confirme' ? 'bg-green-100 text-green-800' :
                        apt.status === 'en_attente' ? 'bg-yellow-100 text-yellow-800' :
                        apt.status === 'annule' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {apt.status === 'confirme' ? t('appointments.confirmed') :
                         apt.status === 'en_attente' ? t('appointments.pending') :
                         apt.status === 'annule' ? t('appointments.cancelled') : t('appointments.completed')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(apt)}
                          disabled={apt.status === 'termine' || apt.status === 'annule'}
                          className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Modifier"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(apt)}
                          disabled={apt.status === 'termine' || apt.status === 'annule'}
                          className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={t('appointments.cancelAppointment')}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {filteredAppointments.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 font-medium">{t('appointments.noAppointments')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900">
                {showCreateModal ? 'Créer un Rendez-vous' : 'Modifier le Rendez-vous'}
              </h3>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Patient */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.patient')} *</label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({...formData, patientId: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                >
                  <option value="">{t('appointments.selectPatient')}</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id} disabled={p.actif === false || p.actif === 'false'}>
                      {p.prenom} {p.nom} {(p.actif === false || p.actif === 'false') ? '🚫 (Bloqué)' : ''}
                    </option>
                  ))}
                </select>
                {formData.patientId && (patients.find(p => p.id === formData.patientId)?.actif === false || patients.find(p => p.id === formData.patientId)?.actif === 'false') && (
                  <p className="text-red-600 text-sm mt-2">{t('appointments.thisPatientIsBlocked')}</p>
                )}
              </div>

              {/* Médecin */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.doctor')} *</label>
                <select
                  value={formData.medecinId}
                  onChange={(e) => setFormData({...formData, medecinId: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>{t('sidebar.dr')} {d.prenom} {d.nom}</option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.date')} *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value, heure: ''})}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>

              {/* Time slots */}
              {formData.date && availableSlots.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">{t('appointments.time')} *</label>
                  <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                    {availableSlots.map(slot => (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => slot.available && setFormData({...formData, heure: slot.time})}
                        disabled={!slot.available}
                        className={`px-3 py-2 rounded-lg text-sm font-semibold ${
                          formData.heure === slot.time
                            ? 'bg-purple-600 text-white'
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

              {/* Motif */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.reason')} *</label>
                <select
                  value={formData.motif}
                  onChange={(e) => setFormData({...formData, motif: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                >
                  <option value="">{t('appointments.selectReason')}</option>
                  <option value="Consultation générale">{t('appointments.reasonConsultation')}</option>
                  <option value="Détartrage et nettoyage">{t('appointments.reasonCleaning')}</option>
                  <option value="Urgence dentaire">{t('appointments.reasonEmergency')}</option>
                  <option value="Pose de couronne">{t('appointments.reasonCrown')}</option>
                  <option value="Extraction dentaire">{t('appointments.reasonExtraction')}</option>
                  <option value="Blanchiment dentaire">{t('appointments.reasonWhitening')}</option>
                  <option value="Orthodontie">{t('appointments.reasonOrthodontics')}</option>
                  <option value="Implant dentaire">{t('appointments.reasonImplant')}</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.notes')}</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>

              {/* Statut (only for edit and only for secretary) */}
              {showEditModal && user.role === 'secretaire' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.status')}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => {
                      // Vérifier si on peut marquer comme terminé
                      if (e.target.value === 'termine') {
                        const aptDateTime = new Date(`${formData.date}T${formData.heure}`);
                        const now = new Date();
                        if (aptDateTime > now) {
                          setToast({ 
                            type: 'error', 
                            message: t('appointments.cannotMarkCompleted')
                          });
                          return;
                        }
                      }
                      setFormData({...formData, status: e.target.value});
                    }}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                  >
                    <option value="en_attente">{t('appointments.pending')}</option>
                    <option value="confirme">{t('appointments.confirmed')}</option>
                    <option value="termine">{t('appointments.completed')}</option>
                    <option value="annule">{t('appointments.cancelled')}</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                }}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={showCreateModal ? handleSubmitCreate : handleSubmitEdit}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold hover:shadow-lg"
              >
                {showCreateModal ? t('common.create') : t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {/* Modal Export avec filtrage XPath */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-t-2xl">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t('appointments.exportAppointments')}
              </h3>
              <p className="text-purple-100 mt-2">{t('appointments.filterAndExport')}</p>
            </div>

            <div className="p-6 space-y-6">
              {/* Format d'export - PDF uniquement */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">{t('appointments.exportFormat')} *</label>
                <div className="bg-purple-100 border-2 border-purple-300 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-lg">PDF</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{t('reports.exportPDF')}</p>
                      <p className="text-sm text-gray-600">{t('appointments.exportFormat')} PDF {t('common.only')}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filtres XPath */}
              <div className="border-t pt-6">
                <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  {t('appointments.xpathFiltersOptional')}
                </h4>

                <div className="space-y-4">
                  {/* Filtre par statut */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">{t('appointments.status')}</label>
                    <select
                      value={xpathFilters.status}
                      onChange={(e) => setXpathFilters({ ...xpathFilters, status: e.target.value })}
                      disabled={exportFormat === 'xml'}
                      className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-purple-500 focus:ring-purple-200 ${
                        exportFormat === 'xml' ? 'bg-gray-100 cursor-not-allowed opacity-60' : ''
                      }`}
                    >
                      <option value="">{t('appointments.allStatuses')}</option>
                      <option value="en_attente">{t('appointments.pending')}</option>
                      <option value="confirme">{t('appointments.confirmed')}</option>
                      <option value="termine">{t('appointments.completed')}</option>
                      <option value="annule">{t('appointments.cancelled')}</option>
                    </select>
                  </div>

                  {/* Filtre par date - Une seule date */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-semibold text-gray-700">{t('appointments.date')}</label>
                      <button
                        type="button"
                        onClick={() => {
                          const today = new Date().toISOString().split('T')[0];
                          setXpathFilters({ ...xpathFilters, date: today });
                        }}
                        className="px-3 py-1 text-xs font-semibold text-purple-600 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                      >
                        📅 {t('appointments.today')}
                      </button>
                    </div>
                    <input
                      type="date"
                      value={xpathFilters.date}
                      onChange={(e) => setXpathFilters({ ...xpathFilters, date: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-purple-500 focus:ring-purple-200"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      💡 {t('appointments.exportAllPatientsHint')}
                    </p>
                  </div>

                  {/* Filtre par nom patient - Optionnel */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      {t('appointments.patient')} <span className="text-gray-400 font-normal">({t('common.optional')})</span>
                    </label>
                    <input
                      type="text"
                      value={xpathFilters.patientName}
                      onChange={(e) => setXpathFilters({ ...xpathFilters, patientName: e.target.value })}
                      placeholder={t('appointments.exportAllPatientsForDate')}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-purple-500 focus:ring-purple-200"
                    />
                    <p className="text-sm text-gray-500 mt-1">{t('appointments.exportAllPatientsHint')}</p>
                  </div>
                </div>

                {/* Bouton reset filtres */}
                <button
                  onClick={resetExportFilters}
                  className="mt-4 text-purple-600 hover:text-purple-800 font-semibold text-sm flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {t('appointments.resetFilters')}
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setShowExportModal(false)}
                disabled={isExporting}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-semibold hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isExporting ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('appointments.exporting')}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {t('reports.exportPDF')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Annuler ce rendez-vous ?</h3>
              <p className="text-gray-600 mb-6">
                {t('appointments.appointmentCancelled')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
                >
                  Non, garder
                </button>
                <button
                  onClick={handleConfirmDelete}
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
        <div className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl text-white font-semibold z-50 ${
          toast.type === 'success' ? 'bg-gradient-to-r from-green-600 to-green-500' : 'bg-gradient-to-r from-red-600 to-red-500'
        }`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
