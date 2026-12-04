import { useEffect, useState } from 'react';
import { audioUrl, startRound, submitGuess, type Answer, type Movie, type Round, type RoundStatus } from './api';
import { AudioPlayer } from './components/AudioPlayer';
import { GuessHistory, type Guess } from './components/GuessHistory';
import { GuessInput } from './components/GuessInput';
import { ResultCard } from './components/ResultCard';
import { loadScore, saveScore, type Score } from './score';

export default function App() {
  const [round, setRound] = useState<Round | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [status, setStatus] = useState<RoundStatus>('playing');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState<Score>(loadScore);

  const newRound = async () => {
    setBusy(true);
    setError(null);
    try {
      setRound(await startRound());
      setGuesses([]);
      setStatus('playing');
      setAnswer(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    newRound();
  }, []);

  const guess = async (movie: Movie | null) => {
    if (!round) return;
    setBusy(true);
    setError(null);
    try {
      const result = await submitGuess(round.roundId, movie ? { movieId: movie.id } : { skip: true });
      const title = movie ? `${movie.title} (${movie.year})` : '';
      setGuesses((g) => [...g, movie ? { kind: result.correct ? 'correct' : 'wrong', title } : { kind: 'skip' }]);
      setStatus(result.status);
      if (result.status !== 'playing') {
        setAnswer(result.answer ?? null);
        const won = result.status === 'won';
        const next = {
          played: score.played + 1,
          won: score.won + (won ? 1 : 0),
          streak: won ? score.streak + 1 : 0,
        };
        setScore(next);
        saveScore(next);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const stages = round?.stages ?? [];
  const unlocked = stages[Math.min(guesses.length, stages.length - 1)] ?? 0;
  const over = status !== 'playing';
  const nextIncrement = (stages[guesses.length + 1] ?? unlocked) - unlocked;

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-8">
      <header className="text-center">
        <h1 className="text-2xl font-bold">🎵 Guess the Movie</h1>
        <p className="mt-1 text-sm text-slate-400">
          Round {score.played + (over ? 0 : 1)} · Won {score.won}/{score.played} · Streak {score.streak}
        </p>
      </header>

      {error && <p className="rounded-md bg-rose-950 px-3 py-2 text-sm text-rose-300">{error}</p>}

      {round && (
        <>
          <AudioPlayer src={audioUrl(round.roundId)} stages={stages} unlockedSec={unlocked} full={over} />

          {over && answer ? (
            <ResultCard status={status} answer={answer} attemptsUsed={guesses.length} onNext={newRound} />
          ) : (
            <>
              <GuessHistory guesses={guesses} maxAttempts={round.maxAttempts} />
              <GuessInput
                disabled={busy}
                skipLabel={nextIncrement > 0 ? `Skip (+${nextIncrement}s)` : 'Skip'}
                onGuess={guess}
                onSkip={() => guess(null)}
              />
            </>
          )}
        </>
      )}
    </main>
  );
}
