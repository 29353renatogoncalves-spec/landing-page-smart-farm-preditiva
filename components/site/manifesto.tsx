import { Reveal } from './reveal'

// Uma palavra ou grupo de palavras; "serif" = mostrar na fonte serifada azul.
type Word = { t: string; serif?: boolean }

// A frase da missão dividida em linhas (cada array interior é uma linha).
// Assim cada linha pode aparecer com a sua própria animação.
const lines: Word[][] = [
  [{ t: 'Medir' }, { t: 'a água,', serif: true }],
  [{ t: 'alimentar com' }],
  [{ t: 'precisão', serif: true }, { t: 'e' }],
  [{ t: 'antecipar o' }, { t: 'risco', serif: true }],
  [{ t: 'antes de ele' }],
  [{ t: 'acontecer.' }],
]

// Secção com a frase de missão do projeto, em letras gigantes e centradas.
export function Manifesto() {
  return (
    <section aria-label="Missão do projeto" className="topo-dark relative px-4 py-32 md:px-5 md:py-48">
      <Reveal>
        <p className="caption mb-12 text-center text-sage">A missão da SmartFarm</p>
      </Reveal>
      <p className="mx-auto max-w-6xl text-center text-[clamp(2.5rem,8.5vw,8rem)] font-extrabold uppercase leading-[0.88] tracking-tighter text-foreground">
        {lines.map((line, i) => (
          // Cada linha aparece 80ms depois da anterior (efeito cascata).
          <Reveal as="span" key={i} delay={i * 80} className="block">
            {line.map((w, j) => (
              <span key={j} className={w.serif ? 'font-serif font-normal tracking-tight text-lime' : undefined}>
                {/* Adiciona um espaço antes de todas as palavras exceto a primeira */}
                {j > 0 ? ' ' : ''}
                {w.t}
              </span>
            ))}
          </Reveal>
        ))}
      </p>
    </section>
  )
}
