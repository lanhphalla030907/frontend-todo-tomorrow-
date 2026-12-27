import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n/index.js';
import { NotesPage } from '../pages/NotesPage.jsx';
import { NoteDetailPage } from '../pages/NoteDetailPage.jsx';
import {
  buildTemplateContent,
  getNotePreviewText,
  sanitizeNoteHtml,
} from '../utils/notes.js';

const mockGet = vi.hoisted(() => vi.fn());
const mockPost = vi.hoisted(() => vi.fn());
const mockPatch = vi.hoisted(() => vi.fn());
const mockDelete = vi.hoisted(() => vi.fn());

vi.mock('../api/client.js', () => ({
  apiClient: {
    get: mockGet,
    post: mockPost,
    patch: mockPatch,
    delete: mockDelete,
  },
}));

const sampleNote = {
  id: 'note-1',
  title: 'React Hooks Deep Dive',
  content:
    '<h2>useEffect</h2><p>Run <strong>side effects</strong> cleanly.</p><pre><code class="language-javascript">useEffect(() => {}, []);</code></pre>',
  category: 'PROGRAMMING',
  tags: ['react', 'hooks', 'frontend'],
  isPinned: true,
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-25T10:30:00.000Z',
};

const plainLegacyNote = {
  id: 'note-2',
  title: 'Legacy Plain Note',
  content: 'First line\n\nSecond line',
  category: 'OTHER',
  tags: [],
  isPinned: false,
  createdAt: '2026-12-19T09:00:00.000Z',
  updatedAt: '2026-12-19T09:00:00.000Z',
};

function renderNotesRoutes(initialEntry = '/notes') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/notes/:id" element={<NoteDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('en');
  mockGet.mockReset();
  mockPost.mockReset();
  mockPatch.mockReset();
  mockDelete.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('Notes PKM utilities', () => {
  it('sanitizes XSS payloads while keeping safe formatting HTML', () => {
    const dirty =
      '<h2>Title</h2><p>Hello <script>alert(1)</script><img src=x onerror=alert(2)><strong>world</strong></p>';
    const clean = sanitizeNoteHtml(dirty);
    expect(clean).toContain('<h2>Title</h2>');
    expect(clean).toContain('<strong>world</strong>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<img');
  });

  it('produces readable preview text from rich HTML and legacy plain text', () => {
    expect(getNotePreviewText(sampleNote.content)).toContain('useEffect');
    expect(getNotePreviewText(sampleNote.content)).not.toContain('<h2>');
    expect(getNotePreviewText(plainLegacyNote.content)).toBe(
      'First line Second line',
    );
  });

  it('builds structured Learning and Meeting note templates', () => {
    const learningHtml = buildTemplateContent('learning', i18n.t.bind(i18n));
    expect(learningHtml).toContain('Topic');
    expect(learningHtml).toContain('Code Examples');
    expect(learningHtml).toContain('Review Questions');

    const meetingHtml = buildTemplateContent('meeting', i18n.t.bind(i18n));
    expect(meetingHtml).toContain('Meeting Title');
    expect(meetingHtml).toContain('Participants');
    expect(meetingHtml).toContain('Action Items');
  });
});

describe('NotesPage PKM', () => {
  it('renders category, tags, pinned badge, readable preview, and filters/sorts via API', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/notes/tags') {
        return Promise.resolve({ data: { data: ['frontend', 'hooks', 'react'] } });
      }
      return Promise.resolve({
        data: { data: [sampleNote, plainLegacyNote] },
      });
    });

    renderNotesRoutes('/notes');

    expect(await screen.findByText('React Hooks Deep Dive')).toBeInTheDocument();
    expect(screen.getByText('Legacy Plain Note')).toBeInTheDocument();
    expect(screen.getAllByText('Programming').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Pinned')).toBeInTheDocument();
    expect(screen.getByText('First line Second line')).toBeInTheDocument();

    // Filter by category
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'PROGRAMMING' },
    });

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith(
        '/notes',
        expect.objectContaining({
          params: expect.objectContaining({ category: 'PROGRAMMING' }),
        }),
      );
    });

    // Filter by tag chip
    fireEvent.click(screen.getByRole('button', { name: '#react' }));
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith(
        '/notes',
        expect.objectContaining({
          params: expect.objectContaining({ tag: 'react' }),
        }),
      );
    });

    // Sort alphabetically
    fireEvent.change(screen.getByLabelText('Sort notes'), {
      target: { value: 'title' },
    });
    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith(
        '/notes',
        expect.objectContaining({
          params: expect.objectContaining({ sortBy: 'title' }),
        }),
      );
    });
  });

  it('opens the create form with template selector and rich text toolbar', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/notes/tags') {
        return Promise.resolve({ data: { data: [] } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderNotesRoutes('/notes');

    fireEvent.click(await screen.findByRole('button', { name: /new note/i }));

    expect(screen.getByText('Start from a template')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Learning Note/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Meeting Note/i })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Formatting toolbar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Code block' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Checklist' })).toBeInTheDocument();
  });
});

describe('NoteDetailPage', () => {
  it('renders full formatted content, metadata, category, tags, and handles delete confirmation', async () => {
    mockGet.mockResolvedValueOnce({ data: { data: sampleNote } });
    mockDelete.mockResolvedValueOnce({ data: { message: 'Note deleted successfully' } });

    renderNotesRoutes('/notes/note-1');

    expect(
      await screen.findByRole('heading', { name: 'React Hooks Deep Dive' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Programming')).toBeInTheDocument();
    expect(screen.getByText('#react')).toBeInTheDocument();
    expect(screen.getByText('useEffect')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
    expect(screen.getByText('Delete this note?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Note' }));
    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/notes/note-1');
    });
  });

  it('renders legacy plain-text notes cleanly on the detail page', async () => {
    mockGet.mockResolvedValueOnce({ data: { data: plainLegacyNote } });

    renderNotesRoutes('/notes/note-2');

    expect(
      await screen.findByRole('heading', { name: 'Legacy Plain Note' }),
    ).toBeInTheDocument();
    expect(screen.getByText('First line')).toBeInTheDocument();
    expect(screen.getByText('Second line')).toBeInTheDocument();
  });
});
