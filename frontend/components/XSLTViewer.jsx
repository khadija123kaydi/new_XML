/**
 * ============================================
 * XSLT VIEWER COMPONENT
 * ============================================
 * 
 * Affiche les transformations XSLT (HTML)
 * Permet de télécharger en PDF et d'imprimer
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import api from '../utils/api';
import toast from 'react-hot-toast';
import Button from './common/Button';

export default function XSLTViewer({ view = 'list', filters = {} }) {
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const iframeRef = useRef(null);
  const { t } = useTranslation();

  /**
   * Fetch XSLT content from API
   */
  const fetchXSLTContent = async () => {
    try {
      setLoading(true);
      setError(null);

      // Build query params
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.medecinId) params.append('medecinId', filters.medecinId);
      if (filters.patientId) params.append('patientId', filters.patientId);
      if (filters.dateStart) params.append('dateStart', filters.dateStart);
      if (filters.dateEnd) params.append('dateEnd', filters.dateEnd);

      const endpoint = view === 'calendar' 
        ? '/xslt/appointments/calendar' 
        : '/xslt/appointments/html';

      const queryString = params.toString();
      const url = queryString ? `${endpoint}?${queryString}` : endpoint;

      const response = await api.get(url);
      
      setHtmlContent(response.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching XSLT content:', err);
      setError(err.response?.data?.message || 'Failed to load report');
      setLoading(false);
      toast.error(t('errors.loadFailed'));
    }
  };

  /**
   * Download as PDF
   */
  const downloadPDF = async () => {
    try {
      toast.loading(t('reports.generatingPDF'));

      // Build query params
      const params = new URLSearchParams();
      params.append('type', view === 'calendar' ? 'calendar' : 'list');
      if (filters.status) params.append('status', filters.status);
      if (filters.medecinId) params.append('medecinId', filters.medecinId);
      if (filters.patientId) params.append('patientId', filters.patientId);
      if (filters.dateStart) params.append('dateStart', filters.dateStart);
      if (filters.dateEnd) params.append('dateEnd', filters.dateEnd);

      const response = await api.get(`/xslt/appointments/pdf?${params.toString()}`, {
        responseType: 'blob',
      });

      // Create download link
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `rendez-vous-${view}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(t('reports.pdfDownloaded'));
    } catch (err) {
      console.error('Error downloading PDF:', err);
      toast.dismiss();
      toast.error(t('reports.pdfError'));
    }
  };

  /**
   * Print content
   */
  const printContent = () => {
    if (iframeRef.current) {
      try {
        const iframe = iframeRef.current;
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.error('Error printing:', err);
        toast.error(t('reports.printError'));
      }
    }
  };

  // Fetch content on mount and when filters/view change
  useEffect(() => {
    fetchXSLTContent();
  }, [view, JSON.stringify(filters)]);

  return (
    <div className="xslt-viewer">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-900">
              {view === 'calendar' ? t('reports.calendarView') : t('reports.listView')}
            </h3>
            <span className="badge badge-info">XSLT</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={fetchXSLTContent}
              disabled={loading}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              }
            >
              {t('common.refresh')}
            </Button>

            {/* Print Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={printContent}
              disabled={loading || !!error}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
              }
            >
              {t('reports.print')}
            </Button>

            {/* Download PDF Button */}
            <Button
              variant="primary"
              size="sm"
              onClick={downloadPDF}
              disabled={loading || !!error}
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              }
            >
              {t('reports.downloadPDF')}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative">
        {loading && (
          <div className="flex items-center justify-center h-96 bg-gray-50">
            <div className="text-center">
              <div className="spinner w-12 h-12 mb-4 mx-auto" />
              <p className="text-gray-600">{t('common.loading')}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center h-96 bg-red-50">
            <div className="text-center max-w-md">
              <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {t('errors.errorOccurred')}
              </h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <Button variant="primary" onClick={fetchXSLTContent}>
                {t('common.retry')}
              </Button>
            </div>
          </div>
        )}

        {!loading && !error && (
          <iframe
            ref={iframeRef}
            srcDoc={htmlContent}
            className="w-full border-0"
            style={{ 
              minHeight: '800px',
              backgroundColor: '#ffffff',
            }}
            title="XSLT Report"
          />
        )}
      </div>
    </div>
  );
}
