import React from 'react';

export default function Analytics({ incidents = [], theme = 'dark' }) {
  // Classification counts computed from live list
  const classificationCounts = {};
  incidents.forEach(i => {
    const cls = i.classification || 'Other Thermal Anomaly';
    classificationCounts[cls] = (classificationCounts[cls] || 0) + 1;
  });

  // Risk Distribution counts
  const riskDist = {
    'Critical (Score >= 80)': 0,
    'High (Score 60-79)': 0,
    'Medium (Score 30-59)': 0,
    'Low (Score < 30)': 0
  };

  incidents.forEach(i => {
    const score = i.risk_score || i.riskScore || 0;
    if (score >= 80 || i.risk_level === 'CRITICAL') riskDist['Critical (Score >= 80)']++;
    else if (score >= 60 || i.risk_level === 'HIGH') riskDist['High (Score 60-79)']++;
    else if (score >= 30 || i.risk_level === 'MEDIUM') riskDist['Medium (Score 30-59)']++;
    else riskDist['Low (Score < 30)']++;
  });

  // Region breakdown
  const regionCounts = {};
  incidents.forEach(i => {
    const st = i.state || 'Gujarat';
    regionCounts[st] = (regionCounts[st] || 0) + 1;
  });
  const sortedRegions = Object.entries(regionCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="analytics-section-wrapper">
      <div className="section-header-row">
        <h3 className="section-title">📊 National Thermal Telemetry Analytics</h3>
        <span className="section-subtext">Aggregated multi-satellite observations across Indian industrial corridors</span>
      </div>

      <div className="analytics-cards-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {/* Card 1: Incidents by Classification */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Incidents by Classification</span>
            <span className="card-badge">Live Pass</span>
          </div>
          <div className="chart-body-box">
            {Object.keys(classificationCounts).length === 0 ? (
              <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No classification data</div>
            ) : (
              Object.entries(classificationCounts).map(([cat, count]) => {
                const pct = Math.round((count / (incidents.length || 1)) * 100);
                return (
                  <div key={cat} className="chart-bar-item">
                    <div className="chart-bar-label-row">
                      <span className="bar-label-text">{cat}</span>
                      <span className="bar-val-text">{count} ({pct}%)</span>
                    </div>
                    <div className="chart-track">
                      <div
                        className="chart-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: cat.includes('Industrial')
                            ? '#ef4444'
                            : cat.includes('Flare')
                            ? '#f97316'
                            : '#3b82f6'
                        }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Card 2: Risk Distribution */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Risk Level Distribution</span>
            <span className="card-badge">Severity Index</span>
          </div>
          <div className="chart-body-box">
            {Object.entries(riskDist).map(([tier, count]) => {
              const pct = Math.round((count / (incidents.length || 1)) * 100);
              return (
                <div key={tier} className="chart-bar-item">
                  <div className="chart-bar-label-row">
                    <span className="bar-label-text">{tier}</span>
                    <span className="bar-val-text">{count} ({pct}%)</span>
                  </div>
                  <div className="chart-track">
                    <div
                      className="chart-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: tier.includes('Critical')
                          ? '#ef4444'
                          : tier.includes('High')
                          ? '#f97316'
                          : tier.includes('Medium')
                          ? '#eab308'
                          : '#10b981'
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 3: Top Affected Regions */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Top Affected Regions</span>
            <span className="card-badge">State Ranking</span>
          </div>
          <div className="chart-body-box">
            {sortedRegions.length === 0 ? (
              <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>No regional data</div>
            ) : (
              sortedRegions.slice(0, 4).map(([stateName, count]) => {
                const maxCount = sortedRegions[0][1] || 1;
                const barPct = Math.round((count / maxCount) * 100);
                return (
                  <div key={stateName} className="chart-bar-item">
                    <div className="chart-bar-label-row">
                      <span className="bar-label-text">{stateName}</span>
                      <span className="bar-val-text">{count} Incidents</span>
                    </div>
                    <div className="chart-track">
                      <div className="chart-fill" style={{ width: `${barPct}%`, backgroundColor: '#3b82f6' }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
