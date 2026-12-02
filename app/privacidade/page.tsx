import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Navbar } from '@/components/site/navbar'

const sections = [
  {
    title: '1. Responsável pelo Tratamento',
    body: 'A plataforma SmartFarm Preditiva é um projeto académico desenvolvido no âmbito da Prova de Aptidão Profissional (PAP) do curso TGPSI, na Escola Secundária Augusto Gomes (ano letivo 2026/27), sob responsabilidade de Renato Gonçalves (contacto: renato.goncalves.181818@gmail.com).',
  },
  {
    title: '2. Dados Pessoais Recolhidos',
    body: 'Recolhemos apenas os dados estritamente necessários para o funcionamento do sistema: (a) dados de autenticação e perfil (nome, endereço de e-mail e identificador OAuth quando aplicável); (b) dados de entrega e faturação introduzidos voluntariamente em /comprar (morada e NIF); (c) mensagens enviadas no formulário de suporte; e (d) telemetria técnica dos sensores IoT associados à tua conta.',
  },
  {
    title: '3. Finalidade e Base Legal',
    body: 'Os dados são utilizados exclusivamente para autenticar o utilizador, associar módulos ESP32 aos respetivos aquários, processar encomendas simuladas/académicas do Kit SmartFarm, apresentar gráficos históricos e alertas em tempo real e responder a pedidos de suporte.',
  },
  {
    title: '4. Segurança e Armazenamento',
    body: 'A autenticação e a base de dados são geridas em servidores na União Europeia (região eu-west-1), com ligações cifradas via HTTPS/TLS, palavras-passe protegidas por hash criptográfico e políticas de isolamento Row Level Security (RLS), garantindo que cada utilizador acede apenas aos seus próprios dados.',
  },
  {
    title: '5. Cookies e Sessão',
    body: 'Utilizamos apenas cookies técnicos essenciais (HttpOnly) para manter a sessão autenticada no site e garantir o funcionamento seguro da Dashboard. Não utilizamos cookies publicitários nem vendemos dados a terceiros.',
  },
  {
    title: '6. Direitos do Utilizador (RGPD)',
    body: 'Nos termos do Regulamento Geral sobre a Proteção de Dados (RGPD), podes solicitar a consulta, retificação ou eliminação dos teus dados pessoais a qualquer momento através da página de Suporte ou por e-mail para renato.goncalves.181818@gmail.com.',
  },
]

export default function PrivacidadePage() {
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
              href="/termos"
              className="text-xs font-bold uppercase tracking-wider text-lime hover:underline"
            >
              Ver Termos e Condições →
            </Link>
          </div>

          <div className="glass-olive rounded-3xl p-6 sm:p-10 border border-foreground/15 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/15 px-3 py-1 text-xs font-bold uppercase text-lime">
              <ShieldCheck className="size-4" />
              Proteção de Dados & RGPD
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight">
              Política de Privacidade
            </h1>
            <p className="text-sm text-sage">
              Última atualização: Dezembro de 2026 • SmartFarm Preditiva
            </p>
          </div>

          <div className="space-y-4">
            {sections.map((sec) => (
              <section
                key={sec.title}
                className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-2"
              >
                <h2 className="text-lg font-extrabold uppercase tracking-tight text-foreground">
                  {sec.title}
                </h2>
                <p className="text-sm leading-relaxed text-sage">{sec.body}</p>
              </section>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
