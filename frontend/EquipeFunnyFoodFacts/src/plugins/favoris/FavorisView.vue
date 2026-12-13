<script setup>
import { computed, onMounted, reactive } from 'vue'
import { useFavorisStore } from './stores/favoris'
import { appelerApi, convertirProduit } from '../../utils/produits'
import { estFonctionnaliteDisponible } from '../gestionnaire'
import ZoneExtensions from '../ZoneExtensions.vue'

const favoris = useFavorisStore()
const imagesCassees = reactive({})

// Avec 2 favoris, on peut les ouvrir directement dans le comparateur
const comparaisonActive = computed(() => estFonctionnaliteDisponible('comparaison'))
const lienComparer = computed(() => ({
  name: 'comparer',
  query: { codes: favoris.ids.slice(0, 2).join(',') },
}))

// Les anciens favoris ne contiennent que l'id : on va chercher le nom et l'image
onMounted(() => {
  favoris.produits
    .filter((p) => p.incomplet)
    .forEach(async (p) => {
      try {
        const brut = await appelerApi(`/produits/${encodeURIComponent(p.id)}`)
        favoris.completer(convertirProduit({ id: p.id, ...(Array.isArray(brut) ? brut[0] : brut) }))
      } catch {
        // produit introuvable : on garde la carte telle quelle
      }
    })
})

function toutRetirer() {
  if (confirm('Retirer tous les produits de vos favoris ?')) favoris.vider()
}
</script>

<template>
  <main class="page-plugin">
    <header class="entete">
      <span class="surtitre">EXTENSION FAVORIS</span>
      <h1>Mes favoris</h1>
      <p>Retrouvez rapidement les produits que vous avez gardés de côté.</p>
    </header>

    <div v-if="!favoris.nombre" class="vide">
      <i class="bi bi-heart" aria-hidden="true"></i>
      <h2>Aucun favori pour le moment</h2>
      <p>Cliquez sur le cœur d’un produit pour l’ajouter ici.</p>
      <RouterLink to="/produits" class="bouton principal">Parcourir les produits</RouterLink>
    </div>

    <template v-else>
      <div class="barre-outils">
        <p class="compte">
          {{ favoris.nombre }} {{ favoris.nombre > 1 ? 'produits favoris' : 'produit favori' }}
        </p>
        <div class="actions">
          <RouterLink v-if="comparaisonActive && favoris.nombre >= 2" :to="lienComparer" class="bouton secondaire">
            <i class="bi bi-columns-gap" aria-hidden="true"></i> Comparer les 2 premiers
          </RouterLink>
          <button type="button" class="bouton danger" @click="toutRetirer">
            <i class="bi bi-trash" aria-hidden="true"></i> Tout retirer
          </button>
        </div>
      </div>

      <ul class="grille">
        <li v-for="produit in favoris.produits" :key="produit.id" class="carte">
          <RouterLink :to="`/produit/${produit.id}`" class="lien-carte">
            <div class="image">
              <img
                v-if="produit.image && !imagesCassees[produit.id]"
                :src="produit.image"
                :alt="produit.nom"
                loading="lazy"
                @error="imagesCassees[produit.id] = true"
              />
              <span v-else>Aucune image</span>
            </div>
            <p v-if="produit.marque" class="marque">{{ produit.marque }}</p>
            <h2>{{ produit.nom }}</h2>
            <ZoneExtensions zone="badges-produit" :produit="produit" compact />
          </RouterLink>

          <div class="actions-carte">
            <button type="button" class="bouton secondaire petit" @click="favoris.retirer(produit.id)">
              <i class="bi bi-heartbreak" aria-hidden="true"></i> Retirer
            </button>
          </div>
        </li>
      </ul>
    </template>
  </main>
</template>

<style scoped>
@import '../styles-plugins.css';

.grille {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.carte {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid var(--bordure);
  border-radius: 18px;
  background: white;
}

.lien-carte {
  flex: 1;
  color: inherit;
  text-decoration: none;
}

.lien-carte:hover h2 {
  text-decoration: underline;
}

.image {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 150px;
  margin-bottom: 12px;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  color: var(--texte-doux);
  font-size: 13px;
}

.image img {
  width: 100%;
  height: 100%;
  padding: 8px;
  object-fit: contain;
}

.marque {
  margin: 0;
  color: var(--texte-doux);
  font-size: 11px;
  text-transform: uppercase;
}

.carte h2 {
  margin: 2px 0 12px;
  font-size: 17px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.actions-carte {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
