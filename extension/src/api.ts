import type { ModeId } from './rewriteMock';
import { getIdToken, signInGoogle, auth } from './auth';

const API_URL = (import.meta as any).env?.VITE_REWRITE_API_URL as string | undefined;

export async function fetchRewrites(input: string, mode: ModeId, signal?: AbortSignal): Promise<[string, string]> {
  if (!API_URL) throw new Error('API not configured');

  // Ensure signed in
  let token = await getIdToken();
  if (!token) {
    try { await signInGoogle(); } catch { throw new Error('Sign-in cancelled'); }
    token = await getIdToken();
  }
  if (!token) throw new Error('No auth token');

  // Invite code prompt (cached in localStorage)
  let invite = localStorage.getItem('bd-invite-code') || '';
  if (!invite) {
    invite = prompt('Enter your invite code to activate Boss Dial:') || '';
    if (invite) localStorage.setItem('bd-invite-code', invite.trim());
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (invite) headers['x-invite-code'] = invite.trim();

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
      localStorage.removeItem('bd-invite-code');
    }
    throw new Error((data as any).error || 'Bad response');
  }
  const data = await res.json();
  if (!Array.isArray(data?.options) || data.options.length < 2) throw new Error('Invalid payload');
  return [String(data.options[0]), String(data.options[1])];
}


