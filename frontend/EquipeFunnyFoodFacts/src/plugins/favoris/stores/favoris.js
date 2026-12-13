import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { estFonctionnaliteDisponible } from '../../gestionnaire'

const CLE_FAVORIS = 'application-favoris'

/** Garde seulement ce qu'il faut pour afficher la carte du favori. */
function resumer(produit) {
  return {
    id: String(produit.id),
    nom: produit.nom ?? 'Produit',
    marque: produit.marque ?? '',
    image: produit.image ?? '',
    // vrai pour les anciens favoris dont on ne connait que l'id
    incomplet: !produit.nom,
  }
}

function chargerFavoris() {
  try {
    const donnees = JSON.parse(localStorage.getItem(CLE_FAVORIS) ?? '[]')
    if (!Array.isArray(donnees)) return []
    // Ancienne version : on gardait juste les id (des chaines)
    return donnees.map((element) =>
      typeof element === 'object' ? resumer(element) : resumer({ id: element }),
    )
  } catch {
    return []
  }
}

export const useFavorisStore = defineStore('favoris', () => {
  const produits = ref(chargerFavoris())
  const ids = computed(() => produits.value.map((p) => p.id))
  const nombre = computed(() => produits.value.length)

  const disponible = () => estFonctionnaliteDisponible('favoris')

  function sauvegarder() {
    localStorage.setItem(CLE_FAVORIS, JSON.stringify(produits.value))
  }

  function estFavori(id) {
    return disponible() && ids.value.includes(String(id))
  }

  /** Accepte un produit complet ou seulement un id. */
  function ajouter(produit) {
    if (!disponible()) return
    const objet = typeof produit === 'object' ? produit : { id: produit }
    if (estFavori(objet.id)) return
    produits.value = [...produits.value, resumer(objet)]
    sauvegarder()
  }

  function retirer(id) {
    if (!disponible()) return
    produits.value = produits.value.filter((p) => p.id !== String(id))
    sauvegarder()
  }

  function basculer(produit) {
    const id = typeof produit === 'object' ? produit.id : produit
    if (estFavori(id)) retirer(id)
    else ajouter(produit)
  }

  /** Remplace les infos d'un favori incomplet par celles recues de l'API. */
  function completer(produit) {
    produits.value = produits.value.map((p) =>
      p.id === String(produit.id) ? resumer(produit) : p,
    )
    sauvegarder()
  }

  function vider() {
    if (!disponible()) return
    produits.value = []
    sauvegarder()
  }

  return { produits, ids, nombre, estFavori, ajouter, retirer, basculer, completer, vider }
})
