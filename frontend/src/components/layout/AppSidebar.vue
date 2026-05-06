<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAllCases } from '../../cases'
import { getAllTools } from '../../tools'

defineProps<{ collapsed: boolean }>()
defineEmits<{ toggle: [] }>()

const route = useRoute()
const router = useRouter()
const cases = getAllCases()
const tools = getAllTools()

const isHome = computed(() => route.name === 'home')
const isTool = computed(() => route.name === 'toolbox' || route.name === 'tool-detail')
const currentCaseId = computed(() => route.name === 'case' ? route.params.id : null)
const currentToolId = computed(() => route.name === 'tool-detail' ? route.params.id : null)
</script>

<template>
  <aside
    :class="[
      'h-screen flex flex-col border-r border-border-dark bg-base shrink-0 transition-[width] duration-200 overflow-hidden',
      collapsed ? 'w-12' : 'w-56'
    ]"
  >
    <!-- Logo -->
    <div class="border-b border-border-dark px-3 py-3 flex items-center gap-2 shrink-0">
      <button @click="$emit('toggle')" class="text-[14px] text-text-main hover:text-text-muted shrink-0" title="收起/展开">
        ☰
      </button>
      <span v-if="!collapsed" class="text-[12px] font-bold tracking-[1px] uppercase text-text-main truncate">
        NDE
      </span>
    </div>

    <div v-if="!collapsed" class="flex-1 overflow-y-auto">
      <!-- 案例库 -->
      <div class="py-2">
        <button
          @click="router.push('/')"
          :class="[
            'w-full text-left px-3 py-1.5 text-[11px] font-mono uppercase tracking-widest',
            isHome ? 'text-text-main font-bold' : 'text-text-muted hover:text-text-main'
          ]"
        >
          案例库
        </button>

        <div class="mt-1">
          <button
            v-for="c in cases" :key="c.id"
            @click="router.push(`/case/${c.id}`)"
            :class="[
              'w-full text-left px-3 py-1 flex items-center gap-2 transition-colors',
              currentCaseId === c.id
                ? 'bg-panel text-text-main'
                : 'text-text-muted hover:text-text-main hover:bg-panel'
            ]"
          >
            <span class="text-[10px] font-mono shrink-0 w-8">{{ c.year }}</span>
            <span class="text-[12px] truncate">{{ c.title }}</span>
          </button>
        </div>
      </div>

      <!-- 分割线 -->
      <div class="mx-3 border-t border-border-light"></div>

      <!-- 工具箱 -->
      <div class="py-2">
        <button
          @click="router.push('/toolbox')"
          :class="[
            'w-full text-left px-3 py-1.5 text-[11px] font-mono uppercase tracking-widest',
            isTool ? 'text-text-main font-bold' : 'text-text-muted hover:text-text-main'
          ]"
        >
          工具箱
        </button>

        <div class="mt-1">
          <button
            v-for="t in tools" :key="t.id"
            @click="router.push(`/toolbox/${t.id}`)"
            :class="[
              'w-full text-left px-3 py-1 flex items-center gap-2 transition-colors',
              currentToolId === t.id
                ? 'bg-panel text-text-main'
                : 'text-text-muted hover:text-text-main hover:bg-panel'
            ]"
          >
            <span class="text-[13px] shrink-0 w-5 text-center">{{ t.icon }}</span>
            <span class="text-[12px] truncate">{{ t.name }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 收起状态下的图标导航 -->
    <div v-else class="flex-1 overflow-y-auto py-2">
      <button
        @click="router.push('/')"
        :class="[
          'w-full py-2 text-center text-[14px]',
          isHome ? 'text-text-main' : 'text-text-muted hover:text-text-main'
        ]"
        title="案例库"
      >
        📖
      </button>
      <button
        @click="router.push('/toolbox')"
        :class="[
          'w-full py-2 text-center text-[14px]',
          isTool ? 'text-text-main' : 'text-text-muted hover:text-text-main'
        ]"
        title="工具箱"
      >
        🧰
      </button>
    </div>
  </aside>
</template>
