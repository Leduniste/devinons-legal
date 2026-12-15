// Lecture de l'état d'une partie Tour à tour publié par le téléphone qui
// la mène (parties/{code}, voir lib/data/partage/partage_partie.dart).
// Rien ici ne touche à la page : tout se teste dans tests.html.
//
// Le téléphone qui mène reste seul juge : la page ne calcule ni points ni
// chrono officiel, elle affiche ce qu'il publie. Les tables ci-dessous ne
// servent que pour un téléphone en 0.1.8 (protocole 1), qui ne publie pas
// encore les règles chiffrées.

// 3 : `telephones` (joueur -> téléphone lié), chacun joue ses propres tours.
// 4 : les cartes des builds 38-39 (`jokersMain`, `boutique`, `effets`…). Les
// cartes sont retirées : cette page ignore ces clés et suit la partie comme
// en protocole 3 ; l'appli publie encore 4 (lib/data/partage/partage_partie.dart).
export const PROTOCOLE_CONNU = 4;
export const PROTOCOLE_LIEN = 3;
export const LETTRES = ['A', 'B', 'C', 'D'];

// lib/domain/models/niveau_difficulte.dart et core/theme/couleurs_niveau.dart
export const NIVEAUX = [
  { id: 'petitCurieux', libelle: 'Petit curieux', couleur: '#00A95C' },
  { id: 'petitMalin', libelle: 'Petit malin', couleur: '#0078BF' },
  { id: 'pilierDeTable', libelle: 'Esprit vif', couleur: '#FFB511' },
  { id: 'championDeLaMaison', libelle: 'Champion de la maison', couleur: '#FF6C2F' },
  { id: 'legendeDeLaFamille', libelle: 'Légende de la famille', couleur: '#914E72' },
];

// core/theme/app_colors.dart : Joueur.couleur est un index ici.
const AVATARS = ['#FF48B0', '#0078BF', '#FFE800', '#00A95C', '#FF6C2F', '#914E72', '#FFB511', '#00838A'];
const AVATARS_RECOMPENSE = ['#7A3CE0', '#8BC34A', '#5C6BC0', '#B0805A'];

export function couleurAvatar(index) {
  const i = Number(index) || 0;
  if (i >= AVATARS.length && i < AVATARS.length + AVATARS_RECOMPENSE.length) return AVATARS_RECOMPENSE[i - AVATARS.length];
  return AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];
}

// Encre ou blanc, celle qui contraste le plus (comme AppColors.texteSur).
export function texteSur(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const encre = 0.0291; // luminance de #1D2B4F
  const contrasteEncre = (Math.max(l, encre) + 0.05) / (Math.min(l, encre) + 0.05);
  const contrasteBlanc = 1.05 / (l + 0.05);
  return contrasteEncre >= contrasteBlanc ? '#1D2B4F' : '#FFFFFF';
}

// domain/xp/recompenses.dart (Accessoire) : un emoji simple par accessoire.
export const ACCESSOIRES = {
  lunettes: '👓', noeud: '🎀', magicien: '🎩', astronaute: '🚀', couronne: '👑',
  plume: '🪶', bonnetDeNuit: '🌙', chapeauDeFete: '🥳', maracas: '🎶',
};

export const JOKERS = {
  cinquante: { nom: '50/50', emoji: '✂️' },
  temps: { nom: '+10 s', emoji: '⏱️' },
  appel: { nom: 'Appel', emoji: '📞' },
};

// lib/domain/pimente/carte_pimente.dart : noms et emojis des cartes Pimenté
export const CARTES_PIMENTE = {
  cinquanteCinquante: { nom: '50/50', emoji: '✂️', couleur: '#00A95C' },
  vol: { nom: 'Vol', emoji: '🦝', couleur: '#FF6C2F' },
  bouclier: { nom: 'Bouclier', emoji: '🛡️', couleur: '#0078BF' },
  miroir: { nom: 'Miroir', emoji: '🪞', couleur: '#914E72' },
  parasite: { nom: 'Parasite', emoji: '🦟', couleur: '#00A95C' },
  rejoue: { nom: 'Rejoue', emoji: '🔄', couleur: '#FF6C2F' },
  supporter: { nom: 'Supporter', emoji: '📣', couleur: '#FFB511' },
  doubleOuRien: { nom: 'Double ou rien', emoji: '🎲', couleur: '#914E72' },
  secondeChance: { nom: 'Seconde chance', emoji: '💫', couleur: '#00A95C' },
  assurance: { nom: 'Assurance', emoji: '🤝', couleur: '#FFB511' },
  changerQuestion: { nom: 'Changer de question', emoji: '🔀', couleur: '#0078BF' },
  braquage: { nom: 'Braquage', emoji: '💰', couleur: '#FF6C2F' },
};

