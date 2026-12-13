import { describe, expect, it } from 'vitest'
import { formater, garderDifferences, lignesInformations, lignesNutrition, lireCodes } from './comparaison'

// Produit minimal au format de convertirProduit
const produit = (id, nutriments = {}, autres = {}) => ({
  id, nom: `Produit ${id}`, marque: '', categorieCode: '', quantite: '', nutriScore: '', nova: 0, nutriments, ...autres,
})

const ligne = (lignes, nom) => lignes.find((l) => l.nom === nom)

// En francais, toLocaleString utilise des espaces insecables : on les remplace par des espaces normaux
const espaces = (texte) => texte.replace(/[\u00a0\u202f]/g, ' ')

describe('Comparateur : lecture des codes dans l’adresse', () => {
  it('sépare les codes et retire les espaces', () => {
    expect(lireCodes(' 111 , 222 ')).toEqual(['111', '222'])
  })

  it('retire les doublons et les codes vides', () => {
    expect(lireCodes('111,,111,222')).toEqual(['111', '222'])
  })

  it('garde au maximum 2 produits', () => {
    expect(lireCodes('1,2,3,4')).toEqual(['1', '2'])
  })

  it('accepte ?codes=1&codes=2 (tableau)', () => {
    expect(lireCodes(['1', '2'])).toEqual(['1', '2'])
  })

  it('retourne une liste vide sans codes', () => {
    expect(lireCodes(undefined)).toEqual([])
    expect(lireCodes('')).toEqual([])
  })
})

describe('Comparateur : informations générales', () => {
  const lignes = lignesInformations([
    produit('111', {}, { marque: 'Heinz', categorieCode: 'CONDIMENTS_SAUCES', nutriScore: 'E', nova: 4 }),
    produit('222', {}, { marque: 'Kraft', categorieCode: 'BREAKFAST', nutriScore: 'A', nova: 1 }),
  ])

  it('donne une ligne par information, dans l’ordre', () => {
    expect(lignes.map((l) => l.nom)).toEqual(
      ['Marque', 'Catégorie', 'Quantité indiquée', 'Code-barres', 'Nutri-Score', 'Groupe NOVA'],
    )
  })

  it('traduit la catégorie et explique le groupe NOVA', () => {
    expect(ligne(lignes, 'Catégorie').cellules.map((c) => c.texte)).toEqual(['Condiments et sauces', 'Petit-déjeuner'])
    expect(ligne(lignes, 'Groupe NOVA').cellules[0].texte).toBe('4 – Aliment ultra-transformé')
  })

  it('laisse la cellule vide quand l’information manque', () => {
    expect(ligne(lignes, 'Quantité indiquée').cellules.map((c) => c.texte)).toEqual(['', ''])
  })
})

describe('Comparateur : valeurs nutritionnelles', () => {
  it('met en évidence la valeur la plus basse quand moins est mieux (sodium)', () => {
    const lignes = lignesNutrition([produit('1', { sodium: 600 }), produit('2', { sodium: 300 })])
    expect(ligne(lignes, 'Sodium').cellules.map((c) => c.extremum)).toEqual([false, true])
  })

  it('met en évidence la valeur la plus haute quand plus est mieux (protéines)', () => {
    const lignes = lignesNutrition([produit('1', { proteines: 12 }), produit('2', { proteines: 3 })])
    expect(ligne(lignes, 'Protéines').cellules.map((c) => c.extremum)).toEqual([true, false])
  })

  it('ne met rien en évidence pour les calories (ni bon ni mauvais)', () => {
    const lignes = lignesNutrition([produit('1', { calories: 100 }), produit('2', { calories: 500 })])
    expect(ligne(lignes, 'Énergie').cellules.some((c) => c.extremum)).toBe(false)
  })

  it('ne met rien en évidence si les valeurs sont égales', () => {
    const lignes = lignesNutrition([produit('1', { sucres: 5 }), produit('2', { sucres: 5 })])
    expect(ligne(lignes, 'Sucres').cellules.some((c) => c.extremum)).toBe(false)
  })

  it('ne met rien en évidence si un seul produit a la valeur', () => {
    const lignes = lignesNutrition([produit('1', { sucres: 5 }), produit('2', {})])
    expect(ligne(lignes, 'Sucres').cellules).toEqual([
      { texte: '5 g', extremum: false },
      { texte: '', extremum: false },
    ])
  })

  it('lit les noms du backend et ceux d’Open Food Facts', () => {
    const lignes = lignesNutrition([produit('1', { satures: 2 }), produit('2', { 'saturated-fat_100g': 4 })])
    expect(ligne(lignes, 'Acides gras saturés').cellules.map((c) => c.texte)).toEqual(['2 g', '4 g'])
  })

  it('cache les nutriments qu’aucun produit ne fournit', () => {
    const lignes = lignesNutrition([produit('1', { sodium: 1 }), produit('2', { sodium: 2 })])
    expect(lignes.map((l) => l.nom)).toEqual(['Sodium'])
  })

  it('formate les nombres en français', () => {
    expect(espaces(formater(1234.56, 'g'))).toBe('1 234,6 g')
    expect(espaces(formater(709.6, 'kcal'))).toBe('710 kcal')
  })
})

describe('Comparateur : afficher seulement les différences', () => {
  it('garde les lignes où les produits ne sont pas pareils', () => {
    const lignes = [
      { nom: 'Pareil', cellules: [{ texte: 'A' }, { texte: 'A' }] },
      { nom: 'Différent', cellules: [{ texte: 'A' }, { texte: 'B' }] },
    ]
    expect(garderDifferences(lignes).map((l) => l.nom)).toEqual(['Différent'])
  })
})
