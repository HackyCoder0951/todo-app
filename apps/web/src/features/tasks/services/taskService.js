import { apiRequest } from '../../../lib/api';

function mapApiTask(task) {
  return {
    ...task,
    priority: task.priority.toLowerCase(),
    completed: task.status === 'DONE',
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
  };
}

function mapTaskPayload(data) {
  const payload = { ...data };

  if (payload.priority) {
    payload.priority = payload.priority.toUpperCase();
  }

  if ('completed' in payload) {
    payload.status = payload.completed ? 'DONE' : 'TODO';
    delete payload.completed;
  }

  if (payload.dueDate === '') {
    payload.dueDate = null;
  }

  return payload;
}

export async function getTasks() {
  const tasks = await apiRequest('/tasks');
  return tasks.map(mapApiTask);
}

export async function createTask(task) {
  const created = await apiRequest('/tasks', {
    method: 'POST',
    body: mapTaskPayload(task),
  });

  return mapApiTask(created);
}

export async function updateTask(id, updates) {
  const updated = await apiRequest(`/tasks/${id}`, {
    method: 'PATCH',
    body: mapTaskPayload(updates),
  });

  return mapApiTask(updated);
}

export function deleteTask(id) {
  return apiRequest(`/tasks/${id}`, {
    method: 'DELETE',
  });
}
