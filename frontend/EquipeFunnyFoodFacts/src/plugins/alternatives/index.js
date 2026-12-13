import { defineAsyncComponent } from 'vue'

// Extension installable : meilleure alternative.
export default {
  id: 'alternatives',
  nom: 'Meilleure alternative',
  resume: 'Un meilleur choix proposé sur chaque fiche.',
  description:
    'Sur la fiche d’un produit, propose jusqu’à trois produits de la même catégorie avec un meilleur '
    + 'Nutri-Score ou nettement moins de sodium, en expliquant pourquoi. Si le Profil allergènes est actif, '
    + 'les alternatives qui ne respectent pas votre profil sont écartées.',
  icone: 'bi-stars',
  couleur: '#2f7d4a',
  categorie: 'Santé',
  auteur: 'Équipe FunnyFoodFacts',
  version: '1.0.0',
  ajouts: [
    'Une section « Meilleure alternative » sur la fiche produit',
    'Un bouton pour comparer avec l’alternative (si le comparateur est actif)',
  ],
  permissions: [],
  notes: 'Première version. Fonctionne avec le Profil allergènes et le Comparateur.',
  contributions: {
    'fiche-produit': [{ composant: defineAsyncComponent(() => import('./SectionAlternatives.vue')) }],
  },
}
