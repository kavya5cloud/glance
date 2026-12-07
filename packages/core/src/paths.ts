import { homedir } from 'node:os'
import { join } from 'node:path'

export const glanceHome = () => process.env.GLANCE_HOME || join(homedir(), '.glance')
export const defaultDataDir = () => join(glanceHome(), 'watches')
export const modelsDir = () => join(glanceHome(), 'models')
