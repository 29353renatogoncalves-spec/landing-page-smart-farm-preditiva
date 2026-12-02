import { Navbar } from '@/components/site/navbar'
import { ExplodedView } from '@/components/site/exploded-view'

export default function VistaExplodidaPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-12">
        <ExplodedView />
      </main>
    </>
  )
}
