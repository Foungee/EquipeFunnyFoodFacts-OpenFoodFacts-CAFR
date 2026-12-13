// Registre central : pour ajouter un plugin, on cree son dossier avec un index.js
// et on l'ajoute dans une des deux listes ci-dessous. Rien d'autre a toucher.
//
// Ce qu'un index.js peut declarer :
//   id, nom, resume, description, icone, couleur, categorie, auteur, version
//   ajouts        : ce que le plugin ajoute (affiche sur la page Fonctionnalites)
//   permissions   : ce qu'il utilise (camera, stockage local...)
//   routes        : ses pages (ajoutees au routeur automatiquement)
//   lien          : son lien dans le menu
//   contributions : ce qu'il ajoute dans les zones d'extension des autres pages
//     - 'actions-produit'      : boutons sur les cartes et la fiche (ex. coeur)
//     - 'badges-produit'       : petites etiquettes sous un produit (ex. alertes)
//     - 'fiche-produit'        : sections en bas de la fiche (ex. alternatives)
//     - 'comparaison-tableaux' : tableaux en plus dans le comparateur (ex. profil)
//     - 'recommandations'      : facon de choisir les recommandations de l'accueil (ex. profil)
import ComparaisonPlugin from './comparaison/index.js'
import FavorisExtension from './favoris/index.js'
import ScannerExtension from './scanner/index.js'
import ProfilAllergenesExtension from './profil-allergenes/index.js'
import AlternativesExtension from './alternatives/index.js'

// Plugins integres : toujours installes, on peut seulement les activer / desactiver
export const PLUGINS = [
  ComparaisonPlugin,
]

// Extensions : il faut d'abord les installer, puis on peut les activer / desactiver
export const EXTENSIONS = [
  ProfilAllergenesExtension,
  AlternativesExtension,
  FavorisExtension,
  ScannerExtension,
]

/** Toutes les routes fournies par les plugins, avec l'id du plugin dans meta. */
export function routesDesPlugins() {
  return [...PLUGINS, ...EXTENSIONS].flatMap((plugin) =>
    (plugin.routes ?? []).map((route) => ({
      ...route,
      meta: { ...route.meta, fonctionnalite: plugin.id },
    })),
  )
}
