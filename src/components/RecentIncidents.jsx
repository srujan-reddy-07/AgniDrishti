import React from 'react';

export default function RecentIncidents({
  incidents = [],
  selectedIncidentId,
  onSelectIncident,
  onShowToast
}) {
  const getStatusBadge = (status, reviewStatus) => {
    const st = reviewStatus || status || 'NEEDS_REVIEW';
    switch (st) {
      case 'CRITICAL':
      case 'HIGH RISK':
      case 'AUTO_FLAGGED':
        return <span className="badge badge-high"><span className="pulse-dot high-risk"></span> {st}</span>;
      case 'HIGH':
      case 'MEDIUM RISK':
        return <span className="badge badge-medium">{st}</span>;
      case 'NEEDS_REVIEW':
      case 'NEEDS REVIEW':
        return <span className="badge badge-warning">NEEDS REVIEW</span>;
      case 'VERIFIED':
        return <span className="badge badge-normal" style={{ backgroundColor: 'rgba(16,185,129,0.2)', color: '#10b981' }}>✓ VERIFIED</span>;
      case 'DISMISSED':
        return <span className="badge" style={{ backgroundColor: 'rgba(148,163,184,0.2)', color: '#94a3b8' }}>DISMISSED</span>;
      default:
        return <span className="badge badge-normal">{st}</span>;
    }
  };

  return (
    <div className="recent-incidents-card">
      <div className="table-header-row">
        <div className="table-title-group">
          <h3 className="table-title">Recent Industrial Anomaly Detections</h3>
          <span className="table-count-badge">{incidents.length} Records</span>
        </div>
        <div className="table-legend-sub">
          Click any incident row to select, center the map, and view full intelligence.
        </div>
      </div>

      <div className="table-scroll-wrapper">
        <table className="incidents-table">
          <thead>
            <tr>
              <th>Incident ID</th>
              <th>Location & Sector</th>
              <th>Classification</th>
              <th>Risk Score</th>
              <th>AI Confidence</th>
              <th>Peak FRP</th>
              <th>First Detected</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {incidents.length === 0 ? (
              <tr>
                <td colSpan="9" className="empty-table-cell">
                  No thermal incidents match current filter criteria.
                </td>
              </tr>
            ) : (
              incidents.map((inc) => {
                const incId = inc.id;
                const isSelected = incId === selectedIncidentId;
                const codeStr = inc.incident_code || `#${incId}`;
                const riskVal = inc.risk_score || inc.riskScore || 50;
                const frpVal = inc.peak_frp || inc.frp || 0;
                const confVal = inc.ai_confidence !== undefined && inc.ai_confidence !== null
                  ? Math.round(inc.ai_confidence <= 1.0 ? inc.ai_confidence * 100 : inc.ai_confidence)
                  : (inc.confidence || 'N/A');

                const firstTimeStr = inc.first_seen
                  ? new Date(inc.first_seen).toLocaleString()
                  : (inc.firstDetected || 'N/A');

                return (
                  <tr
                    key={incId}
                    className={`table-row ${isSelected ? 'row-selected' : ''}`}
                    onClick={() => {
                      if (onSelectIncident) {
                        onSelectIncident(incId);
                      }
                    }}
                  >
                    <td className="cell-id">
                      <span className="id-highlight">{codeStr}</span>
                    </td>
                    <td className="cell-location">
                      <div className="loc-title">{inc.location}</div>
                      <div className="loc-sub">{inc.state} Sector</div>
                    </td>
                    <td className="cell-classification">
                      <span className="classification-pill">{inc.classification || 'Other Thermal Anomaly'}</span>
                    </td>
                    <td className="cell-risk-score">
                      <span
                        className="score-pill"
                        style={{
                          color: riskVal >= 80 ? '#ef4444' : riskVal >= 60 ? '#f97316' : '#eab308'
                        }}
                      >
                        {riskVal} / 100
                      </span>
                    </td>
                    <td className="cell-confidence">
                      <div className="confidence-meter-row">
                        <span>{confVal !== 'N/A' ? `${confVal}%` : 'N/A'}</span>
                        {confVal !== 'N/A' && (
                          <div className="mini-track">
                            <div className="mini-fill" style={{ width: `${confVal}%` }}></div>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="cell-frp">
                      <span className="frp-bold">{frpVal} MW</span>
                    </td>
                    <td className="cell-detected">
                      <div className="time-primary">{firstTimeStr}</div>
                    </td>
                    <td className="cell-status">
                      {getStatusBadge(inc.status, inc.review_status)}
                    </td>
                    <td className="cell-action" onClick={(e) => e.stopPropagation()}>
                      <button
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                        onClick={() => {
                          if (onSelectIncident) {
                            onSelectIncident(incId);
                          }
                          if (onShowToast) {
                            onShowToast(`Focused map on ${codeStr}`);
                          }
                        }}
                      >
                        {isSelected ? 'Focused' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
