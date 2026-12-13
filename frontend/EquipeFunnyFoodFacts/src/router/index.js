import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { routesDesPlugins } from '../plugins/registre'
import { estFonctionnaliteDisponible } from '../plugins/gestionnaire'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash }
    if (to.path === from.path) return false
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/produit/:id',
      name: 'product-detail',
      component: () => import('../views/ProductDetailView.vue'),
    },
    {
      path: '/resultat',
      name: 'resultats',
      component: () => import('../views/resultatView.vue'),
    },
    {
      path: '/produits',
      name: 'produits',
      component: () => import('../views/ProduitsView.vue'),
    },
    {
      path: '/categorie/:code',
      redirect: (to) => ({ name: 'produits', query: { categorie: to.params.code } }),
    },
    {
      path: '/comparer-v2',
      name: 'comparer-v2',
      component: () => import('../views/ComparaisonView.vue'),
      meta: { titre: () => 'Comparer des produits (recherche)' },
    },

    // Pages fournies par les plugins (voir chaque plugins/<id>/index.js)
    ...routesDesPlugins(),
    {
      path: '/plugins',
      name: 'plugins',
      component: () => import('../plugins/GestionPluginsApplication.vue'),
      meta: { titre: () => 'Gestion des fonctionnalités' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'introuvable',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

// Si on ouvre la page d'un plugin desactive ou non installe,
// on renvoie vers la page de gestion avec un message.
router.beforeEach((to) => {
  const id = to.meta.fonctionnalite
  if (id && !estFonctionnaliteDisponible(id)) {
    return { name: 'plugins', query: { indisponible: id } }
  }
})

export default router
