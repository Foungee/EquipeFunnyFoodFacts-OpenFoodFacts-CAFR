import { describe, expect, it } from 'vitest'
import { analyserProduit } from './analyse'

const profil = (allergenes = [], limites = {}) => ({ allergenes, limites })

describe('Profil allergènes', () => {
  it('detecte un allergene dans le nom, avec ou sans accent', () => {
    const { alertes } = analyserProduit({ nom: 'Crème glacée vanille' }, profil(['Lait']))
    expect(alertes.map((a) => a.texte)).toEqual(['Lait possible'])
  })

  it('ne confond pas « laitue » avec « lait »', () => {
    expect(analyserProduit({ nom: 'Laitue romaine' }, profil(['Lait'])).alertes).toHaveLength(0)
  })

  it('accepte le pluriel', () => {
    expect(analyserProduit({ nom: 'Mayonnaise aux oeufs' }, profil(['Oeufs'])).alertes).toHaveLength(1)
  })

  it('signale une limite depassee', () => {
    const { alertes } = analyserProduit({ nom: 'Ketchup', sodium: 900 }, profil([], { sodium: 500 }))
    expect(alertes[0].texte).toBe('Sodium élevé')
  })

  it('lit les nutriments dans produit.nutriments', () => {
    const { alertes } = analyserProduit({ nom: 'X', nutriments: { sucres: 30 } }, profil([], { sucres: 10 }))
    expect(alertes).toHaveLength(1)
  })

  it('ne dit rien si la valeur est inconnue', () => {
    const resultat = analyserProduit({ nom: 'X' }, profil([], { sodium: 500 }))
    expect(resultat).toEqual({ alertes: [], verifie: false })
  })
})
