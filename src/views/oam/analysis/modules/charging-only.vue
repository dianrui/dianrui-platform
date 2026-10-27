<script lang="ts" setup>
defineProps<{ title: string }>();
</script>

<template>
  <div class="flex h-full items-center justify-center">
    <div class="rounded-full bg-red-50 px-6 py-2 text-sm text-red-400">
      {{ title }}
    </div>
  </div>
</template>
