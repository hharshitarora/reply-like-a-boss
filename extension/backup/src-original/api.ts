import type { ModeId } from './rewriteMock';
import { getIdToken } from './auth';

const API_URL = (import.meta as any).env?.VITE_REWRITE_API_URL as string | undefined;

export async function fetchRewrites(input: string, mode: ModeId, signal?: AbortSignal): Promise<[string, string]> {
  if (!API_URL) throw new Error('API not configured');

  // Assume caller already ensured sign-in via overlay gating.
  const token = await getIdToken();
  if (!token) throw new Error('Not authenticated');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  // Invite header intentionally omitted; server auto‑assigns.

  const res = await fetch(API_URL.replace(/\/$/, '') + '/api/rewrite', {
    method: 'POST',
    headers,
    body: JSON.stringify({ input, mode }),
    signal,
  });
  if (!res.ok) {
    // Simple error mapping
    const data = await res.json().catch(() => ({}));
    const code = (data as any).code;
    if (code === 'INVALID_INVITE' || code === 'INVITE_REQUIRED') {
      // No local retry UI yet (server now auto‑assigns). Could surface a toast.
    }
    throw new Error((data as any).error || 'Bad response');
  }
  const data = await res.json();
  if (!Array.isArray(data?.options) || data.options.length < 2) throw new Error('Invalid payload');
  return [String(data.options[0]), String(data.options[1])];
}


