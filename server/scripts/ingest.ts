// Reads seed/songs.csv, cuts each source file in seed/raw/ into a clip and records it in SQLite.
// CSV columns: file,movie,year,language,song_title,start_sec  (file is relative to seed/raw/)
// Usage: npm run ingest [-- path/to/songs.csv]
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { db } from '../src/db';
import { STAGES } from '../src/game';
import { CLIPS_DIR, SEED_DIR } from '../src/paths';

const CLIP_SECONDS = 30;

const csvPath = process.argv[2]
  ? resolve(process.env.INIT_CWD ?? process.cwd(), process.argv[2])
  : join(SEED_DIR, 'songs.csv');
const rawDir = join(dirname(csvPath), 'raw');

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') field += text[++i];
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (row.push(field), (field = ''));
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);

  const [header, ...body] = rows.filter((r) => r.some((f) => f.trim()));
  const keys = header.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

if (!existsSync(csvPath)) {
  console.error(`CSV not found: ${csvPath}`);
  process.exit(1);
}

const upsertMovie = db.prepare(`
  INSERT INTO movies (title, year, language) VALUES (?, ?, ?)
  ON CONFLICT (title, year) DO UPDATE SET language = COALESCE(excluded.language, movies.language)
  RETURNING id
`);
const findSong = db.prepare(`
  SELECT s.id FROM songs s JOIN movies m ON m.id = s.movie_id
  WHERE m.title = ? AND m.year = ? AND s.song_title = ?
`);
const insertSong = db.prepare(
  'INSERT INTO songs (id, movie_id, song_title, clip_path, clip_duration_sec) VALUES (?, ?, ?, ?, ?)',
);

let added = 0;
let skipped = 0;
let failed = 0;

for (const [index, row] of parseCsv(readFileSync(csvPath, 'utf8')).entries()) {
  const line = index + 2;
  const year = Number.parseInt(row.year, 10);
  const startSec = Number.parseFloat(row.start_sec || '0');
  if (!row.file || !row.movie || !row.song_title || Number.isNaN(year) || Number.isNaN(startSec)) {
    console.error(`Line ${line}: needs file, movie, year, song_title (and numeric start_sec)`);
    failed++;
    continue;
  }

  const source = join(rawDir, row.file);
  if (!existsSync(source)) {
    console.error(`Line ${line}: file not found: ${source}`);
    failed++;
    continue;
  }

  if (findSong.get(row.movie, year, row.song_title)) {
    skipped++;
    continue;
  }

  const songId = randomUUID();
  const clipFile = `${songId}.mp3`;
  const clipPath = join(CLIPS_DIR, clipFile);
  try {
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-ss', String(startSec), '-t', String(CLIP_SECONDS), '-i', source,
      '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '2', '-ar', '44100', '-b:a', '128k',
      clipPath,
    ]);
    const duration = Number(
      execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clipPath])
        .toString()
        .trim(),
    );
    if (!(duration >= STAGES[STAGES.length - 1])) {
      throw new Error(`clip is only ${duration}s long; check start_sec`);
    }
    const { id: movieId } = upsertMovie.get(row.movie, year, row.language || null) as { id: number };
    insertSong.run(songId, movieId, row.song_title, clipFile, duration);
    console.log(`Added: ${row.movie} (${year}) - ${row.song_title}`);
    added++;
  } catch (err) {
    rmSync(clipPath, { force: true });
    console.error(`Line ${line}: ${(err as Error).message}`);
    failed++;
  }
}

console.log(`\nDone. Added ${added}, skipped ${skipped} (already in DB), failed ${failed}.`);
process.exit(failed > 0 ? 1 : 0);
