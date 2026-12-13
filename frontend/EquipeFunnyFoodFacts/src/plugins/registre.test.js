import { describe, expect, it } from 'vitest'
import { EXTENSIONS, PLUGINS, routesDesPlugins } from './registre'

// Ces tests verifient que chaque plugin respecte le « contrat » attendu par
// la page Fonctionnalites, le routeur et les zones d'extension.
// Si quelqu'un ajoute un plugin incomplet, un de ces tests echoue.

const TOUS = [...PLUGINS, ...EXTENSIONS]
const ZONES_COMPOSANTS = ['actions-produit', 'badges-produit', 'fiche-produit']
const ZONES = [...ZONES_COMPOSANTS, 'comparaison-tableaux', 'recommandations']

describe('Registre des plugins', () => {
  it('contient la comparaison comme plugin intégré', () => {
    expect(PLUGINS.map((p) => p.id)).toEqual(['comparaison'])
  })

  it('contient les 4 extensions', () => {
    expect(EXTENSIONS.map((e) => e.id).sort()).toEqual(['alternatives', 'favoris', 'profil-allergenes', 'scanner'])
  })

  it('n’a pas deux plugins avec le même id', () => {
    const ids = TOUS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(TOUS.map((p) => [p.id, p]))('%s a toutes les informations affichées', (_id, plugin) => {
    for (const champ of ['nom', 'resume', 'description', 'icone', 'couleur', 'categorie', 'auteur', 'version']) {
      expect(plugin[champ], champ).toBeTruthy()
    }
    expect(plugin.version).toMatch(/^\d+\.\d+\.\d+$/)
    expect(plugin.icone).toMatch(/^bi-/)
    expect(Array.isArray(plugin.ajouts)).toBe(true)
    expect(Array.isArray(plugin.permissions)).toBe(true)
  })

  it.each(TOUS.map((p) => [p.id, p]))('%s déclare seulement des zones connues', (_id, plugin) => {
    for (const zone of Object.keys(plugin.contributions ?? {})) {
      expect(ZONES).toContain(zone)
    }
  })

  it('chaque contribution de composant fournit un composant', () => {
    for (const plugin of TOUS) {
      for (const zone of ZONES_COMPOSANTS) {
        for (const contribution of plugin.contributions?.[zone] ?? []) {
          expect(contribution.composant, `${plugin.id} / ${zone}`).toBeTruthy()
        }
      }
    }
  })

  it('chaque tableau du comparateur a un titre et une fonction lignes', () => {
    const tableaux = TOUS.flatMap((p) => p.contributions?.['comparaison-tableaux'] ?? [])
    expect(tableaux.length).toBeGreaterThan(0)
    for (const tableau of tableaux) {
      expect(tableau.titre).toBeTruthy()
      expect(typeof tableau.lignes).toBe('function')
    }
  })

  it('chaque stratégie de recommandation fournit tout ce que l’accueil utilise', () => {
    const strategies = TOUS.flatMap((p) => p.contributions?.recommandations ?? [])
    expect(strategies.length).toBeGreaterThan(0)
    for (const strategie of strategies) {
      expect(strategie.titre).toBeTruthy()
      for (const fonction of ['estActive', 'description', 'chemins', 'choisir']) {
        expect(typeof strategie[fonction], fonction).toBe('function')
      }
    }
  })

  it('un plugin avec un lien de menu a une page qui correspond', () => {
    for (const plugin of TOUS.filter((p) => p.lien)) {
      const chemins = (plugin.routes ?? []).map((r) => r.path)
      expect(chemins, plugin.id).toContain(plugin.lien.to)
    }
  })
})

describe('Routes des plugins', () => {
  const routes = routesDesPlugins()

  it('ajoute les pages de chaque plugin', () => {
    expect(routes.map((r) => r.path).sort()).toEqual(['/comparer', '/favoris', '/profil', '/scanner'])
  })

  it('indique à quel plugin appartient chaque page (utilisé par la garde)', () => {
    expect(routes.find((r) => r.path === '/comparer').meta.fonctionnalite).toBe('comparaison')
    expect(routes.find((r) => r.path === '/profil').meta.fonctionnalite).toBe('profil-allergenes')
  })

  it('garde les autres informations de meta (titre de la page)', () => {
    const comparer = routes.find((r) => r.path === '/comparer')
    expect(comparer.meta.titre()).toBe('Comparer des produits')
  })

  it('n’a pas deux routes avec le même nom', () => {
    const noms = routes.map((r) => r.name)
    expect(new Set(noms).size).toBe(noms.length)
  })
})
