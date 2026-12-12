import cors from 'cors';
import express, { type Request } from 'express';
import { bulkDecide, decide, parseBulkBody, parseDecisionBody, type DecisionContext } from './decide';
import { errorHandler, notFoundRoute, ApiFailure } from './errors';
import { listRequests, parseListQuery } from './listRequests';
import type { Store } from './store';
import { ERROR_CODE } from './contract/types';

export interface AppOptions {
  store: Store;
  /** Injectable clock so tests control decidedAt. */
  now?: () => Date;
  /** decidedBy when no X-Actor header is sent. */
  defaultActor: string;
  /** Artificial delay per request, to make loading states visible in demos. */
  latencyMs?: number;
  /** Allowed CORS origin(s); defaults to any. */
  corsOrigin?: string | string[];
}

/** Routes stay thin: parse → service → respond. All rules live in decide.ts / listRequests.ts. */
export function createApp({ store, now = () => new Date(), defaultActor, latencyMs = 0, corsOrigin = '*' }: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  // Express 5 parses ?a=1&a=2 as an array; keep the simple parser so repeated params are caught.
  app.set('query parser', 'simple');
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (latencyMs > 0) app.use((_req, _res, next) => void setTimeout(() => next(), latencyMs));

  const context = (req: Request): DecisionContext => ({
    store,
    now,
    actor: req.get('X-Actor')?.trim() || defaultActor,
  });

  app.get('/requests', (req, res) => {
    res.json(listRequests(store.all(), parseListQuery(req.query)));
  });

  // Registered before /:requestId routes so "bulk-decision" is never read as an id.
  app.post('/requests/bulk-decision', (req, res) => {
    res.json({ results: bulkDecide(parseBulkBody(req.body), context(req)) });
  });

  app.get('/requests/:requestId', (req, res) => {
    const record = store.get(req.params.requestId);
    if (!record) throw new ApiFailure(ERROR_CODE.NOT_FOUND, `Request ${req.params.requestId} does not exist.`);
    res.json(record);
  });

  app.post('/requests/:requestId/decision', (req, res) => {
    res.json(decide(req.params.requestId, parseDecisionBody(req.body), context(req)));
  });

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}
