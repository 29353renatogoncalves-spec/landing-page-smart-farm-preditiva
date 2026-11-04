import { BrandMark } from './brand'

// Ecrã de entrada: cobre a página com o logótipo e depois desliza para cima.
// Não usa JavaScript: a animação está toda no CSS (classes .loader e .loader-mark no globals.css).
export function Loader() {
  return (
    <div
      aria-hidden="true" // Decorativo, ignorado pelos leitores de ecrã
      // fixed inset-0 = ocupa o ecrã todo; z-[100] = fica por cima de tudo;
      // pointer-events-none = não bloqueia cliques mesmo enquanto está visível.
      className="loader pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center bg-lime text-olive"
    >
      <div className="loader-mark flex flex-1 items-center">
        <BrandMark className="size-14" />
      </div>
      <p className="loader-mark caption pb-8">Load SmartFarm</p>
    </div>
  )
}
