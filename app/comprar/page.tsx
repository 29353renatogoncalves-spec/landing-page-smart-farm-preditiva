'use client'

import { useState, useEffect, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  CreditCard,
  Droplets,
  Gauge,
  HelpCircle,
  Loader2,
  Lock,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Truck,
  User,
  Zap,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BrandWordmark } from '@/components/site/brand'

const KIT_ITEMS = [
  {
    icon: Cpu,
    title: 'ESP32 DevKitC v4 (Dual-Core)',
    desc: 'Microcontrolador principal com Wi-Fi 2.4 GHz, MQTT com TLS e firmware autónomo pré-instalado.',
  },
  {
    icon: Thermometer,
    title: 'Sonda Térmica DS18B20 Inox',
    desc: 'Cabo de 2 metros à prova de água com precisão industrial de ±0,5 °C para imersão permanente.',
  },
  {
    icon: Droplets,
    title: 'Sensor de pH PH-4502C + Elétrodo E-201',
    desc: 'Sonda com conector BNC e circuito analógico de alta sensibilidade para medições contínuas.',
  },
  {
    icon: RotateCcw,
    title: 'Micro Servo Motor SG90 5V',
    desc: 'Mecanismo de abertura angular do doseador para dispensação milimétrica de ração.',
  },
  {
    icon: Gauge,
    title: 'Sensor de Nível Magnético (Boia)',
    desc: 'Interrupção de segurança em caso de quebra de nível de água com corte automático de bombas.',
  },
  {
    icon: Zap,
    title: 'Módulo de 2 Relés com Optoacoplador',
    desc: 'Isolamento galvânico do ESP32 para controlo seguro de cargas de 12V (bombas / ventilação).',
  },
  {
    icon: Package,
    title: 'Fonte 12V / 2A + Conversor DC-DC',
    desc: 'Alimentação estável de alta eficiência com conversor LM2596 (12V para 5V do microcontrolador).',
  },
  {
    icon: Sparkles,
    title: 'Pack de Calibração (pH 4.01 & 6.86)',
    desc: 'Soluções tampão oficiais para a calibração inicial e periódica em 2 pontos da sonda de pH.',
  },
]

