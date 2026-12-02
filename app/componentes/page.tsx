import { Navbar } from '@/components/site/navbar'
import { Hardware } from '@/components/site/hardware'

export default function ComponentesPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-12">
        <Hardware />
      </main>
    </>
  )
}
