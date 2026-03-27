'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

type Trip = { id: string; start_date: string | null; end_date: string | null }
type Day  = { id: string; date: string; label: string | null; color: string }

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS   = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

export default function CalendarioClient({ trip, days }: { trip: Trip; days: Day[] }) {
  const params = useParams()
  const tripId = params.id as string

  const firstDay = days[0] ? new Date(days[0].date + 'T00:00:00') : new Date()
  const [viewDate, setViewDate] = useState(new Date(firstDay.getFullYear(), firstDay.getMonth(), 1))

  const year  = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth  = new Date(year, month + 1, 0).getDate()

  const dayMap = new Map(days.map(d => [d.date, d]))

  function prevMonth() { setViewDate(new Date(year, month - 1, 1)) }
  function nextMonth() { setViewDate(new Date(year, month + 1, 1)) }

  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f]">
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5">
        <h1 className="font-serif text-[15px] text-[#f0ede8] flex-1">Calendário</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-lg mx-auto">
          {/* Navegação */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={prevMonth} className="w-8 h-8 rounded-xl border border-white/7 text-[#9e9b96] hover:text-[#f0ede8] hover:border-white/13 transition-colors text-[13px]">‹</button>
            <h2 className="font-serif text-[16px] text-[#f0ede8]">{MONTHS[month]} {year}</h2>
            <button onClick={nextMonth} className="w-8 h-8 rounded-xl border border-white/7 text-[#9e9b96] hover:text-[#f0ede8] hover:border-white/13 transition-colors text-[13px]">›</button>
          </div>

          {/* Cabeçalho dias da semana */}
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS.map(d => (
              <div key={d} className="text-center text-[10px] text-[#5e5c58] py-1">{d}</div>
            ))}
          </div>

          {/* Grade */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) return <div key={i} />
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const tripDay = dayMap.get(dateStr)
              const isToday = dateStr === new Date().toISOString().slice(0, 10)

              return (
                <div key={i} className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${tripDay ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                  style={tripDay ? { background: `${tripDay.color}20`, border: `1px solid ${tripDay.color}40` } : { background: '#161616', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <span className={`text-[12px] font-medium ${tripDay ? 'text-[#f0ede8]' : isToday ? 'text-[#c8a96e]' : 'text-[#5e5c58]'}`}>{day}</span>
                  {tripDay && (
                    <div className="w-1.5 h-1.5 rounded-full mt-0.5" style={{ background: tripDay.color }} />
                  )}
                  {tripDay?.label && (
                    <span className="text-[8px] text-center px-0.5 leading-tight mt-0.5 opacity-70 truncate w-full text-center"
                      style={{ color: tripDay.color }}>{tripDay.label}</span>
                  )}
                </div>
              )
            })}
          </div>

          {/* Legenda */}
          {days.length > 0 && (
            <div className="mt-6 bg-[#161616] border border-white/7 rounded-2xl p-4">
              <p className="text-[11px] text-[#9e9b96] mb-3">Dias do roteiro</p>
              <div className="flex flex-col gap-2">
                {days.map((d, i) => (
                  <Link key={d.id} href={`/trips/${tripId}/roteiro`}
                    className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
                    <span className="text-[12px] text-[#f0ede8]">Dia {i + 1}</span>
                    <span className="text-[11px] text-[#9e9b96]">
                      {new Date(d.date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}
                    </span>
                    {d.label && <span className="text-[10px] text-[#5e5c58]">· {d.label}</span>}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
