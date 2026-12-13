import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ResultatsRecherche from './ResultatsRecherche.vue'
import { useRechercheStore } from '../stores/recherche'
import { basculerPlugin, estPluginActif } from '../plugins/gestionnaire'
import { convertirProduit } from '../utils/produits'

// Un lien simple a la place de RouterLink : on peut lire la destination (to)
const RouterLinkFactice = {
  props: ['to'],
  template: '<a :data-to="typeof to === \'string\' ? to : JSON.stringify(to)"><slot /></a>',
}

const produits = [
  { id: '1', nom: 'Mayonnaise', marque: 'Hellmann’s', categorie: 'CONDIMENTS_SAUCES', nutriScore: 'D', nova: 4, sodium: 620.5, calories: 710, proteines: 1 },
  { id: '2', nom: 'Céréales', marque: 'Kellogg', categorie: 'BREAKFAST', nutriScore: 'A', nova: 1, sodium: null, calories: 300, proteines: 12 },
  { id: '3', nom: 'Biscuits', marque: '', categorie: 'SNACKS', nutriScore: 'E', nova: 4, sodium: 150, calories: 480, proteines: 6 },
].map(convertirProduit)

describe('Résultats de recherche', () => {
  let store
  let composant

  beforeEach(() => {
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useRechercheStore()
    store.produits = produits
    store.requete = 'test'
    composant = mount(ResultatsRecherche, {
      global: { plugins: [pinia], stubs: { RouterLink: RouterLinkFactice } },
    })
  })

  afterEach(() => {
    composant.unmount()
    if (!estPluginActif('comparaison')) basculerPlugin('comparaison')
  })

  it('affiche le nombre de produits trouvés et le texte recherché', () => {
    expect(composant.find('#titre-resultats').text()).toBe('3 produits trouvés pour « test »')
  })

  it('accorde le titre au singulier', async () => {
    store.produits = produits.slice(0, 1)
    store.requete = ''
    await composant.vm.$nextTick()
    expect(composant.find('#titre-resultats').text()).toBe('1 produit trouvé')
  })

  it('affiche une carte par produit avec un lien vers sa fiche', () => {
    const cartes = composant.findAll('.ligne')
    expect(cartes).toHaveLength(3)
    expect(cartes[0].find('h3').text()).toBe('Mayonnaise')
    expect(cartes[0].find('.carte-lien').attributes('data-to')).toBe('/produit/1')
  })

  // Ce test aurait attrape le bug du comparateur : nomCategorie n'etait pas importe
  it('affiche le nom de la catégorie en français', () => {
    expect(composant.findAll('.etiquette').map((e) => e.text())).toEqual(
      ['Condiments et sauces', 'Petit-déjeuner', 'Collations'],
    )
  })

  it('formate les valeurs nutritives et met un tiret long si une valeur manque', () => {
    const [mayo, cereales] = composant.findAll('.valeurs').map((v) => v.text().replace(/\s+/g, ' '))
    expect(mayo).toContain('sodium 620,5 mg')
    expect(mayo).toContain('calories 710 kcal')
    expect(cereales).toContain('sodium — mg') // formaterNombre de utils/produits
  })

  it('affiche le Nutri-Score et le groupe NOVA', () => {
    const carte = composant.findAll('.ligne')[1]
    expect(carte.find('.score').text()).toBe('A')
    expect(carte.find('.score').classes()).toContain('nutri-A')
    expect(carte.find('.nova').text()).toBe('1')
  })

  it('change le tri du store avec la liste déroulante', async () => {
    await composant.find('.tri select').setValue('nom')
    expect(store.tri).toBe('nom')
    expect(composant.findAll('.ligne h3').map((h) => h.text())).toEqual(['Biscuits', 'Céréales', 'Mayonnaise'])
  })

  it('affiche un message pendant le chargement', async () => {
    store.produits = []
    store.chargement = true
    await composant.vm.$nextTick()
    expect(composant.find('.vide').text()).toBe('Chargement des produits…')
  })

  it('affiche l’erreur et un bouton Réessayer', async () => {
    store.produits = []
    store.erreur = 'Impossible de charger les produits pour le moment. Réessayez.'
    let rechargee = false
    store.charger = () => { rechargee = true }
    await composant.vm.$nextTick()

    expect(composant.find('[role="alert"]').text()).toContain('Impossible de charger')
    await composant.find('[role="alert"] button').trigger('click')
    expect(rechargee).toBe(true)
  })

  it('affiche un message quand rien n’est trouvé', async () => {
    store.produits = []
    store.requete = 'xyz'
    await composant.vm.$nextTick()
    expect(composant.find('.vide').text()).toContain('Aucun résultat pour « xyz »')
  })
})

describe('Résultats de recherche : sélection pour comparer', () => {
  let store
  let composant

  beforeEach(() => {
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useRechercheStore()
    store.produits = produits
    composant = mount(ResultatsRecherche, {
      global: { plugins: [pinia], stubs: { RouterLink: RouterLinkFactice } },
    })
  })

  afterEach(() => {
    composant.unmount()
    if (!estPluginActif('comparaison')) basculerPlugin('comparaison')
  })

  const cases = () => composant.findAll('input.case')

  it('affiche une case à cocher par produit', () => {
    expect(cases()).toHaveLength(3)
    expect(composant.find('.barre-comparaison').exists()).toBe(false)
  })

  it('cocher un produit l’ajoute à la sélection et montre la barre', async () => {
    await cases()[0].setValue(true)
    expect(store.selection).toEqual(['1'])
    expect(composant.find('.ligne').classes()).toContain('cochee')
    expect(composant.find('.barre-comparaison').text()).toContain('1 produit sélectionné')
    expect(composant.find('.comparer').attributes('aria-disabled')).toBe('true')
  })

  it('désactive les autres cases après 2 produits', async () => {
    await cases()[0].setValue(true)
    await cases()[1].setValue(true)
    expect(cases()[2].attributes('disabled')).toBeDefined()
    expect(cases()[0].attributes('disabled')).toBeUndefined()
  })

  it('le bouton Comparer mène au comparateur avec les 2 codes', async () => {
    await cases()[0].setValue(true)
    await cases()[2].setValue(true)
    const lien = JSON.parse(composant.find('.barre-actions a.comparer').attributes('data-to'))
    expect(lien).toEqual({ name: 'comparer', query: { codes: '1,3' } })
  })

  it('cache les cases et la barre si le plugin Comparaison est désactivé', async () => {
    await cases()[0].setValue(true)
    basculerPlugin('comparaison')
    await composant.vm.$nextTick()

    expect(cases()).toHaveLength(0)
    expect(composant.find('.barre-comparaison').exists()).toBe(false)
  })
})
