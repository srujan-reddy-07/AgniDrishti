import React, { useState } from 'react';
import FireMap from '../components/FireMap.jsx';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function LiveMonitoring({ onShowToast, theme }) {
  const [selectedIncidentId, setSelectedIncidentId] = useState('AG-1042');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const liveEvents = [
    { time: '08:34', code: 'MODIS-TERRA', msg: 'New thermal observation detected at Hazira Complex', type: 'critical', incId: 'AG-1042' },
    { time: '08:28', code: 'VIIRS-SNPP', msg: 'AG-1048 risk score escalated to 89 (Chandrapur Zone)', type: 'critical', incId: 'AG-1048' },
    { time: '08:22', code: 'VIIRS-NOAA20', msg: 'Industrial stack flare burst detected near Angul', type: 'warning', incId: 'AG-1045' },
    { time: '08:18', code: 'MODIS-AQUA', msg: 'Smoldering coal stockpile telemetry recorded in Korba', type: 'warning', incId: 'AG-1039' },
    { time: '08:12', code: 'INSAT-3D', msg: 'Thermal signature baseline update received for Jamnagar Refinery', type: 'info', incId: 'AG-1025' },
    { time: '08:05', code: 'VIIRS-SNPP', msg: 'New heat hotspot detected in Kota Chemical Belt', type: 'critical', incId: 'AG-1062' }
  ];

  return (
    <div className="page-view live-monitoring-page">
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">
            <span>📡 Live Monitoring</span>
            <span className="live-pill">
              <span className="pulse-dot high-risk"></span> REAL-TIME FEED
            </span>
          </h1>
          <p className="page-subtitle">Near-real-time satellite thermal activity across Indian industrial corridors</p>
        </div>

        <div className="header-actions">
          <div className="auto-refresh-badge" onClick={() => setAutoRefresh(!autoRefresh)}>
            <span className={`pulse-dot ${autoRefresh ? 'online' : ''}`}></span>
            <span>Auto-Refresh: {autoRefresh ? 'ACTIVE (15s)' : 'PAUSED'}</span>
          </div>
          <button className="btn btn-sm" onClick={() => onShowToast && onShowToast("Triggered satellite pass fetch")}>
            ↻ Sync Now (Updated 2 min ago)
          </button>
        </div>
      </div>

      <div className="live-stats-row">
        <div className="live-stat-card">
          <span className="stat-label">Events Detected Today</span>
          <span className="stat-val">34</span>
          <span className="stat-sub trend-negative">↗ +6 vs yesterday</span>
        </div>
        <div className="live-stat-card">
          <span className="stat-label">Active Incidents</span>
          <span className="stat-val">24</span>
          <span className="stat-sub trend-critical">7 High Risk</span>
        </div>
        <div className="live-stat-card">
          <span className="stat-label">High Risk Alerts</span>
          <span className="stat-val" style={{ color: '#ef4444' }}>7</span>
          <span className="stat-sub trend-critical">Action Required</span>
        </div>
        <div className="live-stat-card">
          <span className="stat-label">Needs Review</span>
          <span className="stat-val" style={{ color: '#eab308' }}>5</span>
          <span className="stat-sub trend-warning">Pending Ops Verification</span>
        </div>
      </div>

      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 380px' }}>
        <div style={{ height: '680px' }}>
          <FireMap
            incidents={dummyIncidents}
            facilities={monitoredFacilities}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={setSelectedIncidentId}
            theme={theme}
            onShowToast={onShowToast}
          />
        </div>

        <aside className="live-event-feed-card">
          <div className="feed-header">
            <div className="feed-title-row">
              <span className="feed-icon">⚡</span>
              <span className="feed-title">Live Satellite Event Stream</span>
            </div>
            <span className="feed-count">6 New Passes</span>
          </div>

          <div className="feed-list">
            {liveEvents.map((evt, idx) => (
              <div
                key={idx}
                className={`feed-item feed-${evt.type}`}
                onClick={() => {
                  setSelectedIncidentId(evt.incId);
                  if (onShowToast) onShowToast(`Focused map on #${evt.incId}`);
                }}
              >
                <div className="feed-item-top">
                  <span className="feed-time">{evt.time} IST</span>
                  <span className="feed-sat-code">{evt.code}</span>
                </div>
                <p className="feed-msg-text">{evt.msg}</p>
                <div className="feed-target-link">Focus Incident #{evt.incId} →</div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
