import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearApiCache,
  fetchFeed,
  fetchItemContent,
  fetchUser,
  HN_API_BASE_URL,
} from './hackernews-api';

describe('hackernews-api', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearApiCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('busca feed e reutiliza cache dentro do TTL', async () => {
    const stories = [{ id: 1, title: 'React 18' }];
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => stories,
    });

    const first = await fetchFeed('news', 1);
    const second = await fetchFeed('news', 1);

    expect(first).toEqual(stories);
    expect(second).toEqual(stories);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`${HN_API_BASE_URL}/news?page=1`);
  });

  it('remove entrada do cache quando ocorre erro de rede ou HTTP', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    await expect(fetchUser('pg')).rejects.toThrow('HTTP 500');

    const user = { id: 'pg', created: '10 years ago', karma: 150000 };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => user,
    });

    const result = await fetchUser('pg');
    expect(result).toEqual(user);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('resolve opções de poll e soma poll_votes_count em fetchItemContent', async () => {
    const pollStory = {
      id: 100,
      title: 'Poll: React or Angular?',
      type: 'poll',
      url: 'item?id=100',
      time: 123,
      time_ago: '1 hour ago',
      comments: [],
      comments_count: 0,
      poll: [
        { points: 0, content: '' },
        { points: 0, content: '' },
      ],
    };

    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => pollStory })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ points: 10, content: 'React' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ points: 5, content: 'Angular' }) });

    const result = await fetchItemContent(100);

    expect(result.poll_votes_count).toBe(15);
    expect(result.poll).toEqual([
      { points: 10, content: 'React' },
      { points: 5, content: 'Angular' },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(`${HN_API_BASE_URL}/item/100`);
    expect(fetchMock).toHaveBeenCalledWith(`${HN_API_BASE_URL}/item/101`);
    expect(fetchMock).toHaveBeenCalledWith(`${HN_API_BASE_URL}/item/102`);
  });
});
