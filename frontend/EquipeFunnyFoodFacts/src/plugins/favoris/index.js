import { defineAsyncComponent } from 'vue'

// Extension installable : favoris.
export default {
  id: 'favoris',
  nom: 'Favoris',
  resume: 'Gardez de côté les produits que vous aimez.',
  description:
    'Ajoutez un produit à vos favoris d’un clic sur le cœur, puis retrouvez-les tous sur une page dédiée. '
    + 'Depuis vos favoris, vous pouvez ouvrir directement la comparaison des deux premiers.',
  icone: 'bi-heart',
  couleur: '#c0392b',
  categorie: 'Personnalisation',
  auteur: 'Équipe FunnyFoodFacts',
  version: '1.1.0',
  ajouts: [
    'Une page Mes favoris',
    'Un bouton cœur sur chaque produit',
    'Un bouton « Ajouter aux favoris » sur la fiche produit',
  ],
  permissions: [{ icone: 'bi-hdd', texte: 'Stockage local du navigateur (vos favoris restent sur cet appareil)' }],
  notes: 'Les favoris gardent maintenant le nom et l’image du produit.',
  routes: [
    {
      path: '/favoris',
      name: 'favoris',
      component: () => import('./FavorisView.vue'),
      meta: { titre: () => 'Mes favoris' },
    },
  ],
  lien: { libelle: 'Favoris', to: '/favoris' },
  contributions: {
    'actions-produit': [{ composant: defineAsyncComponent(() => import('./BoutonFavori.vue')) }],
  },
}
