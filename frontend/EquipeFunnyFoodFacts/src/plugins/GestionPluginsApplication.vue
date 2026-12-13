<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  obtenirPlugins,
  basculerPlugin,
  obtenirExtensions,
  installerExtension,
  desinstallerExtension,
  basculerExtension,
  estFonctionnaliteDisponible,
} from './gestionnaire'

const route = useRoute()
const router = useRouter()
const plugins = obtenirPlugins()
const extensions = obtenirExtensions()

/* ---------- Liste unifiee : plugins integres + extensions ---------- */

const elements = computed(() => [
  ...plugins.map((p) => ({ ...p, type: 'integre', installe: true })),
  ...extensions.map((e) => ({ ...e, type: 'extension' })),
])

function statut(element) {
  if (!element.installe) return { cle: 'non-installe', texte: 'Non installée' }
  return element.actif ? { cle: 'actif', texte: 'Activée' } : { cle: 'inactif', texte: 'Désactivée' }
}

const stats = computed(() => ({
  actives: elements.value.filter((e) => e.installe && e.actif).length,
  installees: elements.value.filter((e) => e.installe).length,
  aDecouvrir: elements.value.filter((e) => !e.installe).length,
}))

/* ---------- Recherche et filtres ---------- */

const recherche = ref('')
const onglet = ref('toutes')
const categorie = ref('')

const ONGLETS = [
  { cle: 'toutes', texte: 'Toutes' },
  { cle: 'actives', texte: 'Activées' },
  { cle: 'installees', texte: 'Installées' },
  { cle: 'decouvrir', texte: 'À découvrir' },
]

const categories = computed(() => [...new Set(elements.value.map((e) => e.categorie).filter(Boolean))].sort())

const sansAccents = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const elementsFiltres = computed(() => {
  const terme = sansAccents(recherche.value.trim())
  return elements.value.filter((e) => {
    if (onglet.value === 'actives' && !(e.installe && e.actif)) return false
    if (onglet.value === 'installees' && !e.installe) return false
    if (onglet.value === 'decouvrir' && e.installe) return false
    if (categorie.value && e.categorie !== categorie.value) return false
    if (!terme) return true
    return sansAccents(`${e.nom} ${e.resume} ${e.description} ${e.categorie}`).includes(terme)
  })
})

function compteOnglet(cle) {
  return {
    toutes: elements.value.length,
    actives: stats.value.actives,
    installees: stats.value.installees,
    decouvrir: stats.value.aDecouvrir,
  }[cle]
}

function effacerFiltres() {
  recherche.value = ''
  onglet.value = 'toutes'
  categorie.value = ''
}

/* ---------- Notifications ---------- */

const notifications = ref([])
let compteurNotif = 0

function notifier(texte, icone = 'bi-check-circle-fill') {
  const id = ++compteurNotif
  notifications.value.push({ id, texte, icone })
  setTimeout(() => {
    notifications.value = notifications.value.filter((n) => n.id !== id)
  }, 3200)
}

/* ---------- Actions ---------- */

const enCours = reactive({}) // id -> 'installation' | 'desinstallation'
const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function basculer(element) {
  if (element.type === 'integre') basculerPlugin(element.id)
  else basculerExtension(element.id)
  const actif = estFonctionnaliteDisponible(element.id)
  notifier(`Fonctionnalité « ${element.nom} » ${actif ? 'activée' : 'désactivée'}`, actif ? 'bi-toggle-on' : 'bi-toggle-off')
}

async function installer(element) {
  enCours[element.id] = 'installation'
  await attendre(700) // petite attente pour que l'installation soit visible
  installerExtension(element.id)
  delete enCours[element.id]
  notifier(`Fonctionnalité « ${element.nom} » installée et activée`, 'bi-download')
}

async function desinstaller(element) {
  if (!confirm(`Désinstaller « ${element.nom} » ? Vos données sont conservées si vous la réinstallez.`)) return
  enCours[element.id] = 'desinstallation'
  await attendre(400)
  desinstallerExtension(element.id)
  delete enCours[element.id]
  notifier(`Fonctionnalité « ${element.nom} » désinstallée`, 'bi-trash')
}

