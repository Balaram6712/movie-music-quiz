import { useEffect, useState } from 'react';
import { searchMovies, type Movie } from '../api';

type Props = {
  disabled: boolean;
  skipLabel: string;
  onGuess: (movie: Movie) => void;
  onSkip: () => void;
};

const label = (m: Movie) => `${m.title} (${m.year})`;

export function GuessInput({ disabled, skipLabel, onGuess, onSkip }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Movie[]>([]);
  const [selected, setSelected] = useState<Movie | null>(null);
  const [highlight, setHighlight] = useState(0);

  useEffect(() => {
    if (selected || !query.trim()) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchMovies(query, controller.signal)
        .then((movies) => {
          setResults(movies);
          setHighlight(0);
        })
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selected]);

  const choose = (movie: Movie) => {
    setSelected(movie);
    setQuery(label(movie));
    setResults([]);
  };

  const submit = () => {
    if (!selected || disabled) return;
    onGuess(selected);
    setSelected(null);
    setQuery('');
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      if (results[highlight]) choose(results[highlight]);
      else submit();
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          value={query}
          disabled={disabled}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search movie…"
          className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-emerald-500"
        />
        {results.length > 0 && (
          <ul className="absolute bottom-full z-10 mb-1 w-full overflow-hidden rounded-md border border-slate-700 bg-slate-900">
            {results.map((m, i) => (
              <li
                key={m.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(m);
                }}
                className={`cursor-pointer px-3 py-2 text-sm ${i === highlight ? 'bg-slate-700' : ''}`}
              >
                {label(m)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex gap-3">
        <button
          onClick={onSkip}
          disabled={disabled}
          className="flex-1 rounded-md border border-slate-700 py-2 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          {skipLabel}
        </button>
        <button
          onClick={submit}
          disabled={disabled || !selected}
          className="flex-1 rounded-md bg-emerald-500 py-2 font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          Submit
        </button>
      </div>
    </div>
  );
}
