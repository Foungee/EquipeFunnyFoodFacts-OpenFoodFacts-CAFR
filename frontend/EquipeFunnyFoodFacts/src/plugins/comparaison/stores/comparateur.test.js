import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useComparateurStore } from './comparateur'

// Le backend renvoie un produit SANS son id (c'est l'id de l'adresse qui compte)
const PRODUITS = {
  111: { nom: 'Mayonnaise', marque: 'Hellmann’s', categorie: 'CONDIMENTS_SAUCES', sodium: 620 },
  222: { nom: 'Céréales', marque: 'Kellogg', categorie: 'BREAKFAST', sodium: 280 },
}

function simulerApi(reponse = (id) => PRODUITS[id]) {
  const fetch = vi.fn(async (url) => {
    const id = decodeURIComponent(url.split('/produits/')[1])
    const donnees = reponse(id)
    return donnees === undefined
      ? { ok: false, status: 404, json: async () => ({}) }
      : { ok: true, json: async () => donnees }
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('Store du comparateur', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useComparateurStore()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('n’appelle pas l’API quand il n’y a aucun code', async () => {
    const fetch = simulerApi()
    await store.charger([])
    expect(fetch).not.toHaveBeenCalled()
    expect(store.produits).toEqual([])
  })

  it('charge chaque produit et garde l’ordre des codes', async () => {
    const fetch = simulerApi()
    await store.charger(['222', '111'])
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(store.produits.map((p) => p.nom)).toEqual(['Céréales', 'Mayonnaise'])
  })

  it('remet l’id de l’adresse sur le produit', async () => {
    simulerApi()
    await store.charger(['111'])
    expect(store.produits[0]).toMatchObject({ id: '111', categorieCode: 'CONDIMENTS_SAUCES' })
    expect(store.produits[0].nutriments.sodium).toBe(620)
  })

  it('encode les codes dans l’adresse', async () => {
    const fetch = simulerApi(() => ({ nom: 'X' }))
    await store.charger(['a b/c'])
    expect(fetch.mock.calls[0][0]).toMatch(/\/produits\/a%20b%2Fc$/)
  })

  it('accepte une réponse en tableau ou dans { produit }', async () => {
    simulerApi((id) => (id === '111' ? [PRODUITS[111]] : { produit: PRODUITS[222] }))
    await store.charger(['111', '222'])
    expect(store.produits.map((p) => p.nom)).toEqual(['Mayonnaise', 'Céréales'])
  })

  it('affiche une erreur si un des produits est introuvable', async () => {
    simulerApi()
    await store.charger(['111', '999'])
    expect(store.erreur).toMatch(/Impossible de charger/)
    expect(store.produits).toEqual([])
    expect(store.chargement).toBe(false)
  })

  it('affiche une erreur si la réponse est vide', async () => {
    simulerApi(() => null)
    await store.charger(['111'])
    expect(store.erreur).not.toBe('')
  })

  it('efface l’ancienne erreur au prochain chargement', async () => {
    simulerApi()
    await store.charger(['999'])
    await store.charger(['111'])
    expect(store.erreur).toBe('')
    expect(store.produits).toHaveLength(1)
  })
})