// lib/domain/pimente/etat_pimente.dart : phases du tour Pimenté
export const PHASES_PIMENTE = {
  defausse: 'Défausse',
  jeuCarte: 'Joue une carte',
  choixNiveau: 'Choisit le niveau',
  question: 'Question en cours',
  secondEssai: 'Seconde chance',
  rebond: 'Rebond',
  resolu: 'Résolu',
  terminee: 'Partie terminée',
};

// features/tour_a_tour/regles_tour_a_tour.dart (repli pour le protocole 1).
const CHRONOS = {
  flanerie: [25, 30, 35, 35, 35],
  balade: [17, 20, 25, 25, 25],
  sprint: [11, 13, 15, 15, 15],
};
const BAREME = [[8, 0], [12, 6], [16, 8], [20, 10], [24, 14]];
const DELAI_DECISION_MS = 8000;

// Marge après la fin affichée du chrono (domain/chrono.dart).
export const GRACE_MS = 300;
// La fin du chrono attend un doigt posé à temps, au plus une seconde.
export const ATTENTE_DOIGT_MS = 1000;
// Un choix qui vient d'apparaître ignore les touchers (GardeToucher).
export const GARDE_TOUCHER_MS = 350;

const demiPoint = (v) => Math.round(v * 2) / 2;

// Nombre de points à la française : 19, 19,5, −8.
/** « 1 pt », « 0 pt », « 15,5 pts » : le pluriel à partir de 2. */
export function libellePoints(v) {
  return `${formatPoints(v)} pt${Math.abs(v) >= 2 ? 's' : ''}`;
}

export function formatPoints(points) {
  const texte = Number.isInteger(points) ? String(points) : points.toFixed(1).replace('.', ',');
  return texte.replace('-', '−');
}

