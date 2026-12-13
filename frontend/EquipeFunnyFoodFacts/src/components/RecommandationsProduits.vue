<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { API_URL } from '../config'
import { useRecommendStore } from '../stores/recommend'
import { obtenirContributions } from '../plugins/gestionnaire'
import { convertirProduit } from '../utils/produits'
import ZoneExtensions from '../plugins/ZoneExtensions.vue'

const recommandation = useRecommendStore()
const produits = ref([])
const chargement = ref(false)
const erreur = ref('')

// Une extension peut fournir sa propre facon de choisir (ex. Profil allergenes).
// Sans extension active, on garde le choix aleatoire dans la categorie preferee.
const strategies = obtenirContributions('recommandations')
const strategie = computed(() => strategies.value.find((s) => s.estActive()) ?? null)

const visible = computed(() => Boolean(strategie.value || recommandation.categoriePreferee))
const titre = computed(() => strategie.value?.titre ?? 'À découvrir pour vous')
const sousTitre = computed(() =>
  strategie.value ? strategie.value.description() : 'Des produits de votre catégorie la plus consultée.',
)

async function chargerSelonStrategie(choix) {
  const chemins = choix.chemins(recommandation.categoriePreferee)
  const listes = await Promise.all(
    chemins.map(async (chemin) => {
      const reponse = await fetch(`${API_URL.replace(/\/$/, '')}${chemin}`, {
        signal: AbortSignal.timeout(20000),
      })
      if (!reponse.ok) throw new Error('Chargement des recommandations impossible')
      const donnees = await reponse.json()
      if (!Array.isArray(donnees)) throw new Error('Réponse du serveur invalide')
      return donnees
    }),
  )

  const valides = listes.flat().filter((produit) => produit && produit.id != null).map(convertirProduit)
  return choix.choisir(valides, 4)
}

async function chargerProduits() {
  const categorie = recommandation.categoriePreferee
  const choix = strategie.value

  if (choix) {
    chargement.value = true
    erreur.value = ''
    try {
      produits.value = await chargerSelonStrategie(choix)
    } catch {
      erreur.value = 'Les recommandations sont temporairement indisponibles.'
    } finally {
      chargement.value = false
    }
    return
  }

  if (!categorie) return

  chargement.value = true
  erreur.value = ''

  try {
    const parametres = new URLSearchParams({ categorie })

    const reponse = await fetch(`${API_URL.replace(/\/$/, '')}/produits/categorie?${parametres}`, {
      signal: AbortSignal.timeout(20000),
    })

    if (!reponse.ok) {
      throw new Error('Chargement des recommandations impossible')
    }

    const donnees = await reponse.json()

    if (!Array.isArray(donnees)) {
      throw new Error('Réponse du serveur invalide')
    }

    const valides = donnees.filter((produit) => produit && produit.id != null)
    produits.value = melanger(valides).slice(0, 4)
  } catch {
    erreur.value = 'Les recommandations sont temporairement indisponibles.'
  } finally {
    chargement.value = false
  }
}

function melanger(tableau) {
  for (let i = tableau.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[tableau[i], tableau[j]] = [tableau[j], tableau[i]]
  }
  return tableau
}

onMounted(chargerProduits)

// Si on installe, desinstalle ou vide le profil, les recommandations changent
watch(strategie, chargerProduits)
</script>

<template>
  <section
    v-if="visible"
    class="recommandations container"
    aria-labelledby="titre-recommandations"
  >
    <h2 id="titre-recommandations">{{ titre }}</h2>
    <p class="sous-titre">{{ sousTitre }}</p>

    <p v-if="chargement" role="status">Chargement des recommandations…</p>

    <div v-else-if="erreur" role="status">
      <p>{{ erreur }}</p>
      <button type="button" @click="chargerProduits">Réessayer</button>
    </div>

    <p v-else-if="!produits.length">
      {{ strategie ? 'Aucun produit ne correspond à votre profil pour le moment.' : 'Aucun produit disponible dans cette catégorie.' }}
    </p>

    <div v-else class="row g-4">
      <article v-for="produit in produits" :key="produit.id" class="col-12 col-sm-6 col-lg-3">
        <div class="carte-recommandation">
          <RouterLink :to="`/produit/${produit.id}`" class="image-lien">
            <img
              v-if="produit.image"
              :src="produit.image"
              :alt="produit.nom || 'Produit'"
              loading="lazy"
              @error="produit.image = ''"
            />

            <div v-else class="image-absente">Image non disponible</div>
          </RouterLink>

          <p v-if="produit.marque" class="marque">{{ produit.marque }}</p>
          <h3>{{ produit.nom || 'Nom non renseigné' }}</h3>

          <!-- Badges des extensions (ex. « Aucune alerte pour votre profil ») -->
          <ZoneExtensions zone="badges-produit" :produit="produit" compact class="badges" />

          <RouterLink :to="`/produit/${produit.id}`"> Voir la fiche </RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.recommandations {
  padding-top: 40px;
  padding-bottom: 24px;
}

.badges {
  margin-bottom: 14px;
}

.carte-recommandation {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 20px;
  border: 1px solid #dabca9;
  border-radius: 12px;
  background: white;
}
.image-lien {
  display: block;
  color: inherit;
  text-decoration: none;
}
img,
.image-absente {
  width: 100%;
  height: 170px;
  margin-bottom: 16px;
  padding: 12px;
  background: #fff0e2;
  object-fit: contain;
}

.image-absente {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.marque {
  margin-bottom: 6px;
  color: #67594f;
  font-size: 13px;
}

h3 {
  margin-bottom: 16px;
  font-size: 19px;
  overflow-wrap: anywhere;
}

a {
  margin-top: auto;
  color: #713613;
  font-weight: bold;
}

a:focus-visible,
button:focus-visible {
  outline: 3px solid #713613;
  outline-offset: 3px;
}
</style>
