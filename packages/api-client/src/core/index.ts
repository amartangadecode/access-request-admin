// Service-agnostic pieces. Each service adds a folder next to this one
// (generated paths from @ara/contracts/<service> + a thin typed facade).
export { ApiError, isAbortError, isApiError } from './ApiError';
export { call, toApiError } from './call';
export { createServiceClient } from './createServiceClient';
export type { ServiceClientOptions } from './createServiceClient';
