'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function SignOutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleSignOut() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={loading}
      className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-foreground/15 bg-olive/50 text-sage hover:text-foreground hover:border-lime transition-colors text-sm font-medium"
      title="Terminar Sessão"
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin text-lime" />
      ) : (
        <LogOut className="size-4" />
      )}
      <span className="hidden sm:inline">Sair</span>
    </button>
  )
}
