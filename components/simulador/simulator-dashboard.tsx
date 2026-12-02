'use client'

import { useMemo, useState } from 'react'
import { Activity, Calendar, Clock, Cpu, Flame, Gauge, RotateCcw, Trash2, Utensils } from 'lucide-react'

type SimTimeRange = 'live' | 'hourly' | 'daily' | '30d'

const SIM_RANGE_OPTIONS: { id: SimTimeRange; label: string }[] = [
  { id: 'live', label: 'Tempo Real' },
  { id: 'hourly', label: 'Hora a Hora (24h)' },
  { id: 'daily', label: 'Por Dias (7d)' },
  { id: '30d', label: '30 Dias' },
]

export interface SimPoint {
  id: string
  time: string
  temperatura: number
  ph: number
  nivelOk: boolean
  dose: number
  estado: 'normal' | 'alerta' | 'critico'
  fed?: boolean
}

interface SimulatorDashboardProps {
  history: SimPoint[]
  temperatura: number
  ph: number
  nivelOk: boolean
  dose: number
  estado: 'normal' | 'alerta' | 'critico'
  feedCount: number
  racaoGramas: number
  capacidadeRacao: number
  deviceSerial: string
  dbConnected: boolean
  onClearHistory: () => void
  onRefillFood: () => void
}

