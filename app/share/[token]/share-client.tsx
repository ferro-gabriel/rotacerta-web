'use client'

import { useState } from 'react'
import Link from 'next/link'

type Trip = { id: string; title: string; start_date: string | null; end_date: string | null; currency: string }
type Day  = { id: string; date: string; label: string | null; color: string; sort_order: number }
type Stop = { id: string; day_id: string; name: string; category: string; arrival_time: string | null; duration_min: number | null; notes: string | null; sort_order: number }

const CATEGORIES: Record<string, string> = {
  attraction: '🏛️', restaurant: '🍽️', hotel: '🏨',
  airport: '✈️', transport: '🚆', other: '📍',
}

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
}
function formatDateShort(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ShareClient({ trip, days, stops }: { trip: Trip; days: Day[]; stops: Stop[] }) {
  const [activeDayId, setActiveDayId] = useState<string | null>(days[0]?.id ?? null)

  const dayStops = (dayId: string) =>
    stops.filter(s => s.day_id === dayId).sort((a, b) => a.sort_order - b.sort_order)

  return (
    <div className="min-h-screen bg-[#0f0f0f]">
      {/* Header */}
      <header className="border-b border-white/7 bg-[#161616]">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#c8a96e] flex items-center justify-center font-serif text-[#1a1209] text-xs font-bold">R</div>
            <span className="font-serif text-[14px] text-[#f0ede8]">Rota<span className="text-[#c8a96e]">Certa</span></span>
          </div>
          <Link href="/cadastro"
            className="px-3 py-1.5 bg-[#c8a96e] text-[#1a1209] rounded-lg text-[11px] font-medium hover:bg-[#e8c98e] transition-colors">
            Criar minha conta →
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-8">
        {/* Capa da viagem */}
        <div className="mb-8">
          <div className="flex gap-1 mb-4">
            {days.slice(0, 6).map((d, i) => (
              <div key={d.id} className="h-1.5 flex-1 rounded-full" style={{ background: d.color }} />
            ))}
          </div>
          <h1 className="font-serif text-[28px] text-[#f0ede8] mb-1">{trip.title}</h1>
          <div className="flex items-center gap-3 text-[12px] text-[#9e9b96]">
            {trip.start_date && <span>{formatDateShort(trip.start_date)}</span>}
            {trip.start_date && trip.end_date && <span>·</span>}
            {trip.end_date && <span>{formatDateShort(trip.end_date)}</span>}
            <span>·</span>
            <span>{days.length} dia{days.length !== 1 ? 's' : ''}</span>
            <span>·</span>
            <span>{stops.length} parada{stops.length !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Abas de dias */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {days.map((day, i) => (
            <button key={day.id} onClick={() => setActiveDayId(day.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-[11px] font-medium border transition-all ${activeDayId === day.id ? 'text-[#1a1209] border-transparent' : 'text-[#9e9b96] border-white/7 hover:text-[#f0ede8]'}`}
              style={activeDayId === day.id ? { background: day.color } : {}}>
              Dia {i + 1}
              {day.label && ` · ${day.label}`}
            </button>
          ))}
        </div>

        {/* Conteúdo do dia ativo */}
        {days.map(day => {
          if (day.id !== activeDayId) return null
          const ds = dayStops(day.id)
          return (
            <div key={day.id}>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-2 h-2 rounded-full" style={{ background: day.color }} />
                <h2 className="text-[14px] text-[#9e9b96]">{formatDate(day.date)}</h2>
                {day.label && <span className="text-[11px] px-2 py-0.5 rounded-full border border-white/7 text-[#5e5c58]">{day.label}</span>}
              </div>

              {ds.length === 0 && (
                <p className="text-[12px] text-[#5e5c58]">Nenhuma parada neste dia.</p>
              )}

              <div className="flex flex-col">
                {ds.map((stop, i) => (
                  <div key={stop.id} className="flex gap-4">
                    {/* Timeline */}
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0"
                        style={{ background: `${day.color}20`, color: day.color }}>
                        {i + 1}
                      </div>
                      {i < ds.length - 1 && <div className="w-px flex-1 my-1" style={{ background: `${day.color}30` }} />}
                    </div>

                    {/* Conteúdo */}
                    <div className={`flex-1 pb-5 ${i === ds.length - 1 ? '' : ''}`}>
                      <div className="bg-[#161616] border border-white/7 rounded-2xl p-4 mb-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[13px]">{CATEGORIES[stop.category] ?? '📍'}</span>
                              <h3 className="text-[14px] font-medium text-[#f0ede8]">{stop.name}</h3>
                            </div>
                            <div className="flex items-center gap-3">
                              {stop.arrival_time && (
                                <span className="text-[11px] text-[#9e9b96]">⏰ {stop.arrival_time.slice(0, 5)}</span>
                              )}
                              {stop.duration_min && (
                                <span className="text-[11px] text-[#5e5c58]">{stop.duration_min} min</span>
                              )}
                            </div>
                            {stop.notes && (
                              <p className="text-[12px] text-[#9e9b96] mt-2 leading-relaxed">{stop.notes}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}

        {/* CTA */}
        <div className="mt-12 bg-[#161616] border border-white/7 rounded-2xl p-6 text-center">
          <div className="w-10 h-10 rounded-xl bg-[#c8a96e] flex items-center justify-center font-serif text-[#1a1209] text-lg font-bold mx-auto mb-3">R</div>
          <h3 className="font-serif text-[16px] text-[#f0ede8] mb-1">Planeje sua próxima viagem</h3>
          <p className="text-[12px] text-[#9e9b96] mb-4">Crie roteiros com IA, monitore voos e controle gastos — tudo em um lugar.</p>
          <Link href="/cadastro"
            className="inline-block px-5 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors">
            Criar conta grátis →
          </Link>
        </div>
      </main>
    </div>
  )
}
