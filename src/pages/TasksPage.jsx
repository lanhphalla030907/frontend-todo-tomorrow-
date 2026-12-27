import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Check, CheckSquare, Plus, Search, Timer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatDateTime } from '../utils/formatters.js';
import { TaskFocusStatsModal } from '../components/focus/TaskFocusStatsModal.jsx';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CompleteTaskModal,
  EmptyState,
  Input,
  PageHeader,
  Toast,
} from '../components/ui/index.js';

export function TasksPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [newTask, setNewTask] = useState({ title: '', scheduledAt: '' });
  const [showForm, setShowForm] = useState(false);
  const [taskToComplete, setTaskToComplete] = useState(null);
  const [focusStatsTask, setFocusStatsTask] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['tasks', { status, search }],
    queryFn: async () => {
      const response = await apiClient.get('/tasks', {
        params: {
          status,
          ...(search.trim() ? { search: search.trim() } : {}),
          page: 1,
          limit: 20,
        },
      });
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/tasks', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setNewTask({ title: '', scheduledAt: '' });
      setShowForm(false);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (task) =>
      apiClient.patch(`/tasks/${task.id}/${task.isDone ? 'undo' : 'complete'}`),
    onSuccess: (_data, task) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (!task.isDone) {
        setTaskToComplete(null);
        setToastMessage(t('tasks.toasts.completed'));
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (taskId) => apiClient.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const tasks = data?.data ?? [];

  function handleCreate(event) {
    event.preventDefault();
    if (!newTask.title.trim() || !newTask.scheduledAt) return;
    createMutation.mutate({
      title: newTask.title.trim(),
      scheduledAt: new Date(newTask.scheduledAt).toISOString(),
    });
  }

  function handleTaskToggle(task) {
    if (task.isDone) {
      if (!toggleMutation.isPending) {
        toggleMutation.mutate(task);
      }
      return;
    }
    setTaskToComplete(task);
  }

  function handleConfirmComplete() {
    if (!taskToComplete || toggleMutation.isPending) return;
    toggleMutation.mutate(taskToComplete);
  }

  function handleCancelComplete() {
    if (toggleMutation.isPending) return;
    setTaskToComplete(null);
  }

  return (
    <div>
      <PageHeader
        title={t('tasks.title')}
        description={t('tasks.description')}
        actions={
          <Button size="sm" onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="h-4 w-4" />
            {t('tasks.newTask')}
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <Input
                id="task-title"
                label={t('tasks.form.titleLabel')}
                placeholder={t('tasks.form.titlePlaceholder')}
                required
                value={newTask.title}
                onChange={(e) => setNewTask((prev) => ({ ...prev, title: e.target.value }))}
              />
              <Input
                id="task-scheduled"
                type="datetime-local"
                label={t('tasks.form.scheduledLabel')}
                required
                value={newTask.scheduledAt}
                onChange={(e) =>
                  setNewTask((prev) => ({ ...prev, scheduledAt: e.target.value }))
                }
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? t('tasks.form.submitting') : t('tasks.form.submit')}
                </Button>
                <Button variant="secondary" onClick={() => setShowForm(false)}>
                  {t('tasks.form.cancel')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {['all', 'pending', 'completed'].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  status === value
                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t(`tasks.filters.${value}`)}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('tasks.searchPlaceholder')}
              className="w-full min-w-0 h-10 sm:h-9 pl-9 pr-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1]"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isError && (
            <div className="p-5 text-sm text-rose-700">
              {t('tasks.loadError')}
            </div>
          )}

          {!isLoading && tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={t('tasks.emptyTitle')}
              description={t('tasks.emptyDescription')}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="px-4 sm:px-5 py-4 flex items-center justify-between gap-3 sm:gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleTaskToggle(task)}
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        task.isDone
                          ? 'bg-[#6366F1] border-[#6366F1] text-white'
                          : 'border-slate-300 hover:border-[#6366F1]'
                      }`}
                      aria-label={task.isDone ? t('tasks.markPending') : t('tasks.markCompleted')}
                    >
                      {task.isDone && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          task.isDone ? 'line-through text-slate-400' : 'text-[#0F172A]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(task.scheduledAt, currentLang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone={task.isDone ? 'success' : 'neutral'}>
                      {task.isDone ? t('tasks.status.completed') : t('tasks.status.pending')}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setFocusStatsTask(task)}
                      aria-label={t('focus.taskStats.viewStats')}
                    >
                      <BarChart3 className="h-4 w-4 text-slate-400 hover:text-[#6366F1]" />
                    </Button>
                    <Link
                      to={`/focus?taskId=${encodeURIComponent(task.id)}`}
                      aria-label={t('focus.taskStats.startFocus')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-[#EEF2FF] hover:text-[#4F46E5] transition-colors"
                    >
                      <Timer className="h-4 w-4" />
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(task.id)}
                      aria-label={t('tasks.deleteTask')}
                    >
                      <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <CompleteTaskModal
        task={taskToComplete}
        isSubmitting={toggleMutation.isPending}
        onCancel={handleCancelComplete}
        onConfirm={handleConfirmComplete}
      />

      <TaskFocusStatsModal
        task={focusStatsTask}
        onClose={() => setFocusStatsTask(null)}
      />

      <Toast
        message={toastMessage}
        onDismiss={() => setToastMessage('')}
      />
    </div>
  );
}
