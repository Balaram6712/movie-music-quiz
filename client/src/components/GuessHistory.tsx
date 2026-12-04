export type Guess = { kind: 'wrong' | 'correct'; title: string } | { kind: 'skip' };

export function GuessHistory({ guesses, maxAttempts }: { guesses: Guess[]; maxAttempts: number }) {
  return (
    <ol className="space-y-2">
      {Array.from({ length: maxAttempts }, (_, i) => {
        const guess = guesses[i];
        const current = i === guesses.length;
        return (
          <li
            key={i}
            className={`flex h-10 items-center gap-3 rounded-md border px-3 text-sm ${
              current ? 'border-slate-500' : 'border-slate-800'
            }`}
          >
            <span className="w-4 text-slate-500">{i + 1}.</span>
            {guess?.kind === 'wrong' && <span className="text-rose-400">✗ {guess.title}</span>}
            {guess?.kind === 'correct' && <span className="text-emerald-400">✓ {guess.title}</span>}
            {guess?.kind === 'skip' && <span className="text-slate-400">⏭ Skipped</span>}
          </li>
        );
      })}
    </ol>
  );
}
