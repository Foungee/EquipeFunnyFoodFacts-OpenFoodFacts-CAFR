import { defineAsyncComponent } from 'vue'
import { lignesProfil } from './lignesComparaison'
import { useProfilStore } from './stores/profil'

// Extension installable : profil allergenes et limites nutritionnelles.
export default {
  id: 'profil-allergenes',
  nom: 'Profil allergènes',
  resume: 'Des alertes selon vos allergies et vos limites.',
  description:
    'Indiquez les allergènes à éviter et vos limites (sodium, sucres, gras saturés, calories). '
    + 'Chaque produit affiche alors une alerte s’il ne correspond pas à votre profil : dans les résultats, '
    + 'sur la fiche produit et dans le comparateur. Les allergènes sont repérés dans le nom du produit, '
    + 'car la base de données ne contient pas les ingrédients.',
  icone: 'bi-shield-exclamation',
  couleur: '#a3271b',
  categorie: 'Santé',
  auteur: 'Équipe FunnyFoodFacts',
  version: '1.0.0',
  ajouts: [
    'Une page Mon profil',
    'Des alertes sur chaque produit',
    'Un tableau « Compatibilité avec votre profil » dans le comparateur',
    'Le filtrage des alternatives proposées (si l’extension est active)',
  ],
  permissions: [{ icone: 'bi-hdd', texte: 'Stockage local du navigateur (votre profil reste sur cet appareil)' }],
  notes: 'Première version. Détection des allergènes d’après le nom du produit.',
  routes: [
    {
      path: '/profil',
      name: 'profil',
      component: () => import('./ProfilView.vue'),
      meta: { titre: () => 'Mon profil alimentaire' },
    },
  ],
  lien: { libelle: 'Mon profil', to: '/profil' },
  contributions: {
    'badges-produit': [{ composant: defineAsyncComponent(() => import('./AlertesProfil.vue')) }],
    'comparaison-tableaux': [
      {
        titre: 'Compatibilité avec votre profil',
        lignes: (produits) => {
          const profil = useProfilStore()
          return lignesProfil(produits, { allergenes: profil.allergenes, limites: profil.limites })
        },
        note: 'Les allergènes sont repérés dans le nom du produit. Vérifiez toujours l’emballage.',
      },
    ],
  },
}
