'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

export default function StatisticsPage() {
  const { user } = useAuth();
  const { t, getMonthName } = useTranslation();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    byStatus: { confirme: 0, en_attente: 0, termine: 0, annule: 0 },
    byMonth: {},
    totalPatients: 0,
    todayAppointments: 0,
    thisWeekAppointments: 0,
    thisMonthAppointments: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        const aptsRes = await api.get('/appointments');
        const allAppointments = aptsRes.data.data || [];
        
        const usersRes = await api.get('/users');
        const allUsers = usersRes.data.data || [];
        
        let appointments = allAppointments;
        if (user.role === 'medecin') {
          appointments = allAppointments.filter(apt => apt.medecinId === user.id);
        }
        
        const today = new Date().toISOString().split('T')[0];
        const todayCount = appointments.filter(apt => apt.date === today).length;
        
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        const thisWeekCount = appointments.filter(apt => {
          const aptDate = new Date(apt.date);
          return aptDate >= startOfWeek && aptDate <= endOfWeek;
        }).length;
        
        const currentMonth = now.toISOString().substring(0, 7);
        const thisMonthCount = appointments.filter(apt => 
          apt.date.startsWith(currentMonth)
        ).length;
        
        const byStatus = {
          confirme: appointments.filter(a => a.status === 'confirme').length,
          en_attente: appointments.filter(a => a.status === 'en_attente').length,
          termine: appointments.filter(a => a.status === 'termine').length,
          annule: appointments.filter(a => a.status === 'annule').length
        };
        
        const byMonth = {};
        for (let i = 5; i >= 0; i--) {
          const d = new Date();
          d.setMonth(d.getMonth() - i);
          const monthKey = d.toISOString().substring(0, 7);
          byMonth[monthKey] = appointments.filter(apt => apt.date.startsWith(monthKey)).length;
        }
        
        setStats({
          totalAppointments: appointments.length,
          byStatus,
          byMonth,
          totalPatients: allUsers.filter(u => u.role === 'patient').length,
          todayAppointments: todayCount,
          thisWeekAppointments: thisWeekCount,
          thisMonthAppointments: thisMonthCount
        });
        
        setLoading(false);
      } catch (error) {
        console.error('Erreur chargement stats:', error);
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        <div className="relative">
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-purple-200"></div>
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-t-purple-600 border-r-pink-600 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  // Données pour le graphique en donut (par statut)
  const statusChartData = {
    labels: [t('statistics.confirmed'), t('statistics.pending'), t('statistics.completed'), t('statistics.cancelled')],
    datasets: [{
      data: [
        stats.byStatus.confirme,
        stats.byStatus.en_attente,
        stats.byStatus.termine,
        stats.byStatus.annule
      ],
      backgroundColor: [
        'rgba(34, 197, 94, 0.8)',   // Vert vibrant
        'rgba(251, 191, 36, 0.8)',  // Jaune/Orange
        'rgba(59, 130, 246, 0.8)',  // Bleu
        'rgba(239, 68, 68, 0.8)'    // Rouge
      ],
      borderColor: [
        'rgba(34, 197, 94, 1)',
        'rgba(251, 191, 36, 1)',
        'rgba(59, 130, 246, 1)',
        'rgba(239, 68, 68, 1)'
      ],
      borderWidth: 3,
      hoverOffset: 15
    }]
  };

  // Données pour le graphique en barres (évolution mensuelle)
  const monthLabels = Object.keys(stats.byMonth).map(key => {
    const [year, month] = key.split('-');
    const date = new Date(year, month - 1);
    const monthName = getMonthName(date.getMonth(), true);
    return `${monthName} ${year}`;
  });

  const monthlyChartData = {
    labels: monthLabels,
    datasets: [{
      label: t('statistics.appointments'),
      data: Object.values(stats.byMonth),
      backgroundColor: 'rgba(139, 92, 246, 0.8)',
      borderColor: 'rgba(139, 92, 246, 1)',
      borderWidth: 2,
      borderRadius: 10,
      hoverBackgroundColor: 'rgba(124, 58, 237, 0.9)',
    }]
  };

  // Données pour le graphique en ligne (tendance)
  const trendChartData = {
    labels: monthLabels,
    datasets: [{
      label: t('statistics.trend'),
      data: Object.values(stats.byMonth),
      borderColor: 'rgba(236, 72, 153, 1)',
      backgroundColor: 'rgba(236, 72, 153, 0.1)',
      borderWidth: 3,
      tension: 0.4,
      fill: true,
      pointBackgroundColor: 'rgba(236, 72, 153, 1)',
      pointBorderColor: '#fff',
      pointBorderWidth: 3,
      pointRadius: 6,
      pointHoverRadius: 8,
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          font: { size: 13, weight: '600' },
          usePointStyle: true,
          pointStyle: 'circle'
        }
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Header
        title={`📊 ${t('statistics.title')}`}
        subtitle={t('statistics.subtitle')}
      />

      <div className="container mx-auto p-6 space-y-6">
        {/* KPI Cards avec animations */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Aujourd'hui */}
          <div className="group relative bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white bg-opacity-30 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <span className="text-white text-opacity-80 text-sm font-semibold">{t('statistics.today')}</span>
              </div>
              <div className="text-5xl font-bold text-white mb-2">{stats.todayAppointments}</div>
              <div className="text-white text-opacity-90 text-sm font-medium">{t('statistics.appointmentsToday')}</div>
            </div>
          </div>

          {/* Cette semaine */}
          <div className="group relative bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white bg-opacity-30 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <span className="text-white text-opacity-80 text-sm font-semibold">{t('statistics.thisWeek')}</span>
              </div>
              <div className="text-5xl font-bold text-white mb-2">{stats.thisWeekAppointments}</div>
              <div className="text-white text-opacity-90 text-sm font-medium">{t('statistics.weeklyAppointments')}</div>
            </div>
          </div>

          {/* Ce mois */}
          <div className="group relative bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white bg-opacity-30 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <span className="text-white text-opacity-80 text-sm font-semibold">{t('statistics.thisMonth')}</span>
              </div>
              <div className="text-5xl font-bold text-white mb-2">{stats.thisMonthAppointments}</div>
              <div className="text-white text-opacity-90 text-sm font-medium">{t('statistics.monthlyAppointments')}</div>
            </div>
          </div>

          {/* Total */}
          <div className="group relative bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white bg-opacity-30 p-3 rounded-xl backdrop-blur-sm">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <span className="text-white text-opacity-80 text-sm font-semibold">{t('statistics.total')}</span>
              </div>
              <div className="text-5xl font-bold text-white mb-2">{stats.totalAppointments}</div>
              <div className="text-white text-opacity-90 text-sm font-medium">{t('statistics.allAppointments')}</div>
            </div>
          </div>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Répartition par statut - Donut */}
          <div className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-3 rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">{t('statistics.statusDistribution')}</h3>
                <p className="text-sm text-gray-500">{t('statistics.statusDistributionDesc')}</p>
              </div>
            </div>
            <div className="h-80">
              <Doughnut data={statusChartData} options={chartOptions} />
            </div>
          </div>

          {/* Évolution mensuelle - Barres */}
          <div className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-3 rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">{t('statistics.monthlyEvolution')}</h3>
                <p className="text-sm text-gray-500">{t('statistics.last6Months')}</p>
              </div>
            </div>
            <div className="h-80">
              <Bar data={monthlyChartData} options={chartOptions} />
            </div>
          </div>
        </div>

        {/* Tendance - Ligne */}
        <div className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-shadow duration-300">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-gradient-to-br from-pink-500 to-rose-500 p-3 rounded-xl">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
                <h3 className="text-xl font-bold text-gray-800">{t('statistics.activityTrend')}</h3>
                <p className="text-sm text-gray-500">{t('statistics.growthAnalysis')}</p>
            </div>
          </div>
          <div className="h-80">
            <Line data={trendChartData} options={chartOptions} />
          </div>
        </div>

      </div>
    </div>
  );
}
