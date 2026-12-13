import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { LIMITES, analyserProduit } from '../analyse'

const CLE_PROFIL = 'application-profil-alimentaire'

const limitesVides = () => Object.fromEntries(LIMITES.map((l) => [l.cle, null]))

function charger() {
  try {
    const donnees = JSON.parse(localStorage.getItem(CLE_PROFIL) ?? '{}')
    return {
      allergenes: Array.isArray(donnees.allergenes) ? donnees.allergenes : [],
      limites: { ...limitesVides(), ...donnees.limites },
    }
  } catch {
    return { allergenes: [], limites: limitesVides() }
  }
}

export const useProfilStore = defineStore('profil-allergenes', () => {
  const depart = charger()
  const allergenes = ref(depart.allergenes)
  const limites = ref(depart.limites)

  const nombreCriteres = computed(
    () => allergenes.value.length + Object.values(limites.value).filter((v) => v !== null && v !== '').length,
  )
  const estVide = computed(() => nombreCriteres.value === 0)

  function sauvegarder() {
    localStorage.setItem(CLE_PROFIL, JSON.stringify({ allergenes: allergenes.value, limites: limites.value }))
  }

  function basculerAllergene(nom) {
    allergenes.value = allergenes.value.includes(nom)
      ? allergenes.value.filter((a) => a !== nom)
      : [...allergenes.value, nom]
    sauvegarder()
  }

  function changerLimite(cle, valeur) {
    const nombre = valeur === '' || valeur === null ? null : Number(valeur)
    limites.value = { ...limites.value, [cle]: Number.isFinite(nombre) && nombre >= 0 ? nombre : null }
    sauvegarder()
  }

  function reinitialiser() {
    allergenes.value = []
    limites.value = limitesVides()
    sauvegarder()
  }

  /** Alertes pour un produit selon le profil actuel. */
  function analyser(produit) {
    return analyserProduit(produit, { allergenes: allergenes.value, limites: limites.value })
  }

  return { allergenes, limites, nombreCriteres, estVide, basculerAllergene, changerLimite, reinitialiser, analyser }
})
