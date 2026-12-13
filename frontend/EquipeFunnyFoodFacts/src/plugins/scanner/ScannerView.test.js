import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import ScannerView from './ScannerView.vue'

// La camera n'existe pas dans les tests : on verifie la recherche par code tape a la main.
// Notre base : id internes (« 957302EA »). Open Food Facts : codes-barres.
const NOTRE_BASE = {
  '957302EA': { nom: 'Compliments 0% Greek Yogurt Blueberry 4 x 100 g', marque: 'Compliments', categorie: 'DAIRY' },
}
const LISTE = [
  { id: '957302EA', nom: 'Compliments 0% Greek Yogurt Blueberry 4 x 100 g', marque: 'Compliments' },
  { id: '111111EA', nom: 'Oikos Greek Yogurt Vanilla', marque: 'Oikos' },
]
const OPEN_FOOD_FACTS = {
  '0068100084245': { status: 1, product: { product_name_en: 'Greek Yogurt Blueberry', brands: 'Compliments' } },
}

function simulerApis() {
  const fetch = vi.fn(async (url) => {
    const off = url.match(/openfoodfacts\.org\/api\/v2\/product\/(\d+)\.json/)
    if (off) return { ok: true, json: async () => OPEN_FOOD_FACTS[off[1]] ?? { status: 0 } }

    const direct = url.match(/\/produits\/([^?]+)$/)
    if (direct) {
      const produit = NOTRE_BASE[decodeURIComponent(direct[1])]
      return produit ? { ok: true, json: async () => produit } : { ok: false, status: 404, json: async () => ({}) }
    }

    const recherche = new URL(url).searchParams.get('recherche')?.toLowerCase() ?? ''
    return { ok: true, json: async () => LISTE.filter((p) => p.nom.toLowerCase().includes(recherche)) }
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

async function chercher(page, code) {
  await page.find('#code-manuel').setValue(code)
  await page.find('.saisie-manuelle').trigger('submit')
  await flushPromises()
}

describe('Page Scanner : recherche par code', () => {
  let page
  let fetch

  beforeEach(() => {
    localStorage.clear()
    fetch = simulerApis()
    page = mount(ScannerView, {
      global: { plugins: [createPinia()], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
    })
  })

  afterEach(() => {
    page.unmount()
    vi.unstubAllGlobals()
  })

  it('trouve directement un produit avec son id de notre base', async () => {
    await chercher(page, '957302EA')
    expect(page.find('.carte-produit h2').text()).toContain('Greek Yogurt Blueberry')
    expect(page.find('.carte-produit a').attributes('href')).toBe('/produit/957302EA')
    // pas besoin d'Open Food Facts
    expect(fetch.mock.calls.some(([url]) => url.includes('openfoodfacts'))).toBe(false)
  })

  it('reconnaît un code-barres avec Open Food Facts et propose les produits semblables', async () => {
    await chercher(page, '0068100084245')

    expect(page.find('.carte-off h2').text()).toBe('Greek Yogurt Blueberry')
    const liens = page.findAll('.correspondance')
    expect(liens[0].attributes('href')).toBe('/produit/957302EA') // meme marque, plus de mots communs
    expect(liens.map((l) => l.attributes('href'))).toContain('/produit/111111EA')
  })

  it('explique quand le code n’est nulle part', async () => {
    await chercher(page, '0000000000000')
    expect(page.find('[role="alert"]').text()).toContain('ni dans notre base, ni sur Open Food Facts')
  })

  it('garde les produits trouvés dans les scans récents', async () => {
    await chercher(page, '957302EA')
    expect(page.find('.historique').text()).toContain('Greek Yogurt Blueberry')
    expect(JSON.parse(localStorage.getItem('application-scanner-historique'))[0].id).toBe('957302EA')
  })

  it('explique pourquoi la caméra est bloquée sur une page non sécurisée', async () => {
    const original = window.isSecureContext
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true })

    await page.find('.zone-camera .bouton.principal').trigger('click')
    expect(page.find('.message-erreur').text()).toContain('n’est pas sécurisée')

    Object.defineProperty(window, 'isSecureContext', { value: original, configurable: true })
  })
})
