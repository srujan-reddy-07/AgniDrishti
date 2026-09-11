import React, { useState, useEffect } from 'react';
import FireMap from '../components/FireMap.jsx';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function HistoryPage({ onShowToast, theme }) {
  const [dateRange, setDateRange] = useState('7D');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [selectedIncidentId, setSelectedIncidentId] = useState('AG-1042');

  const historyFrames = [
    { label: '06:00 IST - Satellite Pass MODIS-1', activeCount: 8, peakFrp: '42.1 MW', activeId: 'AG-1025' },
    { label: '09:30 IST - Satellite Pass VIIRS-1', activeCount: 11, peakFrp: '76.2 MW', activeId: 'AG-1039' },
    { label: '12:10 IST - Satellite Pass MODIS-2', activeCount: 15, peakFrp: '112.0 MW', activeId: 'AG-1045' },
    { label: '14:22 IST - Satellite Pass VIIRS-2', activeCount: 20, peakFrp: '148.5 MW', activeId: 'AG-1042' },
    { label: '16:35 IST - Current Overpass Pass', activeCount: 24, peakFrp: '165.8 MW', activeId: 'AG-1048' }
  ];

  useEffect(() => {
    let timer;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentFrame((prev) => {
          const next = (prev + 1) % historyFrames.length;
          setSelectedIncidentId(historyFrames[next].activeId);
          return next;
        });
      }, 2000);
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  const togglePlay = () => {
    const nextState = !isPlaying;
    setIsPlaying(nextState);
    if (onShowToast) onShowToast(nextState ? 'Started timeline playback animation' : 'Paused timeline playback');
  };

  return (
    <div className="page-view history-page">
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">⏳ Historical Monitoring & Timeline Playback</h1>
          <p className="page-subtitle">Replay and trace the temporal progression of satellite thermal detections across India.</p>
        </div>

        <div className="header-actions">
          <div className="segmented-control">
            <button className={`segmented-btn ${dateRange === 'TODAY' ? 'active' : ''}`} onClick={() => setDateRange('TODAY')}>Today</button>
            <button className={`segmented-btn ${dateRange === '7D' ? 'active' : ''}`} onClick={() => setDateRange('7D')}>Last 7 Days</button>
            <button className={`segmented-btn ${dateRange === '30D' ? 'active' : ''}`} onClick={() => setDateRange('30D')}>Last 30 Days</button>
            <button className={`segmented-btn ${dateRange === 'CUSTOM' ? 'active' : ''}`} onClick={() => setDateRange('CUSTOM')}>Custom Range</button>
          </div>
        </div>
      </div>

      <div className="filters-bar-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button className={`btn ${isPlaying ? 'btn-danger' : 'btn-primary'}`} onClick={togglePlay}>
              {isPlaying ? '⏸ Pause Timeline' : '▶ Play Timeline Animation'}
            </button>
            <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>
              Overpass Frame {currentFrame + 1} of {historyFrames.length}: <span style={{ color: 'var(--brand-blue)' }}>{historyFrames[currentFrame].label}</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span>Active Heat Points: <b style={{ color: 'var(--text-primary)' }}>{historyFrames[currentFrame].activeCount}</b></span>
            <span>Peak Radiative Output: <b style={{ color: '#ef4444' }}>{historyFrames[currentFrame].peakFrp}</b></span>
          </div>
        </div>

        <div className="progress-track" style={{ height: '6px', marginTop: '0.85rem', cursor: 'pointer' }}>
          <div
            className="progress-fill"
            style={{
              width: `${((currentFrame + 1) / historyFrames.length) * 100}%`,
              backgroundColor: 'var(--brand-blue)',
              transition: 'width 0.4s ease'
            }}
          ></div>
        </div>
      </div>

      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 400px' }}>
        <div style={{ height: '620px' }}>
          <FireMap
            incidents={dummyIncidents.slice(0, historyFrames[currentFrame].activeCount)}
            facilities={monitoredFacilities}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={setSelectedIncidentId}
            theme={theme}
            onShowToast={onShowToast}
          />
        </div>

        <aside className="recent-incidents-card">
          <div className="table-header-row">
            <h3 className="table-title">Chronological Event Timeline</h3>
            <span className="table-count-badge">5 Cycles</span>
          </div>

          <div className="feed-list" style={{ marginTop: '0.5rem' }}>
            {historyFrames.map((frame, idx) => (
              <div
                key={idx}
                className={`feed-item ${idx === currentFrame ? 'notif-critical' : 'notif-info'}`}
                style={{ opacity: idx <= currentFrame ? 1 : 0.45 }}
                onClick={() => {
                  setCurrentFrame(idx);
                  setSelectedIncidentId(frame.activeId);
                }}
              >
                <div className="feed-item-top">
                  <span className="feed-time">{frame.label}</span>
                  {idx === currentFrame && <span className="badge badge-high">ACTIVE FRAME</span>}
                </div>
                <p className="feed-msg-text">
                  Satellite overpass recorded <b>{frame.activeCount} thermal events</b>. Peak radiative power output measured at <b>{frame.peakFrp}</b> near {frame.activeId}.
                </p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
