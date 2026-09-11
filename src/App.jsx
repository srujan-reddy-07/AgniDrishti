import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import NotificationPanel from './components/NotificationPanel.jsx';
import Overview from './pages/Overview.jsx';
import LiveMonitoring from './pages/LiveMonitoring.jsx';
import IncidentsPage from './pages/Incidents.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [currentPath, setCurrentPath] = useState(window.location.pathname || '/');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Handle URL history back/forward button events
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Programmatic client-side navigation without full page reload
  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
  };

  const addToast = (message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    addToast(`Switched theme to ${next.toUpperCase()} mode`);
  };

  // Render Page Screen based on active route
  const renderCurrentPage = () => {
    switch (currentPath) {
      case '/live':
        return <LiveMonitoring onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/incidents':
        return <IncidentsPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/analytics':
        return <AnalyticsPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/history':
        return <HistoryPage onNavigate={navigate} onShowToast={addToast} theme={theme} />;
      case '/':
      default:
        return <Overview onNavigate={navigate} onShowToast={addToast} theme={theme} />;
    }
  };

  return (
    <div className="app-container" data-theme={theme}>
      {/* Shared Navbar */}
      <Navbar
        currentPath={currentPath}
        onNavigate={navigate}
        theme={theme}
        toggleTheme={toggleTheme}
        notificationsOpen={notificationsOpen}
        setNotificationsOpen={setNotificationsOpen}
        onShowToast={addToast}
      />

      {/* Main Page Viewport Container */}
      <main className="dashboard-layout">
        {renderCurrentPage()}
      </main>

      {/* Shared Notification Tray */}
      <NotificationPanel
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onSelectIncident={(id) => {
          navigate('/incidents');
          addToast(`Navigated to incident #${id}`);
        }}
        onShowToast={addToast}
      />

      {/* Shared Toast Notification Overlay */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className="toast">
            <span>ℹ {toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
