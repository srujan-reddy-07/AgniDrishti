/**
 * AgniDrishti ML API Endpoints
 */
import { apiFetch } from './config.js';

export async function getMLStatus() {
  return await apiFetch('/api/ml/status');
}

export async function predictFeatures(featureDict) {
  return await apiFetch('/api/ml/predict', {
    method: 'POST',
    body: JSON.stringify(featureDict)
  });
}

export async function triggerMLTraining(allowDemoLabels = false) {
  return await apiFetch(`/api/ml/train?allow_demo_labels=${allowDemoLabels}`, {
    method: 'POST'
  });
}
