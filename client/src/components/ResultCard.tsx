import type { Answer, RoundStatus } from '../api';

type Props = { status: RoundStatus; answer: Answer; attemptsUsed: number; onNext: () => void };

export function ResultCard({ status, answer, attemptsUsed, onNext }: Props) {
  return (
    <div className="space-y-4 text-center">
      <div className="text-lg font-semibold">
        {status === 'won' ? '✅' : '❌'} {answer.movieTitle} ({answer.year})
      </div>
      <div className="text-slate-400">"{answer.songTitle}"</div>
      <div className="text-sm text-slate-400">
        {status === 'won'
          ? `Got it in ${attemptsUsed} ${attemptsUsed === 1 ? 'try' : 'tries'}`
          : 'Better luck next time'}
      </div>
      <button
        autoFocus
        onClick={onNext}
        className="rounded-md bg-emerald-500 px-6 py-2 font-medium text-slate-950 hover:bg-emerald-400"
      >
        Next Song →
      </button>
    </div>
  );
}
