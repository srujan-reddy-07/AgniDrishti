import React, { useState, useEffect } from 'react';
import { getAlerts, acknowledgeAlert } from '../api/alerts.js';

export default function NotificationPanel({
  isOpen,
  onClose,
  onSelectIncident,
  onShowToast
}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoading(true);

    getAlerts({ limit: 20 })
      .then((data) => {
        if (isMounted) {
          setAlerts(Array.isArray(data) ? data : (data.value || []));
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.warn('Alerts fetch warning:', err);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleAcknowledge = async (alertId, e) => {
    if (e) e.stopPropagation();
    try {
      await acknowledgeAlert(alertId);
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)));
      if (onShowToast) onShowToast(`Alert #${alertId} acknowledged.`);
    } catch (err) {
      if (onShowToast) onShowToast(`Failed to acknowledge alert: ${err.message}`);
    }
  };

  const handleAcknowledgeAll = async () => {
    const unack = alerts.filter((a) => !a.acknowledged);
    for (const a of unack) {
      try {
        await acknowledgeAlert(a.id);
      } catch (err) {
        // ignore individual fail
      }
    }
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    if (onShowToast) onShowToast('All alerts marked as acknowledged.');
    onClose();
  };

  if (!isOpen) return null;

  const unreadCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="notification-panel-overlay" onClick={onClose}>
      <div className="notification-panel-box" onClick={(e) => e.stopPropagation()}>
        <div className="notification-panel-header">
          <div className="panel-title-row">
            <span className="bell-icon">🔔</span>
            <span className="header-text">Live System Alerts</span>
            {unreadCount > 0 && <span className="unread-badge">{unreadCount} New</span>}
          </div>
          <button className="close-panel-btn" onClick={onClose}>×</button>
        </div>

        <div className="notifications-list">
          {loading && (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              🔄 Fetching live system alerts...
            </div>
          )}

          {!loading && alerts.length === 0 && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              ✓ No system alerts found. All parameters normal.
            </div>
          )}

          {!loading && alerts.map((n) => {
            const isCrit = n.severity === 'CRITICAL';
            const isHigh = n.severity === 'HIGH';
            const notifType = isCrit ? 'critical' : (isHigh ? 'warning' : 'info');

            return (
              <div
                key={n.id}
                className={`notification-item notif-${notifType}`}
                style={{ opacity: n.acknowledged ? 0.6 : 1 }}
                onClick={() => {
                  if (onSelectIncident && n.incident_id) {
                    onSelectIncident(n.incident_id);
                  }
                  onClose();
                }}
              >
                <div className="notif-header-line">
                  <span className="notif-title">{n.alert_type}</span>
                  <span className="notif-time">{n.created_at ? new Date(n.created_at).toLocaleTimeString() : ''}</span>
                </div>
                <p className="notif-msg">{n.message}</p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
                  <span className="notif-footer-link">
                    Inspect Incident #{n.incident_id} →
                  </span>
                  {!n.acknowledged && (
                    <button
                      className="btn btn-sm"
                      style={{ fontSize: '0.7rem', padding: '2px 6px' }}
                      onClick={(e) => handleAcknowledge(n.id, e)}
                    >
                      ✓ Ack
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="notification-panel-footer">
          <button
            className="btn btn-sm btn-block"
            onClick={handleAcknowledgeAll}
          >
            Mark All as Acknowledged
          </button>
        </div>
      </div>
    </div>
  );
}
