<p align="center">
  <img src="frontend/EquipeFunnyFoodFacts/public/off-logo-horizontal-light.svg" alt="Open Food Facts" width="360">
</p>

<h1 align="center">OpenFoodFacts CAFR</h1>

<p align="center">
  Application web de consultation et de comparaison des produits alimentaires de la marque Compliments
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/MotherDuck-DuckDB-fff000?logo=duckdb&logoColor=black" alt="MotherDuck">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ed?logo=docker&logoColor=white" alt="Docker Compose">
</p>

---

## Table des matières

- [À propos](#à-propos)
- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Démarrage rapide](#démarrage-rapide)
- [Structure du dépôt](#structure-du-dépôt)
- [Source des données](#source-des-données)
- [Contexte académique](#contexte-académique)

## À propos

**OpenFoodFacts CAFR** permet de rechercher, d'analyser et de comparer les produits alimentaires de la marque canadienne **Compliments** à partir des données ouvertes d'[Open Food Facts](https://world.openfoodfacts.org/). L'application vise à aider le consommateur à faire des choix alimentaires éclairés grâce à une information nutritionnelle claire et accessible.

## Fonctionnalités

| Fonctionnalité | Description |
|---|---|
| Recherche | Recherche de produits par nom et navigation par catégorie |
| Fiche produit | Informations détaillées et tableau nutritionnel |
| Comparaison | Comparaison côte à côte de plusieurs produits |
| Recommandations | Suggestions de produits similaires ou plus sains |
| Extensions | Modules activables : favoris, profil d'allergènes, scanner, alternatives |

## Architecture

| Couche | Technologie |
|---|---|
| Interface | Vue 3, Vite |
| API | Node.js, Express |
| Base de données | MotherDuck (DuckDB) |
| Tests | Vitest |
| Conteneurisation | Docker, Docker Compose |
| Hébergement de l'API | Vercel |

## Démarrage rapide

**Prérequis**
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Un jeton d'accès MotherDuck (fourni par l'équipe sur demande)

**Configuration**

Créez le fichier `backend/.env` à partir du modèle `backend/.env.example`, puis renseignez la variable `MOTHERDUCK_TOKEN`.

**Lancement**

```bash
docker compose up --build
```

| Service | Adresse |
|---|---|
| Application web | http://localhost:5173 |
| API | http://localhost:3000 |

## Structure du dépôt

```
.
├── backend/                       API Express : routes, contrôleurs, services et tests
├── frontend/EquipeFunnyFoodFacts/ Application Vue : vues, composants et extensions
└── docker-compose.yml             Orchestration des services
```

## Source des données

Les données proviennent d'[Open Food Facts](https://world.openfoodfacts.org/), une base de données libre et collaborative sur les produits alimentaires, distribuée sous licence [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). Le nom et le logo Open Food Facts sont la propriété d'Open Food Facts.

## Contexte académique

Ce projet a été réalisé par l'équipe **Funny Food Facts** dans le cadre du cours **Projet intégrateur**.
