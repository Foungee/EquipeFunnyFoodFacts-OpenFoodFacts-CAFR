import { describe, expect, it } from 'vitest'
import { choisirSelonProfil, decrireProfil } from './recommandations'

const profil = (allergenes = [], limites = {}) => ({
  allergenes,
  limites: { sodium: null, sucres: null, satures: null, calories: null, ...limites },
})

// aleatoire = () => 0 : le melange est toujours le meme, le test est donc stable
const choisir = (produits, p, nombre = 4) => choisirSelonProfil(produits, p, { nombre, aleatoire: () => 0 })

describe('Recommandations selon le profil', () => {
  const produits = [
    { id: '1', nom: 'Mayonnaise', sodium: 300, nutriScore: 'D' },
    { id: '2', nom: 'Yogourt grec', sodium: 40, nutriScore: 'B' },
    { id: '3', nom: 'Craquelins', sodium: 450, nutriScore: 'C' },
    { id: '4', nom: 'Bretzels', sodium: 900, nutriScore: 'D' },
    { id: '5', nom: 'Céréales', sodium: null, nutriScore: 'A' },
  ]

  it('écarte les produits qui ont un allergène du profil', () => {
    const ids = choisir(produits, profil(['Oeufs', 'Lait'])).map((p) => p.id)
    expect(ids).not.toContain('1') // mayonnaise -> oeufs
    expect(ids).not.toContain('2') // yogourt -> lait
  })

  it('écarte les produits qui dépassent une limite', () => {
    const ids = choisir(produits, profil([], { sodium: 500 })).map((p) => p.id)
    expect(ids).not.toContain('4')
  })

  it('met en premier les produits les plus loin de la limite', () => {
    const ids = choisir(produits, profil([], { sodium: 500 })).map((p) => p.id)
    expect(ids.slice(0, 3)).toEqual(['2', '1', '3'])
  })

  it('met à la fin les produits dont la valeur est inconnue', () => {
    const ids = choisir(produits, profil([], { sodium: 500 })).map((p) => p.id)
    expect(ids.at(-1)).toBe('5')
  })

  it('départage par le Nutri-Score quand il n’y a que des allergènes', () => {
    const ids = choisir(produits, profil(['Oeufs'])).map((p) => p.id)
    expect(ids).toEqual(['5', '2', '3', '4'])
  })

  it('respecte le nombre demandé', () => {
    expect(choisir(produits, profil([], { sodium: 1000 }), 2)).toHaveLength(2)
  })

  it('décrit les critères en une phrase', () => {
    expect(decrireProfil(profil(['Lait', 'Oeufs'], { sodium: 500 }))).toBe('sans Lait, Oeufs · sodium max 500 mg')
  })
})
