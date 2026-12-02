'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, Calendar, Clock, Flame, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export interface LeituraPonto {
  id: string
  dispositivo_id: string
  temperatura: number
  ph: number
  nivel?: boolean | null
  instante: string
}

type TimeRange = 'live' | 'hourly' | 'daily' | '30d'

const RANGE_OPTIONS: { id: TimeRange; label: string }[] = [
  { id: 'live', label: 'Ao Vivo' },
  { id: 'hourly', label: 'Hora a Hora (24h)' },
  { id: 'daily', label: 'Por Dias (7d)' },
  { id: '30d', label: '30 Dias' },
]

interface TelemetryChartsProps {
  initialLeituras: LeituraPonto[]
  dispositivoIds: string[]
}

function aggregateByInterval(
  leituras: LeituraPonto[],
  range: TimeRange,
): { temp: { value: number; time: string }[]; ph: { value: number; time: string }[] } {
  if (range === 'live') {
    return {
      temp: leituras.map((l) => ({
        value: Number(l.temperatura),
        time: new Date(l.instante).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      })),
      ph: leituras.map((l) => ({
        value: Number(l.ph),
        time: new Date(l.instante).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      })),
    }
  }

  const buckets = new Map<string, { label: string; temps: number[]; phs: number[] }>()

  for (const l of leituras) {
    const d = new Date(l.instante)
    let key: string
    let label: string

    if (range === 'hourly') {
      key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`
      label = `${String(d.getHours()).padStart(2, '0')}:00`
    } else {
      key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      label = d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })
    }

    const entry = buckets.get(key) || { label, temps: [], phs: [] }
    entry.temps.push(Number(l.temperatura))
    entry.phs.push(Number(l.ph))
    buckets.set(key, entry)
  }

  const temp: { value: number; time: string }[] = []
  const ph: { value: number; time: string }[] = []

  buckets.forEach((b) => {
    const avgTemp = b.temps.reduce((a, c) => a + c, 0) / b.temps.length
    const avgPh = b.phs.reduce((a, c) => a + c, 0) / b.phs.length
    temp.push({ value: Number(avgTemp.toFixed(1)), time: b.label })
    ph.push({ value: Number(avgPh.toFixed(2)), time: b.label })
  })

  return { temp, ph }
}

function LineAreaChart({
  title,
  unit,
  data,
  color,
  idealMin,
  idealMax,
  icon: Icon,
  rangeLabel,
}: {
  title: string
  unit: string
  data: { value: number; time: string }[]
  color: string
  idealMin: number
  idealMax: number
  icon: typeof Flame
  rangeLabel: string
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  if (data.length === 0) {
    return (
      <div className="glass-olive rounded-2xl p-6 border border-foreground/12 flex flex-col justify-between min-h-[260px]">
        <div className="flex items-center justify-between">
          <span className="caption text-sage flex items-center gap-2">
            <Icon className="size-4 text-lime" /> {title}
          </span>
          <span className="text-xs font-mono text-sage">Sem dados ({rangeLabel})</span>
        </div>
        <div className="flex-1 flex items-center justify-center text-center text-sm text-sage px-4">
          Ainda não existem leituras para o intervalo selecionado. Liga o ESP32 ou usa o Simulador.
        </div>
      </div>
    )
  }

  const values = data.map((d) => d.value)
  const rawMin = Math.min(...values, idealMin)
  const rawMax = Math.max(...values, idealMax)
  const pad = Math.max((rawMax - rawMin) * 0.2, 0.5)
  const minY = rawMin - pad
  const maxY = rawMax + pad
  const rangeY = maxY - minY || 1

  const W = 520
  const H = 180
  const padX = 12
  const padY = 16
  const innerW = W - padX * 2
  const innerH = H - padY * 2

  const points = data.map((d, i) => {
    const x = data.length === 1 ? padX + innerW / 2 : padX + (i / (data.length - 1)) * innerW
    const y = padY + innerH - ((d.value - minY) / rangeY) * innerH
    return { x, y, ...d }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`

  const idealTopY = padY + innerH - ((idealMax - minY) / rangeY) * innerH
  const idealBotY = padY + innerH - ((idealMin - minY) / rangeY) * innerH

  const avg = values.reduce((a, b) => a + b, 0) / values.length
  const current = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1]
  const gradId = `grad-${title.replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="caption text-sage flex items-center gap-2">
            <Icon className="size-4 text-lime" /> {title}
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold font-mono text-foreground">
              {current.value.toFixed(title.includes('pH') ? 2 : 1)}
              {unit}
            </span>
            <span className="text-xs font-mono text-sage">({current.time})</span>
          </div>
        </div>

        <div className="flex gap-3 text-right text-xs font-mono">
          <div>
            <p className="text-sage text-[10px] uppercase">Mín</p>
            <p className="font-bold">{Math.min(...values).toFixed(1)}</p>
          </div>
          <div>
            <p className="text-sage text-[10px] uppercase">Méd</p>
            <p className="font-bold text-lime">{avg.toFixed(1)}</p>
          </div>
          <div>
            <p className="text-sage text-[10px] uppercase">Máx</p>
            <p className="font-bold">{Math.max(...values).toFixed(1)}</p>
          </div>
        </div>
      </div>

      {/* Gráfico SVG responsivo */}
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <rect
            x={padX}
            y={Math.max(padY, idealTopY)}
            width={innerW}
            height={Math.max(2, Math.min(H - padY, idealBotY) - Math.max(padY, idealTopY))}
            fill={color}
            fillOpacity="0.08"
            rx="4"
          />

          {[0.25, 0.5, 0.75].map((frac) => (
            <line
              key={frac}
              x1={padX}
              x2={W - padX}
              y1={padY + innerH * frac}
              y2={padY + innerH * frac}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="4 4"
            />
          ))}

          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {points.map((p, idx) => (
            <g
              key={idx}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === idx ? 5 : 3}
                fill={hoverIdx === idx ? '#ffffff' : color}
                stroke={color}
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-sage pt-1 border-t border-foreground/10">
        <span>
          Gama ideal: {idealMin} – {idealMax}
          {unit}
        </span>
        <span>
          {rangeLabel} • {data.length} pontos
        </span>
      </div>
    </div>
  )
}

export function TelemetryCharts({ initialLeituras, dispositivoIds }: TelemetryChartsProps) {
  const [range, setRange] = useState<TimeRange>('live')
  const [leituras, setLeituras] = useState<LeituraPonto[]>(initialLeituras)
  const [loadingRange, setLoadingRange] = useState(false)

  // Carrega janela temporal da base de dados quando o utilizador troca o intervalo
  async function handleRangeChange(nextRange: TimeRange) {
    setRange(nextRange)
    if (dispositivoIds.length === 0) return

    if (nextRange === 'live') {
      setLeituras(initialLeituras)
      return
    }

    setLoadingRange(true)
    const now = Date.now()
    const hoursBack = nextRange === 'hourly' ? 24 : nextRange === 'daily' ? 24 * 7 : 24 * 30
    const since = new Date(now - hoursBack * 60 * 60 * 1000).toISOString()

    const supabase = createClient()
    const { data } = await supabase
      .from('leitura')
      .select('id, dispositivo_id, temperatura, ph, nivel, instante')
      .in('dispositivo_id', dispositivoIds)
      .gte('instante', since)
      .order('instante', { ascending: true })
      .limit(500)

    setLoadingRange(false)
    if (data) {
      setLeituras(data)
    }
  }

  // Atualização em tempo real apenas no modo "Ao Vivo"
  useEffect(() => {
    if (dispositivoIds.length === 0 || range !== 'live') return
    const supabase = createClient()

    const channel = supabase
      .channel('dashboard-leituras-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'leitura' },
        (payload) => {
          const nova = payload.new as LeituraPonto
          if (dispositivoIds.includes(nova.dispositivo_id)) {
            setLeituras((prev) => [...prev.slice(-23), nova])
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [dispositivoIds, range])

  const series = useMemo(() => aggregateByInterval(leituras, range), [leituras, range])
  const currentLabel = RANGE_OPTIONS.find((r) => r.id === range)?.label || 'Ao Vivo'

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Activity className="size-5 text-lime" /> Gráficos de Telemetria
          </h2>
          {loadingRange ? (
            <Loader2 className="size-4 animate-spin text-lime" />
          ) : (
            range === 'live' && (
              <span className="caption text-xs text-lime font-mono flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-lime animate-pulse" />
                Tempo Real
              </span>
            )
          )}
        </div>

        {/* Seletor de Intervalo Temporal */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl glass-olive p-1 border border-foreground/15">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRangeChange(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'bg-lime text-olive'
                    : 'text-sage hover:text-foreground hover:bg-foreground/5'
                }`}
              >
                {opt.id === 'live' || opt.id === 'hourly' ? (
                  <Clock className="size-3" />
                ) : (
                  <Calendar className="size-3" />
                )}
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LineAreaChart
          title="Temperatura da Água"
          unit=" °C"
          data={series.temp}
          color="#3ab4ff"
          idealMin={24}
          idealMax={28}
          icon={Flame}
          rangeLabel={currentLabel}
        />
        <LineAreaChart
          title="Nível de pH"
          unit=""
          data={series.ph}
          color="#38bdf8"
          idealMin={6.5}
          idealMax={7.5}
          icon={Activity}
          rangeLabel={currentLabel}
        />
      </div>
    </div>
  )
}
