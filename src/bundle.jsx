// AgniDrishti Multi-Page AI Industrial Fire Intelligence Application Bundle
// Connected to FastAPI Backend (PostgreSQL/PostGIS, NASA FIRMS, ML, Risk Engine, XAI, Alerts, Human Review)
const { useState, useMemo, useEffect, useRef } = React;

// --- API CONFIGURATION & CLIENT ---
const API_BASE_URL = 'http://localhost:8000';
const POLL_INTERVAL_MS = 30000;
const IS_DEMO_MODE = false;

async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };

  try {
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const errText = await res.text();
      let detail = `HTTP ${res.status} ${res.statusText}`;
      try {
        const parsed = JSON.parse(errText);
        if (parsed.detail) detail = parsed.detail;
      } catch (e) {}
      throw new Error(detail);
    }
    return await res.json();
  } catch (err) {
    console.error(`[API Error] ${options.method || 'GET'} ${url}:`, err);
    throw err;
  }
}

async function getIncidents(params = {}) {
  const qp = new URLSearchParams();
  if (params.limit) qp.append('limit', params.limit);
  const qs = qp.toString();
  return await apiFetch(`/api/incidents${qs ? `?${qs}` : ''}`);
}

async function getIncidentIntelligence(id) {
  return await apiFetch(`/api/incidents/${id}/intelligence`);
}

