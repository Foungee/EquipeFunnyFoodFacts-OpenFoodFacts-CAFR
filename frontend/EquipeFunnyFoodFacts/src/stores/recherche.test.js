import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRechercheStore } from './recherche'

// Produits tels que renvoyes par le backend (avant conversion)
const reponseApi = [
  { id: '1', nom: 'Mayonnaise', marque: 'Hellmann’s', categorie: 'CONDIMENTS_SAUCES', nutriScore: 'D', nova: 4 },
  { id: '2', nom: 'Céréales', marque: 'Kellogg', categorie: 'BREAKFAST', nutriScore: 'A', nova: 1 },
  { id: '3', nom: 'Biscuits', marque: 'Kellogg', categorie: 'SNACKS', nutriScore: 'E', nova: 4 },
  { id: '2', nom: 'Céréales', marque: 'Kellogg', categorie: 'BREAKFAST', nutriScore: 'A', nova: 1 }, // doublon
  { nom: 'Sans id, doit être ignoré' },
  null,
]

function simulerApi(donnees = reponseApi, ok = true) {
  const fetch = vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => donnees })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('Store de recherche : chargement', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useRechercheStore()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('appelle l’API avec le texte recherché', async () => {
    const fetch = simulerApi()
    await store.charger('mayo')
    const url = new URL(fetch.mock.calls[0][0])
    expect(url.pathname).toBe('/produits')
    expect(url.searchParams.get('recherche')).toBe('mayo')
  })

  it('n’envoie pas de paramètre recherche quand le texte est vide', async () => {
    const fetch = simulerApi()
    await store.charger('')
    expect(new URL(fetch.mock.calls[0][0]).searchParams.has('recherche')).toBe(false)
  })

  it('convertit les produits, retire les doublons et ceux sans id', async () => {
    simulerApi()
    await store.charger('')
    expect(store.produits.map((p) => p.id)).toEqual(['1', '2', '3'])
    expect(store.produits[0]).toMatchObject({ nom: 'Mayonnaise', categorieCode: 'CONDIMENTS_SAUCES' })
  })

  it('gère l’état de chargement', async () => {
    simulerApi()
    const promesse = store.charger('')
    expect(store.chargement).toBe(true)
    await promesse
    expect(store.chargement).toBe(false)
  })

  it('affiche un message si le serveur répond une erreur', async () => {
    simulerApi([], false)
    await store.charger('')
    expect(store.erreur).toMatch(/Impossible de charger/)
    expect(store.produits).toEqual([])
    expect(store.chargement).toBe(false)
  })

  it('affiche un message si la réponse n’est pas une liste', async () => {
    simulerApi({ message: 'oups' })
    await store.charger('')
    expect(store.erreur).not.toBe('')
  })

  it('vide la sélection et les marques quand le texte change', async () => {
    simulerApi()
    await store.charger('')
    store.basculerSelection('1')
    store.basculer('marques', 'kellogg')

    await store.charger('autre chose')
    expect(store.selection).toEqual([])
    expect(store.filtres.marques).toEqual([])
  })
})

describe('Store de recherche : filtres et tri', () => {
  let store

  beforeEach(async () => {
    setActivePinia(createPinia())
    store = useRechercheStore()
    simulerApi()
    await store.charger('')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('filtre par Nutri-Score et retire le filtre au 2e clic', () => {
    store.choisirNutriScore('A')
    expect(store.resultats.map((p) => p.id)).toEqual(['2'])

    store.choisirNutriScore('A')
    expect(store.resultats).toHaveLength(3)
  })

  it('filtre par groupe NOVA', () => {
    store.choisirNova(4)
    expect(store.resultats.map((p) => p.id)).toEqual(['1', '3'])
  })

  it('filtre par catégorie et par marque', () => {
    store.basculer('categories', 'BREAKFAST')
    store.basculer('categories', 'SNACKS')
    expect(store.resultats.map((p) => p.id)).toEqual(['2', '3'])

    store.basculer('marques', 'kellogg')
    store.basculer('categories', 'SNACKS') // retire SNACKS
    expect(store.resultats.map((p) => p.id)).toEqual(['2'])
  })

  it('compte les filtres actifs et les efface', () => {
    store.choisirNutriScore('E')
    store.choisirNova(4)
    store.basculer('categories', 'SNACKS')
    expect(store.nbFiltres).toBe(3)

    store.effacerFiltres()
    expect(store.nbFiltres).toBe(0)
    expect(store.resultats).toHaveLength(3)
  })

  it('compte les produits par Nutri-Score et par catégorie', () => {
    expect(store.comptes.nutri).toMatchObject({ A: 1, D: 1, E: 1 })
    expect(store.comptes.categories.BREAKFAST).toBe(1)
  })

  it('trie par nom, par Nutri-Score, ou garde l’ordre de l’API', () => {
    store.tri = 'nom'
    expect(store.resultats.map((p) => p.nom)).toEqual(['Biscuits', 'Céréales', 'Mayonnaise'])

    store.tri = 'nutriscore'
    expect(store.resultats.map((p) => p.nutriScore)).toEqual(['A', 'D', 'E'])

    store.tri = 'pertinence'
    expect(store.resultats.map((p) => p.id)).toEqual(['1', '2', '3'])
  })
})

describe('Store de recherche : sélection pour la comparaison', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useRechercheStore()
  })

  it('ajoute puis retire un produit', () => {
    store.basculerSelection('1')
    expect(store.selection).toEqual(['1'])
    store.basculerSelection('1')
    expect(store.selection).toEqual([])
  })

  it('bloque à 2 produits', () => {
    store.basculerSelection('1')
    store.basculerSelection('2')
    store.basculerSelection('3')
    expect(store.selection).toEqual(['1', '2'])
    expect(store.selectionPleine).toBe(true)
  })

  it('libère une place quand on retire un produit', () => {
    store.basculerSelection('1')
    store.basculerSelection('2')
    store.basculerSelection('1')
    store.basculerSelection('3')
    expect(store.selection).toEqual(['2', '3'])
  })
})
