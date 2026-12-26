// Mesure du délai de réception d'une partie dans ce navigateur (retour du
// 25/12 : les iPhone suivent en retard). Page d'essai, hors du jeu.
//
// Le même appareil écrit (requête REST, sans le SDK) et écoute (SDK, comme
// js/connexion.js) : une seule horloge, donc un délai juste. L'écriture se
// fait dans une partie à elle, sous un code tiré au hasard, effacée ensuite.
// ?emulateur=1 : émulateurs Firebase locaux (Firestore 8085, Auth 9099).

import { config } from './config.js';

const NOUVELLES = 10;
const PAUSE_MS = 1000;
const ATTENTE_MAX_MS = 15000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const params = new URLSearchParams(location.search);
const emulateur = params.has('emulateur');
const $ = (id) => document.getElementById(id);
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Façons de recevoir en direct ; la première est celle du jeu aujourd'hui.
const MODES = [
  { id: 'actuel', nom: 'Comme dans le jeu', reglages: null },
  { id: 'flux', nom: 'Flux direct', reglages: { experimentalAutoDetectLongPolling: false } },
  { id: 'interrogation', nom: 'Interrogation longue', reglages: { experimentalForceLongPolling: true } },
];

export function resume(delais) {
  const recus = delais.filter((d) => d !== null).sort((a, b) => a - b);
  return {
    mediane: recus.length ? recus[Math.floor((recus.length - 1) / 2)] : null,
    pire: recus.length ? recus[recus.length - 1] : null,
    perdus: delais.length - recus.length,
  };
}

const enMs = (v) => (v === null ? '–' : `${Math.round(v)} ms`);
function ligne(nom, { mediane, pire, perdus = 0 }, unite = enMs) {
  const tr = document.createElement('tr');
  for (const texte of [nom, unite(mediane), unite(pire) + (perdus ? ` (${perdus} pas reçue${perdus > 1 ? 's' : ''})` : '')]) {
    const td = document.createElement('td');
    td.textContent = texte;
    tr.append(td);
  }
  $('lignes').append(tr);
}

let modules = null;
async function charger() {
  const base = `https://www.gstatic.com/firebasejs/${config.versionFirebase}`;
  modules ??= await Promise.all(['app', 'auth', 'firestore'].map((m) => import(`${base}/firebase-${m}.js`)));
  return modules;
}

// Partie d'essai de la taille d'une fin de partie à 9 (72 réponses).
const REPONSES = Array.from({ length: 72 }, (_, i) => ({
  mapValue: { fields: {
    joueurId: { stringValue: `mesure-joueur-${i % 9}` }, niveau: { stringValue: 'championDeLaMaison' },
    propositionChoisie: { integerValue: '2' }, correcte: { booleanValue: true },
    points: { doubleValue: 20.5 }, tempsReponseMs: { integerValue: '5321' }, rallonge: { booleanValue: false },
  } },
}));

async function ouvrir(mode) {
  const [{ initializeApp }, { getAuth, signInAnonymously, connectAuthEmulator }, fs] = await charger();
  const app = initializeApp(config.firebase, `mesure-${mode.id}`);
  const auth = getAuth(app);
  if (emulateur) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const { user } = await signInAnonymously(auth);
  const db = mode.reglages ? fs.initializeFirestore(app, mode.reglages) : fs.getFirestore(app);
  if (emulateur) fs.connectFirestoreEmulator(db, '127.0.0.1', 8085);
  const code = Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join('');
  const racine = emulateur ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com';
  const adresse = `${racine}/v1/projects/${config.firebase.projectId}/databases/(default)/documents/parties/${code}`;
  const requete = async (method, corps, suite = '') => {
    const r = await fetch(adresse + suite, {
      method, headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
      body: corps && JSON.stringify(corps),
    });
    if (!r.ok) throw new Error(`Firestore ${method} ${r.status}`);
  };

  const attendus = new Map(); // numéro -> suite à donner à sa réception
  let numero = 0;
  let creee = false;
  let desabonner = () => {};

  const ecrire = async () => {
    // Création refusée si le code existe déjà : jamais la partie d'un autre.
    await requete('PATCH', { fields: {
      hote: { stringValue: user.uid }, mesure: { integerValue: String(numero) },
      expire: { timestampValue: new Date(Date.now() + 3600e3).toISOString() },
      reponses: { arrayValue: { values: REPONSES } },
    } }, creee ? '' : '?currentDocument.exists=false');
    creee = true;
  };

  return {
    async abonner() {
      await ecrire();
      await new Promise((ok, ko) => {
        desabonner = fs.onSnapshot(fs.doc(db, 'parties', code), (doc) => {
          const n = Number(doc.data()?.mesure);
          attendus.get(n)?.(performance.now());
          ok();
        }, ko);
      });
    },
    // Envoie une nouvelle ; rend { recu, ecrit } en ms depuis l'envoi.
    async nouvelle() {
      numero += 1;
      const n = numero;
      const arrivee = new Promise((ok) => { attendus.set(n, ok); });
      const debut = performance.now();
      await ecrire();
      const ecrit = performance.now() - debut;
      const recu = await Promise.race([arrivee, pause(ATTENTE_MAX_MS).then(() => null)]);
      attendus.delete(n);
      return { ecrit, recu: recu === null ? null : recu - debut };
    },
    async fermer() {
      desabonner();
      if (creee) await requete('DELETE').catch(console.warn);
    },
  };
}