export default function ComprarPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [userName, setUserName] = useState('')
  const [authChecked, setAuthChecked] = useState(false)

  // Dados de autenticação inline para convidados
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPassword, setGuestPassword] = useState('')
  const [guestName, setGuestName] = useState('')

  // Morada de envio
  const [linha1, setLinha1] = useState('')
  const [codigoPostal, setCodigoPostal] = useState('')
  const [cidade, setCidade] = useState('')
  const [nif, setNif] = useState('')

  // Estado do formulário
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [orderResult, setOrderResult] = useState<{
    encomenda_id: string
    codigo_emparelhamento: string
    numero_serie: string
    total: number
  } | null>(null)
  const [copied, setCopied] = useState(false)

  // Verificar se o utilizador tem sessão
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user)
        supabase
          .from('perfil')
          .select('nome')
          .eq('id', data.user.id)
          .single()
          .then(({ data: p }) => {
            if (p?.nome) setUserName(p.nome)
          })
      }
      setAuthChecked(true)
    })
  }, [])

  async function handleCheckout(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()

    try {
      let activeUserId = user?.id

      // Se não estiver logado, criar conta / login inline
      if (!activeUserId) {
        if (!guestEmail || !guestPassword || !guestName) {
          setError('Preenche o teu nome, email e palavra-passe para criar a tua conta de cliente.')
          setLoading(false)
          return
        }

        if (guestPassword.length < 6) {
          setError('A palavra-passe deve ter pelo menos 6 caracteres.')
          setLoading(false)
          return
        }

        // Tenta registar
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: guestEmail.trim(),
          password: guestPassword,
          options: {
            data: {
              nome: guestName.trim(),
              full_name: guestName.trim(),
            },
          },
        })

        if (signUpError) {
          // Se já existir, tenta fazer login
          if (signUpError.message.toLowerCase().includes('already registered')) {
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
              email: guestEmail.trim(),
              password: guestPassword,
            })
            if (signInError) {
              setError('Já existe uma conta com este email. Confirma a palavra-passe para prosseguir.')
              setLoading(false)
              return
            }
            activeUserId = signInData.user?.id
            setUser(signInData.user)
          } else {
            setError(signUpError.message)
            setLoading(false)
            return
          }
        } else {
          activeUserId = signUpData.user?.id
          setUser(signUpData.user)
        }
      }

      // Finalizar a encomenda com a RPC
      const emailToSend = user?.email || guestEmail.trim()
      const { data: rpcData, error: rpcError } = await supabase.rpc('encomendar_kit_smartfarm', {
        p_linha1: linha1.trim(),
        p_codigo_postal: codigoPostal.trim(),
        p_cidade: cidade.trim(),
        p_nif: nif.trim() || null,
        p_nome_destinatario: userName || guestName || null,
        p_email: emailToSend || null,
      })

      if (rpcError) {
        setError(rpcError.message || 'Erro ao processar a encomenda do Kit.')
        setLoading(false)
        return
      }

      setOrderResult(rpcData)
    } catch (err: unknown) {
      setError('Ocorreu um erro inesperado ao submeter a encomenda.')
    } finally {
      setLoading(false)
    }
  }

  function copyCode() {
    if (!orderResult?.codigo_emparelhamento) return
    navigator.clipboard.writeText(orderResult.codigo_emparelhamento)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative min-h-screen bg-olive text-foreground selection:bg-lime selection:text-olive px-4 py-8 md:px-8">
      {/* Topo / Barra de Navegação */}
      <div className="max-w-7xl mx-auto flex items-center justify-between pb-8 border-b border-foreground/10">
        <Link href="/" className="inline-flex items-center gap-2 text-sage hover:text-lime transition-colors">
          <ArrowLeft className="size-4" />
          <span className="caption uppercase tracking-wider">Voltar ao site</span>
        </Link>
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <BrandWordmark />
        </Link>
      </div>

      <main className="max-w-7xl mx-auto py-12">
        {orderResult ? (
          /* ====================================================
             ECRÃ DE SUCESSO (ENCOMENDA CONCLUÍDA)
             ==================================================== */
          <div className="max-w-2xl mx-auto glass-olive rounded-3xl p-8 sm:p-12 border border-lime/30 shadow-2xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
            <span className="inline-flex size-20 items-center justify-center rounded-3xl bg-lime/20 text-lime mb-2">
              <CheckCircle2 className="size-12" />
            </span>

            <div className="space-y-2">
              <span className="caption text-lime uppercase tracking-widest font-mono text-xs border border-lime/30 px-3 py-1 rounded-full">
                Encomenda Confirmada
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
                O teu Kit está a caminho!
              </h1>
              <p className="text-sage text-base max-w-lg mx-auto">
                A tua encomenda de <strong>{orderResult.total.toFixed(2)} €</strong> foi registada com sucesso na base de dados.
              </p>
            </div>

            {/* Caixa com o Código de Ativação do ESP32 */}
            <div className="bg-olive/80 rounded-2xl p-6 border-2 border-dashed border-lime/50 text-left space-y-3">
              <div className="flex items-center justify-between">
                <span className="caption text-sage flex items-center gap-2">
                  <Cpu className="size-4 text-lime" />
                  Código de Emparelhamento do ESP32
                </span>
                <span className="font-mono text-xs text-sage/70">{orderResult.numero_serie}</span>
              </div>

              <div className="flex items-center justify-between gap-4 bg-olive p-4 rounded-xl border border-foreground/10">
                <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider text-lime">
                  {orderResult.codigo_emparelhamento}
                </span>
                <button
                  onClick={copyCode}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-lime/20 hover:bg-lime hover:text-olive text-lime text-xs font-bold uppercase transition-all"
                >
                  {copied ? (
                    <>
                      <Check className="size-4" /> Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" /> Copiar
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-sage leading-relaxed">
                ℹ️ Guarda este código. Quando ligares a maquete física, introduz este código no teu{' '}
                <strong>Dashboard</strong> para associar o aquário ao vivo e ver as leituras em tempo real.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Link
                href="/dashboard"
                className="w-full sm:w-1/2 h-13 flex items-center justify-center gap-2 rounded-xl bg-lime text-olive text-sm font-extrabold uppercase tracking-tight hover:brightness-110 transition-all shadow-lg shadow-lime/10"
              >
                Abrir o Dashboard
                <Cpu className="size-4" />
              </Link>
              <Link
                href="/"
                className="w-full sm:w-1/2 h-13 flex items-center justify-center gap-2 rounded-xl border border-foreground/20 text-sage hover:text-foreground text-sm font-bold uppercase transition-all"
              >
                Voltar à Página Inicial
              </Link>
            </div>
          </div>
        ) : (
          /* ====================================================
             ECRÃ PRINCIPAL DE CHECKOUT DO KIT (DUAS COLUNAS)
             ==================================================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* COLUNA ESQUERDA: APRESENTAÇÃO DO KIT E COMPONENTES */}
            <div className="lg:col-span-7 space-y-8">
              <div>
                <span className="caption inline-flex items-center gap-2 text-lime uppercase tracking-widest font-mono text-xs border border-lime/30 px-3 py-1 rounded-full mb-4">
                  <Package className="size-3.5" /> Edição Completa PAP 2026/27
                </span>
                <h1 className="text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none">
                  Kit SmartFarm Preditiva
                </h1>
                <p className="text-xl font-serif text-sage mt-3 leading-relaxed">
                  Tudo o que precisas para transformar qualquer aquário ou cultivo aquapónico num ecossistema autónomo em malha fechada.
                </p>
              </div>

              {/* Preço e Garantia */}
              <div className="glass-olive rounded-2xl p-6 border border-foreground/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-foreground">112,45 €</span>
                    <span className="caption text-sage">IVA incluído</span>
                  </div>
                  <p className="caption text-lime flex items-center gap-1.5 mt-1 font-semibold">
                    <Truck className="size-4" /> Envio Gratuito para todo o país
                  </p>
                </div>
                <div className="text-left sm:text-right border-t sm:border-t-0 sm:border-l border-foreground/10 pt-3 sm:pt-0 sm:pl-6">
                  <span className="caption text-sage block">Disponibilidade</span>
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
                    <span className="size-2 rounded-full bg-lime animate-pulse" />
                    15 Unidades em Stock
                  </span>
                </div>
              </div>

              {/* O que vem na caixa */}
              <div>
                <h2 className="text-lg font-bold uppercase tracking-tight mb-4 flex items-center gap-2">
                  <Package className="size-5 text-lime" /> O que inclui o Kit Completo:
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {KIT_ITEMS.map((item) => {
                    const Icon = item.icon
                    return (
                      <div
                        key={item.title}
                        className="glass-olive rounded-xl p-4 border border-foreground/10 space-y-1"
                      >
                        <div className="flex items-center gap-2 text-lime">
                          <Icon className="size-4" />
                          <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                        </div>
                        <p className="text-xs text-sage leading-relaxed">{item.desc}</p>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Vantagens Técnicas */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 text-xs text-sage">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-5 text-lime shrink-0" />
                  <span>Hardware certificado com isolamento ótico e proteção 12V.</span>
                </div>
                <div className="flex items-center gap-2">
                  <Cpu className="size-5 text-lime shrink-0" />
                  <span>Firmware C++ com modo offline de tolerância a falhas.</span>
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA: FORMULÁRIO DE ENCOMENDA DIRETO */}
            <div className="lg:col-span-5">
              <div className="glass-olive rounded-2xl p-6 sm:p-8 border border-foreground/15 shadow-2xl space-y-6 sticky top-8">
                <div className="border-b border-foreground/10 pb-4">
                  <h2 className="text-2xl font-extrabold uppercase tracking-tight">Finalizar Encomenda</h2>
                  <p className="caption text-sage">Recebe o teu kit e o código de ativação</p>
                </div>

                {error && (
                  <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleCheckout} className="space-y-4">
                  {/* Identificação de Conta */}
                  {user ? (
                    <div className="p-3.5 rounded-xl bg-lime/10 border border-lime/30 flex items-center gap-3">
                      <User className="size-5 text-lime shrink-0" />
                      <div className="text-xs">
                        <p className="font-bold text-foreground">Sessão iniciada como:</p>
                        <p className="text-sage font-mono">{userName ? `${userName} (${user.email})` : user.email}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 p-4 rounded-xl bg-olive/60 border border-foreground/12">
                      <span className="caption text-sage block font-bold">1. Criar Conta de Acesso</span>
                      <div>
                        <label className="caption block mb-1 text-sage text-xs">O teu Nome Completo</label>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Renato Gonçalves"
                          className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                        />
                      </div>
                      <div>
                        <label className="caption block mb-1 text-sage text-xs">Email</label>
                        <input
                          type="email"
                          required
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="renato@escola.pt"
                          className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                        />
                      </div>
                      <div>
                        <label className="caption block mb-1 text-sage text-xs">Criar Palavra-passe</label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={guestPassword}
                          onChange={(e) => setGuestPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                        />
                      </div>
                      <p className="text-[11px] text-sage/70">
                        Já tens conta?{' '}
                        <Link href="/login" className="text-lime font-bold hover:underline">
                          Entra aqui
                        </Link>
                      </p>
                    </div>
                  )}

                  {/* Morada de Envio */}
                  <div className="space-y-3 pt-2">
                    <span className="caption text-sage block font-bold">2. Morada de Entrega</span>

                    <div>
                      <label className="caption block mb-1 text-sage text-xs">Rua e Número</label>
                      <input
                        type="text"
                        required
                        value={linha1}
                        onChange={(e) => setLinha1(e.target.value)}
                        placeholder="Av. da Liberdade, n.º 120, 2.º Dto"
                        className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="caption block mb-1 text-sage text-xs">Código Postal</label>
                        <input
                          type="text"
                          required
                          value={codigoPostal}
                          onChange={(e) => setCodigoPostal(e.target.value)}
                          placeholder="4450-000"
                          className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                        />
                      </div>
                      <div>
                        <label className="caption block mb-1 text-sage text-xs">Cidade</label>
                        <input
                          type="text"
                          required
                          value={cidade}
                          onChange={(e) => setCidade(e.target.value)}
                          placeholder="Matosinhos"
                          className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="caption block mb-1 text-sage text-xs">
                        NIF <span className="text-sage/60 font-normal">(Opcional para fatura)</span>
                      </label>
                      <input
                        type="text"
                        value={nif}
                        onChange={(e) => setNif(e.target.value)}
                        placeholder="123456789"
                        className="w-full h-10 px-3 rounded-lg border border-foreground/15 bg-olive/50 text-foreground text-sm outline-none focus:border-lime"
                      />
                    </div>
                  </div>

                  {/* Resumo do Pagamento */}
                  <div className="border-t border-foreground/10 pt-4 space-y-2">
                    <div className="flex justify-between text-sm text-sage">
                      <span>Subtotal Kit SmartFarm</span>
                      <span className="text-foreground font-semibold">112,45 €</span>
                    </div>
                    <div className="flex justify-between text-sm text-sage">
                      <span>Portes de Envio (Portugal)</span>
                      <span className="text-lime font-bold">Grátis</span>
                    </div>
                    <div className="flex justify-between text-lg font-extrabold text-foreground pt-2 border-t border-foreground/10">
                      <span>Total</span>
                      <span className="text-lime">112,45 €</span>
                    </div>
                  </div>

                  {/* Simulação de Pagamento */}
                  <div className="p-3 rounded-xl bg-olive/70 border border-foreground/10 flex items-center justify-between text-xs text-sage">
                    <span className="flex items-center gap-2">
                      <CreditCard className="size-4 text-lime" />
                      Modo Simulação (PAP)
                    </span>
                    <span className="font-mono text-[11px] text-lime">MB Way / Stripe Test</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !authChecked}
                    className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-lime font-extrabold uppercase text-sm tracking-tight text-olive hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 shadow-lg shadow-lime/20"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        A processar encomenda...
                      </>
                    ) : (
                      <>
                        Confirmar Encomenda · 112,45 €
                        <Check className="size-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
