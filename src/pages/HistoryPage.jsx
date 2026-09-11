import React, { useState, useEffect, useMemo } from 'react';
import FireMap from '../components/FireMap.jsx';
import { getIncidents } from '../api/incidents.js';
import { IS_DEMO_MODE } from '../api/config.js';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function HistoryPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('7D');
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const fetchHistoryIncidents = async () => {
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
      if (list.length > 0) setSelectedIncidentId(list[0].id);
    } catch (err) {
      console.error('Failed to fetch historical incidents:', err);
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryIncidents();
  }, []);

  const filteredIncidents = useMemo(() => {
    // Filter based on date selection
    const now = new Date();
    return incidents.filter((inc) => {
      if (!inc.first_seen && !inc.firstDetected) return true;
      const dt = new Date(inc.first_seen || inc.firstDetected);
      const diffDays = (now - dt) / (1000 * 60 * 60 * 24);

      if (dateRange === 'TODAY') return diffDays <= 1;
      if (dateRange === '7D') return diffDays <= 7;
      if (dateRange === '30D') return diffDays <= 30;
      return true;
    });
  }, [incidents, dateRange]);

  return (
    <div className="page-view history-page">
      {/* Page Header */}
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">⏳ Historical Monitoring & Date Log</h1>
          <p className="page-subtitle">Historical satellite thermal detections and state-wise temporal records across India.</p>
        </div>

        {/* Date Controls */}
        <div className="header-actions">
          <div className="segmented-control">
            <button className={`segmented-btn ${dateRange === 'TODAY' ? 'active' : ''}`} onClick={() => setDateRange('TODAY')}>Today</button>
            <button className={`segmented-btn ${dateRange === '7D' ? 'active' : ''}`} onClick={() => setDateRange('7D')}>Last 7 Days</button>
            <button className={`segmented-btn ${dateRange === '30D' ? 'active' : ''}`} onClick={() => setDateRange('30D')}>Last 30 Days</button>
            <button className={`segmented-btn ${dateRange === 'ALL' ? 'active' : ''}`} onClick={() => setDateRange('ALL')}>All Historical</button>
          </div>
          <button className="btn" onClick={fetchHistoryIncidents} style={{ marginLeft: '8px' }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          🔄 Loading historical incident records...
        </div>
      )}

      {error && !loading && (
        <div style={{ padding: '1.2rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', marginBottom: '1rem', color: '#ef4444' }}>
          ⚠️ {error}
          <button className="btn btn-danger btn-sm" style={{ marginLeft: '10px' }} onClick={fetchHistoryIncidents}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Main Grid: Historical Map (Left) & Event Timeline Log (Right) */}
          <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 400px' }}>
            <div style={{ height: '620px' }}>
              <FireMap
                incidents={filteredIncidents}
                facilities={monitoredFacilities}
                selectedIncidentId={selectedIncidentId}
                onSelectIncident={setSelectedIncidentId}
                theme={theme}
                onShowToast={onShowToast}
              />
            </div>

            {/* Event Timeline Log */}
            <aside className="recent-incidents-card">
              <div className="table-header-row">
                <h3 className="table-title">Chronological Event History</h3>
                <span className="table-count-badge">{filteredIncidents.length} Records</span>
              </div>

              <div className="feed-list" style={{ marginTop: '0.5rem', maxHeight: '520px', overflowY: 'auto' }}>
                {filteredIncidents.length === 0 ? (
                  <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No historical records found for range {dateRange}.
                  </div>
                ) : (
                  filteredIncidents.map((inc) => {
                    const isSelected = inc.id === selectedIncidentId;
                    const rLvl = inc.risk_level || (inc.status === 'HIGH RISK' ? 'HIGH' : 'LOW');
                    const isCrit = rLvl === 'CRITICAL' || rLvl === 'HIGH';

                    return (
                      <div
                        key={inc.id}
                        className={`feed-item ${isSelected ? 'notif-critical' : 'notif-info'}`}
                        style={{ borderLeft: isSelected ? '4px solid #3b82f6' : undefined }}
                        onClick={() => setSelectedIncidentId(inc.id)}
                      >
                        <div className="feed-item-top">
                          <span className="feed-time">{inc.first_seen ? new Date(inc.first_seen).toLocaleString() : 'Historical'}</span>
                          <span className="badge badge-normal">{rLvl}</span>
                        </div>
                        <p className="feed-msg-text">
                          Incident <b>{inc.incident_code || `#${inc.id}`}</b> in {inc.location || inc.state}. Peak FRP: <b>{inc.peak_frp || inc.frp || 0} MW</b>.
                        </p>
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
