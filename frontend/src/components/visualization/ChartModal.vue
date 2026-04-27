<script setup lang="ts">
const props = defineProps<{
  visible: boolean
  title?: string
}>()

const emit = defineEmits<{
  close: []
}>()

function onOverlayClick(e: MouseEvent) {
  if (e.target === e.currentTarget) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      @click="onOverlayClick"
    >
      <div class="bg-base w-[90vw] h-[85vh] flex flex-col border border-border-dark">
        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-2 border-b border-border-light shrink-0">
          <span class="text-[12px] font-mono text-text-muted uppercase tracking-wider">
            {{ title || '' }}
          </span>
          <button
            @click="emit('close')"
            class="text-[12px] text-text-muted hover:text-text-main uppercase tracking-wider"
          >
            ESC 关闭
          </button>
        </div>
        <!-- Content -->
        <div class="flex-1 overflow-hidden p-4">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
