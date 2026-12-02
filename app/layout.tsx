// Layout raiz da aplicação (Next.js App Router).
// Este ficheiro envolve TODAS as páginas: define o <html>, o <body>,
// as fontes, os metadados de SEO e carrega os estilos globais.

import { Analytics } from '@vercel/analytics/next' // Estatísticas de visitas da Vercel
import type { Metadata, Viewport } from 'next'
import { Archivo, Instrument_Serif } from 'next/font/google' // Fontes do Google, otimizadas pelo Next.js
import './globals.css' // Estilos globais (cores, utilitários, animações)

// Fonte principal (sem serifa) usada em quase todo o texto.
// "variable" cria uma variável CSS (--font-archivo) que o globals.css usa.
const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap', // Mostra logo uma fonte de reserva enquanto esta carrega
})

// Fonte serifada (estilo editorial) usada nos títulos grandes.
const instrument = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
})

// Metadados da página: título do separador, descrição para o Google e ícones.
export const metadata: Metadata = {
  title: 'SmartFarm Preditiva — Aquicultura Autónoma IoT',
  description:
    'SmartFarm Preditiva: sistema IoT de aquicultura autónoma com ESP32 que monitoriza pH e temperatura e controla a alimentação em malha fechada. Projeto PAP de Renato Gonçalves, Escola Secundária Augusto Gomes.',
  generator: 'v0.app',
  icons: {
    // Ícone do separador do browser (versões para tema claro/escuro do sistema)
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png', // Ícone quando se adiciona ao ecrã principal do iPhone
  },
}

// Configuração do viewport: o site é sempre escuro e a barra do browser
// no telemóvel fica com a cor azul-escura de fundo.
export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0b1a2e',
}

// Componente de layout: "children" é o conteúdo da página atual (app/page.tsx).
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // lang="pt-PT" ajuda leitores de ecrã e o Google a saber o idioma.
    // As classes das fontes disponibilizam as variáveis CSS a todo o site.
    <html lang="pt-PT" className={`${archivo.variable} ${instrument.variable} bg-background`}>
      <body className="antialiased">
        {children}
        {/* Só ativa as estatísticas no site publicado, não em desenvolvimento */}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
