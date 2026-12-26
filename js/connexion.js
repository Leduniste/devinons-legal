// Connexion à Firebase depuis la page web : connexion anonyme (ni compte,
// ni e-mail), puis lecture de parties/{code} et dépôt des gestes dans
// parties/{code}/commandes, exactement comme un téléphone invité
// (lib/data/partage/partage_partie.dart, suivre et envoyer).
//
// Le SDK Firebase JS modulaire est chargé à la demande depuis le CDN de
// Google : seulement Firebase App, Auth et Firestore (~185 Ko compressés).

import { config, configuree } from './config.js';
import { surveillerLien } from './lien.js';

export const VERSION_PAGE = 'web-1';

export async function ouvrirConnexion() {
  if (!configuree) throw new Error('config');
  const base = `https://www.gstatic.com/firebasejs/${config.versionFirebase}`;
  const [{ initializeApp }, { getAuth, signInAnonymously }, fs] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`),
  ]);
  const app = initializeApp(config.firebase);

  // App Check (reCAPTCHA Enterprise) : prêt, activé dès qu'une clé est réglée.
  if (config.recaptchaEnterprise) {
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import(`${base}/firebase-app-check.js`);
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(config.recaptchaEnterprise),
      isTokenAutoRefreshEnabled: true,
    });
  }

  const auth = getAuth(app);
  const { user } = await signInAnonymously(auth);
  const db = fs.getFirestore(app);

  let gestesEnRoute = 0;
  const envoyer = async (code, commande) => {
    gestesEnRoute++;
    try {
      return await fs.addDoc(fs.collection(db, 'parties', code, 'commandes'), {
        ...commande,
        uid: user.uid,
        date: fs.serverTimestamp(),
      });
    } finally { gestesEnRoute--; }
  };

  // Heure de la dernière nouvelle au serveur (champ « maj », posé à chaque
  // envoi du téléphone qui mène), lue sans passer par le lien en direct.
  async function heureServeur(code) {
    const adresse = `https://firestore.googleapis.com/v1/projects/${config.firebase.projectId}/databases/(default)/documents/parties/${code}?mask.fieldPaths=maj`;
    const arret = new AbortController();
    const limite = setTimeout(() => arret.abort(), 5000);
    try {
      const r = await fetch(adresse, { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store', signal: arret.signal });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Firestore ${r.status}`);
      return Date.parse((await r.json()).fields?.maj?.timestampValue) || 0;
    } finally { clearTimeout(limite); }
  }

  // Coupe et rouvre le lien en direct : la partie revient à jour aussitôt.
  async function reconnecter() {
    await Promise.race([fs.disableNetwork(db), new Promise((ok) => { setTimeout(ok, 3000); })]);
    await fs.enableNetwork(db);
  }

  return {
    uid: user.uid,

    // surEtat(données ou null quand la partie n'existe pas ou plus).
    suivre(code, surEtat, surErreur) {
      let recue = 0;
      const desabonner = fs.onSnapshot(fs.doc(db, 'parties', code), (doc) => {
        // Hors ligne, « absente » veut seulement dire « pas encore lue ».
        if (!doc.exists() && doc.metadata.fromCache) return;
        recue = doc.data()?.maj?.toMillis?.() ?? recue;
        surEtat(doc.exists() ? doc.data() : null);
      }, surErreur);
      const relacher = surveillerLien({
        heureServeur: () => heureServeur(code), heureRecue: () => recue, occupe: () => gestesEnRoute > 0, reconnecter,
      });
      return () => { relacher(); desabonner(); };
    },

    // Geste pour le téléphone qui mène ; les erreurs réseau sont rendues
    // à l'appelant (la page affiche « connexion perdue »).
    envoyer,
  };
}
