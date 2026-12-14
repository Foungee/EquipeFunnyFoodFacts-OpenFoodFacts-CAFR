<script setup>
import { RouterLink, RouterView } from 'vue-router'
import MenuOutils from './plugins/MenuOutils.vue'
</script>

<template>
  <header class="site-header">
    <div class="header-content">
      <RouterLink to="/" class="brand" aria-label="Accueil Open Food Facts">
        <img src="/off-logo-horizontal-light.svg" alt="Open Food Facts" class="brand-logo" />
      </RouterLink>

      <nav aria-label="Navigation principale">
        <RouterLink to="/">Accueil</RouterLink>

        <RouterLink to="/produits">Produits</RouterLink>

        <a href="https://ca.openfoodfacts.org/contribute" target="_blank" rel="noopener noreferrer">
          Contribuer
        </a>

        <a href="https://ca.openfoodfacts.org/data" target="_blank" rel="noopener noreferrer">
          Données ouvertes
        </a>

        <MenuOutils />
      </nav>

      <div class="droite">
        <RouterLink to="/plugins" class="bouton-fonctionnalites" title="Gérer les fonctionnalités">
          <span>Fonctionnalités</span>
        </RouterLink>
        <span class="region">🇨🇦 Québec, Canada · FR</span>
      </div>
    </div>
  </header>

  <RouterView />
  <footer class="site-footer">
    <div class="footer-content">
      <p>Projet étudiant utilisant les données d’Open Food Facts.</p>
      <a href="../public/documentations/Guide_utilisateur_Open_Food_Facts.pdf" target="_blank">Documentation utilisateur</a>
      <a href="../public/documentations/Guide_développeur_Open_Food_Facts.pdf" target="_blank">Documentation développeur</a>
      <a href="https://ca.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">
        Découvrir Open Food Facts =>
      </a>
    </div>
  </footer>
</template>

<style scoped>
.site-header {
  background: #f3eae5;
  border-bottom: 1px solid #e5d5cb;
}

.header-content {
  max-width: 1440px;
  margin: 0 auto;
  padding: 17px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
}

.brand-logo {
  display: block;
  width: 220px;
  max-width: 100%;
  height: auto;
}

.site-footer {
  border-top: 1px solid #e5d5cb;
  background: #f3eae5;
}

.footer-content {
  max-width: 1160px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.footer-content p {
  margin: 0;
}

.footer-content a {
  color: #713613;
  font-weight: bold;
}

@media (max-width: 700px) {
  .footer-content {
    flex-direction: column;
    align-items: flex-start;
  }
}

nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 6px 18px;
  white-space: nowrap;
}

nav a:hover,
nav a:focus-visible {
  text-decoration: underline;
}

.droite {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
}

.bouton-fonctionnalites {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border: 1px solid #e0c9ba;
  border-radius: 30px;
  background: white;
  color: #713613;
  font-size: 14px;
  font-weight: bold;
  white-space: nowrap;
}

.bouton-fonctionnalites:hover,
.bouton-fonctionnalites.router-link-active {
  border-color: #713613;
  background: #fff0e2;
  text-decoration: none;
}

/* Sur les ecrans moyens, on garde seulement l'icone */
@media (max-width: 1100px) {
  .bouton-fonctionnalites span {
    display: none;
  }

  .bouton-fonctionnalites {
    padding: 9px 11px;
  }
}

.region {
  padding: 10px 15px;
  border-radius: 30px;
  background: #fff0e2;
  color: #713613;
  font-size: 14px;
  font-weight: bold;
  white-space: nowrap;
}

@media (max-width: 700px) {
  .header-content {
    flex-wrap: wrap;
  }

  .brand-logo {
    width: 180px;
  }

  .region {
    font-size: 12px;
  }
}
</style>