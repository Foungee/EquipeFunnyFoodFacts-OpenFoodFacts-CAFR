<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import debounce from 'lodash.debounce'
import ComparaisonProduits from '../components/ComparaisonProduits.vue'
import ResultatsRecherche from '../components/ResultatsRecherche.vue'
import { lireCodes } from '../utils/comparaison'
import { useComparateurStore } from '../stores/comparateur'
import { useRechercheStore } from '../stores/recherche'
import { MAX_COMPARAISON } from '../config'
import { useComparateurStore } from '../plugins/comparaison/stores/comparateur'

const route = useRoute()
const router = useRouter()
const store = useComparateurStore()
const rechercheStore = useRechercheStore()

/* ---------- Produits comparés ---------- */
const codes = computed(() => lireCodes(route.query.codes))
watch(codes, (liste) => store.charger(liste), { immediate: true })

function retirerProduit(id) {
  const restants = codes.value.filter((code) => code !== id)
  router.replace({ name: 'comparer', query: restants.length ? { codes: restants.join(',') } : {} })
}

function retourRecherche() {
  if (window.history.state?.back) router.back()
  else router.push({ name: 'resultat' })
}

/* ---------- Recherche pour choisir des produits à comparer ---------- */
const recherche = ref('')
const rechercherAvecDebounce = debounce((terme) => rechercheStore.charger(terme), 400)
onBeforeUnmount(() => rechercherAvecDebounce.cancel())

watch(recherche, (valeur) => rechercherAvecDebounce(valeur.trim()))
onMounted(() => rechercheStore.charger(''))
</script>

<template>
  <main>
    <header class="hero">
      <div class="container">
      
        <h1>Comparer les produits</h1>
        <p class="intro">
          Examinez les informations et les valeurs nutritionnelles côte à côte
          pour mieux comprendre leurs différences.
        </p>
      </div>
    </header>

    <div class="container contenu">
      <div v-if="store.chargement" class="etat" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <p>Chargement des produits…</p>
      </div>

      <div v-else-if="store.erreur" class="etat" role="alert">
        <h2>La comparaison n’a pas pu être chargée</h2>
        <p>{{ store.erreur }}</p>
        <button class="bouton principal" type="button" @click="store.charger(codes)">Réessayer</button>
      </div>

      <template v-else>
        <div v-if="store.produits.length" class="barre-outils">
          <label class="option">
            <input v-model="store.seulementDifferences" type="checkbox" :disabled="store.produits.length < 2" />
            Afficher seulement les différences
          </label>
        </div>

        <ComparaisonProduits v-if="store.produits.length" :produits="store.produits" @retirer="retirerProduit" />

        <section v-if="store.produits.length < MAX_COMPARAISON" class="choix-produits">
          <h2>{{ store.produits.length === 0 ? 'Choisissez des produits à comparer' : 'Ajoutez un deuxième produit' }}</h2>

          <label for="recherche-comparateur" class="visually-hidden">Rechercher un produit</label>
          <input
            id="recherche-comparateur"
            v-model="recherche"
            type="search"
            placeholder="Rechercher par nom ou marque…"
            autocomplete="off"
          />

          <ResultatsRecherche />
        </section>

        <div v-if="store.produits.length === MAX_COMPARAISON" class="bas-page">
          <button class="bouton secondaire" type="button" @click="retourRecherche">← Retour aux résultats</button>
        </div>
      </template>
    </div>
  </main>
</template>

<style scoped>
.hero {
  padding: 36px 0 42px;
  background: linear-gradient(125deg, var(--creme), var(--creme-clair) 72%);
}

.retour {
  margin-bottom: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brun-clair);
  font: inherit;
  font-weight: bold;
  cursor: pointer;
}

.retour:hover { text-decoration: underline; }

h1 {
  margin: 0 0 10px;
  font-size: clamp(32px, 4vw, 44px);
}

.intro {
  max-width: 620px;
  margin: 0;
  color: var(--texte-doux);
  line-height: 1.6;
}

.contenu {
  padding-top: 32px;
  padding-bottom: 48px;
}

.etat {
  padding: 40px 30px;
  border: 1px dashed var(--bordure-forte);
  border-radius: 18px;
  background: var(--creme-clair);
  color: var(--texte-doux);
  text-align: center;
}

.etat h2 {
  margin: 0 0 8px;
  color: var(--brun);
  font-size: 22px;
}

.etat p { margin: 0 0 16px; }

.spinner {
  display: inline-block;
  width: 28px;
  height: 28px;
  margin-bottom: 10px;
  border: 3px solid var(--bordure);
  border-top-color: var(--brun);
  border-radius: 50%;
  animation: tourner 0.8s linear infinite;
}

@keyframes tourner {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 3s; }
}

.barre-outils {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
}

.option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--brun);
  font-weight: bold;
  cursor: pointer;
}

.option input {
  width: 18px;
  height: 18px;
  accent-color: var(--brun);
}

/* ---------- Choix de produits (recherche + liste) ---------- */
.choix-produits {
  margin-bottom: 24px;
  padding: 20px 24px;
  border: 1px solid var(--bordure-forte);
  border-radius: 14px;
  background: var(--creme);
}

.choix-produits h2 {
  margin: 0 0 14px;
  color: var(--brun);
  font-size: 20px;
}

.choix-produits input[type='search'] {
  width: 100%;
  max-width: 480px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border: 1px solid var(--bordure-forte);
  border-radius: 10px;
  background: white;
  font: inherit;
}

/* ---------- Boutons ---------- */
.bouton {
  padding: 11px 18px;
  border: 1px solid var(--bordure-forte);
  border-radius: 10px;
  font: inherit;
  font-weight: bold;
  cursor: pointer;
}

.bouton.principal {
  border-color: var(--brun);
  background: var(--brun);
  color: white;
}

.bouton.secondaire {
  background: white;
  color: var(--brun-clair);
}

.bouton.secondaire:hover { background: var(--creme); }

.bas-page {
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--bordure);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  white-space: nowrap;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

button:focus-visible,
input:focus-visible {
  outline: 3px solid var(--brun-clair);
  outline-offset: 2px;
}
</style>