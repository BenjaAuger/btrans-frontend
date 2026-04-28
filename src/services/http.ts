import { env } from '../lib/env';

export class HttpError extends Error {
  public readonly status: number;
  public readonly body?: unknown;

  constructor(
    message: string,
    status: number,
    body?: unknown,
  ) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function parseJsonSafely(res: Response): Promise<unknown | undefined> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { token?: string },
): Promise<T> {
  const url = `${env.apiBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`;

  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  if (init?.token) headers.set('Authorization', `Bearer ${init.token}`);

  const res = await fetch(url, { ...init, headers });
  const body = await parseJsonSafely(res);

  if (!res.ok) {
    const message = typeof body === 'string'
      ? body
      : 'Request failed';
    throw new HttpError(message, res.status, body);
  }
  return body as T;
}

