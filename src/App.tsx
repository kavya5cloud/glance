import { MotionConfig } from 'framer-motion'
import { Bento } from './components/Bento'
import { Cta, Faq, Footer, Pricing } from './components/Closing'
import { Compare } from './components/Compare'
import { Datasets, Memory } from './components/DataMemory'
import { Hero } from './components/Hero'
import { Layers } from './components/Layers'
import { Nav } from './components/Nav'
import { Setup } from './components/Setup'
import { UseCases } from './components/UseCases'
import { WatchDemo } from './components/WatchDemo'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Nav />
      <main>
        <Hero />
        <WatchDemo />
        <Layers />
        <Setup />
        <Bento />
        <UseCases />
        <Compare />
        <Datasets />
        <Memory />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </MotionConfig>
  )
}
