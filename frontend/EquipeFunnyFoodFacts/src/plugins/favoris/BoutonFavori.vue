<script setup>
import { computed } from 'vue'
import { useFavorisStore } from './stores/favoris'
import { estFonctionnaliteDisponible } from '../gestionnaire'

const props = defineProps({
  produit: { type: Object, required: true },
  // "rond" = petit bouton coeur (listes), "large" = bouton avec texte (fiche produit)
  variante: { type: String, default: 'rond' },
})

const favoris = useFavorisStore()
const visible = computed(() => estFonctionnaliteDisponible('favoris'))
const actif = computed(() => favoris.estFavori(props.produit.id))
const libelle = computed(() =>
  actif.value ? `Retirer ${props.produit.nom} des favoris` : `Ajouter ${props.produit.nom} aux favoris`,
)
</script>

<template>
  <button
    v-if="visible"
    type="button"
    :class="['bouton-favori', variante, { actif }]"
    :aria-label="libelle"
    :aria-pressed="actif"
    :title="libelle"
    @click.stop.prevent="favoris.basculer(produit)"
  >
    <i :class="['bi', actif ? 'bi-heart-fill' : 'bi-heart']" aria-hidden="true"></i>
    <span v-if="variante === 'large'">{{ actif ? 'Dans mes favoris' : 'Ajouter aux favoris' }}</span>
  </button>
</template>

<style scoped>
.bouton-favori {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-shrink: 0;
  border: 1px solid var(--bordure-forte);
  background: white;
  color: var(--brun);
  font: inherit;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, transform 0.2s;
}

.bouton-favori.rond {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  font-size: 19px;
}

.bouton-favori.large {
  padding: 10px 16px;
  border-radius: 10px;
  font-weight: bold;
}

.bouton-favori:hover {
  transform: scale(1.05);
  background: var(--creme);
}

.bouton-favori.actif {
  border-color: #d64545;
  background: #fff1f1;
  color: #c62828;
}

.bouton-favori:focus-visible {
  outline: 3px solid var(--brun-clair);
  outline-offset: 2px;
}
</style>
