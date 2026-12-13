import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

// Le gestionnaire lit le localStorage au moment ou il est importe.
// Pour simuler un nouveau chargement de la page, on remet les modules a zero
// et on l'importe de nouveau apres avoir prepare le localStorage.
async function chargerGestionnaire({ plugins, extensions } = {}) {
  localStorage.clear()
  if (plugins) localStorage.setItem('application-plugins', JSON.stringify(plugins))
  if (extensions) localStorage.setItem('application-extensions', JSON.stringify(extensions))
  vi.resetModules()
  return import('./gestionnaire')
}

const lireStockage = (cle) => JSON.parse(localStorage.getItem(cle))

describe('Gestionnaire : plugins intégrés', () => {
  let g

  beforeEach(async () => {
    g = await chargerGestionnaire()
  })

  it('active la comparaison par défaut', () => {
    expect(g.estPluginActif('comparaison')).toBe(true)
    expect(g.estFonctionnaliteDisponible('comparaison')).toBe(true)
  })

  it('désactive puis réactive un plugin', () => {
    g.basculerPlugin('comparaison')
    expect(g.estPluginActif('comparaison')).toBe(false)

    g.basculerPlugin('comparaison')
    expect(g.estPluginActif('comparaison')).toBe(true)
  })

  it('sauvegarde le choix dans le localStorage', () => {
    g.basculerPlugin('comparaison')
    expect(lireStockage('application-plugins')).toEqual({ comparaison: false })
  })

  it('relit le choix au prochain chargement de la page', async () => {
    g = await chargerGestionnaire({ plugins: { comparaison: false } })
    expect(g.estPluginActif('comparaison')).toBe(false)
  })

  it('ignore un id inconnu sans planter', () => {
    expect(() => g.basculerPlugin('inexistant')).not.toThrow()
    expect(g.estPluginActif('inexistant')).toBe(false)
  })

  it('revient aux valeurs par défaut si le localStorage est corrompu', async () => {
    localStorage.setItem('application-plugins', '{pas du json')
    vi.resetModules()
    g = await import('./gestionnaire')
    expect(g.estPluginActif('comparaison')).toBe(true)
  })
})

describe('Gestionnaire : extensions', () => {
  let g

  beforeEach(async () => {
    g = await chargerGestionnaire()
  })

  it('n’installe aucune extension par défaut', () => {
    expect(g.obtenirExtensions().every((e) => !e.installe && !e.actif)).toBe(true)
    expect(g.estFonctionnaliteDisponible('favoris')).toBe(false)
  })

  it('installe et active une extension en une seule étape', () => {
    g.installerExtension('favoris')
    expect(g.estExtensionInstallee('favoris')).toBe(true)
    expect(g.estExtensionActive('favoris')).toBe(true)
    expect(g.estFonctionnaliteDisponible('favoris')).toBe(true)
    expect(lireStockage('application-extensions').favoris).toEqual({ installe: true, actif: true })
  })

  it('ne peut pas activer une extension qui n’est pas installée', () => {
    g.basculerExtension('scanner')
    expect(g.estExtensionActive('scanner')).toBe(false)
  })

  it('une extension installée mais désactivée n’est pas disponible', () => {
    g.installerExtension('scanner')
    g.basculerExtension('scanner')
    expect(g.estExtensionInstallee('scanner')).toBe(true)
    expect(g.estFonctionnaliteDisponible('scanner')).toBe(false)
  })

  it('désinstaller retire aussi l’activation', () => {
    g.installerExtension('scanner')
    g.desinstallerExtension('scanner')
    expect(g.estExtensionInstallee('scanner')).toBe(false)
    expect(g.estExtensionActive('scanner')).toBe(false)
  })

  it('relit les extensions au prochain chargement de la page', async () => {
    g = await chargerGestionnaire({ extensions: { favoris: { installe: true, actif: false } } })
    expect(g.estExtensionInstallee('favoris')).toBe(true)
    expect(g.estFonctionnaliteDisponible('favoris')).toBe(false)
  })
})

describe('Gestionnaire : liens du menu', () => {
  it('montre seulement les fonctionnalités disponibles qui ont un lien', async () => {
    const g = await chargerGestionnaire()
    const liens = g.obtenirLiensNavigation()
    expect(liens.value.map((l) => l.id)).toEqual(['comparaison'])

    g.installerExtension('favoris')
    g.installerExtension('alternatives') // pas de page, donc pas de lien
    expect(liens.value.map((l) => l.id)).toEqual(['comparaison', 'favoris'])
    expect(liens.value[1]).toMatchObject({ to: '/favoris', libelle: 'Favoris', icone: 'bi-heart' })
  })

  it('retire le lien quand on désactive', async () => {
    const g = await chargerGestionnaire()
    const liens = g.obtenirLiensNavigation()
    g.basculerPlugin('comparaison')
    await nextTick()
    expect(liens.value).toEqual([])
  })
})

describe('Gestionnaire : zones d’extension', () => {
  it('ne donne rien pour une zone si aucun plugin n’y contribue', async () => {
    const g = await chargerGestionnaire()
    expect(g.obtenirContributions('actions-produit').value).toEqual([])
  })

  it('ajoute les contributions des extensions disponibles seulement', async () => {
    const g = await chargerGestionnaire()
    const actions = g.obtenirContributions('actions-produit')
    const badges = g.obtenirContributions('badges-produit')

    g.installerExtension('favoris')
    expect(actions.value.map((c) => c.fonctionnalite)).toEqual(['favoris'])
    expect(badges.value).toEqual([])

    g.installerExtension('profil-allergenes')
    expect(badges.value.map((c) => c.fonctionnalite)).toEqual(['profil-allergenes'])

    g.basculerExtension('favoris')
    expect(actions.value).toEqual([])
  })

  it('donne une clé unique à chaque contribution', async () => {
    const g = await chargerGestionnaire({
      extensions: {
        favoris: { installe: true, actif: true },
        'profil-allergenes': { installe: true, actif: true },
        alternatives: { installe: true, actif: true },
      },
    })
    const cles = ['actions-produit', 'badges-produit', 'fiche-produit', 'comparaison-tableaux']
      .flatMap((zone) => g.obtenirContributions(zone).value.map((c) => c.cle))
    expect(cles).toHaveLength(4)
    expect(new Set(cles).size).toBe(cles.length)
  })

  it('transmet les données de la contribution (ex. tableau du comparateur)', async () => {
    const g = await chargerGestionnaire({ extensions: { 'profil-allergenes': { installe: true, actif: true } } })
    const [tableau] = g.obtenirContributions('comparaison-tableaux').value
    expect(tableau.titre).toBe('Compatibilité avec votre profil')
    expect(typeof tableau.lignes).toBe('function')
    expect(tableau.fonctionnalite).toBe('profil-allergenes')
  })
})
