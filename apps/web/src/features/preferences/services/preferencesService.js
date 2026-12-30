import { apiRequest } from '../../../lib/api';

export function getPreferences() {
  return apiRequest('/users/me/preferences');
}

export function updatePreferences(preferences) {
  return apiRequest('/users/me/preferences', {
    method: 'PATCH',
    body: {
      ...preferences,
      defaultPriority: preferences.defaultPriority.toUpperCase(),
    },
  });
}
