'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Cpu,
  Mail,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AdminCharts } from './admin-charts'

type AdminTab = 'encomendas' | 'produtos' | 'mensagens' | 'dispositivos' | 'utilizadores'

export interface AdminEncomenda {
  id: string
  estado: string
  total: number
  criado_em: string
  perfil_id: string | null
}

export interface AdminProduto {
  id: string
  nome: string
  categoria?: string | null
  preco: number
  stock: number
  ativo?: boolean
}

export interface AdminMensagem {
  id: string
  nome: string
  email: string
  mensagem: string
  criado_em: string
}

export interface AdminDispositivo {
  id: string
  numero_serie: string
  codigo_emparelhamento?: string | null
  nome?: string | null
  estado?: string | null
  versao_firmware?: string | null
  perfil_id?: string | null
}

export interface AdminPerfil {
  id: string
  nome: string | null
  email?: string | null
  papel: string | null
  criado_em?: string
}

interface AdminPanelProps {
  encomendas: AdminEncomenda[]
  produtos: AdminProduto[]
  mensagens: AdminMensagem[]
  dispositivos: AdminDispositivo[]
  utilizadores: AdminPerfil[]
}

const ESTADOS_ENCOMENDA = ['pendente', 'pago', 'enviado', 'entregue', 'cancelado']

