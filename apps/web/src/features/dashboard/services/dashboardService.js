import { apiRequest } from '../../../lib/api';

export function getDashboardSummary() {
  return apiRequest('/dashboard/summary');
}
