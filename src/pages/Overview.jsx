import React, { useState, useEffect, useMemo } from 'react';
import SummaryCards from '../components/SummaryCards.jsx';
import FireMap from '../components/FireMap.jsx';
import IncidentPanel from '../components/IncidentPanel.jsx';
import Filters from '../components/Filters.jsx';
import Analytics from '../components/Analytics.jsx';
import RecentIncidents from '../components/RecentIncidents.jsx';
import { getIncidents } from '../api/incidents.js';
import { IS_DEMO_MODE } from '../api/config.js';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function Overview({ onNavigate, onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const fetchBackendData = async () => {
    if (IS_DEMO_MODE) {
      setIncidents(dummyIncidents);
      if (dummyIncidents.length > 0) setSelectedIncidentId(dummyIncidents[0].id);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getIncidents({ limit: 100 });
      const list = Array.isArray(data) ? data : [];
      setIncidents(list);
      if (list.length > 0) {
        setSelectedIncidentId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to load incidents from API backend:', err);
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackendData();
  }, []);

  // Filtered dataset
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const riskLvl = inc.risk_level || inc.riskLevel || (inc.status === 'HIGH RISK' ? 'HIGH' : 'LOW');
      const incClass = inc.classification || 'Other Thermal Anomaly';
      const incState = inc.state || 'Gujarat';
      const incStatus = inc.review_status || inc.status || 'NEEDS_REVIEW';

      if (selectedRisk !== 'ALL' && riskLvl !== selectedRisk && inc.status !== selectedRisk) return false;
      if (selectedClassification !== 'ALL' && incClass !== selectedClassification) return false;
      if (selectedStatus !== 'ALL' && incStatus !== selectedStatus && inc.status !== selectedStatus) return false;
      if (selectedRegion !== 'ALL' && incState !== selectedRegion) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const incIdStr = String(inc.incident_code || inc.id || '').toLowerCase();
        const locStr = String(inc.location || '').toLowerCase();
        if (!incIdStr.includes(q) && !locStr.includes(q)) return false;
      }
      return true;
    });
  }, [incidents, searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion, selectedDate]);

  // Selected incident object
  const selectedIncident = useMemo(() => {
    if (!selectedIncidentId) return filteredIncidents[0] || null;
    return filteredIncidents.find(i => (i.id === selectedIncidentId || i.incident_id === selectedIncidentId || i.incident_code === selectedIncidentId)) || filteredIncidents[0] || null;
  }, [selectedIncidentId, filteredIncidents]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRisk('ALL');
    setSelectedClassification('ALL');
    setSelectedStatus('ALL');
    setSelectedRegion('ALL');
    setSelectedDate('ALL');
    if (incidents.length > 0) setSelectedIncidentId(incidents[0].id);
    if (onShowToast) onShowToast('Reset all filters');
  };

  const handleReviewUpdated = (incId, newStatus) => {
    setIncidents(prev => prev.map(inc => (inc.id === incId ? { ...inc, review_status: newStatus } : inc)));
  };

  return (
    <div className="page-view overview-page">
      {/* Live / Demo Mode Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        <div>
          {IS_DEMO_MODE ? (
            <span style={{ color: '#f97316', fontWeight: 700 }}>🟠 DEMO DATA (Offline Mode)</span>
          ) : incidents.some(i => i.source === 'NASA_FIRMS') ? (
            <span style={{ color: '#10b981', fontWeight: 700 }}>🟢 LIVE NASA FIRMS DATA (MODIS & VIIRS Telemetry)</span>
          ) : (
            <span style={{ color: '#eab308', fontWeight: 700 }}>🟡 DEMO SATELLITE DATA (Prototype Telemetry)</span>
          )}
        </div>
        <div>
          <button className="btn btn-sm" onClick={fetchBackendData}>
            ↻ Refresh Data
          </button>
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🔄</div>
          <div style={{ fontWeight: 700, color: 'var(--color-primary-light)' }}>Loading incident intelligence...</div>
        </div>
      )}

      {error && !loading && (
        <div style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', marginBottom: '1rem', color: '#ef4444' }}>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '0.4rem' }}>⚠️ {error}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-color)', marginBottom: '0.8rem' }}>
            Check if the FastAPI backend server is running at <code>http://localhost:8000</code>.
          </div>
          <button className="btn btn-danger" onClick={fetchBackendData}>
            Retry Connection
          </button>
        </div>
      )}

      {!loading && !error && incidents.length === 0 && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>📌</div>
          <div style={{ fontWeight: 700 }}>No incidents found.</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Run satellite ingestion or clear active filters.</div>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Summary Cards */}
          <SummaryCards
            incidents={incidents}
            selectedRiskFilter={selectedRisk}
            setSelectedRiskFilter={setSelectedRisk}
            onShowToast={onShowToast}
          />

          {/* Search & Filter Bar */}
          <Filters
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedRisk={selectedRisk}
            setSelectedRisk={setSelectedRisk}
            selectedClassification={selectedClassification}
            setSelectedClassification={setSelectedClassification}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            selectedRegion={selectedRegion}
            setSelectedRegion={setSelectedRegion}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            onResetFilters={handleResetFilters}
            onShowToast={onShowToast}
          />

          {/* Main Command Grid: India Map + Incident Intelligence Panel */}
          <div className="main-content-grid">
            <FireMap
              incidents={filteredIncidents}
              facilities={monitoredFacilities}
              selectedIncidentId={selectedIncident ? selectedIncident.id : null}
              onSelectIncident={setSelectedIncidentId}
              theme={theme}
              onShowToast={onShowToast}
            />
            <IncidentPanel
              incident={selectedIncident}
              onShowToast={onShowToast}
              onReviewUpdated={handleReviewUpdated}
            />
          </div>

          {/* Compact Telemetry Analytics */}
          <Analytics incidents={incidents} theme={theme} />

          {/* Recent Incidents Data Table */}
          <RecentIncidents
            incidents={filteredIncidents}
            selectedIncidentId={selectedIncident ? selectedIncident.id : null}
            onSelectIncident={setSelectedIncidentId}
            onShowToast={onShowToast}
          />
        </>
      )}
    </div>
  );
}
