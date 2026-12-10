
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { estExtensionInstallee, estExtensionActive,} from '../../gestionnaire'

const CLE_FAVORIS = 'application-favoris'

function chargerFavoris() {
  try {
    const donnees = localStorage.getItem(CLE_FAVORIS)
    return donnees ? JSON.parse(donnees) : []
  } catch {
    return []
  }
}

export const useFavorisStore = defineStore('favoris', () => {
  const ids = ref(chargerFavoris())

   function extensionDisponible() {
    return estExtensionInstallee('favoris') &&
      estExtensionActive('favoris')
  }

  function sauvegarder() {
    localStorage.setItem(CLE_FAVORIS, JSON.stringify(ids.value))
  }

   function estFavori(id) {
    return extensionDisponible() && ids.value.includes(String(id))
  }

  function ajouter(id) {
    if (!extensionDisponible()) return
    const identifiant = String(id)

    if (!ids.value.includes(identifiant)) {
      ids.value.push(identifiant)
      sauvegarder()
    }
  }

  function retirer(id) {
    if (!extensionDisponible()) return
    ids.value = ids.value.filter(
      (identifiant) => identifiant !== String(id),
    )
    sauvegarder()
  }

  function basculer(id) {
    if (!extensionDisponible()) return
    if (estFavori(id)) {
      retirer(id)
    } else {
      ajouter(id)
    }
  }

  function vider() {
    if (!extensionDisponible()) return
    ids.value = []
    sauvegarder()
  }

  return { ids, estFavori, ajouter, retirer, basculer, vider, }
})
