<script setup>
// Point d'extension : affiche ce que les plugins actifs ajoutent a cette zone.
// Exemple : <ZoneExtensions zone="badges-produit" :produit="produit" />
// Les autres attributs (variante, compact...) sont transmis aux composants des plugins.
import { computed, useAttrs } from 'vue'
import { obtenirContributions } from './gestionnaire'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  zone: { type: String, required: true },
  produit: { type: Object, default: null },
})

const contributions = obtenirContributions(props.zone)

// "class" reste sur la zone, le reste (variante, compact...) va aux composants
const attrs = useAttrs()
const attrsComposants = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([cle]) => cle !== 'class')),
)
</script>

<template>
  <div v-if="contributions.length" :class="['zone-extensions', `zone-${zone}`, attrs.class]">
    <component
      :is="contribution.composant"
      v-for="contribution in contributions"
      :key="contribution.cle"
      :produit="produit"
      v-bind="attrsComposants"
    />
  </div>
</template>

<style scoped>
.zone-extensions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.zone-actions-produit {
  flex-shrink: 0;
}

.zone-badges-produit {
  margin-top: 6px;
  gap: 6px;
}

/* Sections empilees : grid plutot que flex en colonne (hauteur fiable) */
.zone-fiche-produit {
  display: grid;
  gap: 28px;
}
</style>