export function formatPointsSigne(points) {
  return points > 0 ? `+${formatPoints(points)}` : formatPoints(points);
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Code de partie lu dans un lien ou saisi (comme PartagePartie.codeDepuis).
export function codeDepuis(texte) {
  if (!texte) return null;
  let brut = String(texte).trim();
  try {
    const lien = new URL(brut);
    if (lien.pathname.endsWith('groupe.html')) return null;
    brut = lien.searchParams.get('code') || '';
  } catch (_) { /* pas un lien : le code seul */ }
  brut = brut.toUpperCase().replace(/\s/g, '');
  return brut.length === 6 && [...brut].every((c) => ALPHABET.includes(c)) ? brut : null;
}

// Classement (domain/classement/classement_partie.dart) : cumul des points,
// ex aequo au même rang, ordre de passage conservé à égalité.
export function classement(joueurs, reponses) {
  const lignes = joueurs.map((j, ordre) => ({ joueur: j, ordre, score: 0, bonnes: 0, jouees: 0 }));
  const parId = Object.fromEntries(lignes.map((l) => [l.joueur.id, l]));
  for (const r of reponses) {
    const l = parId[r.joueurId];
    if (!l) continue;
    l.score += r.points;
    l.jouees += 1;
    if (r.correcte) l.bonnes += 1;
  }
  lignes.sort((a, b) => b.score - a.score || a.ordre - b.ordre);
  lignes.forEach((l, i) => {
    l.rang = i > 0 && l.score === lignes[i - 1].score ? lignes[i - 1].rang : i + 1;
  });
  return lignes;
}

// Vue lisible de l'état publié. `null` si l'état est illisible.
export function lirePartie(etat) {
  if (!etat || !Array.isArray(etat.joueurs) || typeof etat.etape !== 'string') return null;
  const protocole = Number(etat.protocole) || 1;
  const joueurs = etat.joueurs.map((j) => ({
    id: String(j.id),
    nom: String(j.nom),
    couleur: Number(j.couleur) || 0,
    accessoire: j.accessoire || null,
  }));
  if (joueurs.length === 0) return null;
  const vitesse = CHRONOS[etat.vitesse] ? etat.vitesse : 'balade';
  const questionsParJoueur = Number(etat.questionsParJoueur) || ({ eclair: 4, classique: 8, marathon: 12 }[etat.style] ?? 8);
  const tour = Number(etat.tour) || 0;
  const indexNiveau = NIVEAUX.findIndex((n) => n.id === etat.niveau);
  const niveau = indexNiveau >= 0 ? NIVEAUX[indexNiveau] : null;
  const surprise = !!etat.surprise;
  const rallonge = !!etat.rallonge;
  const bonusTempsMs = Number(etat.bonusTempsMs) || 0;
  const q = etat.question;
  const question = q && Array.isArray(q.propositions) ? {
    id: q.id,
    enonce: String(q.question ?? ''),
    propositions: q.propositions.map(String),
    bonne: Number(q.bonne_reponse_index),
  } : null;
  const reponses = (Array.isArray(etat.reponses) ? etat.reponses : []).map((r) => ({
    joueurId: r.joueurId,
    niveau: r.niveau,
    proposition: r.propositionChoisie ?? null,
    correcte: !!r.correcte,
    points: Number(r.points) || 0,
    tempsMs: Number(r.tempsReponseMs) || 0,
    rallonge: !!r.rallonge,
  }));

  // Enjeux de chaque niveau : publiés (protocole 2) ou tables de repli.
  const enjeux = {};
  NIVEAUX.forEach((n, i) => {
    const publie = etat.enjeux && etat.enjeux[n.id];
    enjeux[n.id] = publie
      ? { gain: Number(publie.gain), perte: Number(publie.perte), chronoMs: Number(publie.chronoMs) }
      : { gain: BAREME[i][0], perte: BAREME[i][1], chronoMs: CHRONOS[vitesse][i] * 1000 };
  });
  let dureeChronoMs = Number(etat.dureeChronoMs) || 0;
  let gainEnJeu = Number(etat.gainEnJeu);
  let perteEnJeu = Number(etat.perteEnJeu);
  let prixRallonge = Number(etat.prixRallonge);
  let dureeRallongeMs = Number(etat.dureeRallongeMs);
  if (niveau && !etat.dureeChronoMs) {
    const base = BAREME[indexNiveau];
    const chrono = CHRONOS[vitesse][indexNiveau];
    dureeRallongeMs = Math.ceil(chrono * 0.5) * 1000;
    dureeChronoMs = (rallonge ? dureeRallongeMs : chrono * 1000) + bonusTempsMs;
    gainEnJeu = base[0] * (surprise ? 2 : 1);
    perteEnJeu = surprise ? gainEnJeu : base[1];
    prixRallonge = demiPoint(base[0] * 0.5);
  }

  const vue = {
    protocole,
    tropRecent: protocole > PROTOCOLE_CONNU,
    // Le téléphone qui mène lie chaque joueur à son téléphone : on ne joue
    // que ses tours. Plus ancien : on joue comme avant.
    lienPossible: protocole >= PROTOCOLE_LIEN,
    telephones: etat.telephones && typeof etat.telephones === 'object' ? Object.fromEntries(Object.entries(etat.telephones).map(([k, v]) => [String(k), String(v)])) : {},
    joueurs,
    etape: etat.etape,
    tour,
    questionsParJoueur,
    nombreTours: joueurs.length * questionsParJoueur,
    niveau,
    surprise,
    rallonge,
    question,
    reponses,
    jokers: Array.isArray(etat.jokers) ? etat.jokers.filter((j) => JOKERS[j]) : [],
    jokersJoues: etat.jokersJoues || {},
    retirees: Array.isArray(etat.retirees) ? etat.retirees.map(Number) : [],
    bonusTempsMs,
    appel: !!etat.appel,
    ecouleMs: Number(etat.ecouleMs) || 0,
    disponibles: Array.isArray(etat.disponibles) ? etat.disponibles : NIVEAUX.map((n) => n.id),
    enjeux,
    dureeChronoMs,
    gainEnJeu,
    perteEnJeu,
    prixRallonge,
    dureeRallongeMs,
    delaiDecisionMs: Number(etat.delaiDecisionMs) || DELAI_DECISION_MS,
    taquinerie: typeof etat.taquinerie === 'string' ? etat.taquinerie : null,
  };
  // Mode Pimenté : `pim.etat` est EtatPimente.toJson() (lib/domain/pimente/
  // etat_pimente.dart). On ne garde que ce que la télé affiche ; la pioche et
  // la défausse restent chez le téléphone qui mène.
  const pimEtat = etat.pim && typeof etat.pim === 'object' && etat.pim.etat && typeof etat.pim.etat === 'object' ? etat.pim.etat : null;
  vue.pimente = !!pimEtat;
  if (pimEtat) {
    const objet = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []);
    const liste = (l) => (Array.isArray(l) ? l : []);
    vue.pimJoueurs = liste(pimEtat.joueurs).map((jj) => ({ id: String(jj.id), protege: !!jj.protege }));
    vue.pimScores = Object.fromEntries(objet(pimEtat.scores).map(([k, v]) => [k, Number(v) || 0]));
    vue.pimPhase = typeof pimEtat.phase === 'string' ? pimEtat.phase : 'jeuCarte';
    vue.pimTour = Number(pimEtat.tour) || 0;
    vue.pimMains = Object.fromEntries(objet(pimEtat.mains).map(([k, v]) => [k, liste(v).filter((c) => CARTES_PIMENTE[c])]));
    vue.pimNombrePioche = liste(pimEtat.pioche).length;
    const te = pimEtat.tourEnCours && typeof pimEtat.tourEnCours === 'object' ? pimEtat.tourEnCours : null;
    vue.pimTourEnCours = te ? {
      joueur: String(te.joueur),
      carteJouee: CARTES_PIMENTE[te.carte] ? te.carte : null,
      cibleId: typeof te.cible === 'string' ? te.cible : null,
      niveau: NIVEAUX.find((n) => n.id === te.niveau) || null,
      essai: Number(te.essai) || 1,
      bonus: !!te.bonus,
      retirees: liste(te.retirees).map(Number),
      rebond: typeof te.rebond === 'string' ? te.rebond : null,
    } : null;
    vue.pimParasites = liste(pimEtat.parasites).map((p) => ({ lanceur: String(p.lanceur), cible: String(p.cible) }));
    vue.pimParis = liste(pimEtat.paris).map((p) => ({ lanceur: String(p.lanceur), cible: String(p.cible) }));
    vue.pimAttaquesSubies = Object.fromEntries(objet(pimEtat.attaquesSubies).map(([k, v]) => [k, Number(v) || 0]));
    vue.pimDernierNiveau = Object.fromEntries(objet(pimEtat.dernierNiveau).map(([k, v]) => [k, String(v)]));
    vue.pimTerminee = vue.pimPhase === 'terminee';
  }

  vue.joueurCourant = joueurs[tour % joueurs.length];
  vue.numeroQuestion = Math.floor(tour / joueurs.length) + 1;
  vue.dernierTour = tour === vue.nombreTours - 1;
  vue.derniereReponse = reponses.length ? reponses[reponses.length - 1] : null;
  vue.classement = classement(joueurs, reponses);
  vue.scorePour = (id) => reponses.filter((r) => r.joueurId === id).reduce((t, r) => t + r.points, 0);
  if (vue.pimente) {
    // Pimenté : les points sont ceux du moteur (cartes comprises), et le
    // joueur du moment est celui du tour en cours.
    const te = vue.pimTourEnCours;
    vue.joueurCourant = (te && joueurs.find((j) => j.id === te.joueur)) || vue.joueurCourant;
    vue.scorePour = (id) => vue.pimScores[id] || 0;
    const lignes = joueurs.map((j, ordre) => ({
      joueur: j, ordre, score: vue.scorePour(j.id),
      bonnes: reponses.filter((r) => r.joueurId === j.id && r.correcte).length,
      jouees: reponses.filter((r) => r.joueurId === j.id).length,
    })).sort((a, b) => b.score - a.score || a.ordre - b.ordre);
    lignes.forEach((l, i) => { l.rang = i > 0 && l.score === lignes[i - 1].score ? lignes[i - 1].rang : i + 1; });
    vue.classement = lignes;
  }
  vue.jokerJoue = (id, joker) => Array.isArray(vue.jokersJoues[id]) && vue.jokersJoues[id].includes(joker);
  return vue;
}

