/**
 * AgniDrishti Fire Observations API Endpoints
 */
import { apiFetch } from './config.js';

export async function getFireObservations(params = {}) {
  const queryParams = new URLSearchParams();
  if (params.source) queryParams.append('source', params.source);
  if (params.satellite) queryParams.append('satellite', params.satellite);
  if (params.min_frp) queryParams.append('min_frp', params.min_frp);
  if (params.limit) queryParams.append('limit', params.limit || 50);

  const queryString = queryParams.toString();
  const endpoint = `/api/fire-observations${queryString ? `?${queryString}` : ''}`;
  return await apiFetch(endpoint);
}

export async function getNearestIndustrialSite(observationId) {
  return await apiFetch(`/api/fire-observations/${observationId}/nearest-industrial-site`);
}
