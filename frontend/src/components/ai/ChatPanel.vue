<script setup lang="ts">
import { ref, nextTick, watch } from 'vue'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const props = defineProps<{
  messages: ChatMessage[]
  loading?: boolean
}>()

const emit = defineEmits<{
  send: [message: string]
}>()

const input = ref('')
const messagesRef = ref<HTMLDivElement>()

function send() {
  const text = input.value.trim()
  if (!text || props.loading) return
  emit('send', text)
  input.value = ''
}

watch(
  () => props.messages.length,
  async () => {
    await nextTick()
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  }
)
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="border-b border-border-light px-4 py-2">
      <span class="text-[13px] font-semibold tracking-wider uppercase text-text-main">AI 助教</span>
    </div>

    <!-- Messages -->
    <div ref="messagesRef" class="flex-1 overflow-y-auto px-4 py-3 space-y-3">
      <div
        v-for="(msg, i) in messages"
        :key="i"
        :class="[
          'text-[13px] leading-relaxed',
          msg.role === 'assistant'
            ? 'bg-panel border-l-[3px] border-l-border-dark p-3'
            : 'border border-border-light p-3'
        ]"
      >
        <div class="font-mono text-[11px] text-text-muted mb-1 uppercase tracking-wider">
          {{ msg.role === 'assistant' ? 'AI 助教' : '你' }}
        </div>
        <div class="text-text-main whitespace-pre-wrap">{{ msg.content }}</div>
      </div>

      <div v-if="loading" class="bg-panel border-l-[3px] border-l-border-dark p-3">
        <div class="font-mono text-[11px] text-text-muted mb-1 uppercase tracking-wider">AI 助教</div>
        <div class="text-text-muted animate-pulse">思考中...</div>
      </div>
    </div>

    <!-- Input -->
    <div class="border-t border-border-light p-3 flex gap-2">
      <input
        v-model="input"
        @keydown.enter="send"
        :disabled="loading"
        placeholder="输入你的想法..."
        class="flex-1 border border-border-light px-3 py-2 text-[13px] text-text-main
               bg-base outline-none focus:border-border-dark
               disabled:opacity-50"
      />
      <button
        @click="send"
        :disabled="loading || !input.trim()"
        class="bg-text-main text-white px-4 py-2 text-[12px] font-semibold
               uppercase tracking-wider hover:bg-[#333333]
               disabled:opacity-30 disabled:cursor-not-allowed"
      >
        发送
      </button>
    </div>
  </div>
</template>