/* ---------- Panneau de details ---------- */

const idOuvert = ref(null)
const ouvert = computed(() => elements.value.find((e) => e.id === idOuvert.value) ?? null)
const boutonFermer = ref(null)
let dernierFocus = null

async function ouvrir(element) {
  dernierFocus = document.activeElement
  idOuvert.value = element.id
  await nextTick()
  boutonFermer.value?.focus()
}

function fermer() {
  idOuvert.value = null
  dernierFocus?.focus?.()
}

function surTouche(evenement) {
  if (evenement.key === 'Escape' && idOuvert.value) fermer()
}

onMounted(() => window.addEventListener('keydown', surTouche))
onBeforeUnmount(() => window.removeEventListener('keydown', surTouche))

/* ---------- Arrivee depuis une page bloquee (?indisponible=id) ---------- */

const fonctionnaliteBloquee = computed(() =>
  elements.value.find((e) => e.id === route.query.indisponible) ?? null,
)

watch(
  fonctionnaliteBloquee,
  (element) => {
    if (element) ouvrir(element)
  },
  { immediate: true },
)

function retirerAvis() {
  router.replace({ name: 'plugins' })
}
</script>

<template>
  <main class="magasin">
    <!-- En-tete -->
    <header class="entete">
      <div>
        <span class="surtitre">PERSONNALISATION</span>
        <h1>Fonctionnalités</h1>
        <p>Installez et activez seulement ce dont vous avez besoin. Vos choix sont gardés sur cet appareil.</p>
      </div>

      <dl class="stats">
        <div class="stat">
          <dt>Activées</dt>
          <dd>{{ stats.actives }}</dd>
        </div>
        <div class="stat">
          <dt>Installées</dt>
          <dd>{{ stats.installees }}</dd>
        </div>
        <div class="stat">
          <dt>À découvrir</dt>
          <dd>{{ stats.aDecouvrir }}</dd>
        </div>
      </dl>
    </header>

    <p v-if="fonctionnaliteBloquee" class="avis-bloque" role="alert">
      <i class="bi bi-info-circle-fill" aria-hidden="true"></i>
      <span>
        La page demandée fait partie de « {{ fonctionnaliteBloquee.nom }} ».
        {{ fonctionnaliteBloquee.installe ? 'Activez-la' : 'Installez-la' }} pour y accéder.
      </span>
      <button type="button" class="fermer-avis" aria-label="Fermer le message" @click="retirerAvis">
        <i class="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </p>

    <!-- Barre d'outils -->
    <div class="outils">
      <label class="recherche">
        <i class="bi bi-search" aria-hidden="true"></i>
        <span class="visually-hidden">Rechercher une fonctionnalité</span>
        <input v-model="recherche" type="search" placeholder="Rechercher une fonctionnalité…" autocomplete="off" />
      </label>

      <div class="onglets" role="tablist" aria-label="Filtrer par état">
        <button
          v-for="o in ONGLETS"
          :key="o.cle"
          type="button"
          role="tab"
          :aria-selected="onglet === o.cle"
          :class="['onglet', { choisi: onglet === o.cle }]"
          @click="onglet = o.cle"
        >
          {{ o.texte }}
          <span class="nombre">{{ compteOnglet(o.cle) }}</span>
        </button>
      </div>
    </div>

    <div class="categories" role="group" aria-label="Filtrer par catégorie">
      <button type="button" :class="['categorie', { choisie: !categorie }]" @click="categorie = ''">
        Toutes les catégories
      </button>
      <button
        v-for="c in categories"
        :key="c"
        type="button"
        :class="['categorie', { choisie: categorie === c }]"
        @click="categorie = categorie === c ? '' : c"
      >
        {{ c }}
      </button>
    </div>

    <!-- Grille -->
    <div v-if="elementsFiltres.length" class="grille">
      <article
        v-for="element in elementsFiltres"
        :key="element.id"
        :class="['carte', `etat-${statut(element).cle}`]"
        :style="{ '--couleur': element.couleur || '#783c1d' }"
      >
        <button type="button" class="zone-cliquable" :aria-label="`Voir les détails de ${element.nom}`" @click="ouvrir(element)"></button>

        <div class="haut">
          <div class="icone"><i :class="['bi', element.icone]" aria-hidden="true"></i></div>
          <div class="titres">
            <h2>{{ element.nom }}</h2>
            <p class="meta">
              {{ element.categorie }}
              <span v-if="element.type === 'integre'" class="etiquette-integre">Intégré</span>
            </p>
          </div>
        </div>

        <p class="resume">{{ element.resume }}</p>

        <div class="bas">
          <span :class="['statut', `statut-${statut(element).cle}`]">
            <span class="point" aria-hidden="true"></span>{{ statut(element).texte }}
          </span>

          <button
            v-if="!element.installe"
            type="button"
            class="bouton-installer"
            :disabled="!!enCours[element.id]"
            @click="installer(element)"
          >
            <span v-if="enCours[element.id]" class="spinner" aria-hidden="true"></span>
            <i v-else class="bi bi-download" aria-hidden="true"></i>
            {{ enCours[element.id] ? 'Installation…' : 'Installer' }}
          </button>

          <button
            v-else
            type="button"
            role="switch"
            :aria-checked="element.actif"
            :aria-label="`${element.actif ? 'Désactiver' : 'Activer'} ${element.nom}`"
            :class="['interrupteur', { allume: element.actif }]"
            @click="basculer(element)"
          >
            <span class="bille"></span>
          </button>
        </div>
      </article>
    </div>

    <div v-else class="aucun">
      <i class="bi bi-search" aria-hidden="true"></i>
      <p>Aucune fonctionnalité ne correspond à votre recherche.</p>
      <button type="button" class="bouton-texte" @click="effacerFiltres">Effacer les filtres</button>
    </div>

    <!-- Panneau de details -->
    <Transition name="fondu">
      <div v-if="ouvert" class="voile" @click="fermer"></div>
    </Transition>

    <Transition name="glisse">
      <aside
        v-if="ouvert"
        class="panneau"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="`titre-${ouvert.id}`"
        :style="{ '--couleur': ouvert.couleur || '#783c1d' }"
      >
        <div class="panneau-haut">
          <button ref="boutonFermer" type="button" class="fermer" aria-label="Fermer" @click="fermer">
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>

          <div class="icone grande"><i :class="['bi', ouvert.icone]" aria-hidden="true"></i></div>
          <h2 :id="`titre-${ouvert.id}`">{{ ouvert.nom }}</h2>
          <p class="auteur">{{ ouvert.auteur }} · version {{ ouvert.version }}</p>

          <div class="ligne-etiquettes">
            <span :class="['statut', `statut-${statut(ouvert).cle}`]">
              <span class="point" aria-hidden="true"></span>{{ statut(ouvert).texte }}
            </span>
            <span class="etiquette">{{ ouvert.categorie }}</span>
            <span class="etiquette">{{ ouvert.type === 'integre' ? 'Plugin intégré' : 'Extension' }}</span>
          </div>

          <div class="actions-panneau">
            <button
              v-if="!ouvert.installe"
              type="button"
              class="bouton-installer large"
              :disabled="!!enCours[ouvert.id]"
              @click="installer(ouvert)"
            >
              <span v-if="enCours[ouvert.id]" class="spinner" aria-hidden="true"></span>
              <i v-else class="bi bi-download" aria-hidden="true"></i>
              {{ enCours[ouvert.id] ? 'Installation…' : 'Installer' }}
            </button>

            <template v-else>
              <label class="ligne-interrupteur">
                <span>{{ ouvert.actif ? 'Activée' : 'Désactivée' }}</span>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="ouvert.actif"
                  :aria-label="`${ouvert.actif ? 'Désactiver' : 'Activer'} ${ouvert.nom}`"
                  :class="['interrupteur', { allume: ouvert.actif }]"
                  @click="basculer(ouvert)"
                >
                  <span class="bille"></span>
                </button>
              </label>

              <RouterLink v-if="ouvert.lien && ouvert.actif" :to="ouvert.lien.to" class="bouton-ouvrir" @click="fermer">
                Ouvrir <i class="bi bi-arrow-right" aria-hidden="true"></i>
              </RouterLink>
            </template>
          </div>
        </div>

        <div class="panneau-corps">
          <section>
            <h3>Description</h3>
            <p>{{ ouvert.description }}</p>
          </section>

          <section v-if="ouvert.ajouts?.length">
            <h3>Ce que ça ajoute</h3>
            <ul class="liste-icones">
              <li v-for="ajout in ouvert.ajouts" :key="ajout">
                <i class="bi bi-plus-circle" aria-hidden="true"></i>{{ ajout }}
              </li>
            </ul>
          </section>

          <section>
            <h3>Autorisations</h3>
            <ul v-if="ouvert.permissions?.length" class="liste-icones">
              <li v-for="permission in ouvert.permissions" :key="permission.texte">
                <i :class="['bi', permission.icone]" aria-hidden="true"></i>{{ permission.texte }}
              </li>
            </ul>
            <p v-else class="discret">Aucune autorisation particulière.</p>
          </section>

          <section v-if="ouvert.notes">
            <h3>Nouveautés de la version {{ ouvert.version }}</h3>
            <p>{{ ouvert.notes }}</p>
          </section>

          <section v-if="ouvert.type === 'extension' && ouvert.installe" class="zone-danger">
            <h3>Désinstaller</h3>
            <p class="discret">L’extension disparaîtra du site. Vos données restent sur cet appareil.</p>
            <button
              type="button"
              class="bouton-desinstaller"
              :disabled="!!enCours[ouvert.id]"
              @click="desinstaller(ouvert)"
            >
              <i class="bi bi-trash" aria-hidden="true"></i>
              {{ enCours[ouvert.id] === 'desinstallation' ? 'Désinstallation…' : 'Désinstaller' }}
            </button>
          </section>
        </div>
      </aside>
    </Transition>

    <!-- Notifications -->
    <div class="notifications" aria-live="polite">
      <TransitionGroup name="notif">
        <div v-for="n in notifications" :key="n.id" class="notification">
          <i :class="['bi', n.icone]" aria-hidden="true"></i>
          {{ n.texte }}
        </div>
      </TransitionGroup>
    </div>
  </main>
