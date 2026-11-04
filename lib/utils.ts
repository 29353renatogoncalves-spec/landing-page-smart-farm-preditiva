import { clsx, type ClassValue } from 'clsx' // Junta classes condicionalmente
import { twMerge } from 'tailwind-merge' // Resolve conflitos entre classes Tailwind

// cn() = "class names". Junta várias classes CSS numa só string.
// Exemplo: cn('p-2', ativo && 'bg-lime', 'p-4') -> 'bg-lime p-4'
// (o twMerge remove o 'p-2' porque o 'p-4' o substitui).
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
