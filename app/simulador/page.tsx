'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Cpu,
  Flame,
  Gauge,
  LayoutDashboard,
  Play,
  RotateCcw,
  Square,
  Waves,
} from 'lucide-react'
import { BrandWordmark } from '@/components/site/brand'
import { createClient } from '@/lib/supabase/client'
import { SimulatorDashboard, type SimPoint } from '@/components/simulador/simulator-dashboard'

export default function SimuladorPage() {
  const [isRunning, setIsRunning] = useState(true)
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [deviceSerial, setDeviceSerial] = useState('SF-ESP32-DEMO-2026')

  // Sensores simulados
  const [temperatura, setTemperatura] = useState(25.4)
  const [ph, setPh] = useState(7.2)
  const [nivelOk, setNivelOk] = useState(true)
  const [autoFluctuate, setAutoFluctuate] = useState(true)

  // Estado da animação visual (servo e queda de ração)
  const CAPACIDADE_RACAO = 250
  const [isFeeding, setIsFeeding] = useState(false)
  const [servoAngle, setServoAngle] = useState(0)
  const [feedCount, setFeedCount] = useState(0)
  const [racaoGramas, setRacaoGramas] = useState(210)

  // Histórico de telemetria para gráficos e dashboard do simulador
  const [history, setHistory] = useState<SimPoint[]>(() => [
    {
      id: 'init-1',
      time: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      temperatura: 25.4,
      ph: 7.2,
      nivelOk: true,
      dose: 100,
      estado: 'normal',
      fed: false,
    },
  ])

  function pushPoint(point: Omit<SimPoint, 'id' | 'time'>) {
    const now = new Date().toLocaleTimeString('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    setHistory((prev) => [
      ...prev.slice(-19),
      { ...point, id: `${Date.now()}-${Math.random()}`, time: now },
    ])
  }

  // Obter dispositivo da base de dados ao carregar
  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('dispositivo')
      .select('id, numero_serie')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDeviceId(data.id)
          setDeviceSerial(data.numero_serie)
        }
      })
  }, [])

  // Cálculo do algoritmo preditivo (Secção 4.4 do relatório)
  function calcularDose(temp: number, valorPh: number, nivel: boolean) {
    if (!nivel) {
      return {
        dose: 0,
        motivo: 'Nível crítico de água detetado. Bomba de recirculação e alimentação cortadas por segurança.',
        estado: 'critico' as const,
        cor: 'text-destructive',
      }
    }

    let fatorTemp = 100
    if (temp >= 24 && temp <= 28) {
      fatorTemp = 100
    } else if ((temp >= 22 && temp < 24) || (temp > 28 && temp <= 30)) {
      fatorTemp = 75
    } else if ((temp >= 18 && temp < 22) || (temp > 30 && temp <= 32)) {
      fatorTemp = 50
    } else {
      fatorTemp = 0
    }

    let fatorFinal = fatorTemp
    if (valorPh < 6.0 || valorPh > 8.5) {
      return {
        dose: 0,
        motivo: 'pH fora do intervalo de sobrevivência (< 6.0 ou > 8.5). Risco de amoníaco / acidose. Alimentação suspensa.',
        estado: 'critico' as const,
        cor: 'text-destructive',
      }
    } else if (valorPh < 6.5 || valorPh > 7.5) {
      fatorFinal = Math.max(0, fatorFinal - 25)
    }

    if (fatorFinal === 0) {
      return {
        dose: 0,
        motivo: 'Temperatura letal (< 18 °C ou > 32 °C). Peixes ectotérmicos com metabolismo em paragem.',
        estado: 'critico' as const,
        cor: 'text-destructive',
      }
    }
    if (fatorFinal <= 50) {
      return {
        dose: fatorFinal,
        motivo: 'Metabolismo desacelerado devido a stress térmico/pH. Dose reduzida a 50% para não decompor ração.',
        estado: 'alerta' as const,
        cor: 'text-yellow-400',
      }
    }
    if (fatorFinal === 75) {
      return {
        dose: 75,
        motivo: 'Ligeira oscilação fora da gama ótima. Dose ajustada para 75% para prevenir sobras no fundo.',
        estado: 'alerta' as const,
        cor: 'text-yellow-400',
      }
    }
    return {
      dose: 100,
      motivo: 'Condições térmicas e químicas ótimas. Metabolismo normal com dispensação de dose completa (100%).',
      estado: 'normal' as const,
      cor: 'text-lime',
    }
  }

  const predicao = calcularDose(temperatura, ph, nivelOk)

  // Disparar uma dose manual
  function triggerFeeding(percentagem: number) {
    if (percentagem === 0 || racaoGramas <= 0) return
    const gasto = Number((5 * (percentagem / 100)).toFixed(1))
    setIsFeeding(true)
    setServoAngle(90)
    setFeedCount((c) => c + 1)
    setRacaoGramas((prev) => Math.max(0, Number((prev - gasto).toFixed(1))))
    setTimeout(() => {
      setServoAngle(0)
      setIsFeeding(false)
    }, 1800)
  }

  // Loop de transmissão automática
  useEffect(() => {
    if (!isRunning) return

    const timer = setInterval(async () => {
      let novaTemp = temperatura
      let novoPh = ph

      if (autoFluctuate) {
        novaTemp = Number((temperatura + (Math.random() * 0.4 - 0.2)).toFixed(1))
        novoPh = Number((ph + (Math.random() * 0.1 - 0.05)).toFixed(2))
        setTemperatura(novaTemp)
        setPh(novoPh)
      }

      const res = calcularDose(novaTemp, novoPh, nivelOk)
      const vaiAlimentar = res.dose > 0 && Math.random() > 0.7

      if (vaiAlimentar) {
        triggerFeeding(res.dose)
      }

      pushPoint({
        temperatura: novaTemp,
        ph: novoPh,
        nivelOk,
        dose: res.dose,
        estado: res.estado,
        fed: vaiAlimentar,
      })

      // Gravar na base de dados Supabase
      if (deviceId) {
        const supabase = createClient()
        await supabase.from('leitura').insert({
          dispositivo_id: deviceId,
          temperatura: novaTemp,
          ph: novoPh,
          nivel: nivelOk,
          instante: new Date().toISOString(),
        })

        // Se o ciclo decidir alimentar periodicamente
        if (vaiAlimentar) {
          await supabase.from('evento_alimentacao').insert({
            dispositivo_id: deviceId,
            dose_base: 1.0,
            fator_aplicado: res.dose,
            dose_aplicada: Number((1.0 * (res.dose / 100)).toFixed(2)),
            motivo: res.dose === 100 ? 'normal' : 'reduzida',
          })
        }

        // Alerta na base de dados
        if (res.estado === 'critico') {
          const { data: aq } = await supabase
            .from('aquario')
            .select('id')
            .eq('dispositivo_id', deviceId)
            .maybeSingle()
          if (aq) {
            await supabase.from('alerta').insert({
              aquario_id: aq.id,
              severidade: 'critico',
              tipo: novaTemp < 18 || novaTemp > 32 ? 'Temperatura' : 'pH',
              mensagem: res.motivo,
            })
          }
        }
      }
    }, 4000)

    return () => clearInterval(timer)
  }, [isRunning, temperatura, ph, nivelOk, autoFluctuate, deviceId])

  return (
    <div className="min-h-screen bg-olive text-foreground selection:bg-lime selection:text-olive">
      {/* Barra de Navegação Superior */}
      <header className="border-b border-foreground/10 bg-olive-2/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sage hover:text-lime transition-colors text-sm font-bold uppercase tracking-wider"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Voltar ao site</span>
            </Link>
            <div className="h-5 w-px bg-foreground/15 hidden sm:block" />
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <BrandWordmark />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="caption px-3 py-1 rounded-full text-xs font-bold uppercase bg-lime/20 text-lime border border-lime/40 flex items-center gap-2">
              <span className="animate-pulse size-2 rounded-full bg-lime" />
              Simulador Ativo
            </span>
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-lime px-3.5 text-xs font-extrabold uppercase tracking-tight text-olive hover:brightness-110 transition-all"
            >
              <LayoutDashboard className="size-3.5" />
              <span className="hidden sm:inline">Ver no Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Título e Explicação */}
        <div className="glass-olive rounded-3xl p-6 sm:p-8 border border-foreground/12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="caption text-lime uppercase tracking-widest font-mono text-xs border border-lime/30 px-3 py-0.5 rounded-full">
                Ambiente de Demonstração Interativo
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
              Simulador do Ecossistema Aquático
            </h1>
            <p className="text-sage text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
              Vê o ESP32 a recolher telemetria em malha fechada, a reagir às oscilações da água e a calcular autonomamente a ração ideal segundo as regras biológicas do projeto.
            </p>
          </div>

          {/* Botão Ligar/Desligar Simulação */}
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`h-12 px-6 rounded-xl font-extrabold uppercase text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2.5 transition-all shrink-0 ${
              isRunning
                ? 'bg-destructive/20 text-destructive border border-destructive/40 hover:bg-destructive/30'
                : 'bg-lime text-olive hover:brightness-110 shadow-lg shadow-lime/20'
            }`}
          >
            {isRunning ? (
              <>
                <Square className="size-4 fill-current" /> Pausar Simulação
              </>
            ) : (
              <>
                <Play className="size-4 fill-current" /> Iniciar Transmissão
              </>
            )}
          </button>
        </div>

        {/* ==========================================================
            A GRANDE IMAGEM DO TANQUE COM A SIMULAÇÃO VISUAL DINÂMICA
           ========================================================== */}
        <div className="glass-olive rounded-3xl p-6 sm:p-8 border border-foreground/15 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-foreground/10 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-lime text-olive">
                <Waves className="size-5" />
              </span>
              <div>
                <h2 className="text-xl font-bold uppercase tracking-tight">Representação Visual do Tanque</h2>
                <p className="caption text-sage text-xs">Sensores e atuadores posicionados no ecossistema</p>
              </div>
            </div>
            <span className="caption font-mono text-xs text-sage">
              ESP32: {isRunning ? 'Transmissão Wi-Fi Ativa' : 'Pausado'}
            </span>
          </div>

          {/* O Tanque com os Efeitos Visuais Dinâmicos */}
          <div className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-2xl overflow-hidden border border-foreground/20 bg-[#061220]">
            {/* Foto Real do Tanque de Fundo */}
            <Image
              src="/images/hero-tank.png"
              alt="Aquário Inteligente SmartFarm"
              fill
              priority
              className="object-cover opacity-60 mix-blend-luminosity"
            />

            {/* Camada Dinâmica da Água (muda de cor e altura conforme a simulação) */}
            <div
              className={`absolute inset-x-0 bottom-0 transition-all duration-700 pointer-events-none ${
                nivelOk ? 'h-[75%]' : 'h-[38%]'
              }`}
              style={{
                background:
                  temperatura > 28
                    ? 'linear-gradient(to top, rgba(234, 88, 12, 0.4), rgba(249, 115, 22, 0.15))'
                    : temperatura < 22
                    ? 'linear-gradient(to top, rgba(14, 165, 233, 0.45), rgba(56, 189, 248, 0.15))'
                    : 'linear-gradient(to top, rgba(58, 180, 255, 0.35), rgba(58, 180, 255, 0.1))',
              }}
            >
              {/* Linha da superfície com ondulação */}
              <div className="absolute top-0 inset-x-0 h-1 bg-lime/60 shadow-[0_0_15px_#3ab4ff]" />

              {/* Se o nível estiver baixo, mostrar aviso dentro da água */}
              {!nivelOk && (
                <div className="absolute top-4 inset-x-0 text-center">
                  <span className="caption px-3 py-1 rounded-full bg-destructive/80 text-white font-bold text-xs uppercase animate-bounce">
                    ⚠ Nível da Água Crítico (Boia Ativada)
                  </span>
                </div>
              )}
            </div>

            {/* Animação de Ração a Cair (quando o servo alimenta) */}
            {isFeeding && (
              <div className="absolute top-[28%] left-[45%] z-30 pointer-events-none flex flex-col items-center">
                <div className="flex gap-2 animate-bounce">
                  <span className="size-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                  <span className="size-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
                  <span className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#f59e0b]" />
                </div>
                <span className="caption mt-2 px-2.5 py-0.5 rounded-full bg-amber-500 text-olive text-[11px] font-extrabold uppercase shadow-lg">
                  Ração Dispensada ({predicao.dose}%)
                </span>
              </div>
            )}

            {/* MARCADOR 1: Módulo ESP32 (Topo / Caixa Seca) */}
            <div className="absolute top-4 left-6 z-20 glass-olive p-2.5 rounded-xl border border-lime/40 text-xs shadow-xl flex items-center gap-2">
              <span className="relative flex size-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime opacity-75" />
                <span className="relative inline-flex rounded-full size-2.5 bg-lime" />
              </span>
              <div>
                <p className="font-bold text-foreground">ESP32 DevKitC</p>
                <p className="caption text-[10px] text-sage">MQTT QoS 1 • CPU 240 MHz</p>
              </div>
            </div>

            {/* MARCADOR 2: Servo Motor Alimentador (Ao centro, sobre a água) */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 glass-olive p-2.5 rounded-xl border border-foreground/20 text-xs shadow-xl flex items-center gap-2.5 min-w-[195px]">
              <div
                className={`size-7 rounded-lg border flex items-center justify-center transition-all duration-300 shrink-0 ${
                  servoAngle > 0
                    ? 'bg-lime text-olive border-lime rotate-90 scale-110'
                    : 'bg-olive border-foreground/20 text-sage'
                }`}
              >
                <RotateCcw className="size-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-foreground truncate">Alimentador SG90</p>
                  <span className="font-mono text-[10px] text-lime">{servoAngle}°</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-sage mt-0.5">
                  <span>Ração no servo:</span>
                  <span
                    className={`font-mono font-bold ${
                      racaoGramas <= 50 ? 'text-destructive' : 'text-foreground'
                    }`}
                  >
                    {Math.round((racaoGramas / CAPACIDADE_RACAO) * 100)}% ({racaoGramas.toFixed(0)}g)
                  </span>
                </div>
                <div className="mt-1 h-1 w-full rounded-full bg-foreground/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      racaoGramas <= 50 ? 'bg-destructive' : 'bg-lime'
                    }`}
                    style={{ width: `${Math.round((racaoGramas / CAPACIDADE_RACAO) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* MARCADOR 3: Sonda Térmica DS18B20 (Imersa à direita) */}
            <div className="absolute bottom-6 right-6 z-20 glass-olive p-3 rounded-xl border border-foreground/20 text-xs shadow-xl space-y-1">
              <div className="flex items-center gap-1.5 text-lime">
                <Flame className="size-4" />
                <span className="font-bold">DS18B20 Inox</span>
              </div>
              <p className="font-mono text-xl font-extrabold text-foreground">{temperatura.toFixed(1)} °C</p>
              <p className="caption text-[10px] text-sage">1-Wire • Pino GPIO 4</p>
            </div>

            {/* MARCADOR 4: Sonda de pH PH-4502C (Imersa à esquerda) */}
            <div className="absolute bottom-6 left-6 z-20 glass-olive p-3 rounded-xl border border-foreground/20 text-xs shadow-xl space-y-1">
              <div className="flex items-center gap-1.5 text-lime">
                <Activity className="size-4" />
                <span className="font-bold">Sensor de pH</span>
              </div>
              <p className="font-mono text-xl font-extrabold text-foreground">{ph.toFixed(2)}</p>
              <p className="caption text-[10px] text-sage">BNC • Pino GPIO 34 (ADC1)</p>
            </div>
          </div>
        </div>

        {/* ==========================================================
            PAINEL DE CONTROLOS INTERATIVOS DOS SENSORES
           ========================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Controlo de Temperatura */}
          <div className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-4">
            <div className="flex items-center justify-between">
              <span className="caption text-sage flex items-center gap-2">
                <Flame className="size-4 text-lime" /> Temperatura da Água
              </span>
              <span className="text-2xl font-extrabold font-mono text-lime">
                {temperatura.toFixed(1)} °C
              </span>
            </div>

            <input
              type="range"
              min="14"
              max="36"
              step="0.2"
              value={temperatura}
              onChange={(e) => setTemperatura(parseFloat(e.target.value))}
              className="w-full accent-[#3ab4ff] cursor-pointer"
            />

            <div className="flex justify-between text-xs text-sage font-mono">
              <span>14 °C (Frio)</span>
              <span className="text-lime font-bold">24–28 °C (Ideal)</span>
              <span>36 °C (Calor)</span>
            </div>

            <p className="text-xs text-sage leading-relaxed pt-1 border-t border-foreground/10">
              Arrasta para simular água fria ou quente e observa a redução da dose calculada.
            </p>
          </div>

          {/* Controlo de pH */}
          <div className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-4">
            <div className="flex items-center justify-between">
              <span className="caption text-sage flex items-center gap-2">
                <Activity className="size-4 text-lime" /> Sensor de pH
              </span>
              <span className="text-2xl font-extrabold font-mono text-lime">
                {ph.toFixed(2)}
              </span>
            </div>

            <input
              type="range"
              min="5.0"
              max="9.5"
              step="0.05"
              value={ph}
              onChange={(e) => setPh(parseFloat(e.target.value))}
              className="w-full accent-[#3ab4ff] cursor-pointer"
            />

            <div className="flex justify-between text-xs text-sage font-mono">
              <span>5.0 (Ácido)</span>
              <span className="text-lime font-bold">6.5–7.5 (Neutro)</span>
              <span>9.5 (Alcalino)</span>
            </div>

            <p className="text-xs text-sage leading-relaxed pt-1 border-t border-foreground/10">
              Varia o pH para acionar reduções de 25% ou suspensão total fora dos limites seguros.
            </p>
          </div>

          {/* Boia de Nível e Ação Manual */}
          <div className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="caption text-sage flex items-center gap-2">
                  <Gauge className="size-4 text-lime" /> Nível de Água (Boia)
                </span>
                <button
                  type="button"
                  onClick={() => setNivelOk(!nivelOk)}
                  className={`caption px-3 py-1 rounded-full text-xs font-bold transition-all ${
                    nivelOk
                      ? 'bg-lime/20 text-lime border border-lime/40'
                      : 'bg-destructive/20 text-destructive border border-destructive/40'
                  }`}
                >
                  {nivelOk ? '✓ Nível OK' : '⚠ Nível Baixo'}
                </button>
              </div>

              <div className="flex items-center justify-between py-2 border-t border-foreground/10">
                <span className="caption text-sage text-xs">Flutuação Natural</span>
                <button
                  type="button"
                  onClick={() => setAutoFluctuate(!autoFluctuate)}
                  className={`caption px-2.5 py-0.5 rounded text-xs font-mono font-bold ${
                    autoFluctuate ? 'text-lime bg-lime/10' : 'text-sage bg-white/5'
                  }`}
                >
                  {autoFluctuate ? 'Ligada' : 'Manual'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const doseAtivar = predicao.dose || 50
                triggerFeeding(doseAtivar)
                pushPoint({
                  temperatura,
                  ph,
                  nivelOk,
                  dose: doseAtivar,
                  estado: predicao.estado,
                  fed: true,
                })
              }}
              disabled={isFeeding}
              className="w-full h-11 rounded-xl bg-lime font-extrabold uppercase text-xs tracking-wider text-olive hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RotateCcw className={`size-4 ${isFeeding ? 'animate-spin' : ''}`} />
              Testar Alimentação Manual
            </button>
          </div>
        </div>

        {/* ==========================================================
            DECISÃO DO ALGORITMO PREDITIVO (MALHA FECHADA)
           ========================================================== */}
        <div
          className={`p-6 rounded-3xl border transition-all ${
            predicao.estado === 'critico'
              ? 'bg-destructive/15 border-destructive/50 text-destructive'
              : predicao.estado === 'alerta'
              ? 'bg-yellow-500/15 border-yellow-500/40 text-yellow-300'
              : 'bg-lime/15 border-lime/40 text-lime'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="p-3 rounded-2xl bg-white/10 shrink-0">
                {predicao.estado === 'critico' ? (
                  <AlertTriangle className="size-6 text-destructive" />
                ) : (
                  <CheckCircle className="size-6 text-lime" />
                )}
              </span>
              <div>
                <p className="text-xl font-extrabold uppercase tracking-tight text-foreground">
                  Algoritmo Preditivo: Dose de Ração = {predicao.dose}%
                </p>
                <p className="text-sm text-sage mt-1 max-w-2xl leading-relaxed">{predicao.motivo}</p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="caption font-mono uppercase text-xs px-4 py-1.5 rounded-full border border-current">
                {predicao.estado === 'critico'
                  ? 'EMERGÊNCIA (CORTE)'
                  : predicao.estado === 'alerta'
                  ? 'DOSE REDUZIDA'
                  : 'CONDIÇÃO NORMAL'}
              </span>
            </div>
          </div>
        </div>

        {/* ==========================================================
            DASHBOARD E GRÁFICOS DA SIMULAÇÃO EM TEMPO REAL
           ========================================================== */}
        <SimulatorDashboard
          history={history}
          temperatura={temperatura}
          ph={ph}
          nivelOk={nivelOk}
          dose={predicao.dose}
          estado={predicao.estado}
          feedCount={feedCount}
          racaoGramas={racaoGramas}
          capacidadeRacao={CAPACIDADE_RACAO}
          deviceSerial={deviceSerial}
          dbConnected={Boolean(deviceId)}
          onRefillFood={() => setRacaoGramas(CAPACIDADE_RACAO)}
          onClearHistory={() =>
            setHistory([
              {
                id: `reset-${Date.now()}`,
                time: new Date().toLocaleTimeString('pt-PT', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }),
                temperatura,
                ph,
                nivelOk,
                dose: predicao.dose,
                estado: predicao.estado,
                fed: false,
              },
            ])
          }
        />
      </main>
    </div>
  )
}
