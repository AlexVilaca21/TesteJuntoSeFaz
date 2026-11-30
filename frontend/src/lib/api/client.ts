import type { ApiErrorBody } from '@/types/auth';
import { API_URL } from '@/lib/api/config';

export { API_URL };

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.statusCode = body.statusCode;
    this.code = body.code;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: HeadersInit = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!response.ok) {
    const errorBody: ApiErrorBody = {
      statusCode: response.status,
      code:
        payload && typeof payload === 'object' && 'code' in payload
          ? String(payload.code)
          : 'ERROR',
      message:
        payload && typeof payload === 'object' && 'message' in payload
          ? String(payload.message)
          : 'Não foi possível concluir a solicitação.',
    };
    throw new ApiError(errorBody);
  }

  return payload as T;
}

type FormRequestOptions = {
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body: FormData;
  token?: string | null;
};

/** Multipart/form-data — não define Content-Type (boundary automático). */
export async function apiFormRequest<T>(
  path: string,
  options: FormRequestOptions,
): Promise<T> {
  const headers: HeadersInit = {
    Accept: 'application/json',
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'POST',
    headers,
    body: options.body,
  });

  const payload = (await response.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!response.ok) {
    const errorBody: ApiErrorBody = {
      statusCode: response.status,
      code:
        payload && typeof payload === 'object' && 'code' in payload
          ? String(payload.code)
          : 'ERROR',
      message:
        payload && typeof payload === 'object' && 'message' in payload
          ? String(payload.message)
          : 'Não foi possível concluir a solicitação.',
    };
    throw new ApiError(errorBody);
  }

  return payload as T;
}
