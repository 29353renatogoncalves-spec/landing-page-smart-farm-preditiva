'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Cpu, Loader2, PlusCircle, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function DevicePairingModal() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [nomeAquario, setNomeAquario] = useState('Aquário Principal')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const supabase = createClient()
      const { data, error: rpcError } = await supabase.rpc('emparelhar_dispositivo', {
        p_codigo: codigo.trim().toUpperCase(),
        p_nome_aquario: nomeAquario.trim() || 'Meu Aquário',
      })

      if (rpcError) {
        setError(rpcError.message || 'Código de emparelhamento inválido.')
        setLoading(false)
        return
      }

      setSuccess(true)
      setTimeout(() => {
        setOpen(false)
        setSuccess(false)
        setCodigo('')
        router.refresh()
      }, 1500)
    } catch (err: unknown) {
      setError('Erro ao emparelhar dispositivo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-lime px-4 text-sm font-extrabold uppercase tracking-tight text-olive hover:brightness-110 transition-transform active:scale-95"
      >
        <PlusCircle className="size-4" />
        Emparelhar ESP32
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-olive relative w-full max-w-md rounded-2xl p-6 sm:p-8 border border-foreground/20 shadow-2xl">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-5 right-5 text-sage hover:text-foreground"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-lime text-olive">
                <Cpu className="size-5" />
              </span>
              <div>
                <h3 className="text-xl font-bold uppercase tracking-tight">Novo Dispositivo</h3>
                <p className="caption text-sage text-xs">Introduz o código do teu kit</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
                {error}
              </div>
            )}

            {success ? (
              <div className="py-6 text-center text-lime font-bold">
                ✓ Dispositivo emparelhado com sucesso!
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="caption block mb-1 text-sage">Código de Emparelhamento</label>
                  <input
                    type="text"
                    required
                    placeholder="ex: SMART-7X9B"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    className="w-full h-11 px-4 font-mono uppercase tracking-widest rounded-lg border border-foreground/15 bg-olive/50 text-foreground placeholder:text-sage/40 outline-none focus:border-lime"
                  />
                  <span className="text-[11px] text-sage/70 mt-1 block">
                    Encontra este código impresso na etiqueta da maquete ou na caixa.
                  </span>
                </div>

                <div>
                  <label className="caption block mb-1 text-sage">Nome do Aquário</label>
                  <input
                    type="text"
                    required
                    placeholder="ex: Aquário Tropical Sala"
                    value={nomeAquario}
                    onChange={(e) => setNomeAquario(e.target.value)}
                    className="w-full h-11 px-4 rounded-lg border border-foreground/15 bg-olive/50 text-foreground placeholder:text-sage/40 outline-none focus:border-lime"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-1/2 h-11 rounded-lg border border-foreground/15 text-sage hover:text-foreground text-sm font-bold uppercase"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-1/2 h-11 flex items-center justify-center gap-2 rounded-lg bg-lime text-olive text-sm font-extrabold uppercase tracking-tight hover:brightness-110 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="size-4 animate-spin" /> : 'Confirmar'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
