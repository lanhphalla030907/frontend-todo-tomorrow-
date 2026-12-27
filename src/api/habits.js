import { apiClient } from './client.js';

export const habitsKeys = {
  all: ['habits'],
  list: (params) => ['habits', 'list', params],
  today: (date) => ['habits', 'today', date || 'today'],
  stats: () => ['habits', 'stats'],
  detail: (id) => ['habits', 'detail', id],
  habitStats: (id) => ['habits', 'habitStats', id],
  history: (id, params) => ['habits', 'history', id, params],
};

export async function listHabits(params = {}) {
  const response = await apiClient.get('/habits', { params });
  return response.data;
}

export async function getTodayHabits(date) {
  const response = await apiClient.get('/habits/today', {
    params: date ? { date } : undefined,
  });
  return response.data?.data;
}

export async function getOverallHabitStats() {
  const response = await apiClient.get('/habits/stats');
  return response.data?.data;
}

export async function getHabit(id) {
  const response = await apiClient.get(`/habits/${id}`);
  return response.data?.data;
}

export async function getHabitStats(id) {
  const response = await apiClient.get(`/habits/${id}/stats`);
  return response.data?.data;
}

export async function getHabitHistory(id, params = { page: 1, limit: 20 }) {
  const response = await apiClient.get(`/habits/${id}/history`, { params });
  return response.data;
}

export async function createHabit(payload) {
  const response = await apiClient.post('/habits', payload);
  return response.data;
}

export async function updateHabit(id, payload) {
  const response = await apiClient.patch(`/habits/${id}`, payload);
  return response.data;
}

export async function archiveHabit(id) {
  const response = await apiClient.delete(`/habits/${id}`);
  return response.data;
}

export async function checkInHabit(id, payload = {}) {
  const response = await apiClient.post(`/habits/${id}/check-in`, payload);
  return response.data;
}

export async function undoHabitCheckIn(id, date) {
  const response = await apiClient.delete(`/habits/${id}/check-in`, {
    params: date ? { date } : undefined,
  });
  return response.data;
}
