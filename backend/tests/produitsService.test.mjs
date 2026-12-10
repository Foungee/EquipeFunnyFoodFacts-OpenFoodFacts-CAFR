import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../controllers/dbController.mjs', () => ({
  query: vi.fn(),
}))

import { 
  getProductById, 
  trouverProduitsParCategorie, 
  getAllProducts, 
  countProductByCategorie, 
  trouverProduits } 
  from '../services/produitsService.mjs'
import { query } from '../controllers/dbController.mjs'

beforeEach(() => {
  vi.resetAllMocks()
})

function paramsBienIndexes(requete, params) {
  const refs = [...requete.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]))
  return refs.every((n, i) => n === i + 1) && refs.length === params.length
}

describe('trouverProduitParCategorie', () => {

  it('appelle query avec la bonne requête et la catégorie, et retourne le produit mappé', async () => {
    
    query.mockResolvedValue([{
      nom: 'Lait', marque: 'Brand', prix: 2.5,
      categorie: 'DAIRY', nutriScore: 'b',
      calories: 52, proteines: 0.3, sodium: 1,
    }])
    
    const resultat = await trouverProduitsParCategorie({ categorie: 'DAIRY' })

    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM my_db.main.metadata'),
      ['DAIRY'],
    )
    expect(resultat).toEqual([{
      nom: 'Lait', marque: 'Brand', prix: 2.5,
      categorie: 'DAIRY', nutriScore: 'b',
      calories: 52, proteines: 0.3, sodium: 1,
    }])
  })


  it('retourne null si aucun produit ne correspond', async () => {
    query.mockResolvedValue([])
    expect(await trouverProduitsParCategorie('absent')).toEqual([])
  })

  it('propage une erreur si la base plante', async () => {
    query.mockRejectedValue(new Error('boom'))
    await expect(trouverProduitsParCategorie('x')).rejects.toThrow('boom')
  })
})

describe('getProductById', () => {
  it('appelle query avec la bonne requête et l\'id, et retourne le produit mappé', async () => {
    query.mockResolvedValue([{
      nom: 'Pomme', marque: 'Brand', prix: 2.5,
      categorie: 'fruits', nutriScore: 'b',
      calories: 52, proteines: 0.3, sodium: 1,
    }])

    const resultat = await getProductById('ext-123')

    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM my_db.main.metadata'),
      ['ext-123'],
    )

    expect(resultat).toEqual({
      nom: 'Pomme', marque: 'Brand', prix: 2.5,
      categorie: 'fruits', nutriScore: 'b',
      calories: 52, proteines: 0.3, sodium: 1,
    })
  })

  it('retourne null si aucun produit ne correspond', async () => {
    query.mockResolvedValue([])
    expect(await getProductById('absent')).toBeNull()
  })

  it('propage une erreur si la base plante', async () => {
    query.mockRejectedValue(new Error('boom'))
    await expect(getProductById('x')).rejects.toThrow('boom')
  })
})

describe('getAllProducts', ()=>{

  it('appelle query avec la bonne requete et retourne la liste de produits', async () => {
  
    const mockProduits = [
    { id: 1, nom: 'Pomme', categorie: 'PRODUCE' },
    { id: 2, nom: 'Lait', categorie: 'DAIRY' },
    ]

    query.mockResolvedValue(mockProduits)

    const resultat = await getAllProducts()

    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM my_db.main.metadata'))
    
    expect(resultat).toEqual(mockProduits)
    })

  it('retourne null si aucun produit ne correspond', async () => {
    query.mockResolvedValue([])
    expect(await getAllProducts()).toEqual([])
  })

  it('propage une erreur si la base plante', async () => {
    query.mockRejectedValue(new Error('boom'))
    await expect(getAllProducts()).rejects.toThrow('boom')
  })
})

describe('countProductsByCategorie', ()=>{

  it('appelle la fonction et retourne le nombre par catégorie', async () => {
    const mockProduits = [
      {	code :	"ALCOHOLIC_BEVERAGES", nombre:	"10"},
      {	code :	"BAKERY", nombre:	"68"}
    ]

    query.mockResolvedValue(mockProduits)

    const resultat = await countProductByCategorie()

    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('GROUP BY s.taxonomy'))

    expect(resultat).toEqual(mockProduits)
  })


 it('retourne null si il n\'y a pas de produits', async () => {
    query.mockResolvedValue([])
    expect(await countProductByCategorie()).toEqual([])
  })

  it('propage une erreur si la base plante', async () => {
    query.mockRejectedValue(new Error('boom'))
    await expect(countProductByCategorie()).rejects.toThrow('boom')
  })

})

describe('trouverProduits', ()=>{
  it('défauts : pas de filtre, tri titre ASC, LIMIT 15', async () => {
    query.mockResolvedValue([])
    await trouverProduits({})

    const [requete, params] = query.mock.calls[0]
    expect(requete).toContain('WHERE 1=1')
    expect(requete).toContain('ORDER BY m.title ASC NULLS LAST')
    expect(requete).toMatch(/LIMIT \$\d+$/)
    expect(params.length).toBe(1)
    expect(params[0]).toBe(15)
  })

   it('recherche → ILIKE avec %...% et param indexé', async () => {
    query.mockResolvedValue([])
    await trouverProduits({ recherche: 'nutella' })

    const [requete, params] = query.mock.calls[0]
    expect(requete).toContain(`AND m.title ILIKE $1`)
    expect(params[0]).toBe('%nutella%')
    expect(paramsBienIndexes(requete, params)).toBe(true)
  })

  it('combinaison recherche + nutriScore + categorie → ordre des $n cohérent', async () => {
    query.mockResolvedValue([])
    await trouverProduits({ recherche: 'x', nutriScore: 'b', categorie: 'fruits' })

    const [requete, params] = query.mock.calls[0]
    expect(requete).toContain('ILIKE $1')
    expect(requete).toContain('s.nutri_score_status = $2')
    expect(requete).toContain('s.taxonomy = $3')
    expect(paramsBienIndexes(requete, params)).toBe(true)
  })

it('unité : g par défaut, ml quand demandé — bonnes colonnes nutriments', async () => {
  query.mockResolvedValue([])
  await trouverProduits({}) 
  const [requeteG] = query.mock.calls[0]

  query.mockClear()
  query.mockResolvedValue([])
  await trouverProduits({ unite: 'ml' })
  const [requeteMl] = query.mock.calls[0]

  expect(requeteG).toContain('n.sodium_mg_per_100g')
  expect(requeteG).toContain("'g' AS unite")
  expect(requeteG).toContain('AND n.calories_per_100g IS NOT NULL')

  expect(requeteMl).toContain('n.sodium_mg_per_100ml')
  expect(requeteMl).toContain("'ml' AS unite")
  expect(requeteMl).toContain('AND n.calories_per_100ml IS NOT NULL')
})
})