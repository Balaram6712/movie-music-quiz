import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const SERVER_ROOT = resolve(import.meta.dirname, '..');

export const DATA_DIR = resolve(SERVER_ROOT, 'data');
export const DB_PATH = resolve(DATA_DIR, 'quiz.db');
export const CLIPS_DIR = resolve(SERVER_ROOT, 'media', 'clips');
export const SEED_DIR = resolve(SERVER_ROOT, '..', 'seed');

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(CLIPS_DIR, { recursive: true });
