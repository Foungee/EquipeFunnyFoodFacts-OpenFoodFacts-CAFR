import { describe, expect, it } from 'vitest'
import { trouverAlternatives } from './alternatives'

const actuel = { id: '1', nutriScore: 'D', sodium: 800, calories: 200 }
const candidats = [
  actuel,
  { id: '2', nutriScore: 'B', sodium: 900, calories: 250 },
  { id: '3', nutriScore: 'D', sodium: 400, calories: 150 },
  { id: '4', nutriScore: 'D', sodium: 780, calories: 150 },
  { id: '5', nutriScore: 'E', sodium: 100, calories: 50 },
]

describe('Meilleure alternative', () => {
  it('garde un meilleur Nutri-Score ou nettement moins de sodium', () => {
    const ids = trouverAlternatives(actuel, candidats).map((a) => a.produit.id)
    expect(ids).toEqual(['2', '3'])
  })

  it('explique pourquoi', () => {
    const [premiere] = trouverAlternatives(actuel, candidats)
    expect(premiere.raisons).toContain('Nutri-Score B au lieu de D')
  })

  it('laisse un autre plugin exclure des produits', () => {
    const ids = trouverAlternatives(actuel, candidats, { exclure: (p) => p.id === '2' }).map((a) => a.produit.id)
    expect(ids).toEqual(['3'])
  })
})
