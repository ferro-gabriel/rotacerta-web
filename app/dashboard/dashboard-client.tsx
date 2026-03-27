'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Trip = {
  id: string
  title: string
  start_date: string | null
  end_date: string | null
  currency: string
  created_at: string
}

type Props = {
  trips: Trip[]
  user: { name: string; avatar_url?: string | null }
}

const CURRENCIES = ['BRL', 'USD', 'EUR', 'GBP', 'ARS', 'CLP', 'PEN']

export default function DashboardClient({ trips: initialTrips, user }: Props) {
  const [trips] = useState(initialTrips)
  const [showModal, setShowModal] = useState(false)
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [currency, setCurrency] = useState('BRL')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from('trips')
      .insert({
        user_id: user.id,
        title: title.trim(),
        start_date: startDate || null,
        end_date: endDate || null,
        currency,
      })
      .select()
      .single()

    if (!error && data) {
      router.push(`/trips/${data.id}/roteiro`)
    }
    setLoading(false)
  }

  function formatDates(start: string | null, end: string | null) {
    if (!start) return null
    const s = new Date(start + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    if (!end) return s
    const e = new Date(end + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    return `${s} – ${e}`
  }

  function tripDays(start: string | null, end: string | null) {
    if (!start || !end) return null
    const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1
    return `${diff} dia${diff !== 1 ? 's' : ''}`
  }

  const DAY_COLORS = ['#4a9eff', '#a78bfa', '#4ecf8a', '#ff6b6b', '#ffaa55', '#f472b6']

  return (
    <div className="min-h-screen bg-[#0f0f0f]">

      {/* Topbar */}
      <header className="h-14 bg-[#161616] border-b border-white/7 flex items-center px-6 gap-4">
        <div className="flex items-center gap-2.5 flex-1">
          <div className="w-7 h-7 rounded-lg bg-[#c8a96e] flex items-center justify-center font-serif text-[#1a1209] text-sm font-bold">R</div>
          <span className="font-serif text-[16px] text-[#f0ede8]">Rota<span className="text-[#c8a96e]">Certa</span></span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] text-[#9e9b96]">{user.name}</span>
          {user.avatar_url
            ? <Image src={user.avatar_url!} width={28} height={28} className="rounded-full" alt="" />
            : <div className="w-7 h-7 rounded-full bg-[#252525] border border-white/10 flex items-center justify-center text-[11px] text-[#9e9b96]">
                {user.name.charAt(0).toUpperCase()}
              </div>
          }
          <button
            onClick={handleLogout}
            className="text-[11px] text-[#5e5c58] hover:text-[#9e9b96] transition-colors"
          >
            Sair
          </button>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="max-w-5xl mx-auto px-6 py-8">

        {/* Título + botão */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-[22px] text-[#f0ede8]">Minhas viagens</h1>
            <p className="text-[12px] text-[#5e5c58] mt-0.5">{trips.length} viagem{trips.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors"
          >
            <span className="text-[16px] leading-none">+</span>
            Nova viagem
          </button>
        </div>

        {/* Lista vazia */}
        {trips.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#161616] border border-white/7 flex items-center justify-center text-2xl mb-4">✈️</div>
            <h2 className="text-[14px] font-medium text-[#f0ede8] mb-1">Nenhuma viagem ainda</h2>
            <p className="text-[12px] text-[#5e5c58] mb-6">Crie sua primeira viagem e comece a planejar.</p>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors"
            >
              + Nova viagem
            </button>
          </div>
        )}

        {/* Grid de cards */}
        {trips.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {trips.map((trip, i) => (
              <Link
                key={trip.id}
                href={`/trips/${trip.id}/roteiro`}
                className="group bg-[#161616] border border-white/7 rounded-2xl p-5 hover:border-white/13 transition-all hover:bg-[#1a1a1a]"
              >
                {/* Color strip */}
                <div className="flex gap-1.5 mb-4">
                  {DAY_COLORS.slice(0, 3).map((c, j) => (
                    <div key={j} className="h-1 flex-1 rounded-full" style={{ background: DAY_COLORS[(i + j) % DAY_COLORS.length] }} />
                  ))}
                </div>

                <h3 className="text-[14px] font-medium text-[#f0ede8] mb-1 group-hover:text-white transition-colors truncate">
                  {trip.title}
                </h3>

                <div className="flex items-center gap-3 mt-3">
                  {formatDates(trip.start_date, trip.end_date) && (
                    <span className="text-[11px] text-[#9e9b96]">
                      {formatDates(trip.start_date, trip.end_date)}
                    </span>
                  )}
                  {tripDays(trip.start_date, trip.end_date) && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/7 text-[#9e9b96]">
                      {tripDays(trip.start_date, trip.end_date)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                  <span className="text-[10px] text-[#5e5c58]">{trip.currency}</span>
                  <span className="text-[10px] text-[#5e5c58] opacity-0 group-hover:opacity-100 transition-opacity">
                    Abrir →
                  </span>
                </div>
              </Link>
            ))}

            {/* Card nova viagem */}
            <button
              onClick={() => setShowModal(true)}
              className="bg-transparent border border-dashed border-white/13 rounded-2xl p-5 text-[#5e5c58] hover:border-[#c8a96e]/50 hover:text-[#c8a96e] transition-all flex flex-col items-center justify-center gap-2 min-h-[140px]"
            >
              <span className="text-2xl">+</span>
              <span className="text-[12px]">Nova viagem</span>
            </button>
          </div>
        )}
      </main>

      {/* Modal nova viagem */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}
        >
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-medium text-[#f0ede8]">Nova viagem</h2>
              <button onClick={() => setShowModal(false)} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg leading-none">×</button>
            </div>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Nome da viagem *</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ex: Europa 2025, Japão com família…"
                  required
                  autoFocus
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Data de início</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 transition-colors [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Data de término</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    min={startDate}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 transition-colors [color-scheme:dark]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Moeda</label>
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 transition-colors"
                >
                  {CURRENCIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-white/10 rounded-xl text-[13px] text-[#9e9b96] hover:text-[#f0ede8] hover:border-white/20 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !title.trim()}
                  className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[13px] font-medium hover:bg-[#e8c98e] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Criando…' : 'Criar viagem'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
