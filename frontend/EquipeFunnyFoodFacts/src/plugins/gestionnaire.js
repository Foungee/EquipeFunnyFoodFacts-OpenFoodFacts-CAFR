
import { reactive } from 'vue'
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
