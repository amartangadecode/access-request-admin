import {
  ERROR_CODES,
  type AccessRequest,
  type BulkDecisionBody,
  type BulkDecisionResponse,
  type DecisionBody,
  type ErrorCode,
  type ListRequestsQuery,
  type RequestPage,
  type paths,
} from './types';
import { ApiError } from '../core/ApiError';
import { call } from '../core/call';
import { createServiceClient, type ServiceClientOptions } from '../core/createServiceClient';

export type AccessRequestsError = ApiError<ErrorCode>;

export interface CallOptions {
  signal?: AbortSignal;
}

export interface AccessRequestsClient {
  listRequests(query?: ListRequestsQuery, options?: CallOptions): Promise<RequestPage>;
  getRequest(requestId: string, options?: CallOptions): Promise<AccessRequest>;
  decide(requestId: string, body: DecisionBody, options?: CallOptions): Promise<AccessRequest>;
  bulkDecide(body: BulkDecisionBody, options?: CallOptions): Promise<BulkDecisionResponse>;
}

/**
 * Typed facade over the Access Requests service. Each method resolves with
 * the response body or rejects with an AccessRequestsError (or an AbortError).
 */
export function createAccessRequestsClient(options: ServiceClientOptions): AccessRequestsClient {
  const http = createServiceClient<paths>(options);

  return {
    listRequests: (query = {}, { signal } = {}) => call(http.GET('/requests', { params: { query }, signal }), ERROR_CODES),

    getRequest: (requestId, { signal } = {}) =>
      call(http.GET('/requests/{requestId}', { params: { path: { requestId } }, signal }), ERROR_CODES),

    // Who decides (X-Actor) is added by the app's middleware, like any identity header.
    decide: (requestId, body, { signal } = {}) =>
      call(http.POST('/requests/{requestId}/decision', { params: { path: { requestId } }, body, signal }), ERROR_CODES),

    bulkDecide: (body, { signal } = {}) => call(http.POST('/requests/bulk-decision', { body, signal }), ERROR_CODES),
  };
}

export const isAccessRequestsError = (error: unknown): error is AccessRequestsError => error instanceof ApiError;
