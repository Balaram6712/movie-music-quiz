import type { FastifyInstance } from 'fastify';
import { db } from '../db';

const searchMovies = db.prepare(`
  SELECT id, title, year FROM movies
  WHERE title LIKE ? ESCAPE '\\'
  ORDER BY title LIMIT 10
`);

export async function movieRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { q?: string } }>('/api/movies', async (req) => {
    const q = (req.query.q ?? '').trim();
    if (!q) return [];
    return searchMovies.all(`%${q.replace(/[\\%_]/g, '\\$&')}%`);
  });
}
