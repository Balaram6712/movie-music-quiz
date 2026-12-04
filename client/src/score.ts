export type Score = { played: number; won: number; streak: number };

const KEY = 'movie-music-quiz:score';
const EMPTY: Score = { played: 0, won: 0, streak: 0 };

export function loadScore(): Score {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return EMPTY;
  }
}

export function saveScore(score: Score) {
  try {
    localStorage.setItem(KEY, JSON.stringify(score));
  } catch {
    // Storage unavailable (e.g. private mode); score just won't persist.
  }
}
