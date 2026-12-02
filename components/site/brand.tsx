import { cn } from '@/lib/utils'

// Símbolo do logótipo: duas ondas (água) e um traço vertical (sensor) desenhados em SVG.
// "currentColor" faz o desenho usar a cor do texto do elemento pai.
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={cn('size-8', className)}>
      {/* Onda de baixo */}
      <path d="M8 34c6-4 10-4 16 0s10 4 16 0" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      {/* Onda de cima */}
      <path d="M8 24c6-4 10-4 16 0s10 4 16 0" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      {/* Traço vertical (sonda) */}
      <path d="M24 6v10" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  )
}

// Logótipo em texto: "SMART" em fonte serifada por cima de "FARM" em negrito.
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('flex flex-col leading-[0.82]', className)}>
      <span className="font-serif text-[1.65rem] uppercase tracking-tight">Smart</span>
      <span className="text-[1.4rem] font-extrabold uppercase tracking-tight">Farm</span>
    </span>
  )
}
