// Página inicial (rota "/").
// Não tem lógica própria: apenas junta as secções do site pela ordem
// em que aparecem de cima para baixo. Cada secção vive no seu ficheiro
// dentro de components/site/.

import { Loader } from '@/components/site/loader' // Ecrã de entrada animado
import { Navbar } from '@/components/site/navbar' // Barra de navegação fixa no topo
import { Hero } from '@/components/site/hero' // Primeira secção, com o título grande
import { Manifesto } from '@/components/site/manifesto' // Texto de apresentação do projeto
import { ProblemSolution } from '@/components/site/problem-solution' // Problema vs. solução
import { Architecture } from '@/components/site/architecture' // Como o sistema funciona (fluxo)
import { ExplodedView } from '@/components/site/exploded-view' // Vista explodida dos componentes
import { Hardware } from '@/components/site/hardware' // Lista detalhada do hardware
import { Footer } from '@/components/site/footer' // Rodapé com autor e escola

export default function Page() {
  return (
    // <> </> é um "fragmento": agrupa elementos sem criar uma div extra.
    <>
      <Loader />
      <Navbar />
      {/* <main> marca o conteúdo principal (importante para acessibilidade) */}
      <main>
        <Hero />
        <Manifesto />
        <ProblemSolution />
        <Architecture />
        <ExplodedView />
        <Hardware />
      </main>
      <Footer />
    </>
  )
}
