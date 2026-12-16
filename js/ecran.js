// Mode télé : la partie en grand, lisible à 3 mètres, sans rien toucher.
// Sur le navigateur d'une télé, un ordinateur branché, ou un téléphone
// dont on recopie l'écran. La page ne fait que lire parties/{code} : elle
// n'envoie aucun geste. Elle joue aussi les sons de la partie (questions,
// réponses, chrono, victoire…) sur la télé, les téléphones restant les
// manettes.

import { config, configuree } from './config.js';
import { LETTRES, codeDepuis, dureeAffichee, ecouleA, formatPoints, libellePoints, lirePartie, texteSur, verdict, CARTES_PIMENTE, PHASES_PIMENTE, resumeEvenements, sonsAJouer } from './etat.js';
import { AIDE_TELE, AIDE_TELE_CONNAIT, avatar, garderEcranAllume, h, lignesClassement, logo, podium } from './dessin.js';
import { CATEGORIES, avanceeSecrets, estConnait, lireConnait, restants, resumeConnait, sonsConnait, voteSurJoueurs } from './connait.js';

const params = new URLSearchParams(location.search);
const demo = params.has('demo');
const statique = params.has('statique'); // sans animation (captures d'écran)
const app = document.getElementById('app');

let code = null;
let vue = null;
let recuA = 0;
let qr = null;
let connait = null; // partie On se connaît

// ---------- Son de la télé -------------------------------------------------
// Les navigateurs bloquent le son tant que personne n'a touché la page. Sur
// une télé, on arrive presque toujours par le lien avec le code (QR code) :
// l'ancien bouton, montré seulement sur l'écran de saisie du code, n'était
// donc jamais visible, et la partie restait muette (correctif du 16/12).
// Désormais le son est actif par défaut : dès l'ouverture, la page essaie
// de le lancer seule (Chrome sur un ordinateur où le site a déjà joué du son,
// beaucoup de navigateurs de télé, Firefox réglé pour l'autoriser…). Si le
// navigateur refuse, et seulement alors, un bouton « Activer le son » flotte
// en bas à droite sur tous les écrans, et n'importe quel geste l'active
// (clic, toucher, touche de la télécommande ou du clavier).
// Le son passe par Web Audio : une fois le contexte débloqué pendant le
// geste, tous les sons suivants (même déclenchés par la partie) sont joués,
// y compris sur Safari et les navigateurs de télé.
const SONS = {
  juste: 'sons/juste.wav',
  faux: 'sons/faux.wav',
  tic: 'sons/tic.wav',
  roulette: 'sons/roulette.wav',
  suspense: 'sons/suspense.wav',
  tempsEcoule: 'sons/temps_ecoule.wav',
  victoire: 'sons/victoire.wav',
  confettis: 'sons/confettis.wav',
  appui: 'sons/appui.wav',
  boing: 'sons/boing.wav',
  pop: 'sons/pop.wav',
  elu: 'sons/elu.wav',
  papier: 'sons/papier.wav',
};

const ContexteAudio = window.AudioContext || window.webkitAudioContext;
let contexte = null; // Web Audio (si le navigateur le connaît)
const tampons = {}; // nom -> AudioBuffer décodé
const lecteurs = {}; // repli sans Web Audio : nom -> <audio>
let audioActif = false;

function decoder(donnees) {
  // Ancien Safari : decodeAudioData à rappels, sans promesse.
  return new Promise((ok, ko) => {
    const p = contexte.decodeAudioData(donnees, ok, ko);
    if (p && p.then) p.then(ok, ko);
  });
}

async function chargerTampon(nom, chemin) {
  try {
    const reponse = await fetch(chemin);
    tampons[nom] = await decoder(await reponse.arrayBuffer());
  } catch (erreur) {
    console.warn('son', nom, erreur);
  }
}

