'use client'

import { BarChart3, Cpu, Package, ShoppingBag } from 'lucide-react'
import type { AdminDispositivo, AdminEncomenda, AdminProduto } from './admin-panel'

interface AdminChartsProps {
  encomendas: AdminEncomenda[]
  produtos: AdminProduto[]
  dispositivos: AdminDispositivo[]
}

const ORDER_STATES = [
  { key: 'pendente', label: 'Pendente', color: '#f59e0b' },
  { key: 'pago', label: 'Pago', color: '#38bdf8' },
  { key: 'enviado', label: 'Enviado', color: '#818cf8' },
  { key: 'entregue', label: 'Entregue', color: '#3ab4ff' },
  { key: 'cancelado', label: 'Cancelado', color: '#ef4444' },
]

export function AdminCharts({ encomendas, produtos, dispositivos }: AdminChartsProps) {
  // 1. Contagem de encomendas por estado e receita total (excluindo canceladas)
  const receitaTotal = encomendas
    .filter((e) => e.estado !== 'cancelado')
    .reduce((acc, e) => acc + Number(e.total || 0), 0)

  const orderCounts = ORDER_STATES.map((st) => ({
    ...st,
    count: encomendas.filter((e) => e.estado === st.key).length,
  }))
  const maxOrderCount = Math.max(1, ...orderCounts.map((o) => o.count))

  // 2. Dispositivos online vs offline
  const onlineCount = dispositivos.filter((d) => d.estado === 'online').length
  const totalDevices = dispositivos.length
  const onlinePct = totalDevices > 0 ? Math.round((onlineCount / totalDevices) * 100) : 0

  const radius = 34
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (onlinePct / 100) * circumference

  // 3. Stock máximo para barras
  const maxStock = Math.max(10, ...produtos.map((p) => p.stock))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Gráfico 1: Encomendas por Estado */}
      <div className="rounded-xl bg-olive/60 p-5 border border-foreground/10 flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="caption text-sage flex items-center gap-1.5">
              <ShoppingBag className="size-3.5 text-lime" /> Encomendas por Estado
            </span>
            <p className="text-2xl font-extrabold font-mono text-lime mt-1">
              {receitaTotal.toFixed(2)} €
            </p>
            <p className="text-[11px] text-sage">Receita acumulada ({encomendas.length} pedidos)</p>
          </div>
          <BarChart3 className="size-4 text-sage" />
        </div>

        <div className="grid grid-cols-5 gap-2 items-end h-28 pt-2">
          {orderCounts.map((item) => {
            const heightPct = item.count === 0 ? 6 : Math.max(14, Math.round((item.count / maxOrderCount) * 100))
            return (
              <div key={item.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono text-[11px] font-bold text-foreground">{item.count}</span>
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    className="w-full max-w-[28px] rounded-t-md transition-all duration-500"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: item.color,
                      opacity: item.count === 0 ? 0.25 : 0.9,
                    }}
                    title={`${item.label}: ${item.count}`}
                  />
                </div>
                <span className="text-[10px] text-sage truncate max-w-full">{item.label.slice(0, 5)}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Gráfico 2: Estado da Frota ESP32 (Donut SVG) */}
      <div className="rounded-xl bg-olive/60 p-5 border border-foreground/10 flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="caption text-sage flex items-center gap-1.5">
              <Cpu className="size-3.5 text-lime" /> Frota ESP32
            </span>
            <p className="text-2xl font-extrabold font-mono text-foreground mt-1">
              {onlineCount} / {totalDevices}
            </p>
            <p className="text-[11px] text-sage">Dispositivos online agora</p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="relative size-24 shrink-0 flex items-center justify-center">
            <svg className="size-24 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="10"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#3ab4ff"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute font-mono text-sm font-extrabold text-lime">{onlinePct}%</span>
          </div>

          <div className="space-y-2 text-xs flex-1">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sage">
                <span className="size-2.5 rounded-full bg-lime" /> Online
              </span>
              <span className="font-mono font-bold">{onlineCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sage">
                <span className="size-2.5 rounded-full bg-foreground/20" /> Offline
              </span>
              <span className="font-mono font-bold">{totalDevices - onlineCount}</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-foreground/10">
              <span className="text-sage">Associados</span>
              <span className="font-mono font-bold">
                {dispositivos.filter((d) => d.perfil_id).length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico 3: Nível de Stock por Produto */}
      <div className="rounded-xl bg-olive/60 p-5 border border-foreground/10 flex flex-col justify-between space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="caption text-sage flex items-center gap-1.5">
              <Package className="size-3.5 text-lime" /> Inventário de Stock
            </span>
            <p className="text-2xl font-extrabold font-mono text-foreground mt-1">
              {produtos.reduce((acc, p) => acc + p.stock, 0)} un.
            </p>
            <p className="text-[11px] text-sage">{produtos.length} artigos em catálogo</p>
          </div>
        </div>

        <div className="space-y-2.5 max-h-28 overflow-y-auto pr-1">
          {produtos.length === 0 ? (
            <p className="text-xs text-sage">Sem produtos no catálogo.</p>
          ) : (
            produtos.slice(0, 4).map((p) => {
              const pct = Math.min(100, Math.round((p.stock / maxStock) * 100))
              const low = p.stock <= 3
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium max-w-[160px]">{p.nome}</span>
                    <span className={`font-mono font-bold ${low ? 'text-destructive' : 'text-lime'}`}>
                      {p.stock}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-foreground/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        low ? 'bg-destructive' : 'bg-lime'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
