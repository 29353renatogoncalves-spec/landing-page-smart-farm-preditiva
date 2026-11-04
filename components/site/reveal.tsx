// Corre no browser porque precisa de observar quando o elemento entra no ecrã.
'use client'

import { useEffect, useRef, type ElementType, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type RevealProps = {
  children: ReactNode // Conteúdo a animar
  as?: ElementType // Tag HTML a usar (div por defeito, ou span, li, etc.)
  delay?: number // Atraso da animação em milissegundos
  className?: string // Classes extra
}

// Envolve conteúdo que deve aparecer (fade + subir) quando entra no ecrã durante o scroll.
export function Reveal({ children, as: Tag = 'div', delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLElement>(null) // Referência ao elemento real no DOM

  useEffect(() => {
    const node = ref.current
    if (!node) return
    // IntersectionObserver avisa quando o elemento fica visível no ecrã.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-visible') // Ativa a animação definida no CSS (.reveal.is-visible)
          observer.disconnect() // Só anima uma vez
        }
      },
      // threshold 0.15 = dispara quando 15% está visível;
      // rootMargin negativo faz disparar um pouco antes do fundo do ecrã.
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect() // Limpeza ao sair da página
  }, [])

  return (
    <Tag
      ref={ref}
      className={cn('reveal', className)} // .reveal começa invisível e deslocado (ver globals.css)
      style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties} // Passa o atraso ao CSS
    >
      {children}
    </Tag>
  )
}
