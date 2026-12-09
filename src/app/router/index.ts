import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/events',
    },
    {
      path: '/events',
      name: 'events',
      component: () => import('../../features/events/views/EventsView.vue'),
    },
    {
      path: '/events/:id',
      name: 'event-details',
      component: () =>
        import('../../features/events/views/EventDetailsView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../../shared/components/NotFoundView.vue'),
    },
  ],
});

export default router;
