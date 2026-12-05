import { reactive } from 'vue'
import { PLUGINS } from './registre'

const CLE_PREFERENCES = 'application-plugins'

function chargerPreferences() {
  try {
    const preferences = localStorage.getItem(CLE_PREFERENCES)
    return preferences ? JSON.parse(preferences) : {}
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
  const preferences = {}

  plugins.forEach((plugin) => {
    preferences[plugin.id] = plugin.actif
  })

  localStorage.setItem(CLE_PREFERENCES, JSON.stringify(preferences))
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