</template>

<style scoped>
.magasin {
  --texte: #38251b;
  --texte-2: #78685e;
  --ligne: #eadbd1;
  --accent: #783c1d;

  width: min(100% - 40px, 1180px);
  min-height: 70vh;
  margin: 0 auto;
  padding: 52px 0 90px;
  color: var(--texte);
}

/* ---------- En-tete ---------- */
.entete {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}

.surtitre {
  color: #a15b32;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.entete h1 {
  margin: 8px 0;
  font-size: clamp(30px, 4vw, 40px);
  font-weight: 750;
}

.entete p {
  max-width: 560px;
  margin: 0;
  color: var(--texte-2);
  line-height: 1.6;
}

.stats {
  display: flex;
  gap: 12px;
  margin: 0;
}

.stat {
  min-width: 110px;
  padding: 12px 18px;
  border: 1px solid var(--ligne);
  border-radius: 14px;
  background: white;
}

.stat dt {
  color: var(--texte-2);
  font-size: 12px;
  font-weight: 600;
}

.stat dd {
  margin: 2px 0 0;
  font-size: 26px;
  font-weight: 750;
}

.avis-bloque {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 22px;
  padding: 13px 16px;
  border: 1px solid #f0c9a8;
  border-radius: 12px;
  background: #fff4ea;
  color: #6b3517;
  font-weight: 600;
}

