/**
 * ============================================
 * DASHBOARD PAGE
 * ============================================
 * 
 * Page principale du dashboard avec statistiques
 * Personnalisé par rôle utilisateur
 */

'use client';

import { useState, useEffect } from 'react';
import Header from '../../components/common/Header';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import AutoTranslate from '../../components/common/AutoTranslate';
import api from '../../utils/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, getDayName, getMonthName } = useTranslation();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalPatients: 0,
    totalDoctors: 0,
    byStatus: {
      confirme: 0,
      en_attente: 0,
      annule: 0,
      termine: 0,
    },
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch REAL data from API (XML backend)
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);

        // Fetch appointments from API
        const appointmentsResponse = await api.get('/appointments');
        const allAppointments = appointmentsResponse.data.data || [];

        // Fetch users to get patient and doctor names (force reload to get latest data)
        const usersResponse = await api.get('/users?_t=' + Date.now());
        const allUsers = usersResponse.data.data || [];

        // Create user lookup map
        const userMap = {};
        allUsers.forEach(u => {
          userMap[u.id] = u;
        });

        // Enrich appointments with user names and avatars
        const enrichedAppointments = allAppointments.map(apt => {
          const patient = userMap[apt.patientId] || {};
          const medecin = userMap[apt.medecinId] || {};
          
          return {
            ...apt,
            patientNom: `${patient.prenom || ''} ${patient.nom || ''}`.trim() || 'Patient inconnu',
            patientPrenom: patient.prenom || '',
            patientAvatar: patient.avatar || null,
            medecinNom: `Dr. ${medecin.prenom || ''} ${medecin.nom || 'Inconnu'}`.trim(),
            medecinPrenom: medecin.prenom || '',
            medecinAvatar: medecin.avatar || null,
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

        // Sort by date (most recent first)
        filteredAppointments.sort((a, b) => {
          const dateA = new Date(`${a.date}T${a.heure}`);
          const dateB = new Date(`${b.date}T${b.heure}`);
          return dateB - dateA;
        });

        // Get recent 5 appointments
        setRecentAppointments(filteredAppointments.slice(0, 5));

        // Calculate stats
        const today = new Date().toISOString().split('T')[0];
        const todayCount = filteredAppointments.filter(apt => 
          apt.date === today
        ).length;

        const statusCounts = filteredAppointments.reduce((acc, apt) => {
          acc[apt.status] = (acc[apt.status] || 0) + 1;
          return acc;
        }, {});

        // Count patients and doctors
        const patients = allUsers.filter(u => u.role === 'patient');
        const doctors = allUsers.filter(u => u.role === 'medecin');

        setStats({
          totalAppointments: filteredAppointments.length,
          todayAppointments: todayCount,
          totalPatients: patients.length,
          totalDoctors: doctors.length,
          byStatus: {
            confirme: statusCounts.confirme || 0,
            en_attente: statusCounts.en_attente || 0,
            annule: statusCounts.annule || 0,
            termine: statusCounts.termine || 0,
          },
        });

        setLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setError(t('common.error'));
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('greeting.morning');
    if (hour < 18) return t('greeting.afternoon');
    return t('greeting.evening');
  };

  // Get status badge color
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

  // Get quick actions based on role
  const getQuickActions = () => {
    const actions = {
      admin: [
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" /></svg>,
          title: t('dashboard.quickActionStatistics'), desc: t('dashboard.quickActionStatisticsDesc'), href: '/dashboard/statistics', color: 'from-indigo-600 to-indigo-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" /></svg>,
          title: t('dashboard.quickActionUsersManagement'), desc: t('dashboard.quickActionUsersManagementDesc'), href: '/dashboard/admin/users', color: 'from-blue-600 to-blue-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionHolidays'), desc: t('dashboard.quickActionHolidaysDesc'), href: '/dashboard/admin/holidays', color: 'from-red-600 to-red-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionProfile'), desc: t('dashboard.quickActionProfileDesc'), href: '/dashboard/profile', color: 'from-gray-600 to-gray-700' 
        },
      ],
      medecin: [
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionMySchedule'), desc: t('dashboard.quickActionMyScheduleDesc'), href: '/dashboard/appointments', color: 'from-blue-600 to-blue-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" /></svg>,
          title: 'Mes Patients', desc: 'Consulter la liste de mes patients', href: '/dashboard/patients', color: 'from-emerald-600 to-emerald-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionMedicalRecords'), desc: t('dashboard.quickActionMedicalRecordsDesc'), href: '/dashboard/records', color: 'from-indigo-600 to-indigo-700' 
        },
      ],
      secretaire: [
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionNewAppointmentSecretary'), desc: t('dashboard.quickActionNewAppointmentSecretaryDesc'), href: '/dashboard/appointments/new', color: 'from-blue-600 to-blue-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg>,
          title: t('dashboard.quickActionContacts'), desc: t('dashboard.quickActionContactsDesc'), href: '/dashboard/patients', color: 'from-emerald-600 to-emerald-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" /></svg>,
          title: t('dashboard.quickActionReports'), desc: t('dashboard.quickActionReportsDesc'), href: '/dashboard/reports', color: 'from-indigo-600 to-indigo-700' 
        },
      ],
      patient: [
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" /></svg>,
          title: t('dashboard.quickActionBookAppointment'), desc: t('dashboard.quickActionBookAppointmentDesc'), href: '/dashboard/appointments/new', color: 'from-blue-600 to-blue-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" /></svg>,
          title: 'Mes RDV', desc: 'Voir mes rendez-vous', href: '/dashboard/appointments', color: 'from-emerald-600 to-emerald-700' 
        },
        { 
          icon: <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>,
          title: t('dashboard.quickActionFindDoctor'), desc: t('dashboard.quickActionFindDoctorDesc'), href: '/dashboard/doctors', color: 'from-indigo-600 to-indigo-700' 
        },
      ],
    };
      return actions[user?.role] || actions.patient;
  };

  return (
    <div>
      <Header 
        title={t('dashboard.title')}
        subtitle={t('dashboard.overview')}
      />

      <div className="p-6">
        {/* Greeting */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            {getGreeting()}, <AutoTranslate text={user?.prenom || ''} />
          </h2>
          <p className="text-gray-600 mt-1">
            {user?.role === 'patient' 
              ? t('greeting.welcomePatient')
              : user?.role === 'admin'
              ? t('greeting.welcomeAdmin')
              : t('greeting.welcomeStaff')
            }
          </p>
        </div>

        {/* Admin Quick Access Cards */}
        {user?.role === 'admin' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getQuickActions().map((action, index) => (
              <a
                key={index}
                href={action.href}
                className="group relative bg-white rounded-2xl shadow-xl border border-gray-100 p-8 hover:shadow-2xl hover:scale-105 transition-all duration-300 overflow-hidden"
              >
                {/* Background gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                
                {/* Content */}
                <div className="relative z-10">
                  {/* Icon */}
                  <div className={`w-16 h-16 bg-gradient-to-br ${action.color} rounded-2xl flex items-center justify-center text-white mb-4 transform group-hover:scale-110 transition-all duration-300 shadow-lg`}>
                    {action.icon}
          </div>

                  {/* Title */}
                  <h3 className="text-2xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                    {action.title}
                  </h3>
                  
                  {/* Description */}
                  <p className="text-gray-600 mb-4">
                    {action.desc}
                  </p>
                  
                  {/* Arrow */}
                  <div className="flex items-center text-blue-600 font-semibold">
                    <span className="mr-2">{t('actions.access')}</span>
                    <svg className="w-5 h-5 transform group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
          </div>
          </div>

                {/* Decorative corner */}
                <div className={`absolute -top-8 -right-8 w-24 h-24 bg-gradient-to-br ${action.color} rounded-full opacity-20 group-hover:scale-150 transition-transform duration-500`}></div>
              </a>
            ))}
          </div>
        ) : (
          /* Recent Appointments - Professional Design */
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Header with gradient */}
          <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {user?.role === 'patient' ? t('myAppointments.upcoming') : t('appointments.title')}
                </h3>
                <p className="text-blue-100 text-sm mt-1">{t('myAppointments.subtitle')}</p>
              </div>
              <a href={user?.role === 'patient' ? '/dashboard/my-appointments' : '/dashboard/appointments'} className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-lg text-sm font-semibold flex items-center gap-2 transition-all group">
                {t('actions.viewAll')}
                <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
                <p className="text-gray-500 font-medium">{t('actions.loading')}</p>
              </div>
            ) : recentAppointments.length > 0 ? (
              <div className="space-y-4">
                {recentAppointments.map((apt) => {
                const badge = getStatusBadge(apt.status);
                const time = apt.dateHeure.split(' ')[1];
                  const aptDate = new Date(`${apt.date}T${apt.heure}`);
                  // Use translated day and month names
                  const dayName = getDayName(aptDate.getDay(), true);
                  const monthNameShort = getMonthName(aptDate.getMonth(), true);
                  const formattedDate = `${dayName} ${aptDate.getDate()} ${monthNameShort}`;
                  
                return (
                    <div key={apt.id} className="group relative bg-gradient-to-r from-blue-50 via-white to-cyan-50 rounded-xl p-5 border-2 border-blue-100 hover:border-blue-300 hover:shadow-lg transition-all duration-300">
                      {/* Decorative line */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-600 to-cyan-600 rounded-l-xl"></div>
                      
                      <div className="flex items-center gap-4">
                        {/* Avatar with image or icon */}
                        <div className="relative">
                          {user?.role === 'patient' ? (
                            // Afficher l'avatar du médecin pour les patients
                            <>
                              {apt.medecinAvatar && apt.medecinAvatar !== '' && apt.medecinAvatar !== 'null' ? (
                                <img 
                                  key={`medecin-${apt.id}`}
                                  src={`http://localhost:5000${apt.medecinAvatar}`} 
                                  alt={apt.medecinNom}
                                  className="w-16 h-16 rounded-2xl object-cover shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 border-2 border-blue-200"
                                  onError={(e) => {
                                    // Masquer l'image et afficher le fallback
                                    e.target.style.display = 'none';
                                    const fallback = e.target.nextElementSibling;
                                    if (fallback) fallback.style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <div 
                                className="w-16 h-16 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300"
                                style={{display: apt.medecinAvatar && apt.medecinAvatar !== '' && apt.medecinAvatar !== 'null' ? 'none' : 'flex'}}
                              >
                                👨‍⚕️
                              </div>
                            </>
                          ) : (
                            // Afficher l'avatar du patient pour les médecins/secrétaire
                            <>
                              {apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? (
                                <img 
                                  key={`patient-${apt.id}`}
                                  src={`http://localhost:5000${apt.patientAvatar}`} 
                                  alt={apt.patientNom}
                                  className="w-16 h-16 rounded-2xl object-cover shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 border-2 border-blue-200"
                                  onError={(e) => {
                                    // Masquer l'image et afficher le fallback
                                    e.target.style.display = 'none';
                                    const fallback = e.target.nextElementSibling;
                                    if (fallback) fallback.style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <div 
                                className="w-16 h-16 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300"
                                style={{display: apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? 'none' : 'flex'}}
                              >
                        {apt.patientNom.charAt(0)}
                      </div>
                            </>
                          )}
                          {/* Status indicator */}
                          <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${
                            apt.status === 'confirme' ? 'bg-green-500' : 
                            apt.status === 'en_attente' ? 'bg-yellow-500' : 'bg-blue-500'
                          }`}></div>
                        </div>
                        
                        {/* Info */}
                      <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-bold text-gray-900 text-lg">
                              <AutoTranslate text={user?.role === 'patient' ? apt.medecinNom : apt.patientNom} />
                            </h4>
                            <span className={`px-3 py-1 text-xs font-bold rounded-full ${badge.className}`}>
                        {badge.label}
                      </span>
                          </div>
                          
                          <p className="text-gray-600 font-medium mb-2 flex items-center gap-1">
                            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <AutoTranslate text={apt.motif} />
                          </p>
                          
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1 font-semibold">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              {formattedDate}
                            </span>
                            <span className="flex items-center gap-1 font-bold text-blue-600">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {time}
                            </span>
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                              </svg>
                              {apt.duree} {t('common.min')}
                            </span>
                          </div>
                        </div>

                        {/* Arrow indicator */}
                        <svg className="w-6 h-6 text-gray-300 group-hover:text-blue-600 transform group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </div>
                  </div>
                );
                })}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="relative inline-block mb-6">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-3xl flex items-center justify-center">
                    <svg className="w-12 h-12 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('appointments.noAppointments')}</h3>
                <p className="text-gray-500 mb-6">{t('common.noData')}</p>
                {user?.role === 'patient' && (
                  <a href="/dashboard/book-appointment" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-bold hover:shadow-2xl hover:scale-105 transition-all">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    {t('appointments.bookAppointment')}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
        )}
       
      </div>

      {/* Animations CSS */}
      <style jsx>{`
        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        .animate-bounce {
          animation: bounce 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
