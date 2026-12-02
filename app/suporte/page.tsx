import { Navbar } from '@/components/site/navbar'
import { Support } from '@/components/site/support'

export default function SuportePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-12">
        <Support />
      </main>
    </>
  )
}
