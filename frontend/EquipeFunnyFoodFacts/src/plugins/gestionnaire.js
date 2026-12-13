import { computed, reactive } from 'vue'
import { PLUGINS, EXTENSIONS } from './registre'

// ─── Gestion des plugins intégrés ───

const CLE_PREFERENCES = 'application-plugins'

function chargerPreferences() {
  try {
    const donnees = localStorage.getItem(CLE_PREFERENCES)
    return donnees ? JSON.parse(donnees) : {}
  } catch {
    return {}
  }
}

const preferences = chargerPreferences()

const plugins = reactive(
  PLUGINS.map((plugin) => ({
    ...plugin,
    actif:
      typeof preferences[plugin.id] === 'boolean'
        ? preferences[plugin.id]
        : plugin.actif,
  })),
)

function sauvegarderPreferences() {
  const donnees = {}

  plugins.forEach((plugin) => {
    donnees[plugin.id] = plugin.actif
  })

  localStorage.setItem(CLE_PREFERENCES, JSON.stringify(donnees))
}

export function obtenirPlugins() {
  return plugins
}

export function estPluginActif(id) {
  return plugins.find((plugin) => plugin.id === id)?.actif ?? false
}

export function basculerPlugin(id) {
  const plugin = plugins.find((element) => element.id === id)

  if (!plugin) return

  plugin.actif = !plugin.actif
  sauvegarderPreferences()
}

// ─── Gestion des extensions installables ───

const CLE_EXTENSIONS = 'application-extensions'

function chargerExtensions() {
  try {
    const donnees = localStorage.getItem(CLE_EXTENSIONS)
    return donnees ? JSON.parse(donnees) : {}
  } catch {
    return {}
  }
}

const preferencesExtensions = chargerExtensions()

const extensions = reactive(
  EXTENSIONS.map((extension) => ({
    ...extension,
    installe: preferencesExtensions[extension.id]?.installe ?? false,
    actif: preferencesExtensions[extension.id]?.actif ?? false,
  })),
)

function sauvegarderExtensions() {
  const donnees = {}

  extensions.forEach((extension) => {
    donnees[extension.id] = {
      installe: extension.installe,
      actif: extension.actif,
    }
  })

  localStorage.setItem(CLE_EXTENSIONS, JSON.stringify(donnees))
}

export function obtenirExtensions() {
  return extensions
}

export function obtenirExtension(id) {
  return extensions.find((extension) => extension.id === id)
}

export function installerExtension(id) {
  const extension = obtenirExtension(id)

  if (!extension || extension.installe) return

  extension.installe = true
  extension.actif = true
  sauvegarderExtensions()
}

export function desinstallerExtension(id) {
  const extension = obtenirExtension(id)

  if (!extension || !extension.installe) return

  extension.installe = false
  extension.actif = false
  sauvegarderExtensions()
}

export function basculerExtension(id) {
  const extension = obtenirExtension(id)

  if (!extension || !extension.installe) return

  extension.actif = !extension.actif
  sauvegarderExtensions()
}

export function estExtensionInstallee(id) {
  return obtenirExtension(id)?.installe ?? false
}

export function estExtensionActive(id) {
  return obtenirExtension(id)?.actif ?? false
}

// ─── Fonctions communes aux plugins et aux extensions ───

/**
 * Vrai si la fonctionnalite peut etre utilisee :
 * - un plugin integre doit etre actif
 * - une extension doit etre installee ET active
 */
export function estFonctionnaliteDisponible(id) {
  const plugin = plugins.find((element) => element.id === id)
  if (plugin) return plugin.actif

  const extension = obtenirExtension(id)
  return Boolean(extension?.installe && extension?.actif)
}

/** Liens du menu pour les fonctionnalites disponibles (se met a jour tout seul). */
const liensNavigation = computed(() =>
  [...plugins, ...extensions]
    .filter((element) => element.lien && estFonctionnaliteDisponible(element.id))
    .map((element) => ({ id: element.id, icone: element.icone, ...element.lien })),
)

export function obtenirLiensNavigation() {
  return liensNavigation
}

// ─── Zones d'extension ───
// Une page declare une zone (ex. "badges-produit") et chaque plugin dit, dans
// son index.js, ce qu'il y ajoute :
//   contributions: { 'badges-produit': [{ composant: MonBadge }] }
// On lit les contributions dans le registre (pas dans la copie reactive)
// pour que Vue ne transforme pas les composants en objets reactifs.

const TOUTES = [...PLUGINS, ...EXTENSIONS]

/** Contributions des fonctionnalites disponibles pour une zone (computed). */
export function obtenirContributions(zone) {
  return computed(() =>
    TOUTES.filter((element) => estFonctionnaliteDisponible(element.id)).flatMap((element) =>
      (element.contributions?.[zone] ?? []).map((contribution, index) => ({
        ...contribution,
        cle: `${element.id}-${zone}-${index}`,
        fonctionnalite: element.id,
      })),
    ),
  )
}