// Temps écoulé dans l'étape chronométrée, à [maintenant], d'après l'état
// reçu à [recuA] (même calcul que PartieMiroir.ecouleEtape).
export function ecouleA(vue, recuA, maintenant) {
  if (vue.etape === 'question' && vue.appel) return vue.ecouleMs;
  if (vue.etape === 'question' || vue.etape === 'tempsEcoule') return vue.ecouleMs + Math.max(0, maintenant - recuA);
  return 0;
}

// Durée du chrono affiché : la question (ou la rallonge), ou le temps de
// décider s'il faut prendre la rallonge.
export function dureeAffichee(vue) {
  return vue.etape === 'tempsEcoule' ? vue.delaiDecisionMs : vue.dureeChronoMs;
}

// Verdict d'une réponse, comme sur le téléphone : « Bravo ! +14 pts ».
export function verdict(reponse) {
  const p = reponse.points;
  if (reponse.correcte) return `Bravo ! ${formatPointsSigne(p)} pts`;
  const suite = p < 0 ? ` ${formatPoints(p)} pts` : '';
  return reponse.proposition === null ? `Temps écoulé !${suite}` : `Raté !${suite}`;
}

// Enjeu d'un niveau, comme sur l'étiquette : « +12 / −6 ».
export function enjeu(e) {
  return `+${e.gain} / ${e.perte === 0 ? '0' : `−${e.perte}`}`;
}

