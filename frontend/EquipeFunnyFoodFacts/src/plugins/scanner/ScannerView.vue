<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { appelerApi, convertirProduit } from '../../utils/produits'
import ZoneExtensions from '../ZoneExtensions.vue'
import { chercherChezOpenFoodFacts, estCodeBarres, trouverCorrespondances } from './codeBarres'

const CLE_HISTORIQUE = 'application-scanner-historique'

const video = ref(null)
const cameraActive = ref(false)
const messageCamera = ref('')
const codeManuel = ref('')

const recherche = ref(false)
const etape = ref('') // texte affiche pendant la recherche
const produit = ref(null) // produit trouve directement dans notre base
const produitOff = ref(null) // produit reconnu par Open Food Facts
const correspondances = ref([]) // produits semblables dans notre base
const codeIntrouvable = ref('')
const historique = ref(chargerHistorique())

let controles = null // objet retourne par ZXing pour arreter la camera
let dernierCode = ''

function chargerHistorique() {
  try {
    const donnees = JSON.parse(localStorage.getItem(CLE_HISTORIQUE) ?? '[]')
    return Array.isArray(donnees) ? donnees : []
  } catch {
    return []
  }
}

function memoriser(p) {
  const element = { id: p.id, nom: p.nom, marque: p.marque }
  historique.value = [element, ...historique.value.filter((h) => h.id !== p.id)].slice(0, 6)
  localStorage.setItem(CLE_HISTORIQUE, JSON.stringify(historique.value))
}

/* ---------- Camera ---------- */

async function demarrerCamera() {
  messageCamera.value = ''

  // Les navigateurs bloquent la camera hors HTTPS (sauf sur localhost)
  if (!window.isSecureContext) {
    messageCamera.value = 'La caméra est bloquée car la page n’est pas sécurisée. Ouvrez le site en HTTPS '
      + '(ex. la version Vercel) ou sur http://localhost. Vous pouvez aussi taper le code ci-dessous.'
    return
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    messageCamera.value = 'La caméra n’est pas accessible. Elle demande une page en HTTPS (ou localhost) et un navigateur récent.'
    return
  }

  try {
    // La librairie est chargee seulement quand on ouvre la camera
    const { BrowserMultiFormatReader } = await import('@zxing/browser')
    const lecteur = new BrowserMultiFormatReader()
    cameraActive.value = true

    controles = await lecteur.decodeFromConstraints(
      { video: { facingMode: 'environment' } }, // camera arriere sur telephone
      video.value,
      (resultat) => {
        if (!resultat) return
        const code = resultat.getText()
        if (code !== dernierCode) {
          dernierCode = code
          chercherProduit(code)
        }
      },
    )
  } catch (e) {
    console.error('Scanner :', e)
    arreterCamera()
    const messages = {
      NotAllowedError: 'Accès à la caméra refusé. Autorisez la caméra dans votre navigateur, ou tapez le code ci-dessous.',
      NotFoundError: 'Aucune caméra trouvée sur cet appareil. Tapez le code ci-dessous.',
      NotReadableError: 'La caméra est déjà utilisée par une autre application. Fermez-la puis réessayez.',
    }
    messageCamera.value = messages[e?.name] ?? 'Impossible de démarrer la caméra. Vous pouvez taper le code ci-dessous.'
  }
}

function arreterCamera() {
  controles?.stop()
  controles = null
  cameraActive.value = false
  dernierCode = ''
}

onBeforeUnmount(arreterCamera)

/* ---------- Recherche du produit ---------- */

/** Produit de notre base dont l'id est exactement ce code, sinon null. */
async function chercherDansNotreBase(code) {
  try {
    const donnees = await appelerApi(`/produits/${encodeURIComponent(code)}`)
    const brut = Array.isArray(donnees) ? donnees[0] : (donnees?.produit ?? donnees)
    return brut && typeof brut === 'object' ? convertirProduit({ id: code, ...brut }) : null
  } catch {
    return null
  }
}

