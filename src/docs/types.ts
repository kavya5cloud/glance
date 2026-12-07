import type { ComponentType } from 'react'

export type DocPage = {
  slug: string
  title: string
  group: Group
  summary: string
  keywords?: string
  Body: ComponentType
}

export const GROUPS = ['Get started', 'Connect your agent', 'MCP tools', 'REST API', 'Concepts', 'Operations'] as const
export type Group = (typeof GROUPS)[number]
