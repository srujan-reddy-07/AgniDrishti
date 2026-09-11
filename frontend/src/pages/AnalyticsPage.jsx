import React from 'react';
import Analytics from '../components/Analytics.jsx';
import { dummyIncidents } from '../data/dummyIncidents.js';

export default function AnalyticsPage({ onShowToast, theme }) {
  const totalIncidents = 24;
  const highRiskCount = dummyIncidents.filter(i => i.status === 'HIGH RISK').length;
  const avgRisk = Math.round(dummyIncidents.reduce((a, b) => a + b.riskScore, 0) / (dummyIncidents.length || 1));
  const avgConfidence = Math.round(dummyIncidents.reduce((a, b) => a + b.confidence, 0) / (dummyIncidents.length || 1));
  const industrialFires = dummyIncidents.filter(i => i.classification.includes('Industrial Fire')).length;
  const wildfireEvents = dummyIncidents.filter(i => i.classification.includes('Wildfire')).length;

  const regionStats = {};
  dummyIncidents.forEach(inc => {
    if (!regionStats[inc.state]) {
      regionStats[inc.state] = { count: 0, totalFrp: 0, highRisk: 0 };
    }
    regionStats[inc.state].count++;
    regionStats[inc.state].totalFrp += inc.frp;
    if (inc.status === 'HIGH RISK') regionStats[inc.state].highRisk++;
  });

  const rankedRegions = Object.entries(regionStats)
    .sort((a, b) => b[1].count - a[1].count || b[1].totalFrp - a[1].totalFrp);

  return (
    <div className="page-view analytics-page">
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">📈 Risk Analytics & Operational Intelligence</h1>
          <p className="page-subtitle">Historical patterns, state-wise exposure rankings, and satellite thermal telemetry statistics.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => onShowToast && onShowToast("Generated analytics report PDF")}>
            📊 Generate Executive Intelligence Report
          </button>
        </div>
      </div>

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
          <span className="card-value" style={{ color: '#3b82f6' }}>{avgConfidence}%</span>
          <span className="card-unit">Verified</span>
        </div>
        <div className="summary-card">
          <span className="card-title">Industrial Structure Fires</span>
          <span className="card-value" style={{ color: '#f97316' }}>{industrialFires}</span>
          <span className="card-unit">Structure Hazards</span>
        </div>
        <div className="summary-card">
          <span className="card-title">Wildfire / Biomass</span>
          <span className="card-value" style={{ color: '#eab308' }}>{wildfireEvents}</span>
          <span className="card-unit">Boundary Fires</span>
        </div>
      </div>

      <Analytics incidents={dummyIncidents} theme={theme} />

      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: '1rem' }}>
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

        <div className="analytics-card" style={{ height: '100%' }}>
          <div className="analytics-card-header">
            <span className="card-heading">Average FRP Evolution Over Time (Radiative Output)</span>
            <span className="card-badge">MODIS/VIIRS Pass</span>
          </div>
          <div className="chart-body-box" style={{ gap: '1rem', paddingTop: '0.5rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Tracks historical changes in Fire Radiative Power (MW) per satellite pass over the last 7 monitoring cycles.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="chart-bar-item">
                <div className="chart-bar-label-row">
                  <span>Cycle 7 (Today Peak)</span>
                  <span>148.5 MW Avg</span>
                </div>
                <div className="chart-track"><div className="chart-fill" style={{ width: '92%', backgroundColor: '#ef4444' }}></div></div>
              </div>
              <div className="chart-bar-item">
                <div className="chart-bar-label-row">
                  <span>Cycle 6 (Yesterday)</span>
                  <span>122.4 MW Avg</span>
                </div>
                <div className="chart-track"><div className="chart-fill" style={{ width: '78%', backgroundColor: '#f97316' }}></div></div>
              </div>
              <div className="chart-bar-item">
                <div className="chart-bar-label-row">
                  <span>Cycle 5 (2 Days Ago)</span>
                  <span>96.0 MW Avg</span>
                </div>
                <div className="chart-track"><div className="chart-fill" style={{ width: '60%', backgroundColor: '#3b82f6' }}></div></div>
              </div>
              <div className="chart-bar-item">
                <div className="chart-bar-label-row">
                  <span>Cycle 4 (3 Days Ago)</span>
                  <span>78.2 MW Avg</span>
                </div>
                <div className="chart-track"><div className="chart-fill" style={{ width: '48%', backgroundColor: '#3b82f6' }}></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