// Appelé pendant un geste : c'est le seul moment où le navigateur accepte.
function activerAudio() {
  if (ContexteAudio) {
    if (!contexte) {
      contexte = new ContexteAudio();
      for (const nom in SONS) chargerTampon(nom, SONS[nom]);
    }
    // Un son muet joué dans le geste débloque iOS / Safari.
    const vide = contexte.createBuffer(1, 1, 22050);
    const source = contexte.createBufferSource();
    source.buffer = vide;
    source.connect(contexte.destination);
    source.start(0);
    const reprise = contexte.state === 'running' ? Promise.resolve() : contexte.resume();
    Promise.resolve(reprise).then(() => {
      if (contexte.state === 'running') sonActive();
    }).catch(() => { /* le prochain geste réessaiera */ });
  } else if (!audioActif) {
    for (const nom in SONS) {
      const audio = new Audio(SONS[nom]);
      audio.preload = 'auto';
      lecteurs[nom] = audio;
    }
    // Lancer puis couper un son pendant le geste débloque l'élément.
    const essai = lecteurs.appui;
    essai.muted = true;
    essai.play().then(() => { essai.pause(); essai.muted = false; sonActive(); })
      .catch(() => { essai.muted = false; });
  }
}

function sonActive(confirmer = true) {
  if (audioActif) return;
  audioActif = true;
  majBoutonSon();
  if (!confirmer) return;
  // Petit « clic » de confirmation : on entend tout de suite que ça marche.
  const essai = () => jouerSon('appui');
  if (tampons.appui || !contexte) essai();
  else setTimeout(essai, 400);
}

function jouerSon(nom) {
  if (!audioActif) return;
  if (contexte) {
    if (contexte.state !== 'running') {
      // Mis en veille (onglet caché, télé en veille…) : on retente, sinon
      // le bouton revient.
      contexte.resume().catch(() => {});
      if (contexte.state !== 'running') { audioActif = false; majBoutonSon(); return; }
    }
    const tampon = tampons[nom];
    if (!tampon) return;
    const source = contexte.createBufferSource();
    source.buffer = tampon;
    source.connect(contexte.destination);
    source.start(0);
    return;
  }
  const audio = lecteurs[nom];
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => { audioActif = false; majBoutonSon(); });
}

// Joue une liste de { nom, delai }. Le son ne se joue qu'au changement : ce
// sont etat.js et connait.js qui décident (sonsAJouer, sonsConnait). Une
// nouvelle série annule les sons différés de la précédente.
let sonsEnAttente = [];
function jouerSons(liste) {
  if (!liste.length) return;
  sonsEnAttente.forEach(clearTimeout);
  sonsEnAttente = liste.map(({ nom, delai }) => setTimeout(() => jouerSon(nom), delai));
}
let resumeQuiz = null;
let resumeConnaitPrecedent = null;

// Le bouton vit hors de #app (que chaque rendu remplace) : il reste visible
// sur tous les écrans tant que le son n'est pas actif.
const boutonSon = document.createElement('button');
boutonSon.id = 'tele-son-activer';
boutonSon.type = 'button';
boutonSon.className = 'bouton jaune tele-son';
boutonSon.textContent = '🔊 Activer le son';
boutonSon.addEventListener('click', activerAudio);
function majBoutonSon() {
  if (audioActif) boutonSon.remove();
  else if (!boutonSon.isConnected && !statique) document.body.append(boutonSon);
}
// Son par défaut : essai sans geste à l'ouverture. Le bouton n'apparaît que
// si le navigateur bloque encore le son au bout d'un court instant.
function essaiSansGeste() {
  if (!ContexteAudio || statique) { majBoutonSon(); return; }
  try {
    contexte = new ContexteAudio();
  } catch (erreur) {
    majBoutonSon();
    return;
  }
  for (const nom in SONS) chargerTampon(nom, SONS[nom]);
  const verifier = () => {
    if (contexte.state === 'running') sonActive(false);
    else majBoutonSon();
  };
  // Si le son se débloque plus tard (geste ailleurs, réglage), on le prend.
  contexte.addEventListener?.('statechange', () => { if (contexte.state === 'running') sonActive(false); });
  if (contexte.state === 'running') return verifier();
  // Chrome laisse resume() en attente sans jamais répondre quand il bloque :
  // on regarde l'état au bout d'un instant, sans attendre la promesse.
  try { contexte.resume().catch(() => {}); } catch (erreur) { /* ancien navigateur */ }
  setTimeout(verifier, 300);
}
essaiSansGeste();

// N'importe quel geste active aussi le son (télécommande : flèches, OK…).
for (const type of ['pointerdown', 'touchend', 'keydown', 'click']) {
  document.addEventListener(type, () => { if (!audioActif) activerAudio(); }, { capture: true, passive: true });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && contexte && audioActif) contexte.resume().catch(() => {});
});

