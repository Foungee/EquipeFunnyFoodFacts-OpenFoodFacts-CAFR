<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import debounce from 'lodash.debounce'
import { API_URL, MAX_COMPARAISON } from '../config'
import { CATEGORIES, compter, nomCategorie, simulerIndicateurs, formaterNombre } from '../utils/produits'
import { useRechercheStore } from '../stores/recherche'
import { useRoute } from 'vue-router'
import { estPluginActif } from '../plugins/gestionnaire'
import ZoneExtensions from '../plugins/ZoneExtensions.vue'

const rechercheStore = useRechercheStore()
const { selection, selectionPleine } = storeToRefs(rechercheStore)
const route = useRoute()

// La comparaison est un plugin : on cache la case et la barre s'il est desactive
const comparaisonActive = computed(() => estPluginActif('comparaison'))

const produits = ref([])
const recherche = ref('')
const chargement = ref(false)
const erreur = ref('')
const unite = ref('g')
const tri = ref('az')
const ordre = ref('asc')
const imagesCassees = reactive({})

const filtresOuverts = ref(false)
const filtreNutriScore = ref('')
const filtreNova = ref(0)
const filtreCategories = ref([].concat(route.query.categorie ?? []).map(String))
const filtreMarques = ref([])

function normaliserProduits(liste) {
  return liste
    .filter((produit) => produit && produit.id != null)
    .map((produit) => ({
      id: String(produit.id),
      nom:
        typeof produit.nom === 'string' && produit.nom.trim() ? produit.nom : 'Nom non renseigné',
      marque: typeof produit.marque === 'string' ? produit.marque : '',
      image: typeof produit.image === 'string' ? produit.image : '',
      details: typeof produit.details === 'string' ? produit.details : '',
      categorie: typeof produit.categorie === 'string' ? produit.categorie : '',
      nutriScore: /^[A-E]$/.test(
        String(produit.nutriScore ?? produit.nutriscore ?? '').toUpperCase(),
      )
        ? String(produit.nutriScore ?? produit.nutriscore).toUpperCase()
        : simulerIndicateurs(String(produit.id)).nutriScore,
      nova: [1, 2, 3, 4].includes(Number(produit.nova))
        ? Number(produit.nova)
        : simulerIndicateurs(String(produit.id)).nova,
      unite: produit.unite === 'ml' ? 'ml' : 'g',
      sodium: produit.sodium ?? null,
      calories: produit.calories ?? null,
      proteines: produit.proteines ?? null,
      prix: produit.prix ?? null,
    }))
}

async function chargerProduits() {
  chargement.value = true
  erreur.value = ''

  const controleur = new AbortController()
  const delai = setTimeout(() => controleur.abort(), 20000)

  try {
    const params = new URLSearchParams({
      unite: unite.value,
      tri: tri.value,
      ordre: ordre.value,
      limit: 100000,
    })
    if (recherche.value.trim()) {
      params.set('recherche', recherche.value.trim())
    }
    const reponse = await fetch(`${API_URL.replace(/\/$/, '')}/produits?${params}`, {
      signal: controleur.signal,
    })

    if (!reponse.ok) {
      throw new Error(`Erreur HTTP ${reponse.status}`)
    }

    const donnees = await reponse.json()

    if (!Array.isArray(donnees)) {
      throw new Error('Le serveur ne renvoie pas une liste de produits.')
    }

    produits.value = normaliserProduits(donnees)
  } catch (e) {
    console.error('Chargement des produits :', e)
    erreur.value =
      e.name === 'AbortError'
        ? 'Le serveur met trop de temps à répondre. Réessayez.'
        : 'Impossible de charger les produits. Vérifiez la connexion au serveur, puis réessayez.'
  } finally {
    clearTimeout(delai)
    chargement.value = false
  }
}

const comptesNutri = computed(() => compter(produits.value, (p) => p.nutriScore))
const comptesNova = computed(() => compter(produits.value, (p) => p.nova))
const comptesCategories = computed(() => compter(produits.value, (p) => p.categorie))

