import React, { useState, useEffect } from 'react';
import FireMap from '../components/FireMap.jsx';
import { getIncidents } from '../api/incidents.js';
import { getFireObservations } from '../api/observations.js';
import { POLL_INTERVAL_MS, IS_DEMO_MODE } from '../api/config.js';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function LiveMonitoring({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [observations, setObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchData = async () => {
    if (IS_DEMO_MODE) {
      setIncidents(dummyIncidents);
      if (dummyIncidents.length > 0) setSelectedIncidentId(dummyIncidents[0].id);
      setLoading(false);
      setLastUpdated(new Date());
      return;
    }

    try {
      const [incData, obsData] = await Promise.all([
        getIncidents({ limit: 50 }).catch(() => []),
        getFireObservations({ limit: 50 }).catch(() => [])
      ]);

      const incList = Array.isArray(incData) ? incData : [];
      const obsList = Array.isArray(obsData) ? obsData : [];

      setIncidents(incList);
      setObservations(obsList);
      if (incList.length > 0 && !selectedIncidentId) {
        setSelectedIncidentId(incList[0].id);
      }
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch live monitoring data:', err);
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Periodic polling
  useEffect(() => {
    if (!autoRefresh || IS_DEMO_MODE) return;
    const interval = setInterval(() => {
      fetchData();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const activeCount = incidents.length;
  const highRiskCount = incidents.filter(i => i.risk_level === 'HIGH' || i.risk_level === 'CRITICAL' || (i.risk_score || 0) >= 60).length;
  const needsReviewCount = incidents.filter(i => i.review_status === 'NEEDS_REVIEW' || i.status === 'NEEDS REVIEW').length;
  const obsCount = observations.length || incidents.length;

  return (
    <div className="page-view live-monitoring-page">
      {/* Header Bar */}
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">
            <span>📡 Live Monitoring</span>
            <span className="live-pill">
              <span className="pulse-dot high-risk"></span> LIVE BACKEND FEED
            </span>
          </h1>
          <p className="page-subtitle">Near-real-time satellite thermal activity • Live data: latest backend refresh ({lastUpdated.toLocaleTimeString()})</p>
        </div>

        <div className="header-actions">
          <div className="auto-refresh-badge" style={{ cursor: 'pointer' }} onClick={() => setAutoRefresh(!autoRefresh)}>
            <span className={`pulse-dot ${autoRefresh ? 'online' : ''}`}></span>
            <span>Auto-Refresh: {autoRefresh ? `ACTIVE (${POLL_INTERVAL_MS/1000}s)` : 'PAUSED'}</span>
          </div>
          <button className="btn btn-sm" onClick={fetchData}>
            ↻ Sync Now ({lastUpdated.toLocaleTimeString()})
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          🔄 Loading live monitoring satellite telemetry...
        </div>
      )}

      {error && !loading && (
        <div style={{ padding: '1.2rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', marginBottom: '1rem', color: '#ef4444' }}>
          ⚠️ {error}
          <button className="btn btn-danger btn-sm" style={{ marginLeft: '10px' }} onClick={fetchData}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Live Monitoring Metrics */}
          <div className="live-stats-row">
            <div className="live-stat-card">
              <span className="stat-label">Thermal Observations</span>
              <span className="stat-val">{obsCount}</span>
              <span className="stat-sub trend-neutral">MODIS & VIIRS Telemetry</span>
            </div>
            <div className="live-stat-card">
              <span className="stat-label">Active Incidents</span>
              <span className="stat-val">{activeCount}</span>
              <span className="stat-sub trend-critical">{highRiskCount} High Risk</span>
            </div>
            <div className="live-stat-card">
              <span className="stat-label">High Risk Alerts</span>
              <span className="stat-val" style={{ color: '#ef4444' }}>{highRiskCount}</span>
              <span className="stat-sub trend-critical">Action Required</span>
            </div>
            <div className="live-stat-card">
              <span className="stat-label">Needs Review</span>
              <span className="stat-val" style={{ color: '#eab308' }}>{needsReviewCount}</span>
              <span className="stat-sub trend-warning">Pending Ops Verification</span>
            </div>
          </div>

          {/* Main Grid: Expanded Map (Left) & Real-Time Event Feed (Right) */}
          <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 380px' }}>
            {/* Expanded Map */}
            <div style={{ height: '680px' }}>
              <FireMap
                incidents={incidents}
                facilities={monitoredFacilities}
                selectedIncidentId={selectedIncidentId}
                onSelectIncident={setSelectedIncidentId}
                theme={theme}
                onShowToast={onShowToast}
              />
            </div>

            {/* Real-time Telemetry Event Feed */}
            <aside className="live-event-feed-card">
              <div className="feed-header">
                <div className="feed-title-row">
                  <span className="feed-icon">⚡</span>
                  <span className="feed-title">Live Satellite Event Stream</span>
                </div>
                <span className="feed-count">{incidents.length} Events</span>
              </div>

              <div className="feed-list">
                {incidents.length === 0 ? (
                  <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No satellite thermal events detected.
                  </div>
                ) : (
                  incidents.map((inc) => {
                    const isSelected = inc.id === selectedIncidentId;
                    const rLvl = inc.risk_level || (inc.status === 'HIGH RISK' ? 'HIGH' : 'LOW');
                    const isCrit = rLvl === 'CRITICAL' || rLvl === 'HIGH';
                    const timeStr = inc.first_seen ? new Date(inc.first_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live';

                    return (
                      <div
                        key={inc.id}
                        className={`feed-item feed-${isCrit ? 'critical' : 'warning'}`}
                        style={{ borderLeft: isSelected ? '4px solid #3b82f6' : undefined }}
                        onClick={() => {
                          setSelectedIncidentId(inc.id);
                          if (onShowToast) onShowToast(`Focused map on #${inc.incident_code || inc.id}`);
                        }}
                      >
                        <div className="feed-item-top">
                          <span className="feed-time">{timeStr} IST</span>
                          <span className="feed-sat-code">{inc.incident_code || `#${inc.id}`}</span>
                        </div>
                        <p className="feed-msg-text">
                          {inc.classification || 'Thermal Hotspot'} in {inc.location || inc.state}. FRP: {inc.peak_frp || inc.frp || 0} MW.
                        </p>
                        <div className="feed-target-link">Focus Incident #{inc.incident_code || inc.id} →</div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
