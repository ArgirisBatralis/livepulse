<script setup lang="ts">
import AppHeader from './app/layout/AppHeader.vue';
import { useEventsLiveConnection } from './features/events/composables/use-events-live-connection';

useEventsLiveConnection();
</script>

<template>
  <AppHeader />

  <main class="container app-main">
    <RouterView />
  </main>
</template>

<style scoped>
.app-main {
  padding-block: 28px 48px;
}
</style>