const marquesDisponibles = computed(() => {
  const compte = compter(produits.value, (p) => p.marque)
  return Object.entries(compte)
    .map(([nom, n]) => ({ nom, n }))
    .sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, 'fr'))
})

const nbFiltres = computed(
  () =>
    (filtreNutriScore.value ? 1 : 0) +
    (filtreNova.value ? 1 : 0) +
    filtreCategories.value.length +
    filtreMarques.value.length,
)

function choisirNutriScore(score) {
  filtreNutriScore.value = filtreNutriScore.value === score ? '' : score
}

function choisirNova(niveau) {
  filtreNova.value = filtreNova.value === niveau ? 0 : niveau
}

function basculerCategorie(code) {
  filtreCategories.value = filtreCategories.value.includes(code)
    ? filtreCategories.value.filter((c) => c !== code)
    : [...filtreCategories.value, code]
}

function basculerMarque(marque) {
  filtreMarques.value = filtreMarques.value.includes(marque)
    ? filtreMarques.value.filter((m) => m !== marque)
    : [...filtreMarques.value, marque]
}

function effacerFiltres() {
  filtreNutriScore.value = ''
  filtreNova.value = 0
  filtreCategories.value = []
  filtreMarques.value = []
}
const produitsFiltres = computed(() =>
  produits.value.filter((produit) => {
    const correspondNutri = !filtreNutriScore.value || produit.nutriScore === filtreNutriScore.value
    const correspondNova = !filtreNova.value || produit.nova === filtreNova.value
    const correspondCategorie =
      !filtreCategories.value.length || filtreCategories.value.includes(produit.categorie)
    const correspondMarque =
      !filtreMarques.value.length || filtreMarques.value.includes(produit.marque)

    return correspondNutri && correspondNova && correspondCategorie && correspondMarque
  }),
)

const chargerProduitAvecDebounce = debounce(chargerProduits, 400)
onBeforeUnmount(() => chargerProduitAvecDebounce.cancel())

onMounted(chargerProduits)
watch([unite, tri, ordre], chargerProduits)
watch(recherche, chargerProduitAvecDebounce)

// SI LA CATÉGORIE CHANGE PENDANT QU'ON EST SUR LA PAGE
watch(
  () => route.query.categorie,
  (valeur) => {
    filtreCategories.value = [].concat(valeur ?? []).map(String)
  },
)
</script>

