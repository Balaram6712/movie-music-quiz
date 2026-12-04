import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { db } from '../db';
import { MAX_ATTEMPTS, RECENT_SONGS_TO_AVOID, STAGES } from '../game';

type RoundRow = {
  id: string;
  attempts_used: number;
  status: 'playing' | 'won' | 'lost';
  movie_id: number;
  movie_title: string;
  year: number;
  song_title: string;
  clip_path: string;
};

const countSongs = db.prepare('SELECT COUNT(*) AS n FROM songs');
const pickSong = db.prepare(`
  SELECT id FROM songs
  WHERE id NOT IN (SELECT song_id FROM rounds ORDER BY rowid DESC LIMIT ?)
  ORDER BY RANDOM() LIMIT 1
`);
const insertRound = db.prepare('INSERT INTO rounds (id, song_id) VALUES (?, ?)');
const getRound = db.prepare(`
  SELECT r.id, r.attempts_used, r.status, s.movie_id, m.title AS movie_title, m.year,
         s.song_title, s.clip_path
  FROM rounds r
  JOIN songs s ON s.id = r.song_id
  JOIN movies m ON m.id = s.movie_id
  WHERE r.id = ?
`);
const updateRound = db.prepare('UPDATE rounds SET attempts_used = ?, status = ? WHERE id = ?');

export async function roundRoutes(app: FastifyInstance) {
  app.post('/api/rounds', async (_req, reply) => {
    const { n } = countSongs.get() as { n: number };
    if (n === 0) {
      return reply.code(503).send({ error: 'No songs in the library. Run `npm run ingest` first.' });
    }
    const song = pickSong.get(Math.min(RECENT_SONGS_TO_AVOID, n - 1)) as { id: string };
    const roundId = randomUUID();
    insertRound.run(roundId, song.id);
    return { roundId, maxAttempts: MAX_ATTEMPTS, stages: STAGES };
  });

  app.get<{ Params: { id: string } }>('/api/rounds/:id/audio', async (req, reply) => {
    const round = getRound.get(req.params.id) as RoundRow | undefined;
    if (!round) return reply.code(404).send({ error: 'Round not found' });
    reply.header('Cache-Control', 'no-store');
    return reply.sendFile(round.clip_path);
  });

  app.post<{ Params: { id: string }; Body: { movieId?: number; skip?: boolean } }>(
    '/api/rounds/:id/guess',
    {
      schema: {
        body: {
          type: 'object',
          properties: { movieId: { type: 'integer' }, skip: { type: 'boolean' } },
        },
      },
    },
    async (req, reply) => {
      const { movieId, skip } = req.body ?? {};
      if (movieId === undefined && !skip) {
        return reply.code(400).send({ error: 'Provide movieId or skip: true' });
      }

      const round = getRound.get(req.params.id) as RoundRow | undefined;
      if (!round) return reply.code(404).send({ error: 'Round not found' });
      if (round.status !== 'playing') return reply.code(409).send({ error: 'Round is already over' });

      const attemptsUsed = round.attempts_used + 1;
      const correct = !skip && movieId === round.movie_id;
      const status = correct ? 'won' : attemptsUsed >= MAX_ATTEMPTS ? 'lost' : 'playing';
      updateRound.run(attemptsUsed, status, round.id);

      return {
        correct,
        attemptsUsed,
        status,
        answer:
          status === 'playing'
            ? undefined
            : { movieTitle: round.movie_title, year: round.year, songTitle: round.song_title },
      };
    },
  );
}
