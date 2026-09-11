import React from 'react';

export default function IncidentPanel({ incident, onShowToast }) {
  // Clear empty state when no incident is selected or selection filtered out
  if (!incident) {
    return (
      <aside className="incident-panel-card incident-panel-empty">
        <div className="empty-icon" style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📍</div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '0.5rem' }}>Select an Incident</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4', maxWidth: '280px', margin: '0 auto' }}>
          Select an incident on the map or table to view intelligence.
        </p>
      </aside>
    );
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'HIGH RISK':
        return <span className="badge badge-high"><span className="pulse-dot high-risk"></span> HIGH RISK</span>;
      case 'MEDIUM RISK':
        return <span className="badge badge-medium">MEDIUM RISK</span>;
      case 'NEEDS REVIEW':
        return <span className="badge badge-warning">NEEDS REVIEW</span>;
      case 'MONITORING':
        return <span className="badge" style={{ backgroundColor: 'rgba(59,130,246,0.15)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.4)' }}>MONITORING</span>;
      case 'RESOLVED':
        return <span className="badge badge-normal">RESOLVED</span>;
      default:
        return <span className="badge badge-normal">{status}</span>;
    }
  };

  const getRiskScoreColor = (score) => {
    if (score >= 75) return '#ef4444';
    if (score >= 50) return '#f97316';
    if (score >= 30) return '#eab308';
    return '#10b981';
  };

  return (
    <aside className="incident-panel-card">
      {/* Header */}
      <div className="panel-header">
        <div className="panel-header-top">
          <div className="incident-id-tag">
            <span className="id-label">INCIDENT</span>
            <span className="id-number">#{incident.id}</span>
          </div>
          {getStatusBadge(incident.status)}
        </div>
        <h2 className="panel-location-title">{incident.location}</h2>
        <div className="panel-classification-sub">
          <span>{incident.classification}</span>
          <span className="bullet-dot"> • </span>
          <span>{incident.state} Sector</span>
        </div>
      </div>

      {/* AI Confidence & Risk Score Bar */}
      <div className="panel-scores-block">
        <div className="score-box">
          <div className="score-label">AI CONFIDENCE</div>
          <div className="score-value-row">
            <span className="score-number">{incident.confidence}%</span>
            <span className="score-subtext">Verified satellite</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${incident.confidence}%`, backgroundColor: '#3b82f6' }}></div>
          </div>
        </div>

        <div className="score-box">
          <div className="score-label">RISK SCORE</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: getRiskScoreColor(incident.riskScore) }}>
              {incident.riskScore} <span className="score-denom">/ 100</span>
            </span>
            <span className="score-subtext">Composite index</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${incident.riskScore}%`,
                backgroundColor: getRiskScoreColor(incident.riskScore)
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Telemetry Metrics Grid */}
      <div className="telemetry-grid">
        <div className="telemetry-item">
          <span className="metric-label">First Detected</span>
          <span className="metric-val">{incident.firstDetected}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Last Detected</span>
          <span className="metric-val">{incident.lastDetected}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Duration</span>
          <span className="metric-val">{incident.duration}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Peak FRP</span>
          <span className="metric-val highlight-frp">{incident.frp} MW</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Satellite Source</span>
          <span className="metric-val">{incident.satellite || 'MODIS/VIIRS'}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Nearest Facility</span>
          <span className="metric-val">{incident.industrialDistance} km ({incident.facilityName})</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Population Exposure</span>
          <span className="metric-val">{incident.populationExposure}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Wind Vector</span>
          <span className="metric-val">{incident.windSpeed} ({incident.windDirection})</span>
        </div>
      </div>

      {/* Why is this dangerous? Section */}
      {incident.riskFactors && incident.riskFactors.length > 0 && (
        <div className="danger-factors-section">
          <div className="danger-section-title">
            <span className="warning-icon">⚠️</span>
            <span>Why is this dangerous?</span>
          </div>
          <div className="factors-list">
            {incident.riskFactors.map((factor, idx) => (
              <div key={idx} className="factor-card">
                <div className="factor-header-row">
                  <span className="factor-name">{factor.label}</span>
                  <span className="factor-stat-badge">{factor.value}</span>
                </div>
                <p className="factor-detail-text">{factor.detail}</p>
                <div className="factor-bar-track">
                  <div
                    className="factor-bar-fill"
                    style={{
                      width: `${factor.level}%`,
                      backgroundColor: factor.level > 80 ? '#ef4444' : factor.level > 60 ? '#f97316' : '#eab308'
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="panel-actions-footer">
        <button
          className="btn btn-danger btn-block"
          onClick={() => onShowToast && onShowToast(`Dispatched verification alert for #${incident.id}`)}
        >
          Dispatch Ground Verification
        </button>

        <div className="action-button-row">
          <button
            className="btn flex-1"
            onClick={() => onShowToast && onShowToast(`Escalated #${incident.id} to Plant Ops`)}
          >
            Escalate Ops
          </button>
          <button
            className="btn flex-1"
            onClick={() => onShowToast && onShowToast(`Exported PDF report for #${incident.id}`)}
          >
            Export PDF
          </button>
        </div>
      </div>
    </aside>
  );
}
