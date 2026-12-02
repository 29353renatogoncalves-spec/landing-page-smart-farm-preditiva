// "use client" indica que este componente corre no browser,
// porque precisa de reagir ao scroll e usar estado (useState/useEffect).
'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import { ArrowDown } from 'lucide-react' // Ícone de seta
import { cn } from '@/lib/utils'
import { SectionHeading } from './section-heading'

/*
  Vista explodida controlada pelo scroll.
  O palco desktop usa uma unidade própria (--u = 1% da largura de um ecrã 16:9 que cabe na janela)
  para que cartões, linhas e pontos fiquem sempre alinhados entre si, qualquer que seja o tamanho da janela.
  Palco: 100u × 56.25u. Tanque: esquerda 22u, topo 12.4u, 56u × 31.25u.
*/

// Dimensões do "palco" (área de desenho) em unidades u. 100 × 56.25 = proporção 16:9.
const STAGE_W = 100
const STAGE_H = 56.25
// Posição e tamanho da foto do tanque dentro do palco (em u).
const TANK = { left: 22, top: 12.4, w: 56, h: 31.25 }
// Tamanho de cada cartão de componente (largura, altura da imagem, altura total) em u.
const CARD = { w: 17, imgH: 9.56, h: 16 }

// Estrutura de dados de cada peça do sistema.
type Part = {
  image: string // Foto do componente
  tag: string // Etiqueta curta (ex.: MCU, PH)
  name: string // Nome do componente
  text: string // Descrição do que faz
  spec: string // Especificações técnicas
  /** posição do cartão no palco (u) */
  card: { x: number; y: number }
  /** onde o componente atua na foto do tanque (0–1) */
  anchor: { x: number; y: number }
}

// Lista das cinco peças. A ordem define a ordem em que aparecem com o scroll.
// "anchor" é a posição do componente na foto (0 = esquerda/topo, 1 = direita/fundo),
// é para lá que a linha e o ponto numerado apontam.
const parts: Part[] = [
  {
    image: '/images/hw-esp32.png',
    tag: 'MCU',
    name: 'ESP32',
    text: 'O cérebro: lê os sensores, decide e comanda os atuadores, mesmo sem Internet.',
    spec: 'Dual-core 240 MHz · Wi-Fi + BLE',
    card: { x: 2, y: 6 },
    anchor: { x: 0.222, y: 0.42 },
  },
  {
    image: '/images/hw-ph.png',
    tag: 'PH',
    name: 'Sensor de pH',
    text: 'Mede a acidez da água de forma contínua, com calibração por software.',
    spec: 'Escala 0–14 · Saída analógica',
    card: { x: 2, y: 30 },
    anchor: { x: 0.587, y: 0.61 },
  },
  {
    image: '/images/hw-servo.png',
    tag: 'ACT',
    name: 'Servo motor',
    text: 'Roda o dispensador e liberta a dose exata de ração.',
    spec: 'Controlo PWM · 0–180°',
    card: { x: 81, y: 2 },
    anchor: { x: 0.455, y: 0.37 },
  },
  {
    image: '/images/hw-cam.png',
    tag: 'CAM',
    name: 'ESP32-CAM',
    text: 'Streaming em direto para veres o tanque a qualquer momento.',
    spec: 'OV2640 · 2 MP · Wi-Fi',
    card: { x: 81, y: 20 },
    anchor: { x: 0.698, y: 0.28 },
  },
  {
    image: '/images/hw-ds18b20.png',
    tag: 'TMP',
    name: 'Sensor DS18B20',
    text: 'Sonda de temperatura à prova de água, feita para ficar imersa.',
    spec: '-55 a 125 °C · ± 0,5 °C',
    card: { x: 81, y: 38 },
    anchor: { x: 0.83, y: 0.755 },
  },
]

// Linha temporal da animação, em fração do scroll (0 = início, 1 = fim da secção):
const INTRO_END = 0.16 // Até 16% do scroll o tanque faz "zoom out"
const FIRST = 0.18 // A primeira peça começa a aparecer aos 18%
const STEP = 0.15 // Cada peça seguinte começa 15% depois da anterior
const REVEAL = 0.12 // Cada peça demora 12% do scroll a aparecer por completo

