import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Activity, Bell, Cpu, Fish, LogOut, PlusCircle, ShieldCheck, Waves } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { BrandWordmark } from '@/components/site/brand'
import { SignOutButton } from '@/components/dashboard/sign-out-button'
import { DevicePairingModal } from '@/components/dashboard/device-pairing-modal'
import { AdminPanel } from '@/components/dashboard/admin-panel'
import { TelemetryCharts } from '@/components/dashboard/telemetry-charts'
import { FeederStockBar } from '@/components/dashboard/feeder-stock-bar'

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Obter perfil do utilizador
  const { data: perfil } = await supabase
    .from('perfil')
    .select('*')
    .eq('id', user.id)
    .single()

  // Obter aquários e respetivos dispositivos
  const { data: aquarios } = await supabase
    .from('aquario')
    .select(`
      id,
      nome,
      volume_litros,
      dispositivo:dispositivo_id (
        id,
        numero_serie,
        nome,
        estado,
        ultima_vez_visto,
        versao_firmware
      ),
      especie:especie_id (
        id,
        nome,
        temp_ideal_min,
        temp_ideal_max,
        ph_ideal_min,
        ph_ideal_max
      )
    `)
    .eq('perfil_id', user.id)

  // Obter últimos alertas não lidos
  const aquarioIds = aquarios?.map((a) => a.id) || []
  const { data: alertas } = aquarioIds.length
    ? await supabase
        .from('alerta')
        .select('*')
        .in('aquario_id', aquarioIds)
        .order('instante', { ascending: false })
        .limit(5)
    : { data: [] }

  // Obter leituras recentes para os gráficos da dashboard de cliente
  const dispositivoIds = (aquarios || [])
    .map((aq) => {
      const disp = Array.isArray(aq.dispositivo) ? aq.dispositivo[0] : aq.dispositivo
      return disp?.id
    })
    .filter((id): id is string => Boolean(id))

  const { data: leiturasRecentes } = dispositivoIds.length
    ? await supabase
        .from('leitura')
        .select('id, dispositivo_id, temperatura, ph, nivel, instante')
        .in('dispositivo_id', dispositivoIds)
        .order('instante', { ascending: false })
        .limit(24)
    : { data: [] }

  const { data: eventosAlimentacao } = dispositivoIds.length
    ? await supabase
        .from('evento_alimentacao')
        .select('dispositivo_id, dose_aplicada')
        .in('dispositivo_id', dispositivoIds)
        .limit(200)
    : { data: [] }

  const consumoPorDispositivo: Record<string, number> = {}
  for (const ev of eventosAlimentacao || []) {
    const id = ev.dispositivo_id as string
    consumoPorDispositivo[id] = (consumoPorDispositivo[id] || 0) + Number(ev.dose_aplicada || 0) * 5
  }

  const leiturasOrdenadas = [...(leiturasRecentes || [])].reverse()

  const isAdmin = perfil?.papel === 'admin'

  // Dados globais para o painel de administração (apenas carregados se o papel for admin)
  const [adminEncomendas, adminProdutos, adminMensagens, adminDispositivos, adminUtilizadores] =
    isAdmin
      ? await Promise.all([
          supabase.from('encomenda').select('id, estado, total, criado_em, perfil_id').order('criado_em', { ascending: false }).limit(20),
          supabase.from('produto').select('id, nome, categoria, preco, stock, ativo').order('nome', { ascending: true }),
          supabase.from('mensagem_contacto').select('id, nome, email, mensagem, criado_em').order('criado_em', { ascending: false }).limit(20),
          supabase.from('dispositivo').select('id, numero_serie, codigo_emparelhamento, nome, estado, versao_firmware, perfil_id').order('criado_em', { ascending: false }).limit(20),
          supabase.from('perfil').select('id, nome, papel, criado_em').order('criado_em', { ascending: false }).limit(30),
        ])
      : [null, null, null, null, null]

  return (
    <div className="min-h-screen bg-olive text-foreground selection:bg-lime selection:text-olive">
      {/* Topo / Barra de navegação do Dashboard */}
      <header className="border-b border-foreground/10 bg-olive-2/70 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <BrandWordmark />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-mono text-lime border border-lime/30 px-2.5 py-1 rounded-full">
              {isAdmin && <ShieldCheck className="size-3.5" />}
              {isAdmin ? 'Dashboard de Admin' : 'Dashboard de Cliente'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold tracking-tight">{perfil?.nome || user.email}</p>
              <p className="caption text-sage capitalize">{perfil?.papel || 'cliente'}</p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner de Boas-vindas */}
        <div className="glass-olive rounded-2xl p-6 sm:p-8 border border-foreground/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
              Olá, {perfil?.nome?.split(' ')[0] || 'Aquarista'}!
            </h1>
            <p className="text-sage mt-1">
              Painel de controlo e monitorização em tempo real dos teus ecossistemas aquáticos.
            </p>
          </div>
          <DevicePairingModal />
        </div>

        {/* Resumo de Métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-olive rounded-xl p-5 border border-foreground/10">
            <div className="flex items-center justify-between mb-3">
              <span className="caption text-sage">Aquários Ativos</span>
              <Waves className="size-5 text-lime" />
            </div>
            <p className="text-3xl font-extrabold tracking-tight">{aquarios?.length || 0}</p>
          </div>

          <div className="glass-olive rounded-xl p-5 border border-foreground/10">
            <div className="flex items-center justify-between mb-3">
              <span className="caption text-sage">Dispositivos Ligados</span>
              <Cpu className="size-5 text-lime" />
            </div>
            <p className="text-3xl font-extrabold tracking-tight">
              {aquarios?.filter((a) => a.dispositivo).length || 0}
            </p>
          </div>

          <div className="glass-olive rounded-xl p-5 border border-foreground/10">
            <div className="flex items-center justify-between mb-3">
              <span className="caption text-sage">Alertas Pendentes</span>
              <Bell className="size-5 text-lime" />
            </div>
            <p className="text-3xl font-extrabold tracking-tight">
              {alertas?.filter((al) => !al.lido).length || 0}
            </p>
          </div>
        </div>

        {/* Gráficos de Telemetria (Cliente) */}
        <TelemetryCharts initialLeituras={leiturasOrdenadas} dispositivoIds={dispositivoIds} />

        {/* Secção de Aquários */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
              <Fish className="size-5 text-lime" /> Os Meus Aquários
            </h2>
          </div>

          {aquarios && aquarios.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {aquarios.map((aq) => {
                const disp = Array.isArray(aq.dispositivo) ? aq.dispositivo[0] : aq.dispositivo
                const esp = Array.isArray(aq.especie) ? aq.especie[0] : aq.especie

                return (
                  <div
                    key={aq.id}
                    className="glass-olive rounded-2xl p-6 border border-foreground/12 space-y-5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold">{aq.nome}</h3>
                        <p className="caption text-sage mt-0.5">
                          {esp?.nome || 'Espécie não configurada'} • {aq.volume_litros ? `${aq.volume_litros} L` : 'Volume livre'}
                        </p>
                      </div>
                      <span
                        className={`caption px-3 py-1 rounded-full uppercase font-bold tracking-wider ${
                          disp?.estado === 'online'
                            ? 'bg-lime/20 text-lime border border-lime/40'
                            : 'bg-foreground/10 text-sage border border-foreground/20'
                        }`}
                      >
                        {disp?.estado || 'sem ESP32'}
                      </span>
                    </div>

                    {/* Dados de Limiares */}
                    {esp && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="bg-olive/60 rounded-xl p-3 border border-foreground/10">
                          <p className="caption text-sage">Temp. Ideal</p>
                          <p className="text-lg font-bold text-foreground">
                            {esp.temp_ideal_min}°C – {esp.temp_ideal_max}°C
                          </p>
                        </div>
                        <div className="bg-olive/60 rounded-xl p-3 border border-foreground/10">
                          <p className="caption text-sage">pH Ideal</p>
                          <p className="text-lg font-bold text-foreground">
                            {esp.ph_ideal_min} – {esp.ph_ideal_max}
                          </p>
                        </div>
                      </div>
                    )}

                    {disp ? (
                      <div className="space-y-3">
                        <FeederStockBar
                          dispositivoId={disp.id}
                          consumoGramas={consumoPorDispositivo[disp.id] || 0}
                        />
                        <div className="text-xs font-mono text-sage pt-2 border-t border-foreground/10 flex items-center justify-between">
                          <span>S/N: {disp.numero_serie}</span>
                          <span>Firmware: {disp.versao_firmware || 'v1.0.0'}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-sage pt-2 border-t border-foreground/10">
                        Nenhum ESP32 emparelhado com este aquário.
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="glass-olive rounded-2xl p-12 text-center border border-dashed border-foreground/20">
              <Cpu className="size-12 text-lime/50 mx-auto mb-3" />
              <h3 className="text-lg font-bold">Ainda não tens nenhum aquário ou dispositivo</h3>
              <p className="text-sage text-sm max-w-md mx-auto mt-1 mb-6">
                Liga o teu kit SmartFarm introduzindo o código de emparelhamento fornecido na caixa do produto.
              </p>
              <DevicePairingModal />
            </div>
          )}
        </div>

        {/* Secção de Alertas Recentes */}
        {alertas && alertas.length > 0 && (
          <div>
            <h2 className="text-xl font-extrabold uppercase tracking-tight flex items-center gap-2 mb-4">
              <Bell className="size-5 text-lime" /> Alertas Recentes
            </h2>
            <div className="glass-olive rounded-2xl divide-y divide-foreground/10 border border-foreground/12">
              {alertas.map((al) => (
                <div key={al.id} className="p-4 flex items-center justify-between">
                  <div>
                    <span
                      className={`text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded mr-3 ${
                        al.severidade === 'critico'
                          ? 'bg-destructive/20 text-destructive border border-destructive/30'
                          : 'bg-lime/20 text-lime border border-lime/30'
                      }`}
                    >
                      {al.severidade}
                    </span>
                    <span className="text-sm font-medium">{al.mensagem}</span>
                  </div>
                  <span className="caption text-sage text-xs">
                    {new Date(al.instante).toLocaleTimeString('pt-PT', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Painel de Administração (visível para utilizadores com papel = 'admin') */}
        {isAdmin && (
          <AdminPanel
            encomendas={adminEncomendas?.data || []}
            produtos={adminProdutos?.data || []}
            mensagens={adminMensagens?.data || []}
            dispositivos={adminDispositivos?.data || []}
            utilizadores={adminUtilizadores?.data || []}
          />
        )}
      </main>
    </div>
  )
}
