import { apiRequest } from '../../../lib/api';

export function getUserProfile() {
  return apiRequest('/users/me');
}
