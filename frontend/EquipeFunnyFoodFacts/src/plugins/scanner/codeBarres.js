// Du code-barres au produit de notre base.
//
// Probleme : notre base n'a pas de codes-barres. Ses id sont des codes internes
// d'epicerie (ex. « 957302EA »). Un code-barres scanne (ex. « 0068400662204 »)
// ne correspond donc a aucun id.
//
// Solution : on demande a l'API publique d'Open Food Facts quel produit porte
// ce code-barres, puis on cherche dans notre base les produits au nom semblable.
import { normaliser } from '../../utils/texte'

const API_OFF = 'https://world.openfoodfacts.org/api/v2/product'
const CHAMPS_OFF = 'product_name,product_name_fr,product_name_en,brands,quantity,image_front_small_url'

// Mots trop communs pour aider la recherche
const MOTS_VIDES = new Set([
  'the', 'and', 'with', 'for', 'les', 'des', 'aux', 'avec', 'pour', 'sans', 'une', 'par',
  'original', 'originale', 'classic', 'classique', 'pack', 'format', 'nouveau', 'new',
])

/** Vrai pour un code EAN-8, UPC-A (12), EAN-13 ou GTIN-14. */
export function estCodeBarres(code) {
  return /^\d{8,14}$/.test(String(code ?? ''))
}

/** Mots utiles d'un texte : sans accents, en minuscules, 3 lettres et plus. */
export function motsCles(texte) {
  return normaliser(texte)
    .split(/[^a-z0-9]+/)
    .filter((mot) => mot.length >= 3 && !MOTS_VIDES.has(mot) && !/^\d+$/.test(mot))
}

/**
 * Demande a Open Food Facts le produit qui porte ce code-barres.
 * Retourne { code, nom, marque, quantite, image } ou null si inconnu.
 */
export async function chercherChezOpenFoodFacts(code, fetchFn = fetch) {
  const reponse = await fetchFn(`${API_OFF}/${encodeURIComponent(code)}.json?fields=${CHAMPS_OFF}`)
  if (!reponse.ok) return null

  const donnees = await reponse.json()
  const p = donnees?.product
  // API v2 : status 1 = trouve, 0 = inconnu (la v3 repond « success » / « failure »)
  const trouve = donnees?.status === 1 || donnees?.status === 'success'
  if (!trouve || !p) return null

  // Notre base est surtout en anglais : on prefere le nom anglais
  const nom = p.product_name_en || p.product_name || p.product_name_fr || ''
  if (!nom.trim()) return null

  return {
    code: String(code),
    nom: nom.trim(),
    marque: String(p.brands ?? '').split(',')[0].trim(),
    quantite: p.quantity ?? '',
    image: p.image_front_small_url ?? '',
  }
}

/**
 * Textes a envoyer a notre recherche (qui fait « nom contient le texte »).
 * Du plus precis au plus large : deux mots qui se suivent, puis un mot seul.
 */
export function construireRecherches(info, maximum = 3) {
  const mots = motsCles(info.nom)
  const recherches = []

  for (let i = 0; i < mots.length - 1; i++) recherches.push(`${mots[i]} ${mots[i + 1]}`)
  // les mots les plus longs sont souvent les plus distinctifs
  recherches.push(...[...mots].sort((a, b) => b.length - a.length))

  return [...new Set(recherches)].slice(0, maximum)
}

/** Ressemblance entre un produit de notre base et le produit scanne (0 = aucune). */
export function ressemblance(produit, info) {
  const motsProduit = new Set(motsCles(`${produit.nom} ${produit.marque ?? ''}`))
  const motsNom = motsCles(info.nom)
  const communs = motsNom.filter((mot) => motsProduit.has(mot)).length
  if (!communs) return 0

  const memeMarque = motsCles(info.marque).some((mot) => motsProduit.has(mot))
  return communs / motsNom.length + (memeMarque ? 0.5 : 0)
}

/**
 * Cherche dans notre base les produits qui ressemblent au produit scanne.
 * rechercher(texte) doit retourner une liste de produits (injectee pour les tests).
 */
export async function trouverCorrespondances(info, rechercher, { nombre = 5 } = {}) {
  const trouves = new Map()

  for (const texte of construireRecherches(info)) {
    const resultats = await rechercher(texte)
    for (const produit of resultats ?? []) {
      if (produit?.id != null && !trouves.has(produit.id)) trouves.set(produit.id, produit)
    }
    if (trouves.size >= nombre * 2) break // assez de candidats, on evite des appels inutiles
  }

  return [...trouves.values()]
    .map((produit) => ({ produit, score: ressemblance(produit, info) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, nombre)
    .map((r) => r.produit)
}
