// Tableau « Compatibilite avec votre profil » ajoute au comparateur.
// Retourne une liste vide si le profil n'a aucun critere : le comparateur
// n'affiche alors pas ce tableau.
import { LIMITES, analyserProduit } from './analyse'

function lireValeur(produit, cle) {
  const valeur = produit?.[cle] ?? produit?.nutriments?.[cle]
  return valeur === null || valeur === undefined || valeur === '' ? null : Number(valeur)
}

const formater = (nombre) => nombre.toLocaleString('fr-CA', { maximumFractionDigits: 1 })

/**
 * @param {Array} produits produits compares (format de convertirProduit)
 * @param {{ allergenes: string[], limites: Object }} profil
 */
export function lignesProfil(produits, profil) {
  const lignes = []
  const analyses = produits.map((p) => analyserProduit(p, profil))

  if (profil.allergenes.length) {
    lignes.push({
      nom: 'Allergènes à éviter',
      indication: 'Repérés dans le nom du produit',
      cellules: analyses.map((a) => {
        const trouves = a.alertes.filter((alerte) => alerte.type === 'allergene').map((alerte) => alerte.texte)
        return { texte: trouves.length ? trouves.join(', ') : 'Aucun détecté' }
      }),
    })
  }

  for (const limite of LIMITES) {
    const maximum = profil.limites[limite.cle]
    if (maximum === null || maximum === undefined || maximum === '') continue

    lignes.push({
      nom: `${limite.nom} (max ${formater(Number(maximum))} ${limite.unite})`,
      cellules: produits.map((p) => {
        const valeur = lireValeur(p, limite.cle)
        if (valeur === null) return { texte: '' }
        const depasse = valeur > Number(maximum)
        return { texte: `${formater(valeur)} ${limite.unite} · ${depasse ? 'dépasse' : 'respecte'}` }
      }),
    })
  }

  if (lignes.length) {
    lignes.push({
      nom: 'Bilan',
      cellules: analyses.map((a) => {
        if (a.alertes.length) {
          return { texte: `${a.alertes.length} alerte${a.alertes.length > 1 ? 's' : ''}` }
        }
        return a.verifie ? { texte: 'Compatible', extremum: true, repere: 'Selon votre profil' } : { texte: '' }
      }),
    })
  }

  return lignes
}
