import { describe, expect, it, vi } from 'vitest'
import {
  chercherChezOpenFoodFacts,
  construireRecherches,
  estCodeBarres,
  motsCles,
  ressemblance,
  trouverCorrespondances,
} from './codeBarres'

const reponse = (donnees, ok = true) => vi.fn().mockResolvedValue({ ok, json: async () => donnees })

describe('Scanner : reconnaître un code-barres', () => {
  it('accepte les formats EAN-8, UPC-A, EAN-13 et GTIN-14', () => {
    for (const code of ['96385074', '068400662204', '3017620422003', '10068400662201']) {
      expect(estCodeBarres(code), code).toBe(true)
    }
  })

  it('refuse un id de notre base ou un texte', () => {
    expect(estCodeBarres('957302EA')).toBe(false)
    expect(estCodeBarres('1234')).toBe(false)
    expect(estCodeBarres('')).toBe(false)
  })
})

describe('Scanner : Open Food Facts', () => {
  it('lit le nom (anglais en priorité), la marque et la quantité', async () => {
    const fetch = reponse({
      status: 1,
      product: { product_name: 'Mayonnaise', product_name_en: 'Real Mayonnaise', brands: "Hellmann's, Unilever", quantity: '890 ml' },
    })
    const info = await chercherChezOpenFoodFacts('068400662204', fetch)

    expect(fetch.mock.calls[0][0]).toMatch(/^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/068400662204\.json/)
    expect(info).toMatchObject({ code: '068400662204', nom: 'Real Mayonnaise', marque: "Hellmann's", quantite: '890 ml' })
  })

  it('retourne null si le produit est inconnu', async () => {
    expect(await chercherChezOpenFoodFacts('000', reponse({ status: 0 }))).toBeNull()
  })

  it('retourne null si le produit n’a pas de nom', async () => {
    expect(await chercherChezOpenFoodFacts('000', reponse({ status: 1, product: { brands: 'X' } }))).toBeNull()
  })

  it('retourne null si le serveur répond une erreur', async () => {
    expect(await chercherChezOpenFoodFacts('000', reponse({}, false))).toBeNull()
  })
})

describe('Scanner : retrouver le produit dans notre base', () => {
  const info = { nom: 'Real Mayonnaise 890 ml', marque: "Hellmann's" }

  it('garde les mots utiles du nom', () => {
    expect(motsCles('The Original Crème Glacée 2 L')).toEqual(['creme', 'glacee'])
  })

  it('cherche d’abord deux mots qui se suivent, puis un mot seul', () => {
    expect(construireRecherches(info)).toEqual(['real mayonnaise', 'mayonnaise', 'real'])
  })

  it('donne plus de points avec la même marque', () => {
    const avecMarque = ressemblance({ nom: "Hellmann's Real Mayonnaise 890 mL", marque: "Hellmann's" }, info)
    const sansMarque = ressemblance({ nom: 'Kraft Real Mayonnaise', marque: 'Kraft' }, info)
    expect(avecMarque).toBeGreaterThan(sansMarque)
    expect(ressemblance({ nom: 'Ketchup', marque: 'Heinz' }, info)).toBe(0)
  })

  it('classe les produits trouvés du plus ressemblant au moins ressemblant', async () => {
    const rechercher = vi.fn(async (texte) => ({
      'real mayonnaise': [
        { id: '2', nom: 'Kraft Real Mayonnaise', marque: 'Kraft' },
        { id: '1', nom: "Hellmann's Real Mayonnaise 890 mL", marque: "Hellmann's" },
      ],
      mayonnaise: [
        { id: '1', nom: "Hellmann's Real Mayonnaise 890 mL", marque: "Hellmann's" }, // doublon
        { id: '3', nom: 'Mayonnaise légère', marque: 'Compliments' },
      ],
      real: [{ id: '4', nom: 'Real Fruit Juice', marque: 'Oasis' }],
    })[texte] ?? [])

    const resultats = await trouverCorrespondances(info, rechercher)
    expect(resultats.map((p) => p.id)).toEqual(['1', '2', '3', '4'])
    expect(rechercher).toHaveBeenCalledTimes(3)
  })

  it('ne garde pas les produits sans aucun mot en commun', async () => {
    const resultats = await trouverCorrespondances(info, async () => [{ id: '9', nom: 'Ketchup', marque: 'Heinz' }])
    expect(resultats).toEqual([])
  })
})
