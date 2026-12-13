<script setup>
import { computed } from 'vue'
import { useProfilStore } from './stores/profil'

const props = defineProps({
  produit: { type: Object, default: null },
  // compact = cartes de resultats : 2 alertes maximum, pas d'explication
  compact: { type: Boolean, default: false },
})

const profil = useProfilStore()
const resultat = computed(() => profil.analyser(props.produit))
const alertesVisibles = computed(() =>
  props.compact ? resultat.value.alertes.slice(0, 2) : resultat.value.alertes,
)
const reste = computed(() => resultat.value.alertes.length - alertesVisibles.value.length)
</script>

<template>
  <template v-if="!profil.estVide && produit">
    <span
      v-for="alerte in alertesVisibles"
      :key="alerte.texte"
      :class="['alerte', alerte.type]"
      :title="alerte.detail"
    >
      <i :class="['bi', alerte.type === 'allergene' ? 'bi-exclamation-triangle-fill' : 'bi-exclamation-circle']" aria-hidden="true"></i>
      {{ alerte.texte }}
      <span v-if="!compact" class="detail">· {{ alerte.detail }}</span>
    </span>

    <span v-if="reste > 0" class="alerte plus" :title="resultat.alertes.slice(2).map((a) => a.texte).join(', ')">
      +{{ reste }}
    </span>

    <span
      v-if="!resultat.alertes.length && resultat.verifie"
      class="alerte ok"
      title="Aucune alerte d’après les données disponibles. Vérifiez toujours l’emballage."
    >
      <i class="bi bi-shield-check" aria-hidden="true"></i>
      Aucune alerte pour votre profil
    </span>

    <RouterLink v-if="!compact" to="/profil" class="modifier">Modifier mon profil</RouterLink>
  </template>
</template>

<style scoped>
.alerte {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: bold;
}

.alerte.allergene {
  border: 1px solid #f0b8b0;
  background: #fdeeec;
  color: #a3271b;
}

.alerte.limite {
  border: 1px solid #f3d29b;
  background: #fff6e5;
  color: #8a5a00;
}

.alerte.ok {
  border: 1px solid #cfe0d2;
  background: #f1f8f2;
  color: #2f6b3a;
}

.alerte.plus {
  border: 1px solid var(--bordure-forte);
  background: white;
  color: var(--texte-doux);
}

.detail {
  font-weight: normal;
}

.modifier {
  color: var(--brun-clair);
  font-size: 12px;
  font-weight: bold;
}
</style>
