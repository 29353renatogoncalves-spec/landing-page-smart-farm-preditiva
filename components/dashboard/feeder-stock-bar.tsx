'use client'

import { useEffect, useState } from 'react'
import { RotateCcw, Utensils } from 'lucide-react'

interface FeederStockBarProps {
  dispositivoId: string
  consumoGramas: number
  capacidadeGramas?: number
}

export function FeederStockBar({
  dispositivoId,
  consumoGramas,
  capacidadeGramas = 250,
}: FeederStockBarProps) {
  const storageKey = `smartfarm_refill_offset_${dispositivoId}`
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey)
    if (saved) {
      const parsed = Number(saved)
      if (!Number.isNaN(parsed)) setOffset(parsed)
    }
  }, [storageKey])

  const consumidoDesdeRefill = Math.max(0, consumoGramas - offset)
  const restante = Math.max(0, Number((capacidadeGramas - consumidoDesdeRefill).toFixed(1)))
  const pct = Math.max(0, Math.min(100, Math.round((restante / capacidadeGramas) * 100)))
  const baixa = pct <= 20

  function handleRefill() {
    window.localStorage.setItem(storageKey, String(consumoGramas))
    setOffset(consumoGramas)
  }

  return (
    <div className="bg-olive/60 rounded-xl p-3.5 border border-foreground/10 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="caption text-sage flex items-center gap-1.5">
          <Utensils className="size-3.5 text-lime" /> Comida no Servo (SG90)
        </span>
        <span className={`font-mono font-bold ${baixa ? 'text-destructive' : 'text-lime'}`}>
          {pct}% • {restante.toFixed(0)}g / {capacidadeGramas}g
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-foreground/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            baixa ? 'bg-destructive' : 'bg-lime'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-sage">
        <span>{baixa ? 'Depósito baixo — reabastece em breve' : 'Nível adequado no alimentador'}</span>
        <button
          type="button"
          onClick={handleRefill}
          className="inline-flex items-center gap-1 font-bold uppercase text-lime hover:underline"
        >
          <RotateCcw className="size-3" /> Reabastecer
        </button>
      </div>
    </div>
  )
}
