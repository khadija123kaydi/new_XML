/**
 * ============================================
 * CANCELLATIONS PAGE - Rendez-vous Annulés
 * ============================================
 * 
 * Page des rendez-vous annulés
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import AutoTranslate from '../../../components/common/AutoTranslate';

export default function CancellationsPage() {
  const { user } = useAuth();
  const { t, getDayName, getMonthName } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchCancellations = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);
        
        // Fetch appointments
        const appointmentsRes = await api.get('/appointments');
        const allAppointments = appointmentsRes.data.data || [];
        
        // Fetch users
        const usersRes = await api.get('/users');
        const allUsers = usersRes.data.data || [];
        
        // Create user lookup map
        const userMap = {};
        allUsers.forEach(u => {
          userMap[u.id] = u;
        });
        
        // Enrich appointments
        const enrichedAppointments = allAppointments.map(apt => {
          const patient = userMap[apt.patientId] || {};
          const medecin = userMap[apt.medecinId] || {};
          
          return {
            ...apt,
            patientNom: `${patient.prenom || ''} ${patient.nom || ''}`.trim() || 'Patient inconnu',
            patientAvatar: patient.avatar || null,
            medecinNom: `Dr. ${medecin.nom || 'Inconnu'}`,
            medecinAvatar: medecin.avatar || null,
            specialite: medecin.specialite || 'Généraliste',
          };
        });
        
        // Filter by user role and status (only cancelled)
        let filteredAppointments = enrichedAppointments.filter(apt => apt.status === 'annule');
        
        if (user.role === 'medecin') {
          filteredAppointments = filteredAppointments.filter(apt => apt.medecinId === user.id);
        } else if (user.role === 'patient') {
          filteredAppointments = filteredAppointments.filter(apt => apt.patientId === user.id);
        }
        
        // Sort by date (most recent first)
        filteredAppointments.sort((a, b) => {
          const dateA = new Date(`${a.date}T${a.heure}`);
          const dateB = new Date(`${b.date}T${b.heure}`);
          return dateB - dateA;
        });
        
        setAppointments(filteredAppointments);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        setError('Erreur lors du chargement des annulations');
        setLoading(false);
      }
    };

    fetchCancellations();
  }, [user]);

  // Filter appointments
  const filteredAppointments = appointments.filter(apt => {
    if (!searchTerm) return true;
    
    const search = searchTerm.toLowerCase();
    return (
      apt.patientNom.toLowerCase().includes(search) ||
      apt.medecinNom.toLowerCase().includes(search) ||
      apt.motif.toLowerCase().includes(search)
    );
  });

  // Handle delete
  const handleDelete = (apt) => {
    setSelectedAppointment(apt);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleting(true);
      
      // Supprimer via API (DELETE)
      await api.delete(`/appointments/${selectedAppointment.id}`);
      
      // Mettre à jour l'état local
      setAppointments(prev => prev.filter(apt => apt.id !== selectedAppointment.id));
      
      setShowDeleteModal(false);
      setSelectedAppointment(null);
      setDeleting(false);
    } catch (err) {
      console.error('Erreur lors de la suppression:', err);
      alert('❌ Erreur lors de la suppression du rendez-vous');
      setDeleting(false);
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50">
      <Header 
        title={
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span>{t('cancellations.title')}</span>
          </div>
        }
        subtitle={t('cancellations.subtitle', { count: filteredAppointments.length })}
      />

      <div className="p-6">
        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder={t('cancellations.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Cancellations List */}
        {filteredAppointments.length > 0 ? (
          <div className="space-y-4">
            {filteredAppointments.map(apt => {
              const aptDate = new Date(`${apt.date}T${apt.heure}`);
              const dayName = getDayName(aptDate.getDay(), false);
              const monthName = getMonthName(aptDate.getMonth(), false);
              const formattedDate = `${dayName} ${aptDate.getDate()} ${monthName} ${aptDate.getFullYear()}`;
              
              return (
                <div
                  key={apt.id}
                  className="bg-white rounded-2xl shadow-lg border-l-4 border-red-500 p-6 hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      {/* Avatar with image or icon */}
                      <div className="relative">
                        {user?.role === 'patient' ? (
                          // Afficher l'avatar du médecin pour les patients
                          apt.medecinAvatar ? (
                            <img 
                              src={`http://localhost:5000${apt.medecinAvatar}`} 
                              alt={apt.medecinNom}
                              className="w-16 h-16 rounded-2xl object-cover shadow-lg flex-shrink-0 border-2 border-red-200 opacity-75"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-red-500 rounded-2xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 shadow-lg">
                              👨‍⚕️
                            </div>
                          )
                        ) : (
                          // Afficher l'avatar du patient pour les médecins
                          apt.patientAvatar ? (
                            <img 
                              src={`http://localhost:5000${apt.patientAvatar}`} 
                              alt={apt.patientNom}
                              className="w-16 h-16 rounded-2xl object-cover shadow-lg flex-shrink-0 border-2 border-red-200 opacity-75"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-red-500 rounded-2xl flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 shadow-lg">
                              {apt.patientNom.charAt(0)}
                            </div>
                          )
                        )}
                        {/* X badge */}
                        <div className="absolute -top-2 -right-2 w-7 h-7 bg-red-600 rounded-full flex items-center justify-center border-2 border-white shadow-md">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </div>
                      </div>

                      {/* Details */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-xl text-gray-900">
                            <AutoTranslate text={user?.role === 'patient' ? apt.medecinNom : apt.patientNom} />
                          </h3>
                          <span className="px-4 py-1.5 bg-red-100 text-red-800 rounded-full text-xs font-bold border-2 border-red-200 flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            {t('appointments.cancelled')}
                          </span>
                        </div>
                        
                        {user?.role !== 'patient' && (
                          <p className="text-sm text-gray-600 mb-3 flex items-center gap-2">
                            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <AutoTranslate text={apt.medecinNom} /> • <AutoTranslate text={apt.specialite} />
                          </p>
                        )}
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 bg-gray-50 px-3 py-2 rounded-lg">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="capitalize">{formattedDate}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 bg-gray-50 px-3 py-2 rounded-lg">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{apt.heure} • {apt.duree} {t('common.min')}</span>
                          </div>
                        </div>

                        <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-xl p-4 border-2 border-red-200 shadow-sm">
                          <p className="text-sm font-bold text-red-900 mb-2 flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            {t('cancellations.consultationReason')}
                          </p>
                          <p className="text-gray-900 font-medium"><AutoTranslate text={apt.motif} /></p>
                        </div>

                        {apt.notes && (
                          <div className="mt-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 border-2 border-yellow-200 shadow-sm">
                            <p className="text-sm font-bold text-yellow-900 mb-2 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              {t('cancellations.notes')}
                            </p>
                            <p className="text-gray-900"><AutoTranslate text={apt.notes} /></p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bouton Supprimer */}
                    <div className="ml-4">
                      <button
                        onClick={() => handleDelete(apt)}
                        className="p-3 bg-red-100 hover:bg-red-200 text-red-600 rounded-xl transition-colors group"
                        title="Supprimer définitivement"
                      >
                        <svg className="w-6 h-6 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl shadow-xl border border-gray-200">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-3xl flex items-center justify-center">
                <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">{t('cancellations.noCancellations')}</h3>
            <p className="text-gray-500 text-lg">
              {searchTerm 
                ? t('cancellations.modifySearch') 
                : t('cancellations.allActive')}
            </p>
          </div>
        )}
      </div>

      {/* Modal de confirmation de suppression */}
      {showDeleteModal && selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{t('cancellations.deleteConfirm')}</h3>
              <p className="text-gray-600 mb-2">
                {t('cancellations.deleteConfirmMessage')}
              </p>
              <p className="text-sm text-gray-500 mb-6">
                Patient: <span className="font-semibold">{selectedAppointment.patientNom}</span><br/>
                Date: {selectedAppointment.date} à {selectedAppointment.heure}
              </p>
              <p className="text-sm text-red-600 font-semibold mb-6">
                ⚠️ Cette action est irréversible !
              </p>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedAppointment(null);
                }}
                disabled={deleting}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {deleting ? t('cancellations.deleting') : t('cancellations.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
