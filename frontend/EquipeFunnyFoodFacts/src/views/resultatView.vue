<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import ResultatsRecherche from '../components/ResultatsRecherche.vue'
import { useRechercheStore } from '../stores/recherche'

const route = useRoute()
const store = useRechercheStore()

watch(
  () => route.query.q,
  (q) => store.charger(String(q ?? '').trim()),
  { immediate: true },
)
</script>

<template>
  <main>
    <section class="hero">
      <div class="container">
        <h1>Résultats de recherche</h1>
      </div>
    </section>

    <div class="container py-5">
      <ResultatsRecherche />
    </div>
  </main>
</template>

<style scoped>
.hero {
  padding: 42px 0;
  background: linear-gradient(125deg, var(--creme), var(--creme-clair) 72%);
}

h1 {
  margin: 0;
  font-size: clamp(32px, 4vw, 44px);
}

@media (max-width: 780px) {
  .hero { padding: 32px 0; }
}
</style>