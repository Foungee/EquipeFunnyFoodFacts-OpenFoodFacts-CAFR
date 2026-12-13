<script setup>
// Menu deroulant « Mes outils » : les pages des plugins actifs.
// La liste vient du gestionnaire, donc un nouveau plugin avec un lien
// apparait ici sans toucher a ce fichier.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { obtenirLiensNavigation } from './gestionnaire'

const liens = obtenirLiensNavigation()
const ouvert = ref(false)
const racine = ref(null)
const route = useRoute()

function basculer() {
  ouvert.value = !ouvert.value
}

function fermer() {
  ouvert.value = false
}

// Fermer en cliquant ailleurs ou avec la touche Echap
function surClic(evenement) {
  if (racine.value && !racine.value.contains(evenement.target)) fermer()
}

function surTouche(evenement) {
  if (evenement.key === 'Escape') fermer()
}

onMounted(() => {
  document.addEventListener('click', surClic)
  document.addEventListener('keydown', surTouche)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', surClic)
  document.removeEventListener('keydown', surTouche)
})

// Fermer apres un changement de page
watch(() => route.fullPath, fermer)
</script>

<template>
  <div v-if="liens.length" ref="racine" class="menu-outils">
    <button
      type="button"
      class="declencheur"
      :aria-expanded="ouvert"
      aria-controls="liste-outils"
      @click="basculer"
    >
      <i class="bi bi-grid" aria-hidden="true"></i>
      Mes outils
      <span class="compte">{{ liens.length }}</span>
      <i :class="['bi', ouvert ? 'bi-chevron-up' : 'bi-chevron-down']" aria-hidden="true"></i>
    </button>

    <ul v-show="ouvert" id="liste-outils" class="liste">
      <li v-for="lien in liens" :key="lien.id">
        <RouterLink :to="lien.to" class="element">
          <i :class="['bi', lien.icone]" aria-hidden="true"></i>
          {{ lien.libelle }}
        </RouterLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.menu-outils {
  position: relative;
}

.declencheur {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 4px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.declencheur:hover {
  text-decoration: underline;
}

.compte {
  min-width: 20px;
  padding: 0 6px;
  border-radius: 99px;
  background: #fff0e2;
  color: #713613;
  font-size: 12px;
  font-weight: bold;
  text-align: center;
}

.liste {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  min-width: 210px;
  margin: 0;
  padding: 6px;
  border: 1px solid #e0c9ba;
  border-radius: 12px;
  background: white;
  box-shadow: 0 10px 28px rgba(80, 43, 20, 0.15);
  list-style: none;
}

.element {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  color: #38251b;
  text-decoration: none;
}

.element:hover,
.element:focus-visible {
  background: #fff4ea;
  text-decoration: none;
}

.element.router-link-active {
  background: #fff0e2;
  color: #713613;
  font-weight: bold;
}

.element i {
  color: #713613;
}

.declencheur:focus-visible {
  outline: 3px solid #713613;
  outline-offset: 2px;
  border-radius: 6px;
}
</style>
