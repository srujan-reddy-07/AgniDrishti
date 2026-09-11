import React, { useState, useMemo } from 'react';
import Navbar from '../components/Navbar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import FireMap from '../components/FireMap.jsx';
import IncidentPanel from '../components/IncidentPanel.jsx';
import Filters from '../components/Filters.jsx';
import Analytics from '../components/Analytics.jsx';
import RecentIncidents from '../components/RecentIncidents.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function Dashboard() {
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedIncidentId, setSelectedIncidentId] = useState('AG-1042');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const [toasts, setToasts] = useState([]);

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

  // Filtered dataset logic
  const filteredIncidents = useMemo(() => {
    return dummyIncidents.filter((inc) => {
      if (selectedRisk !== 'ALL' && inc.status !== selectedRisk) return false;
      if (selectedClassification !== 'ALL' && inc.classification !== selectedClassification) return false;
      if (selectedStatus !== 'ALL' && inc.status !== selectedStatus) return false;
      if (selectedRegion !== 'ALL' && inc.state !== selectedRegion) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchId = inc.id.toLowerCase().includes(q);
        const matchLoc = inc.location.toLowerCase().includes(q);
        const matchFac = inc.facilityName.toLowerCase().includes(q);
        if (!matchId && !matchLoc && !matchFac) return false;
      }
      return true;
    });
  }, [searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion, selectedDate]);

  const selectedIncident = useMemo(() => {
    return dummyIncidents.find(i => i.id === selectedIncidentId) || filteredIncidents[0] || dummyIncidents[0];
  }, [selectedIncidentId, filteredIncidents]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRisk('ALL');
    setSelectedClassification('ALL');
    setSelectedStatus('ALL');
    setSelectedRegion('ALL');
    setSelectedDate('ALL');
    addToast('Reset all filters');
  };

  return (
    <div className="app-container" data-theme={theme}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        toggleTheme={toggleTheme}
        notificationsOpen={notificationsOpen}
        setNotificationsOpen={setNotificationsOpen}
        onShowToast={addToast}
      />

      {/* Main Dashboard Layout */}
      <main className="dashboard-layout">
        {/* Summary Cards */}
        <SummaryCards
          selectedRiskFilter={selectedRisk}
          setSelectedRiskFilter={setSelectedRisk}
          onShowToast={addToast}
        />

        {/* Filter Bar */}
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
          onShowToast={addToast}
        />

        {/* Main Grid: Live India Map & Incident Intelligence Panel */}
        <div className="main-content-grid">
          <FireMap
            incidents={filteredIncidents}
            facilities={monitoredFacilities}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={setSelectedIncidentId}
            theme={theme}
            onShowToast={addToast}
          />
          <IncidentPanel
            incident={selectedIncident}
            onShowToast={addToast}
          />
        </div>

        {/* Analytics Section */}
        {activeTab !== 'incidents' && (
          <Analytics incidents={dummyIncidents} theme={theme} />
        )}

        {/* Recent Incidents Table */}
        <RecentIncidents
          incidents={filteredIncidents}
          selectedIncidentId={selectedIncidentId}
          onSelectIncident={setSelectedIncidentId}
          onShowToast={addToast}
        />
      </main>

      {/* Notification Drawer */}
      <NotificationPanel
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onSelectIncident={setSelectedIncidentId}
        onShowToast={addToast}
      />

      {/* Toast Notification Container */}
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
