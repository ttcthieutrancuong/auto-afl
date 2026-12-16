import { HttpError } from './http-error';

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  timeoutMs?: number;
};
export async function httpRequest<T>(
  input: string | URL,
  options: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = options.timeoutMs
    ? setTimeout(() => controller.abort(), options.timeoutMs)
    : undefined;
  try {
    const response = await fetch(input, {
      ...options,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal ?? controller.signal,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    if (response.status === 204) return undefined as T;
    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
      ? await response.json()
      : await response.text();
    if (!response.ok)
      throw new HttpError(
        response.status,
        response.statusText || 'Request failed',
        payload,
      );
    return payload as T;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
