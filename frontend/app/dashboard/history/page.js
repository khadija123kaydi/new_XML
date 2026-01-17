/**
 * ============================================
 * HISTORY PAGE - Historique des Rendez-vous
 * ============================================
 * 
 * Page d'historique des rendez-vous terminés
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import AutoTranslate from '../../../components/common/AutoTranslate';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';

export default function HistoryPage() {
  const { user } = useAuth();
  const { t, getDayName, getMonthName } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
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
        
        // Filter by user role and status (only completed)
        let filteredAppointments = enrichedAppointments.filter(apt => apt.status === 'termine');
        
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
        setError('Erreur lors du chargement de l\'historique');
        setLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  // Filter appointments
  const filteredAppointments = appointments.filter(apt => {
    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      const matchesSearch = 
        apt.patientNom.toLowerCase().includes(search) ||
        apt.medecinNom.toLowerCase().includes(search) ||
        apt.motif.toLowerCase().includes(search);
      
      if (!matchesSearch) return false;
    }
    
    // Month filter
    if (filterMonth !== 'all') {
      const aptMonth = apt.date.substring(0, 7); // YYYY-MM
      if (aptMonth !== filterMonth) return false;
    }
    
    return true;
  });

  // Get unique months
  const months = [...new Set(appointments.map(apt => apt.date.substring(0, 7)))].sort().reverse();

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
    <div>
      <Header 
        title={`📚 ${t('nav.history')}`} 
        subtitle={`${filteredAppointments.length} ${t('appointments.completed')}`}
      />

      <div className="p-6">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder={t('common.search')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Month filter */}
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">{t('common.all')} {t('months.long.january')}</option>
              {months.map(month => {
                const date = new Date(month + '-01');
                const monthName = getMonthName(date.getMonth(), false);
                const year = date.getFullYear();
                return (
                  <option key={month} value={month}>
                    {monthName} {year}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* History List */}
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
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      {/* Avatar */}
                      {apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? (
                        <img 
                          src={`http://localhost:5000${apt.patientAvatar}`}
                          alt={apt.patientNom}
                          className="w-14 h-14 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className="w-14 h-14 bg-gradient-to-br from-gray-600 to-gray-400 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0"
                        style={{display: apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? 'none' : 'flex'}}
                      >
                        {apt.patientNom.charAt(0)}
                      </div>

                      {/* Details */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-lg text-gray-900"><AutoTranslate text={apt.patientNom} /></h3>
                          <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-bold">
                            ✅ {t('appointments.completed')}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2"><AutoTranslate text={apt.medecinNom} /> • <AutoTranslate text={apt.specialite} /></p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="capitalize">{formattedDate}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{apt.heure} ({apt.duree} {t('common.min')})</span>
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <p className="text-sm font-semibold text-gray-700 mb-1">{t('appointments.reason')}:</p>
                          <p className="text-gray-900"><AutoTranslate text={apt.motif} /></p>
                        </div>

                        {apt.notes && (
                          <div className="mt-3 bg-blue-50 rounded-lg p-3 border border-blue-200">
                            <p className="text-xs font-semibold text-blue-800 mb-1">📝 {t('appointments.notes')}:</p>
                            <p className="text-sm text-blue-900"><AutoTranslate text={apt.notes} /></p>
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
          <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-gray-500 text-lg font-medium">{t('appointments.noAppointments')}</p>
            <p className="text-gray-400 text-sm mt-2">
              {searchTerm || filterMonth !== 'all' 
                ? t('common.noData')
                : t('appointments.pastAppointments')}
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
              <h3 className="text-xl font-bold text-gray-900 mb-2">Supprimer définitivement ?</h3>
              <p className="text-gray-600 mb-2">
                Êtes-vous sûr de vouloir supprimer ce rendez-vous de l'historique ?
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
                Annuler
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {deleting ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
