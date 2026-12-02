import { Navbar } from '@/components/site/navbar'
import { Manifesto } from '@/components/site/manifesto'
import { ProblemSolution } from '@/components/site/problem-solution'

export default function ProjetoPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-12">
        <Manifesto />
        <ProblemSolution />
      </main>
    </>
  )
}