// ---------- Affichage -------------------------------------

const afficher = (...noeuds) => {
  app.replaceChildren(...noeuds.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
  ajuster();
};

// Tout doit tenir dans la fenêtre, même avec la plus longue question et les
// plus longues réponses : on réduit la scène (variable CSS --reduction,
// lue par ecran.css) jusqu'à ce que plus rien ne dépasse. Le bandeau et
// l'aide gardent leur taille.
function depasse(zone) {
  const z = zone.getBoundingClientRect();
  const t = 1.5; // tolérance d'arrondi
  if (zone.scrollWidth > zone.clientWidth + t || zone.scrollHeight > zone.clientHeight + t) return true;
  for (const el of zone.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    if (r.left < z.left - t || r.right > z.right + t || r.top < z.top - t || r.bottom > z.bottom + t) return true;
  }
  return false;
}

function ajuster() {
  const zone = app.querySelector('.tele-scene') || app.querySelector(':scope > .tele-centre');
  if (!zone) return;
  const pile = document.body;
  let reduction = 1;
  pile.style.setProperty('--reduction', reduction);
  // On mesure la scène à sa place finale : sans les décalages des animations.
  const etait = zone.classList.contains('sans-anim');
  zone.classList.add('sans-anim');
  while (depasse(zone) && reduction > 0.3) {
    reduction = Math.round((reduction - 0.04) * 100) / 100;
    pile.style.setProperty('--reduction', reduction);
  }
  if (!etait) requestAnimationFrame(() => zone.classList.remove('sans-anim'));
}
window.addEventListener('resize', ajuster);
document.fonts?.ready.then(ajuster);

function ecranCode(erreur) {
  const champ = h('input', {
    class: 'champ-code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
    maxlength: '6', placeholder: 'ABC234', 'aria-label': 'Code de la partie',
  });
  afficher(h('div', { class: 'tele-centre' },
    logo(),
    h('h1', null, '📺 Écran de suivi'),
    h('p', null, 'Ici, la partie s\'affiche en grand, juste pour regarder. Pour jouer, chacun scanne le QR code avec son téléphone.'),
    h('p', null, 'Tape le code de la partie : sur le téléphone qui la mène, bouton QR code, puis « Suivre sur la télé ».'),
    h('form', {
      class: 'tele-formulaire',
      onsubmit: (e) => {
        e.preventDefault();
        const lu = codeDepuis(champ.value);
        if (lu) suivre(lu);
      },
    }, champ, h('button', { class: 'bouton jaune', type: 'submit' }, 'Afficher')),
    erreur ? h('p', { class: 'erreur' }, erreur) : null));
  champ.focus();
}

function ecranMessage(titre, texte) {
  afficher(h('div', { class: 'tele-centre' }, logo(), h('h1', null, titre), texte ? h('p', null, texte) : null));
}

async function suivre(lu) {
  code = lu;
  ecranMessage('Connexion…', `Partie ${code}`);
  let connexion;
  try {
    connexion = demo
      ? (await import('./demo.js')).connexionDemo({ scene: params.get('scene'), jeu: params.get('demo') })
      : await (await import('./connexion.js')).ouvrirConnexion();
  } catch (erreur) {
    console.warn(erreur);
    return ecranMessage(configuree ? 'Connexion impossible' : 'Page pas encore prête',
      configuree ? 'Vérifie la connexion Internet, puis recharge la page.' : 'Configuration Firebase à remplir (js/config.js), ou ajoute ?demo=1 pour essayer.');
  }
  history.replaceState(null, '', `${location.pathname}?code=${code}${demo ? `&demo=${params.get('demo') || 1}` : ''}${params.get('scene') ? '&scene=' + params.get('scene') : ''}`);
  garderEcranAllume();
  chargerQr();
  let premier = true;
  connexion.suivre(code, (etat) => {
    if (!etat) {
      if (premier) return ecranCode('Aucune partie en cours avec ce code.');
      if ((vue || connait)?.etape === 'terminee') return; // le podium reste affiché
      return ecranMessage('Partie arrêtée', 'La partie a été arrêtée sur le téléphone qui la menait.');
    }
    premier = false;
    if (estConnait(etat)) {
      const lue = lireConnait(etat);
      if (!lue) return;
      if (lue.tropRecent) return ecranMessage('Page à mettre à jour', 'Recharge la page pour afficher cette partie.');
      const resume = resumeConnait(lue);
      jouerSons(sonsConnait(resumeConnaitPrecedent, resume));
      resumeConnaitPrecedent = resume;
      connait = lue;
      return rendre();
    }
    const nouvelle = lirePartie(etat);
    if (!nouvelle) return;
    if (nouvelle.tropRecent) return ecranMessage('Page à mettre à jour', 'Recharge la page pour afficher cette partie.');
    const resume = resumeEvenements(nouvelle);
    jouerSons(sonsAJouer(resumeQuiz, resume));
    resumeQuiz = resume;
    vue = nouvelle;
    recuA = performance.now();
    rendre();
  }, (erreur) => {
    console.warn(erreur);
    ecranMessage('Connexion perdue', 'Recharge la page pour revenir dans la partie.');
  });
}

// QR code pour rejoindre la partie depuis un téléphone (bibliothèque
// qrcode-generator, chargée seulement ici).
function chargerQr() {
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  script.onload = () => {
    try {
      const q = window.qrcode(0, 'M');
      q.addData(`${config.pageJoueur}?code=${code}`);
      q.make();
      qr = q.createDataURL(8, 2);
      rendre();
    } catch (_) { /* sans QR code, le code suffit */ }
  };
  document.head.append(script);
}

function blocRejoindre() {
  return h('div', { class: 'tele-rejoindre' },
    qr ? h('img', { src: qr, alt: '' }) : null,
    h('div', null,
      h('div', { class: 'tele-suivi' }, '📺 Écran de suivi'),
      h('div', { class: 'petit' }, 'Pour jouer, scanne avec un téléphone'),
      h('div', { class: 'tele-code' }, code)));
}

function bandeau() {
  const enJeu = vue.etape !== 'terminee' && vue.etape !== 'miParcours';
  return h('header', { class: 'tele-bandeau' },
    logo(),
    enJeu ? h('div', { class: 'tele-compteur' }, `Question ${vue.numeroQuestion} / ${vue.questionsParJoueur}`) : h('div'),
    blocRejoindre());
}

function rendre() {
  if (connait) return rendreConnait();
  if (!vue) return;
  const contenu = {
    choixNiveau: ecranTour,
    question: ecranQuestion,
    tempsEcoule: ecranQuestion,
    correction: ecranQuestion,
    miParcours: ecranMiParcours,
    terminee: ecranFin,
  }[vue.etape];
  if (!contenu) return;
  const pim = vue.pimente && vue.etape !== 'terminee' && vue.etape !== 'miParcours';
  afficher(bandeau(), h('section', { class: `tele-scene tele-${vue.etape}${pim ? ' tele-pim' : ''}` },
    pim ? barrePimente() : null, contenu(), pim ? bandePimente() : null),
  vue.etape !== 'terminee' ? h('footer', { class: 'tele-aide' }, AIDE_TELE) : null);
}

function ecranTour() {
  const j = vue.joueurCourant;
  return [
    h('div', { class: 'tele-tour' },
      h('p', null, 'Au tour de'),
      avatar(j, true),
      h('h1', null, j.nom),
      h('p', null, libellePoints(vue.scorePour(j.id))),
      // Le joueur choisit son niveau sur son téléphone. Pas de dé ici (16/12) :
      // la télé ne sait pas quand il roule (seul le niveau surprise choisi
      // arrive, avec la question : voir le badge SURPRISE).
      h('div', { class: 'tele-de-roule' },
        h('span', null, 'Choisit son niveau…'))),
    vue.joueurs.length > 1 && !vue.pimente ? h('div', { class: 'tele-cote' }, lignesClassement(vue.classement)) : null,
  ];
}

function ecranQuestion() {
  const q = vue.question;
  if (!q) return [];
  const j = vue.joueurCourant;
  const correction = vue.etape === 'correction';
  const reponse = correction ? vue.derniereReponse : null;
  const decision = vue.etape === 'tempsEcoule';
  const couleur = decision ? 'var(--faux)' : vue.niveau ? vue.niveau.couleur : 'var(--bleu)';
  const chrono = h('div', { class: 'chrono', 'data-chrono': correction || vue.appel ? 'pause' : '' },
    h('div', { class: 'piste' }, h('div', { class: 'reste', style: { background: couleur } })),
    h('span', { class: 'secondes' }));
  majChrono(chrono);
  return [
    h('div', { class: 'tele-joueur' },
      avatar(j),
      h('span', { class: 'nom' }, j.nom),
      vue.niveau ? h('span', { class: 'tele-niveau', style: { background: vue.niveau.couleur, color: texteSur(vue.niveau.couleur) } }, vue.niveau.libelle) : null,
      vue.surprise ? h('span', { class: 'tele-niveau surprise', style: { background: 'var(--jaune)', color: 'var(--encre)' } }, h('span', { style: { marginRight: 'calc(0.6 * var(--u))', display: 'inline-block', animation: 'tele-rotation 0.4s linear 4' } }, '🎲'), 'SURPRISE') : null,
      vue.rallonge ? h('span', { class: 'tele-niveau', style: { background: 'var(--jaune)' } }, 'Temps bonus') : null),
    chrono,
    vue.appel ? h('div', { class: 'carte jaune droite tele-appel' }, '📞 Appel à la famille : chrono arrêté !') : null,
    decision
      ? h('div', { class: 'tele-decision' }, h('h1', null, 'Temps écoulé !'), h('p', { class: 'points-attente' }, `${j.nom} se décide : du temps bonus, ou pas`))
      : [
        h('div', { class: 'carte tele-enonce' }, q.enonce),
        h('div', { class: 'tele-propositions' }, q.propositions.map((texte, i) => {
          let etat = '';
          if (reponse) etat = i === q.bonne ? ' juste' : i === reponse.proposition ? ' faux' : ' estompe';
          else if (vue.retirees.includes(i)) etat = ' estompe';
          return h('div', { class: `proposition${etat}` }, h('span', { class: 'lettre' }, LETTRES[i]), h('span', null, texte));
        })),
      ],
    reponse ? h('div', { class: 'tele-verdict' },
      h('div', { class: `verdict ${reponse.correcte ? 'juste' : 'faux'}` }, `${j.nom} : ${verdict(reponse)}`),
      vue.taquinerie ? h('div', { class: 'bulle' }, vue.taquinerie) : null) : null,
  ];
}

function majChrono(el) {
  const duree = dureeAffichee(vue) || 1;
  const fige = el.dataset.chrono === 'pause' && vue.etape === 'correction';
  const ecoule = fige ? Math.min(duree, vue.derniereReponse?.tempsMs ?? duree) : ecouleA(vue, recuA, performance.now());
  const reste = Math.max(0, duree - ecoule);
  el.querySelector('.reste').style.transform = `scaleX(${reste / duree})`;
  el.querySelector('.secondes').textContent = `${Math.ceil(reste / 1000)} s`;
}

function boucle() {
  for (const el of app.querySelectorAll('[data-chrono=""]')) majChrono(el);
  requestAnimationFrame(boucle);
}

function ecranMiParcours() {
  const faites = vue.numeroQuestion - 1;
  return [
    h('div', { class: 'tele-centre' },
      h('h1', null, 'Mi-parcours !'),
      h('p', null, `${faites} question${faites > 1 ? 's' : ''} chacun, encore ${vue.questionsParJoueur - faites} à jouer`),
      lignesClassement(vue.classement)),
  ];
}

function ecranFin() {
  const premiers = vue.classement.filter((l) => l.rang === 1).map((l) => l.joueur.nom);
  return [
    h('div', { class: 'tele-centre' },
      h('h1', null, vue.joueurs.length > 1 ? `Bravo ${premiers.join(' et ')} !` : 'Partie terminée !'),
      podium(vue.classement, { grand: true }),
      vue.classement.length > 3 ? lignesClassement(vue.classement.slice(3)) : null),
  ];
}

// ---------- Mode Pimenté sur la télé ---------------------------------------
// Format : EtatPimente.toJson(), lu par lirePartie (vue.pim*). La scène du
// quiz reste celle du Tour à tour ; on ajoute la barre (phase, carte jouée,
// cible, effets) et la bande des joueurs (points, bouclier, cartes en main).

const COULEURS_PHASE = {
  defausse: 'var(--faux)', jeuCarte: 'var(--bleu)', choixNiveau: 'var(--vert)', question: 'var(--rose)',
  secondEssai: 'var(--rose)', rebond: '#FF6C2F', resolu: 'var(--encre)', terminee: 'var(--vert)',
};

const joueurPar = (id) => vue.joueurs.find((j) => j.id === id) || { id, nom: '?', couleur: 0 };

function barrePimente() {
  const te = vue.pimTourEnCours;
  const phase = PHASES_PIMENTE[vue.pimPhase];
  const effets = [
    ...vue.pimParasites.map((p) => `🦟 ${joueurPar(p.lanceur).nom} → ${joueurPar(p.cible).nom}`),
    ...vue.pimParis.map((p) => `📣 ${joueurPar(p.lanceur).nom} soutient ${joueurPar(p.cible).nom}`),
  ];
  return h('div', { class: 'tele-pim-barre' },
    phase ? h('span', { class: 'tele-pim-puce phase', style: { background: COULEURS_PHASE[vue.pimPhase] || 'var(--encre)' } }, phase) : null,
    te && te.carteJouee ? h('span', { class: 'tele-pim-puce carte' },
      h('span', { class: 'emoji' }, CARTES_PIMENTE[te.carteJouee].emoji), CARTES_PIMENTE[te.carteJouee].nom) : null,
    te && te.cibleId ? h('span', { class: 'tele-pim-puce' }, '→', avatar(joueurPar(te.cibleId)), joueurPar(te.cibleId).nom) : null,
    effets.map((e) => h('span', { class: 'tele-pim-puce effet' }, e)));
}

function bandePimente() {
  const courant = vue.pimTourEnCours ? vue.pimTourEnCours.joueur : null;
  return h('div', { class: 'tele-pim-bande' }, vue.pimJoueurs.map((pj) => {
    const j = joueurPar(pj.id);
    const main = vue.pimMains[pj.id] || [];
    const subies = vue.pimAttaquesSubies[pj.id] || 0;
    return h('div', { class: `tele-pim-joueur${pj.id === courant ? ' courant' : ''}` },
      avatar(j),
      h('div', null,
        h('div', { class: 'nom' }, j.nom, pj.protege ? h('span', { class: 'bouclier' }, ' 🛡️') : null),
        h('div', { class: 'points' }, libellePoints(vue.scorePour(pj.id)), subies ? ` · ⚔️ ${subies}` : '')),
      h('div', { class: 'cartes', title: main.map((c) => CARTES_PIMENTE[c].nom).join(', ') },
        main.length ? main.map((c) => CARTES_PIMENTE[c].emoji).join(' ') : h('span', { class: 'vide' }, 'sans carte')));
  }));
}

// --- On se connaît ---------------------------------------------------------
// Phase 1 : qui a confié ses secrets (jamais leur contenu). Phase 2 : la
// question que la tablée devine, puis, à la révélation, en trois temps
// (ce que le joueur pensait, la vérité, le verdict et les points). Rien du
// contenu d'un secret n'est montré avant la révélation : le document partagé
// ne le contient d'ailleurs pas.

const PHRASES_JUSTE = ['Bien joué, {nom} !', '{nom} connaît son monde !', 'En plein dans le mille, {nom} !'];
const PHRASES_FAUX = ['Pas cette fois, {nom} !', 'Presque, {nom} !', 'Raté, {nom}… mais joli essai !'];
const ENTETES = {
  devineMaReponse: (heros) => `Que va répondre ${heros} ?`,
  quiARepondu: () => 'Qui a choisi cette réponse ?',
  plusSusceptible: () => 'Qui a reçu le plus de voix ?',
  souvenirs: () => 'Qui a reçu le plus de voix ?',
};
let revelationVue = null; // la révélation déjà animée, pour ne pas la rejouer

function rendreConnait() {
  const c = connait;
  const titre = c.manche ? `Question ${c.manche.numero} / ${c.nombreQuestions}` : c.phaseSecrets ? 'Phase 1 · Les secrets' : '';
  const cle = c.manche && c.manche.revelee ? `${c.manche.numero}` : null;
  const anime = cle !== null && cle !== revelationVue && !statique;
  if (cle !== null) revelationVue = cle;
  const contenu = c.etape === 'terminee' ? finConnait() : c.manche ? mancheConnait() : c.phaseSecrets ? secretsConnait() : [];
  afficher(
    h('header', { class: 'tele-bandeau' }, logo(), h('div', { class: 'tele-compteur' }, titre), c.etape === 'terminee' ? h('div') : blocRejoindre()),
    h('section', { class: `tele-scene tele-connait-${c.manche ? 'manche' : c.etape}${cle !== null && !anime ? ' sans-anim' : ''}` }, contenu),
    c.etape !== 'terminee' ? h('footer', { class: 'tele-aide' }, AIDE_TELE_CONNAIT) : null);
}

function secretsConnait() {
  const c = connait;
  const { joueurs: nb, finis } = avanceeSecrets(c);
  const tous = nb > 0 && finis === nb;
  return [
    h('div', { class: 'tele-centre' },
      h('h1', null, tous ? 'Tout le monde a parlé !' : 'Chut… les secrets arrivent'),
      h('p', { class: 'tele-sous-titre' }, tous
        ? 'Bouches cousues : le tirage au sort va commencer.'
        : `${finis} sur ${nb} ont tout confié. Chacun répond en cachette, sur son téléphone ou sur celui de la tablée.`),
      h('div', { class: 'tele-secrets' }, c.joueurs.filter((j) => (c.secrets[j.id] || []).length).map((j) => {
        const fait = new Set(c.repondus[j.id] || []);
        const fini = restants(c, j.id).length === 0;
        const enCours = !fini && (c.telephones[j.id] || c.surPlace === j.id);
        return h('div', { class: `tele-secret${fini ? ' fini' : ''}${enCours ? ' en-cours' : ''}` },
          avatar(j),
          h('div', { class: 'corps' },
            h('span', { class: 'nom' }, j.nom),
            h('span', { class: 'pastilles' }, (c.secrets[j.id] || []).map((q) => h('i', { class: fait.has(q) ? 'plein' : '' }))),
            h('span', { class: 'etat' }, fini ? '🔒 Bouche cousue' : enCours ? '✍️ Écrit en cachette…' : '⏳ On t\'attend !')));
      }))),
  ];
}

function scoresConnait(gains = {}) {
  return h('div', { class: 'tele-scores-connait' }, connait.classementEnCours().map((l) => h('div', { class: 'tele-score-connait' },
    h('span', { class: 'rang' }, l.rang),
    avatar(l.joueur),
    h('span', { class: 'nom' }, l.joueur.nom),
    h('span', { class: 'score' }, formatPoints(l.score)),
    gains[l.joueur.id] > 0 ? h('span', { class: 'gain' }, `+${formatPoints(gains[l.joueur.id])}`) : null)));
}

const lettreEtTexte = (m, i) => `${LETTRES[i]} · ${m.question.propositions[i]}`;

function mancheConnait() {
  const c = connait;
  const m = c.manche;
  const devineur = c.joueur(m.devineur) || { id: m.devineur, nom: '?', couleur: 0 };
  const cat = CATEGORIES[m.question.categorie];
  const heros = m.question.heros ? c.joueur(m.question.heros) : null;
  const sur = m.question.categorie === 'devineMaReponse';
  const vote = voteSurJoueurs(m.question.categorie);
  const vises = c.joueurs.filter((j) => m.vises.includes(j.id));
  // Les « suspects » : ceux qu'on peut désigner (pas soi-même, sauf aux votes).
  const suspects = c.joueurs.filter((j) => vote || j.id !== devineur.id);
  const entete = h('div', { class: 'tele-joueur' },
    avatar(devineur), h('span', { class: 'nom' }, `${devineur.nom} devine`),
    h('span', { class: 'tele-niveau', style: { background: cat.couleur, color: texteSur(cat.couleur) } }, cat.libelle),
    sur && heros ? h('span', { class: 'tele-niveau tele-heros' }, 'à propos de ', avatar(heros), heros.nom) : null);
  const enonce = h('div', { class: 'carte tele-enonce tele-enonce-long' }, m.enonce);

  if (!m.revelee) {
    const tirage = c.etape === 'tirage';
    return [
      entete, enonce,
      sur
        ? h('div', { class: 'tele-propositions' }, m.question.propositions.map((t, i) => h('div', { class: 'proposition' }, h('span', { class: 'lettre' }, LETTRES[i]), h('span', null, t))))
        : h('div', { class: 'tele-suspects' }, suspects.map((j) => h('span', { class: 'tele-suspect' }, avatar(j), j.nom))),
      h('p', { class: 'centre points-attente tele-discret tele-reflexion' },
        tirage ? `🎲 Le sort a choisi ${devineur.nom} !` : `${ENTETES[m.question.categorie](heros ? heros.nom : '')} ${devineur.nom} réfléchit`,
        tirage ? null : h('span', { class: 'points-suspension' }, h('i'), h('i'), h('i'))),
      h('div', { class: 'tele-scores' }, scoresConnait()),
    ];
  }

  // Révélation en trois temps (délais lus par ecran.css via --d).
  const pense = sur
    ? (m.devinette !== null && m.question.propositions[m.devinette] !== undefined ? lettreEtTexte(m, m.devinette) : null)
    : (m.devinette !== null && c.joueurs[m.devinette] ? c.joueurs[m.devinette] : null);
  const phrase = (liste) => liste[m.numero % liste.length].replace('{nom}', devineur.nom);
  const gagnants = c.joueurs.filter((j) => (m.gains[j.id] || 0) > 0);
  let verite;
  if (sur && m.choixHeros !== null) {
    verite = h('div', { class: 'tele-propositions reveal', style: { '--d': '1.9s' } }, m.question.propositions.map((t, i) => h('div', { class: `proposition${i === m.choixHeros ? ' juste' : ' estompe'}` },
      h('span', { class: 'lettre' }, LETTRES[i]), h('span', null, t))));
  } else {
    verite = h('div', { class: 'tele-vises reveal', style: { '--d': '1.9s' } },
      h('span', { class: 'titre' }, m.question.categorie === 'quiARepondu' ? (vises.length > 1 ? 'C\'étaient' : 'C\'était') : 'Le plus de voix'),
      vises.map((j) => h('span', { class: 'tele-vise' }, avatar(j), j.nom, m.voix[j.id] ? ` · ${m.voix[j.id]} voix` : '')));
  }
  return [
    entete,
    enonce,
    h('div', { class: 'tele-pense reveal', style: { '--d': '0s' } },
      h('span', { class: 'titre' }, `${devineur.nom} pensait…`),
      pense === null ? h('span', { class: 'tele-vise neutre' }, '…')
        : typeof pense === 'string' ? h('span', { class: 'tele-vise neutre' }, pense)
          : h('span', { class: 'tele-vise neutre' }, avatar(pense), pense.nom)),
    verite,
    h('div', { class: 'tele-verdict reveal tampon', style: { '--d': '2.6s' } },
      h('div', { class: `verdict ${m.juste ? 'juste' : 'faux'}` }, phrase(m.juste ? PHRASES_JUSTE : PHRASES_FAUX)),
      gagnants.length ? h('div', { class: 'tele-gains' }, gagnants.map((j) => h('span', { class: 'tele-gain' }, `+${formatPoints(m.gains[j.id])} ${j.nom}`,
        sur && heros && j.id === heros.id && j.id !== devineur.id ? ' (bien connu !)' : ''))) : null),
    h('div', { class: 'tele-scores reveal', style: { '--d': '3s' } }, scoresConnait(m.gains)),
  ];
}

function finConnait() {
  const lignes = connait.classement;
  const premiers = lignes.filter((l) => l.rang === 1).map((l) => l.joueur.nom);
  const meilleur = Math.max(0, ...lignes.map((l) => l.bonnes));
  const detectives = lignes.filter((l) => l.bonnes === meilleur && meilleur > 0);
  return [
    h('div', { class: 'tele-centre' },
      h('h1', null, `Bravo ${premiers.join(' et ')} !`),
      podium(lignes, { grand: true }),
      detectives.length && detectives.length < lignes.length
        ? h('p', { class: 'tele-sous-titre' }, `🕵️ ${detectives.map((l) => l.joueur.nom).join(' et ')} : ${meilleur} bonne${meilleur > 1 ? 's' : ''} devinette${meilleur > 1 ? 's' : ''}. Quel flair !`)
        : h('p', { class: 'tele-sous-titre' }, 'Vous vous connaissez bien… ou vous vous découvrez !'),
      lignes.length > 3 ? lignesClassement(lignes.slice(3)) : null),
  ];
}

document.addEventListener('visibilitychange', garderEcranAllume);
requestAnimationFrame(boucle);
const lu = codeDepuis(location.href) || (demo ? 'DEMO23' : null);
if (lu) suivre(lu);
else ecranCode();
