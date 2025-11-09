// Simple client-side usage tracking (session + daily) used for soft caps.
// NOTE: Real enforcement should live server-side; this is MVP UX feedback only.

export interface UsageSnapshot {
  session: number;
  day: number;
  sessionLimit: number;
  dayLimit: number;
  dayKey: string;
}

const SESSION_LIMIT = 5;
const DAY_LIMIT = 50;

function todayKey(): string {
  return `bd-day-${new Date().toISOString().slice(0,10)}`;
}

export function initUsageStorage(): void {
  if (!localStorage.getItem('bd-session-count')) localStorage.setItem('bd-session-count', '0');
  const key = todayKey();
  if (!localStorage.getItem(key)) localStorage.setItem(key, '0');
}

export function readUsage(): UsageSnapshot {
  const key = todayKey();
  return {
    session: Number(localStorage.getItem('bd-session-count') || '0'),
    day: Number(localStorage.getItem(key) || '0'),
    sessionLimit: SESSION_LIMIT,
    dayLimit: DAY_LIMIT,
    dayKey: key,
  };
}

export function incrementUsage(): UsageSnapshot {
  const snap = readUsage();
  if (snap.session < snap.sessionLimit) {
    localStorage.setItem('bd-session-count', String(snap.session + 1));
  }
  if (snap.day < snap.dayLimit) {
    localStorage.setItem(snap.dayKey, String(snap.day + 1));
  }
  return readUsage();
}

export function isAtOrOverLimit(): boolean {
  const u = readUsage();
  return u.session >= u.sessionLimit || u.day >= u.dayLimit;
}

export function remainingString(): string {
  const u = readUsage();
  const remainSession = Math.max(0, u.sessionLimit - u.session);
  const remainDay = Math.max(0, u.dayLimit - u.day);
  return `${remainSession} this session • ${remainDay} today left`;
}
