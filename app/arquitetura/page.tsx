import { Navbar } from '@/components/site/navbar'
import { Architecture } from '@/components/site/architecture'

export default function ArquiteturaPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-12">
        <Architecture />
      </main>
    </>
  )
}