// Limita um valor entre a e b (por defeito entre 0 e 1).
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
// Curva de suavização: começa rápido e abranda no fim (movimento mais natural).
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
// Devolve de 0 a 1 o quanto a peça i já apareceu, dado o progresso p do scroll.
const reveal = (p: number, i: number) => easeOut(clamp((p - (FIRST + i * STEP)) / REVEAL))

// Hook que calcula o progresso do scroll (0 a 1) dentro do elemento "ref".
// 0 = o topo do elemento chegou ao topo do ecrã; 1 = o fim do elemento chegou ao fundo.
function useScrollProgress(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [p, setP] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let raf = 0 // id do requestAnimationFrame pendente (0 = nenhum)
    const update = () => {
      raf = 0
      const node = ref.current
      if (!node) return
      const rect = node.getBoundingClientRect() // Posição do elemento em relação ao ecrã
      const total = rect.height - window.innerHeight // Distância total que dá para fazer scroll
      const next = total > 0 ? clamp(-rect.top / total) : 0
      // Só atualiza o estado se a mudança for visível, para evitar renders desnecessários.
      setP((prev) => (Math.abs(prev - next) < 0.0015 ? prev : next))
    }
    // Agrupa vários eventos de scroll num só cálculo por frame (melhor desempenho).
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    // Limpeza: remove os eventos quando o componente sai da página.
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ref, enabled])
  return p
}

// Hook que deteta se o utilizador pediu "reduzir movimento" nas definições do sistema.
// Nesse caso mostramos uma lista simples em vez da animação.
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync) // Atualiza se a definição mudar
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}

