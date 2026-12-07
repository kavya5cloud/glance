import { API } from './pages/api'
import { CONCEPTS } from './pages/concepts'
import { CONNECT } from './pages/connect'
import { OPS } from './pages/ops'
import { START } from './pages/start'
import { TOOLS } from './pages/tools'
import type { DocPage } from './types'

export const PAGES: DocPage[] = [...START, ...CONNECT, ...TOOLS, ...API, ...CONCEPTS, ...OPS]