export function AdminPanel({
  encomendas: initialEncomendas,
  produtos: initialProdutos,
  mensagens: initialMensagens,
  dispositivos: initialDispositivos,
  utilizadores: initialUtilizadores,
}: AdminPanelProps) {
  const router = useRouter()
  const [tab, setTab] = useState<AdminTab>('encomendas')
  const [encomendas, setEncomendas] = useState(initialEncomendas)
  const [produtos, setProdutos] = useState(initialProdutos)
  const [mensagens, setMensagens] = useState(initialMensagens)
  const [dispositivos, setDispositivos] = useState(initialDispositivos)
  const [utilizadores, setUtilizadores] = useState(initialUtilizadores)

  const [busyId, setBusyId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  // Novo dispositivo ESP32
  const [novoSerial, setNovoSerial] = useState('')
  const [novoCodigo, setNovoCodigo] = useState('')
  const [creatingDevice, setCreatingDevice] = useState(false)

  function showMsg(type: 'ok' | 'err', text: string) {
    setFeedback({ type, text })
    setTimeout(() => setFeedback(null), 4000)
  }

  async function updateEncomendaEstado(id: string, estado: string) {
    setBusyId(id)
    const supabase = createClient()
    const { error } = await supabase.from('encomenda').update({ estado }).eq('id', id)
    setBusyId(null)

    if (error) {
      showMsg('err', `Erro ao atualizar encomenda: ${error.message}`)
      return
    }
    setEncomendas((prev) => prev.map((e) => (e.id === id ? { ...e, estado } : e)))
    showMsg('ok', `Encomenda atualizada para "${estado}".`)
    router.refresh()
  }

  async function updateProdutoStock(id: string, novoStock: number) {
    if (novoStock < 0) return
    setBusyId(id)
    const supabase = createClient()
    const { error } = await supabase.from('produto').update({ stock: novoStock }).eq('id', id)
    setBusyId(null)

    if (error) {
      showMsg('err', `Erro ao atualizar stock: ${error.message}`)
      return
    }
    setProdutos((prev) => prev.map((p) => (p.id === id ? { ...p, stock: novoStock } : p)))
    showMsg('ok', 'Stock atualizado com sucesso.')
    router.refresh()
  }

  async function deleteMensagem(id: string) {
    setBusyId(id)
    const supabase = createClient()
    const { error } = await supabase.from('mensagem_contacto').delete().eq('id', id)
    setBusyId(null)

    if (error) {
      showMsg('err', `Erro ao eliminar mensagem: ${error.message}`)
      return
    }
    setMensagens((prev) => prev.filter((m) => m.id !== id))
    showMsg('ok', 'Mensagem eliminada.')
  }

  function gerarCodigoAleatorio() {
    const num = Math.floor(1000 + Math.random() * 9000)
    setNovoSerial(`SF-ESP32-${num}`)
    setNovoCodigo(`SMART-${num}`)
  }

  async function criarDispositivo() {
    const serial = novoSerial.trim().toUpperCase()
    const codigo = novoCodigo.trim().toUpperCase()
    if (!serial || !codigo) {
      showMsg('err', 'Preenche o número de série e o código de emparelhamento.')
      return
    }

    setCreatingDevice(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('dispositivo')
      .insert({
        numero_serie: serial,
        codigo_emparelhamento: codigo,
        nome: 'Kit SmartFarm ESP32',
        estado: 'offline',
        versao_firmware: 'v1.0.0',
      })
      .select()
      .single()
    setCreatingDevice(false)

    if (error) {
      showMsg('err', `Erro ao registar dispositivo: ${error.message}`)
      return
    }

    if (data) {
      setDispositivos((prev) => [data as AdminDispositivo, ...prev])
    }
    setNovoSerial('')
    setNovoCodigo('')
    showMsg('ok', `ESP32 ${serial} registado com código ${codigo}.`)
    router.refresh()
  }

  async function togglePapelUtilizador(id: string, papelAtual: string | null) {
    const novoPapel = papelAtual === 'admin' ? 'cliente' : 'admin'
    setBusyId(id)
    const supabase = createClient()
    const { error } = await supabase.from('perfil').update({ papel: novoPapel }).eq('id', id)
    setBusyId(null)

    if (error) {
      showMsg('err', `Erro ao alterar papel: ${error.message}`)
      return
    }
    setUtilizadores((prev) => prev.map((u) => (u.id === id ? { ...u, papel: novoPapel } : u)))
    showMsg('ok', `Utilizador atualizado para "${novoPapel}".`)
    router.refresh()
  }

  const tabs: { id: AdminTab; label: string; count: number; icon: typeof ShoppingBag }[] = [
    { id: 'encomendas', label: 'Encomendas', count: encomendas.length, icon: ShoppingBag },
    { id: 'produtos', label: 'Produtos & Stock', count: produtos.length, icon: Package },
    { id: 'mensagens', label: 'Suporte', count: mensagens.length, icon: Mail },
    { id: 'dispositivos', label: 'Hardware ESP32', count: dispositivos.length, icon: Cpu },
    { id: 'utilizadores', label: 'Utilizadores', count: utilizadores.length, icon: Users },
  ]

  return (
    <section className="glass-olive rounded-2xl p-6 sm:p-8 border border-lime/30 space-y-6">
      {/* Cabeçalho Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-foreground/10 pb-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-lime text-olive">
            <ShieldCheck className="size-6" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
              Painel de Administração
            </h2>
            <p className="text-xs sm:text-sm text-sage">
              Gestão de encomendas, inventário, hardware ESP32, mensagens e utilizadores.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-foreground/15 px-3 text-xs font-bold uppercase text-sage hover:border-lime hover:text-lime transition-colors sm:self-auto"
        >
          <RefreshCw className="size-3.5" />
          Atualizar
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-lime/15 text-lime border-lime/40'
              : 'bg-destructive/15 text-destructive border-destructive/40'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Gráficos de Administração */}
      <AdminCharts encomendas={encomendas} produtos={produtos} dispositivos={dispositivos} />

      {/* Abas */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold uppercase tracking-tight transition-all ${
                active
                  ? 'bg-lime text-olive'
                  : 'bg-olive/60 text-sage border border-foreground/10 hover:border-lime/50 hover:text-foreground'
              }`}
            >
              <Icon className="size-3.5" />
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-olive/20 text-olive' : 'bg-foreground/10 text-foreground'
                }`}
              >
                {t.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: ENCOMENDAS */}
      {tab === 'encomendas' && (
        <div className="space-y-3">
          {encomendas.length === 0 ? (
            <p className="text-sm text-sage py-6 text-center">Nenhuma encomenda registada.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-foreground/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-olive/70 text-xs uppercase text-sage">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground/10">
                  {encomendas.map((enc) => (
                    <tr key={enc.id} className="hover:bg-foreground/5">
                      <td className="px-4 py-3 font-mono text-xs text-sage">{enc.id.slice(0, 8)}…</td>
                      <td className="px-4 py-3 text-xs">
                        {new Date(enc.criado_em).toLocaleString('pt-PT')}
                      </td>
                      <td className="px-4 py-3 font-bold text-lime">
                        {Number(enc.total || 0).toFixed(2)} €
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={enc.estado}
                          disabled={busyId === enc.id}
                          onChange={(e) => updateEncomendaEstado(enc.id, e.target.value)}
                          className="rounded-lg border border-foreground/15 bg-olive px-2.5 py-1.5 text-xs font-bold uppercase text-foreground focus:border-lime focus:outline-none"
                        >
                          {ESTADOS_ENCOMENDA.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUTOS & STOCK */}
      {tab === 'produtos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {produtos.length === 0 ? (
            <p className="text-sm text-sage py-6 text-center col-span-full">Nenhum produto encontrado.</p>
          ) : (
            produtos.map((prod) => (
              <div
                key={prod.id}
                className="rounded-xl bg-olive/60 p-4 border border-foreground/10 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-foreground">{prod.nome}</p>
                  <p className="text-xs text-sage mt-0.5">
                    {prod.categoria || 'Hardware'} • {Number(prod.preco).toFixed(2)} €
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === prod.id || prod.stock <= 0}
                    onClick={() => updateProdutoStock(prod.id, prod.stock - 1)}
                    className="size-8 rounded-lg border border-foreground/15 bg-olive text-sm font-bold hover:border-lime disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-mono font-bold text-lime">{prod.stock}</span>
                  <button
                    type="button"
                    disabled={busyId === prod.id}
                    onClick={() => updateProdutoStock(prod.id, prod.stock + 1)}
                    className="size-8 rounded-lg border border-foreground/15 bg-olive text-sm font-bold hover:border-lime disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: MENSAGENS DE SUPORTE */}
      {tab === 'mensagens' && (
        <div className="space-y-3">
          {mensagens.length === 0 ? (
            <p className="text-sm text-sage py-6 text-center">Nenhuma mensagem de suporte recebida.</p>
          ) : (
            mensagens.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl p-4 border bg-olive/80 border-lime/30 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div>
                    <span className="font-bold text-foreground">{msg.nome}</span>
                    <span className="text-xs text-lime ml-2 font-mono">{msg.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-sage">
                      {new Date(msg.criado_em).toLocaleDateString('pt-PT')}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => deleteMensagem(msg.id)}
                      className="inline-flex items-center rounded-md border border-destructive/30 p-1 text-destructive hover:bg-destructive/15"
                      title="Eliminar mensagem"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-sage whitespace-pre-line">{msg.mensagem}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: DISPOSITIVOS ESP32 */}
      {tab === 'dispositivos' && (
        <div className="space-y-4">
          {/* Formulário rápido para registar novo ESP32 */}
          <div className="rounded-xl bg-olive/60 p-4 border border-foreground/10 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label className="caption block text-sage mb-1">Número de Série</label>
              <input
                type="text"
                placeholder="SF-ESP32-1024"
                value={novoSerial}
                onChange={(e) => setNovoSerial(e.target.value)}
                className="w-full h-10 rounded-lg border border-foreground/15 bg-olive px-3 text-sm font-mono text-foreground focus:border-lime focus:outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="caption block text-sage mb-1">Código de Emparelhamento</label>
              <input
                type="text"
                placeholder="SMART-1024"
                value={novoCodigo}
                onChange={(e) => setNovoCodigo(e.target.value)}
                className="w-full h-10 rounded-lg border border-foreground/15 bg-olive px-3 text-sm font-mono text-foreground focus:border-lime focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={gerarCodigoAleatorio}
              className="h-10 rounded-lg border border-foreground/15 px-3 text-xs font-bold uppercase text-sage hover:border-lime hover:text-lime"
            >
              Gerar
            </button>
            <button
              type="button"
              disabled={creatingDevice}
              onClick={criarDispositivo}
              className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-lime px-4 text-xs font-extrabold uppercase text-olive hover:brightness-110 disabled:opacity-50"
            >
              <Plus className="size-4" />
              Registar ESP32
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-foreground/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-olive/70 text-xs uppercase text-sage">
                <tr>
                  <th className="px-4 py-3">S/N</th>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Firmware</th>
                  <th className="px-4 py-3">Associado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-foreground/10">
                {dispositivos.map((d) => (
                  <tr key={d.id} className="hover:bg-foreground/5">
                    <td className="px-4 py-3 font-mono text-xs font-bold">{d.numero_serie}</td>
                    <td className="px-4 py-3 font-mono text-xs text-lime">
                      {d.codigo_emparelhamento || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[11px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          d.estado === 'online'
                            ? 'bg-lime/20 text-lime'
                            : 'bg-foreground/10 text-sage'
                        }`}
                      >
                        {d.estado || 'offline'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-sage">
                      {d.versao_firmware || 'v1.0.0'}
                    </td>
                    <td className="px-4 py-3 text-xs text-sage">
                      {d.perfil_id ? 'Sim' : 'Disponível'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: UTILIZADORES */}
      {tab === 'utilizadores' && (
        <div className="overflow-x-auto rounded-xl border border-foreground/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-olive/70 text-xs uppercase text-sage">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Papel</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10">
              {utilizadores.map((u) => (
                <tr key={u.id} className="hover:bg-foreground/5">
                  <td className="px-4 py-3 font-semibold">
                    {u.nome || 'Sem nome'}
                    <span className="block font-mono text-[11px] text-sage">{u.id.slice(0, 8)}…</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] uppercase font-bold px-2.5 py-0.5 rounded-full ${
                        u.papel === 'admin'
                          ? 'bg-lime/20 text-lime border border-lime/40'
                          : 'bg-foreground/10 text-sage'
                      }`}
                    >
                      {u.papel || 'cliente'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => togglePapelUtilizador(u.id, u.papel)}
                      className="rounded-lg border border-foreground/15 px-3 py-1 text-xs font-bold uppercase text-sage hover:border-lime hover:text-lime disabled:opacity-40"
                    >
                      {u.papel === 'admin' ? 'Tornar Cliente' : 'Promover a Admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
