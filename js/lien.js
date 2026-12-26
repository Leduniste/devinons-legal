// Garde le lien avec la partie à jour (retour du 25/12 : les iPhone
// suivaient en retard, même sans rien toucher). Safari coupe la connexion en
// direct pendant la veille sans que la page le sache, et peut retenir les
// nouvelles. Deux filets :
//  - au réveil de la page (ou d'Internet), on se reconnecte tout de suite ;
//  - page visible, on demande de temps en temps au serveur, par un autre
//    chemin, l'heure de la dernière nouvelle : si elle n'est pas arrivée ici,
//    le lien traîne, on le refait.
//
// Sans Firebase ni page : tout est donné, pour être testé (js/tests.js).

const pauseReelle = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

export const CADENCE_MS = 4000;
export const DELAI_NORMAL_MS = 1000; // le temps qu'une nouvelle fraîche arrive
export const VEILLE_MIN_MS = 1500;

/** [heureServeur] : ms de la dernière nouvelle au serveur, null si la partie
 *  n'existe plus ; [heureRecue] : ms de la dernière reçue ici ; [occupe] : un
 *  geste est en route (on ne coupe pas) ; [reconnecter] : refait le lien. */
export function surveillerLien({
  heureServeur, heureRecue, reconnecter, occupe = () => false,
  page = document, fenetre = window, pause = pauseReelle, maintenant = Date.now,
}) {
  let arretee = false;
  let enCours = false;
  let cacheeDepuis = page.visibilityState === 'hidden' ? maintenant() : null;

  async function refaire() {
    if (arretee || enCours) return;
    enCours = true;
    try { await reconnecter(); } catch (erreur) { console.warn(erreur); } finally { enCours = false; }
  }

  // Rend l'attente avant la prochaine vérification.
  async function verifier() {
    if (enCours || page.visibilityState === 'hidden') return CADENCE_MS;
    let heure;
    try { heure = await heureServeur(); } catch (_) { return CADENCE_MS; } // pas d'Internet : on réessaiera
    if (heure === null) return CADENCE_MS * 8;
    if (heure <= heureRecue()) return CADENCE_MS;
    await pause(DELAI_NORMAL_MS);
    if (heure > heureRecue() && !occupe() && page.visibilityState !== 'hidden') await refaire();
    return CADENCE_MS;
  }

  const surVisibilite = () => {
    if (page.visibilityState === 'hidden') { cacheeDepuis ??= maintenant(); return; }
    const absence = cacheeDepuis === null ? 0 : maintenant() - cacheeDepuis;
    cacheeDepuis = null;
    if (absence >= VEILLE_MIN_MS) refaire();
  };
  const surRetour = (e) => { if (e.persisted) refaire(); };
  page.addEventListener('visibilitychange', surVisibilite);
  fenetre.addEventListener('pageshow', surRetour);
  fenetre.addEventListener('online', refaire);

  (async () => {
    let attente = CADENCE_MS;
    while (!arretee) {
      await pause(attente);
      if (!arretee) attente = await verifier();
    }
  })();

  return () => {
    arretee = true;
    page.removeEventListener('visibilitychange', surVisibilite);
    fenetre.removeEventListener('pageshow', surRetour);
    fenetre.removeEventListener('online', refaire);
  };
}