function LiveChart({
  title,
  unit,
  data,
  color,
  idealMin,
  idealMax,
  icon: Icon,
}: {
  title: string
  unit: string
  data: { value: number; time: string }[]
  color: string
  idealMin: number
  idealMax: number
  icon: typeof Flame
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const values = data.map((d) => d.value)
  const rawMin = values.length ? Math.min(...values, idealMin) : idealMin - 1
  const rawMax = values.length ? Math.max(...values, idealMax) : idealMax + 1
  const pad = Math.max((rawMax - rawMin) * 0.2, 0.5)
  const minY = rawMin - pad
  const maxY = rawMax + pad
  const rangeY = maxY - minY || 1

  const W = 520
  const H = 175
  const padX = 12
  const padY = 16
  const innerW = W - padX * 2
  const innerH = H - padY * 2

  const points = data.map((d, i) => {
    const x = data.length === 1 ? padX + innerW / 2 : padX + (i / (data.length - 1)) * innerW
    const y = padY + innerH - ((d.value - minY) / rangeY) * innerH
    return { x, y, ...d }
  })

  const linePath =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : ''
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`
      : ''

  const idealTopY = padY + innerH - ((idealMax - minY) / rangeY) * innerH
  const idealBotY = padY + innerH - ((idealMin - minY) / rangeY) * innerH

  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
  const current =
    hoverIdx !== null && points[hoverIdx]
      ? points[hoverIdx]
      : points.length > 0
      ? points[points.length - 1]
      : null
  const gradId = `sim-grad-${title.replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="glass-olive rounded-2xl p-6 border border-foreground/15 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="caption text-sage flex items-center gap-2">
            <Icon className="size-4 text-lime" /> {title}
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold font-mono text-foreground">
              {current ? current.value.toFixed(title.includes('pH') ? 2 : 1) : '--'}
              {unit}
            </span>
            {current && <span className="text-xs font-mono text-sage">({current.time})</span>}
          </div>
        </div>

        {values.length > 0 && (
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
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Faixa ideal */}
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

          {points.length > 0 && (
            <>
              <path d={areaPath} fill={`url(#${gradId})`} />
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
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
            </>
          )}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-sage pt-1 border-t border-foreground/10">
        <span>
          Gama ideal: {idealMin} – {idealMax}
          {unit}
        </span>
        <span>{data.length} amostras em direto</span>
      </div>
    </div>
  )
}

export function SimulatorDashboard({
  history,
  temperatura,
  ph,
  nivelOk,
  dose,
  estado,
  feedCount,
  racaoGramas,
  capacidadeRacao,
  deviceSerial,
  dbConnected,
  onClearHistory,
  onRefillFood,
}: SimulatorDashboardProps) {
  const racaoPct = Math.max(0, Math.min(100, Math.round((racaoGramas / capacidadeRacao) * 100)))
  const racaoBaixa = racaoPct <= 20
  const [timeRange, setTimeRange] = useState<SimTimeRange>('live')

  const { tempData, phData } = useMemo(() => {
    if (timeRange === 'live') {
      return {
        tempData: history.map((h) => ({ value: h.temperatura, time: h.time })),
        phData: history.map((h) => ({ value: h.ph, time: h.time })),
      }
    }

    const baseTemp = history.length
      ? history.reduce((acc, h) => acc + h.temperatura, 0) / history.length
      : temperatura
    const basePh = history.length
      ? history.reduce((acc, h) => acc + h.ph, 0) / history.length
      : ph

    if (timeRange === 'hourly') {
      const nowHour = new Date().getHours()
      const tPts: { value: number; time: string }[] = []
      const pPts: { value: number; time: string }[] = []
      for (let i = 11; i >= 0; i--) {
        const h = (nowHour - i + 24) % 24
        const label = `${String(h).padStart(2, '0')}:00`
        const wave = Math.sin((i / 12) * Math.PI * 2)
        const valT = i === 0 ? temperatura : Number((baseTemp + wave * 0.6).toFixed(1))
        const valP = i === 0 ? ph : Number((basePh + wave * 0.08).toFixed(2))
        tPts.push({ value: valT, time: label })
        pPts.push({ value: valP, time: label })
      }
      return { tempData: tPts, phData: pPts }
    }

    const days = timeRange === 'daily' ? 7 : 30
    const tPts: { value: number; time: string }[] = []
    const pPts: { value: number; time: string }[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      const label = d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })
      const wave = Math.cos(i * 0.7)
      const valT = i === 0 ? temperatura : Number((baseTemp + wave * 0.8).toFixed(1))
      const valP = i === 0 ? ph : Number((basePh + wave * 0.1).toFixed(2))
      tPts.push({ value: valT, time: label })
      pPts.push({ value: valP, time: label })
    }
    return { tempData: tPts, phData: pPts }
  }, [history, timeRange, temperatura, ph])

  return (
    <section className="space-y-6">
      {/* Cabeçalho do Dashboard da Simulação */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Activity className="size-5 text-lime" /> Dashboard & Gráficos da Simulação
          </h2>
          <p className="text-xs text-sage mt-0.5">
            Telemetria ao vivo do dispositivo <span className="font-mono text-foreground">{deviceSerial}</span>{' '}
            • {dbConnected ? 'Sincronizado com Supabase' : 'Modo Emulação Local'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor de Intervalo Temporal */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl glass-olive p-1 border border-foreground/15">
            {SIM_RANGE_OPTIONS.map((opt) => {
              const active = timeRange === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeRange(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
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

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-foreground/15 px-3 text-xs font-bold uppercase text-sage hover:border-lime hover:text-lime transition-colors"
          >
            <Trash2 className="size-3.5" />
            Reiniciar
          </button>
        </div>
      </div>

      {/* 5 Cartões de Estado */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-olive rounded-2xl p-5 border border-foreground/15">
          <div className="flex items-center justify-between mb-2">
            <span className="caption text-sage">Temperatura</span>
            <Flame className="size-4 text-lime" />
          </div>
          <p className="text-2xl font-extrabold font-mono">{temperatura.toFixed(1)} °C</p>
          <p className="text-[11px] text-sage mt-1">
            {temperatura >= 24 && temperatura <= 28 ? 'Faixa ótima' : 'Desvio detetado'}
          </p>
        </div>

        <div className="glass-olive rounded-2xl p-5 border border-foreground/15">
          <div className="flex items-center justify-between mb-2">
            <span className="caption text-sage">pH da Água</span>
            <Activity className="size-4 text-lime" />
          </div>
          <p className="text-2xl font-extrabold font-mono">{ph.toFixed(2)}</p>
          <p className="text-[11px] text-sage mt-1">
            {ph >= 6.5 && ph <= 7.5 ? 'Equilíbrio químico' : 'Fora do neutro'}
          </p>
        </div>

        <div className="glass-olive rounded-2xl p-5 border border-foreground/15">
          <div className="flex items-center justify-between mb-2">
            <span className="caption text-sage">Bomba & Boia</span>
            <Gauge className="size-4 text-lime" />
          </div>
          <p className={`text-2xl font-extrabold font-mono ${nivelOk ? 'text-lime' : 'text-destructive'}`}>
            {nivelOk ? 'ATIVA' : 'CORTADA'}
          </p>
          <p className="text-[11px] text-sage mt-1">{nivelOk ? 'Nível de água OK' : 'Boia em nível crítico'}</p>
        </div>

        <div className="glass-olive rounded-2xl p-5 border border-foreground/15">
          <div className="flex items-center justify-between mb-2">
            <span className="caption text-sage">Alimentações</span>
            <Utensils className="size-4 text-lime" />
          </div>
          <p className="text-2xl font-extrabold font-mono">{feedCount}</p>
          <p className="text-[11px] text-sage mt-1">
            Dose atual: <span className="text-foreground font-bold">{dose}%</span> ({estado})
          </p>
        </div>

        <div className="glass-olive rounded-2xl p-5 border border-foreground/15 col-span-2 lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="caption text-sage">Comida no Servo</span>
              <span className={`font-mono text-xs font-bold ${racaoBaixa ? 'text-destructive' : 'text-lime'}`}>
                {racaoPct}%
              </span>
            </div>
            <p className="text-2xl font-extrabold font-mono">
              {racaoGramas.toFixed(0)}g <span className="text-xs font-normal text-sage">/ {capacidadeRacao}g</span>
            </p>
            <div className="mt-2 h-2 w-full rounded-full bg-foreground/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  racaoBaixa ? 'bg-destructive' : 'bg-lime'
                }`}
                style={{ width: `${racaoPct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onRefillFood}
            className="mt-2 text-[11px] font-bold uppercase text-lime hover:underline text-left"
          >
            + Reabastecer depósito
          </button>
        </div>
      </div>

      {/* 2 Gráficos ao Vivo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LiveChart
          title="Temperatura em Tempo Real"
          unit=" °C"
          data={tempData}
          color="#3ab4ff"
          idealMin={24}
          idealMax={28}
          icon={Flame}
        />
        <LiveChart
          title="pH da Água em Tempo Real"
          unit=""
          data={phData}
          color="#38bdf8"
          idealMin={6.5}
          idealMax={7.5}
          icon={Activity}
        />
      </div>

      {/* Tabela Compacta de Registos Recentes */}
      <div className="glass-olive rounded-2xl border border-foreground/15 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-foreground/10 flex items-center justify-between">
          <span className="caption text-sage flex items-center gap-2">
            <Cpu className="size-4 text-lime" /> Registo de Ciclos & Atuações
          </span>
          <span className="text-xs font-mono text-sage">Últimos {Math.min(history.length, 6)} ciclos</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-olive/60 uppercase text-sage">
              <tr>
                <th className="px-4 py-2.5">Hora</th>
                <th className="px-4 py-2.5">Temp.</th>
                <th className="px-4 py-2.5">pH</th>
                <th className="px-4 py-2.5">Boia</th>
                <th className="px-4 py-2.5">Dose</th>
                <th className="px-4 py-2.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10 font-mono">
              {[...history]
                .reverse()
                .slice(0, 6)
                .map((row) => (
                  <tr key={row.id} className="hover:bg-foreground/5">
                    <td className="px-4 py-2.5 text-sage">{row.time}</td>
                    <td className="px-4 py-2.5 font-bold">{row.temperatura.toFixed(1)} °C</td>
                    <td className="px-4 py-2.5 font-bold">{row.ph.toFixed(2)}</td>
                    <td className="px-4 py-2.5">
                      <span className={row.nivelOk ? 'text-lime' : 'text-destructive'}>
                        {row.nivelOk ? 'OK' : 'BAIXO'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 font-bold text-foreground">
                        {row.fed && <RotateCcw className="size-3 text-lime" />}
                        {row.dose}%
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                          row.estado === 'critico'
                            ? 'bg-destructive/20 text-destructive'
                            : row.estado === 'alerta'
                            ? 'bg-yellow-500/20 text-yellow-300'
                            : 'bg-lime/20 text-lime'
                        }`}
                      >
                        {row.estado}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
