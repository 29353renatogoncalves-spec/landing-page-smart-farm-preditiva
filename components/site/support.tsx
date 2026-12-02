'use client'

import { useState, type FormEvent } from 'react'
import { Check, ChevronDown, LifeBuoy, Loader2, Mail, MessageSquare, Send } from 'lucide-react'
import { Reveal } from './reveal'
import { SectionHeading } from './section-heading'
import { createClient } from '@/lib/supabase/client'
import { TurnstileWidget } from '@/components/auth/turnstile-widget'

const faqs = [
  {
    q: 'O alimentador não liberta ração',
    a: 'Confirma que o servo está ligado ao pino PWM indicado e que o ESP32 tem alimentação estável. No firmware, a dose só é libertada se a temperatura estiver dentro da gama definida — fora dela o sistema reduz ou suspende a alimentação de propósito.',
  },
  {
    q: 'O pH aparece instável ou irreal',
    a: 'A sonda precisa de calibração em soluções tampão (pH 4 e pH 7). Garante que o recetor analógico está seco, o cabo não está molhado na junta e que a sonda permanece submersa. Após calibração, deixa a leitura estabilizar alguns minutos.',
  },
  {
    q: 'A temperatura não chega ao ESP32',
    a: 'O DS18B20 usa o protocolo 1-Wire: verifica o resistor pull-up de 4,7 kΩ entre DATA e 3,3 V, a polaridade da sonda e se o pino no código coincide com a fiação. A capa à prova de água deve ficar intacta para evitar curto-circuito no tanque.',
  },
  {
    q: 'A câmara não mostra o stream',
    a: 'A ESP32-CAM precisa de Wi-Fi com credenciais corretas e de alimentação suficiente (idealmente 5 V estável). Abre o IP mostrado no Serial Monitor e confirma que o telemóvel ou o computador está na mesma rede.',
  },
  {
    q: 'O sistema funciona sem Internet?',
    a: 'Sim. A malha fechada corre localmente no ESP32: sensores, decisão e atuação não dependem da nuvem. A ligação à rede serve para visualização e alertas; se cair, a proteção do tanque continua ativa.',
  },
  {
    q: 'Como peço ajuda sobre o protótipo?',
    a: 'Usa o formulário desta página com o sintoma, o componente envolvido (ESP32, pH, DS18B20, servo ou câmara) e, se possível, o que o Serial Monitor mostrou. Respostas típicas em 24–48 horas úteis no contexto da PAP.',
  },
]

// Destino dos pedidos. Altera para o teu email real.
const SUPPORT_EMAIL = 'renato.goncalves.181818@gmail.com'

const topicLabels: Record<string, string> = {
  alimentador: 'Alimentador / servo',
  ph: 'Sensor de pH',
  temperatura: 'Temperatura DS18B20',
  camera: 'ESP32-CAM',
  firmware: 'Firmware / ESP32',
  outro: 'Outro',
}

const channels = [
  { icon: Mail, label: 'Email', value: SUPPORT_EMAIL },
  { icon: MessageSquare, label: 'Contexto', value: 'PAP · SmartFarm Preditiva' },
  { icon: LifeBuoy, label: 'Resposta', value: '24–48 h úteis' },
]

