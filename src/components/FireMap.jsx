import React, { useEffect, useRef } from 'react';

export default function FireMap({
  incidents = [],
  facilities = [],
  selectedIncidentId,
  onSelectIncident,
  theme = 'dark',
  onShowToast
}) {
  const mapRef = useRef(null);
  const leafletInstance = useRef(null);
  const markersLayer = useRef(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapRef.current || leafletInstance.current) return;
    const L = window.L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: false,
      attributionControl: false
    });
    leafletInstance.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);

    return () => {
      if (leafletInstance.current) {
        leafletInstance.current.remove();
        leafletInstance.current = null;
      }
    };
  }, []);

  // Update Map Markers & Selection Visual Highlight
  useEffect(() => {
    const L = window.L;
    if (!L || !leafletInstance.current || !markersLayer.current) return;

    markersLayer.current.clearLayers();

    incidents.forEach((inc) => {
      const isSelected = inc.id === selectedIncidentId;

      let markerColor = '#10b981'; // Monitoring / Normal
      if (inc.status === 'HIGH RISK') markerColor = '#ef4444';
      else if (inc.status === 'MEDIUM RISK') markerColor = '#f97316';
      else if (inc.status === 'NEEDS REVIEW') markerColor = '#eab308';
      else if (inc.status === 'MONITORING') markerColor = '#3b82f6';

      const size = isSelected ? 26 : 16;
      const borderWidth = isSelected ? '3px' : '2px';
      const borderColor = isSelected ? '#ffffff' : 'rgba(255,255,255,0.75)';
      const zIndex = isSelected ? 1000 : 1;

      const icon = L.divIcon({
        className: `custom-map-icon ${isSelected ? 'selected-marker' : ''}`,
        html: `
          <div style="
            width: ${size}px;
            height: ${size}px;
            border-radius: 50%;
            background-color: ${markerColor};
            border: ${borderWidth} solid ${borderColor};
            box-shadow: 0 0 ${isSelected ? '20px' : '8px'} ${markerColor}, ${isSelected ? '0 0 0 6px rgba(255,255,255,0.45)' : 'none'};
            cursor: pointer;
            transition: all 0.2s ease-in-out;
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            ${isSelected ? '<div style="width:7px;height:7px;background:#ffffff;border-radius:50%"></div>' : ''}
          </div>
        `,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });

      const marker = L.marker([inc.latitude, inc.longitude], { icon, zIndexOffset: zIndex });

      marker.bindTooltip(
        `
        <div style="font-family:Inter,sans-serif;font-size:12px;padding:3px 5px;">
          <div style="font-weight:800;color:${markerColor}">#${inc.id} • ${inc.status}</div>
          <div style="font-weight:700;margin-top:2px;">${inc.location}</div>
          <div style="color:#94a3b8;font-size:11px;margin-top:2px;">FRP: <b>${inc.frp} MW</b> | Confidence: <b>${inc.confidence}%</b></div>
        </div>
        `,
        { direction: 'top', offset: [0, -10] }
      );

      marker.on('click', () => {
        if (onSelectIncident) {
          onSelectIncident(inc.id);
        }
      });

      markersLayer.current.addLayer(marker);
    });
  }, [incidents, selectedIncidentId]);

  // Fly/pan to selected incident on map when selection changes
  useEffect(() => {
    if (!selectedIncidentId || !leafletInstance.current) return;
    const selected = incidents.find((i) => i.id === selectedIncidentId);
    if (selected && selected.latitude && selected.longitude) {
      leafletInstance.current.flyTo([selected.latitude, selected.longitude], 8, {
        duration: 1.2,
        easeLinearity: 0.25
      });
    }
  }, [selectedIncidentId, incidents]);

  return (
    <div className="map-card-wrapper">
      <div className="map-header-bar">
        <div className="map-title-group">
          <div className="map-title">
            <span>Thermal Anomaly & Industrial Exposure Map</span>
            <span className="live-pill">
              <span className="pulse-dot high-risk"></span> LIVE SATELLITE
            </span>
          </div>
          <div className="map-subtext">MODIS & VIIRS Infrared Telemetry • India Sector</div>
        </div>
        <div className="map-top-controls">
          <button className="btn btn-sm" onClick={() => onShowToast && onShowToast('Refreshed satellite pass')}>
            ↻ Updated 2 min ago
          </button>
        </div>
      </div>
      <div className="map-container-relative">
        <div ref={mapRef} className="leaflet-map-canvas"></div>
        <div className="map-legend-box">
          <div className="legend-title">LAYER LEGEND</div>
          <div className="legend-items">
            <div className="legend-item"><span className="legend-dot high"></span> High Risk</div>
            <div className="legend-item"><span className="legend-dot medium"></span> Medium Risk</div>
            <div className="legend-item"><span className="legend-dot warning"></span> Needs Review</div>
            <div className="legend-item"><span className="legend-dot normal"></span> Monitoring / Normal</div>
          </div>
        </div>
      </div>
    </div>
  );
}
