// Choix des recommandations selon le profil allergenes.
// Utilise par la page d'accueil (RecommandationsProduits.vue) quand l'extension
// est installee, active, et que le profil contient au moins un critere.
import { LIMITES, analyserProduit } from './analyse'

const RANG_NUTRI = { A: 0, B: 1, C: 2, D: 3, E: 4 }

function lireValeur(produit, cle) {
  const valeur = produit?.[cle] ?? produit?.nutriments?.[cle]
  return valeur === null || valeur === undefined || valeur === '' ? null : Number(valeur)
}

/** Limites du profil qui ont une valeur, ex. [{ cle: 'sodium', maximum: 500, ... }] */
function limitesActives(profil) {
  return LIMITES.filter((l) => profil.limites[l.cle] !== null && profil.limites[l.cle] !== undefined && profil.limites[l.cle] !== '')
    .map((l) => ({ ...l, maximum: Number(profil.limites[l.cle]) }))
}

/**
 * Note d'un produit compatible (plus petit = meilleur) :
 * 1. combien de limites on n'a PAS pu verifier (valeur absente) : on prefere un produit verifie
 * 2. la marge moyenne : 0,2 = a 20 % de la limite, donc tres en dessous
 * 3. le Nutri-Score
 */
function note(produit, limites) {
  let nonVerifiees = 0
  let marge = 0
  for (const limite of limites) {
    const valeur = lireValeur(produit, limite.cle)
    if (valeur === null) nonVerifiees++
    else marge += limite.maximum > 0 ? valeur / limite.maximum : 0
  }
  const verifiees = limites.length - nonVerifiees
  return {
    nonVerifiees,
    marge: verifiees ? marge / verifiees : 0,
    nutri: RANG_NUTRI[produit.nutriScore] ?? 5,
  }
}

function melanger(liste, aleatoire) {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}

/**
 * Garde les produits sans alerte et les trie du plus adapte au moins adapte.
 * Les produits a egalite sont melanges pour varier les recommandations.
 * @param {Array} produits produits au format de convertirProduit
 * @param {{ allergenes: string[], limites: Object }} profil
 */
export function choisirSelonProfil(produits, profil, { nombre = 4, aleatoire = Math.random } = {}) {
  const limites = limitesActives(profil)

  const compatibles = produits.filter((p) => analyserProduit(p, profil).alertes.length === 0)

  return melanger(compatibles, aleatoire)
    .map((produit) => ({ produit, note: note(produit, limites) }))
    .sort((a, b) =>
      a.note.nonVerifiees - b.note.nonVerifiees
      || a.note.marge - b.note.marge
      || a.note.nutri - b.note.nutri)
    .slice(0, nombre)
    .map((r) => r.produit)
}

/** Phrase qui explique les criteres, ex. « sans Lait, Oeufs · sodium max 500 mg » */
export function decrireProfil(profil) {
  const morceaux = []
  if (profil.allergenes.length) morceaux.push(`sans ${profil.allergenes.join(', ')}`)
  for (const limite of limitesActives(profil)) {
    morceaux.push(`${limite.nom.toLowerCase()} max ${limite.maximum.toLocaleString('fr-CA')} ${limite.unite}`)
  }
  return morceaux.join(' · ')
}
