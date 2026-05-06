<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAllTools, getToolById } from '../tools'
import type { ToolDefinition } from '../tools/types'

const route = useRoute()
const router = useRouter()

const tools = getAllTools()
const selectedId = computed(() => route.params.id as string | undefined)
const selectedTool = computed(() => selectedId.value ? getToolById(selectedId.value) : null)

const categories: Array<{ key: ToolDefinition['category']; label: string }> = [
  { key: 'ode', label: 'ODE 专属工具' },
  { key: 'math', label: '数学工具' },
  { key: 'converter', label: '单位换算' },
  { key: 'reference', label: '速查手册' },
  { key: 'visualization', label: '可视化' },
]

function toolsByCategory(cat: ToolDefinition['category']) {
  return tools.filter(t => t.category === cat)
}
</script>

<template>
  <div class="h-full overflow-y-auto">
    <header class="border-b border-border-dark px-8 py-4 flex items-center justify-between">
      <div>
        <h1 class="text-[16px] font-bold tracking-[1px] uppercase text-text-main">工具箱</h1>
        <p class="text-[12px] text-text-muted font-mono mt-0.5">学习辅助工具</p>
      </div>
    </header>

    <div v-if="!selectedTool" class="px-8 py-8">
      <div class="max-w-4xl mx-auto">
        <div v-for="cat in categories" :key="cat.key">
          <template v-if="toolsByCategory(cat.key).length > 0">
            <h2 class="text-[13px] font-mono text-text-muted uppercase tracking-widest mb-4 mt-8 first:mt-0">
              {{ cat.label }}
            </h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[1px] bg-border-light mb-2">
              <button
                v-for="tool in toolsByCategory(cat.key)" :key="tool.id"
                @click="router.push(`/toolbox/${tool.id}`)"
                class="bg-base hover:bg-panel transition-colors text-left p-4 group"
              >
                <div class="flex items-center gap-3 mb-2">
                  <span class="text-[20px] w-8 h-8 flex items-center justify-center border border-border-light group-hover:border-border-dark">
                    {{ tool.icon }}
                  </span>
                  <span class="text-[14px] font-semibold text-text-main group-hover:underline">
                    {{ tool.name }}
                  </span>
                </div>
                <p class="text-[12px] text-text-muted leading-relaxed">{{ tool.description }}</p>
              </button>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 工具详情页 -->
    <div v-else class="px-8 py-6">
      <div class="max-w-2xl mx-auto">
        <button
          @click="router.push('/toolbox')"
          class="text-[12px] text-text-muted hover:text-text-main uppercase tracking-wider mb-4"
        >
          &larr; 返回工具箱
        </button>

        <div class="border border-border-light">
          <div class="flex items-center gap-3 px-4 py-3 border-b border-border-light bg-panel">
            <span class="text-[18px]">{{ selectedTool.icon }}</span>
            <div>
              <h2 class="text-[14px] font-semibold text-text-main">{{ selectedTool.name }}</h2>
              <p class="text-[11px] text-text-muted">{{ selectedTool.description }}</p>
            </div>
          </div>
          <div class="p-4">
            <component :is="selectedTool.component" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
