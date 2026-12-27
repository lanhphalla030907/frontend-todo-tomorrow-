import { apiClient } from './client.js';

export const weeklyReviewKeys = {
  all: ['weekly-review'],
  summary: (weekStart) => ['weekly-review', 'summary', weekStart],
  reflection: (weekStart) => ['weekly-review', 'reflection', weekStart],
};

export async function getWeeklySummary(weekStart) {
  const response = await apiClient.get('/weekly-review/summary', {
    params: weekStart ? { weekStart } : undefined,
  });
  return response.data?.data;
}

export async function getWeeklyReflection(weekStart) {
  const response = await apiClient.get('/weekly-review/reflection', {
    params: weekStart ? { weekStart } : undefined,
  });
  return response.data?.data ?? null;
}

export async function upsertWeeklyReflection(weekStart, payload) {
  const response = await apiClient.put('/weekly-review/reflection', payload, {
    params: weekStart ? { weekStart } : undefined,
  });
  return response.data;
}

export async function deleteWeeklyReflection(weekStart) {
  const response = await apiClient.delete('/weekly-review/reflection', {
    params: weekStart ? { weekStart } : undefined,
  });
  return response.data;
}
