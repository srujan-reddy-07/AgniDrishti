import React, { useState, useMemo } from 'react';
import SummaryCards from '../components/SummaryCards.jsx';
import FireMap from '../components/FireMap.jsx';
import IncidentPanel from '../components/IncidentPanel.jsx';
import Filters from '../components/Filters.jsx';
import Analytics from '../components/Analytics.jsx';
import RecentIncidents from '../components/RecentIncidents.jsx';
import { dummyIncidents, monitoredFacilities } from '../data/dummyIncidents.js';

export default function Overview({ onNavigate, onShowToast, theme }) {
  const [selectedIncidentId, setSelectedIncidentId] = useState('AG-1042');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [selectedClassification, setSelectedClassification] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  // Filtered dataset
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
        if (!matchId && !matchLoc) return false;
      }
      return true;
    });
  }, [searchQuery, selectedRisk, selectedClassification, selectedStatus, selectedRegion, selectedDate]);

  // Selected incident object (returns null if selected incident is filtered out)
  const selectedIncident = useMemo(() => {
    if (!selectedIncidentId) return null;
    return filteredIncidents.find(i => i.id === selectedIncidentId) || null;
  }, [selectedIncidentId, filteredIncidents]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRisk('ALL');
    setSelectedClassification('ALL');
    setSelectedStatus('ALL');
    setSelectedRegion('ALL');
    setSelectedDate('ALL');
    setSelectedIncidentId('AG-1042');
    if (onShowToast) onShowToast('Reset all filters');
  };

  return (
    <div className="page-view overview-page">
      <SummaryCards
        selectedRiskFilter={selectedRisk}
        setSelectedRiskFilter={setSelectedRisk}
        onShowToast={onShowToast}
      />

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

      <div className="main-content-grid">
        <FireMap
          incidents={filteredIncidents}
          facilities={monitoredFacilities}
          selectedIncidentId={selectedIncident ? selectedIncident.id : null}
          onSelectIncident={setSelectedIncidentId}
          theme={theme}
          onShowToast={onShowToast}
        />
        <IncidentPanel
          incident={selectedIncident}
          onShowToast={onShowToast}
        />
      </div>

      <Analytics incidents={dummyIncidents} theme={theme} />

      <RecentIncidents
        incidents={filteredIncidents}
        selectedIncidentId={selectedIncident ? selectedIncident.id : null}
        onSelectIncident={setSelectedIncidentId}
        onShowToast={onShowToast}
      />
    </div>
  );
}