<template>
  <main class="page-produits">
    <section class="hero">
      <div class="container">
        <h1>Tous les produits</h1>
        <p>Parcourez les produits alimentaires disponibles dans notre base de données.</p>
        <label for="recherche-produits" class="visually-hidden">Rechercher un produit</label>
        <input
          id="recherche-produits"
          v-model="recherche"
          type="search"
          placeholder="Rechercher par nom"
          autocomplete="off"
        />
      </div>
    </section>

    <section
      class="container py-5"
      aria-labelledby="titre-liste-produits"
      :class="{ 'avec-barre': comparaisonActive && selection.length }"
    >
      <button
        type="button"
        class="bouton-filtres"
        :aria-expanded="filtresOuverts"
        aria-controls="colonne-filtres"
        @click="filtresOuverts = !filtresOuverts"
      >
        Filtres
        <span v-if="nbFiltres" class="compteur">{{ nbFiltres }}</span>
        <span aria-hidden="true">{{ filtresOuverts ? '▴' : '▾' }}</span>
      </button>

      <div class="row g-4">
        <aside
          id="colonne-filtres"
          class="col-12 col-lg-3 colonne-filtres"
          :class="{ ouvert: filtresOuverts }"
          aria-label="Filtres"
        >
          <div class="filtres">
            <div class="filtres-header">
              <h2>Filtres</h2>
              <button type="button" :disabled="!nbFiltres" @click="effacerFiltres">
                Tout effacer
              </button>
            </div>

            <h3>Nutri-Score</h3>
            <div class="nutri-buttons">
              <button
                v-for="score in ['A', 'B', 'C', 'D', 'E']"
                :key="score"
                type="button"
                :class="['nutri', { selected: filtreNutriScore === score }]"
                :disabled="!comptesNutri[score] && filtreNutriScore !== score"
                @click="choisirNutriScore(score)"
              >
                {{ score }}
              </button>
            </div>

            <h3 class="sous-filtre">Groupe NOVA</h3>
            <div class="nutri-buttons">
              <button
                v-for="niveau in [1, 2, 3, 4]"
                :key="niveau"
                type="button"
                :class="['nutri', { selected: filtreNova === niveau }]"
                :disabled="!comptesNova[niveau] && filtreNova !== niveau"
                @click="choisirNova(niveau)"
              >
                {{ niveau }}
              </button>
            </div>
          </div>

          <div class="filtres">
            <h3>Catégories</h3>
            <div class="chips">
              <button
                v-for="categorie in CATEGORIES"
                :key="categorie.code"
                type="button"
                :class="{ active: filtreCategories.includes(categorie.code) }"
                :disabled="
                  !comptesCategories[categorie.code] && !filtreCategories.includes(categorie.code)
                "
                @click="basculerCategorie(categorie.code)"
              >
                {{ categorie.nom }}
                <span class="nb">{{ comptesCategories[categorie.code] ?? 0 }}</span>
              </button>
            </div>
          </div>

          <div v-if="marquesDisponibles.length >= 2" class="filtres">
            <h3>Marques</h3>
            <div class="chips">
              <button
                v-for="marque in marquesDisponibles"
                :key="marque.nom"
                type="button"
                :class="{ active: filtreMarques.includes(marque.nom) }"
                @click="basculerMarque(marque.nom)"
              >
                {{ marque.nom }}
                <span class="nb">{{ marque.n }}</span>
              </button>
            </div>
          </div>
        </aside>

        <div class="col-12 col-lg-9">
          <div class="entete-liste">
            <div class="controles-tri">
              <label class="champ">
                <span class="champ-nom">Unité</span>
                <select v-model="unite">
                  <option value="g">Pour 100 g</option>
                  <option value="ml">Pour 100 ml</option>
                </select>
              </label>

              <label class="champ">
                <span class="champ-nom">Trier par</span>
                <select v-model="tri">
                  <option value="az">Nom (A-Z)</option>
                  <option value="sodium">Sodium</option>
                  <option value="calories">Calories</option>
                  <option value="proteines">Protéines</option>
                </select>
              </label>

              <label class="champ">
                <span class="champ-nom">Ordre</span>
                <select v-model="ordre">
                  <option value="asc">Croissant</option>
                  <option value="desc">Décroissant</option>
                </select>
              </label>
            </div>
            <h2 id="titre-liste-produits" v-show="!chargement">
              {{ produitsFiltres.length }}
              {{ produitsFiltres.length > 1 ? 'produits' : 'produit' }}
              {{ recherche.trim() ? 'trouvé(s)' : 'disponible(s)' }}
            </h2>
            <button
              type="button"
              class="bouton-secondaire"
              :disabled="chargement"
              @click="chargerProduits"
            >
              Actualiser
            </button>
          </div>

          <div v-if="chargement" class="text-center py-5" role="status">
            <div class="spinner-border" aria-hidden="true"></div>
            <p class="mt-2">Chargement…</p>
          </div>

          <div v-else-if="erreur" class="message" role="alert">
            <p>{{ erreur }}</p>
            <button type="button" class="bouton-principal" @click="chargerProduits">
              Réessayer
            </button>
          </div>

          <p v-else-if="!produits.length" class="message">
            Aucun produit n'est disponible pour le moment.
          </p>

          <div v-else-if="!produitsFiltres.length" class="message">
            <p>Aucun produit ne correspond à votre recherche ou vos filtres.</p>
            <button type="button" class="bouton-secondaire" @click="effacerFiltres">
              Effacer les filtres
            </button>
          </div>

          <ul v-else class="liste">
            <li
              v-for="produit in produitsFiltres"
              :key="produit.id"
              :class="['ligne', { cochee: selection.includes(produit.id) }]"
            >
              <input
                v-if="comparaisonActive"
                type="checkbox"
                class="case"
                :checked="selection.includes(produit.id)"
                :disabled="selectionPleine && !selection.includes(produit.id)"
                :aria-label="`Sélectionner ${produit.nom} pour la comparaison`"
                @change="rechercheStore.basculerSelection(produit.id)"
              />

              <router-link
                :to="`/produit/${produit.id}`"
                class="carte-lien"
                :aria-label="`Voir la fiche de ${produit.nom}`"
              >
                <div :class="['vignette', { sans: !produit.image || imagesCassees[produit.id] }]">
                  <img
                    v-if="produit.image && !imagesCassees[produit.id]"
                    :src="produit.image"
                    :alt="produit.nom"
                    loading="lazy"
                    @error="imagesCassees[produit.id] = true"
                  />
                  <span v-else>Aucune image</span>
                </div>

                <div class="infos">
                  <p v-if="produit.marque" class="marque">{{ produit.marque }}</p>
                  <h3>{{ produit.nom }}</h3>
                  <p v-if="produit.details" class="details">{{ produit.details }}</p>

                  <span v-if="nomCategorie(produit.categorie)" class="etiquette">
                    {{ nomCategorie(produit.categorie) }}
                  </span>

                  <p class="valeurs">
                    Pour 100 {{ produit.unite }} : sodium {{ formaterNombre(produit.sodium) }} mg ·
                    calories {{ formaterNombre(produit.calories) }} kcal · protéines
                    {{ formaterNombre(produit.proteines) }} g
                  </p>
                  <ZoneExtensions zone="badges-produit" :produit="produit" compact />
                </div>

                <div class="indicateurs">
                  <div class="indic">
                    <span :class="['score', 'nutri-' + (produit.nutriScore || 'inconnu')]">
                      {{ produit.nutriScore || '?' }}
                    </span>
                    <small>Nutri-Score</small>
                  </div>
                  <div class="indic">
                    <span class="nova">{{ produit.nova || '–' }}</span>
                    <small>NOVA</small>
                  </div>
                </div>
              </router-link>

              <ZoneExtensions zone="actions-produit" :produit="produit" />
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Barre de comparaison -->
    <div v-if="comparaisonActive && selection.length" class="barre-comparaison" role="status">
      <div class="barre-infos">
        <span>
          {{ selection.length }}
          {{ selection.length > 1 ? 'produits sélectionnés' : 'produit sélectionné' }}
        </span>
        <small v-if="selectionPleine">Maximum de {{ MAX_COMPARAISON }} produits atteint</small>
        <small v-else>Sélectionnez {{ MAX_COMPARAISON }} produits pour comparer</small>
      </div>

      <div class="barre-actions">
        <router-link
          v-if="selectionPleine"
          :to="{ name: 'comparer', query: { codes: selection.join(',') } }"
          class="comparer"
        >
          Comparer côte à côte →
        </router-link>
        <span v-else class="comparer desactive" aria-disabled="true">Comparer côte à côte →</span>
      </div>
    </div>
  </main>
