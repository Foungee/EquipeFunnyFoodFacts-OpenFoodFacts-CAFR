import ComparaisonPlugin from './comparaison/index.js'

export const PLUGINS = [
  ComparaisonPlugin,
]

export const EXTENSIONS = [
  {
    id: 'favoris',
    nom: 'Favoris',
    description: 'Permet d’ajouter des produits aux favoris et de les retrouver facilement.',
    icone: 'bi-heart',
    version: '1.0.0',
  },
  {
    id: 'liste-epicerie',
    nom: 'Liste d’épicerie',
    description: 'Permet de créer et de gérer une liste de produits à acheter.',
    icone: 'bi-cart-check',
    version: '1.0.0',
  },
  {
    id: 'scanner',
    nom: 'Scanner de codes-barres',
    description: 'Permet de scanner les codes-barres des produits avec la caméra.',
    icone: 'bi-upc-scan',
    version: '1.0.0',
  },
]