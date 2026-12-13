import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ComparaisonView from './ComparaisonView.vue'

// Test de la page complete : adresse -> chargement -> tableau -> retrait d'un produit
const LISTE = [
  { id: '111', nom: 'Mayonnaise', marque: 'Hellmann’s', categorie: 'CONDIMENTS_SAUCES', nutriScore: 'D', nova: 4 },
  { id: '222', nom: 'Céréales', marque: 'Kellogg', categorie: 'BREAKFAST', nutriScore: 'A', nova: 1 },
]

function simulerApi() {
  const fetch = vi.fn(async (url) => {
    const id = url.match(/\/produits\/([^?]+)$/)?.[1]
    if (!id) return { ok: true, json: async () => LISTE } // liste pour la recherche
    const produit = LISTE.find((p) => p.id === id)
    return produit ? { ok: true, json: async () => produit } : { ok: false, status: 404, json: async () => ({}) }
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

async function ouvrirPage(adresse) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/comparer', name: 'comparer', component: ComparaisonView },
      { path: '/resultat', name: 'resultats', component: { template: '<p />' } },
      { path: '/produit/:id', component: { template: '<p />' } },
    ],
  })
  router.push(adresse)
  await router.isReady()

  const page = mount(ComparaisonView, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return { page, router }
}

describe('Page Comparateur', () => {
  let page

  beforeEach(() => {
    simulerApi()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    page?.unmount()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('charge les 2 produits de l’adresse et cache la recherche', async () => {
    ;({ page } = await ouvrirPage('/comparer?codes=111,222'))
    expect(page.findAll('.carte-produit h2').map((h) => h.text())).toEqual(['Mayonnaise', 'Céréales'])
    expect(page.find('.choix-produits').exists()).toBe(false)
  })

  it('propose de choisir des produits quand l’adresse n’en contient pas', async () => {
    ;({ page } = await ouvrirPage('/comparer'))
    expect(page.find('.choix-produits h2').text()).toBe('Choisissez des produits à comparer')
    // la liste de recherche s'affiche (c'est elle qui plantait avant la correction)
    expect(page.findAll('.ligne')).toHaveLength(2)
  })

  it('demande un deuxième produit quand il n’y en a qu’un', async () => {
    ;({ page } = await ouvrirPage('/comparer?codes=111'))
    expect(page.find('.choix-produits h2').text()).toBe('Ajoutez un deuxième produit')
  })

  it('retirer un produit met l’adresse à jour', async () => {
    let router
    ;({ page, router } = await ouvrirPage('/comparer?codes=111,222'))
    await page.findAll('.retirer')[0].trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.codes).toBe('222')
    expect(page.findAll('.carte-produit')).toHaveLength(1)
  })

  it('affiche un message et un bouton Réessayer si un produit est introuvable', async () => {
    ;({ page } = await ouvrirPage('/comparer?codes=111,999'))
    const alerte = page.find('[role="alert"]')
    expect(alerte.text()).toContain('La comparaison n’a pas pu être chargée')
    expect(alerte.find('button').text()).toBe('Réessayer')
  })

  it('désactive l’option « différences » avec un seul produit', async () => {
    ;({ page } = await ouvrirPage('/comparer?codes=111'))
    expect(page.find('.option input').attributes('disabled')).toBeDefined()
  })
})
