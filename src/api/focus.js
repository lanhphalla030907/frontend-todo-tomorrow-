import { apiClient } from './client.js';

export const focusKeys = {
  all: ['focus'],
  active: () => ['focus', 'active'],
  sessions: (params) => ['focus', 'sessions', params],
  session: (id) => ['focus', 'session', id],
  goal: () => ['focus', 'goal'],
  stats: (params) => ['focus', 'stats', params],
  taskStats: (taskId) => ['focus', 'taskStats', taskId],
};

export async function startFocusSession(payload) {
  const response = await apiClient.post('/focus/sessions', payload);
  return response.data;
}

export async function getActiveFocusSession() {
  const response = await apiClient.get('/focus/sessions/active');
  return response.data?.data ?? null;
}

export async function listFocusSessions(params = {}) {
  const response = await apiClient.get('/focus/sessions', { params });
  return response.data;
}

export async function getFocusSession(id) {
  const response = await apiClient.get(`/focus/sessions/${id}`);
  return response.data?.data ?? null;
}

export async function completeFocusSession(id) {
  const response = await apiClient.post(`/focus/sessions/${id}/complete`);
  return response.data;
}

export async function interruptFocusSession(id) {
  const response = await apiClient.post(`/focus/sessions/${id}/interrupt`);
  return response.data;
}

export async function getFocusGoal() {
  const response = await apiClient.get('/focus/goal');
  return response.data?.data;
}

export async function updateFocusGoal(payload) {
  const response = await apiClient.put('/focus/goal', payload);
  return response.data;
}

export async function getFocusStats(params = { range: 'daily' }) {
  const response = await apiClient.get('/focus/stats', { params });
  return response.data?.data;
}

export async function getTaskFocusStats(taskId) {
  const response = await apiClient.get(`/focus/tasks/${taskId}/stats`);
  return response.data?.data;
}