// Images par seconde de la vraie page de jeu (démo), et plus long blocage.
async function fluidite(ms = 6000) {
  const cadre = document.createElement('iframe');
  cadre.title = 'Partie de démonstration';
  cadre.src = 'partie.html?demo=1&scene=question&qui=lea';
  $('cadre').append(cadre);
  await new Promise((r) => { cadre.onload = r; });
  cadre.scrollIntoView();
  await pause(1500);
  const f = cadre.contentWindow;
  const ecarts = [];
  await new Promise((fin) => {
    const debut = f.performance.now();
    let avant = null;
    const image = (t) => {
      if (avant !== null) ecarts.push(t - avant);
      avant = t;
      if (f.performance.now() - debut < ms) f.requestAnimationFrame(image); else fin();
    };
    f.requestAnimationFrame(image);
  });
  cadre.remove();
  return resume(ecarts);
}

async function mesurer() {
  $('lancer').disabled = true;
  $('veille').disabled = true;
  $('lignes').replaceChildren();
  const bilan = {};
  try {
    const ecritures = [];
    for (const mode of MODES) {
      $('etat').textContent = `Mesure en cours : ${mode.nom.toLowerCase()}…`;
      const lien = await ouvrir(mode);
      const recus = [];
      try {
        await lien.abonner();
        for (let i = 0; i < NOUVELLES; i++) {
          await pause(PAUSE_MS);
          const { recu, ecrit } = await lien.nouvelle();
          recus.push(recu);
          ecritures.push(ecrit);
        }
      } finally { await lien.fermer(); }
      bilan[mode.id] = resume(recus);
      ligne(mode.nom, bilan[mode.id]);
    }
    bilan.ecriture = resume(ecritures);
    ligne('Envoi seul (réseau)', bilan.ecriture);
    $('etat').textContent = 'Mesure en cours : fluidité de la page…';
    bilan.image = await fluidite();
    ligne('Temps entre deux images', bilan.image);
    $('etat').textContent = 'Terminé : fais une capture d\'écran, puis lance le test de mise en veille.';
    $('veille').disabled = false;
  } catch (erreur) {
    console.warn(erreur);
    bilan.erreur = String(erreur);
    $('etat').textContent = `Mesure impossible (${erreur.message}). Vérifie Internet et recharge la page.`;
  }
  window.bilanMesure = bilan;
  scrollTo(0, 0);
}

// Écran éteint puis rallumé : combien de temps pour recevoir à nouveau ?
async function testerVeille() {
  $('veille').disabled = true;
  try {
    const lien = await ouvrir({ ...MODES[0], id: 'veille' });
    try {
      await lien.abonner();
      await lien.nouvelle();
      $('etat').textContent = 'Verrouille le téléphone maintenant, attends 1 minute, puis reviens ici.';
      const absence = await new Promise((ok) => {
        let parti = null;
        const suivre = () => {
          if (document.visibilityState === 'hidden') parti = Date.now();
          else if (parti !== null) {
            document.removeEventListener('visibilitychange', suivre);
            ok(Date.now() - parti);
          }
        };
        document.addEventListener('visibilitychange', suivre);
      });
      $('etat').textContent = 'De retour : on attend la prochaine nouvelle…';
      const { recu } = await lien.nouvelle();
      ligne(`Retour après ${Math.round(absence / 1000)} s de veille`, resume([recu]));
      window.bilanVeille = { absence, recu };
      $('etat').textContent = 'Terminé : fais une capture d\'écran.';
    } finally { await lien.fermer(); }
  } catch (erreur) {
    console.warn(erreur);
    $('etat').textContent = `Test impossible (${erreur.message}). Recharge la page pour recommencer.`;
  }
}

$('appareil').textContent = navigator.userAgent;
$('lancer').addEventListener('click', mesurer);
$('veille').addEventListener('click', testerVeille);
if (params.has('auto')) mesurer();
