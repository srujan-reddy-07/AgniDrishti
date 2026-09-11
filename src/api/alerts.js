/**
 * AgniDrishti Alerts API Endpoints
 */
import { apiFetch } from './config.js';

export async function getAlerts(params = {}) {
  const queryParams = new URLSearchParams();
  if (params.acknowledged !== undefined && params.acknowledged !== null) {
    queryParams.append('acknowledged', params.acknowledged);
  }
  if (params.severity) queryParams.append('severity', params.severity);
  if (params.limit) queryParams.append('limit', params.limit || 50);

  const queryString = queryParams.toString();
  const endpoint = `/api/alerts${queryString ? `?${queryString}` : ''}`;
  return await apiFetch(endpoint);
}

export async function acknowledgeAlert(alertId) {
  return await apiFetch(`/api/alerts/${alertId}/acknowledge`, {
    method: 'POST'
  });
}