/** Recherche par texte dans notre base (le backend cherche « nom contient le texte »). */
async function rechercherParNom(texte) {
  const parametres = new URLSearchParams({ recherche: texte, limit: '20' })
  const resultats = []
  // le backend separe les produits en g et en ml : on demande les deux
  for (const unite of ['g', 'ml']) {
    parametres.set('unite', unite)
    try {
      const donnees = await appelerApi(`/produits?${parametres}`)
      if (Array.isArray(donnees)) resultats.push(...donnees.filter((p) => p?.id != null).map(convertirProduit))
    } catch {
      // une unite en erreur n'empeche pas l'autre
    }
  }
  return resultats
}

async function chercherProduit(code) {
  const nettoye = String(code).replace(/\s/g, '')
  if (!nettoye) return

  recherche.value = true
  produit.value = null
  produitOff.value = null
  correspondances.value = []
  codeIntrouvable.value = ''

  try {
    // 1. Le code est peut-etre un id de notre base (ex. « 957302EA » tape a la main)
    etape.value = 'Recherche dans notre base…'
    const direct = await chercherDansNotreBase(nettoye)
    if (direct) {
      produit.value = direct
      memoriser(direct)
      arreterCamera()
      return
    }

    // 2. Code-barres : on demande a Open Food Facts de quel produit il s'agit
    if (estCodeBarres(nettoye)) {
      etape.value = 'Identification du code-barres avec Open Food Facts…'
      const info = await chercherChezOpenFoodFacts(nettoye).catch(() => null)

      if (info) {
        produitOff.value = info
        arreterCamera()
        // 3. Puis on cherche les produits semblables dans notre base
        etape.value = 'Recherche de produits semblables…'
        correspondances.value = await trouverCorrespondances(info, rechercherParNom)
        return
      }
    }

    codeIntrouvable.value = nettoye
  } finally {
    recherche.value = false
    etape.value = ''
  }
}

function validerCodeManuel() {
  if (codeManuel.value.trim()) chercherProduit(codeManuel.value)
}

function effacerHistorique() {
  historique.value = []
  localStorage.removeItem(CLE_HISTORIQUE)
}
</script>

