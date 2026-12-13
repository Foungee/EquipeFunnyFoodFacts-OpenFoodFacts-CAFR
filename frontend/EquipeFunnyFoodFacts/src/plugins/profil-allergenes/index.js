import { defineAsyncComponent } from 'vue'
import { lignesProfil } from './lignesComparaison'
import { choisirSelonProfil, decrireProfil } from './recommandations'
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
    'Des recommandations choisies selon votre profil sur la page d’accueil',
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
    // Strategie utilisee par les recommandations de la page d'accueil
    recommandations: [
      {
        // seulement si le profil contient au moins un critere
        estActive: () => !useProfilStore().estVide,
        titre: 'Choisis pour votre profil',
        description: () => {
          const profil = useProfilStore()
          return `Selon vos critères : ${decrireProfil({ allergenes: profil.allergenes, limites: profil.limites })}.`
        },
        // les nutriments sont necessaires pour verifier les limites
        chemins: (categorie) => ['g', 'ml'].map((unite) => {
          const parametres = new URLSearchParams({ unite, limit: '200' })
          if (categorie) parametres.set('categorie', categorie)
          return `/produits?${parametres}`
        }),
        choisir: (produits, nombre) => {
          const profil = useProfilStore()
          return choisirSelonProfil(produits, { allergenes: profil.allergenes, limites: profil.limites }, { nombre })
        },
      },
    ],
  },
}
