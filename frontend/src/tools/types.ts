import type { Component } from 'vue'

export interface ToolDefinition {
  id: string
  name: string
  description: string
  icon: string
  category: 'ode' | 'math' | 'converter' | 'reference' | 'visualization'
  component: Component
}
