import type { ModeId } from './rewriteMock';

const API_URL = (import.meta as any).env?.VITE_REWRITE_API_URL as string | undefined;

export async function fetchRewrites(input: string, mode: ModeId, signal?: AbortSignal): Promise<[string, string]> {
  if (!API_URL) throw new Error('API not configured');
  const res = await fetch(API_URL.replace(/\/$/, '') + '/api/rewrite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input, mode }),
    signal,
  });
  if (!res.ok) throw new Error('Bad response');
  const data = await res.json();
  if (!Array.isArray(data?.options) || data.options.length < 2) throw new Error('Invalid payload');
  return [String(data.options[0]), String(data.options[1])];
}