</template>

<style scoped>
.page-produits {
  --orange: #f58220;
  --brun: #532509;
  --brun-clair: #713613;
  --creme: #fff0e2;
  --bordure: #edd9cc;
  --texte-doux: #67594f;
  --nutri-A: #1e8f4e;
  --nutri-B: #85bb2f;
  --nutri-C: #f8c93e;
  --nutri-D: #ee8100;
  --nutri-E: #e63e11;
  color: #29211d;
}

.page-produits.avec-barre {
  padding-bottom: 90px;
}

.hero {
  padding: 42px 0;
  background: linear-gradient(125deg, var(--creme), #fff9f5 72%);
}

.hero h1 {
  margin: 0 0 10px;
  font-size: clamp(32px, 4vw, 44px);
}

.hero p {
  margin-bottom: 20px;
  color: var(--texte-doux);
}

.hero input {
  width: 100%;
  max-width: 700px;
  padding: 14px 16px;
  border: 1px solid #e8c9b7;
  border-radius: 12px;
  background: white;
  font: inherit;
}

.bouton-filtres {
  display: none;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 11px 16px;
  border: 1px solid var(--bordure);
  border-radius: 10px;
  background: white;
  color: var(--brun-clair);
  font-weight: bold;
  cursor: pointer;
}

.compteur {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--brun);
  color: white;
  font-size: 12px;
}

