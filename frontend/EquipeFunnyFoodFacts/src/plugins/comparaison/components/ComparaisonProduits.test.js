import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ComparaisonProduits from './ComparaisonProduits.vue'
import { useComparateurStore } from '../stores/comparateur'
import { desinstallerExtension, installerExtension } from '../../gestionnaire'
import { convertirProduit } from '../../../utils/produits'
import { useProfilStore } from '../../profil-allergenes/stores/profil'

const produits = [
  { id: '111', nom: 'Mayonnaise 890 mL', marque: 'Hellmann’s', categorie: 'CONDIMENTS_SAUCES', nutriScore: 'D', nova: 4, sodium: 620, proteines: 1, prix: 6.99 },
  { id: '222', nom: 'Mayonnaise légère 500 mL', marque: 'Kraft', categorie: 'CONDIMENTS_SAUCES', nutriScore: 'B', nova: 4, sodium: 300, proteines: 1, prix: 4.49, allergenes: ['en:eggs'] },
].map(convertirProduit)

// En francais, les montants contiennent des espaces insecables : on les remplace par des espaces normaux
const espaces = (texte) => texte.replace(/[\u00a0\u202f]/g, ' ')
const titresTableaux = (composant) => composant.findAll('.bloc-comparaison h2').map((h) => h.text())
const tableau = (composant, titre) => composant.findAll('.bloc-comparaison').find((b) => b.find('h2').text() === titre)
const ligne = (bloc, nom) => bloc.findAll('tbody tr').find((tr) => tr.find('th').text().startsWith(nom))

describe('Tableau de comparaison', () => {
  let pinia
  let composant

  function afficher() {
    composant = mount(ComparaisonProduits, {
      props: { produits },
      global: { plugins: [pinia], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
    })
  }

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    afficher()
  })

  afterEach(() => composant.unmount())

  it('affiche une carte par produit avec Nutri-Score, NOVA et lien vers la fiche', () => {
    const cartes = composant.findAll('.carte-produit')
    expect(cartes).toHaveLength(2)
    expect(cartes[1].find('.badge-nutri').text()).toBe('Nutri-Score B')
    expect(cartes[1].find('.badge-nova').text()).toBe('NOVA 4')
    expect(cartes[0].find('.lien-fiche').attributes('href')).toBe('/produit/111')
  })

  it('affiche les tableaux de base dans l’ordre', () => {
    expect(titresTableaux(composant)).toEqual(['Informations générales', 'Valeurs nutritionnelles', 'Allergènes'])
  })

  it('met les noms des produits en en-tête de colonne', () => {
    const entetes = tableau(composant, 'Informations générales').findAll('thead th').map((th) => th.text())
    expect(entetes).toEqual(['Caractéristique', 'Mayonnaise 890 mL', 'Mayonnaise légère 500 mL'])
  })

  it('marque la meilleure valeur avec « Valeur extrême »', () => {
    const sodium = ligne(tableau(composant, 'Valeurs nutritionnelles'), 'Sodium')
    const cellules = sodium.findAll('td')
    expect(cellules[1].classes()).toContain('extremum')
    expect(cellules[1].find('.repere').text()).toBe('Valeur extrême')
    expect(cellules[0].classes()).not.toContain('extremum')
  })

  it('écrit « Non renseigné » quand une valeur manque', () => {
    const quantite = ligne(tableau(composant, 'Informations générales'), 'Quantité indiquée')
    expect(quantite.findAll('td').map((td) => td.text())).toEqual(['Non renseigné', 'Non renseigné'])
  })

  it('affiche seulement les différences quand l’option est cochée', async () => {
    const infos = () => tableau(composant, 'Informations générales')
    expect(ligne(infos(), 'Catégorie')).toBeDefined()

    useComparateurStore().seulementDifferences = true
    await composant.vm.$nextTick()

    expect(ligne(infos(), 'Catégorie')).toBeUndefined() // meme categorie pour les deux
    expect(ligne(infos(), 'Marque')).toBeDefined()
  })

  it('indique si les allergènes sont absents de la base ou listés', () => {
    const cartes = tableau(composant, 'Allergènes').findAll('.carte-info')
    expect(cartes[0].text()).toContain('non renseignée')
    expect(cartes[1].text()).toContain('eggs')
  })

  it('demande de retirer un produit au parent', async () => {
    await composant.findAll('.retirer')[1].trigger('click')
    expect(composant.emitted('retirer')).toEqual([['222']])
  })
})

describe('Tableau de comparaison : tableaux ajoutés par les plugins', () => {
  const TITRE = 'Compatibilité avec votre profil'
  let pinia
  let composant
  let profil

  beforeEach(() => {
    localStorage.clear()
    pinia = createPinia()
    setActivePinia(pinia)
    profil = useProfilStore()
  })

  afterEach(() => {
    composant?.unmount()
    desinstallerExtension('profil-allergenes')
    localStorage.clear()
  })

  async function afficher() {
    composant = mount(ComparaisonProduits, {
      props: { produits },
      global: { plugins: [pinia], stubs: { RouterLink: true } },
    })
    await flushPromises()
  }

  it('n’affiche pas le tableau du profil sans l’extension', async () => {
    profil.changerLimite('sodium', 500)
    await afficher()
    expect(titresTableaux(composant)).not.toContain(TITRE)
  })

  it('n’affiche pas de tableau vide quand le profil n’a aucun critère', async () => {
    installerExtension('profil-allergenes')
    await afficher()
    expect(titresTableaux(composant)).toEqual(['Informations générales', 'Valeurs nutritionnelles', 'Allergènes'])
  })

  it('ajoute le tableau du profil quand l’extension est installée', async () => {
    installerExtension('profil-allergenes')
    profil.basculerAllergene('Oeufs')
    profil.changerLimite('sodium', 500)
    await afficher()

    expect(titresTableaux(composant)).toEqual(
      ['Informations générales', 'Valeurs nutritionnelles', TITRE, 'Allergènes'],
    )
    const bloc = tableau(composant, TITRE)
    // « mayonnaise » fait penser aux oeufs pour les deux produits
    expect(ligne(bloc, 'Allergènes à éviter').findAll('td').map((td) => td.text())).toEqual(
      ['Oeufs possible', 'Oeufs possible'],
    )
    expect(ligne(bloc, 'Sodium').findAll('td').map((td) => espaces(td.text()))).toEqual(
      ['620 mg · dépasse', '300 mg · respecte'],
    )
    expect(ligne(bloc, 'Bilan').findAll('td').map((td) => td.text())).toEqual(['2 alertes', '1 alerte'])
  })

  it('met « Compatible » en évidence pour le produit qui respecte tout', async () => {
    installerExtension('profil-allergenes')
    profil.changerLimite('sodium', 500)
    await afficher()

    const bilan = ligne(tableau(composant, TITRE), 'Bilan').findAll('td')
    expect(bilan[1].text()).toContain('Compatible')
    expect(bilan[1].classes()).toContain('extremum')
    expect(bilan[0].text()).toBe('1 alerte')
  })

  it('retire le tableau quand on désinstalle l’extension', async () => {
    installerExtension('profil-allergenes')
    profil.changerLimite('sodium', 500)
    await afficher()
    desinstallerExtension('profil-allergenes')
    await composant.vm.$nextTick()
    expect(titresTableaux(composant)).not.toContain(TITRE)
  })
})
