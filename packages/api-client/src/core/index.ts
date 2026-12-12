// Service-agnostic pieces. Each service adds a folder next to this one
// (types generated from that service's spec package + a thin typed facade).
export { ApiError, isAbortError, isApiError } from './ApiError';
export { call, toApiError } from './call';
export { createServiceClient } from './createServiceClient';
export type { ServiceClientOptions } from './createServiceClient';
export { headersMiddleware, unauthorizedMiddleware } from './middleware';
export type { Middleware } from './middleware';