<template>
  <main class="page-plugin">
    <header class="entete">
      <span class="surtitre">EXTENSION SCANNER</span>
      <h1>Scanner un produit</h1>
      <p>Pointez la caméra vers le code-barres, ou tapez les chiffres sous le code.</p>
    </header>

    <div class="disposition">
      <!-- Zone camera -->
      <section class="zone-camera" aria-label="Caméra">
        <div :class="['cadre-video', { active: cameraActive }]">
          <video ref="video" muted playsinline></video>
          <div v-if="cameraActive" class="viseur" aria-hidden="true"></div>
          <div v-else class="camera-eteinte">
            <i class="bi bi-camera-video-off" aria-hidden="true"></i>
            <span>Caméra éteinte</span>
          </div>
        </div>

        <button v-if="!cameraActive" type="button" class="bouton principal" @click="demarrerCamera">
          <i class="bi bi-upc-scan" aria-hidden="true"></i> Démarrer la caméra
        </button>
        <button v-else type="button" class="bouton secondaire" @click="arreterCamera">
          <i class="bi bi-stop-circle" aria-hidden="true"></i> Arrêter la caméra
        </button>

        <p v-if="messageCamera" class="message-erreur" role="alert">{{ messageCamera }}</p>

        <form class="saisie-manuelle" @submit.prevent="validerCodeManuel">
          <label for="code-manuel">Ou entrez le code-barres</label>
          <div class="ligne-saisie">
            <input
              id="code-manuel"
              v-model="codeManuel"
              type="text"
              inputmode="numeric"
              placeholder="ex. : 0055000123456"
              autocomplete="off"
            />
            <button type="submit" class="bouton principal" :disabled="!codeManuel.trim() || recherche">
              Chercher
            </button>
          </div>
        </form>
      </section>

      <!-- Resultat -->
      <section class="zone-resultat" aria-live="polite">
        <div v-if="recherche" class="carte-etat">
          <span class="spinner" aria-hidden="true"></span>
          <p>{{ etape || 'Recherche du produit…' }}</p>
        </div>

        <article v-else-if="produit" class="carte-produit">
          <div class="image">
            <img v-if="produit.image" :src="produit.image" :alt="produit.nom" />
            <i v-else class="bi bi-image" aria-hidden="true"></i>
          </div>
          <p v-if="produit.marque" class="marque">{{ produit.marque }}</p>
          <h2>{{ produit.nom }}</h2>
          <p class="code">Code-barres : {{ produit.id }}</p>
          <ZoneExtensions zone="badges-produit" :produit="produit" class="badges-scan" />

          <div class="actions-produit">
            <RouterLink :to="`/produit/${produit.id}`" class="bouton principal">Voir la fiche</RouterLink>
            <ZoneExtensions zone="actions-produit" :produit="produit" />
          </div>

          <button type="button" class="lien-rescanner" @click="demarrerCamera">
            <i class="bi bi-arrow-repeat" aria-hidden="true"></i> Scanner un autre produit
          </button>
        </article>

        <!-- Code-barres reconnu par Open Food Facts -->
        <article v-else-if="produitOff" class="carte-produit carte-off">
          <p class="source"><i class="bi bi-globe2" aria-hidden="true"></i> Reconnu par Open Food Facts</p>
          <div class="image petite">
            <img v-if="produitOff.image" :src="produitOff.image" :alt="produitOff.nom" />
            <i v-else class="bi bi-image" aria-hidden="true"></i>
          </div>
          <p v-if="produitOff.marque" class="marque">{{ produitOff.marque }}</p>
          <h2>{{ produitOff.nom }}</h2>
          <p class="code">Code-barres : {{ produitOff.code }}<template v-if="produitOff.quantite"> · {{ produitOff.quantite }}</template></p>

          <template v-if="correspondances.length">
            <h3 class="titre-correspondances">Produits semblables dans notre base</h3>
            <ul class="correspondances">
              <li v-for="c in correspondances" :key="c.id">
                <RouterLink :to="`/produit/${c.id}`" class="correspondance">
                  <img v-if="c.image" :src="c.image" :alt="c.nom" loading="lazy" />
                  <span class="texte-correspondance">
                    <strong>{{ c.nom }}</strong>
                    <small v-if="c.marque">{{ c.marque }}</small>
                  </span>
                  <i class="bi bi-chevron-right" aria-hidden="true"></i>
                </RouterLink>
              </li>
            </ul>
          </template>
          <p v-else class="aucune-correspondance">Ce produit n’est pas encore dans notre base.</p>

          <div class="actions-produit">
            <a
              :href="`https://ca.openfoodfacts.org/product/${produitOff.code}`"
              target="_blank"
              rel="noopener noreferrer"
              class="bouton secondaire"
            >
              Voir sur Open Food Facts
            </a>
          </div>

          <button type="button" class="lien-rescanner" @click="demarrerCamera">
            <i class="bi bi-arrow-repeat" aria-hidden="true"></i> Scanner un autre produit
          </button>
        </article>

        <div v-else-if="codeIntrouvable" class="carte-etat" role="alert">
          <i class="bi bi-question-circle" aria-hidden="true"></i>
          <h2>Produit introuvable</h2>
          <p>Le code « {{ codeIntrouvable }} » n’est ni dans notre base, ni sur Open Food Facts.</p>
          <a
            :href="`https://ca.openfoodfacts.org/cgi/product.pl?type=add&code=${codeIntrouvable}`"
            target="_blank"
            rel="noopener noreferrer"
            class="bouton secondaire"
          >
            Ajouter ce produit sur Open Food Facts
          </a>
        </div>

        <div v-else class="carte-etat">
          <i class="bi bi-upc" aria-hidden="true"></i>
          <p>Le produit scanné apparaîtra ici.</p>
        </div>

        <div v-if="historique.length" class="historique">
          <div class="titre-historique">
            <h3>Scans récents</h3>
            <button type="button" class="lien-effacer" @click="effacerHistorique">Effacer</button>
          </div>
          <ul>
            <li v-for="element in historique" :key="element.id">
              <RouterLink :to="`/produit/${element.id}`">
                <strong>{{ element.nom }}</strong>
                <span v-if="element.marque"> · {{ element.marque }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
@import '../styles-plugins.css';

.disposition {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

.zone-camera {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.cadre-video {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--bordure-forte);
  border-radius: 18px;
  background: #2b211b;
}

.cadre-video video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cadre-video:not(.active) video {
  display: none;
}

.camera-eteinte {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #d8c6ba;
}

.camera-eteinte i {
  font-size: 40px;
}

/* Rectangle qui montre ou placer le code-barres */
.viseur {
  position: absolute;
  top: 30%;
  left: 12%;
  width: 76%;
  height: 40%;
  border: 3px solid var(--orange);
  border-radius: 12px;
  box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.35);
}

.message-erreur {
  margin: 0;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fdf0ee;
  color: #8a2e26;
}

.saisie-manuelle {
  width: 100%;
}

.saisie-manuelle label {
  display: block;
  margin-bottom: 6px;
  color: var(--brun);
  font-weight: bold;
}

.ligne-saisie {
  display: flex;
  gap: 10px;
}

.ligne-saisie input {
  flex: 1;
  min-width: 0;
  padding: 11px 14px;
  border: 1px solid var(--bordure-forte);
  border-radius: 10px;
  font: inherit;
  letter-spacing: 1px;
}

.carte-etat,
.carte-produit {
  padding: 26px;
  border: 1px solid var(--bordure);
  border-radius: 18px;
  background: white;
  text-align: center;
}

.carte-etat {
  color: var(--texte-doux);
}

.carte-etat > i {
  display: block;
  margin-bottom: 6px;
  color: var(--brun-clair);
  font-size: 34px;
}

.carte-etat h2 {
  margin: 0 0 6px;
  color: var(--brun);
  font-size: 21px;
}

.carte-etat p {
  margin: 0 0 14px;
}

.carte-produit .image {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 170px;
  margin-bottom: 12px;
  color: var(--bordure-forte);
  font-size: 40px;
}

.carte-produit img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.marque {
  margin: 0;
  color: var(--texte-doux);
  font-size: 12px;
  text-transform: uppercase;
}

.carte-produit h2 {
  margin: 4px 0;
  font-size: 22px;
}

.code {
  margin: 0 0 16px;
  color: var(--texte-doux);
  font-size: 14px;
}

.badges-scan {
  justify-content: center;
  margin-bottom: 16px;
}

.source {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  padding: 3px 10px;
  border-radius: 99px;
  background: #eef5fa;
  color: #2c6e8f;
  font-size: 12px;
  font-weight: bold;
}

.carte-produit .image.petite {
  height: 120px;
}

.titre-correspondances {
  margin: 4px 0 8px;
  color: var(--brun);
  font-size: 16px;
  text-align: left;
}

.correspondances {
  margin: 0 0 16px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  list-style: none;
  text-align: left;
}

.correspondances li + li {
  border-top: 1px solid var(--bordure);
}

.correspondance {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  color: inherit;
  text-decoration: none;
}

.correspondance:hover {
  background: var(--creme-clair);
}

.correspondance img {
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.texte-correspondance {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.texte-correspondance small {
  color: var(--texte-doux);
}

.aucune-correspondance {
  margin: 4px 0 16px;
  color: var(--texte-doux);
}

.actions-produit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.lien-rescanner,
.lien-effacer {
  margin-top: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brun-clair);
  font: inherit;
  font-weight: bold;
  cursor: pointer;
}

.lien-rescanner:hover,
.lien-effacer:hover {
  text-decoration: underline;
}

.historique {
  margin-top: 22px;
}

.titre-historique {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.titre-historique h3 {
  margin: 0 0 8px;
  color: var(--brun);
  font-size: 17px;
}

.lien-effacer {
  margin-top: 0;
  font-size: 14px;
}

.historique ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.historique li a {
  display: block;
  padding: 9px 0;
  border-bottom: 1px solid var(--bordure);
  color: inherit;
  text-decoration: none;
}

.historique li a:hover strong {
  text-decoration: underline;
}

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

@media (max-width: 800px) {
  .disposition {
    grid-template-columns: 1fr;
  }
}
</style>
