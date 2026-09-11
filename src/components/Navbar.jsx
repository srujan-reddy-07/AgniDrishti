import React from 'react';

export default function Navbar({
  currentPath = '/',
  onNavigate,
  theme,
  toggleTheme,
  notificationsOpen,
  setNotificationsOpen,
  onShowToast
}) {
  const tabs = [
    { id: '/', label: 'Overview' },
    { id: '/live', label: 'Live Monitoring' },
    { id: '/incidents', label: 'Incidents' },
    { id: '/analytics', label: 'Analytics' },
    { id: '/history', label: 'History' }
  ];

  return (
    <header className="navbar-container">
      {/* Brand Section */}
      <div className="nav-brand" onClick={() => onNavigate('/')} style={{ cursor: 'pointer' }}>
        <div className="brand-icon-wrapper">
          <svg className="brand-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="rgba(37, 99, 235, 0.2)" stroke="#3b82f6" />
            <path d="M12 8c-1.5 1.5-3 3.2-3 5.5 0 2.5 2 4.5 4.5 4.5s4.5-2 4.5-4.5c0-2.3-1.5-4-3-5.5-1 1-1.5 2-1.5 3 0 .8.7 1.5 1.5 1.5.8 0 1.5-.7 1.5-1.5" fill="#f97316" stroke="#ef4444" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="brand-text">
          <div className="brand-title">
            AgniDrishti <span className="brand-beta-tag">PROTOTYPE</span>
          </div>
          <div className="brand-subtitle">Industrial Fire Intelligence</div>
        </div>
      </div>

      {/* Center Navigation Tabs (URL Routes) */}
      <nav className="nav-tabs">
        {tabs.map((tab) => {
          const isActive = currentPath === tab.id || (tab.id !== '/' && currentPath.startsWith(tab.id));
          return (
            <button
              key={tab.id}
              className={`nav-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                onNavigate(tab.id);
                if (onShowToast) onShowToast(`Navigated to ${tab.label} (${tab.id})`);
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Right Controls */}
      <div className="nav-actions">
        <div className="system-status-pill" title="NASA satellite telemetry online">
          <span className="pulse-dot online"></span>
          <span className="system-status-text">SYSTEM ONLINE</span>
        </div>

        <button
          className={`nav-icon-btn ${notificationsOpen ? 'active' : ''}`}
          onClick={() => setNotificationsOpen && setNotificationsOpen(!notificationsOpen)}
          title="Recent System Alerts"
        >
          🔔
          <span className="notification-badge">3</span>
        </button>

        <button className="theme-toggle-btn" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}>
          {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>

        <div className="user-profile-btn" onClick={() => onShowToast && onShowToast("Duty Officer Settings")}>
          <div className="avatar-circle">ND</div>
          <div className="user-info-text">
            <span className="user-name">Duty Officer</span>
            <span className="user-role">NDMA Safety HQ</span>
          </div>
        </div>
      </div>
    </header>
  );
}
