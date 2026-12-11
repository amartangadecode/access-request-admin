import { fileURLToPath } from 'node:url';

export interface Config {
  port: number;
  dataPath: string;
  defaultActor: string;
  latencyMs: number;
  corsOrigin: string;
}

const intFromEnv = (name: string, fallback: number): number => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a non-negative integer, got "${raw}".`);
  return value;
};

/** Everything configurable comes from the environment; defaults suit local dev. */
export function loadConfig(): Config {
  return {
    port: intFromEnv('API_PORT', 4000),
    dataPath: process.env.DATA_PATH || fileURLToPath(new URL('../../../data/requests.json', import.meta.url)),
    defaultActor: process.env.DEFAULT_ACTOR || 'Access Admin',
    latencyMs: intFromEnv('API_LATENCY_MS', 0),
    corsOrigin: process.env.CORS_ORIGIN || '*',
  };
}