// Versão para ecrãs grandes: tanque ao centro, cartões à volta e linhas a ligar.
function DesktopStage({ p }: { p: number }) {
  const intro = easeOut(clamp(p / INTRO_END)) // Progresso da introdução (0 a 1)
  const tankScale = 1.55 - 0.55 * intro // O tanque começa ampliado (1.55x) e volta a 1x
  // Índice da última peça que já começou a aparecer (-1 = nenhuma).
  const lastRevealed = parts.reduce((acc, _, i) => (p >= FIRST + i * STEP ? i : acc), -1)
  const active = lastRevealed >= 0 ? parts[lastRevealed] : null // Peça mostrada na legenda

  return (
    <div
      className="relative overflow-hidden"
      style={
        {
          // --u: 1% da largura, mas nunca maior do que caberia na altura do ecrã
          // (descontando 7rem para a navbar e margens). Assim o palco cabe sempre.
          '--u': 'min(0.98vw, calc((100svh - 7rem) / 56.25))',
          width: 'calc(var(--u) * 100)',
          height: 'calc(var(--u) * 56.25)',
        } as CSSProperties
      }
    >
      {/* Tanque */}
      <div
        className="absolute overflow-hidden rounded-xl border border-foreground/15 shadow-[0_0_0_1px_rgb(0_0_0/0.2)]"
        style={{
          left: `calc(var(--u) * ${TANK.left})`,
          top: `calc(var(--u) * ${TANK.top})`,
          width: `calc(var(--u) * ${TANK.w})`,
          height: `calc(var(--u) * ${TANK.h})`,
          transform: `scale(${tankScale})`, // Efeito de zoom inicial
          transformOrigin: 'center',
          willChange: 'transform', // Dica ao browser para animar de forma fluida
        }}
      >
        <Image
          src="/images/hero-tank.png"
          alt="Tanque de aquicultura com ESP32, dispensador com servo, ESP32-CAM, sonda de pH e sonda de temperatura instalados"
          fill
          sizes="56vw"
          className="object-cover"
        />
      </div>

      {/* Linhas de ligação */}
      {/* SVG com o mesmo sistema de coordenadas do palco (100 × 56.25), por isso
          as coordenadas em u podem ser usadas diretamente nos caminhos. */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
        className="pointer-events-none absolute inset-0 size-full"
      >
        {parts.map((part, i) => {
          const e = reveal(p, i) // Quanto esta linha já está desenhada (0 a 1)
          const leftSide = part.card.x < 50 // O cartão está à esquerda do tanque?
          // Ponto de partida: lado do cartão virado para o tanque, a meio da imagem.
          const sx = leftSide ? part.card.x + CARD.w : part.card.x
          const sy = part.card.y + CARD.imgH / 2
          // Ponto de chegada: o componente na foto (anchor convertido para u).
          const ax = TANK.left + TANK.w * part.anchor.x
          const ay = TANK.top + TANK.h * part.anchor.y
          const mx = (sx + ax) / 2 // Ponto do meio, usado para curvar a linha
          return (
            <path
              key={part.name}
              // Curva de Bézier: sai na horizontal do cartão e chega na horizontal ao ponto.
              d={`M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ay}, ${ax} ${ay}`}
              fill="none"
              stroke="var(--lime)"
              strokeWidth={0.12}
              strokeLinecap="round"
              // Truque para "desenhar" a linha: comprimento normalizado a 1 e
              // o dashoffset vai de 1 (invisível) a 0 (linha completa).
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - e}
              opacity={0.9 * e}
            />
          )
        })}
      </svg>

      {/* Pontos no tanque */}
      {/* Círculos numerados em cima de cada componente da foto. */}
      {parts.map((part, i) => {
        const e = reveal(p, i)
        return (
          <span
            key={part.name}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `calc(var(--u) * ${TANK.left + TANK.w * part.anchor.x})`,
              top: `calc(var(--u) * ${TANK.top + TANK.h * part.anchor.y})`,
              opacity: e,
              // Centra o ponto na âncora e faz crescer de 40% para 100%.
              transform: `translate(-50%, -50%) scale(${0.4 + 0.6 * e})`,
            }}
          >
            <span className="relative flex items-center justify-center">
              {/* Anel que pulsa à volta do ponto */}
              <span className="absolute size-[calc(var(--u)*2.2)] animate-ping rounded-full bg-lime/30" />
              <span className="flex size-[calc(var(--u)*1.5)] items-center justify-center rounded-full bg-lime text-[max(9px,calc(var(--u)*0.8))] font-extrabold text-olive">
                {i + 1}
              </span>
            </span>
          </span>
        )
      })}

      {/* Cartões dos componentes */}
      {parts.map((part, i) => {
        const e = reveal(p, i)
        // Centro do cartão
        const cx = part.card.x + CARD.w / 2
        const cy = part.card.y + CARD.h / 2
        // Deslocamento inicial em direção ao centro do tanque: o cartão parece
        // "sair" de dentro do tanque e ir para a sua posição final.
        const dx = (TANK.left + TANK.w / 2 - cx) * (1 - e) * 0.3
        const dy = (TANK.top + TANK.h / 2 - cy) * (1 - e) * 0.3
        return (
          <article
            key={part.name}
            className="glass-olive absolute overflow-hidden rounded-lg"
            style={{
              left: `calc(var(--u) * ${part.card.x})`,
              top: `calc(var(--u) * ${part.card.y})`,
              width: `calc(var(--u) * ${CARD.w})`,
              opacity: e,
              transform: `translate(calc(var(--u) * ${dx}), calc(var(--u) * ${dy})) scale(${0.85 + 0.15 * e})`,
              willChange: 'transform, opacity',
            }}
          >
            {/* Foto do componente */}
            <div className="relative" style={{ height: `calc(var(--u) * ${CARD.imgH})` }}>
              <Image src={part.image} alt={part.name} fill sizes="20vw" className="object-cover" />
            </div>
            {/* Texto do cartão: etiqueta + número, nome e especificações */}
            <div className="px-[calc(var(--u)*0.9)] py-[calc(var(--u)*0.7)]">
              <p className="flex items-center justify-between text-[max(9px,calc(var(--u)*0.7))] font-bold uppercase tracking-wide text-sage">
                <span>{part.tag}</span>
                {/* padStart transforma 1 em "01" */}
                <span className="text-lime">{String(i + 1).padStart(2, '0')}</span>
              </p>
              <p className="mt-[calc(var(--u)*0.3)] text-[max(11px,calc(var(--u)*1.2))] font-extrabold uppercase leading-none tracking-tight">
                {part.name}
              </p>
              <p className="mt-[calc(var(--u)*0.4)] text-[max(9px,calc(var(--u)*0.75))] leading-tight text-sage">
                {part.spec}
              </p>
            </div>
          </article>
        )
      })}

      {/* Legenda ativa */}
      {/* Por baixo do tanque: mostra o nome e a descrição da última peça revelada.
          aria-live="polite" faz os leitores de ecrã anunciarem a mudança. */}
      <div
        className="absolute text-center"
        style={{
          left: `calc(var(--u) * ${TANK.left})`,
          width: `calc(var(--u) * ${TANK.w})`,
          top: `calc(var(--u) * 46.5)`,
        }}
        aria-live="polite"
      >
        {active ? (
          <div key={active.name}>
            <p className="font-serif text-[max(20px,calc(var(--u)*3))] leading-none text-lime">{active.name}</p>
            <p className="mx-auto mt-[calc(var(--u)*0.6)] max-w-[calc(var(--u)*44)] text-[max(12px,calc(var(--u)*1.25))] leading-snug text-sage">
              {active.text}
            </p>
          </div>
        ) : (
          // Antes de aparecer a primeira peça, mostra um convite para fazer scroll.
          <p
            className="caption flex items-center justify-center gap-2 text-sage"
            style={{ opacity: 1 - intro }}
          >
            Faz scroll para abrir o sistema
            <ArrowDown className="size-3.5 animate-bounce" aria-hidden="true" />
          </p>
        )}
      </div>

      {/* Progresso */}
      {/* Barra fina que enche da esquerda para a direita conforme o scroll. */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 h-px -translate-x-1/2 bg-foreground/15"
        style={{ top: `calc(var(--u) * 54.5)`, width: `calc(var(--u) * 20)` }}
      >
        <div className="h-full origin-left bg-lime" style={{ transform: `scaleX(${p})` }} />
      </div>
    </div>
  )
}

