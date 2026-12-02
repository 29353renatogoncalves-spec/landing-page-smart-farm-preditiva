import { cn } from '@/lib/utils'
import { Reveal } from './reveal'

type SectionHeadingProps = {
  index: string // Número da secção (ex.: "01")
  eyebrow: string // Etiqueta pequena por cima do título (ex.: "O Projeto")
  lines: { text: string; serif?: boolean }[] // Linhas do título; serif = linha em itálico/azul
  description?: string // Texto opcional à direita do título
  id?: string // id do <h2>, usado pelo aria-labelledby da secção
  tone?: 'dark' | 'light' // Cores para fundo escuro (padrão) ou claro
}

// Cabeçalho reutilizado por todas as secções: etiqueta, título grande e descrição.
export function SectionHeading({ index, eyebrow, lines, description, id, tone = 'dark' }: SectionHeadingProps) {
  const light = tone === 'light'
  return (
    // No telemóvel fica tudo empilhado; a partir de md o título fica à esquerda e a descrição à direita.
    <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
      <div>
        {/* Etiqueta "01 / O Projeto" */}
        <Reveal>
          <p className={cn('caption mb-8 flex items-center gap-2', light ? 'text-ink-muted' : 'text-sage')}>
            <span className={light ? 'text-olive' : 'text-lime'}>{index}</span>
            <span aria-hidden="true">/</span>
            {eyebrow}
          </p>
        </Reveal>
        <h2
          id={id}
          className={cn(
            'text-[clamp(2.75rem,9vw,8.5rem)] font-extrabold uppercase leading-[0.85] tracking-tighter',
            light ? 'text-olive' : 'text-foreground',
          )}
        >
          {/* Cada linha do título aparece em cascata (80ms entre linhas) */}
          {lines.map((line, i) => (
            <Reveal
              as="span"
              key={line.text}
              delay={80 + i * 80}
              className={cn(
                'block',
                line.serif && 'font-serif font-normal tracking-tight',
                // Em fundo claro usa um azul mais escuro para ter contraste suficiente.
                line.serif && (light ? 'text-[#0a63b8]' : 'text-lime'),
              )}
            >
              {line.text}
            </Reveal>
          ))}
        </h2>
      </div>
      {description && (
        <Reveal delay={240} className="md:max-w-sm md:pb-3">
          <p className={cn('text-pretty font-serif text-2xl leading-[1.15]', light ? 'text-ink-muted' : 'text-sage')}>
            {description}
          </p>
        </Reveal>
      )}
    </div>
  )
}
