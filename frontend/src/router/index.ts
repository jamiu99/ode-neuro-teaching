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
    {
      path: '/toolbox',
      name: 'toolbox',
      component: () => import('../pages/ToolboxPage.vue'),
    },
    {
      path: '/toolbox/:id',
      name: 'tool-detail',
      component: () => import('../pages/ToolboxPage.vue'),
    },
  ],
})

export default router
