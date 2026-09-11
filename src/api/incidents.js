/**
 * AgniDrishti Incidents API Endpoints
 */
import { apiFetch } from './config.js';

export async function getIncidents(params = {}) {
  const queryParams = new URLSearchParams();
  if (params.status) queryParams.append('status', params.status);
  if (params.risk_level) queryParams.append('risk_level', params.risk_level);
  if (params.limit) queryParams.append('limit', params.limit);

  const queryString = queryParams.toString();
  const endpoint = `/api/incidents${queryString ? `?${queryString}` : ''}`;
  return await apiFetch(endpoint);
}

export async function getIncidentIntelligence(incidentId) {
  return await apiFetch(`/api/incidents/${incidentId}/intelligence`);
}

export async function getIncidentRiskDetails(incidentId) {
  return await apiFetch(`/api/incidents/${incidentId}/risk`);
}

export async function getIncidentExplanation(incidentId) {
  return await apiFetch(`/api/incidents/${incidentId}/explanation`);
}

export async function updateIncidentReview(incidentId, reviewStatus, reviewerNotes = '') {
  return await apiFetch(`/api/incidents/${incidentId}/review`, {
    method: 'POST',
    body: JSON.stringify({
      review_status: reviewStatus,
      reviewer_notes: reviewerNotes
    })
  });
}
