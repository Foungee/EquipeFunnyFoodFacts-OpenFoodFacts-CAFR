// Plugin integre : comparaison de produits.
// Chaque plugin decrit ses routes, son lien de menu et ses contributions.
// Le routeur, le menu et les zones d'extension lisent tout ca depuis registre.js.
export default {
  id: 'comparaison',
  nom: 'Comparaison',
  resume: 'Comparez deux produits côte à côte.',
  description:
    'Sélectionnez deux produits dans les résultats et examinez leurs informations générales, '
    + 'leurs valeurs nutritionnelles et leurs ingrédients dans un même tableau. '
    + 'Les valeurs extrêmes sont mises en évidence et vous pouvez n’afficher que les différences.',
  icone: 'bi-columns-gap',
  couleur: '#7a4a2a',
  categorie: 'Outils',
  auteur: 'Équipe FunnyFoodFacts',
  version: '1.2.0',
  actif: true,
  ajouts: [
    'Une page Comparateur',
    'Une case à cocher sur chaque produit des résultats',
    'Une barre « Comparer côte à côte »',
  ],
  permissions: [],
  notes: 'Les autres plugins peuvent maintenant ajouter leurs propres tableaux au comparateur.',
  routes: [
    {
      path: '/comparer',
      name: 'comparer',
      component: () => import('./ComparaisonView.vue'),
      meta: { titre: () => 'Comparer des produits' },
    },
  ],
  lien: { libelle: 'Comparateur', to: '/comparer' },
}
