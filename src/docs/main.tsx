import { MotionConfig } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DocsApp } from './DocsApp'
import '../index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><MotionConfig reducedMotion="user"><DocsApp /></MotionConfig></StrictMode>,
)
