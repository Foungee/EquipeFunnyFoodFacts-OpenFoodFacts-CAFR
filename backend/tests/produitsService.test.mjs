import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../controllers/dbController.mjs', () => ({
  query: vi.fn(),
}))

import { getProductById, trouverProduitsParCategorie, getAllProducts, countProductByCategorie } from '../services/produitsService.mjs'
import { query } from '../controllers/dbController.mjs'

beforeEach(() => {
  vi.resetAllMocks()
})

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