@media (max-width: 991px) {
  .bouton-filtres {
    display: inline-flex;
  }
  .colonne-filtres {
    display: none;
  }
  .colonne-filtres.ouvert {
    display: block;
  }
}

@media (min-width: 992px) {
  .colonne-filtres {
    position: sticky;
    top: 20px;
    align-self: flex-start;
    max-height: calc(100vh - 40px);
    overflow-y: auto;
  }
}

.filtres {
  margin-bottom: 16px;
  padding: 22px;
  border: 1px solid var(--bordure);
  border-radius: 24px;
  background: white;
}

.filtres-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.filtres-header h2 {
  margin: 0;
  font-size: 21px;
}

.filtres-header button {
  border: 0;
  background: transparent;
  color: var(--brun-clair);
  font-weight: bold;
  cursor: pointer;
}

.filtres-header button:disabled {
  opacity: 0.35;
  cursor: default;
}

.filtres h3 {
  margin: 0 0 10px;
  color: var(--texte-doux);
  font-size: 15px;
}

.filtres h3.sous-filtre {
  margin-top: 18px;
}

.nutri-buttons {
  display: flex;
  gap: 6px;
}

.nutri {
  width: 42px;
  height: 40px;
  border: 1px solid var(--bordure);
  border-radius: 10px;
  background: var(--creme);
  color: var(--brun);
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
}

.nutri.selected {
  border-color: var(--brun);
  background: var(--brun);
  color: white;
}

.nutri:disabled,
.chips button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chips button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid var(--bordure);
  border-radius: 999px;
  background: var(--creme);
  color: var(--brun);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.chips button.active {
  border-color: var(--brun);
  background: var(--brun);
  color: white;
}

.chips .nb {
  min-width: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(83, 37, 9, 0.1);
  font-size: 12px;
  font-weight: bold;
  text-align: center;
}

