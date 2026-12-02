'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Loader2, Lock, Mail, User, UserPlus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BrandWordmark } from '@/components/site/brand'
import { SocialAuth } from '@/components/auth/social-auth'
import { TurnstileWidget } from '@/components/auth/turnstile-widget'

export default function RegistoPage() {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [resetTurnstile, setResetTurnstile] = useState(0)
  const hasTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

  async function handleRegister(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 6) {
      setError('A palavra-passe deve ter pelo menos 6 caracteres.')
      return
    }

    setLoading(true)

    try {
      const verifyRes = await fetch('/api/turnstile/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: turnstileToken, action: 'signup' }),
      })
      const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string }
      if (!verifyRes.ok || !verifyData.ok) {
        setError(verifyData.error || 'Falha na verificação anti-bot.')
        setLoading(false)
        setResetTurnstile((c) => c + 1)
        return
      }

      const supabase = createClient()
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nome: nome.trim(),
            full_name: nome.trim(),
          },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        setLoading(false)
        return
      }

      // Se a sessão já foi criada de imediato (quando email confirm está desligado no Supabase)
      if (data.session) {
        router.push('/dashboard')
        router.refresh()
        return
      }

      // Se exigir confirmação de email
      setSuccess(true)
      setLoading(false)
    } catch (err: unknown) {
      setError('Ocorreu um erro ao tentar criar a conta.')
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-olive text-foreground selection:bg-lime selection:text-olive px-4 py-8">
      {/* Topo com logótipo e link para voltar */}
      <div className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <Link href="/" className="inline-flex items-center gap-2 text-sage hover:text-lime transition-colors">
          <ArrowLeft className="size-4" />
          <span className="caption uppercase tracking-wider">Voltar ao site</span>
        </Link>
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <BrandWordmark />
        </Link>
      </div>

      {/* Cartão de Registo */}
      <div className="w-full max-w-md mx-auto my-auto py-12">
        <div className="glass-olive rounded-2xl p-8 border border-foreground/15 shadow-2xl">
          {success ? (
            <div className="text-center py-6">
              <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-lime/20 text-lime mb-4">
                <CheckCircle2 className="size-8" />
              </span>
              <h2 className="text-2xl font-extrabold uppercase tracking-tight mb-2">Conta Criada!</h2>
              <p className="text-sage mb-6">
                Enviámos um email de confirmação para <strong>{email}</strong>. Verifica a tua caixa de entrada para ativar a conta.
              </p>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-lime px-6 font-extrabold uppercase text-sm tracking-tight text-olive hover:brightness-110 transition-all"
              >
                Ir para o Login
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-lime text-olive">
                  <UserPlus className="size-5" />
                </span>
                <div>
                  <h1 className="text-2xl font-extrabold uppercase tracking-tight">Criar Conta</h1>
                  <p className="caption text-sage">Junta-te à plataforma SmartFarm</p>
                </div>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
                  {error}
                </div>
              )}

              <div className="mb-6">
                <SocialAuth onError={(msg) => setError(msg)} />
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="caption block mb-2 text-sage">Nome Completo</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 size-5 text-sage" />
                    <input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Renato Gonçalves"
                      className="w-full h-12 pl-11 pr-4 rounded-lg border border-foreground/15 bg-olive/50 text-foreground placeholder:text-sage/40 outline-none focus:border-lime transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="caption block mb-2 text-sage">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 size-5 text-sage" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="exemplo@smartfarm.pt"
                      className="w-full h-12 pl-11 pr-4 rounded-lg border border-foreground/15 bg-olive/50 text-foreground placeholder:text-sage/40 outline-none focus:border-lime transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="caption block mb-2 text-sage">Palavra-passe</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 size-5 text-sage" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full h-12 pl-11 pr-4 rounded-lg border border-foreground/15 bg-olive/50 text-foreground placeholder:text-sage/40 outline-none focus:border-lime transition-colors"
                    />
                  </div>
                </div>

                <TurnstileWidget
                  action="signup"
                  onToken={setTurnstileToken}
                  resetSignal={resetTurnstile}
                />

                <button
                  type="submit"
                  disabled={loading || (hasTurnstile && !turnstileToken)}
                  className="w-full h-12 mt-2 flex items-center justify-center gap-2 rounded-lg bg-lime font-extrabold uppercase text-sm tracking-tight text-olive hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      A registar...
                    </>
                  ) : (
                    <>
                      Criar Conta
                      <UserPlus className="size-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-foreground/10 text-center">
                <p className="text-sm text-sage">
                  Já tens uma conta?{' '}
                  <Link href="/login" className="font-bold text-lime hover:underline">
                    Iniciar sessão
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Rodapé simples */}
      <div className="text-center text-xs text-sage/80 max-w-md mx-auto space-y-2">
        <p>
          Ao criar conta concordas com os{' '}
          <Link href="/termos" className="text-lime hover:underline">
            Termos e Condições
          </Link>{' '}
          e a{' '}
          <Link href="/privacidade" className="text-lime hover:underline">
            Política de Privacidade
          </Link>
          .
        </p>
        <p className="text-sage/60">PAP · SmartFarm Preditiva · Supabase Auth & RLS Protegido</p>
      </div>
    </div>
  )
}
