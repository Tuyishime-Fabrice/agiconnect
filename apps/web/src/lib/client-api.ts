'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Problem } from './types';

export class ProblemError extends Error {
  constructor(public problem: Problem) {
    super(problem.title);
  }
}

export function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

async function csrfToken(): Promise<string> {
  let t = readCookie('agi_csrf');
  if (!t) {
    await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    t = readCookie('agi_csrf');
  }
  return t ?? '';
}

/** Browser call to the API through the same-origin proxy. Throws ProblemError with field errors on failure. */
export async function call<T = unknown>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const h: Record<string, string> = { accept: 'application/json', ...headers };
  if (method !== 'GET') h['x-csrf-token'] = await csrfToken();
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    h['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: h, body: payload, credentials: 'same-origin' });
  } catch {
    throw new ProblemError({ status: 0, title: 'offline' });
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ProblemError({ status: res.status, title: data.title ?? 'error', ...data });
  return data as T;
}

/** Client-side GET with loading and error state, for staff screens and live views. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(!!path);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await call<T>('GET', path));
      setError(null);
    } catch (e) {
      setError(e instanceof ProblemError ? e.problem : { status: 0, title: 'error' });
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}

/** Form submit helper: busy flag, top-level message and per-field messages from RFC 7807 problems. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const run = useCallback(async <R,>(fn: () => Promise<R>): Promise<R | undefined> => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ProblemError) {
        const f: Record<string, string> = {};
        for (const x of e.problem.errors ?? []) f[x.field] = x.message;
        setFields(f);
        setError(e.problem.title === 'offline' ? null : e.problem.title);
        if (e.problem.title === 'offline') setError('__offline');
      } else setError('error');
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, fields, run, setError };
}

export function formValues(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  new FormData(form).forEach((v, k) => {
    if (typeof v === 'string') out[k] = v;
  });
  return out;
}
