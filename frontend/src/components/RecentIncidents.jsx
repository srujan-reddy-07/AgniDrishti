import React from 'react';

export default function RecentIncidents({
  incidents = [],
  selectedIncidentId,
  onSelectIncident,
  onShowToast
}) {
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
                const isSelected = inc.id === selectedIncidentId;
                return (
                  <tr
                    key={inc.id}
                    className={`table-row ${isSelected ? 'row-selected' : ''}`}
                    onClick={() => {
                      if (onSelectIncident) {
                        onSelectIncident(inc.id);
                      }
                    }}
                  >
                    <td className="cell-id">
                      <span className="id-highlight">#{inc.id}</span>
                    </td>
                    <td className="cell-location">
                      <div className="loc-title">{inc.location}</div>
                      <div className="loc-sub">{inc.facilityName}</div>
                    </td>
                    <td className="cell-classification">
                      <span className="classification-pill">{inc.classification}</span>
                    </td>
                    <td className="cell-risk-score">
                      <span
                        className="score-pill"
                        style={{
                          color: inc.riskScore >= 75 ? '#ef4444' : inc.riskScore >= 50 ? '#f97316' : '#eab308'
                        }}
                      >
                        {inc.riskScore} / 100
                      </span>
                    </td>
                    <td className="cell-confidence">
                      <div className="confidence-meter-row">
                        <span>{inc.confidence}%</span>
                        <div className="mini-track">
                          <div className="mini-fill" style={{ width: `${inc.confidence}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="cell-frp">
                      <span className="frp-bold">{inc.frp} MW</span>
                    </td>
                    <td className="cell-detected">
                      <div className="time-primary">{inc.firstDetected}</div>
                      <div className="time-sub">{inc.duration}</div>
                    </td>
                    <td className="cell-status">
                      {getStatusBadge(inc.status)}
                    </td>
                    <td className="cell-action" onClick={(e) => e.stopPropagation()}>
                      <button
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                        onClick={() => {
                          if (onSelectIncident) {
                            onSelectIncident(inc.id);
                          }
                          if (onShowToast) {
                            onShowToast(`Focused map on #${inc.id}`);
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
