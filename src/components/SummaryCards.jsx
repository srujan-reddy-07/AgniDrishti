import React, { useMemo } from 'react';

export default function SummaryCards({ incidents = [], selectedRiskFilter, setSelectedRiskFilter, onShowToast }) {
  const metrics = useMemo(() => {
    const list = Array.isArray(incidents) ? incidents : [];
    const activeCount = list.length;
    const highRisk = list.filter(i => (i.risk_level === 'HIGH' || i.risk_level === 'CRITICAL' || i.status === 'HIGH RISK' || (i.risk_score || i.riskScore || 0) >= 60)).length;
    const needsReview = list.filter(i => (i.review_status === 'NEEDS_REVIEW' || i.status === 'NEEDS REVIEW')).length;
    
    // Sum FRP MW
    const totalFrpVal = list.reduce((acc, i) => acc + (i.peak_frp || i.frp || 0), 0);
    const totalFrp = totalFrpVal > 0 ? Math.round(totalFrpVal).toLocaleString() : (activeCount > 0 ? '0' : 'N/A');

    return { activeCount, highRisk, needsReview, totalFrp };
  }, [incidents]);

  const cards = [
    {
      id: 'ALL',
      title: 'Active Incidents',
      value: metrics.activeCount !== undefined ? metrics.activeCount : 'N/A',
      unit: 'Events',
      trend: 'Live Backend Data',
      trendType: 'negative',
      color: 'blue',
      icon: '🚨'
    },
    {
      id: 'HIGH RISK',
      title: 'High Risk',
      value: metrics.highRisk !== undefined ? metrics.highRisk : 'N/A',
      unit: 'Critical',
      trend: 'Requires priority action',
      trendType: 'critical',
      color: 'red',
      icon: '⚠️'
    },
    {
      id: 'NEEDS REVIEW',
      title: 'Needs Review',
      value: metrics.needsReview !== undefined ? metrics.needsReview : 'N/A',
      unit: 'Pending Ops',
      trend: 'Awaiting analyst verify',
      trendType: 'warning',
      color: 'amber',
      icon: '⏱️'
    },
    {
      id: 'FRP',
      title: 'Thermal Output',
      value: metrics.totalFrp,
      unit: 'MW FRP',
      trend: 'Total radiative power',
      trendType: 'neutral',
      color: 'orange',
      icon: '🔥'
    },
    {
      id: 'FACILITIES',
      title: 'Industrial Sites',
      value: 'N/A', // Exposes N/A until live sites count API connected
      unit: 'Monitored',
      trend: 'PostGIS registered',
      trendType: 'positive',
      color: 'green',
      icon: '🏢'
    }
  ];

  return (
    <section className="summary-cards-grid">
      {cards.map((card) => {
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
