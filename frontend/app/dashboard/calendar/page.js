/**
 * ============================================
 * CALENDAR PAGE - Vue Calendrier avec Indisponibilités
 * ============================================
 * 
 * Calendrier complet pour médecins avec gestion des indisponibilités
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import AutoTranslate from '../../../components/common/AutoTranslate';

export default function CalendarPage() {
  const { user } = useAuth();
  const { t, getDayName, getMonthName } = useTranslation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showUnavailableModal, setShowUnavailableModal] = useState(false);
  const [unavailableForm, setUnavailableForm] = useState({
    startDate: '',
    endDate: '',
    startTime: '08:00',
    endTime: '18:00',
    reason: '',
  });
  const [allUsers, setAllUsers] = useState([]);

  // Fetch appointments, unavailable dates, and holidays
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        // Fetch appointments
        const appointmentsRes = await api.get('/appointments');
        const allAppointments = appointmentsRes.data.data || [];
        
        // Fetch users to enrich appointments
        const usersRes = await api.get('/users');
        const usersData = usersRes.data.data || [];
        setAllUsers(usersData);
        
        // Fetch holidays
        try {
          const holidaysRes = await api.get('/holidays');
          setHolidays(holidaysRes.data.data || []);
        } catch (error) {
          console.error('Error fetching holidays:', error);
          setHolidays([]);
        }
        
        // Create user lookup map
        const userMap = {};
        usersData.forEach(u => {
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
            medecinNom: `Dr. ${medecin.nom || 'Inconnu'}`,
            medecinAvatar: medecin.avatar || null,
            specialite: medecin.specialite || 'Généraliste',
          };
        });
        
        // Filter by role and exclude cancelled appointments
        let filteredAppointments = enrichedAppointments.filter(apt => apt.status !== 'annule');
        
        if (user.role === 'medecin') {
          filteredAppointments = filteredAppointments.filter(apt => apt.medecinId === user.id);
        } else if (user.role === 'patient') {
          filteredAppointments = filteredAppointments.filter(apt => apt.patientId === user.id);
        } else if (user.role === 'secretaire') {
          // Secrétaire voit tous les RDV (sauf annulés)
          filteredAppointments = filteredAppointments;
        }
        
        setAppointments(filteredAppointments);
        
        // Fetch unavailable dates from localStorage
        // For patients and secretaire, get doctor's unavailable dates
        let unavailableKey = `unavailable_${user.id}`;
        
        // For patients and secretaire, get the main doctor's unavailable dates
        if (user.role === 'patient' || user.role === 'secretaire') {
          // Get the first medecin's ID (or specific doctor)
          const medecins = usersData.filter(u => u.role === 'medecin');
          if (medecins.length > 0) {
            unavailableKey = `unavailable_${medecins[0].id}`;
          }
        }
        
        const saved = localStorage.getItem(unavailableKey);
        if (saved) {
          setUnavailableDates(JSON.parse(saved));
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Get days in month
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek, year, month };
  };

  // Format date to YYYY-MM-DD without timezone issues
  const formatDateLocal = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Get appointments for a specific date
  const getAppointmentsForDate = (date) => {
    const dateStr = formatDateLocal(date);
    return appointments.filter(apt => apt.date === dateStr);
  };

  // Check if date is unavailable
  const isDateUnavailable = (date) => {
    const dateStr = formatDateLocal(date);
    return unavailableDates.some(unavailable => {
      const start = unavailable.startDate;
      const end = unavailable.endDate;
      return dateStr >= start && dateStr <= end;
    });
  };

  // Check if date is a holiday
  const isDateHoliday = (date) => {
    const dateStr = formatDateLocal(date);
    return holidays.some(holiday => {
      const start = holiday.dateDebut;
      const end = holiday.dateFin;
      return dateStr >= start && dateStr <= end;
    });
  };

  // Get holidays for a specific date
  const getHolidaysForDate = (date) => {
    const dateStr = formatDateLocal(date);
    return holidays.filter(holiday => {
      const start = holiday.dateDebut;
      const end = holiday.dateFin;
      return dateStr >= start && dateStr <= end;
    });
  };

  // Get all unavailable periods for a date
  const getUnavailablePeriodsForDate = (date) => {
    const dateStr = formatDateLocal(date);
    return unavailableDates.filter(unavailable => {
      const start = unavailable.startDate;
      const end = unavailable.endDate;
      return dateStr >= start && dateStr <= end;
    });
  };

  // Check if date is in the past
  const isDatePast = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    return checkDate < today;
  };

  // Add unavailable period
  const handleAddUnavailable = () => {
    if (!unavailableForm.startDate || !unavailableForm.endDate) {
      alert('Veuillez remplir les dates');
      return;
    }

    // IMPORTANT: Check if there are appointments in this period
    const startDate = new Date(unavailableForm.startDate);
    const endDate = new Date(unavailableForm.endDate);
    
    const conflictingAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate >= startDate && aptDate <= endDate;
    });

    if (conflictingAppointments.length > 0) {
      alert(`❌ Impossible de marquer cette période comme indisponible!\n\nVous avez ${conflictingAppointments.length} rendez-vous prévu(s) dans cette période:\n\n${conflictingAppointments.map(apt => `• ${apt.date} à ${apt.heure} - ${apt.patientNom}`).join('\n')}\n\nVeuillez d'abord annuler ou déplacer ces rendez-vous.`);
      return;
    }

    const newUnavailable = {
      id: Date.now().toString(),
      startDate: unavailableForm.startDate,
      endDate: unavailableForm.endDate,
      startTime: unavailableForm.startTime,
      endTime: unavailableForm.endTime,
      reason: unavailableForm.reason || 'Indisponible',
      medecinId: user.id,
    };

    const updated = [...unavailableDates, newUnavailable];
    setUnavailableDates(updated);
    localStorage.setItem(`unavailable_${user.id}`, JSON.stringify(updated));

    setShowUnavailableModal(false);
    setUnavailableForm({ startDate: '', endDate: '', startTime: '08:00', endTime: '18:00', reason: '' });
  };

  // Remove unavailable period
  const handleRemoveUnavailable = (id) => {
    const updated = unavailableDates.filter(u => u.id !== id);
    setUnavailableDates(updated);
    localStorage.setItem(`unavailable_${user.id}`, JSON.stringify(updated));
  };

  // Navigate months
  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentDate);
  // Use translated month and day names
  const monthName = getMonthName(month, false);
  const dayNames = [0, 1, 2, 3, 4, 5, 6].map(i => getDayName(i, true));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <Header 
        title={t('calendar.title')} 
        subtitle={t('calendar.subtitle')}
      />

      <div className="p-6">
        {/* Calendar Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {monthName} {year}
            </h2>
            <div className="flex items-center gap-4">
              {user?.role === 'medecin' && (
                <button
                  onClick={() => setShowUnavailableModal(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  ➕ Ajouter Indisponibilité
                </button>
              )}
              <div className="flex gap-2">
                <button
                  onClick={previousMonth}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  ←
                </button>
                <button
                  onClick={nextMonth}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  →
                </button>
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {/* Day names */}
            {dayNames.map(day => (
              <div key={day} className="text-center font-semibold text-gray-600 py-2">
                {day}
              </div>
            ))}

            {/* Empty cells for days before month starts */}
            {Array.from({ length: startingDayOfWeek }).map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square" />
            ))}

            {/* Days of month */}
            {Array.from({ length: daysInMonth }).map((_, index) => {
              const day = index + 1;
              const date = new Date(year, month, day);
              const dateAppointments = getAppointmentsForDate(date);
              const isUnavailable = isDateUnavailable(date);
              const isHoliday = isDateHoliday(date);
              const isWeekend = date.getDay() === 0 || date.getDay() === 6; // 0 = Dimanche, 6 = Samedi
              const isToday = new Date().toDateString() === date.toDateString();

              return (
                <div
                  key={day}
                  onClick={() => !isWeekend && setSelectedDate(date)}
                  className={`min-h-[100px] border rounded-xl p-3 transition-all ${
                    isWeekend ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-md'
                  } ${
                    isToday && !isWeekend ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-sm' : 'border-gray-200 bg-white'
                  } ${
                    isWeekend ? 'bg-red-50 border-red-300' : ''
                  } ${
                    isHoliday && !isWeekend ? 'bg-gradient-to-br from-red-100 to-red-200 border-red-400 border-2' : ''
                  } ${
                    isUnavailable && !isHoliday && !isWeekend ? 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-300' : ''
                  } ${
                    selectedDate?.toDateString() === date.toDateString() && !isWeekend ? 'ring-2 ring-blue-500 shadow-lg' : ''
                  }`}
                >
                  <div className={`text-sm font-bold mb-2 ${
                    isWeekend ? 'text-red-600' :
                    isToday ? 'text-blue-700' : 
                    isHoliday ? 'text-red-700' : 
                    'text-gray-900'
                  }`}>
                    {day}
                    {isWeekend && <span className="ml-1 text-xs text-red-600">({t('calendar.weekend')})</span>}
                  </div>
                  {isUnavailable && (
                    <div className="space-y-1">
                      {getUnavailablePeriodsForDate(date).map((unavailableInfo, idx) => (
                        <div key={idx} className="text-xs text-red-700 font-semibold bg-red-200 px-2 py-1 rounded-full flex items-center gap-1">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                          </svg>
                          {unavailableInfo.startTime}-{unavailableInfo.endTime}
                        </div>
                      ))}
                    </div>
                  )}
                  {dateAppointments.length > 0 && !isUnavailable && (
                    <div className="space-y-1">
                      {dateAppointments.slice(0, 2).map((apt, idx) => (
                        <div
                          key={idx}
                          className={`text-xs px-2 py-1 rounded-md font-medium ${
                            apt.status === 'confirme' ? 'bg-green-100 text-green-800' :
                            apt.status === 'en_attente' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {apt.heure}
                        </div>
                      ))}
                      {dateAppointments.length > 2 && (
                        <div className="text-xs text-blue-600 font-semibold">
                          +{dateAppointments.length - 2} autres
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details */}
        {selectedDate && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">
                📅 {selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </h3>
              <button
                onClick={() => setSelectedDate(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            
            {isDateHoliday(selectedDate) ? (
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-red-100 to-red-200 border-l-4 border-red-600 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className="text-red-600">
                      <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-red-900 text-lg mb-2">Jour Férié</p>
                      <p className="text-red-700 mb-4">Cette date est marquée comme jour férié:</p>
                      
                      <div className="space-y-3">
                        {getHolidaysForDate(selectedDate).map((holiday, idx) => (
                          <div key={idx} className="bg-white rounded-lg p-4 border-2 border-red-400">
                            <p className="text-red-900 font-bold text-lg mb-1">
                              {holiday.nom}
                            </p>
                            {holiday.description && (
                              <p className="text-red-700 text-sm mb-2">
                                {holiday.description}
                              </p>
                            )}
                            <p className="text-red-600 text-xs">
                              Du {new Date(holiday.dateDebut).toLocaleDateString('fr-FR')} au {new Date(holiday.dateFin).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : isDateUnavailable(selectedDate) ? (
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-red-50 to-red-100 border-l-4 border-red-500 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className="text-red-600">
                      <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-red-900 text-lg mb-2">Date indisponible</p>
                      <p className="text-red-700 mb-4">Vous avez marqué cette date comme indisponible avec {getUnavailablePeriodsForDate(selectedDate).length} créneau(x):</p>
                      
                      <div className="space-y-3">
                        {getUnavailablePeriodsForDate(selectedDate).map((unavailableInfo, idx) => (
                          <div key={idx} className="bg-white rounded-lg p-4 border-2 border-red-300">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-1 bg-red-200 text-red-800 rounded-full text-xs font-bold">
                                Créneau #{idx + 1}
                              </span>
                            </div>
                            <p className="text-red-800 font-bold text-lg mb-1">
                              ⏰ {unavailableInfo.startTime} - {unavailableInfo.endTime}
                            </p>
                            {unavailableInfo.reason && (
                              <p className="text-red-600 text-sm flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                {unavailableInfo.reason}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {getAppointmentsForDate(selectedDate).length > 0 ? (
                  getAppointmentsForDate(selectedDate).map(apt => (
                    <div key={apt.id} className="border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-white rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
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
                            className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-400 rounded-full flex items-center justify-center text-white text-lg font-bold"
                            style={{display: apt.patientAvatar && apt.patientAvatar !== '' && apt.patientAvatar !== 'null' ? 'none' : 'flex'}}
                          >
                            {apt.patientNom.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-lg"><AutoTranslate text={apt.patientNom} /></p>
                            <p className="text-sm text-gray-600"><AutoTranslate text={apt.medecinNom} /> • <AutoTranslate text={apt.specialite} /></p>
                          </div>
                        </div>
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                          apt.status === 'confirme' ? 'bg-green-500 text-white' :
                          apt.status === 'en_attente' ? 'bg-yellow-500 text-white' :
                          apt.status === 'annule' ? 'bg-red-500 text-white' :
                          'bg-gray-500 text-white'
                        }`}>
                          {apt.status === 'confirme' ? t('appointments.confirmed') :
                           apt.status === 'en_attente' ? t('appointments.pending') :
                           apt.status === 'annule' ? t('appointments.cancelled') : t('appointments.completed')}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mb-3">
                        <div className="flex items-center gap-2 text-gray-700">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="font-semibold">{apt.heure}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          <span className="font-semibold">{apt.duree} {t('common.min')}</span>
                        </div>
                      </div>
                      
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <p className="text-sm font-semibold text-gray-700 mb-1">Motif:</p>
                        <p className="text-gray-900">{apt.motif}</p>
                      </div>
                      
                      {apt.notes && (
                        <div className="mt-3 bg-yellow-50 rounded-lg p-3 border border-yellow-200">
                          <p className="text-xs font-semibold text-yellow-800 mb-1">📝 {t('appointments.notes')}:</p>
                          <p className="text-sm text-yellow-900"><AutoTranslate text={apt.notes} /></p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">📭</div>
                    <p className="text-gray-500 text-lg font-medium">Aucun rendez-vous ce jour</p>
                    <p className="text-gray-400 text-sm mt-2">Cette journée est libre</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Unavailable Periods List */}
        {user?.role === 'medecin' && unavailableDates.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
              </svg>
              {t('calendar.myUnavailability')} ({unavailableDates.length})
            </h3>
            <div className="space-y-3">
              {unavailableDates.sort((a, b) => {
                // Sort by start date (most recent first)
                return new Date(b.startDate) - new Date(a.startDate);
              }).map((unavailable, index) => (
                <div key={unavailable.id} className="flex items-start justify-between p-4 bg-gradient-to-r from-red-50 to-red-100 border-l-4 border-red-500 rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-red-200 text-red-800 rounded-full text-xs font-bold">
                        #{unavailableDates.length - index}
                      </span>
                      <p className="font-bold text-gray-900">
                        {new Date(unavailable.startDate).toLocaleDateString('fr-FR', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                        {unavailable.startDate !== unavailable.endDate && (
                          <> → {new Date(unavailable.endDate).toLocaleDateString('fr-FR', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}</>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-700 mb-1">
                      <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-semibold">Horaire: {unavailable.startTime} - {unavailable.endTime}</span>
                    </div>
                    {unavailable.reason && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>{unavailable.reason}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveUnavailable(unavailable.id)}
                    className="ml-4 p-2 text-red-600 hover:bg-red-200 rounded-lg transition-colors"
                    title="Supprimer cette période"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Unavailable Modal */}
      {showUnavailableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('calendar.addUnavailabilityTitle')}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('calendar.startDate')}</label>
                <input
                  type="date"
                  value={unavailableForm.startDate}
                  onChange={(e) => setUnavailableForm({ ...unavailableForm, startDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('calendar.endDate')}</label>
                <input
                  type="date"
                  value={unavailableForm.endDate}
                  onChange={(e) => setUnavailableForm({ ...unavailableForm, endDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('calendar.startTime')}</label>
                  <input
                    type="time"
                    value={unavailableForm.startTime}
                    onChange={(e) => setUnavailableForm({ ...unavailableForm, startTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('calendar.endTime')}</label>
                  <input
                    type="time"
                    value={unavailableForm.endTime}
                    onChange={(e) => setUnavailableForm({ ...unavailableForm, endTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('calendar.reason')}</label>
                <input
                  type="text"
                  value={unavailableForm.reason}
                  onChange={(e) => setUnavailableForm({ ...unavailableForm, reason: e.target.value })}
                  placeholder={t('calendar.reasonPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowUnavailableModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleAddUnavailable}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                {t('calendar.add')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
