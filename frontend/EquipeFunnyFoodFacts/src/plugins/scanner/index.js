// Extension installable : scanner de codes-barres.
export default {
  id: 'scanner',
  nom: 'Scanner de codes-barres',
  resume: 'Trouvez un produit en scannant son code-barres.',
  description:
    'Utilisez la caméra de votre appareil pour lire le code-barres d’un produit. Comme notre base '
    + 'n’a pas de codes-barres, le produit est identifié avec Open Food Facts, puis on vous propose '
    + 'les produits semblables de notre base. Sans caméra, vous pouvez taper le code à la main.',
  icone: 'bi-upc-scan',
  couleur: '#2c6e8f',
  categorie: 'Outils',
  auteur: 'Équipe FunnyFoodFacts',
  version: '1.1.0',
  ajouts: [
    'Une page Scanner',
    'L’identification des codes-barres avec Open Food Facts',
    'Un historique des scans récents',
  ],
  permissions: [
    { icone: 'bi-camera', texte: 'Caméra (demandée seulement quand vous démarrez le scan)' },
    { icone: 'bi-globe2', texte: 'Connexion à l’API publique d’Open Food Facts (code-barres seulement)' },
    { icone: 'bi-hdd', texte: 'Stockage local du navigateur (historique des scans)' },
  ],
  notes: 'Les codes-barres sont maintenant reconnus grâce à Open Food Facts. Message clair si la caméra est bloquée (page non sécurisée).',
  routes: [
    {
      path: '/scanner',
      name: 'scanner',
      component: () => import('./ScannerView.vue'),
      meta: { titre: () => 'Scanner un produit' },
    },
  ],
  lien: { libelle: 'Scanner', to: '/scanner' },
}
