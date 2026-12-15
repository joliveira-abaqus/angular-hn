import type { PollResult } from '../models/poll-result';
import type { Story } from '../models/story';
import type { User } from '../models/user';

export const HN_API_BASE_URL = 'https://node-hnapi.herokuapp.com';

// Tempo em que uma resposta em cache permanece válida antes de consultar a rede novamente.
export const CACHE_TTL_MS = 60 * 1000;

interface CacheEntry<T> {
  promise: Promise<T>;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

/**
 * Limpa o cache em memória (útil para testes e recarregamento forçado).
 */
export function clearApiCache(): void {
  cache.clear();
}

/**
 * Compartilha uma mesma requisição em andamento entre chamadas concorrentes
 * e reutiliza o resultado dentro de CACHE_TTL_MS. Falhas são removidas do cache.
 */
function cachedFetch<T>(url: string): Promise<T> {
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.promise as Promise<T>;
  }

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      return (await res.json()) as T;
    })
    .catch((err) => {
      cache.delete(url);
      throw err;
    });

  cache.set(url, { promise, expiresAt: Date.now() + CACHE_TTL_MS });
  return promise;
}

export function fetchFeed(feedType: string, page: number): Promise<Story[]> {
  return cachedFetch<Story[]>(`${HN_API_BASE_URL}/${feedType}?page=${page}`);
}

export function fetchPollContent(id: number): Promise<PollResult> {
  return cachedFetch<PollResult>(`${HN_API_BASE_URL}/item/${id}`);
}

export async function fetchItemContent(id: number): Promise<Story> {
  const story = await cachedFetch<Story>(`${HN_API_BASE_URL}/item/${id}`);

  if (story.type === 'poll' && Array.isArray(story.poll) && story.poll_votes_count === undefined) {
    const pollIds = story.poll.map((_, idx) => story.id + idx + 1);
    const pollResults = await Promise.all(pollIds.map((pollId) => fetchPollContent(pollId)));
    const totalVotes = pollResults.reduce((acc, item) => acc + (item.points || 0), 0);

    return {
      ...story,
      poll: pollResults,
      poll_votes_count: totalVotes,
    };
  }

  return story;
}

export function fetchUser(id: string): Promise<User> {
  return cachedFetch<User>(`${HN_API_BASE_URL}/user/${id}`);
}
