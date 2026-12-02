import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { Navbar } from '@/components/site/navbar'

const clauses = [
  {
    title: '1. Objeto e Âmbito Académico',
    body: 'A plataforma SmartFarm Preditiva (site Web, Simulador ESP32 e aplicação móvel Flutter) foi concebida como protótipo funcional para a Prova de Aptidão Profissional (PAP) na Escola Secundária Augusto Gomes. Os presentes Termos e Condições regulam o acesso e utilização desta plataforma.',
  },
  {
    title: '2. Conta de Utilizador e Acesso',
    body: 'O acesso à Dashboard requer registo prévio por e-mail ou autenticação OAuth (ex.: Google). O utilizador compromete-se a fornecer informações verdadeiras e a manter a confidencialidade das suas credenciais de acesso.',
  },
  {
    title: '3. Utilização do Simulador e Dispositivos IoT',
    body: 'O Simulador em /simulador destina-se a demonstração e validação do algoritmo preditivo em malha fechada. A associação de hardware físico (ESP32) requer um código de emparelhamento válido (SMART-XXXX) e utilização em baixa tensão conforme descrito na secção de Arquitetura e Componentes.',
  },
  {
    title: '4. Encomendas do Kit Hardware',
    body: 'A página /comprar apresenta a ficha do Kit SmartFarm (112,45 €) com gestão de inventário e geração de código de emparelhamento. Em contexto de demonstração académica, os registos de encomenda servem para validar o fluxo transacional completo da plataforma.',
  },
  {
    title: '5. Limitação de Responsabilidade',
    body: 'Embora o sistema implemente regras de segurança (suspensão automática de alimentação em parâmetros críticos e corte da bomba em nível baixo), o protótipo não substitui a supervisão humana periódica de ecossistemas aquáticos reais nem a calibração regular das sondas.',
  },
  {
    title: '6. Propriedade Intelectual',
    body: 'Todo o código-fonte, esquemas de arquitetura, textos e interface da SmartFarm Preditiva pertencem ao autor do projeto (Renato Gonçalves) no âmbito escolar do curso TGPSI.',
  },
]

export default function TermosPage() {
  return (
    <>
      <Navbar />
      <main className="topo-dark min-h-screen px-4 pb-20 pt-28 md:px-5 md:pt-36">
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sage hover:text-lime transition-colors"
            >
              <ArrowLeft className="size-4" />
              Voltar ao início
            </Link>
            <Link
              href="/privacidade"
              className="text-xs font-bold uppercase tracking-wider text-lime hover:underline"
            >
              Ver Política de Privacidade →
            </Link>
          </div>

          <div className="glass-olive rounded-3xl p-6 sm:p-10 border border-foreground/15 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/15 px-3 py-1 text-xs font-bold uppercase text-lime">
              <FileText className="size-4" />
              Condições de Utilização
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight">
              Termos e Condições
            </h1>
            <p className="text-sm text-sage">
              Última atualização: Dezembro de 2026 • SmartFarm Preditiva
            </p>
          </div>

          <div className="space-y-4">
            {clauses.map((cl) => (
              <section
                key={cl.title}
                className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-2"
              >
                <h2 className="text-lg font-extrabold uppercase tracking-tight text-foreground">
                  {cl.title}
                </h2>
                <p className="text-sm leading-relaxed text-sage">{cl.body}</p>
              </section>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
