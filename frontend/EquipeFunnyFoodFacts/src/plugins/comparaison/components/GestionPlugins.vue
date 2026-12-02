
<script setup>
import { obtenirPlugins, basculerPlugin } from './gestionnaire'
const plugins = obtenirPlugins()
</script>

<template>
  <section class="gestion-plugins">
    <h2>Gestion des plugins</h2>

    <article v-for="plugin in plugins" :key="plugin.id" class="plugin" >
      <div>
        <h3>{{ plugin.titre }}</h3>
        <p>
          {{ plugin.actif ? 'Plugin activé' : 'Plugin désactivé' }}
        </p>
      </div>

      <button
        type="button"
        :class="{ actif: plugin.actif }"
        @click="basculerPlugin(plugin.id)"
      >
        {{ plugin.actif ? 'Désactiver' : 'Activer' }}
      </button>
    </article>
  </section>
</template>

<style scoped>
.gestion-plugins {
  margin-top: 24px;
  padding: 20px;
  border: 1px solid var(--bordure);
  border-radius: 18px;
  background: white;
}

.gestion-plugins h2 {
  margin-top: 0;
}

.plugin {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-top: 1px solid var(--bordure);
}

.plugin h3 {
  margin: 0;
}

.plugin p {
  margin: 5px 0 0;
  color: var(--texte-doux);
  font-size: 14px;
}

.plugin button {
  padding: 9px 14px;
  border: 1px solid var(--bordure-forte);
  border-radius: 10px;
  background: white;
  color: var(--brun-clair);
  font: inherit;
  font-weight: bold;
  cursor: pointer;
}

.plugin button.actif {
  background: var(--creme);
}
</style>
