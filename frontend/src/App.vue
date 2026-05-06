<script setup lang="ts">
import { ref } from 'vue'
import AppSidebar from './components/layout/AppSidebar.vue'

const sidebarCollapsed = ref(false)
</script>

<template>
  <div class="flex h-screen overflow-hidden">
    <AppSidebar :collapsed="sidebarCollapsed" @toggle="sidebarCollapsed = !sidebarCollapsed" />
    <main class="flex-1 overflow-hidden">
      <router-view />
    </main>
  </div>
</template>
