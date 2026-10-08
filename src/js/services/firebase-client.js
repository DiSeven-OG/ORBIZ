// services/firebase-client.js
async function fb() {
  if (FB) return FB;
  if (/COLE_AQUI/.test(FIREBASE_CONFIG.apiKey)) throw { code: "config" };
  if (window.ORBIZ_RUNTIME.local && !["127.0.0.1", "localhost"].includes(location.hostname)) throw Error("Abra o Hosting Emulator local");
  const { A, Au, F, AC } = await import("./vendor/firebase.js");
  const app = A.initializeApp(FIREBASE_CONFIG), auth = Au.getAuth(app), db = F.getFirestore(app);
  let appCheck = null;
  if (window.ORBIZ_RUNTIME.local) {
    Au.connectAuthEmulator(auth, "http://127.0.0.1:9199", { disableWarnings: true });
    F.connectFirestoreEmulator(db, "127.0.0.1", 8180);
  } else if (window.ORBIZ_RUNTIME.appCheckSiteKey) {
    appCheck = AC.initializeAppCheck(app, { provider: new AC.ReCaptchaEnterpriseProvider(window.ORBIZ_RUNTIME.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
  }
  FB = { Au, F, AC, appCheck, auth, db };
  return FB;
}
