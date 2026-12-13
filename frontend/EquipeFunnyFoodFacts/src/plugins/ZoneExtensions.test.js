import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

// On remplace le vrai registre par deux faux plugins tres simples :
// le test porte seulement sur le fonctionnement de la zone.
vi.mock('./registre', () => {
  const Badge = defineComponent({
    name: 'FauxBadge',
    props: { produit: Object, compact: Boolean },
    setup: (props) => () => h('span', { class: 'faux-badge' }, `${props.produit?.nom} compact=${props.compact}`),
  })
  const Bouton = defineComponent({
    name: 'FauxBouton',
    props: { produit: Object },
    setup: () => () => h('button', { class: 'faux-bouton' }, 'Action'),
  })
  return {
    PLUGINS: [{ id: 'plugin-a', actif: true, contributions: { 'badges-produit': [{ composant: Badge }] } }],
    EXTENSIONS: [{ id: 'extension-b', contributions: { 'badges-produit': [{ composant: Bouton }] } }],
    routesDesPlugins: () => [],
  }
})

const { default: ZoneExtensions } = await import('./ZoneExtensions.vue')
const gestionnaire = await import('./gestionnaire')

const produit = { id: '1', nom: 'Céréales' }

describe('Zone d’extension', () => {
  afterEach(() => {
    // remet l'etat de depart : plugin-a actif, extension-b non installee
    if (!gestionnaire.estPluginActif('plugin-a')) gestionnaire.basculerPlugin('plugin-a')
    gestionnaire.desinstallerExtension('extension-b')
  })

  it('affiche le composant des plugins actifs', () => {
    const zone = mount(ZoneExtensions, { props: { zone: 'badges-produit', produit } })
    expect(zone.findAll('.faux-badge')).toHaveLength(1)
    expect(zone.find('.faux-bouton').exists()).toBe(false)
  })

  it('transmet le produit et les autres attributs aux composants', () => {
    const zone = mount(ZoneExtensions, { props: { zone: 'badges-produit', produit }, attrs: { compact: true } })
    expect(zone.find('.faux-badge').text()).toBe('Céréales compact=true')
  })

  it('garde la classe sur la zone, pas sur les composants', () => {
    const zone = mount(ZoneExtensions, { props: { zone: 'badges-produit', produit }, attrs: { class: 'ma-classe' } })
    expect(zone.classes()).toContain('ma-classe')
    expect(zone.classes()).toContain('zone-badges-produit')
    expect(zone.find('.faux-badge').classes()).not.toContain('ma-classe')
  })

  it('n’affiche rien quand aucun plugin ne contribue', () => {
    const zone = mount(ZoneExtensions, { props: { zone: 'fiche-produit', produit } })
    expect(zone.find('.zone-extensions').exists()).toBe(false)
  })

  it('se met à jour quand on installe ou désactive un plugin', async () => {
    const zone = mount(ZoneExtensions, { props: { zone: 'badges-produit', produit } })

    gestionnaire.installerExtension('extension-b')
    await nextTick()
    expect(zone.find('.faux-bouton').exists()).toBe(true)

    gestionnaire.basculerPlugin('plugin-a')
    await nextTick()
    expect(zone.find('.faux-badge').exists()).toBe(false)
  })
})
