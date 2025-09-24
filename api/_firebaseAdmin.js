import admin from 'firebase-admin';
// Initialize Firebase Admin singleton using service account json from env FIREBASE_SERVICE_ACCOUNT
// FIREBASE_SERVICE_ACCOUNT should be a JSON string containing project_id, client_email, private_key
export function getAdminApp() {
    if (admin.apps.length)
        return admin.apps[0];
    const svc = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!svc)
        throw new Error('Missing FIREBASE_SERVICE_ACCOUNT env');
    const parsed = JSON.parse(svc);
    admin.initializeApp({
        credential: admin.credential.cert(parsed),
    });
    return admin.apps[0];
}
export function getAuth() { return getAdminApp().auth(); }
export function getDb() { return getAdminApp().firestore(); }