// ---------- Sons de la télé : seulement quand quelque chose change ----------
// `resumeEvenements(vue)` résume ce qui compte pour les sons ; `sonsAJouer(avant,
// apres)` compare deux résumés et dit quoi jouer ({ nom, delai en ms }). Un
// état republié à l'identique (le téléphone publie souvent) ne rejoue rien.

export function resumeEvenements(vue) {
  const d = vue.derniereReponse;
  const te = vue.pimente ? vue.pimTourEnCours : null;
  return {
    tour: vue.tour,
    etape: vue.etape,
    // Une réponse est identifiée par son tour et son joueur.
    reponse: d && vue.etape === 'correction' ? `${vue.tour}:${d.joueurId}` : null,
    correcte: d ? d.correcte : null,
    surprise: vue.surprise,
    carte: te && te.carteJouee ? `${vue.tour}:${te.joueur}:${te.carteJouee}` : null,
    fin: vue.etape === 'terminee' || !!vue.pimTerminee,
  };
}

export function sonsAJouer(avant, apres) {
  if (!avant) return [{ nom: 'appui', delai: 0 }];
  const sons = [];
  const neuf = (a, b) => b !== a;
  if (apres.fin) return avant.fin ? [] : [{ nom: 'victoire', delai: 0 }, { nom: 'confettis', delai: 400 }];
  if (apres.reponse && neuf(avant.reponse, apres.reponse)) sons.push({ nom: apres.correcte ? 'juste' : 'faux', delai: 0 });
  else if (neuf(avant.etape, apres.etape) || neuf(avant.tour, apres.tour)) {
    if (apres.etape === 'choixNiveau') sons.push({ nom: 'roulette', delai: 0 });
    else if (apres.etape === 'question') sons.push({ nom: 'tic', delai: 0 });
    else if (apres.etape === 'tempsEcoule') sons.push({ nom: 'tempsEcoule', delai: 0 });
  }
  if (apres.surprise && !avant.surprise) sons.push({ nom: 'boing', delai: 200 });
  if (apres.carte && neuf(avant.carte, apres.carte)) sons.push({ nom: 'pop', delai: 0 });
  return sons;
}
