'use server';
import { AUTH_COOKIE, SITTING_COOKIE } from '@/src/session/cookie';
import { cookies, headers } from 'next/headers';
import { isIP } from 'node:net';

/**
 * Where the API lives, as seen from THIS PROCESS.
 *
 * Every call in this file runs on the server — the module is 'use server' and
 * reads cookies() — so the address that matters is the one the Next server can
 * reach, not the one the browser can. Under Docker those differ: the browser
 * talks to the published http://localhost:3000, while inside the admin
 * container `localhost` is the admin container itself and the API is at
 * http://api:3000.
 *
 * It is read at runtime and is never NEXT_PUBLIC_: that prefix inlines the
 * value at BUILD time, so it could not describe a network the image is later
 * run on. Set it in the compose file's `environment:` block, or `.env` for
 * `npm run dev`.
 */
const API_BASE = process.env.API_URL || 'http://localhost:3000';
export type ApiResponse<T = unknown> = {
  success: boolean;
  message: string;
  data?: T;
  /** On a 409 that asks the caller to confirm: what confirming would replace. */
  overlaps?: unknown[];
};

/**
 * Which credential a call carries.
 *
 * `session` is the administrator's JWT and the default. `sitting` is the public
 * self-service form's token, which is signed with a different secret and
 * accepted by nothing else. `none` sends no Authorization header at all, for
 * the routes a household reaches before it has proved anything.
 *
 * Kept here rather than letting callers pass a raw token, so that cookie
 * handling stays in the one file that is allowed to do it.
 */
export type AuthMode = 'session' | 'sitting' | 'none';

const COOKIE_FOR: Record<Exclude<AuthMode, 'none'>, string> = {
  session: AUTH_COOKIE,
  sitting: SITTING_COOKIE,
};

/**
 * The browser's address as this server saw it. Every call here leaves from the panel's server, so
 * the API sees the panel's IP for every visitor; a public route the API rate-limits per client
 * (certificate verification) would otherwise throttle the whole world as one caller.
 *
 * Only the header named by CLIENT_IP_HEADER is read — one the panel's own reverse proxy SETS
 * (nginx `proxy_set_header X-Real-IP $remote_addr`, or Cloudflare's `cf-connecting-ip`). The
 * leftmost `x-forwarded-for` is never trusted: a visitor writes it themselves and could pick a
 * fresh "IP" per request to dodge the limit. Unset, or not a valid IP: nothing is forwarded and
 * the API's panel-wide limit applies.
 */
async function clientIp(): Promise<string | undefined> {
  const name = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (!name) return undefined;
  const value = (await headers()).get(name)?.trim();
  return value && isIP(value) ? value : undefined;
}

export interface RequestOptions {
  /** Send the visitor's IP on as `x-forwarded-for`. For public, per-client rate-limited routes. */
  forwardClientIp?: boolean;
}

async function request<TPayload, TResponse>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  data?: TPayload,
  tags?: string[],
  auth: AuthMode = 'session',
  options?: RequestOptions
): Promise<ApiResponse<TResponse>> {
  const cookieStore = await cookies();
  const token = auth === 'none' ? undefined : cookieStore.get(COOKIE_FOR[auth])?.value;

  const isFormData = data instanceof FormData;
  const reqHeaders: Record<string, string> = {};
  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;
  if (options?.forwardClientIp) {
    const ip = await clientIp();
    if (ip) reqHeaders['x-forwarded-for'] = ip;
  }
  if (!isFormData) reqHeaders['Content-Type'] = 'application/json';

  const url =
    method === 'GET' && data && !isFormData
      ? `${API_BASE}${endpoint}?${new URLSearchParams(data as Record<string, string>).toString()}`
      : `${API_BASE}${endpoint}`;

  try {
    const res = await fetch(url, {
      method,
      headers: reqHeaders,
      ...(data && method !== 'GET'
        ? { body: isFormData ? (data as FormData) : JSON.stringify(data) }
        : {}),
      ...(tags ? { next: { tags } } : { cache: 'no-store' }),
    });

    const raw = (await res.json()) as Record<string, unknown>;

    // The backend's ResponseTransformInterceptor wraps all success responses
    // as { response: <actual_data> }. Error responses from exception filters
    // are NOT wrapped and come as { statusCode, message, error, ... }.
    if ('response' in raw && raw.response !== null && typeof raw.response === 'object') {
      return raw.response as ApiResponse<TResponse>;
    }

    // Error response from exception filter: { statusCode, message, error, path, timestamp }
    // Map to ApiResponse so callers can use res.success / res.message uniformly.
    if ('statusCode' in raw) {
      return {
        success: false,
        message: typeof raw.message === 'string' ? raw.message : 'Request failed',
        ...(Array.isArray(raw.overlaps) ? { overlaps: raw.overlaps } : {}),
      } as ApiResponse<TResponse>;
    }

    return raw as ApiResponse<TResponse>;
  } catch (e: unknown) {
    // undici says only "fetch failed" when it cannot connect, which tells the
    // user nothing about which address failed — and the browser never sees this
    // request at all, so its network tab cannot tell them either.
    const detail = (e as Error).message || 'Network error';
    const unreachable = /fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timeout/i.test(detail);
    return {
      success: false,
      message: unreachable
        ? `Cannot reach the API at ${API_BASE} (${detail}). Check that it is running and that this address is correct from inside this process.`
        : detail,
    };
  }
}

export async function getRequest<P, R>(
  endpoint: string,
  params?: P,
  tags?: string[],
  auth?: AuthMode,
  options?: RequestOptions
): Promise<ApiResponse<R>> {
  return request<P, R>(endpoint, 'GET', params, tags, auth, options);
}

export async function postRequest<P, R>(
  endpoint: string,
  data?: P,
  auth?: AuthMode
): Promise<ApiResponse<R>> {
  return request<P, R>(endpoint, 'POST', data, undefined, auth);
}

export async function putRequest<P, R>(
  endpoint: string,
  data?: P
): Promise<ApiResponse<R>> {
  return request<P, R>(endpoint, 'PUT', data);
}

export async function patchRequest<P, R>(
  endpoint: string,
  data?: P
): Promise<ApiResponse<R>> {
  return request<P, R>(endpoint, 'PATCH', data);
}

export async function deleteRequest<R>(endpoint: string): Promise<ApiResponse<R>> {
  return request<undefined, R>(endpoint, 'DELETE');
}
