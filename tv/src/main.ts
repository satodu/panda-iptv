import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import { account } from './core/session';
import { installSpatialNav } from './core/spatialNav';
import { installScale } from './core/scale';
import { closeTopModal } from './core/modal';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './styles/theme.css';

// Hash history: file:// nas TVs nao tem servidor de rotas
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/login', component: () => import('./features/auth/LoginView.vue') },
    { path: '/dashboard', component: () => import('./features/dashboard/DashboardView.vue') },
    { path: '/live', component: () => import('./features/live/LiveView.vue') },
    { path: '/favorites', component: () => import('./features/favorites/FavoritesView.vue') },
    { path: '/history', component: () => import('./features/history/HistoryView.vue') },
    { path: '/settings', component: () => import('./features/settings/SettingsView.vue') },
    { path: '/vod', component: () => import('./features/vod/VodView.vue') },
    { path: '/vod/:id', component: () => import('./features/vod/VodDetailView.vue') },
    { path: '/actor/:id', component: () => import('./features/actor/ActorView.vue') },
    { path: '/series', component: () => import('./features/series/SeriesView.vue') },
    { path: '/series/:id', component: () => import('./features/series/SeriesDetailView.vue') },
    { path: '/watch', component: () => import('./features/player/PlayerView.vue') },
    { path: '/player/:id', component: () => import('./features/player/PlayerView.vue') },
  ],
});

router.beforeEach((to) => {
  if (!account.value && to.path !== '/login') return '/login';
  if (account.value && to.path === '/login') return '/dashboard';
});

installScale();
installSpatialNav(router, closeTopModal);
createApp(App).use(router).mount('#app');
