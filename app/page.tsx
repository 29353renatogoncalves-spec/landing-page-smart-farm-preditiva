// Página inicial (rota "/").
// Apresenta o ecrã principal (Hero) com acesso rápido ao Simulador, Compra e às páginas do projeto.

import { Loader } from '@/components/site/loader'
import { Navbar } from '@/components/site/navbar'
import { Hero } from '@/components/site/hero'

export default function Page() {
  return (
    <>
      <Loader />
      <Navbar />
      <main>
        <Hero />
      </main>
    </>
  )
}
