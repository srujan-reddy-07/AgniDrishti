import React, { useState, useEffect, useMemo } from 'react';
import Filters from '../components/Filters.jsx';
import IncidentPanel from '../components/IncidentPanel.jsx';
import { getIncidents, updateIncidentReview } from '../api/incidents.js';
import { IS_DEMO_MODE } from '../api/config.js';
import { dummyIncidents } from '../data/dummyIncidents.js';

export default function IncidentsPage({ onShowToast, theme }) {
  const [incidentsList, setIncidentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const fetchBackendIncidents = async () => {
    if (IS_DEMO_MODE) {
      setIncidentsList(dummyIncidents);
      if (dummyIncidents.length > 0) setSelectedIncidentId(dummyIncidents[0].id);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getIncidents({ limit: 100 });
      const list = Array.isArray(data) ? data : [];
      setIncidentsList(list);
      if (list.length > 0) {
        setSelectedIncidentId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackendIncidents();
  }, []);

  // Filtered dataset
  const filteredIncidents = useMemo(() => {
    return incidentsList.filter((inc) => {
      const riskLvl = inc.risk_level || inc.riskLevel || (inc.status === 'HIGH RISK' ? 'HIGH' : 'LOW');
      const incClass = inc.classification || 'Other Thermal Anomaly';
      const incState = inc.state || 'Gujarat';
      const incStatus = inc.review_status || inc.status || 'NEEDS_REVIEW';

      if (selectedRisk !== 'ALL' && riskLvl !== selectedRisk && inc.status !== selectedRisk) return false;
      if (selectedClassification !== 'ALL' && incClass !== selectedClassification) return false;
      if (selectedStatus !== 'ALL' && incStatus !== selectedStatus && inc.status !== selectedStatus) return false;
      if (selectedRegion !== 'ALL' && incState !== selectedRegion) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const incIdStr = String(inc.incident_code || inc.id || '').toLowerCase();
        const locStr = String(inc.location || '').toLowerCase();
        if (!incIdStr.includes(q) && !locStr.includes(q)) return false;
      }
      return true;
    });
  }, [incidentsList, searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion, selectedDate]);

  const selectedIncident = useMemo(() => {
    if (!selectedIncidentId) return filteredIncidents[0] || incidentsList[0] || null;
    return incidentsList.find(i => (i.id === selectedIncidentId || i.incident_id === selectedIncidentId || i.incident_code === selectedIncidentId)) || filteredIncidents[0] || incidentsList[0] || null;
  }, [selectedIncidentId, filteredIncidents, incidentsList]);

  // Review Status Handler
  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await updateIncidentReview(id, newStatus);
      setIncidentsList(prev => prev.map(inc => {
        if (inc.id === id) {
          return { ...inc, review_status: newStatus };
        }
        return inc;
      }));
      if (onShowToast) onShowToast(`Updated #${id} review status to ${newStatus}`);
    } catch (err) {
      if (onShowToast) onShowToast(`Review status update failed: ${err.message}`);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRisk('ALL');
    setSelectedClassification('ALL');
    setSelectedStatus('ALL');
    setSelectedRegion('ALL');
    setSelectedDate('ALL');
    if (incidentsList.length > 0) setSelectedIncidentId(incidentsList[0].id);
    if (onShowToast) onShowToast('Reset all filters');
  };

  return (
    <div className="page-view incidents-page">
      {/* Page Header */}
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">🚨 Incident Management</h1>
          <p className="page-subtitle">Review, investigate, prioritize, and dispatch ground operations for detected thermal events.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => onShowToast && onShowToast("Exported all incident logs to CSV")}>
            📥 Export Incidents Log
          </button>
          <button className="btn" onClick={fetchBackendIncidents} style={{ marginLeft: '8px' }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🔄</div>
          <div style={{ fontWeight: 700, color: 'var(--color-primary-light)' }}>Loading incident records from backend...</div>
        </div>
      )}

      {error && !loading && (
        <div style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', marginBottom: '1rem', color: '#ef4444' }}>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '0.4rem' }}>⚠️ {error}</div>
          <button className="btn btn-danger" onClick={fetchBackendIncidents}>Retry Connection</button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Filter Controls */}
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

          {/* Grid: Incidents Data Table (Left) & Detailed Incident Drawer (Right) */}
          <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 410px' }}>
            {/* Table View */}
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
                      <th>Status</th>
                      <th>Quick Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIncidents.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="empty-table-cell">No incidents match the active filters.</td>
                      </tr>
                    ) : (
                      filteredIncidents.map((inc) => {
                        const incId = inc.id;
                        const codeStr = inc.incident_code || `#${incId}`;
                        const isSelected = incId === selectedIncidentId;
                        const riskVal = inc.risk_score || inc.riskScore || 50;
                        const confVal = inc.ai_confidence !== undefined && inc.ai_confidence !== null
                          ? Math.round(inc.ai_confidence <= 1.0 ? inc.ai_confidence * 100 : inc.ai_confidence)
                          : (inc.confidence || 'N/A');

                        const revStatus = inc.review_status || inc.status || 'NEEDS_REVIEW';

                        return (
                          <tr
                            key={incId}
                            className={`table-row ${isSelected ? 'row-selected' : ''}`}
                            onClick={() => setSelectedIncidentId(incId)}
                          >
                            <td className="cell-id">
                              <span className="id-highlight">{codeStr}</span>
                            </td>
                            <td className="cell-location">
                              <div className="loc-title">{inc.location}</div>
                              <div className="loc-sub">{inc.state} Sector</div>
                            </td>
                            <td>
                              <span className="classification-pill">{inc.classification || 'Other Thermal Anomaly'}</span>
                            </td>
                            <td>
                              <span
                                className="score-pill"
                                style={{
                                  color: riskVal >= 80 ? '#ef4444' : riskVal >= 60 ? '#f97316' : '#eab308'
                                }}
                              >
                                {riskVal} / 100
                              </span>
                            </td>
                            <td>{confVal !== 'N/A' ? `${confVal}%` : 'N/A'}</td>
                            <td>{inc.first_seen ? new Date(inc.first_seen).toLocaleString() : (inc.firstDetected || 'N/A')}</td>
                            <td>
                              <span className={`badge ${revStatus === 'AUTO_FLAGGED' || revStatus === 'HIGH RISK' ? 'badge-high' : 'badge-medium'}`}>
                                {revStatus}
                              </span>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <div className="table-action-btns" style={{ display: 'flex', gap: '4px' }}>
                                <button
                                  className="btn btn-sm"
                                  style={{ backgroundColor: '#10b981', color: '#fff', border: 'none' }}
                                  title="Verify Fire"
                                  onClick={() => handleUpdateStatus(incId, 'VERIFIED')}
                                >
                                  Verify
                                </button>
                                <button
                                  className="btn btn-sm"
                                  style={{ backgroundColor: '#eab308', color: '#1e293b', border: 'none' }}
                                  title="Needs Review"
                                  onClick={() => handleUpdateStatus(incId, 'NEEDS_REVIEW')}
                                >
                                  Review
                                </button>
                                <button
                                  className="btn btn-sm"
                                  style={{ backgroundColor: '#64748b', color: '#fff', border: 'none' }}
                                  title="Dismiss Incident"
                                  onClick={() => handleUpdateStatus(incId, 'DISMISSED')}
                                >
                                  Dismiss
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

            {/* Detailed Incident Intelligence Panel */}
            <IncidentPanel
              incident={selectedIncident}
              onShowToast={onShowToast}
              onReviewUpdated={(id, status) => handleUpdateStatus(id, status)}
            />
          </div>
        </>
      )}
    </div>
  );
}
