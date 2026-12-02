import { NextResponse } from 'next/server'

const ALLOWED_ACTIONS = new Set(['contact', 'signup', 'login'])

const expectedHostnames = new Set(
  (process.env.TURNSTILE_HOSTNAMES ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean),
)

export async function POST(req: Request) {
  const secret = process.env.TURNSTILE_SECRET

  // Se o Turnstile ainda não estiver configurado neste ambiente, não bloqueia o desenvolvimento local
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    if (process.env.NODE_ENV !== 'production') {
      return NextResponse.json({ ok: true, skipped: true })
    }
    return NextResponse.json({ ok: false, error: 'Turnstile não configurado no servidor.' }, { status: 403 })
  }

  let body: { token?: unknown; action?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Pedido inválido.' }, { status: 400 })
  }

  const token = body.token
  const action = typeof body.action === 'string' ? body.action : ''

  if (
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > 2048 ||
    !ALLOWED_ACTIONS.has(action) ||
    expectedHostnames.size === 0
  ) {
    return NextResponse.json({ ok: false, error: 'Verificação anti-bot inválida.' }, { status: 403 })
  }

  const remoteip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''

  try {
    const params = new URLSearchParams({
      secret,
      response: token,
    })
    if (remoteip) params.set('remoteip', remoteip)

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: params,
    })

    if (!verifyRes.ok) {
      throw new Error(`siteverify ${verifyRes.status}`)
    }

    const result = (await verifyRes.json()) as {
      success?: boolean
      action?: string
      hostname?: string
    }

    if (
      !result.success ||
      result.action !== action ||
      !result.hostname ||
      !expectedHostnames.has(result.hostname)
    ) {
      return NextResponse.json({ ok: false, error: 'Falha na validação anti-bot.' }, { status: 403 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false, error: 'Erro ao validar Turnstile.' }, { status: 403 })
  }
}
