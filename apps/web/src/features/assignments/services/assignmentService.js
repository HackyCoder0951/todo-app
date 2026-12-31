import { apiRequest } from '../../../lib/api';

export function searchUsers(query) {
  return apiRequest(`/users/search?q=${encodeURIComponent(query)}`);
}

export function getIncomingAssignments() {
  return apiRequest('/assignments/incoming');
}

export function getOutgoingAssignments() {
  return apiRequest('/assignments/outgoing');
}

export function createAssignment(assignment) {
  return apiRequest('/assignments', { method: 'POST', body: assignment });
}

export function respondToAssignment(id, decision) {
  return apiRequest(`/assignments/${id}/respond`, {
    method: 'PATCH',
    body: { decision },
  });
}

export function cancelAssignment(id) {
  return apiRequest(`/assignments/${id}/cancel`, { method: 'PATCH' });
}

export function reassignTask(id, assignedToId, requiresAcceptance) {
  return apiRequest(`/assignments/${id}/reassign`, {
    method: 'PATCH',
    body: { assignedToId, requiresAcceptance },
  });
}
