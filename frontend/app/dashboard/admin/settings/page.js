'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Header from '../../../../components/common/Header';

export default function CabinetSettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [holidays, setHolidays] = useState([]);
  const [newHoliday, setNewHoliday] = useState({ date: '', description: '' });
  const [toast, setToast] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  useEffect(() => {
    loadHolidays();
  }, []);

  const loadHolidays = () => {
    const stored = localStorage.getItem('cabinetHolidays');
    if (stored) {
      setHolidays(JSON.parse(stored));
    }
  };

  const saveHolidays = (updatedHolidays) => {
    localStorage.setItem('cabinetHolidays', JSON.stringify(updatedHolidays));
    setHolidays(updatedHolidays);
  };

  const handleAddHoliday = () => {
    if (!newHoliday.date || !newHoliday.description.trim()) {
      setToast({ type: 'error', message: '❌ Veuillez remplir tous les champs' });
      return;
    }

    const holiday = {
      id: Date.now().toString(),
      date: newHoliday.date,
      description: newHoliday.description.trim(),
      createdAt: new Date().toISOString()
    };

    const updated = [...holidays, holiday].sort((a, b) => new Date(a.date) - new Date(b.date));
    saveHolidays(updated);
    
    setNewHoliday({ date: '', description: '' });
    setShowAddModal(false);
    setToast({ type: 'success', message: '✅ Jour férié ajouté avec succès' });
  };

  const handleDeleteHoliday = (id) => {
    const updated = holidays.filter(h => h.id !== id);
    saveHolidays(updated);
    setToast({ type: 'success', message: '✅ Jour férié supprimé' });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header
        title="⚙️ Paramètres du Cabinet"
        subtitle="Configuration des jours fériés et fermetures"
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

      <div className="container mx-auto p-6 max-w-5xl">
        {/* En-tête avec bouton d'ajout */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-red-500 to-pink-500 p-4 rounded-xl">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Jours Fériés & Fermetures</h2>
                <p className="text-gray-600">Gérez les dates où le cabinet est fermé</p>
              </div>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Ajouter un jour férié
            </button>
          </div>
        </div>

        {/* Liste des jours fériés */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          {holidays.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-700 mb-2">Aucun jour férié configuré</h3>
              <p className="text-gray-500 mb-6">Commencez par ajouter les jours où le cabinet sera fermé</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
              >
                Ajouter le premier jour férié
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {holidays.map((holiday) => {
                const holidayDate = new Date(holiday.date);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const isPast = holidayDate < today;

                return (
                  <div
                    key={holiday.id}
                    className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                      isPast
                        ? 'bg-gray-50 border-gray-200 opacity-60'
                        : 'bg-gradient-to-r from-red-50 to-pink-50 border-red-200 hover:shadow-lg'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`p-3 rounded-xl ${isPast ? 'bg-gray-200' : 'bg-red-500'}`}>
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-bold text-gray-800">{holiday.description}</h3>
                          {isPast && (
                            <span className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full font-semibold">
                              Passé
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          📅 {new Date(holiday.date).toLocaleDateString('fr-FR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteHoliday(holiday.id)}
                      className="ml-4 p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                      title="Supprimer"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Info box */}
        <div className="mt-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
          <div className="flex gap-4">
            <div className="bg-blue-500 p-3 rounded-xl h-fit">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-blue-900 mb-2">ℹ️ Information importante</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Les jours fériés apparaîtront en <strong className="text-red-600">rouge</strong> dans le calendrier</li>
                <li>• Aucun rendez-vous ne pourra être pris ces jours-là</li>
                <li>• Cette restriction s'applique au médecin, à la secrétaire et aux patients</li>
                <li>• Les jours passés sont affichés mais grisés</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Modal d'ajout */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Ajouter un jour férié</h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewHoliday({ date: '', description: '' });
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  value={newHoliday.date}
                  onChange={(e) => setNewHoliday({ ...newHoliday, date: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description *
                </label>
                <input
                  type="text"
                  value={newHoliday.description}
                  onChange={(e) => setNewHoliday({ ...newHoliday, description: e.target.value })}
                  placeholder="Ex: Jour de l'An, Aïd al-Fitr, Fête du Travail..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:border-blue-500 focus:ring-blue-200"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewHoliday({ date: '', description: '' });
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleAddHoliday}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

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
        @keyframes scale-in {
          from {
            transform: scale(0.9);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}