function buildMailto({
  name,
  email,
  topic,
  message,
}: {
  name: string
  email: string
  topic: string
  message: string
}) {
  const topicLabel = topicLabels[topic] ?? topic
  const subject = `SmartFarm · ${topicLabel}`
  const body = `Nome: ${name}\nEmail: ${email}\nAssunto: ${topicLabel}\n\n${message}`
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function Support() {
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [resetTurnstile, setResetTurnstile] = useState(0)
  const hasTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const name = String(data.get('nome') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const topic = String(data.get('assunto') ?? '').trim()
    const message = String(data.get('mensagem') ?? '').trim()

    if (!name || !email || !topic || !message) {
      setError('Preenche todos os campos para enviar o pedido.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Indica um email válido.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const verifyRes = await fetch('/api/turnstile/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: turnstileToken, action: 'contact' }),
      })
      const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string }
      if (!verifyRes.ok || !verifyData.ok) {
        setError(verifyData.error || 'Falha na verificação anti-bot.')
        setLoading(false)
        setResetTurnstile((c) => c + 1)
        return
      }

      const supabase = createClient()
      const topicLabel = topicLabels[topic] ?? topic
      const mensagemFormatada = `[Assunto: ${topicLabel}]\n${message}`

      const { error: dbError } = await supabase
        .from('mensagem_contacto')
        .insert({
          nome: name,
          email: email,
          mensagem: mensagemFormatada,
        })

      if (dbError) {
        throw dbError
      }

      setSent(true)
    } catch (err: unknown) {
      // Fallback para mailto se a rede ou a base de dados falhar
      const href = buildMailto({ name, email, topic, message })
      window.location.href = href
      setSent(true)
    } finally {
      setLoading(false)
      setResetTurnstile((c) => c + 1)
    }
  }

  return (
    <section id="suporte" aria-labelledby="suporte-title" className="topo-dark relative px-4 py-32 md:px-5 md:py-48">
      <SectionHeading
        id="suporte-title"
        index="05"
        eyebrow="Suporte"
        lines={[{ text: 'Ajuda para' }, { text: 'manter o tanque', serif: true }, { text: 'em equilíbrio' }]}
        description="Perguntas frequentes sobre o protótipo e um canal direto para reportar falhas de sensores, alimentação ou firmware."
      />

      <div className="mt-20 grid gap-10 md:mt-28 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <Reveal>
            <p className="caption mb-6 text-sage">Perguntas frequentes</p>
          </Reveal>
          <ul className="flex flex-col">
            {faqs.map((item, i) => (
              <Reveal as="li" key={item.q} delay={i * 60}>
                <details className="group border-t border-foreground/12 py-5 last:border-b">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 [&::-webkit-details-marker]:hidden">
                    <span className="flex gap-4">
                      <span className="caption mt-1 shrink-0 text-lime">{String(i + 1).padStart(2, '0')}</span>
                      <span className="text-lg font-extrabold uppercase leading-snug tracking-tight">{item.q}</span>
                    </span>
                    <ChevronDown
                      className="mt-1 size-5 shrink-0 text-lime transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-4 max-w-2xl pl-10 leading-relaxed text-sage">{item.a}</p>
                </details>
              </Reveal>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <Reveal delay={120}>
            <p className="caption mb-6 text-sage">Pedido de suporte</p>
          </Reveal>
          <Reveal delay={180}>
            <div className="glass-olive rounded-xl p-6 md:p-8">
              {sent ? (
                <div className="flex min-h-[22rem] flex-col items-start justify-center">
                  <span className="flex size-12 items-center justify-center rounded-lg bg-lime text-olive">
                    <Check className="size-6" aria-hidden="true" />
                  </span>
                  <p className="mt-6 text-3xl font-extrabold uppercase leading-none tracking-tighter">Mensagem Enviada</p>
                  <p className="mt-4 font-serif text-xl leading-tight text-sage">
                    O teu pedido foi registado diretamente na base de dados da SmartFarm. Responderemos com a maior brevidade possível.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-lime px-4 text-sm font-extrabold uppercase tracking-tight text-olive"
                  >
                    Enviar outra mensagem
                  </button>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="caption text-sage">Nome</span>
                    <input
                      name="nome"
                      type="text"
                      autoComplete="name"
                      className="h-12 rounded-lg border border-foreground/15 bg-olive/50 px-4 text-foreground outline-none transition-colors placeholder:text-sage/50 focus:border-lime"
                      placeholder="O teu nome"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="caption text-sage">Email</span>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      className="h-12 rounded-lg border border-foreground/15 bg-olive/50 px-4 text-foreground outline-none transition-colors placeholder:text-sage/50 focus:border-lime"
                      placeholder="nome@escola.pt"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="caption text-sage">Assunto</span>
                    <select
                      name="assunto"
                      defaultValue=""
                      className="h-12 rounded-lg border border-foreground/15 bg-olive/50 px-4 text-foreground outline-none transition-colors focus:border-lime"
                    >
                      <option value="" disabled>
                        Escolhe o tema
                      </option>
                      <option value="alimentador">Alimentador / servo</option>
                      <option value="ph">Sensor de pH</option>
                      <option value="temperatura">Temperatura DS18B20</option>
                      <option value="camera">ESP32-CAM</option>
                      <option value="firmware">Firmware / ESP32</option>
                      <option value="outro">Outro</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="caption text-sage">Mensagem</span>
                    <textarea
                      name="mensagem"
                      rows={5}
                      className="resize-y rounded-lg border border-foreground/15 bg-olive/50 px-4 py-3 text-foreground outline-none transition-colors placeholder:text-sage/50 focus:border-lime"
                      placeholder="Descreve o sintoma, o componente e o que já tentaste."
                    />
                  </label>
                  {error ? (
                    <p role="alert" className="text-sm font-bold text-destructive">
                      {error}
                    </p>
                  ) : null}
                  <TurnstileWidget
                    action="contact"
                    onToken={setTurnstileToken}
                    resetSignal={resetTurnstile}
                  />
                  <button
                    type="submit"
                    disabled={loading || (hasTurnstile && !turnstileToken)}
                    className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-lime px-4 text-sm font-extrabold uppercase tracking-tight text-olive transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        A enviar...
                      </>
                    ) : (
                      <>
                        Enviar pedido
                        <Send className="size-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </Reveal>

          <ul className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {channels.map(({ icon: Icon, label, value }, i) => (
              <Reveal as="li" key={label} delay={220 + i * 80}>
                <div className="flex items-center gap-4 rounded-xl border border-foreground/12 px-4 py-4">
                  <Icon className="size-5 shrink-0 text-lime" aria-hidden="true" />
                  <div>
                    <p className="caption text-sage">{label}</p>
                    <p className={`font-bold tracking-tight ${value.includes('@') ? 'break-all normal-case' : 'uppercase'}`}>
                      {value}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
