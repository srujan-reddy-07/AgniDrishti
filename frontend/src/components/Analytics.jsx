import React from 'react';

export default function Analytics({ incidents = [], theme = 'dark' }) {
  // Classification counts
  const classificationCounts = {
    'Industrial Flare Anomaly': 0,
    'Unplanned Industrial Fire': 0,
    'Wildfire / Biomass Burning': 0,
    'Other Thermal Anomaly': 0
  };

  incidents.forEach(i => {
    if (classificationCounts[i.classification] !== undefined) {
      classificationCounts[i.classification]++;
    } else {
      classificationCounts['Other Thermal Anomaly']++;
    }
  });

  // Risk Distribution counts (Low, Medium, High, Critical)
  const riskDist = {
    'Critical (Risk > 80)': 0,
    'High (Risk 65-80)': 0,
    'Medium (Risk 45-65)': 0,
    'Low (Risk < 45)': 0
  };

  incidents.forEach(i => {
    if (i.riskScore > 80) riskDist['Critical (Risk > 80)']++;
    else if (i.riskScore >= 65) riskDist['High (Risk 65-80)']++;
    else if (i.riskScore >= 45) riskDist['Medium (Risk 45-65)']++;
    else riskDist['Low (Risk < 45)']++;
  });

  // Region breakdown
  const regionCounts = {};
  incidents.forEach(i => {
    regionCounts[i.state] = (regionCounts[i.state] || 0) + 1;
  });
  const sortedRegions = Object.entries(regionCounts).sort((a, b) => b[1] - a[1]);

  // 7-day trend dummy dataset
  const trendData = [
    { day: 'Day 1', count: 14, frp: 620 },
    { day: 'Day 2', count: 18, frp: 740 },
    { day: 'Day 3', count: 15, frp: 680 },
    { day: 'Day 4', count: 22, frp: 910 },
    { day: 'Day 5', count: 19, frp: 850 },
    { day: 'Day 6', count: 25, frp: 1120 },
    { day: 'Today', count: 24, frp: 1284 }
  ];

  return (
    <div className="analytics-section-wrapper">
      <div className="section-header-row">
        <h3 className="section-title">📊 National Thermal Telemetry Analytics</h3>
        <span className="section-subtext">Aggregated multi-satellite observations across Indian industrial corridors</span>
      </div>

      <div className="analytics-cards-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {/* Card 1: Incidents by Classification */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Incidents by Classification</span>
            <span className="card-badge">Current Pass</span>
          </div>
          <div className="chart-body-box">
            {Object.entries(classificationCounts).map(([cat, count]) => {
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
                        backgroundColor: cat.includes('Unplanned')
                          ? '#ef4444'
                          : cat.includes('Flare')
                          ? '#f97316'
                          : cat.includes('Wildfire')
                          ? '#eab308'
                          : '#3b82f6'
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 2: Risk Distribution */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Risk Distribution</span>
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

        {/* Card 3: 7-Day FRP Trend */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">7-Day Incident Trend</span>
            <span className="card-badge">FRP (MW)</span>
          </div>
          <div className="timeline-svg-container">
            <div className="sparkline-svg" style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '80px', padding: '10px 0' }}>
              {trendData.map((d, idx) => {
                const heightPct = Math.round((d.frp / 1400) * 100);
                return (
                  <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <div
                      style={{
                        width: '100%',
                        height: `${heightPct}%`,
                        backgroundColor: idx === trendData.length - 1 ? '#ef4444' : '#3b82f6',
                        borderRadius: '3px 3px 0 0',
                        transition: 'height 0.3s ease'
                      }}
                      title={`${d.day}: ${d.frp} MW FRP (${d.count} events)`}
                    ></div>
                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 4: Top Affected Regions */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="card-heading">Top Affected Regions</span>
            <span className="card-badge">State Ranking</span>
          </div>
          <div className="chart-body-box">
            {sortedRegions.slice(0, 4).map(([stateName, count]) => {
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
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
