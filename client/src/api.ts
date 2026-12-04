export type Movie = { id: number; title: string; year: number };
export type Round = { roundId: string; maxAttempts: number; stages: number[] };
export type Answer = { movieTitle: string; year: number; songTitle: string };
export type RoundStatus = 'playing' | 'won' | 'lost';
export type GuessResult = { correct: boolean; attemptsUsed: number; status: RoundStatus; answer?: Answer };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export const startRound = () => request<Round>('/api/rounds', { method: 'POST' });

export const audioUrl = (roundId: string) => `/api/rounds/${roundId}/audio`;

export const submitGuess = (roundId: string, guess: { movieId: number } | { skip: true }) =>
  request<GuessResult>(`/api/rounds/${roundId}/guess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(guess),
  });

export const searchMovies = (q: string, signal?: AbortSignal) =>
  request<Movie[]>(`/api/movies?q=${encodeURIComponent(q)}`, { signal });
