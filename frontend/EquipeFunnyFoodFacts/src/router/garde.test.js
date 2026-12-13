import { beforeEach, describe, expect, it, vi } from 'vitest'

// La garde du routeur bloque la page d'un plugin desactive ou non installe
// et renvoie vers la page Fonctionnalites avec ?indisponible=<id>.
async function chargerRouteur(extensions = {}, plugins = {}) {
  localStorage.clear()
  localStorage.setItem('application-extensions', JSON.stringify(extensions))
  localStorage.setItem('application-plugins', JSON.stringify(plugins))
  vi.resetModules()
  const { default: router } = await import('./index.js')
  return router
}

async function aller(router, chemin) {
  await router.push(chemin)
  return router.currentRoute.value
}

describe('Garde du routeur', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }))
  })

  it('laisse ouvrir une page normale', async () => {
    const router = await chargerRouteur()
    expect((await aller(router, '/produits')).path).toBe('/produits')
  })

  it('laisse ouvrir le comparateur quand il est actif', async () => {
    const router = await chargerRouteur()
    expect((await aller(router, '/comparer')).path).toBe('/comparer')
  })

  it('bloque le comparateur quand il est désactivé', async () => {
    const router = await chargerRouteur({}, { comparaison: false })
    const route = await aller(router, '/comparer?codes=1,2')
    expect(route.name).toBe('plugins')
    expect(route.query.indisponible).toBe('comparaison')
  })

  it('bloque la page d’une extension non installée', async () => {
    const router = await chargerRouteur()
    const route = await aller(router, '/favoris')
    expect(route.name).toBe('plugins')
    expect(route.query.indisponible).toBe('favoris')
  })

  it('bloque la page d’une extension installée mais désactivée', async () => {
    const router = await chargerRouteur({ scanner: { installe: true, actif: false } })
    expect((await aller(router, '/scanner')).query.indisponible).toBe('scanner')
  })

  it('laisse ouvrir la page d’une extension installée et active', async () => {
    const router = await chargerRouteur({ 'profil-allergenes': { installe: true, actif: true } })
    expect((await aller(router, '/profil')).path).toBe('/profil')
  })
})
