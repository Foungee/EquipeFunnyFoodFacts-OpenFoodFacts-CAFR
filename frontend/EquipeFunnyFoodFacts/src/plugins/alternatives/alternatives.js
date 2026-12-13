// Recherche de meilleures alternatives dans la meme categorie.
import { appelerApi, convertirProduit } from '../../utils/produits'

const cache = new Map() // une requete par categorie et unite, pas une par fiche visitee

const rang = (p) => {
  const i = 'ABCDE'.indexOf(p?.nutriScore ?? '')
  return i === -1 ? 5 : i
}

const connu = (v) => v !== null && v !== undefined && Number.isFinite(Number(v))

/** Pourcentage d'ecart, ex. (300, 200) -> 33 */
const ecart = (avant, apres) => Math.round(((Number(avant) - Number(apres)) / Number(avant)) * 100)

export async function chargerCategorie(categorie, unite = 'g') {
  const cle = `${categorie}|${unite}`
  if (!cache.has(cle)) {
    const parametres = new URLSearchParams({ categorie, unite, limit: '500' })
    const promesse = appelerApi(`/produits?${parametres}`)
      .then((donnees) => (Array.isArray(donnees) ? donnees : []).filter((p) => p?.id != null).map(convertirProduit))
      .catch((e) => {
        cache.delete(cle) // on pourra reessayer plus tard
        throw e
      })
    cache.set(cle, promesse)
  }
  return cache.get(cle)
}

/**
 * Pourquoi « alternative » est meilleur que « actuel ».
 * Retourne une liste de raisons (vide = pas meilleur).
 */
export function raisons(actuel, alternative) {
  const liste = []

  if (rang(alternative) < rang(actuel) && rang(actuel) < 5) {
    liste.push(`Nutri-Score ${alternative.nutriScore} au lieu de ${actuel.nutriScore}`)
  }
  if (connu(actuel.sodium) && connu(alternative.sodium) && Number(actuel.sodium) > 0) {
    const pourcentage = ecart(actuel.sodium, alternative.sodium)
    if (pourcentage >= 10) liste.push(`${pourcentage} % moins de sodium`)
  }
  if (connu(actuel.calories) && connu(alternative.calories) && Number(actuel.calories) > 0) {
    const pourcentage = ecart(actuel.calories, alternative.calories)
    if (pourcentage >= 10) liste.push(`${pourcentage} % moins de calories`)
  }
  if (connu(actuel.proteines) && connu(alternative.proteines) && Number(alternative.proteines) > Number(actuel.proteines) * 1.1) {
    liste.push('Plus de protéines')
  }
  return liste
}

/**
 * Garde les produits meilleurs que l'actuel, du meilleur au moins bon.
 * Meilleur = meilleur Nutri-Score, ou meme Nutri-Score avec au moins 25 % moins de sodium
 * sans plus de calories.
 * exclure(produit) permet a un autre plugin (profil) d'ecarter des produits.
 */
export function trouverAlternatives(actuel, candidats, { nombre = 3, exclure = () => false } = {}) {
  const meilleurs = candidats.filter((p) => {
    if (p.id === actuel.id || exclure(p)) return false
    if (rang(p) < rang(actuel)) return true
    if (rang(p) > rang(actuel)) return false
    const moinsSale = connu(p.sodium) && connu(actuel.sodium) && Number(p.sodium) <= Number(actuel.sodium) * 0.75
    const pasPlusCalorique = !connu(p.calories) || !connu(actuel.calories) || Number(p.calories) <= Number(actuel.calories)
    return moinsSale && pasPlusCalorique
  })

  return meilleurs
    .sort((a, b) =>
      rang(a) - rang(b)
      || (connu(a.sodium) ? Number(a.sodium) : Infinity) - (connu(b.sodium) ? Number(b.sodium) : Infinity)
      || (Number(a.calories) || 0) - (Number(b.calories) || 0))
    .slice(0, nombre)
    .map((produit) => ({ produit, raisons: raisons(actuel, produit) }))
}
