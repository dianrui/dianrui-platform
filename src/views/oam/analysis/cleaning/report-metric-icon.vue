<script lang="ts" setup>
defineProps<{ type: string }>();
</script>

<template>
  <svg
    v-if="type === 'money'"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M9 8l3 4 3-4M12 12v5M9.5 13.5h5M9.5 16h5" />
  </svg>
  <svg
    v-else-if="type === 'zap'"
    fill="none"
    stroke="currentColor"
    stroke-linejoin="round"
    stroke-width="1.6"
    viewBox="0 0 24 24"
  >
    <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
  </svg>
  <svg
    v-else-if="type === 'trend'"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    viewBox="0 0 24 24"
  >
    <polyline points="3 17 9 11 13 15 21 7" />
    <polyline points="15 7 21 7 21 13" />
  </svg>
  <svg
    v-else
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    viewBox="0 0 24 24"
  >
    <path d="M3 20h18M6 20v-9M12 20V5M18 20v-6" />
  </svg>
</template>
