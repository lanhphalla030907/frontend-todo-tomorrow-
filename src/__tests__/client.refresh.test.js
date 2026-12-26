import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockPost = vi.hoisted(() => vi.fn());
const mockCreate = vi.hoisted(() => vi.fn());

vi.mock('axios', () => {
  return {
    default: {
      create: () => {
        const instance = {
          post: mockPost,
          get: vi.fn(),
          interceptors: {
            request: { use: vi.fn() },
            response: { use: vi.fn() },
          },
          defaults: { headers: { common: {} } },
        };
        return instance;
      },
    },
  };
});

// Import after mock
import { refreshAccessToken, setAccessToken, getAccessToken } from '../api/client.js';

describe('refreshAccessToken single-flight', () => {
  beforeEach(() => {
    mockPost.mockReset();
    setAccessToken(null);
  });

  it('dedupes concurrent refresh calls into one POST (prevents rotated-token double use)', async () => {
    let resolveRefresh;
    mockPost.mockReturnValueOnce(new Promise((resolve) => { resolveRefresh = resolve; }));

    const p1 = refreshAccessToken();
    const p2 = refreshAccessToken();

    resolveRefresh({ data: { accessToken: 'new-token' } });
    const [t1, t2] = await Promise.all([p1, p2]);

    expect(t1).toBe('new-token');
    expect(t2).toBe('new-token');
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledWith('/auth/refresh', {}, { _skipAuthRefresh: true });
    expect(getAccessToken()).toBe('new-token');
  });

  it('clears token and rethrows when refresh fails (no silent fallback)', async () => {
    setAccessToken('stale');
    mockPost.mockRejectedValueOnce(Object.assign(new Error('Refresh token already used'), { response: { status: 401 } }));

    await expect(refreshAccessToken()).rejects.toThrow('Refresh token already used');
    expect(getAccessToken()).toBe(null);
  });
});
