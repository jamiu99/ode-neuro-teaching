import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../pages/HomePage.vue'),
    },
    {
      path: '/case/:id',
      name: 'case',
      component: () => import('../pages/CasePage.vue'),
    },
  ],
})

export default router