.avis-bloque span {
  flex: 1;
}

.fermer-avis {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

/* ---------- Outils ---------- */
.outils {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
}

.recherche {
  display: flex;
  flex: 1 1 280px;
  align-items: center;
  gap: 10px;
  max-width: 420px;
  padding: 0 14px;
  border: 1px solid var(--ligne);
  border-radius: 12px;
  background: white;
  color: var(--texte-2);
}

.recherche:focus-within {
  border-color: #c58b63;
  box-shadow: 0 0 0 3px rgba(197, 139, 99, 0.25);
}

.recherche input {
  flex: 1;
  min-width: 0;
  padding: 12px 0;
  border: 0;
  outline: none;
  background: transparent;
  font: inherit;
}

.onglets {
  display: inline-flex;
  padding: 4px;
  border-radius: 12px;
  background: #f2e9e3;
}

.onglet {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--texte-2);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.onglet.choisi {
  background: white;
  color: var(--texte);
  box-shadow: 0 1px 4px rgba(80, 43, 20, 0.12);
}

.nombre {
  min-width: 20px;
  padding: 0 6px;
  border-radius: 99px;
  background: rgba(120, 60, 29, 0.1);
  font-size: 12px;
  text-align: center;
}

.categories {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
}

.categorie {
  padding: 6px 13px;
  border: 1px solid var(--ligne);
  border-radius: 99px;
  background: white;
  color: var(--texte-2);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.categorie.choisie {
  border-color: var(--accent);
  background: var(--accent);
  color: white;
}

/* ---------- Grille de cartes ---------- */
.grille {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 18px;
}

.carte {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  border: 1px solid var(--ligne);
  border-radius: 18px;
  background: white;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
}

.carte:hover {
  border-color: color-mix(in srgb, var(--couleur) 35%, white);
  box-shadow: 0 10px 26px rgba(80, 43, 20, 0.09);
  transform: translateY(-2px);
}

/* Toute la carte ouvre les details, mais les boutons restent au-dessus */
.zone-cliquable {
  position: absolute;
  inset: 0;
  z-index: 0;
  border: 0;
  border-radius: inherit;
  background: transparent;
  cursor: pointer;
}

.zone-cliquable:focus-visible {
  outline: 3px solid #c58b63;
  outline-offset: 2px;
}

.haut,
.bas {
  position: relative;
  z-index: 1;
  pointer-events: none;
}

.bas button {
  pointer-events: auto;
}

.haut {
  display: flex;
  align-items: center;
  gap: 14px;
}

.icone {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 50px;
  height: 50px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--couleur) 13%, white);
  color: var(--couleur);
  font-size: 24px;
}