// Versão para telemóvel/tablet: foto em cima e um cartão de cada vez em baixo.
function MobileStage({ p }: { p: number }) {
  const lastRevealed = parts.reduce((acc, _, i) => (p >= FIRST + i * STEP ? i : acc), -1)
  const part = lastRevealed >= 0 ? parts[lastRevealed] : null
  const zoom = 1.5 - 0.5 * easeOut(clamp(p / INTRO_END)) // Zoom inicial de 1.5x para 1x

  return (
    <div className="flex h-svh w-full flex-col px-4 pb-6 pt-24">
      {/* Foto do tanque com os pontos numerados por cima */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-foreground/15">
        <div className="absolute inset-0" style={{ transform: `scale(${zoom})` }}>
          <Image
            src="/images/hero-tank.png"
            alt="Tanque de aquicultura com ESP32, dispensador com servo, ESP32-CAM, sonda de pH e sonda de temperatura instalados"
            fill
            sizes="100vw"
            className="object-cover"
          />
          {parts.map((pt, i) => {
            const on = i === lastRevealed // Este é o ponto da peça atual?
            return (
              <span
                key={pt.name}
                aria-hidden="true"
                className="absolute -translate-x-1/2 -translate-y-1/2"
                // Posição em percentagem da foto; só aparece depois de revelado.
                style={{ left: `${pt.anchor.x * 100}%`, top: `${pt.anchor.y * 100}%`, opacity: i <= lastRevealed ? 1 : 0 }}
              >
                <span className="relative flex items-center justify-center">
                  {on && <span className="absolute size-8 animate-ping rounded-full bg-lime/40" />}
                  <span
                    className={cn(
                      'flex size-5 items-center justify-center rounded-full text-[10px] font-extrabold transition-colors',
                      // O ponto ativo fica preenchido; os anteriores ficam só com contorno.
                      on ? 'bg-lime text-olive' : 'border border-lime bg-olive/70 text-lime',
                    )}
                  >
                    {i + 1}
                  </span>
                </span>
              </span>
            )
          })}
        </div>
      </div>

      {/* Cartão da peça atual */}
      <div className="mt-4 flex-1" aria-live="polite">
        {part ? (
          <article key={part.name} className="glass-olive overflow-hidden rounded-xl">
            <div className="relative aspect-[16/8] w-full">
              <Image src={part.image} alt={part.name} fill sizes="100vw" className="object-cover" />
            </div>
            <div className="p-4">
              <p className="caption flex justify-between text-sage">
                <span>{part.tag}</span>
                {/* Ex.: "02 / 05" */}
                <span className="text-lime">
                  {String(lastRevealed + 1).padStart(2, '0')} / {String(parts.length).padStart(2, '0')}
                </span>
              </p>
              <p className="mt-2 font-serif text-3xl leading-none text-lime">{part.name}</p>
              <p className="mt-2 leading-snug text-sage">{part.text}</p>
              <p className="caption mt-3 text-foreground/70">{part.spec}</p>
            </div>
          </article>
        ) : (
          <p className="caption flex items-center justify-center gap-2 pt-10 text-sage">
            Faz scroll para abrir o sistema
            <ArrowDown className="size-3.5 animate-bounce" aria-hidden="true" />
          </p>
        )}
      </div>
    </div>
  )
}

// Versão sem animação (para quem tem "reduzir movimento" ativo): grelha simples de cartões.
function StaticList() {
  return (
    <ul className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {parts.map((part, i) => (
        <li key={part.name} className="glass-olive overflow-hidden rounded-xl">
          <div className="relative aspect-[16/9]">
            <Image src={part.image} alt={part.name} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
          </div>
          <div className="p-4">
            <p className="caption flex justify-between text-sage">
              <span>{part.tag}</span>
              <span className="text-lime">{String(i + 1).padStart(2, '0')}</span>
            </p>
            <p className="mt-2 font-serif text-2xl text-lime">{part.name}</p>
            <p className="mt-1 text-sage">{part.text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

// Componente principal da secção "Vista explodida".
export function ExplodedView() {
  const track = useRef<HTMLDivElement>(null) // Elemento alto que define a duração do scroll
  const reduced = usePrefersReducedMotion()
  const p = useScrollProgress(track, !reduced) // Progresso 0–1 (só calculado se houver animação)

  return (
    <section
      id="vista-explodida" // Âncora usada pelo link da navbar
      aria-labelledby="explodida-title"
      className="topo-dark relative border-t border-foreground/10"
    >
      <div className="px-4 pt-32 md:px-5 md:pt-48">
        <SectionHeading
          id="explodida-title"
          index="03"
          eyebrow="Vista explodida"
          lines={[{ text: 'Por dentro' }, { text: 'do tanque', serif: true }]}
          description="Um tanque, cinco peças. Faz scroll e vê cada componente separar-se do sistema e ligar-se ao ponto onde atua."
        />
        {reduced && <StaticList />}
      </div>

      {!reduced && (
        // "Pista" com 4,2 ecrãs de altura: é o espaço de scroll que controla a animação.
        <div ref={track} className="relative mt-16 h-[420svh]">
          {/* "sticky" mantém o palco fixo no ecrã enquanto se percorre a pista. */}
          <div className="sticky top-0 flex h-svh items-center justify-center overflow-hidden lg:pb-4 lg:pt-24">
            {/* Mostra o palco desktop a partir de 1024px (lg) e o mobile abaixo disso. */}
            <div className="hidden lg:block">
              <DesktopStage p={p} />
            </div>
            <div className="w-full lg:hidden">
              <MobileStage p={p} />
            </div>
          </div>
        </div>
      )}

      {/* Espaço extra no fim da secção */}
      <div className={reduced ? 'h-32' : 'h-16 md:h-24'} />
    </section>
  )
}
