import React, { useMemo } from 'react';
import { dummyIncidents } from '../data/dummyIncidents.js';

export default function SummaryCards({ incidents = dummyIncidents, selectedRiskFilter, setSelectedRiskFilter, onShowToast }) {
  const metrics = useMemo(() => {
    const list = incidents.length ? incidents : dummyIncidents;
    const activeCount = list.length;
    const highRisk = list.filter(i => i.status === 'HIGH RISK' || i.riskScore >= 75).length;
    const needsReview = list.filter(i => i.status === 'NEEDS REVIEW').length;
    const totalFrp = list.reduce((acc, i) => acc + (i.frp || 0), 0).toFixed(0);
    return { activeCount, highRisk, needsReview, totalFrp };
  }, [incidents]);

  const cards = [
    {
      id: 'ALL',
      title: 'Active Incidents',
      value: metrics.activeCount || 24,
      unit: 'Events',
      trend: '+3 in last 3 hours',
      trendType: 'negative',
      color: 'blue',
      icon: '🚨'
    },
    {
      id: 'HIGH RISK',
      title: 'High Risk',
      value: metrics.highRisk || 7,
      unit: 'Critical',
      trend: 'Requires immediate action',
      trendType: 'critical',
      color: 'red',
      icon: '⚠️'
    },
    {
      id: 'NEEDS REVIEW',
      title: 'Needs Review',
      value: metrics.needsReview || 5,
      unit: 'Pending Ops',
      trend: 'Awaiting ground verify',
      trendType: 'warning',
      color: 'amber',
      icon: '⏱️'
    },
    {
      id: 'FRP',
      title: 'Thermal Observations',
      value: metrics.totalFrp || '1,284',
      unit: 'MW FRP',
      trend: 'Radiative output',
      trendType: 'neutral',
      color: 'orange',
      icon: '🔥'
    },
    {
      id: 'FACILITIES',
      title: 'Industrial Sites',
      value: '4,327',
      unit: 'Monitored',
      trend: '100% active coverage',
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
