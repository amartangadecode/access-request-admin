import { ApiError, isAbortError } from './ApiError';

interface FetchResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/**
 * Unwraps an openapi-fetch call into data-or-throw: the data on 2xx, an
 * ApiError otherwise. `codes` are the service's error codes (from its spec);
 * a body carrying one of them maps to that code.
 */
export async function call<T, Code extends string>(request: Promise<FetchResult<T>>, codes: readonly Code[]): Promise<T> {
  let result: FetchResult<T>;
  try {
    result = await request;
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError<Code>('NETWORK', 'The service could not be reached.', undefined, { cause: error });
  }
  if (result.response.ok) return result.data as T;
  throw toApiError(result.response.status, result.error, codes);
}

/** Maps an error response body (`{ error, message }` by convention) to an ApiError. */
export function toApiError<Code extends string>(status: number, body: unknown, codes: readonly Code[]): ApiError<Code> {
  if (typeof body === 'object' && body !== null) {
    const { error, message } = body as { error?: unknown; message?: unknown };
    if (codes.includes(error as Code)) {
      return new ApiError<Code>(error as Code, typeof message === 'string' ? message : String(error), status);
    }
  }
  return new ApiError<Code>('UNKNOWN', `Unexpected response (HTTP ${status}).`, status, { cause: body });
}
