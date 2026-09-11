import React, { useState, useMemo } from 'react';
import Filters from '../components/Filters.jsx';
import IncidentPanel from '../components/IncidentPanel.jsx';
import { dummyIncidents } from '../data/dummyIncidents.js';

export default function IncidentsPage({ onShowToast, theme }) {
  const [incidentsList, setIncidentsList] = useState(dummyIncidents);
  const [selectedIncidentId, setSelectedIncidentId] = useState('AG-1042');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const filteredIncidents = useMemo(() => {
    return incidentsList.filter((inc) => {
      if (selectedRisk !== 'ALL' && inc.status !== selectedRisk) return false;
      if (selectedClassification !== 'ALL' && inc.classification !== selectedClassification) return false;
      if (selectedStatus !== 'ALL' && inc.status !== selectedStatus) return false;
      if (selectedRegion !== 'ALL' && inc.state !== selectedRegion) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchId = inc.id.toLowerCase().includes(q);
        const matchLoc = inc.location.toLowerCase().includes(q);
        if (!matchId && !matchLoc) return false;
      }
      return true;
    });
  }, [incidentsList, searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion, selectedDate]);

  const selectedIncident = useMemo(() => {
    return incidentsList.find(i => i.id === selectedIncidentId) || filteredIncidents[0] || incidentsList[0];
  }, [selectedIncidentId, filteredIncidents, incidentsList]);

  const handleUpdateStatus = (id, newStatus) => {
    setIncidentsList(prev => prev.map(inc => {
      if (inc.id === id) {
        return { ...inc, status: newStatus };
      }
      return inc;
    }));
    if (onShowToast) onShowToast(`Updated #${id} status to ${newStatus}`);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRisk('ALL');
    setSelectedClassification('ALL');
    setSelectedStatus('ALL');
    setSelectedRegion('ALL');
    setSelectedDate('ALL');
    if (onShowToast) onShowToast('Reset all filters');
  };

  return (
    <div className="page-view incidents-page">
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">🚨 Incident Management</h1>
          <p className="page-subtitle">Review, investigate, prioritize, and dispatch ground operations for detected thermal events.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => onShowToast && onShowToast("Exported all incident logs to CSV")}>
            📥 Export Incidents Log
          </button>
        </div>
      </div>

      <Filters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedRisk={selectedRisk}
        setSelectedRisk={setSelectedRisk}
        selectedClassification={selectedClassification}
        setSelectedClassification={setSelectedClassification}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        selectedRegion={selectedRegion}
        setSelectedRegion={setSelectedRegion}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        onResetFilters={handleResetFilters}
        onShowToast={onShowToast}
      />

      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 410px' }}>
        <div className="recent-incidents-card">
          <div className="table-header-row">
            <h3 className="table-title">Incidents Master Records</h3>
            <span className="table-count-badge">{filteredIncidents.length} Detections</span>
          </div>

          <div className="table-scroll-wrapper">
            <table className="incidents-table">
              <thead>
                <tr>
                  <th>Incident ID</th>
                  <th>Location & State</th>
                  <th>Classification</th>
                  <th>Risk Score</th>
                  <th>AI Confidence</th>
                  <th>First Detected</th>
                  <th>Last Detected</th>
                  <th>Status</th>
                  <th>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="empty-table-cell">No incidents match the active filters.</td>
                  </tr>
                ) : (
                  filteredIncidents.map((inc) => {
                    const isSelected = inc.id === selectedIncidentId;
                    return (
                      <tr
                        key={inc.id}
                        className={`table-row ${isSelected ? 'row-selected' : ''}`}
                        onClick={() => setSelectedIncidentId(inc.id)}
                      >
                        <td className="cell-id">
                          <span className="id-highlight">#{inc.id}</span>
                        </td>
                        <td className="cell-location">
                          <div className="loc-title">{inc.location}</div>
                          <div className="loc-sub">{inc.facilityName}</div>
                        </td>
                        <td>
                          <span className="classification-pill">{inc.classification}</span>
                        </td>
                        <td>
                          <span
                            className="score-pill"
                            style={{
                              color: inc.riskScore >= 75 ? '#ef4444' : inc.riskScore >= 50 ? '#f97316' : '#eab308'
                            }}
                          >
                            {inc.riskScore} / 100
                          </span>
                        </td>
                        <td>{inc.confidence}%</td>
                        <td>{inc.firstDetected}</td>
                        <td>{inc.lastDetected}</td>
                        <td>
                          <span className={`badge ${inc.status === 'HIGH RISK' ? 'badge-high' : inc.status === 'MEDIUM RISK' ? 'badge-medium' : 'badge-warning'}`}>
                            {inc.status}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="table-action-btns" style={{ display: 'flex', gap: '4px' }}>
                            <button
                              className="btn btn-sm"
                              title="Mark Reviewed"
                              onClick={() => handleUpdateStatus(inc.id, 'NEEDS REVIEW')}
                            >
                              Review
                            </button>
                            <button
                              className="btn btn-sm btn-primary"
                              title="Set Monitoring"
                              onClick={() => handleUpdateStatus(inc.id, 'MONITORING')}
                            >
                              Monitor
                            </button>
                            <button
                              className="btn btn-sm"
                              style={{ backgroundColor: '#10b981', color: '#fff', border: 'none' }}
                              title="Resolve Incident"
                              onClick={() => handleUpdateStatus(inc.id, 'RESOLVED')}
                            >
                              Resolve
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <IncidentPanel
          incident={selectedIncident}
          onShowToast={onShowToast}
        />
      </div>
    </div>
  );
}
