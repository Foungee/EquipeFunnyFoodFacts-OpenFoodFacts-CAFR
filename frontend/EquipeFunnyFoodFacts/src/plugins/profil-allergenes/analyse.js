// Analyse d'un produit selon le profil de l'utilisateur.
// Le backend ne fournit pas la liste des ingredients : on cherche des mots-cles
// dans le nom du produit (et dans les ingredients s'ils existent un jour).
// C'est donc une alerte « possible », jamais une garantie.
import { normaliser } from '../../utils/texte'

// Mots entiers recherches (sans accents, en minuscules). Le pluriel en s/x est accepte.
export const ALLERGENES = [
  { nom: 'Gluten (blé)', mots: ['gluten', 'ble', 'wheat', 'orge', 'seigle', 'epeautre', 'barley', 'rye'] },
  { nom: 'Lait', mots: ['lait', 'laitier', 'milk', 'fromage', 'cheese', 'creme', 'cream', 'beurre', 'butter', 'yogourt', 'yogurt', 'yaourt', 'lactose', 'lactoserum', 'whey'] },
  { nom: 'Oeufs', mots: ['oeuf', 'egg', 'mayonnaise', 'mayo'] },
  { nom: 'Arachides', mots: ['arachide', 'peanut', 'cacahuete'] },
  { nom: 'Noix', mots: ['noix', 'amande', 'noisette', 'almond', 'hazelnut', 'cashew', 'pecan', 'pistache', 'pistachio'] },
  { nom: 'Soja', mots: ['soja', 'soy', 'soya', 'tofu', 'edamame'] },
  { nom: 'Poisson', mots: ['poisson', 'fish', 'saumon', 'salmon', 'thon', 'tuna', 'morue', 'cod', 'sardine', 'anchois'] },
  { nom: 'Crustacés et mollusques', mots: ['crevette', 'shrimp', 'crabe', 'crab', 'homard', 'lobster', 'moule', 'mussel', 'crustace', 'shellfish'] },
  { nom: 'Sésame', mots: ['sesame', 'tahini', 'tahin'] },
  { nom: 'Moutarde', mots: ['moutarde', 'mustard'] },
  { nom: 'Sulfites', mots: ['sulfite', 'sulphite'] },
]

// Limites qu'on peut regler (valeurs pour 100 g ou 100 ml)
export const LIMITES = [
  { cle: 'sodium', nom: 'Sodium', unite: 'mg', pas: 10 },
  { cle: 'sucres', nom: 'Sucres', unite: 'g', pas: 1 },
  { cle: 'satures', nom: 'Gras saturés', unite: 'g', pas: 0.5 },
  { cle: 'calories', nom: 'Calories', unite: 'kcal', pas: 10 },
]

/** Decoupe un texte en mots sans accents : « Crème glacée » -> ['creme', 'glacee'] */
function mots(texte) {
  return normaliser(texte).split(/[^a-z0-9]+/).filter(Boolean)
}

/** Vrai si un des mots-cles apparait comme mot entier (singulier ou pluriel). */
function contientMot(listeMots, motsCles) {
  return listeMots.some((mot) => {
    const singulier = mot.replace(/[sx]$/, '')
    return motsCles.includes(mot) || motsCles.includes(singulier)
  })
}

/** Lit un nutriment, qu'il soit a la racine du produit ou dans produit.nutriments */
function lireNutriment(produit, cle) {
  const valeur = produit?.[cle] ?? produit?.nutriments?.[cle]
  return valeur === null || valeur === undefined || valeur === '' ? null : Number(valeur)
}

/**
 * Retourne { alertes: [...], verifie: bool }
 * - alertes : { type: 'allergene' | 'limite', texte, detail }
 * - verifie : au moins un critere du profil a pu etre verifie
 */
export function analyserProduit(produit, profil) {
  const alertes = []
  let verifie = false
  if (!produit) return { alertes, verifie }

  // Allergenes : texte disponible = nom + ingredients + allergenes declares
  const texte = [produit.nom, produit.ingredients, ...(produit.allergenes ?? [])].filter(Boolean).join(' ')
  const listeMots = mots(texte)

  for (const nom of profil.allergenes) {
    const allergene = ALLERGENES.find((a) => a.nom === nom)
    if (!allergene) continue
    verifie = true
    if (contientMot(listeMots, allergene.mots)) {
      alertes.push({
        type: 'allergene',
        texte: `${allergene.nom} possible`,
        detail: 'Détecté dans le nom du produit. Vérifiez l’emballage.',
      })
    }
  }

  // Limites nutritionnelles
  for (const limite of LIMITES) {
    const maximum = profil.limites[limite.cle]
    if (maximum === null || maximum === undefined || maximum === '') continue
    const valeur = lireNutriment(produit, limite.cle)
    if (valeur === null) continue
    verifie = true
    if (valeur > Number(maximum)) {
      const valeurTexte = valeur.toLocaleString('fr-CA', { maximumFractionDigits: 1 })
      alertes.push({
        type: 'limite',
        texte: `${limite.nom} élevé`,
        detail: `${valeurTexte} ${limite.unite} pour 100, votre limite est ${maximum} ${limite.unite}.`,
      })
    }
  }

  return { alertes, verifie }
}
