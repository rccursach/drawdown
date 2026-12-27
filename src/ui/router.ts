import { createRouter, createWebHashHistory } from 'vue-router'
import { recordTrail } from './goUp'

export const createAppRouter = () => {
  const router = createRouter({
    history: createWebHashHistory(),
    scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
    routes: [
      { path: '/', name: 'beans', component: () => import('./pages/BeanListPage.vue') },
      { path: '/beans/new', name: 'newBean', component: () => import('./pages/BeanFormPage.vue') },
      { path: '/beans/:beanId', name: 'bean', component: () => import('./pages/BeanPage.vue'), props: true },
      { path: '/beans/:beanId/edit', name: 'editBean', component: () => import('./pages/BeanFormPage.vue'), props: true },
      {
        path: '/beans/:beanId/brews/new',
        name: 'newBrew',
        component: () => import('./pages/BrewFormPage.vue'),
        props: ({ params, query }) => ({
          beanId: params.beanId,
          fromBrewId: typeof query.from === 'string' ? query.from : undefined,
        }),
      },
      { path: '/brews/:brewId', name: 'brew', component: () => import('./pages/BrewPage.vue'), props: true },
      { path: '/brews/:brewId/edit', name: 'editBrew', component: () => import('./pages/BrewFormPage.vue'), props: true },
      { path: '/share/:data', name: 'share', component: () => import('./pages/SharedBrewPage.vue'), props: true },
      { path: '/settings', name: 'settings', component: () => import('./pages/SettingsPage.vue') },
      { path: '/:rest(.*)*', name: 'notFound', component: () => import('./pages/NotFoundPage.vue') },
    ],
  })
  recordTrail(router)
  return router
}
