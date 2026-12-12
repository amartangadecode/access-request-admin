import { decisionOutcome, isDecidable, normalizeJustification, validateDecision } from '@ping/access-requests-policy';
import { MAX_BULK_ITEMS } from './constants';
import {
  BULK_OUTCOME,
  DECISIONS,
  ERROR_CODE,
  type AccessRequest,
  type BulkDecisionBody,
  type BulkFailureReason,
  type BulkResult,
  type DecisionBody,
  type DecisionValue,
} from './contract/types';
import { ApiFailure } from './errors';
import type { Store } from './store';

export interface DecisionContext {
  store: Store;
  actor: string;
  now: () => Date;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isVersion = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

function parseDecision(value: unknown): DecisionValue {
  if (!DECISIONS.includes(value as DecisionValue)) {
    throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `"decision" must be one of ${DECISIONS.join(', ')}.`);
  }
  return value as DecisionValue;
}

function parseJustification(value: unknown): string | undefined {
  if (value !== undefined && value !== null && typeof value !== 'string') {
    throw new ApiFailure(ERROR_CODE.BAD_REQUEST, '"justification" must be a string.');
  }
  return value ?? undefined;
}

export function parseDecisionBody(body: unknown): DecisionBody {
  if (!isObject(body)) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, 'Body must be a JSON object.');
  if (!isVersion(body.version)) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, '"version" must be a positive integer.');
  return { decision: parseDecision(body.decision), justification: parseJustification(body.justification), version: body.version };
}

export function parseBulkBody(body: unknown): BulkDecisionBody {
  if (!isObject(body)) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, 'Body must be a JSON object.');
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, '"items" must be a non-empty array.');
  if (items.length > MAX_BULK_ITEMS) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `At most ${MAX_BULK_ITEMS} items per request.`);
  const parsedItems = items.map((item, index) => {
    if (!isObject(item) || typeof item.requestId !== 'string' || !isVersion(item.version)) {
      throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `items[${index}] needs a string requestId and a positive integer version.`);
    }
    return { requestId: item.requestId, version: item.version };
  });
  return { items: parsedItems, decision: parseDecision(body.decision), justification: parseJustification(body.justification) };
}

/**
 * Applies one decision. Check order is part of the contract:
 * 404 → ALREADY_DECIDED → STALE_VERSION → JUSTIFICATION_REQUIRED.
 * Status comes before version because a decided request has also moved
 * version, and "already decided" is the fact the reviewer needs.
 * Validation against a stale view would be misleading, so 422 comes last.
 *
 * Node runs this synchronously, so the check-and-write cannot interleave
 * with another request: two concurrent decisions on one version yield one
 * 200 and one 409.
 */
export function decide(requestId: string, body: DecisionBody, ctx: DecisionContext): AccessRequest {
  const record = ctx.store.get(requestId);
  if (!record) throw new ApiFailure(ERROR_CODE.NOT_FOUND, `Request ${requestId} does not exist.`);
  if (!isDecidable(record)) {
    throw new ApiFailure(ERROR_CODE.ALREADY_DECIDED, `Request ${requestId} is ${record.status} and can no longer be decided.`);
  }
  if (body.version !== record.version) {
    throw new ApiFailure(
      ERROR_CODE.STALE_VERSION,
      `Request ${requestId} changed since you loaded it (you sent version ${body.version}, current is ${record.version}).`,
    );
  }
  const validation = validateDecision(body, record);
  if (!validation.ok) throw new ApiFailure(validation.error, validation.message);

  const at = ctx.now().toISOString();
  const justification = normalizeJustification(body.justification);
  const updated: AccessRequest = {
    ...record,
    status: decisionOutcome(body.decision),
    version: record.version + 1,
    decision: {
      outcome: decisionOutcome(body.decision),
      decidedBy: ctx.actor,
      decidedAt: at,
      ...(justification ? { justification } : {}),
    },
    history: [...record.history, { at, event: 'DECIDED', actor: ctx.actor }],
  };
  ctx.store.replace(updated);
  return updated;
}

/** Each item independently, in order. A duplicate id in one batch fails as ALREADY_DECIDED. */
export function bulkDecide(body: BulkDecisionBody, ctx: DecisionContext): BulkResult[] {
  return body.items.map(({ requestId, version }) => {
    try {
      decide(requestId, { decision: body.decision, justification: body.justification, version }, ctx);
      return { requestId, outcome: BULK_OUTCOME.SUCCESS };
    } catch (error) {
      if (!(error instanceof ApiFailure)) throw error;
      return { requestId, outcome: BULK_OUTCOME.FAILED, reason: error.code as BulkFailureReason };
    }
  });
}
