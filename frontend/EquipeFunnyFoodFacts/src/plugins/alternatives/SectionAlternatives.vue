<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { nomCategorie } from '../../utils/produits'
import { estFonctionnaliteDisponible } from '../gestionnaire'
import { useProfilStore } from '../profil-allergenes/stores/profil'
import { chargerCategorie, trouverAlternatives } from './alternatives'
import ZoneExtensions from '../ZoneExtensions.vue'

const props = defineProps({ produit: { type: Object, default: null } })

const candidats = ref([])
const chargement = ref(false)
const erreur = ref('')
const imagesCassees = reactive({})

const categorie = computed(() => props.produit?.categorieCode || '')

// Collaboration entre plugins : si le profil allergenes est actif,
// on n'affiche pas d'alternative qui declencherait une alerte.
const profil = useProfilStore()
const filtreProfil = computed(() => estFonctionnaliteDisponible('profil-allergenes') && !profil.estVide)

const alternatives = computed(() => {
  if (!props.produit) return []
  return trouverAlternatives(props.produit, candidats.value, {
    exclure: (p) => filtreProfil.value && profil.analyser(p).alertes.length > 0,
  })
})

const comparaisonActive = computed(() => estFonctionnaliteDisponible('comparaison'))

async function charger() {
  candidats.value = []
  erreur.value = ''
  if (!categorie.value) return
  chargement.value = true
  try {
    candidats.value = await chargerCategorie(categorie.value, props.produit.unite)
  } catch {
    erreur.value = 'Impossible de charger les alternatives pour le moment.'
  } finally {
    chargement.value = false
  }
}

watch(() => props.produit?.id, charger, { immediate: true })
</script>

<template>
  <section class="alternatives" aria-labelledby="titre-alternatives">
    <div class="entete-section">
      <div>
        <span class="surtitre"><i class="bi bi-stars" aria-hidden="true"></i> MEILLEURE ALTERNATIVE</span>
        <h2 id="titre-alternatives">Un meilleur choix dans la même catégorie</h2>
        <p v-if="categorie" class="sous-titre">
          Catégorie {{ nomCategorie(categorie) || categorie }}
          <template v-if="filtreProfil"> · filtré selon votre profil</template>
        </p>
      </div>
    </div>

    <p v-if="!categorie" class="message">Ce produit n’a pas de catégorie : impossible de chercher des alternatives.</p>
    <div v-else-if="chargement" class="message"><span class="spinner" aria-hidden="true"></span> Recherche d’alternatives…</div>
    <p v-else-if="erreur" class="message" role="alert">{{ erreur }}</p>
    <p v-else-if="!alternatives.length" class="message">
      <i class="bi bi-trophy" aria-hidden="true"></i>
      Ce produit fait déjà partie des meilleurs choix de sa catégorie.
    </p>

    <ul v-else class="grille">
      <li v-for="{ produit: alt, raisons } in alternatives" :key="alt.id" class="carte">
        <RouterLink :to="`/produit/${alt.id}`" class="lien-carte">
          <div class="image">
            <img
              v-if="alt.image && !imagesCassees[alt.id]"
              :src="alt.image"
              :alt="alt.nom"
              loading="lazy"
              @error="imagesCassees[alt.id] = true"
            />
            <i v-else class="bi bi-image" aria-hidden="true"></i>
            <span :class="['score', `nutri-${alt.nutriScore}`]">{{ alt.nutriScore }}</span>
          </div>
          <p v-if="alt.marque" class="marque">{{ alt.marque }}</p>
          <h3>{{ alt.nom }}</h3>
        </RouterLink>

        <ul class="raisons">
          <li v-for="raison in raisons" :key="raison"><i class="bi bi-check2" aria-hidden="true"></i> {{ raison }}</li>
        </ul>

        <ZoneExtensions zone="badges-produit" :produit="alt" compact />

        <div class="actions-carte">
          <RouterLink :to="`/produit/${alt.id}`" class="bouton secondaire petit">Voir la fiche</RouterLink>
          <RouterLink
            v-if="comparaisonActive"
            :to="{ name: 'comparer', query: { codes: `${produit.id},${alt.id}` } }"
            class="bouton secondaire petit"
          >
            <i class="bi bi-columns-gap" aria-hidden="true"></i> Comparer
          </RouterLink>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
@import '../styles-plugins.css';

.alternatives {
  padding: 26px;
  border: 1px solid var(--bordure);
  border-radius: 22px;
  background: linear-gradient(160deg, #f6fbf6, white 55%);
}

.surtitre {
  color: #2f7d4a;
}

.entete-section h2 {
  margin: 6px 0 4px;
  color: var(--brun);
  font-size: 24px;
}

.sous-titre {
  margin: 0 0 18px;
  color: var(--texte-doux);
  font-size: 14px;
}

.message {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  color: var(--texte-doux);
}

.grille {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  align-items: start;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.carte {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border: 1px solid var(--bordure);
  border-radius: 16px;
  background: white;
}

.lien-carte {
  color: inherit;
  text-decoration: none;
}

.lien-carte:hover h3 {
  text-decoration: underline;
}

.image {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 130px;
  margin-bottom: 10px;
  color: var(--bordure-forte);
  font-size: 34px;
}

.image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.score {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: white;
  font-size: 16px;
  font-weight: bold;
}

.score.nutri-A { background: var(--nutri-A, #038141); }
.score.nutri-B { background: var(--nutri-B, #85bb2f); }
.score.nutri-C { background: var(--nutri-C, #fecb02); }
.score.nutri-D { background: var(--nutri-D, #ee8100); }
.score.nutri-E { background: var(--nutri-E, #e63e11); }

.marque {
  margin: 0;
  color: var(--texte-doux);
  font-size: 11px;
  text-transform: uppercase;
}

.carte h3 {
  margin: 2px 0 0;
  font-size: 16px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.raisons {
  margin: 0;
  padding: 0;
  list-style: none;
  color: #2f6b3a;
  font-size: 14px;
  font-weight: 600;
}

.raisons li + li {
  margin-top: 3px;
}

.actions-carte {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
}

.spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 3px solid var(--bordure);
  border-top-color: var(--brun);
  border-radius: 50%;
  animation: tourner 0.8s linear infinite;
}

@keyframes tourner {
  to { transform: rotate(360deg); }
}
</style>
