/**
 * ============================================
 * PATIENTS PAGE - ULTRA PROFESSIONAL DESIGN
 * ============================================
 * 
 * Liste des patients avec design médical professionnel
 */

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import AutoTranslate from '../../../components/common/AutoTranslate';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';

export default function PatientsPage() {
  const { user } = useAuth();
  const { t, getMonthName } = useTranslation();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    const fetchPatients = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const usersRes = await api.get('/users');
        const allUsers = usersRes.data.data || [];
        const patientsList = allUsers.filter(u => u.role === 'patient');
        
        setPatients(patientsList);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        setError('Erreur lors du chargement des patients');
        setLoading(false);
      }
    };

    fetchPatients();
  }, [user]);

  const filteredPatients = patients.filter(patient => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      patient.nom?.toLowerCase().includes(search) ||
      patient.prenom?.toLowerCase().includes(search) ||
      patient.email?.toLowerCase().includes(search) ||
      patient.telephone?.toLowerCase().includes(search)
    );
  });

  const calculateAge = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Chargement des dossiers patients...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-6 text-red-700">
          <p className="font-semibold text-lg mb-2">❌ {t('patients.error')}</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header 
        title={
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <span>{t('patients.title')}</span>
          </div>
        }
        subtitle={t('patients.subtitle', { count: filteredPatients.length, plural: filteredPatients.length > 1 ? 's' : '' })}
      />

      <div className="p-6 max-w-7xl mx-auto">
        {/* Search Bar - Professional */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 mb-6">
          <div className="relative">
            <svg className="w-6 h-6 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder={`🔍 ${t('patients.searchPlaceholder')}`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-14 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg transition-all"
            />
          </div>
        </div>

        {/* Patients Table - Ultra Professional */}
        {filteredPatients.length > 0 ? (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            {/* Table Header */}
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-4">
              <h3 className="text-white font-bold text-xl flex items-center gap-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {t('patients.patientList')}
              </h3>
            </div>

            {/* Table Body */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b-2 border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      {t('patients.patient')}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      {t('patients.contact')}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      {t('patients.information')}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      {t('patients.location')}
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                      {t('patients.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredPatients.map((patient, index) => {
                    const age = calculateAge(patient.dateNaissance);
                    return (
                      <tr 
                        key={patient.id} 
                        className="hover:bg-blue-50 transition-colors cursor-pointer"
                        onClick={() => setSelectedPatient(patient)}
                      >
                        {/* Patient Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-4">
                            {patient.avatar && patient.avatar !== '' && patient.avatar !== 'null' ? (
                              <img 
                                src={`http://localhost:5000${patient.avatar}`}
                                alt={`${patient.prenom} ${patient.nom}`}
                                className="w-12 h-12 rounded-full object-cover border-2 border-blue-200 shadow-md"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextElementSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div 
                              className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md"
                              style={{display: patient.avatar && patient.avatar !== '' && patient.avatar !== 'null' ? 'none' : 'flex'}}
                            >
                              {patient.prenom?.charAt(0)}{patient.nom?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 text-lg">
                                <AutoTranslate text={`${patient.prenom || ''} ${patient.nom || ''}`.trim()} />
                              </p>
                              <p className="text-sm text-gray-500 flex items-center gap-1">
                                {patient.genre === 'homme' ? (
                                  <>
                                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                      <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                    </svg>
                                    {t('patients.male')}
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-4 h-4 text-pink-600" fill="currentColor" viewBox="0 0 20 20">
                                      <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                    </svg>
                                    {t('patients.female')}
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Contact Column */}
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                              <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              <span className="text-gray-700">{patient.email}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <svg className="w-4 h-4 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              <span className="font-medium text-gray-900">{patient.telephone}</span>
                            </div>
                          </div>
                        </td>

                        {/* Info Column */}
                        <td className="px-6 py-4">
                          {patient.dateNaissance && (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-sm">
                                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span className="text-gray-700">
                                  {(() => {
                                    const birthDate = new Date(patient.dateNaissance);
                                    const monthName = getMonthName(birthDate.getMonth(), false);
                                    return `${birthDate.getDate()} ${monthName} ${birthDate.getFullYear()}`;
                                  })()}
                                </span>
                              </div>
                              {age && (
                                <div className="inline-block px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-semibold">
                                  {age} {t('patients.years')}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Location Column */}
                        <td className="px-6 py-4">
                          {patient.adresse ? (
                            <div className="flex items-start gap-2 text-sm text-gray-700">
                              <svg className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              <span className="max-w-xs line-clamp-2"><AutoTranslate text={patient.adresse} /></span>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm italic">{t('patients.notSpecified')}</span>
                          )}
                        </td>

                        {/* Actions Column */}
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPatient(patient);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            {t('patients.view')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                {t('patients.displaying')} <span className="font-bold text-gray-900">{filteredPatients.length}</span> {t('patients.patient')}{filteredPatients.length > 1 ? 's' : ''}
                {searchTerm && <span> • {t('patients.filteredResults')} "{searchTerm}"</span>}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl shadow-lg border border-gray-200">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-gray-500 text-xl font-semibold mb-2">Aucun patient trouvé</p>
            <p className="text-gray-400">
              {searchTerm 
                ? 'Essayez de modifier votre recherche' 
                : 'Aucun patient enregistré dans le système'}
            </p>
          </div>
        )}
      </div>

      {/* Patient Details Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {selectedPatient.avatar && selectedPatient.avatar !== '' && selectedPatient.avatar !== 'null' ? (
                    <img 
                      src={`http://localhost:5000${selectedPatient.avatar}`}
                      alt={`${selectedPatient.prenom} ${selectedPatient.nom}`}
                      className="w-16 h-16 rounded-full object-cover border-4 border-white shadow-lg"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div 
                    className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-blue-600 font-bold text-2xl shadow-lg"
                    style={{display: selectedPatient.avatar && selectedPatient.avatar !== '' && selectedPatient.avatar !== 'null' ? 'none' : 'flex'}}
                  >
                    {selectedPatient.prenom?.charAt(0)}{selectedPatient.nom?.charAt(0)}
                  </div>
                  <div className="text-white">
                    <h3 className="text-2xl font-bold"><AutoTranslate text={`${selectedPatient.prenom || ''} ${selectedPatient.nom || ''}`.trim()} /></h3>
                    <p className="text-blue-100">{t('patients.patientFile')}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded-xl border-l-4 border-blue-600">
                  <p className="text-sm text-blue-900 font-semibold mb-1">📧 {t('patients.email')}</p>
                  <p className="text-gray-900 font-medium">{selectedPatient.email}</p>
                </div>
                <div className="p-4 bg-green-50 rounded-xl border-l-4 border-green-600">
                  <p className="text-sm text-green-900 font-semibold mb-1">📞 {t('patients.phone')}</p>
                  <p className="text-gray-900 font-medium">{selectedPatient.telephone}</p>
                </div>
                {selectedPatient.dateNaissance && (
                  <div className="p-4 bg-purple-50 rounded-xl border-l-4 border-purple-600">
                    <p className="text-sm text-purple-900 font-semibold mb-1">🎂 {t('patients.birthDate')}</p>
                    <p className="text-gray-900 font-medium">
                      {(() => {
                        const birthDate = new Date(selectedPatient.dateNaissance);
                        const monthName = getMonthName(birthDate.getMonth(), false);
                        return `${birthDate.getDate()} ${monthName} ${birthDate.getFullYear()}`;
                      })()}
                      {calculateAge(selectedPatient.dateNaissance) && (
                        <span className="ml-2 text-sm text-purple-700">({calculateAge(selectedPatient.dateNaissance)} {t('patients.years')})</span>
                      )}
                    </p>
                  </div>
                )}
                <div className="p-4 bg-pink-50 rounded-xl border-l-4 border-pink-600">
                  <p className="text-sm text-pink-900 font-semibold mb-1">👤 {t('patients.gender')}</p>
                  <p className="text-gray-900 font-medium">{selectedPatient.genre === 'homme' ? t('patients.male') : t('patients.female')}</p>
                </div>
              </div>

              {selectedPatient.adresse && (
                <div className="p-4 bg-orange-50 rounded-xl border-l-4 border-orange-600">
                  <p className="text-sm text-orange-900 font-semibold mb-1">📍 {t('patients.address')}</p>
                  <p className="text-gray-900 font-medium"><AutoTranslate text={selectedPatient.adresse} /></p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-end">
              <button
                onClick={() => setSelectedPatient(null)}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
