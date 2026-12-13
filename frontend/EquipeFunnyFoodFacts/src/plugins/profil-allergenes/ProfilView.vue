<script setup>
import { ALLERGENES, LIMITES } from './analyse'
import { useProfilStore } from './stores/profil'

const profil = useProfilStore()

function reinitialiser() {
  if (confirm('Effacer tous les critères de votre profil ?')) profil.reinitialiser()
}
</script>

<template>
  <main class="page-plugin">
    <header class="entete">
      <span class="surtitre">EXTENSION PROFIL ALLERGÈNES</span>
      <h1>Mon profil alimentaire</h1>
      <p>
        Choisissez ce que vous voulez éviter. Les produits qui ne correspondent pas à votre profil
        affichent une alerte dans les résultats, sur la fiche et dans le comparateur.
      </p>
    </header>

    <p class="avertissement" role="note">
      <i class="bi bi-info-circle-fill" aria-hidden="true"></i>
      <span>
        Notre base de données ne contient pas la liste des ingrédients : les allergènes sont repérés
        à partir du <strong>nom du produit</strong>. Une absence d’alerte n’est pas une garantie.
        Vérifiez toujours l’emballage, surtout en cas d’allergie sévère.
      </span>
    </p>

    <section class="carte-section">
      <div class="titre-section">
        <h2>Allergènes à éviter</h2>
        <span class="compteur">{{ profil.allergenes.length }} sélectionné(s)</span>
      </div>

      <div class="puces" role="group" aria-label="Allergènes à éviter">
        <button
          v-for="allergene in ALLERGENES"
          :key="allergene.nom"
          type="button"
          :class="['puce', { choisie: profil.allergenes.includes(allergene.nom) }]"
          :aria-pressed="profil.allergenes.includes(allergene.nom)"
          @click="profil.basculerAllergene(allergene.nom)"
        >
          <i :class="['bi', profil.allergenes.includes(allergene.nom) ? 'bi-check-circle-fill' : 'bi-circle']" aria-hidden="true"></i>
          {{ allergene.nom }}
        </button>
      </div>
    </section>

    <section class="carte-section">
      <div class="titre-section">
        <h2>Limites nutritionnelles</h2>
        <span class="compteur">pour 100 g ou 100 ml</span>
      </div>
      <p class="aide">Laissez vide pour ne pas fixer de limite.</p>

      <div class="limites">
        <label v-for="limite in LIMITES" :key="limite.cle" class="limite">
          <span class="nom-limite">{{ limite.nom }} maximum</span>
          <span class="champ">
            <input
              type="number"
              min="0"
              :step="limite.pas"
              placeholder="Aucune limite"
              :value="profil.limites[limite.cle] ?? ''"
              @change="profil.changerLimite(limite.cle, $event.target.value)"
            />
            <span class="unite">{{ limite.unite }}</span>
          </span>
        </label>
      </div>
    </section>

    <div class="pied">
      <p class="compte">
        <i class="bi bi-person-check" aria-hidden="true"></i>
        {{ profil.estVide ? 'Aucun critère : aucune alerte ne sera affichée.' : `${profil.nombreCriteres} critère(s) actif(s)` }}
      </p>
      <div class="actions">
        <RouterLink to="/produits" class="bouton principal">Voir les produits avec mon profil</RouterLink>
        <button type="button" class="bouton danger" :disabled="profil.estVide" @click="reinitialiser">
          Réinitialiser
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
@import '../styles-plugins.css';

.avertissement {
  display: flex;
  gap: 12px;
  margin: 0 0 24px;
  padding: 14px 18px;
  border: 1px solid #f3d29b;
  border-radius: 12px;
  background: #fff8ea;
  color: #6b4a00;
  line-height: 1.5;
}

.avertissement i {
  margin-top: 2px;
}

.carte-section {
  margin-bottom: 22px;
  padding: 22px 24px;
  border: 1px solid var(--bordure);
  border-radius: 18px;
  background: white;
}

.titre-section {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.titre-section h2 {
  margin: 0;
  color: var(--brun);
  font-size: 20px;
}

.compteur,
.aide {
  color: var(--texte-doux);
  font-size: 14px;
}

.aide {
  margin: -8px 0 14px;
}

.puces {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.puce {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border: 1px solid var(--bordure-forte);
  border-radius: 999px;
  background: white;
  color: var(--brun);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.puce:hover {
  background: var(--creme-clair);
}

.puce.choisie {
  border-color: #a3271b;
  background: #fdeeec;
  color: #a3271b;
}

.limites {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 16px;
}

.limite {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nom-limite {
  color: var(--brun);
  font-weight: bold;
}

.champ {
  display: flex;
  align-items: center;
  overflow: hidden;
  border: 1px solid var(--bordure-forte);
  border-radius: 10px;
}

.champ input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 0;
  font: inherit;
}

.unite {
  padding: 10px 12px;
  background: var(--creme-clair);
  color: var(--texte-doux);
  font-weight: bold;
}

.pied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.bouton:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

button:focus-visible {
  outline: 3px solid var(--brun-clair);
  outline-offset: 2px;
}
</style>
