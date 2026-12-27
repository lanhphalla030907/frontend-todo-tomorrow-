import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { TasksPage } from '../pages/TasksPage.jsx';

const mockGet = vi.hoisted(() => vi.fn());
const mockPatch = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    patch: mockPatch,
    post: mockPost,
    delete: mockDelete,
  },
}));

const pendingTask = {
  id: 'task-1',
  title: 'Learn English 1h',
  scheduledAt: '2026-12-25T15:42:00.000Z',
  isDone: false,
};

const completedTask = {
  id: 'task-2',
  title: 'Read documentation',
  scheduledAt: '2026-12-25T10:00:00.000Z',
  isDone: true,
};

function renderTasksPage(tasks = [pendingTask, completedTask]) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  mockGet.mockResolvedValue({ data: { data: tasks } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  mockGet.mockReset();
  mockPatch.mockReset();
  mockPost.mockReset();
  mockDelete.mockReset();
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

afterEach(() => {
  cleanup();
});

describe('TasksPage complete task confirmation modal', () => {
  it('opens confirmation modal instead of immediately completing a pending task', async () => {
    renderTasksPage();

    const checkbox = await screen.findByRole('button', { name: 'Mark as completed' });
    fireEvent.click(checkbox);

    expect(mockPatch).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Complete this task?')).toBeInTheDocument();
    expect(
      screen.getByText('Are you sure you have finished "Learn English 1h"?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, Complete' })).toBeInTheDocument();
  });

  it('closes modal without calling API when clicking Cancel or backdrop', async () => {
    renderTasksPage();

    const checkbox = await screen.findByRole('button', { name: 'Mark as completed' });
    fireEvent.click(checkbox);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockPatch).not.toHaveBeenCalled();

    fireEvent.click(checkbox);
    const backdrop = screen.getByRole('dialog').querySelector('button[aria-label="Close"]');
    fireEvent.click(backdrop);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it('calls complete API once, shows loading state, closes modal, and displays success toast', async () => {
    let resolvePatch;
    mockPatch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePatch = resolve;
      }),
    );

    renderTasksPage([pendingTask]);

    const checkbox = await screen.findByRole('button', { name: 'Mark as completed' });
    fireEvent.click(checkbox);

    const confirmBtn = screen.getByRole('button', { name: 'Yes, Complete' });
    fireEvent.click(confirmBtn);

    // Loading state and duplicate prevention
    const submittingBtn = await screen.findByRole('button', { name: 'Completing...' });
    expect(submittingBtn).toBeDisabled();
    fireEvent.click(submittingBtn);
    expect(mockPatch).toHaveBeenCalledTimes(1);
    expect(mockPatch).toHaveBeenCalledWith('/tasks/task-1/complete');

    await act(async () => {
      resolvePatch({ data: { ok: true } });
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent('Task marked as completed.');
  });

  it('preserves immediate Undo Complete behavior for completed tasks', async () => {
    mockPatch.mockResolvedValueOnce({ data: { ok: true } });
    renderTasksPage([completedTask]);

    const undoBtn = await screen.findByRole('button', { name: 'Mark as pending' });
    fireEvent.click(undoBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith('/tasks/task-2/undo');
    });
  });

  it('renders Khmer translations in the confirmation modal', async () => {
    await act(async () => {
      await i18n.changeLanguage('km');
    });

    renderTasksPage([pendingTask]);

    const checkbox = await screen.findByRole('button', { name: 'សម្គាល់ថាបានបញ្ចប់' });
    fireEvent.click(checkbox);

    expect(screen.getByText('បញ្ចប់កិច្ចការនេះមែនទេ?')).toBeInTheDocument();
    expect(
      screen.getByText('តើអ្នកប្រាកដថាអ្នកបានបញ្ចប់ "Learn English 1h" រួចរាល់ហើយមែនទេ?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'បាទ/ចាស បញ្ចប់' })).toBeInTheDocument();
  });
});
