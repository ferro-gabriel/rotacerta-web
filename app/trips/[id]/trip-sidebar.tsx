'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Trip = {
  id: string
  title: string
  start_date: string | null
  end_date: string | null
}

const NAV = [
  { href: 'roteiro',    icon: '🗺️',  label: 'Roteiro' },
  { href: 'ia',         icon: '✨',  label: 'Assistente IA' },
  { href: 'voos',       icon: '✈️',  label: 'Voos' },
  { href: 'gastos',     icon: '💳',  label: 'Gastos' },
  { href: 'documentos', icon: '📄',  label: 'Documentos' },
  { href: 'calendario', icon: '📅',  label: 'Calendário' },
  { href: 'exportar',   icon: '↗️',  label: 'Exportar' },
]

function formatDateRange(start: string | null, end: string | null) {
  if (!start) return null
  const s = new Date(start + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
  if (!end) return s
  const e = new Date(end + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
  return `${s} – ${e}`
}

export default function TripSidebar({ trip }: { trip: Trip }) {
  const pathname = usePathname()

  return (
    <aside className="w-[200px] min-w-[200px] bg-[#161616] border-r border-white/7 flex flex-col">

      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 px-4 py-4 border-b border-white/7 hover:bg-white/3 transition-colors">
        <div className="w-6 h-6 rounded-lg bg-[#c8a96e] flex items-center justify-center font-serif text-[#1a1209] text-xs font-bold flex-shrink-0">R</div>
        <span className="font-serif text-[14px] text-[#f0ede8]">Rota<span className="text-[#c8a96e]">Certa</span></span>
      </Link>

      {/* Info da viagem */}
      <div className="px-3 py-3 border-b border-white/7">
        <p className="text-[11px] text-[#5e5c58] uppercase tracking-wider mb-1.5">Viagem atual</p>
        <p className="text-[12px] font-medium text-[#f0ede8] truncate">{trip.title}</p>
        {formatDateRange(trip.start_date, trip.end_date) && (
          <p className="text-[10px] text-[#9e9b96] mt-0.5">{formatDateRange(trip.start_date, trip.end_date)}</p>
        )}
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto p-2">
        {NAV.map(item => {
          const href = `/trips/${trip.id}/${item.href}`
          const active = pathname === href
          return (
            <Link
              key={item.href}
              href={href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] mb-0.5 transition-all border ${
                active
                  ? 'bg-[#1e1e1e] text-[#f0ede8] border-white/7'
                  : 'text-[#9e9b96] border-transparent hover:bg-[#1e1e1e] hover:text-[#f0ede8]'
              }`}
            >
              <span className="text-[13px]">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Voltar */}
      <div className="p-2 border-t border-white/7">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] text-[#5e5c58] hover:text-[#9e9b96] transition-colors"
        >
          ← Todas as viagens
        </Link>
      </div>
    </aside>
  )
}