.entete-liste {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.entete-liste h2 {
  margin: 0;
  font-size: 24px;
}

.controles-tri {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.champ {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.champ-nom {
  color: var(--texte-doux);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.champ select {
  min-width: 150px;
  padding: 10px 40px 10px 14px;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  appearance: none;
  background-color: white;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23532509' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  background-size: 12px;
  color: var(--brun);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}

.champ select:hover {
  border-color: var(--orange);
}

.champ select:focus-visible {
  border-color: var(--orange);
  box-shadow: 0 0 0 3px rgba(245, 130, 32, 0.25);
}

@media (max-width: 780px) {
  .champ {
    flex: 1;
    min-width: 140px;
  }

  .champ select {
    width: 100%;
  }
}

.bouton-secondaire,
.bouton-principal {
  padding: 10px 16px;
  border: 1px solid var(--bordure);
  border-radius: 10px;
  background: white;
  color: var(--brun-clair);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.bouton-principal {
  border-color: var(--brun);
  background: var(--brun);
  color: white;
}

button:disabled {
  cursor: wait;
  opacity: 0.6;
}

.message {
  padding: 24px;
  border: 1px dashed var(--bordure);
  border-radius: 14px;
  background: #fff9f5;
  color: var(--texte-doux);
}

.message p {
  margin: 0 0 12px;
}

/* ---------- Liste des produits (identique à /resultat) ---------- */
.liste {
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--bordure);
  border-radius: 24px;
  background: white;
  list-style: none;
}

.ligne {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--bordure);
}

.ligne:last-child {
  border-bottom: 0;
}
.ligne:hover {
  background: #fffaf6;
}

.ligne.cochee {
  background: var(--creme);
  box-shadow: inset 4px 0 0 var(--orange);
}

.case {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  accent-color: var(--brun);
}

.carte-lien {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 18px;
  color: inherit;
  text-decoration: none;
}

.carte-lien:focus-visible {
  outline: 3px solid var(--orange);
  outline-offset: 2px;
}

.vignette {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 94px;
  height: 94px;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  background: white;
  color: var(--texte-doux);
  font-size: 12px;
  text-align: center;
}

.vignette.sans {
  border-style: dashed;
  background: var(--creme);
}

.vignette img {
  width: 100%;
  height: 100%;
  padding: 6px;
  object-fit: contain;
}

.infos {
  flex: 1;
  min-width: 0;
}

.marque {
  margin: 0 0 2px;
  color: var(--texte-doux);
  font-size: 11px;
  text-transform: uppercase;
}

.infos h3 {
  margin: 0 0 2px;
  font-size: 20px;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.details {
  margin: 0;
  color: var(--texte-doux);
  font-size: 14px;
}

.etiquette {
  display: inline-block;
  max-width: 100%;
  margin-top: 6px;
  padding: 3px 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--creme);
  color: var(--brun-clair);
  font-size: 12px;
  font-weight: bold;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.valeurs {
  margin: 8px 0 0;
  color: var(--texte-doux);
  font-size: 13px;
}

.indicateurs {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 14px;
}

.indic {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.indic small {
  color: var(--texte-doux);
  font-size: 10px;
  text-transform: uppercase;
}

.score,
.nova {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  font-size: 18px;
  font-weight: bold;
}

.score {
  color: white;
}
.score.nutri-A {
  background: var(--nutri-A);
}
.score.nutri-B {
  background: var(--nutri-B);
}
.score.nutri-C {
  background: var(--nutri-C);
}
.score.nutri-D {
  background: var(--nutri-D);
}
.score.nutri-E {
  background: var(--nutri-E);
}

.score.nutri-inconnu {
  background: #e8ddd3;
  color: var(--texte-doux);
}

.nova {
  border: 1px solid var(--bordure);
  background: white;
  color: var(--brun);
}

/* --- Barre de comparaison --- */
.barre-comparaison {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 28px;
  background: var(--brun);
  color: white;
  box-shadow: 0 -6px 20px rgba(83, 37, 9, 0.18);
}

.barre-infos {
  display: flex;
  flex-direction: column;
}

.barre-infos small {
  opacity: 0.8;
  font-size: 12px;
}

.barre-actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.comparer {
  padding: 14px 20px;
  border-radius: 10px;
  background: var(--orange);
  color: white;
  font-weight: bold;
  text-decoration: none;
}

.comparer.desactive {
  opacity: 0.5;
  pointer-events: none;
}

button:focus-visible,
select:focus-visible,
input:focus-visible,
a:focus-visible {
  outline: 3px solid var(--orange);
  outline-offset: 3px;
}

.barre-comparaison :focus-visible {
  outline-color: white;
}



@media (max-width: 780px) {
  .entete-liste {
    flex-direction: column;
    align-items: flex-start;
  }

  .ligne {
    align-items: flex-start;
    gap: 12px;
    padding: 14px 12px;
  }

  .case {
    margin-top: 4px;
  }

  .carte-lien {
    flex-wrap: wrap;
    gap: 12px;
  }

  .vignette {
    width: 72px;
    height: 72px;
  }

  .infos {
    flex: 1 1 calc(100% - 90px);
  }

  .infos h3 {
    font-size: 17px;
  }

  .indicateurs {
    flex-basis: 100%;
    justify-content: flex-start;
  }

  .barre-comparaison {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 16px;
  }

  .barre-actions {
    justify-content: space-between;
  }

}
</style>