async function updateIncidentReview(id, reviewStatus, reviewerNotes = '') {
  return await apiFetch(`/api/incidents/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ review_status: reviewStatus, reviewer_notes: reviewerNotes })
  });
}

async function getAlerts(params = {}) {
  const qp = new URLSearchParams();
  if (params.acknowledged !== undefined) qp.append('acknowledged', params.acknowledged);
  if (params.limit) qp.append('limit', params.limit || 50);
  const qs = qp.toString();
  return await apiFetch(`/api/alerts${qs ? `?${qs}` : ''}`);
}

async function acknowledgeAlert(alertId) {
  return await apiFetch(`/api/alerts/${alertId}/acknowledge`, { method: 'POST' });
}

async function getFireObservations(params = {}) {
  const qp = new URLSearchParams();
  if (params.limit) qp.append('limit', params.limit || 50);
  const qs = qp.toString();
  return await apiFetch(`/api/fire-observations${qs ? `?${qs}` : ''}`);
}

// --- OPTIONAL FALLBACK DEMO DATASET (Used ONLY if IS_DEMO_MODE=true) ---
const dummyIncidents = [
  {
    id: 1,
    incident_code: "AG-1042",
    location: "Hazira Petrochemical Complex, Surat",
    state: "Gujarat",
    latitude: 21.1147,
    longitude: 72.6514,
    classification: "Unplanned Industrial Fire",
    confidence: 91,
    risk_score: 87,
    risk_level: "CRITICAL",
    peak_frp: 148.5,
    maximum_brightness: 354.2,
    first_seen: "2026-09-05T14:22:00Z",
    review_status: "NEEDS_REVIEW",
    nearest_industrial_distance: 0.4
  },
  {
    id: 2,
    incident_code: "AG-1045",
    location: "Angul Heavy Metallurgy Hub",
    state: "Odisha",
    latitude: 20.8392,
    longitude: 85.1511,
    classification: "Industrial Flare Anomaly",
    confidence: 88,
    risk_score: 79,
    risk_level: "HIGH",
    peak_frp: 112.0,
    maximum_brightness: 346.8,
    first_seen: "2026-09-05T13:05:00Z",
    review_status: "AUTO_FLAGGED",
    nearest_industrial_distance: 0.2
  }
];

// --- NAVBAR COMPONENT ---
function Navbar({ currentPath, onNavigate, theme, toggleTheme, notificationsOpen, setNotificationsOpen }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    getAlerts({ acknowledged: false, limit: 20 })
      .then(res => {
        if (!active) return;
        const list = Array.isArray(res) ? res : (res.value || []);
        setUnreadCount(list.length);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [notificationsOpen]);

  const navItems = [
    { label: 'Overview', path: '/' },
    { label: 'Live Monitoring', path: '/live' },
    { label: 'Incidents', path: '/incidents' },
    { label: 'Analytics', path: '/analytics' },
    { label: 'History', path: '/history' }
  ];

  return (
    <header className="navbar-header">
      <div className="navbar-logo-group" onClick={() => onNavigate('/')} style={{ cursor: 'pointer' }}>
        <div className="logo-icon-box"><span className="fire-icon">🔥</span></div>
        <div className="logo-text-group">
          <span className="logo-title">AgniDrishti</span>
          <span className="logo-tagline">AI INDUSTRIAL FIRE INTELLIGENCE</span>
        </div>
      </div>

      <nav className="navbar-links">
        {navItems.map(item => (
          <button
            key={item.path}
            className={`nav-link-btn ${currentPath === item.path ? 'active' : ''}`}
            onClick={() => onNavigate(item.path)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="navbar-controls">
        <div className="system-status-indicator"><span className="pulse-dot online"></span> SYSTEM ONLINE</div>
        <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle Dark/Light Mode">
          {theme === 'dark' ? '🌙' : '☀️'}
        </button>
        <div className="notification-bell-box" onClick={() => setNotificationsOpen(!notificationsOpen)}>
          <span className="bell-icon">🔔</span>
          {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
        </div>
      </div>
    </header>
  );
}

// --- SUMMARY CARDS ---
function SummaryCards({ incidents = [], selectedRiskFilter, setSelectedRiskFilter, onShowToast }) {
  const metrics = useMemo(() => {
    const list = Array.isArray(incidents) ? incidents : [];
    const activeCount = list.length;
    const highRisk = list.filter(i => (i.risk_level === 'HIGH' || i.risk_level === 'CRITICAL' || (i.risk_score || 0) >= 60)).length;
    const needsReview = list.filter(i => (i.review_status === 'NEEDS_REVIEW' || i.status === 'NEEDS REVIEW')).length;
    const totalFrpVal = list.reduce((acc, i) => acc + (i.peak_frp || i.frp || 0), 0);
    const totalFrp = totalFrpVal > 0 ? Math.round(totalFrpVal).toLocaleString() : (activeCount > 0 ? '0' : 'N/A');
    return { activeCount, highRisk, needsReview, totalFrp };
  }, [incidents]);

  const cards = [
    { id: 'ALL', title: 'Active Incidents', value: metrics.activeCount, unit: 'Events', trend: 'Live Backend Data', trendType: 'negative', color: 'blue', icon: '🚨' },
    { id: 'HIGH RISK', title: 'High Risk', value: metrics.highRisk, unit: 'Critical', trend: 'Requires priority action', trendType: 'critical', color: 'red', icon: '⚠️' },
    { id: 'NEEDS REVIEW', title: 'Needs Review', value: metrics.needsReview, unit: 'Pending Ops', trend: 'Awaiting analyst verify', trendType: 'warning', color: 'amber', icon: '⏱️' },
    { id: 'FRP', title: 'Thermal Output', value: metrics.totalFrp, unit: 'MW FRP', trend: 'Total radiative power', trendType: 'neutral', color: 'orange', icon: '🔥' },
    { id: 'FACILITIES', title: 'Industrial Sites', value: 'N/A', unit: 'Monitored', trend: 'PostGIS registered', trendType: 'positive', color: 'green', icon: '🏢' }
  ];

  return (
    <section className="summary-cards-grid">
      {cards.map(card => {
        const isSelected = selectedRiskFilter === card.id;
        return (
          <div
            key={card.id}
            className={`summary-card summary-card-${card.color} ${isSelected ? 'selected' : ''}`}
            onClick={() => {
              if (setSelectedRiskFilter) {
                setSelectedRiskFilter(card.id);
                if (onShowToast) onShowToast(`Filtered by ${card.title}`);
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <div className="card-header-row">
              <span className="card-title">{card.title}</span>
              <div className={`card-icon-bubble icon-${card.color}`}>{card.icon}</div>
            </div>
            <div className="card-value-row">
              <span className="card-value">{card.value}</span>
              <span className="card-unit">{card.unit}</span>
            </div>
            <div className="card-footer-row">
              <span className={`card-trend-badge trend-${card.trendType}`}>{card.trend}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}

// --- FILTERS BAR ---
function Filters({ searchQuery, setSearchQuery, selectedRisk, setSelectedRisk, selectedClassification, setSelectedClassification, selectedStatus, setSelectedStatus, selectedRegion, setSelectedRegion, onResetFilters }) {
  return (
    <section className="filters-bar-card">
      <div className="search-input-box">
        <span className="search-icon">🔍</span>
        <input type="text" placeholder="Search by Incident ID, Facility, City, State..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
      </div>

      <div className="select-group">
        <select value={selectedRisk} onChange={e => setSelectedRisk(e.target.value)}>
          <option value="ALL">All Risk Levels</option>
          <option value="CRITICAL">Critical Risk (&gt;=80)</option>

          <option value="HIGH">High Risk (60-79)</option>
          <option value="MEDIUM">Medium Risk (30-59)</option>
          <option value="LOW">Low Risk (&lt;30)</option>
        </select>

        <select value={selectedClassification} onChange={e => setSelectedClassification(e.target.value)}>
          <option value="ALL">All Classifications</option>
          <option value="Unplanned Industrial Fire">Industrial Fire</option>
          <option value="Industrial Flare Anomaly">Gas Flare</option>
          <option value="Other Thermal Anomaly">Other Anomaly</option>
        </select>

        <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}>
          <option value="ALL">All Review Statuses</option>
          <option value="NEEDS_REVIEW">Needs Review</option>
          <option value="AUTO_FLAGGED">Auto Flagged</option>
          <option value="VERIFIED">Verified</option>
          <option value="DISMISSED">Dismissed</option>
        </select>

        <select value={selectedRegion} onChange={e => setSelectedRegion(e.target.value)}>
          <option value="ALL">All Regions (India)</option>
          <option value="Gujarat">Gujarat</option>
          <option value="Odisha">Odisha</option>
          <option value="Maharashtra">Maharashtra</option>
          <option value="Chhattisgarh">Chhattisgarh</option>
          <option value="Rajasthan">Rajasthan</option>
        </select>

        <button className="btn btn-reset" onClick={onResetFilters}>Reset</button>
      </div>
    </section>
  );
}

// --- LEAFLET MAP ---
function FireMap({ incidents = [], selectedIncidentId, onSelectIncident, theme = 'dark' }) {
  const mapRef = useRef(null);
  const leafletInstance = useRef(null);
  const markersLayer = useRef(null);

  useEffect(() => {
    if (!mapRef.current || leafletInstance.current) return;
    const L = window.L;
    if (!L) return;

    const map = L.map(mapRef.current, { center: [20.5937, 78.9629], zoom: 5, zoomControl: false, attributionControl: false });
    leafletInstance.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
    markersLayer.current = L.layerGroup().addTo(map);

    return () => {
      if (leafletInstance.current) {
        leafletInstance.current.remove();
        leafletInstance.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const L = window.L;
    if (!L || !leafletInstance.current || !markersLayer.current) return;

    markersLayer.current.clearLayers();

    incidents.forEach(inc => {
      const incId = inc.id;
      const isSelected = incId === selectedIncidentId;
      const riskLvl = inc.risk_level || (inc.risk_score >= 80 ? 'CRITICAL' : inc.risk_score >= 60 ? 'HIGH' : inc.risk_score >= 30 ? 'MEDIUM' : 'LOW');

      let color = '#10b981';
      if (riskLvl === 'CRITICAL') color = '#dc2626';
      else if (riskLvl === 'HIGH') color = '#ef4444';
      else if (riskLvl === 'MEDIUM') color = '#f97316';

      const size = isSelected ? 24 : 14;
      const zIndex = isSelected ? 1000 : 1;

      const icon = L.divIcon({
        className: `custom-map-icon ${isSelected ? 'selected-marker' : ''}`,
        html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background-color:${color};border:${isSelected ? '3px' : '2px'} solid #fff;box-shadow:0 0 ${isSelected ? '16px' : '6px'} ${color};cursor:pointer;"></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });

      const marker = L.marker([inc.latitude, inc.longitude], { icon, zIndexOffset: zIndex });
      marker.bindTooltip(`
        <div style="font-family:Inter,sans-serif;font-size:12px;padding:3px;">
          <b style="color:${color}">#${inc.incident_code || incId} • ${riskLvl}</b>
          <div>${inc.location}</div>
          <div style="font-size:11px;color:#94a3b8">Score: ${inc.risk_score || 50}/100 | FRP: ${inc.peak_frp || inc.frp || 0} MW</div>
        </div>
      `, { direction: 'top', offset: [0, -10] });

      marker.on('click', () => {
        if (onSelectIncident) onSelectIncident(incId);
      });

      markersLayer.current.addLayer(marker);
    });
  }, [incidents, selectedIncidentId]);

  useEffect(() => {
    if (!selectedIncidentId || !leafletInstance.current) return;
    const selected = incidents.find(i => i.id === selectedIncidentId || i.incident_id === selectedIncidentId);
    if (selected && selected.latitude && selected.longitude) {
      leafletInstance.current.flyTo([selected.latitude, selected.longitude], 8, { duration: 1.2 });
    }
  }, [selectedIncidentId, incidents]);

  return (
    <div className="map-card-wrapper">
      <div className="map-header-bar">
        <div className="map-title-group">
          <div className="map-title">
            <span>Thermal Anomaly & Industrial Exposure Map</span>
            <span className="live-pill"><span className="pulse-dot high-risk"></span> LIVE SATELLITE</span>
          </div>
          <div className="map-subtext">MODIS & VIIRS Infrared Telemetry • India Sector</div>
        </div>
      </div>
      <div className="map-container-relative">
        <div ref={mapRef} className="leaflet-map-canvas"></div>
        <div className="map-legend-box">
          <div className="legend-title">LAYER LEGEND</div>
          <div className="legend-items">
            <div className="legend-item"><span className="legend-dot high"></span> Critical / High Risk</div>
            <div className="legend-item"><span className="legend-dot medium"></span> Medium Risk</div>
            <div className="legend-item"><span className="legend-dot normal"></span> Low Risk / Normal</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- INCIDENT PANEL ---
function IncidentPanel({ incident, onShowToast, onReviewUpdated }) {
  const [intelData, setIntelData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const incidentId = incident ? incident.id : null;

  useEffect(() => {
    if (!incidentId) { setIntelData(null); return; }
    let active = true;
    setLoading(true);

    getIncidentIntelligence(incidentId)
      .then(data => {
        if (active) { setIntelData(data); setLoading(false); }
      })
      .catch(err => {
        if (active) { setLoading(false); }
      });

    return () => { active = false; };
  }, [incidentId]);

  const handleReview = async (newStatus) => {
    if (!incidentId || reviewing) return;
    setReviewing(true);
    try {
      await updateIncidentReview(incidentId, newStatus, `Updated to ${newStatus} from UI.`);
      if (onShowToast) onShowToast(`Incident #${incidentId} updated to ${newStatus}`);
      const updated = await getIncidentIntelligence(incidentId);
      setIntelData(updated);
      if (onReviewUpdated) onReviewUpdated(incidentId, newStatus);
    } catch (err) {
      if (onShowToast) onShowToast(`Review status update failed: ${err.message}`);
    } finally {
      setReviewing(false);
    }
  };

  if (!incident) {
    return (
      <aside className="incident-panel-card incident-panel-empty">
        <div className="empty-icon" style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📍</div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '0.5rem' }}>Select an Incident</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
          Select an incident on the map or table to view live intelligence, anomaly scores, and risk explanations.
        </p>
      </aside>
    );
  }

  const code = intelData?.incident_code || incident.incident_code || `#${incident.id}`;
  const locationName = intelData?.location || incident.location || 'Industrial Area';
  const stateName = intelData?.state || incident.state || 'Gujarat';
  const classification = intelData?.classification || incident.classification || 'Thermal Anomaly';
  const riskScore = intelData?.risk?.score ?? (incident.risk_score || 50);
  const riskLevel = intelData?.risk?.level || incident.risk_level || 'MEDIUM';

  const aiConfidence = intelData?.ai_confidence !== undefined && intelData?.ai_confidence !== null
    ? Math.round(intelData.ai_confidence <= 1.0 ? intelData.ai_confidence * 100 : intelData.ai_confidence)
    : null;

  const anomalyScore = intelData?.anomaly?.score ?? incident.anomaly_score ?? null;
  const anomalyStatus = intelData?.anomaly?.status || incident.anomaly_status || 'NORMAL';
  const reviewStatus = intelData?.review_status || incident.review_status || 'NEEDS_REVIEW';
  const explanation = intelData?.explanation;
  const riskFactors = intelData?.risk_factors || {};

  const getRiskScoreColor = (score) => {
    if (score >= 80) return '#ef4444';
    if (score >= 60) return '#f97316';
    if (score >= 30) return '#eab308';
    return '#10b981';
  };

  return (
    <aside className="incident-panel-card">
      <div className="panel-header">
        <div className="panel-header-top">
          <div className="incident-id-tag"><span className="id-label">INCIDENT</span><span className="id-number">{code}</span></div>
          <span className="badge badge-high">{reviewStatus}</span>
        </div>
        <h2 className="panel-location-title">{locationName}</h2>
        <div className="panel-classification-sub"><span>{classification}</span> • <span>{stateName} Sector</span></div>
      </div>

      {loading && <div style={{ padding: '0.5rem', fontSize: '0.8rem', color: '#3b82f6' }}>🔄 Loading live intelligence...</div>}

      <div className="panel-scores-block">
        <div className="score-box">
          <div className="score-label">RISK SCORE ({riskLevel})</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: getRiskScoreColor(riskScore) }}>{riskScore} <span className="score-denom">/ 100</span></span>
            <span className="score-subtext">Danger Level</span>
          </div>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${riskScore}%`, backgroundColor: getRiskScoreColor(riskScore) }}></div></div>
        </div>

        <div className="score-box">
          <div className="score-label">AI CONFIDENCE</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: '#3b82f6' }}>{aiConfidence !== null ? `${aiConfidence}%` : 'N/A'}</span>
            <span className="score-subtext">Certainty</span>
          </div>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${aiConfidence || 0}%`, backgroundColor: '#3b82f6' }}></div></div>
        </div>

        <div className="score-box">
          <div className="score-label">ANOMALY SCORE</div>
          <div className="score-value-row">
            <span className="score-number" style={{ color: anomalyStatus === 'HIGHLY_UNUSUAL' ? '#ef4444' : '#a855f7' }}>{anomalyScore !== null ? anomalyScore : 'N/A'}</span>
            <span className="score-subtext">{anomalyStatus}</span>
          </div>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${(anomalyScore || 0) * 100}%`, backgroundColor: anomalyStatus === 'HIGHLY_UNUSUAL' ? '#ef4444' : '#a855f7' }}></div></div>
        </div>
      </div>

      <div className="telemetry-grid">
        <div className="telemetry-item"><span className="metric-label">Peak FRP</span><span className="metric-val highlight-frp">{incident.peak_frp || incident.frp || 0} MW</span></div>
        <div className="telemetry-item"><span className="metric-label">Proximity</span><span className="metric-val">{incident.nearest_industrial_distance ? `${incident.nearest_industrial_distance} km` : 'N/A'}</span></div>
      </div>

      {explanation && (
        <div className="danger-factors-section" style={{ marginTop: '0.8rem' }}>
          <div className="danger-section-title"><span>💡 Why is this event risk score {riskScore}?</span></div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-color)', lineHeight: '1.4', background: 'rgba(255,255,255,0.03)', padding: '0.5rem', borderRadius: '6px' }}>{explanation.summary}</p>
        </div>
      )}

      {riskFactors && Object.keys(riskFactors).length > 0 && (
        <div className="danger-factors-section" style={{ marginTop: '0.8rem' }}>
          <div className="danger-section-title"><span>Risk Factors Breakdown</span></div>
          <div className="factors-list">
            {Object.entries(riskFactors).map(([key, fObj]) => {
              const name = key.replace('_', ' ').toUpperCase();
              const isAvail = fObj?.available;
              const valScore = isAvail && fObj?.score !== null ? fObj.score : 'N/A';
              return (
                <div key={key} className="factor-card" style={{ opacity: isAvail ? 1 : 0.6 }}>
                  <div className="factor-header-row"><span className="factor-name">{name}</span><span className="factor-stat-badge">{valScore !== 'N/A' ? `${valScore}/100` : 'N/A'}</span></div>
                  <p className="factor-detail-text" style={{ fontSize: '0.75rem' }}>{fObj?.reason || 'No telemetry'}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="panel-actions-footer" style={{ marginTop: '1rem' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>HUMAN-IN-THE-LOOP REVIEW</div>
        <div className="action-button-row">
          <button className="btn flex-1" style={{ backgroundColor: '#10b981', color: '#fff', borderColor: '#10b981' }} disabled={reviewing} onClick={() => handleReview('VERIFIED')}>✓ Verify</button>
          <button className="btn flex-1" style={{ backgroundColor: '#eab308', color: '#1e293b', borderColor: '#eab308' }} disabled={reviewing} onClick={() => handleReview('NEEDS_REVIEW')}>⏱ Review</button>
          <button className="btn flex-1" style={{ backgroundColor: '#64748b', color: '#fff', borderColor: '#64748b' }} disabled={reviewing} onClick={() => handleReview('DISMISSED')}>✕ Dismiss</button>
        </div>
      </div>
    </aside>
  );
}

// --- RECENT INCIDENTS TABLE ---
function RecentIncidents({ incidents = [], selectedIncidentId, onSelectIncident, onShowToast }) {
  return (
    <div className="recent-incidents-card">
      <div className="table-header-row">
        <h3 className="table-title">Recent Industrial Anomaly Detections</h3>
        <span className="table-count-badge">{incidents.length} Records</span>
      </div>
      <div className="table-scroll-wrapper">
        <table className="incidents-table">
          <thead>
            <tr>
              <th>Incident ID</th>
              <th>Location</th>
              <th>Classification</th>
              <th>Risk Score</th>
              <th>AI Confidence</th>
              <th>Peak FRP</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {incidents.length === 0 ? (
              <tr><td colSpan="8" className="empty-table-cell">No thermal incidents match filter.</td></tr>
            ) : (
              incidents.map(inc => {
                const isSelected = inc.id === selectedIncidentId;
                const riskVal = inc.risk_score || 50;
                const confVal = inc.ai_confidence !== null && inc.ai_confidence !== undefined
                  ? Math.round(inc.ai_confidence <= 1.0 ? inc.ai_confidence * 100 : inc.ai_confidence)
                  : 'N/A';

                return (
                  <tr key={inc.id} className={`table-row ${isSelected ? 'row-selected' : ''}`} onClick={() => onSelectIncident && onSelectIncident(inc.id)}>
                    <td className="cell-id"><span className="id-highlight">{inc.incident_code || `#${inc.id}`}</span></td>
                    <td className="cell-location"><div className="loc-title">{inc.location}</div><div className="loc-sub">{inc.state} Sector</div></td>
                    <td><span className="classification-pill">{inc.classification || 'Other Anomaly'}</span></td>
                    <td><span className="score-pill" style={{ color: riskVal >= 80 ? '#ef4444' : riskVal >= 60 ? '#f97316' : '#eab308' }}>{riskVal} / 100</span></td>
                    <td>{confVal !== 'N/A' ? `${confVal}%` : 'N/A'}</td>
                    <td className="frp-bold">{inc.peak_frp || inc.frp || 0} MW</td>
                    <td><span className="badge badge-normal">{inc.review_status || 'NEEDS_REVIEW'}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`} onClick={() => onSelectIncident && onSelectIncident(inc.id)}>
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

// --- NOTIFICATION PANEL ---
function NotificationPanel({ isOpen, onClose, onSelectIncident, onShowToast }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);

    getAlerts({ limit: 20 })
      .then(res => {
        if (active) {
          setAlerts(Array.isArray(res) ? res : (res.value || []));
          setLoading(false);
        }
      })
      .catch(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [isOpen]);

  const handleAck = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await acknowledgeAlert(id);
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
      if (onShowToast) onShowToast(`Alert #${id} acknowledged.`);
    } catch (err) {}
  };

  if (!isOpen) return null;

  return (
    <div className="notification-panel-overlay" onClick={onClose}>
      <div className="notification-panel-box" onClick={e => e.stopPropagation()}>
        <div className="notification-panel-header">
          <div className="panel-title-row"><span className="bell-icon">🔔</span><span className="header-text">Live System Alerts</span></div>
          <button className="close-panel-btn" onClick={onClose}>×</button>
        </div>

        <div className="notifications-list">
          {loading && <div style={{ padding: '1rem', color: '#94a3b8' }}>🔄 Fetching alerts...</div>}
          {!loading && alerts.length === 0 && <div style={{ padding: '1rem', color: '#94a3b8' }}>✓ No alerts. System normal.</div>}
          {!loading && alerts.map(n => (
            <div key={n.id} className="notification-item notif-critical" style={{ opacity: n.acknowledged ? 0.6 : 1 }} onClick={() => { if (onSelectIncident && n.incident_id) onSelectIncident(n.incident_id); onClose(); }}>
              <div className="notif-header-line"><span className="notif-title">{n.alert_type}</span></div>
              <p className="notif-msg">{n.message}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem' }}>
                <span className="notif-footer-link">Inspect Incident #{n.incident_id} →</span>
                {!n.acknowledged && <button className="btn btn-sm" style={{ padding: '2px 6px' }} onClick={e => handleAck(n.id, e)}>✓ Ack</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- OVERVIEW PAGE ---
function OverviewPage({ onNavigate, onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');

  const fetchData = async () => {
    if (IS_DEMO_MODE) {
      setIncidents(dummyIncidents);
      if (dummyIncidents.length > 0) setSelectedIncidentId(dummyIncidents[0].id);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await getIncidents({ limit: 100 });
      const list = Array.isArray(data) ? data : [];
      setIncidents(list);
      if (list.length > 0) setSelectedIncidentId(list[0].id);
    } catch (err) {
      setError('Unable to connect to AgniDrishti backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredIncidents = useMemo(() => {
    return incidents.filter(inc => {
      const rLvl = inc.risk_level || (inc.risk_score >= 80 ? 'CRITICAL' : inc.risk_score >= 60 ? 'HIGH' : 'LOW');
      if (selectedRisk !== 'ALL' && rLvl !== selectedRisk) return false;
      if (selectedClassification !== 'ALL' && (inc.classification || '') !== selectedClassification) return false;
      if (selectedStatus !== 'ALL' && (inc.review_status || '') !== selectedStatus) return false;
      if (selectedRegion !== 'ALL' && (inc.state || '') !== selectedRegion) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const codeStr = String(inc.incident_code || inc.id || '').toLowerCase();
        const locStr = String(inc.location || '').toLowerCase();
        if (!codeStr.includes(q) && !locStr.includes(q)) return false;
      }
      return true;
    });
  }, [incidents, searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion]);

  const selectedIncident = useMemo(() => {
    if (!selectedIncidentId) return filteredIncidents[0] || null;
    return filteredIncidents.find(i => i.id === selectedIncidentId) || filteredIncidents[0] || null;
  }, [selectedIncidentId, filteredIncidents]);

  return (
    <div className="page-view overview-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.8rem', color: '#94a3b8' }}>
        <span style={{ color: IS_DEMO_MODE ? '#f97316' : (incidents.some(i => i.source === 'NASA_FIRMS') ? '#10b981' : '#eab308'), fontWeight: 700 }}>
          {IS_DEMO_MODE ? '🟠 DEMO DATA (Offline Mode)' : (incidents.some(i => i.source === 'NASA_FIRMS') ? '🟢 LIVE NASA FIRMS DATA (MODIS & VIIRS Telemetry)' : '🟡 DEMO SATELLITE DATA (Prototype Telemetry)')}
        </span>
        <button className="btn btn-sm" onClick={fetchData}>↻ Refresh Data</button>
      </div>

      {loading && <div style={{ padding: '2rem', textAlign: 'center' }}>🔄 Loading incident intelligence...</div>}
      {error && !loading && (
        <div style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', color: '#ef4444' }}>
          ⚠️ {error}
          <button className="btn btn-danger btn-sm" style={{ marginLeft: '10px' }} onClick={fetchData}>Retry Connection</button>
        </div>
      )}

      {!loading && !error && incidents.length === 0 && <div style={{ padding: '2rem', textAlign: 'center' }}>📌 No incidents found.</div>}

      {!loading && !error && (
        <>
          <SummaryCards incidents={incidents} selectedRiskFilter={selectedRisk} setSelectedRiskFilter={setSelectedRisk} onShowToast={onShowToast} />
          <Filters searchQuery={searchQuery} setSearchQuery={setSearchQuery} selectedRisk={selectedRisk} setSelectedRisk={setSelectedRisk} selectedClassification={selectedClassification} setSelectedClassification={setSelectedClassification} selectedStatus={selectedStatus} setSelectedStatus={setSelectedStatus} selectedRegion={selectedRegion} setSelectedRegion={setSelectedRegion} onResetFilters={() => { setSearchQuery(''); setSelectedRisk('ALL'); }} />
          <div className="main-content-grid">
            <FireMap incidents={filteredIncidents} selectedIncidentId={selectedIncident ? selectedIncident.id : null} onSelectIncident={setSelectedIncidentId} theme={theme} onShowToast={onShowToast} />
            <IncidentPanel incident={selectedIncident} onShowToast={onShowToast} onReviewUpdated={(id, st) => setIncidents(prev => prev.map(i => i.id === id ? { ...i, review_status: st } : i))} />
          </div>
          <RecentIncidents incidents={filteredIncidents} selectedIncidentId={selectedIncident ? selectedIncident.id : null} onSelectIncident={setSelectedIncidentId} onShowToast={onShowToast} />
        </>
      )}
    </div>
  );
}

// --- LIVE MONITORING PAGE ---
function LiveMonitoringPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getIncidents({ limit: 50 });
      const list = Array.isArray(data) ? data : [];
      setIncidents(list);
      if (list.length > 0 && !selectedIncidentId) setSelectedIncidentId(list[0].id);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="page-view live-monitoring-page">
      <div className="page-header-banner">
        <div className="header-left">
          <h1 className="page-title">📡 Live Monitoring <span className="live-pill"><span className="pulse-dot high-risk"></span> LIVE FEED</span></h1>
          <p className="page-subtitle">Live data: latest backend refresh ({new Date().toLocaleTimeString()})</p>
        </div>
        <button className="btn btn-sm" onClick={fetchData}>↻ Sync Now</button>
      </div>

      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 380px', gap: '1.25rem' }}>
        <div style={{ height: '620px' }}>
          <FireMap incidents={incidents} selectedIncidentId={selectedIncidentId} onSelectIncident={setSelectedIncidentId} theme={theme} onShowToast={onShowToast} />
        </div>
        <div className="recent-incidents-card" style={{ padding: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '800', marginBottom: '0.8rem' }}>Live Overpass Events</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '540px', overflowY: 'auto' }}>
            {incidents.map(inc => (
              <div key={inc.id} style={{ padding: '0.6rem', borderRadius: '6px', background: inc.id === selectedIncidentId ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-secondary)', cursor: 'pointer' }} onClick={() => setSelectedIncidentId(inc.id)}>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#3b82f6' }}>{inc.incident_code || `#${inc.id}`} - {inc.location}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>FRP: {inc.peak_frp || 0} MW | Risk: {inc.risk_score || 50}/100</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- INCIDENTS PAGE ---
function IncidentsPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getIncidents({ limit: 100 });
      const list = Array.isArray(data) ? data : [];
      setIncidents(list);
      if (list.length > 0) setSelectedIncidentId(list[0].id);
    } catch (err) {} finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const selectedIncident = useMemo(() => incidents.find(i => i.id === selectedIncidentId) || incidents[0] || null, [selectedIncidentId, incidents]);

  return (
    <div className="page-view incidents-page">
      <div className="page-header-banner">
        <h1 className="page-title">🚨 Incident Management</h1>
      </div>
      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 410px' }}>
        <RecentIncidents incidents={incidents} selectedIncidentId={selectedIncidentId} onSelectIncident={setSelectedIncidentId} onShowToast={onShowToast} />
        <IncidentPanel incident={selectedIncident} onShowToast={onShowToast} onReviewUpdated={(id, st) => setIncidents(prev => prev.map(i => i.id === id ? { ...i, review_status: st } : i))} />
      </div>
    </div>
  );
}

// --- ANALYTICS PAGE ---
function AnalyticsPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);

  useEffect(() => {
    getIncidents({ limit: 200 }).then(res => setIncidents(Array.isArray(res) ? res : [])).catch(() => {});
  }, []);

  return (
    <div className="page-view analytics-page">
      <div className="page-header-banner"><h1 className="page-title">📈 Risk Analytics & Intelligence</h1></div>
      <SummaryCards incidents={incidents} onShowToast={onShowToast} />
    </div>
  );
}

// --- HISTORY PAGE ---
function HistoryPage({ onShowToast, theme }) {
  const [incidents, setIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  useEffect(() => {
    getIncidents({ limit: 100 }).then(res => {
      const list = Array.isArray(res) ? res : [];
      setIncidents(list);
      if (list.length > 0) setSelectedIncidentId(list[0].id);
    }).catch(() => {});
  }, []);

  return (
    <div className="page-view history-page">
      <div className="page-header-banner"><h1 className="page-title">⏳ Historical Detections</h1></div>
      <div className="main-content-grid" style={{ gridTemplateColumns: '1fr 400px' }}>
        <div style={{ height: '600px' }}><FireMap incidents={incidents} selectedIncidentId={selectedIncidentId} onSelectIncident={setSelectedIncidentId} theme={theme} /></div>
        <RecentIncidents incidents={incidents} selectedIncidentId={selectedIncidentId} onSelectIncident={setSelectedIncidentId} />
      </div>
    </div>
  );
}

// --- APP ROUTER ---
function App() {
  const [theme, setTheme] = useState('dark');
  const [currentPath, setCurrentPath] = useState(window.location.pathname || '/');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname || '/');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
  };

  const addToast = (msg) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, msg }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    addToast(`Switched to ${next.toUpperCase()} mode`);
  };

  const renderCurrentPage = () => {
    switch (currentPath) {
      case '/live': return <LiveMonitoringPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/incidents': return <IncidentsPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/analytics': return <AnalyticsPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/history': return <HistoryPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/': default: return <OverviewPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
    }
  };

  return (
    <div className="app-container" data-theme={theme}>
      <Navbar currentPath={currentPath} onNavigate={navigate} theme={theme} toggleTheme={toggleTheme} notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen} />
      <main className="dashboard-layout">{renderCurrentPage()}</main>
      <NotificationPanel isOpen={notificationsOpen} onClose={() => setNotificationsOpen(false)} onSelectIncident={(id) => { navigate('/incidents'); addToast(`Navigated to #${id}`); }} onShowToast={addToast} />
      <div className="toast-container">{toasts.map(t => <div key={t.id} className="toast">ℹ {t.msg}</div>)}</div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
