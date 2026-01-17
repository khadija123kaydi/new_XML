/**
 * ============================================
 * APPOINTMENTS PAGE - REAL DATA FROM XML
 * ============================================
 * 
 * Gestion complète des rendez-vous avec données réelles
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import AutoTranslate from '../../../components/common/AutoTranslate';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';

export default function AppointmentsPage() {
  const { user } = useAuth();
  const { t, getDayName, getMonthName } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [changingStatus, setChangingStatus] = useState(null);
  const [showDurationModal, setShowDurationModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState(30);
  

  // Fetch REAL data from XML backend
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);
        
        // Fetch appointments from API
        const appointmentsRes = await api.get('/appointments');
        const allAppointments = appointmentsRes.data.data || [];
        
        // Fetch users from API
        const usersRes = await api.get('/users');
        const allUsers = usersRes.data.data || [];
        
        // Create user lookup map
        const userMap = {};
        allUsers.forEach(u => {
          userMap[u.id] = u;
        });
        
        // Enrich appointments with user details
        const enrichedAppointments = allAppointments.map(apt => {
          const patient = userMap[apt.patientId] || {};
          const medecin = userMap[apt.medecinId] || {};
          
          return {
            ...apt,
            patientNom: `${patient.prenom || ''} ${patient.nom || ''}`.trim() || 'Patient inconnu',
            patientAvatar: patient.avatar || null,
            medecinNom: `${t('sidebar.dr')} ${medecin.prenom || ''} ${medecin.nom || 'Inconnu'}`.trim(),
            medecinAvatar: medecin.avatar || null,
            specialite: medecin.specialite || 'Généraliste',
            dateHeure: `${apt.date} ${apt.heure}`,
          };
        });
        
        // Filter by user role
        let filteredAppointments = enrichedAppointments;
        if (user.role === 'medecin') {
          filteredAppointments = enrichedAppointments.filter(apt => apt.medecinId === user.id);
        } else if (user.role === 'patient') {
          filteredAppointments = enrichedAppointments.filter(apt => apt.patientId === user.id);
        }
        
        // Get patients and doctors from users
        const patientsList = allUsers.filter(u => u.role === 'patient');
        const doctorsList = allUsers.filter(u => u.role === 'medecin');
        
        setAppointments(filteredAppointments);
        setPatients(patientsList);
        setDoctors(doctorsList);
        setLoading(false);
      } catch (err) {
        console.error('Erreur lors du chargement:', err);
        setError('Erreur lors du chargement des données');
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Filter appointments by status and search
  const filteredAppointments = appointments.filter(apt => {
    const matchesStatus = activeTab === 'all' || apt.status === activeTab;
    const matchesSearch = !searchTerm || 
      apt.patientNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.medecinNom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.motif.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesSearch;
  });

  // Get status badge
  const getStatusBadge = (status) => {
    const badges = {
      confirme: 'bg-green-100 text-green-800',
      en_attente: 'bg-yellow-100 text-yellow-800',
      annule: 'bg-red-100 text-red-800',
      termine: 'bg-gray-100 text-gray-800',
    };
    const labels = {
      confirme: t('appointments.confirmed'),
      en_attente: t('appointments.pending'),
      annule: t('appointments.cancelled'),
      termine: t('appointments.completed'),
    };
    return { className: badges[status], label: labels[status] };
  };

  // Get status count
  const getStatusCount = (status) => {
    if (status === 'all') return appointments.length;
    return appointments.filter(apt => apt.status === status).length;
  };

  // Check if appointment date is past
  const isAppointmentPast = (apt) => {
    const aptDateTime = new Date(`${apt.date}T${apt.heure}`);
    const now = new Date();
    return aptDateTime < now;
  };

  // Change appointment status
  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      // RESTRICTION: Seulement les secrétaires peuvent modifier le statut
      if (user.role !== 'secretaire') {
        alert('❌ Seule la secrétaire peut modifier le statut d\'un rendez-vous.');
        return;
      }
      
      const appointment = appointments.find(apt => apt.id === appointmentId);
      
      // Prevent changing status of completed appointments
      if (appointment.status === 'termine') {
        alert(t('appointments.cannotModifyCompleted'));
        return;
      }
      
      // Prevent changing status of cancelled appointments
      if (appointment.status === 'annule') {
        alert(t('appointments.cannotModifyCancelled'));
        return;
      }
      
      // IMPORTANT: Block marking as "termine" if date is in the future
      if (newStatus === 'termine' && !isAppointmentPast(appointment)) {
        alert(t('appointments.cannotMarkCompleted'));
        return;
      }
      
      setChangingStatus(appointmentId);
      
      // Update via API avec actorId et actorRole
      await api.put(`/appointments/${appointmentId}`, { 
        status: newStatus,
        actorId: user.id,
        actorRole: user.role
      });
      
      // Update local state - Remove if termine or annule
      if (newStatus === 'termine' || newStatus === 'annule') {
        setAppointments(prev => prev.filter(apt => apt.id !== appointmentId));
      } else {
        setAppointments(prev => prev.map(apt => 
          apt.id === appointmentId ? { ...apt, status: newStatus } : apt
        ));
      }
      
      setChangingStatus(null);
    } catch (err) {
      console.error('Erreur lors du changement de statut:', err);
      alert('Erreur lors du changement de statut');
      setChangingStatus(null);
    }
  };

  // Confirmer le RDV avec la durée choisie
  const handleConfirmWithDuration = async () => {
    try {
      setChangingStatus(selectedAppointment.id);
      
      // Update via API avec la nouvelle durée et actorId
      await api.put(`/appointments/${selectedAppointment.id}`, { 
        status: 'confirme',
        duree: selectedDuration,
        actorId: user.id,
        actorRole: user.role
      });
      
      // Update local state
      setAppointments(prev => prev.map(apt => 
        apt.id === selectedAppointment.id ? { ...apt, status: 'confirme', duree: selectedDuration } : apt
      ));
      
      setShowDurationModal(false);
      setSelectedAppointment(null);
      setChangingStatus(null);
    } catch (err) {
      console.error('Erreur lors de la confirmation:', err);
      alert(t('appointments.errorConfirming'));
      setChangingStatus(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-semibold">Erreur</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header 
        title={t('appointments.title')} 
        subtitle={t('appointments.subtitle')}
      />

      <div className="p-6">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          {/* Status tabs */}
          <div className="flex flex-wrap gap-2 mb-4 border-b border-gray-200 pb-2">
            {['all', 'confirme', 'en_attente'].map(status => (
              <button
                key={status}
                onClick={() => setActiveTab(status)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === status
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {status === 'all' ? t('common.all') : getStatusBadge(status).label} ({getStatusCount(status)})
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder={t('appointments.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Appointments Grid */}
        {filteredAppointments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAppointments.map(apt => {
              const badge = getStatusBadge(apt.status);
              return (
                <div
                  key={apt.id}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-shadow"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? (
                        <img 
                          src={`http://localhost:5000${apt.patientAvatar}`}
                          alt={apt.patientNom}
                          className="w-12 h-12 rounded-full object-cover border-2 border-blue-200"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-400 rounded-full flex items-center justify-center text-white text-xl font-semibold"
                        style={{display: apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? 'none' : 'flex'}}
                      >
                        {apt.patientNom.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900"><AutoTranslate text={apt.patientNom} /></p>
                        <p className="text-sm text-gray-600"><AutoTranslate text={apt.medecinNom} /></p>
                      </div>
                    </div>
                    
                    {/* Status Dropdown - Only for secretaire */}
                    {user?.role === 'secretaire' ? (
                      <div className="relative">
                        {(apt.status === 'termine' || apt.status === 'annule') ? (
                          <span className={`px-3 py-1 text-xs font-medium rounded-full ${badge.className} cursor-not-allowed opacity-75`}>
                            {badge.label} 🔒
                          </span>
                        ) : (
                          <select
                            value={apt.status}
                            onChange={(e) => handleStatusChange(apt.id, e.target.value)}
                            disabled={changingStatus === apt.id || user.role !== 'secretaire'}
                            className={`px-3 py-1 text-xs font-medium rounded-full border-2 cursor-pointer transition-all ${badge.className} ${
                              changingStatus === apt.id ? 'opacity-50 cursor-wait' : 'hover:shadow-md'
                            }`}
                          >
                            <option value="en_attente">{t('appointments.pending')}</option>
                            <option value="confirme">{t('appointments.confirmed')}</option>
                            <option value="termine">{t('appointments.completed')}</option>
                            <option value="annule">{t('appointments.cancelled')}</option>
                          </select>
                        )}
                      </div>
                    ) : (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${badge.className}`}>
                        {badge.label}
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="space-y-2 text-sm text-gray-700">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{apt.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{apt.heure} ({apt.duree} {t('common.min')})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span className="truncate"><AutoTranslate text={apt.motif} /></span>
                    </div>
                  </div>

                  {/* Notes */}
                  {apt.notes && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-500 italic"><AutoTranslate text={apt.notes} /></p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-500 text-lg font-medium">Aucun rendez-vous trouvé</p>
            <p className="text-gray-400 text-sm mt-2">
              {searchTerm ? 'Essayez de modifier votre recherche' : 'Aucun rendez-vous pour le moment'}
            </p>
          </div>
        )}
      </div>

      {/* Modal de sélection de durée pour confirmation */}
      {showDurationModal && selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{t('appointments.confirmAppointmentTitle')}</h3>
              <p className="text-gray-600 mb-4">
                {t('appointments.patient')}: <span className="font-semibold"><AutoTranslate text={selectedAppointment.patientNom} /></span>
              </p>
              <p className="text-sm text-gray-500 mb-6">
                📅 {(() => {
                  const aptDate = new Date(`${selectedAppointment.date}T${selectedAppointment.heure}`);
                  const dayName = getDayName(aptDate.getDay(), false);
                  const monthName = getMonthName(aptDate.getMonth(), false);
                  return `${dayName} ${aptDate.getDate()} ${monthName} ${aptDate.getFullYear()}`;
                })()} {t('common.at')} {selectedAppointment.heure}
              </p>
              
              <div className="text-left mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('appointments.durationRequired')}
                </label>
                <select
                  value={selectedDuration}
                  onChange={(e) => setSelectedDuration(parseInt(e.target.value))}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-green-500 focus:ring-green-200"
                >
                  <option value={30}>30 {t('common.min')}</option>
                  <option value={45}>45 {t('common.min')}</option>
                  <option value={60}>1 {t('common.hour', { defaultValue: 'hour' })}</option>
                  <option value={90}>1h30</option>
                  <option value={120}>2 {t('common.hours', { defaultValue: 'hours' })}</option>
                </select>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDurationModal(false);
                  setSelectedAppointment(null);
                }}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleConfirmWithDuration}
                disabled={changingStatus === selectedAppointment?.id}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {changingStatus === selectedAppointment?.id ? t('common.loading') : t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
