'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Provider = 'google' | 'apple' | 'azure' | 'facebook'

interface SocialAuthProps {
  onError?: (msg: string) => void
}

export function SocialAuth({ onError }: SocialAuthProps) {
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null)

  async function handleOAuth(provider: Provider) {
    setLoadingProvider(provider)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        onError?.(error.message)
        setLoadingProvider(null)
      }
    } catch (err: unknown) {
      onError?.(`Erro ao iniciar sessão com ${provider}.`)
      setLoadingProvider(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        {/* 1. Google */}
        <button
          type="button"
          onClick={() => handleOAuth('google')}
          disabled={loadingProvider !== null}
          className="h-11 flex items-center justify-center gap-2 rounded-lg border border-foreground/15 bg-olive/50 hover:bg-olive/80 hover:border-lime text-foreground text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loadingProvider === 'google' ? (
            <Loader2 className="size-4 animate-spin text-lime" />
          ) : (
            <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                fill="#EA4335"
              />
            </svg>
          )}
          <span>Google</span>
        </button>

        {/* 2. Apple */}
        <button
          type="button"
          onClick={() => handleOAuth('apple')}
          disabled={loadingProvider !== null}
          className="h-11 flex items-center justify-center gap-2 rounded-lg border border-foreground/15 bg-olive/50 hover:bg-olive/80 hover:border-lime text-foreground text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loadingProvider === 'apple' ? (
            <Loader2 className="size-4 animate-spin text-lime" />
          ) : (
            <svg className="size-4 shrink-0 fill-current" viewBox="0 0 170 170" aria-hidden="true">
              <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.07-7.66-7.85-11.87-14.34-5.91-9.08-10.45-19.12-13.62-30.12-3.17-11-4.76-21.75-4.76-32.25 0-14.35 3.59-26.37 10.77-36.06 7.18-9.7 16.48-14.65 27.91-14.86 4.9 0 10.22 1.25 15.96 3.75 5.74 2.5 9.77 3.8 12.1 3.9 1.83-.1 5.86-1.35 12.1-3.75 6.24-2.4 11.45-3.55 15.65-3.45 10.87.65 19.8 4.75 26.8 12.3-9.58 5.76-14.26 13.91-14.04 24.45.22 8.26 3.48 15.11 9.78 20.55 6.3 5.43 13.79 8.64 22.48 9.62-1.96 6.19-4.35 12.55-7.18 19.08zM119.22 31.84c0-6.74 2.45-13.15 7.35-18.25 4.9-5.11 11-8.32 18.3-9.64.44 2.18.65 4.19.65 6.03 0 6.63-2.61 13.04-7.82 18.25-5.22 5.22-11.3 8.37-18.25 9.45-.07-2-.23-3.95-.23-5.84z" />
            </svg>
          )}
          <span>Apple</span>
        </button>

        {/* 3. Microsoft */}
        <button
          type="button"
          onClick={() => handleOAuth('azure')}
          disabled={loadingProvider !== null}
          className="h-11 flex items-center justify-center gap-2 rounded-lg border border-foreground/15 bg-olive/50 hover:bg-olive/80 hover:border-lime text-foreground text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loadingProvider === 'azure' ? (
            <Loader2 className="size-4 animate-spin text-lime" />
          ) : (
            <svg className="size-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#f25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
              <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
            </svg>
          )}
          <span>Microsoft</span>
        </button>

        {/* 4. Facebook */}
        <button
          type="button"
          onClick={() => handleOAuth('facebook')}
          disabled={loadingProvider !== null}
          className="h-11 flex items-center justify-center gap-2 rounded-lg border border-foreground/15 bg-olive/50 hover:bg-olive/80 hover:border-lime text-foreground text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loadingProvider === 'facebook' ? (
            <Loader2 className="size-4 animate-spin text-lime" />
          ) : (
            <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true" fill="#1877F2">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          )}
          <span>Facebook</span>
        </button>
      </div>

      {/* Divisor Visual */}
      <div className="relative flex items-center justify-center py-2">
        <div className="w-full border-t border-foreground/10" />
        <span className="absolute bg-[#102238] px-3 text-xs uppercase tracking-wider text-sage font-medium">
          ou com email
        </span>
      </div>
    </div>
  )
}
