'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import { useTranslation } from '../../../../hooks/useTranslation';
import AutoTranslate from '../../../../components/common/AutoTranslate';
import { useRouter } from 'next/navigation';
import api from '../../../../utils/api';
import Header from '../../../../components/common/Header';

export default function UsersManagementPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users?_t=' + Date.now());
      setUsers(response.data.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
      setLoading(false);
    }
  };

  const handleBlockUser = async (userId, isCurrentlyActive) => {
    try {
      const newActifValue = !isCurrentlyActive;
      
      await api.put(`/users/${userId}`, {
        actif: newActifValue
      });
      
      setToast({
        type: 'success',
        message: `✅ ${isCurrentlyActive ? t('users.userBlocked') : t('users.userUnblocked')}`
      });
      
      await fetchUsers();
    } catch (error) {
      console.error('Erreur lors du blocage/déblocage:', error);
      setToast({
        type: 'error',
        message: `❌ ${t('users.operationError')}`
      });
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const filteredUsers = users.filter(u => {
    if (filter === 'all') return true;
    return u.role === filter;
  });

  const roleLabels = {
    admin: t('users.administrator'),
    medecin: t('users.doctor'),
    secretaire: t('users.secretary'),
    patient: t('users.patient')
  };

  const roleColors = {
    admin: 'from-red-500 to-pink-500',
    medecin: 'from-blue-500 to-cyan-500',
    secretaire: 'from-purple-500 to-indigo-500',
    patient: 'from-green-500 to-emerald-500'
  };

  const roleIcons = {
    admin: (
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    ),
    medecin: (
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
      </svg>
    ),
    secretaire: (
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
      </svg>
    ),
    patient: (
      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
      </svg>
    )
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="relative">
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-purple-200"></div>
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-t-purple-600 border-r-pink-600 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  // Grouper les utilisateurs par rôle
  const groupedUsers = {
    admin: users.filter(u => u.role === 'admin'),
    medecin: users.filter(u => u.role === 'medecin'),
    secretaire: users.filter(u => u.role === 'secretaire'),
    patient: users.filter(u => u.role === 'patient')
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header
        title={`👥 ${t('users.usersManagement')}`}
        subtitle={t('users.usersManagementSubtitle')}
      />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-20 right-6 z-50 px-6 py-4 rounded-xl shadow-2xl border-2 ${
          toast.type === 'success' 
            ? 'bg-green-50 border-green-300 text-green-800' 
            : 'bg-red-50 border-red-300 text-red-800'
        } animate-slide-in-right`}>
          <p className="font-semibold">{toast.message}</p>
        </div>
      )}

      <div className="container mx-auto p-6 space-y-6">
        {/* Statistiques rapides */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-red-500 to-pink-500 rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold opacity-90">{t('users.administrators')}</p>
                <p className="text-4xl font-bold mt-2">{groupedUsers.admin.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                {roleIcons.admin}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold opacity-90">{t('users.doctors')}</p>
                <p className="text-4xl font-bold mt-2">{groupedUsers.medecin.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                {roleIcons.medecin}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold opacity-90">{t('users.secretaries')}</p>
                <p className="text-4xl font-bold mt-2">{groupedUsers.secretaire.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                {roleIcons.secretaire}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold opacity-90">{t('users.patients')}</p>
                <p className="text-4xl font-bold mt-2">{groupedUsers.patient.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                {roleIcons.patient}
              </div>
            </div>
          </div>
        </div>

        {/* Personnel du Cabinet */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-gradient-to-br from-blue-500 to-purple-500 p-3 rounded-xl">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{t('users.cabinetStaff')}</h2>
              <p className="text-gray-600">{t('users.cabinetStaffDesc')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Administrateurs */}
            {groupedUsers.admin.map(u => (
              <div key={u.id} className="bg-gradient-to-br from-red-50 to-pink-50 border-2 border-red-200 rounded-xl p-5 hover:shadow-lg transition-all">
                <div className="flex items-center gap-4 mb-4">
                  {u.avatar && u.avatar !== '' && u.avatar !== 'null' ? (
                    <img 
                      src={`http://localhost:5000${u.avatar}`}
                      alt={`${u.prenom} ${u.nom}`}
                      className="w-12 h-12 rounded-full object-cover border-2 border-red-200 shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div 
                    className={`bg-gradient-to-br ${roleColors.admin} p-3 rounded-full text-white`}
                    style={{display: u.avatar && u.avatar !== '' && u.avatar !== 'null' ? 'none' : 'flex'}}
                  >
                    {roleIcons.admin}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">
                      <AutoTranslate text={u.prenom} /> <AutoTranslate text={u.nom} />
                    </h3>
                    <span className="bg-red-100 text-red-800 text-xs px-3 py-1 rounded-full font-semibold">
                      👑 {t('users.administrator')}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-700">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {u.email}
                  </div>
                  {u.telephone && (
                    <div className="flex items-center gap-2 text-gray-700">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {u.telephone}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Médecins */}
            {groupedUsers.medecin.map(u => (
              <div key={u.id} className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-5 hover:shadow-lg transition-all">
                <div className="flex items-center gap-4 mb-4">
                  {u.avatar && u.avatar !== '' && u.avatar !== 'null' ? (
                    <img 
                      src={`http://localhost:5000${u.avatar}`}
                      alt={`${u.prenom} ${u.nom}`}
                      className="w-12 h-12 rounded-full object-cover border-2 border-blue-200 shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div 
                    className={`bg-gradient-to-br ${roleColors.medecin} p-3 rounded-full text-white`}
                    style={{display: u.avatar && u.avatar !== '' && u.avatar !== 'null' ? 'none' : 'flex'}}
                  >
                    {roleIcons.medecin}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">
                      {t('sidebar.dr')} <AutoTranslate text={u.prenom} /> <AutoTranslate text={u.nom} />
                    </h3>
                    <span className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-semibold">
                      🩺 {t('users.doctor')}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {u.specialite && (
                    <div className="flex items-center gap-2 text-gray-700 font-semibold">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <AutoTranslate text={u.specialite} />
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-gray-700">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {u.email}
                  </div>
                  {u.telephone && (
                    <div className="flex items-center gap-2 text-gray-700">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {u.telephone}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Secrétaires */}
            {groupedUsers.secretaire.map(u => (
              <div key={u.id} className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-5 hover:shadow-lg transition-all">
                <div className="flex items-center gap-4 mb-4">
                  {u.avatar && u.avatar !== '' && u.avatar !== 'null' ? (
                    <img 
                      src={`http://localhost:5000${u.avatar}`}
                      alt={`${u.prenom} ${u.nom}`}
                      className="w-12 h-12 rounded-full object-cover border-2 border-purple-200 shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div 
                    className={`bg-gradient-to-br ${roleColors.secretaire} p-3 rounded-full text-white`}
                    style={{display: u.avatar && u.avatar !== '' && u.avatar !== 'null' ? 'none' : 'flex'}}
                  >
                    {roleIcons.secretaire}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">
                      <AutoTranslate text={u.prenom} /> <AutoTranslate text={u.nom} />
                    </h3>
                    <span className="bg-purple-100 text-purple-800 text-xs px-3 py-1 rounded-full font-semibold">
                      📋 {t('users.secretary')}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-700">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {u.email}
                  </div>
                  {u.telephone && (
                    <div className="flex items-center gap-2 text-gray-700">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {u.telephone}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Patients */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-3 rounded-xl">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{t('users.patientsSection')}</h2>
              <p className="text-gray-600">{t('users.patientsManagementDesc')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupedUsers.patient.map(u => {
              const isActive = u.actif === true || u.actif === 'true';
              
              return (
                <div key={u.id} className={`border-2 rounded-xl p-4 transition-all hover:shadow-lg ${
                  !isActive 
                    ? 'bg-red-50 border-red-200' 
                    : 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
                }`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {u.avatar && u.avatar !== '' && u.avatar !== 'null' ? (
                        <img 
                          src={`http://localhost:5000${u.avatar}`}
                          alt={`${u.prenom} ${u.nom}`}
                          className="w-10 h-10 rounded-full object-cover border-2 border-green-200 shadow-md"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className={`bg-gradient-to-br ${roleColors.patient} p-2 rounded-full text-white`}
                        style={{display: u.avatar && u.avatar !== '' && u.avatar !== 'null' ? 'none' : 'flex'}}
                      >
                        {roleIcons.patient}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800">
                          <AutoTranslate text={u.prenom} /> <AutoTranslate text={u.nom} />
                        </h3>
                        <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-semibold">
                          {t('users.patient')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs mb-3">
                    <div className="flex items-center gap-2 text-gray-600">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      {u.email}
                    </div>
                    {u.telephone && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {u.telephone}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleBlockUser(u.id, isActive)}
                    className={`w-full px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                      !isActive
                        ? 'bg-green-500 text-white hover:bg-green-600'
                        : 'bg-red-500 text-white hover:bg-red-600'
                    }`}
                  >
                    {!isActive ? `🔓 ${t('users.unblock')}` : `🔒 ${t('users.block')}`}
                  </button>

                  {!isActive && (
                    <div className="mt-2 bg-red-100 border border-red-300 rounded-lg p-2 text-center">
                      <p className="text-xs font-bold text-red-800">
                        🚫 {t('users.accountBlocked')}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
