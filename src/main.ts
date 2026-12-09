import { createApp } from 'vue';
import { createPinia } from 'pinia';

import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';

import App from './App.vue';
import router from './app/router';

import './style.css';

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount('#app');
