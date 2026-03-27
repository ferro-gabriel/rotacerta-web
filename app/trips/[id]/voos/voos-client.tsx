'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Trip = { id: string; title: string }
type Flight = {
  id: string; trip_id: string; flight_number: string; airline: string | null
  origin_iata: string | null; destination_iata: string | null
  departure_time: string | null; arrival_time: string | null
  status: string; delay_min: number; gate: string | null; terminal: string | null
}

const STATUS_COLORS: Record<string, string> = {
  scheduled: '#4a9eff', delayed: '#ffaa55', landed: '#4ecf8a', cancelled: '#ff6b6b',
}
const STATUS_LABELS: Record<string, string> = {
  scheduled: 'No horário', delayed: 'Atrasado', landed: 'Pousado', cancelled: 'Cancelado',
}

function formatDT(dt: string | null) {
  if (!dt) return '–'
  return new Date(dt).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function VoosClient({ trip, initialFlights }: { trip: Trip; initialFlights: Flight[] }) {
  const supabase = createClient()
  const [flights, setFlights] = useState<Flight[]>(initialFlights)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    flight_number: '', airline: '', origin_iata: '', destination_iata: '',
    departure_time: '', arrival_time: '', gate: '', terminal: '', status: 'scheduled',
  })

  function setField(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!form.flight_number.trim()) return
    setSaving(true)

    const { data, error } = await supabase.from('flights').insert({
      trip_id: trip.id,
      flight_number: form.flight_number.toUpperCase().trim(),
      airline: form.airline || null,
      origin_iata: form.origin_iata.toUpperCase() || null,
      destination_iata: form.destination_iata.toUpperCase() || null,
      departure_time: form.departure_time || null,
      arrival_time: form.arrival_time || null,
      gate: form.gate || null,
      terminal: form.terminal || null,
      status: form.status,
      delay_min: 0,
    }).select().single()

    if (!error && data) {
      setFlights(prev => [...prev, data].sort((a, b) =>
        (a.departure_time ?? '').localeCompare(b.departure_time ?? '')))
      setShowAdd(false)
      setForm({ flight_number: '', airline: '', origin_iata: '', destination_iata: '', departure_time: '', arrival_time: '', gate: '', terminal: '', status: 'scheduled' })
    }
    setSaving(false)
  }

  async function deleteFlight(id: string) {
    await supabase.from('flights').delete().eq('id', id)
    setFlights(prev => prev.filter(f => f.id !== id))
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f] overflow-hidden">
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5 gap-3 flex-shrink-0">
        <h1 className="font-serif text-[15px] text-[#f0ede8] flex-1">Voos</h1>
        <button onClick={() => setShowAdd(true)}
          className="px-3 py-1.5 bg-[#c8a96e] text-[#1a1209] rounded-lg text-[11px] font-medium hover:bg-[#e8c98e] transition-colors">
          + Adicionar voo
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {flights.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#161616] border border-white/7 flex items-center justify-center text-2xl mb-4">✈️</div>
            <h2 className="text-[14px] font-medium text-[#f0ede8] mb-1">Nenhum voo cadastrado</h2>
            <p className="text-[12px] text-[#5e5c58] mb-5">Adicione seus voos para acompanhar horários e status.</p>
            <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors">
              + Adicionar voo
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 max-w-2xl">
            {flights.map(f => (
              <div key={f.id} className="group bg-[#161616] border border-white/7 rounded-2xl p-5 hover:border-white/13 transition-all">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="font-serif text-[20px] text-[#f0ede8]">{f.flight_number}</span>
                    {f.airline && <span className="ml-2 text-[12px] text-[#9e9b96]">{f.airline}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-1 rounded-full border"
                      style={{ color: STATUS_COLORS[f.status], borderColor: `${STATUS_COLORS[f.status]}40`, background: `${STATUS_COLORS[f.status]}15` }}>
                      {STATUS_LABELS[f.status]}
                    </span>
                    <button onClick={() => deleteFlight(f.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#5e5c58] hover:text-[#ff6b6b] transition-all text-[16px]">×</button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-[22px] font-medium text-[#f0ede8]">{f.origin_iata ?? '–'}</p>
                    <p className="text-[10px] text-[#5e5c58] mt-0.5">{formatDT(f.departure_time)}</p>
                    {f.terminal && <p className="text-[10px] text-[#5e5c58]">Terminal {f.terminal}</p>}
                    {f.gate && <p className="text-[10px] text-[#9e9b96]">Portão {f.gate}</p>}
                  </div>
                  <div className="flex-1 flex flex-col items-center gap-1">
                    <div className="flex items-center gap-2 w-full">
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-[#c8a96e] text-[14px]">✈</span>
                      <div className="flex-1 h-px bg-white/10" />
                    </div>
                    {f.delay_min > 0 && (
                      <span className="text-[10px] text-[#ffaa55]">+{f.delay_min} min de atraso</span>
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-[22px] font-medium text-[#f0ede8]">{f.destination_iata ?? '–'}</p>
                    <p className="text-[10px] text-[#5e5c58] mt-0.5">{formatDT(f.arrival_time)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[14px] font-medium text-[#f0ede8]">Adicionar voo</h2>
              <button onClick={() => setShowAdd(false)} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg">×</button>
            </div>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Número do voo *</label>
                  <input value={form.flight_number} onChange={e => setField('flight_number', e.target.value)}
                    placeholder="Ex: LA8084" required autoFocus
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 uppercase" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Companhia</label>
                  <input value={form.airline} onChange={e => setField('airline', e.target.value)}
                    placeholder="Ex: LATAM, Gol…"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Origem (IATA)</label>
                  <input value={form.origin_iata} onChange={e => setField('origin_iata', e.target.value)}
                    placeholder="GRU" maxLength={3}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 uppercase" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Destino (IATA)</label>
                  <input value={form.destination_iata} onChange={e => setField('destination_iata', e.target.value)}
                    placeholder="CDG" maxLength={3}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 uppercase" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Partida</label>
                  <input type="datetime-local" value={form.departure_time} onChange={e => setField('departure_time', e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Chegada</label>
                  <input type="datetime-local" value={form.arrival_time} onChange={e => setField('arrival_time', e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Terminal</label>
                  <input value={form.terminal} onChange={e => setField('terminal', e.target.value)} placeholder="Ex: 3"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Portão</label>
                  <input value={form.gate} onChange={e => setField('gate', e.target.value)} placeholder="Ex: B12"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-2">Status</label>
                <div className="flex gap-2">
                  {Object.entries(STATUS_LABELS).map(([val, label]) => (
                    <button key={val} type="button" onClick={() => setField('status', val)}
                      className={`flex-1 py-1.5 rounded-xl text-[10px] border transition-all ${form.status === val ? 'font-medium' : 'border-white/7 text-[#9e9b96]'}`}
                      style={form.status === val ? { color: STATUS_COLORS[val], borderColor: `${STATUS_COLORS[val]}40`, background: `${STATUS_COLORS[val]}15` } : {}}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 mt-1">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-white/10 rounded-xl text-[12px] text-[#9e9b96]">Cancelar</button>
                <button type="submit" disabled={saving || !form.flight_number.trim()} className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] disabled:opacity-50">
                  {saving ? 'Salvando…' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
