/**
 * ============================================
 * REPORTS PAGE
 * ============================================
 * 
 * Page de génération de rapports avec XSLT
 * Vues multiples, filtres avancés, exports
 */

'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import XSLTViewer from '../../components/XSLTViewer';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import api from '../../utils/api';
import toast from 'react-hot-toast';

export default function ReportsPage() {
  const { user, loading: authLoading } = useRequireAuth(['admin', 'secretaire', 'medecin']);
  const { t } = useTranslation();

  // State
  const [selectedView, setSelectedView] = useState('list');
  const [filters, setFilters] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointments, setSelectedAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);

  // View options
  const viewOptions = [
    {
      id: 'list',
      icon: '📋',
      title: t('reports.listView'),
      description: t('reports.listViewDesc'),
    },
    {
      id: 'calendar',
      icon: '📅',
      title: t('reports.calendarView'),
      description: t('reports.calendarViewDesc'),
    },
  ];

  /**
   * Fetch initial data
   */
  useEffect(() => {
    if (!authLoading && user) {
      fetchDoctors();
      fetchPatients();
      fetchAppointments();
      fetchStats();
    }
  }, [authLoading, user]);

  const fetchDoctors = async () => {
    try {
      const response = await api.get('/users?role=medecin');
      setDoctors(response.data.data || []);
    } catch (err) {
      console.error('Error fetching doctors:', err);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await api.get('/users?role=patient');
      setPatients(response.data.data || []);
    } catch (err) {
      console.error('Error fetching patients:', err);
    }
  };

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments');
      setAppointments(response.data.data || []);
    } catch (err) {
      console.error('Error fetching appointments:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/appointments');
      const data = response.data.data || [];
      
      const stats = {
        total: data.length,
        byStatus: {
          confirme: data.filter(a => a.status === 'confirme').length,
          en_attente: data.filter(a => a.status === 'en_attente').length,
          annule: data.filter(a => a.status === 'annule').length,
          termine: data.filter(a => a.status === 'termine').length,
        },
        averageDuration: data.reduce((sum, a) => sum + parseInt(a.duree || 30), 0) / data.length || 0,
        topDoctor: getMostRequestedDoctor(data),
      };
      
      setStats(stats);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const getMostRequestedDoctor = (appointments) => {
    const counts = {};
    appointments.forEach(a => {
      counts[a.medecinId] = (counts[a.medecinId] || 0) + 1;
    });
    const topId = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const doctor = doctors.find(d => d.id === topId);
    return doctor ? `${doctor.prenom} ${doctor.nom}` : 'N/A';
  };

  /**
   * Handle filter change
   */
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  /**
   * Apply filters
   */
  const applyFilters = () => {
    toast.success(t('reports.filtersApplied'));
  };

  /**
   * Reset filters
   */
  const resetFilters = () => {
    setFilters({});
    toast.success(t('reports.filtersReset'));
  };

  /**
   * Export custom selection
   */
  const exportCustomSelection = async () => {
    if (selectedAppointments.length === 0) {
      toast.error(t('reports.selectAppointments'));
      return;
    }

    try {
      toast.loading(t('reports.generatingPDF'));

      const response = await api.post('/xslt/appointments/custom/pdf', {
        appointmentIds: selectedAppointments,
      }, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `rendez-vous-selection-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(t('reports.pdfDownloaded'));
    } catch (err) {
      console.error('Error exporting custom selection:', err);
      toast.dismiss();
      toast.error(t('reports.exportError'));
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="spinner w-12 h-12" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('reports.title')}</h1>
        <p className="text-gray-600 mt-2">{t('reports.subtitle')}</p>
      </div>

      {/* View Selection */}
      <Card title={t('reports.selectView')}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {viewOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setSelectedView(option.id)}
              className={`p-6 rounded-lg border-2 transition-all ${
                selectedView === option.id
                  ? 'border-primary-500 bg-primary-50 shadow-lg'
                  : 'border-gray-200 hover:border-primary-300 hover:shadow-md'
              }`}
            >
              <div className="flex items-center gap-4">
                <span className="text-4xl">{option.icon}</span>
                <div className="text-left">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {option.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {option.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Advanced Filters */}
      <Card title={t('reports.filters')}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label={t('appointments.status')}
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            options={[
              { value: '', label: t('common.all') },
              { value: 'confirme', label: t('appointments.confirmed') },
              { value: 'en_attente', label: t('appointments.pending') },
              { value: 'annule', label: t('appointments.cancelled') },
              { value: 'termine', label: t('appointments.completed') },
            ]}
          />

          <Select
            label={t('appointments.doctor')}
            value={filters.medecinId || ''}
            onChange={(e) => handleFilterChange('medecinId', e.target.value)}
            options={[
              { value: '', label: t('common.all') },
              ...doctors.map(d => ({ value: d.id, label: `${d.prenom} ${d.nom}` })),
            ]}
          />

          <Select
            label={t('appointments.patient')}
            value={filters.patientId || ''}
            onChange={(e) => handleFilterChange('patientId', e.target.value)}
            options={[
              { value: '', label: t('common.all') },
              ...patients.map(p => ({ value: p.id, label: `${p.prenom} ${p.nom}` })),
            ]}
          />

          <div className="flex items-end gap-2">
            <Button variant="primary" onClick={applyFilters} className="flex-1">
              {t('common.apply')}
            </Button>
            <Button variant="outline" onClick={resetFilters}>
              {t('common.reset')}
            </Button>
          </div>
        </div>
      </Card>

      {/* XSLT Viewer */}
      <XSLTViewer view={selectedView} filters={filters} />

      {/* Custom Exports */}
      <Card title={t('reports.customExport')}>
        <div className="space-y-4">
          <p className="text-gray-600">{t('reports.selectAppointmentsToExport')}</p>
          
          <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
            {appointments.map((appointment) => (
              <label
                key={appointment.id}
                className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
              >
                <input
                  type="checkbox"
                  checked={selectedAppointments.includes(appointment.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedAppointments(prev => [...prev, appointment.id]);
                    } else {
                      setSelectedAppointments(prev => prev.filter(id => id !== appointment.id));
                    }
                  }}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <span className="text-sm text-gray-900">
                  {appointment.dateHeure} - {appointment.patientNom} / {appointment.medecinNom}
                </span>
              </label>
            ))}
          </div>

          <Button
            variant="primary"
            onClick={exportCustomSelection}
            disabled={selectedAppointments.length === 0}
          >
            {t('reports.exportSelection')} ({selectedAppointments.length})
          </Button>
        </div>
      </Card>

      {/* Statistics */}
      {stats && (
        <Card title={t('reports.statistics')}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary-600">{stats.total}</div>
              <div className="text-sm text-gray-600 mt-1">{t('reports.totalAppointments')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-success">{stats.byStatus.confirme}</div>
              <div className="text-sm text-gray-600 mt-1">{t('appointments.confirmed')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-warning">{stats.byStatus.en_attente}</div>
              <div className="text-sm text-gray-600 mt-1">{t('appointments.pending')}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-danger">{stats.byStatus.annule}</div>
              <div className="text-sm text-gray-600 mt-1">{t('appointments.cancelled')}</div>
            </div>
          </div>
        </Card>
      )}

      {/* Explanation */}
      <Card title={t('reports.howItWorks')}>
        <button
          onClick={() => setShowExplanation(!showExplanation)}
          className="flex items-center justify-between w-full text-left"
        >
          <span className="font-medium text-gray-900">{t('reports.processExplanation')}</span>
          <svg
            className={`w-5 h-5 transition-transform ${showExplanation ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showExplanation && (
          <div className="mt-4 space-y-4 text-gray-600">
            <p>{t('reports.step1')}</p>
            <pre className="bg-gray-50 p-4 rounded-lg text-xs overflow-x-auto">
{`XML (données) → XSLT (transformation) → HTML (affichage) → PDF (export)
              ↓
   appointments.xml    appointments-list.xslt    Tableau HTML    Puppeteer
              ↓                                        ↓
   Médecin, Patient,                          <table>...</table>
   Date, Motif...                                     ↓
                                                 rapport.pdf`}
            </pre>
            <p>{t('reports.step2')}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
