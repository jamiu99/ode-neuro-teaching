<script setup lang="ts">
import { getAllCases } from '../cases'

const cases = getAllCases()
</script>

<template>
  <div class="h-full overflow-y-auto">
    <!-- Header -->
    <header class="border-b border-border-dark px-8 py-4 flex items-center justify-between">
      <div>
        <h1 class="text-[16px] font-bold tracking-[1px] uppercase text-text-main">
          Neural Dynamics Explorer
        </h1>
        <p class="text-[12px] text-text-muted font-mono mt-0.5">
          癫痫神经动力学交互式教学平台
        </p>
      </div>
    </header>

    <!-- Hero -->
    <section class="border-b border-border-light">
      <div class="relative overflow-hidden bg-panel">
        <img
          src="/images/hero-timeline.jpg"
          alt="From Frogs to Brain Surgery"
          class="w-full opacity-90"
          style="max-height: 400px; object-fit: contain; object-position: center;"
        />
        <div class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent"></div>
      </div>
      <div class="px-8 py-6 max-w-3xl mx-auto text-center">
        <p class="text-[14px] text-text-muted leading-relaxed">
          通过癫痫研究的百年历史，探索神经兴奋性背后的数学。
          <br />
          从 1907 年的第一个方程到 2014 年的临床试验，
          <br />
          一步步重新发现常微分方程作为科学发现活工具的强大力量。
        </p>
      </div>
    </section>

    <!-- Cases -->
    <section class="px-8 py-8">
      <div class="max-w-6xl mx-auto">

        <h2 class="text-[13px] font-mono text-text-muted uppercase tracking-widest mb-6">
          8 个案例 &middot; 1907 &mdash; 2014 &middot; 从青蛙到手术室
        </h2>

        <!-- Case cards - responsive grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-[1px] bg-border-light">
          <router-link
            v-for="c in cases"
            :key="c.id"
            :to="`/case/${c.id}`"
            class="bg-base hover:bg-panel transition-colors group block"
          >
            <!-- 封面图 -->
            <div v-if="c.coverImage" class="overflow-hidden aspect-[16/10]">
              <img
                :src="c.coverImage"
                :alt="c.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>

            <div class="p-4">
              <!-- Dimension badge -->
              <div class="font-mono text-[11px] text-text-muted mb-2 flex items-center gap-2">
                <span class="bg-text-main text-white px-1.5 py-0.5 text-[10px] tracking-wider">
                  {{ c.dimension }}
                </span>
                <span>{{ c.year }}</span>
                <span class="ml-auto">
                  <span v-for="i in 4" :key="i" :class="i <= c.difficulty ? 'text-text-main' : 'text-border-light'">
                    &#9646;
                  </span>
                </span>
              </div>

              <!-- Title -->
              <h2 class="text-[14px] font-semibold text-text-main mb-0.5 group-hover:underline">
                {{ c.title }}
              </h2>
              <p class="text-[12px] text-text-muted italic mb-2">{{ c.subtitle }}</p>

              <!-- Description -->
              <p class="text-[12px] text-text-muted leading-relaxed mb-3 line-clamp-3">
                {{ c.description }}
              </p>

              <!-- Math topics -->
              <div class="flex flex-wrap gap-1">
                <span
                  v-for="topic in c.mathTopics.slice(0, 3)"
                  :key="topic"
                  class="border border-border-light px-1.5 py-0.5 text-[10px] font-mono text-text-muted"
                >
                  {{ topic }}
                </span>
                <span
                  v-if="c.mathTopics.length > 3"
                  class="border border-border-light px-1.5 py-0.5 text-[10px] font-mono text-text-muted"
                >
                  +{{ c.mathTopics.length - 3 }}
                </span>
              </div>
            </div>
          </router-link>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-border-light px-8 py-4 text-center">
      <p class="text-[11px] text-text-muted font-mono">
        癫痫神经动力学交互式教学平台 &mdash; 常微分方程教学资源
      </p>
    </footer>
  </div>
</template>
