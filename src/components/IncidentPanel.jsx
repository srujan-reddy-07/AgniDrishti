import React, { useState, useEffect } from 'react';
import { getIncidentIntelligence, updateIncidentReview } from '../api/incidents.js';

export default function IncidentPanel({ incident, onShowToast, onReviewUpdated }) {
  const [intelData, setIntelData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reviewing, setReviewing] = useState(false);

  const incidentId = incident ? (incident.incident_id || incident.id) : null;

  useEffect(() => {
    if (!incidentId) {
      setIntelData(null);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    getIncidentIntelligence(incidentId)
      .then((data) => {
        if (isMounted) {
          setIntelData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.warn('Intelligence fetch warning, falling back to passed object:', err);
          setError('Live intelligence fetch unavailable. Showing available properties.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [incidentId]);

  const handleReviewStatus = async (newStatus) => {
    if (!incidentId || reviewing) return;
    setReviewing(true);
    try {
      await updateIncidentReview(incidentId, newStatus, `Updated status to ${newStatus} from UI panel.`);
      if (onShowToast) onShowToast(`Incident #${incidentId} status updated to ${newStatus}`);
      
      // Refresh local intelligence
      const updatedData = await getIncidentIntelligence(incidentId);
      setIntelData(updatedData);

      if (onReviewUpdated) onReviewUpdated(incidentId, newStatus);
    } catch (err) {
      if (onShowToast) onShowToast(`Failed to update review status: ${err.message}`);
    } finally {
      setReviewing(false);
    }
  };

  if (!incident) {
    return (
      <aside className="incident-panel-card incident-panel-empty">
        <div className="empty-icon" style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📍</div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '0.5rem' }}>Select an Incident</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4', maxWidth: '280px', margin: '0 auto' }}>
          Select an incident on the map or table to view live intelligence, anomaly scores, and risk explanations.
        </p>
      </aside>
    );
  }

  // Derive display metrics from live intelData or fallback to incident prop
  const code = intelData?.incident_code || incident.incident_code || `#${incident.id}`;
  const locationName = intelData?.location || incident.location || 'Surat Industrial Hub';
  const stateName = intelData?.state || incident.state || 'Gujarat';
  const classification = intelData?.classification || incident.classification || 'Thermal Hotspot';
  
  const riskScore = intelData?.risk?.score ?? (incident.risk_score || incident.riskScore || 50);
  const riskLevel = intelData?.risk?.level || incident.risk_level || incident.riskLevel || 'MEDIUM';

  const aiConfidence = intelData?.ai_confidence !== undefined && intelData?.ai_confidence !== null
    ? (intelData.ai_confidence <= 1.0 ? Math.round(intelData.ai_confidence * 100) : Math.round(intelData.ai_confidence))
    : (incident.ai_confidence ? Math.round(incident.ai_confidence * 100) : (incident.confidence || null));

  const anomalyScore = intelData?.anomaly?.score !== undefined && intelData?.anomaly?.score !== null
    ? intelData.anomaly.score
    : (incident.anomaly_score || null);

  const anomalyStatus = intelData?.anomaly?.status || incident.anomaly_status || 'NORMAL';
  const reviewStatus = intelData?.review_status || incident.review_status || 'NEEDS_REVIEW';
  const modelVersion = intelData?.model_version || incident.model_version || 'rf-v1.0.0';

  const explanation = intelData?.explanation || incident.explanation_obj;
  const riskFactors = intelData?.risk_factors || {};

  const getRiskScoreColor = (score) => {
    if (score >= 80) return '#ef4444';
    if (score >= 60) return '#f97316';
    if (score >= 30) return '#eab308';
    return '#10b981';
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'CRITICAL' || s === 'HIGH RISK' || s === 'AUTO_FLAGGED') {
      return <span className="badge badge-high"><span className="pulse-dot high-risk"></span> {s}</span>;
    }
    if (s === 'HIGH' || s === 'MEDIUM RISK') {
      return <span className="badge badge-medium">{s}</span>;
    }
    if (s === 'NEEDS_REVIEW' || s === 'NEEDS REVIEW') {
      return <span className="badge badge-warning">NEEDS REVIEW</span>;
    }
    if (s === 'VERIFIED') {
      return <span className="badge badge-normal" style={{ backgroundColor: 'rgba(16,185,129,0.2)', color: '#10b981' }}>✓ VERIFIED</span>;
    }
    if (s === 'DISMISSED') {
      return <span className="badge" style={{ backgroundColor: 'rgba(148,163,184,0.2)', color: '#94a3b8' }}>DISMISSED</span>;
    }
    return <span className="badge badge-normal">{s}</span>;
  };

  return (
    <aside className="incident-panel-card">
      {/* Header */}
      <div className="panel-header">
        <div className="panel-header-top">
          <div className="incident-id-tag">
            <span className="id-label">INCIDENT</span>
            <span className="id-number">{code}</span>
          </div>
          {getStatusBadge(reviewStatus)}
        </div>
        <h2 className="panel-location-title">{locationName}</h2>
        <div className="panel-classification-sub">
          <span style={{ color: 'var(--color-primary-light)', fontWeight: 700 }}>{classification}</span>
          <span className="bullet-dot"> • </span>
          <span>{stateName} Sector</span>
        </div>
      </div>

      {loading && (
        <div className="panel-loading-bar" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', color: 'var(--color-primary-light)' }}>
          🔄 Loading live incident intelligence telemetry...
        </div>
      )}

      {/* Intelligence Metric Blocks */}
      <div className="panel-scores-block">
        {/* Risk Score */}
        <div className="score-box">
          <div className="score-label">RISK SCORE ({riskLevel})</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: getRiskScoreColor(riskScore) }}>
              {riskScore} <span className="score-denom">/ 100</span>
            </span>
            <span className="score-subtext">Danger Level</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${riskScore}%`,
                backgroundColor: getRiskScoreColor(riskScore)
              }}
            ></div>
          </div>
        </div>

        {/* AI Classifier Confidence */}
        <div className="score-box">
          <div className="score-label">AI CONFIDENCE</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: '#3b82f6' }}>
              {aiConfidence !== null ? `${aiConfidence}%` : 'N/A'}
            </span>
            <span className="score-subtext">Model Certainty</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${aiConfidence || 0}%`,
                backgroundColor: '#3b82f6'
              }}
            ></div>
          </div>
        </div>

        {/* Anomaly Score */}
        <div className="score-box">
          <div className="score-label">ANOMALY SCORE</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: anomalyStatus === 'HIGHLY_UNUSUAL' ? '#ef4444' : '#a855f7' }}>
              {anomalyScore !== null ? anomalyScore : 'N/A'}
            </span>
            <span className="score-subtext">{anomalyStatus}</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${(anomalyScore || 0) * 100}%`,
                backgroundColor: anomalyStatus === 'HIGHLY_UNUSUAL' ? '#ef4444' : '#a855f7'
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Telemetry Details */}
      <div className="telemetry-grid">
        <div className="telemetry-item">
          <span className="metric-label">Peak FRP</span>
          <span className="metric-val highlight-frp">{incident.peak_frp || incident.frp || 0} MW</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Max Brightness</span>
          <span className="metric-val">{incident.maximum_brightness || incident.brightness || 'N/A'} K</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Observation Passes</span>
          <span className="metric-val">{incident.observation_count || 1} pass(es)</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Industrial Proximity</span>
          <span className="metric-val">
            {incident.nearest_industrial_distance !== undefined && incident.nearest_industrial_distance !== null
              ? `${incident.nearest_industrial_distance} km`
              : (incident.industrialDistance ? `${incident.industrialDistance} km` : 'N/A')}
          </span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Model Version</span>
          <span className="metric-val">{modelVersion}</span>
        </div>
        <div className="telemetry-item">
          <span className="metric-label">Review Status</span>
          <span className="metric-val" style={{ fontWeight: 700 }}>{reviewStatus}</span>
        </div>
      </div>

      {/* Explainable AI Summary */}
      {explanation && (
        <div className="danger-factors-section" style={{ marginTop: '1rem' }}>
          <div className="danger-section-title">
            <span className="warning-icon">💡</span>
            <span>Why is this event risk score {riskScore}?</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-color)', lineHeight: '1.4', marginBottom: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
            {explanation.summary}
          </p>

          {explanation.top_factors && explanation.top_factors.length > 0 && (
            <div className="factors-list">
              {explanation.top_factors.map((tf, idx) => (
                <div key={idx} className="factor-card">
                  <div className="factor-header-row">
                    <span className="factor-name">{tf.factor}</span>
                    <span className="factor-stat-badge" style={{ color: tf.impact === 'HIGH' ? '#ef4444' : '#f97316' }}>
                      Score: {tf.score}/100
                    </span>
                  </div>
                  <p className="factor-detail-text">{tf.reason}</p>
                  <div className="factor-bar-track">
                    <div
                      className="factor-bar-fill"
                      style={{
                        width: `${tf.score}%`,
                        backgroundColor: tf.impact === 'HIGH' ? '#ef4444' : '#f97316'
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Visual Risk Factor Breakdown */}
      {riskFactors && Object.keys(riskFactors).length > 0 && (
        <div className="danger-factors-section" style={{ marginTop: '1rem' }}>
          <div className="danger-section-title">
            <span>Factor Telemetry Availability</span>
          </div>
          <div className="factors-list">
            {Object.entries(riskFactors).map(([key, fObj]) => {
              const name = key.replace('_', ' ').toUpperCase();
              const isAvail = fObj?.available;
              const valScore = isAvail && fObj?.score !== null ? fObj.score : 'N/A';

              return (
                <div key={key} className="factor-card" style={{ opacity: isAvail ? 1 : 0.6 }}>
                  <div className="factor-header-row">
                    <span className="factor-name" style={{ fontSize: '0.78rem' }}>{name}</span>
                    <span className="factor-stat-badge">{valScore !== 'N/A' ? `${valScore}/100` : 'N/A'}</span>
                  </div>
                  <p className="factor-detail-text" style={{ fontSize: '0.75rem' }}>{fObj?.reason || 'No telemetry'}</p>
                  {isAvail && valScore !== 'N/A' && (
                    <div className="factor-bar-track">
                      <div className="factor-bar-fill" style={{ width: `${valScore}%`, backgroundColor: '#3b82f6' }}></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Human Review Actions */}
      <div className="panel-actions-footer" style={{ marginTop: '1.2rem' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          HUMAN-IN-THE-LOOP REVIEW
        </div>
        <div className="action-button-row">
          <button
            className="btn flex-1"
            style={{ backgroundColor: '#10b981', color: '#ffffff', borderColor: '#10b981' }}
            disabled={reviewing}
            onClick={() => handleReviewStatus('VERIFIED')}
          >
            ✓ Verify Fire
          </button>

          <button
            className="btn flex-1"
            style={{ backgroundColor: '#eab308', color: '#1e293b', borderColor: '#eab308' }}
            disabled={reviewing}
            onClick={() => handleReviewStatus('NEEDS_REVIEW')}
          >
            ⏱️ Flag Review
          </button>

          <button
            className="btn flex-1"
            style={{ backgroundColor: '#64748b', color: '#ffffff', borderColor: '#64748b' }}
            disabled={reviewing}
            onClick={() => handleReviewStatus('DISMISSED')}
          >
            ✕ Dismiss
          </button>
        </div>
      </div>
    </aside>
  );
}
