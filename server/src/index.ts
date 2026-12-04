import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { CLIPS_DIR } from './paths';
import { roundRoutes } from './routes/rounds';
import { movieRoutes } from './routes/movies';

const PORT = Number(process.env.PORT ?? 3001);

const app = Fastify({ logger: true });
await app.register(fastifyStatic, { root: CLIPS_DIR, serve: false });
await app.register(roundRoutes);
await app.register(movieRoutes);

await app.listen({ port: PORT, host: '127.0.0.1' });
