import React from 'react';

export default function Filters({
  searchQuery,
  setSearchQuery,
  selectedRisk,
  setSelectedRisk,
  selectedClassification,
  setSelectedClassification,
  selectedStatus,
  setSelectedStatus,
  selectedRegion,
  setSelectedRegion,
  selectedDate,
  setSelectedDate,
  onResetFilters,
  onShowToast
}) {
  const riskOptions = [
    { value: 'ALL', label: 'All Risk Levels' },
    { value: 'HIGH RISK', label: '🔴 High Risk' },
    { value: 'MEDIUM RISK', label: '🟠 Medium Risk' },
    { value: 'NEEDS REVIEW', label: '🟡 Needs Review' },
    { value: 'MONITORING', label: '🔵 Monitoring' },
    { value: 'RESOLVED', label: '🟢 Resolved' }
  ];

  const classificationOptions = [
    { value: 'ALL', label: 'All Classifications' },
    { value: 'Industrial Flare Anomaly', label: 'Industrial Flare Anomaly' },
    { value: 'Unplanned Industrial Fire', label: 'Unplanned Industrial Fire' },
    { value: 'Wildfire / Biomass Burning', label: 'Wildfire / Biomass Burning' },
    { value: 'Other Thermal Anomaly', label: 'Other Thermal Anomaly' }
  ];

  const statusOptions = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'HIGH RISK', label: 'High Risk' },
    { value: 'MEDIUM RISK', label: 'Medium Risk' },
    { value: 'NEEDS REVIEW', label: 'Needs Review' },
    { value: 'MONITORING', label: 'Monitoring' },
    { value: 'RESOLVED', label: 'Resolved' }
  ];

  const regionOptions = [
    { value: 'ALL', label: 'All Sectors / States' },
    { value: 'Gujarat', label: 'Gujarat' },
    { value: 'Odisha', label: 'Odisha' },
    { value: 'Maharashtra', label: 'Maharashtra' },
    { value: 'Chhattisgarh', label: 'Chhattisgarh' },
    { value: 'Telangana', label: 'Telangana' },
    { value: 'Andhra Pradesh', label: 'Andhra Pradesh' },
    { value: 'Tamil Nadu', label: 'Tamil Nadu' },
    { value: 'West Bengal', label: 'West Bengal' },
    { value: 'Rajasthan', label: 'Rajasthan' },
    { value: 'Karnataka', label: 'Karnataka' }
  ];

  const dateOptions = [
    { value: 'ALL', label: 'All Passes' },
    { value: 'TODAY', label: 'Today (Live Overpass)' },
    { value: '24H', label: 'Last 24 Hours' },
    { value: '7D', label: 'Last 7 Days' }
  ];

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedRisk !== 'ALL' ||
    selectedClassification !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selectedRegion !== 'ALL' ||
    selectedDate !== 'ALL';

  return (
    <div className="filters-bar-card">
      <div className="filters-grid" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr auto' }}>
        {/* Search */}
        <div className="filter-item search-item">
          <label className="filter-label">Search Anomaly</label>
          <div className="search-input-wrapper">
            <input
              type="text"
              className="filter-input"
              placeholder="Search by ID (#AG-1042), Location, or Facility..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Risk */}
        <div className="filter-item">
          <label className="filter-label">Risk Level</label>
          <select
            className="filter-select"
            value={selectedRisk}
            onChange={(e) => {
              setSelectedRisk(e.target.value);
              if (onShowToast) onShowToast(`Filtered Risk: ${e.target.value}`);
            }}
          >
            {riskOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Classification */}
        <div className="filter-item">
          <label className="filter-label">Classification</label>
          <select
            className="filter-select"
            value={selectedClassification}
            onChange={(e) => {
              setSelectedClassification(e.target.value);
              if (onShowToast) onShowToast(`Filtered Classification: ${e.target.value}`);
            }}
          >
            {classificationOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="filter-item">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              if (onShowToast) onShowToast(`Filtered Status: ${e.target.value}`);
            }}
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Region */}
        <div className="filter-item">
          <label className="filter-label">Region / State</label>
          <select
            className="filter-select"
            value={selectedRegion}
            onChange={(e) => {
              setSelectedRegion(e.target.value);
              if (onShowToast) onShowToast(`Filtered Region: ${e.target.value}`);
            }}
          >
            {regionOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div className="filter-item">
          <label className="filter-label">Date Window</label>
          <select
            className="filter-select"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              if (onShowToast) onShowToast(`Filtered Date: ${e.target.value}`);
            }}
          >
            {dateOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Reset */}
        <div className="filter-item action-item">
          <label className="filter-label">&nbsp;</label>
          <button
            className={`btn btn-sm ${hasActiveFilters ? 'btn-primary' : ''}`}
            onClick={onResetFilters}
            disabled={!hasActiveFilters}
          >
            ↻ Reset
          </button>
        </div>
      </div>
    </div>
  );
}
