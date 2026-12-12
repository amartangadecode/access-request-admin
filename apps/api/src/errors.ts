import { ERROR_CODE, type ErrorCode } from './contract/types';
import type { ErrorRequestHandler, RequestHandler } from 'express';

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  STALE_VERSION: 409,
  ALREADY_DECIDED: 409,
  JUSTIFICATION_REQUIRED: 422,
};

/** An expected failure with a contract error code; rendered as `{ error, message }`. */
export class ApiFailure extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.status = STATUS[code];
  }
}

export const notFoundRoute: RequestHandler = (req, res) => {
  res.status(404).json({ error: ERROR_CODE.NOT_FOUND, message: `No route for ${req.method} ${req.path}` });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiFailure) {
    res.status(err.status).json({ error: err.code, message: err.message });
    return;
  }
  // express.json() rejects unparseable bodies with type 'entity.parse.failed'.
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: ERROR_CODE.BAD_REQUEST, message: 'Request body is not valid JSON.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'INTERNAL', message: 'Unexpected server error.' });
};