.etat-non-installe .icone {
  filter: saturate(0.6);
}

.titres h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 0 0;
  color: var(--texte-2);
  font-size: 13px;
}

.etiquette-integre {
  padding: 1px 8px;
  border-radius: 99px;
  background: #f2e9e3;
  color: var(--accent);
  font-size: 11px;
  font-weight: 700;
}

.resume {
  position: relative;
  z-index: 1;
  flex: 1;
  margin: 0;
  color: var(--texte-2);
  font-size: 14px;
  line-height: 1.55;
  pointer-events: none;
}

.bas {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid #f3ebe5;
}

/* ---------- Statut ---------- */
.statut {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

.point {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #b3a399;
}

.statut-actif { color: #2f6b3a; }
.statut-actif .point { background: #3aa357; box-shadow: 0 0 0 3px rgba(58, 163, 87, 0.18); }
.statut-inactif { color: var(--texte-2); }
.statut-non-installe { color: var(--texte-2); }
.statut-non-installe .point { background: transparent; border: 2px solid #b3a399; }

/* ---------- Interrupteur ---------- */
.interrupteur {
  position: relative;
  flex-shrink: 0;
  width: 46px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 99px;
  background: #d6c9c0;
  cursor: pointer;
  transition: background 0.2s;
}

.interrupteur.allume {
  background: #3aa357;
}

.bille {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s;
}

.interrupteur.allume .bille {
  transform: translateX(20px);
}

.interrupteur:focus-visible,
.bouton-installer:focus-visible,
.onglet:focus-visible,
.categorie:focus-visible {
  outline: 3px solid #c58b63;
  outline-offset: 2px;
}

/* ---------- Boutons ---------- */
.bouton-installer {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 15px;
  border: 0;
  border-radius: 10px;
  background: var(--accent);
  color: white;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.bouton-installer:hover:not(:disabled) {
  background: #572a13;
}

.bouton-installer:disabled {
  opacity: 0.75;
  cursor: progress;
}

.bouton-installer.large {
  width: 100%;
  justify-content: center;
  padding: 12px;
  font-size: 15px;
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.45);
  border-top-color: white;
  border-radius: 50%;
  animation: tourner 0.7s linear infinite;
}

@keyframes tourner {
  to { transform: rotate(360deg); }
}

.aucun {
  padding: 50px 20px;
  border: 1px dashed var(--ligne);
  border-radius: 18px;
  color: var(--texte-2);
  text-align: center;
}

.aucun i {
  font-size: 30px;
}

.bouton-texte {
  border: 0;
  background: transparent;
  color: var(--accent);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

/* ---------- Panneau de details ---------- */
.voile {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(40, 25, 15, 0.35);
}

.panneau {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 51;
  display: flex;
  flex-direction: column;
  width: min(440px, 100%);
  overflow-y: auto;
  background: white;
  box-shadow: -12px 0 40px rgba(40, 25, 15, 0.18);
}

.panneau-haut {
  position: relative;
  padding: 30px 28px 24px;
  border-bottom: 1px solid var(--ligne);
  background: linear-gradient(170deg, color-mix(in srgb, var(--couleur) 9%, white), white 70%);
}

.fermer {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.8);
  color: var(--texte);
  cursor: pointer;
}

.fermer:hover {
  background: #f2e9e3;
}

.icone.grande {
  width: 64px;
  height: 64px;
  margin-bottom: 14px;
  border-radius: 18px;
  font-size: 30px;
}

.panneau-haut h2 {
  margin: 0;
  font-size: 24px;
}

.auteur {
  margin: 4px 0 14px;
  color: var(--texte-2);
  font-size: 14px;
}

.ligne-etiquettes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.etiquette {
  padding: 3px 10px;
  border-radius: 99px;
  background: #f2e9e3;
  color: var(--texte-2);
  font-size: 12px;
  font-weight: 600;
}

.actions-panneau {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ligne-interrupteur {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border: 1px solid var(--ligne);
  border-radius: 12px;
  background: white;
  font-weight: 700;
}

.bouton-ouvrir {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px;
  border-radius: 12px;
  background: var(--accent);
  color: white;
  font-weight: 700;
  text-decoration: none;
}

.bouton-ouvrir:hover {
  background: #572a13;
}

.panneau-corps {
  padding: 8px 28px 30px;
}

.panneau-corps section {
  padding: 18px 0;
  border-bottom: 1px solid #f3ebe5;
}

.panneau-corps section:last-child {
  border-bottom: 0;
}

.panneau-corps h3 {
  margin: 0 0 8px;
  color: var(--texte-2);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.panneau-corps p {
  margin: 0;
  line-height: 1.6;
}

.liste-icones {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.liste-icones li {
  display: flex;
  gap: 10px;
  line-height: 1.45;
}

.liste-icones i {
  color: var(--couleur);
}

.discret {
  color: var(--texte-2);
}

.zone-danger .bouton-desinstaller {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 9px 15px;
  border: 1px solid #e3b4ae;
  border-radius: 10px;
  background: white;
  color: #a33c32;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.zone-danger .bouton-desinstaller:hover:not(:disabled) {
  background: #fdf0ee;
}

/* ---------- Notifications ---------- */
.notifications {
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notification {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border-radius: 12px;
  background: #2d1d14;
  color: white;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

/* ---------- Animations ---------- */
.fondu-enter-active,
.fondu-leave-active { transition: opacity 0.2s; }
.fondu-enter-from,
.fondu-leave-to { opacity: 0; }

.glisse-enter-active,
.glisse-leave-active { transition: transform 0.25s ease; }
.glisse-enter-from,
.glisse-leave-to { transform: translateX(100%); }

.notif-enter-active,
.notif-leave-active { transition: opacity 0.25s, transform 0.25s; }
.notif-enter-from,
.notif-leave-to { opacity: 0; transform: translateY(10px); }

@media (prefers-reduced-motion: reduce) {
  .carte,
  .glisse-enter-active,
  .glisse-leave-active { transition: none; }
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

@media (max-width: 700px) {
  .magasin {
    padding-top: 34px;
  }

  .stats {
    width: 100%;
  }

  .stat {
    flex: 1;
    min-width: 0;
  }

  .onglets {
    width: 100%;
    overflow-x: auto;
  }
}
</style>
