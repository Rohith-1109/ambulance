import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

export const VAPID_KEY = "YOUR_WEB_PUSH_VAPID_KEY";

export const isFirebaseConfigured =
  !firebaseConfig.apiKey.startsWith("YOUR_") &&
  !firebaseConfig.databaseURL.includes("YOUR_PROJECT_ID");

let app: FirebaseApp | null = null;
let database: Database | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  database = getDatabase(app);
}

export async function registerAndGetFcmToken(): Promise<string | null> {
  if (!app || !isFirebaseConfigured) return null;
  if (typeof window === "undefined" || !("Notification" in window)) return null;

  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  if (Notification.permission !== "granted") {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return null;
  }

  try {
    const swRegistration = await navigator.serviceWorker.register("./firebase-messaging-sw.js");
    const messaging: Messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY.startsWith("YOUR_") ? undefined : VAPID_KEY,
      serviceWorkerRegistration: swRegistration,
    });
    return token || null;
  } catch {
    return null;
  }
}

export { app, database };
