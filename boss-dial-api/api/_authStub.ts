// Temporary lightweight Firebase ID token verifier placeholder for Edge.
// Real implementation: move function to Node runtime and use firebase-admin verifyIdToken.
// Here we only parse the JWT header.payload for uid/email claims WITHOUT signature verification (NOT FOR PRODUCTION).

export interface AuthResult { uid: string; email?: string; };

export async function verifyIdTokenUnverified(idToken: string): Promise<AuthResult | null> {
  try {
    const parts = idToken.split('.');
    if (parts.length < 2) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const uid = payload.user_id || payload.sub || payload.uid;
    if (!uid) return null;
    return { uid, email: payload.email };
  } catch {
    return null;
  }
}
