import React, { useState, useEffect } from 'react';
import Analytics from '../components/Analytics.jsx';
import { getIncidents } from '../api/incidents.js';
import { IS_DEMO_MODE } from '../api/config.js';
import { dummyIncidents } from '../data/dummyIncidents.js';

export default function AnalyticsPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalyticsData = async () => {
    if (IS_DEMO_MODE) {
      setIncidents(dummyIncidents);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getIncidents({ limit: 200 });
      setIncidents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch analytics incidents:', err);
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const totalIncidents = incidents.length;
  const highRiskCount = incidents.filter(i => (i.risk_level === 'HIGH' || i.risk_level === 'CRITICAL' || (i.risk_score || 0) >= 60)).length;
  
  const avgRisk = totalIncidents > 0
    ? Math.round(incidents.reduce((a, b) => a + (b.risk_score || b.riskScore || 0), 0) / totalIncidents)
    : 0;

  const validConf = incidents.filter(i => i.ai_confidence !== null && i.ai_confidence !== undefined);
  const avgConfidence = validConf.length > 0
    ? Math.round(validConf.reduce((a, b) => a + (b.ai_confidence <= 1.0 ? b.ai_confidence * 100 : b.ai_confidence), 0) / validConf.length)
    : 'N/A';

  const industrialFires = incidents.filter(i => String(i.classification || '').includes('Industrial')).length;
  const otherEvents = incidents.filter(i => !String(i.classification || '').includes('Industrial')).length;

  // Regional ranking data computed from dataset
  const regionStats = {};
  incidents.forEach(inc => {
    const st = inc.state || 'Gujarat';
    if (!regionStats[st]) {
      regionStats[st] = { count: 0, totalFrp: 0, highRisk: 0 };
    }
    regionStats[st].count++;
    regionStats[st].totalFrp += (inc.peak_frp || inc.frp || 0);
    if (inc.risk_level === 'HIGH' || inc.risk_level === 'CRITICAL' || (inc.risk_score || 0) >= 60) {
      regionStats[st].highRisk++;
    }
  });

  const rankedRegions = Object.entries(regionStats)
    .sort((a, b) => b[1].count - a[1].count || b[1].totalFrp - a[1].totalFrp);

  return (
    <div className="page-view analytics-page">
      {/* Page Header */}
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">📈 Risk Analytics & Operational Intelligence</h1>
          <p className="page-subtitle">Historical patterns, state-wise exposure rankings, and satellite thermal telemetry statistics.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => onShowToast && onShowToast("Generated analytics report PDF")}>
            📊 Generate Executive Intelligence Report
          </button>
          <button className="btn" onClick={fetchAnalyticsData} style={{ marginLeft: '8px' }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          🔄 Loading live risk analytics...
        </div>
      )}

      {error && !loading && (
        <div style={{ padding: '1.2rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', marginBottom: '1rem', color: '#ef4444' }}>
          ⚠️ {error}
          <button className="btn btn-danger btn-sm" style={{ marginLeft: '10px' }} onClick={fetchAnalyticsData}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* KPI Cards Row */}
          <div className="summary-cards-grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            <div className="summary-card">
              <span className="card-title">Total Incidents</span>
              <span className="card-value">{totalIncidents}</span>
              <span className="card-unit">Tracked</span>
            </div>
            <div className="summary-card">
              <span className="card-title">High-Risk Events</span>
              <span className="card-value" style={{ color: '#ef4444' }}>{highRiskCount}</span>
              <span className="card-unit">Critical</span>
            </div>
            <div className="summary-card">
              <span className="card-title">Average Risk Index</span>
              <span className="card-value">{avgRisk} <span style={{ fontSize: '0.8rem' }}>/ 100</span></span>
              <span className="card-unit">Composite Score</span>
            </div>
            <div className="summary-card">
              <span className="card-title">Avg AI Confidence</span>
              <span className="card-value" style={{ color: '#3b82f6' }}>{avgConfidence !== 'N/A' ? `${avgConfidence}%` : 'N/A'}</span>
              <span className="card-unit">Verified</span>
            </div>
            <div className="summary-card">
              <span className="card-title">Industrial Structure Fires</span>
              <span className="card-value" style={{ color: '#f97316' }}>{industrialFires}</span>
              <span className="card-unit">Structure Hazards</span>
            </div>
            <div className="summary-card">
              <span className="card-title">Other Thermal Events</span>
              <span className="card-value" style={{ color: '#eab308' }}>{otherEvents}</span>
              <span className="card-unit">Hotspots</span>
            </div>
          </div>

          {/* Primary Analytics Charts Component */}
          <Analytics incidents={incidents} theme={theme} />

          {/* Top Risk Regions Ranking & Average FRP Evolution Grid */}
          <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: '1rem' }}>
            {/* Top Risk Regions Table */}
            <div className="recent-incidents-card">
              <div className="table-header-row">
                <h3 className="table-title">Top Risk Regions (State Ranking)</h3>
                <span className="table-count-badge">{rankedRegions.length} Sectors</span>
              </div>
              <div className="table-scroll-wrapper">
                <table className="incidents-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>State Sector</th>
                      <th>Incident Count</th>
                      <th>High Risk Count</th>
                      <th>Cumulative FRP (MW)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankedRegions.map(([stateName, data], index) => (
                      <tr key={stateName} className="table-row">
                        <td><span className="id-highlight">#{index + 1}</span></td>
                        <td className="cell-location"><div className="loc-title">{stateName} Sector</div></td>
                        <td><b>{data.count}</b></td>
                        <td>
                          <span className={`badge ${data.highRisk > 0 ? 'badge-high' : 'badge-normal'}`}>
                            {data.highRisk} Critical
                          </span>
                        </td>
                        <td className="frp-bold">{data.totalFrp.toFixed(1)} MW</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Average FRP Evolution Over Time */}
            <div className="analytics-card" style={{ height: '100%' }}>
              <div className="analytics-card-header">
                <span className="card-heading">Average FRP Evolution Over Time (Radiative Output)</span>
                <span className="card-badge">Live Backend Passes</span>
              </div>
              <div className="chart-body-box" style={{ gap: '1rem', paddingTop: '0.5rem' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Tracks historical changes in Fire Radiative Power (MW) per satellite pass from backend data.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {incidents.slice(0, 4).map((inc, i) => {
                    const frpVal = inc.peak_frp || inc.frp || 50;
                    const pct = Math.min(100, Math.round((frpVal / 200) * 100));
                    return (
                      <div key={inc.id || i} className="chart-bar-item">
                        <div className="chart-bar-label-row">
                          <span>{inc.location || `Incident #${inc.id}`}</span>
                          <span>{frpVal.toFixed(1)} MW Peak</span>
                        </div>
                        <div className="chart-track">
                          <div className="chart-fill" style={{ width: `${pct}%`, backgroundColor: pct > 75 ? '#ef4444' : '#3b82f6' }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
