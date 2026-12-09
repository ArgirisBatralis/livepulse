<script setup lang="ts"></script>

<template>
  <section class="not-found panel">
    <h1 class="not-found__code mono">404</h1>
    <p class="not-found__message">
      The page you are looking for does not exist.
    </p>

    <RouterLink to="/events" class="button">Back to events</RouterLink>
  </section>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 480px;
  margin: 48px auto 0;
  padding: 40px 24px;
  text-align: center;
}

.not-found__code {
  font-size: 56px;
  font-weight: 600;
  line-height: 1;
  color: var(--color-live);
}

.not-found__message {
  color: var(--color-text-muted);
}
</style>
