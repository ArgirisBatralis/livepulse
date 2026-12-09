import vue from '@vitejs/plugin-vue';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],

  server: {
    host: 'localhost',
    port: 5173,
    hmr: {
      host: 'localhost',
      port: 5173,
      protocol: 'ws',
    },
  },

  test: {
    environment: 'jsdom',
    env: {
      TZ: 'Europe/Athens',
    },
    globals: true,

    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
