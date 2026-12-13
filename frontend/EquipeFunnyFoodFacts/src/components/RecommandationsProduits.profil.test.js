import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import RecommandationsProduits from './RecommandationsProduits.vue'
import { useRecommendStore } from '../stores/recommend'
import { useProfilStore } from '../plugins/profil-allergenes/stores/profil'
import { desinstallerExtension, installerExtension } from '../plugins/gestionnaire'

// Les tests du choix aleatoire (sans profil) sont dans RecommandationsProduits.test.js.
// Ici : quand l'extension Profil allergenes est installee, le choix suit le profil.
const produits = [
  { id: '1', nom: 'Mayonnaise aux oeufs', sodium: 300, nutriScore: 'D' },
  { id: '2', nom: 'Yogourt grec', sodium: 40, nutriScore: 'B' },
  { id: '3', nom: 'Craquelins', sodium: 450, nutriScore: 'C' },
  { id: '4', nom: 'Bretzels', sodium: 900, nutriScore: 'D' },
  { id: '5', nom: 'Pommes', sodium: 0, nutriScore: 'A' },
  { id: '6', nom: 'Biscottes', sodium: 200, nutriScore: 'B' },
]

describe('Recommandations liées au profil allergènes', () => {
  let pinia
  let composant

  beforeEach(() => {
    localStorage.clear()
    pinia = createPinia()
    setActivePinia(pinia)
    vi.stubGlobal('fetch', vi.fn(async (url) => ({
      ok: true,
      // on renvoie la liste une seule fois (pour l'unite g) pour eviter les doublons
      json: async () => (url.includes('unite=ml') ? [] : produits),
    })))
  })

  afterEach(() => {
    composant?.unmount()
    composant = undefined
    desinstallerExtension('profil-allergenes')
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  async function afficher() {
    composant = mount(RecommandationsProduits, {
      global: { plugins: [pinia], stubs: { RouterLink: true } },
    })
    await flushPromises()
  }

  const noms = () => composant.findAll('article h3').map((h) => h.text())

  it('garde le choix aléatoire quand l’extension n’est pas installée', async () => {
    useRecommendStore().compteurs = { SNACKS: 2 }
    useProfilStore().changerLimite('sodium', 500)
    await afficher()

    expect(fetch.mock.calls[0][0]).toContain('/produits/categorie?categorie=SNACKS')
    expect(composant.find('h2').text()).toBe('À découvrir pour vous')
  })

  it('garde le choix aléatoire quand le profil est vide', async () => {
    installerExtension('profil-allergenes')
    useRecommendStore().compteurs = { SNACKS: 2 }
    await afficher()

    expect(fetch.mock.calls[0][0]).toContain('/produits/categorie?categorie=SNACKS')
  })

  it('choisit selon le profil quand l’extension est installée et le profil rempli', async () => {
    installerExtension('profil-allergenes')
    const profil = useProfilStore()
    profil.basculerAllergene('Oeufs')
    profil.changerLimite('sodium', 500)
    useRecommendStore().compteurs = { SNACKS: 2 }
    await afficher()

    // l'API avec nutriments, dans la categorie preferee
    const adresses = fetch.mock.calls.map(([url]) => url)
    expect(adresses.every((u) => u.includes('/produits?') && u.includes('categorie=SNACKS'))).toBe(true)
    expect(adresses.some((u) => u.includes('unite=g'))).toBe(true)

    expect(composant.find('h2').text()).toBe('Choisis pour votre profil')
    expect(composant.find('.sous-titre').text()).toContain('sans Oeufs · sodium max 500 mg')

    // pas d'oeufs, pas plus de 500 mg de sodium, les moins sales en premier
    expect(noms()).toEqual(['Pommes', 'Yogourt grec', 'Biscottes', 'Craquelins'])
  })

  it('recommande même sans historique de catégorie quand le profil est rempli', async () => {
    installerExtension('profil-allergenes')
    useProfilStore().changerLimite('sodium', 100)
    await afficher()

    expect(fetch).toHaveBeenCalled()
    expect(fetch.mock.calls[0][0]).not.toContain('categorie=')
    expect(noms()).toEqual(['Pommes', 'Yogourt grec'])
  })

  it('affiche un message quand aucun produit ne correspond', async () => {
    installerExtension('profil-allergenes')
    useProfilStore().changerLimite('sodium', 0.0001)
    useProfilStore().basculerAllergene('Oeufs')
    fetch.mockImplementation(async () => ({ ok: true, json: async () => [produits[0]] }))
    await afficher()

    expect(composant.text()).toContain('Aucun produit ne correspond à votre profil')
  })

  it('affiche le message d’erreur habituel si le serveur ne répond pas', async () => {
    installerExtension('profil-allergenes')
    useProfilStore().changerLimite('sodium', 500)
    fetch.mockResolvedValue({ ok: false })
    await afficher()

    expect(composant.text()).toContain('Les recommandations sont temporairement indisponibles.')
  })
})
