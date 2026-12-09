<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string;
    value: number | string;
    tone?: 'default' | 'live' | 'upcoming' | 'finished';
  }>(),
  {
    tone: 'default',
  },
);
</script>

<template>
  <div class="stat panel">
    <p class="stat__label">{{ label }}</p>
    <p class="stat__value" :class="`stat__value--${tone}`">
      {{ value }}
    </p>
  </div>
</template>

<style scoped>
.stat {
  flex: 1 1 140px;
  padding: 16px 20px;
}

@media (max-width: 640px) {
  .stat {
    padding: 12px 16px;
  }

  .stat__value {
    font-size: 24px;
  }
}

.stat__label {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.stat__value {
  margin-top: 6px;
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.stat__value--live {
  color: var(--color-live);
}

.stat__value--upcoming {
  color: var(--color-upcoming);
}

.stat__value--finished {
  color: var(--color-text-muted);
}
</style>
