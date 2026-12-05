<script setup>
import { obtenirPlugins, basculerPlugin } from './gestionnaire'

const plugins = obtenirPlugins()
</script>

<template>
  <main class="gestion-plugins">
    <header class="page-header">
      <span class="surtitre">PERSONNALISATION</span>
      <h1>Gestion des fonctionnalités</h1>
      <p>
        Personnalisez votre expérience en activant ou désactivant
        les fonctionnalités disponibles.
      </p>
    </header>

    <section class="liste-plugins">
      <article v-for="plugin in plugins"
        :key="plugin.id"
        class="plugin-item"
      >
        <div class="plugin-icone">
          <i class="bi bi-columns-gap"></i>
        </div>

        <div class="plugin-info">
          <div class="plugin-titre">
            <h2>{{ plugin.nom }}</h2>

            <span
              :class="[
                'statut',
                plugin.actif ? 'statut-actif' : 'statut-inactif'
              ]"
            >
              <span class="statut-point"></span>
              {{ plugin.actif ? 'Activée' : 'Désactivée' }}
            </span>
          </div>

          <p>{{ plugin.description }}</p>
        </div>

        <button
          type="button"
          :class="plugin.actif ? 'bouton-desactiver' : 'bouton-activer'"
          @click="basculerPlugin(plugin.id)"
        >
          <i
            :class="plugin.actif ? 'bi bi-toggle-on' : 'bi bi-toggle-off'"
          ></i>
          {{ plugin.actif ? 'Désactiver' : 'Activer' }}
        </button>
      </article>
    </section>
  </main>
</template>

<style scoped>
.gestion-plugins {
  width: min(100% - 40px, 1050px);
  min-height: 65vh;
  margin: 0 auto;
  padding: 65px 0 90px;
}

.page-header {
  margin-bottom: 38px;
}

.surtitre {
  color: #a15b32;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.page-header h1 {
  margin: 10px 0;
  color: #38251b;
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 700;
}

.page-header p {
  max-width: 650px;
  margin: 0;
  color: #78685e;
  font-size: 16px;
  line-height: 1.6;
}

.liste-plugins {
  display: grid;
  gap: 18px;
}

.plugin-item {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 25px;
  border: 1px solid #eadbd1;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 3px 12px rgba(80, 43, 20, 0.04);
  transition: transform 0.2s, box-shadow 0.2s;
}

.plugin-item:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 22px rgba(80, 43, 20, 0.09);
}

.plugin-icone {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 58px;
  height: 58px;
  border-radius: 15px;
  background: #f7eee8;
  color: #783c1d;
  font-size: 26px;
}

.plugin-info {
  flex: 1;
  min-width: 0;
}

.plugin-titre {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 7px;
}

.plugin-titre h2 {
  margin: 0;
  color: #38251b;
  font-size: 22px;
  font-weight: 650;
}

.plugin-info p {
  margin: 0;
  color: #78685e;
  font-size: 14px;
  line-height: 1.6;
}

.statut {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.statut-point {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.statut-actif {
  background: #e8f4e9;
  color: #347344;
}

.statut-actif .statut-point {
  background: #399653;
}

.statut-inactif {
  background: #f2eeeb;
  color: #78685e;
}

.statut-inactif .statut-point {
  background: #9b8c82;
}

.plugin-item button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-shrink: 0;
  min-width: 135px;
  padding: 11px 17px;
  border: none;
  border-radius: 10px;
  color: white;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}

.plugin-item button i {
  font-size: 18px;
}

.bouton-activer {
  background: #783c1d;
}

.bouton-activer:hover {
  background: #572a13;
  transform: scale(1.03);
}

.bouton-desactiver {
  background: #78685e;
}

.bouton-desactiver:hover {
  background: #594a41;
  transform: scale(1.03);
}

.plugin-item button:focus-visible {
  outline: 3px solid #c58b63;
  outline-offset: 3px;
}

@media (max-width: 650px) {
  .gestion-plugins {
    padding-top: 40px;
  }

  .plugin-item {
    align-items: flex-start;
    flex-wrap: wrap;
    padding: 20px;
    gap: 15px;
  }

  .plugin-icone {
    width: 48px;
    height: 48px;
    font-size: 22px;
  }

  .plugin-info {
    flex-basis: calc(100% - 70px);
  }

  .plugin-titre h2 {
    font-size: 19px;
  }

  .plugin-item button {
    width: 100%;
  }
}
</style>
