'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'

export default function ExportarPage() {
  const params = useParams()
  const tripId = params.id as string
  const [shareStatus, setShareStatus] = useState<'idle' | 'loading' | 'copied'>('idle')

  async function handleShare() {
    setShareStatus('loading')
    const res = await fetch(`/api/trips/${tripId}/share`, { method: 'POST' })
    const { token } = await res.json()
    const url = `${window.location.origin}/share/${token}`
    await navigator.clipboard.writeText(url)
    setShareStatus('copied')
    setTimeout(() => setShareStatus('idle'), 3000)
  }

  const options = [
    {
      icon: '🔗',
      label: 'Link compartilhável',
      desc: 'Gera um link público de leitura do roteiro — qualquer pessoa com o link pode ver.',
      action: handleShare,
      disabled: false,
      badge: shareStatus === 'copied' ? '✓ Copiado!' : shareStatus === 'loading' ? 'Gerando…' : null,
      badgeColor: '#4ecf8a',
    },
    {
      icon: '📄',
      label: 'Exportar PDF',
      desc: 'Roteiro completo com paradas, horários e resumo de gastos.',
      action: () => {},
      disabled: true,
      badge: 'Em breve',
      badgeColor: '#5e5c58',
    },
    {
      icon: '📅',
      label: 'Google Calendar (.ics)',
      desc: 'Exporte as paradas como eventos de calendário.',
      action: () => {},
      disabled: true,
      badge: 'Em breve',
      badgeColor: '#5e5c58',
    },
  ]

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f]">
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5">
        <h1 className="font-serif text-[15px] text-[#f0ede8]">Exportar</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-md mx-auto flex flex-col gap-3">
          {options.map((opt, i) => (
            <button key={i} onClick={opt.action} disabled={opt.disabled || shareStatus === 'loading'}
              className={`flex items-start gap-4 p-4 bg-[#161616] border rounded-2xl text-left transition-all ${opt.disabled ? 'border-white/5 opacity-40 cursor-not-allowed' : 'border-white/7 hover:border-white/13 hover:bg-[#1a1a1a] cursor-pointer'}`}>
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-xl flex-shrink-0">{opt.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[13px] font-medium text-[#f0ede8]">{opt.label}</span>
                  {opt.badge && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full border"
                      style={{ color: opt.badgeColor, borderColor: `${opt.badgeColor}40`, background: `${opt.badgeColor}15` }}>
                      {opt.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#5e5c58]">{opt.desc}</p>
              </div>
              {!opt.disabled && <span className="text-[#5e5c58] text-[13px] flex-shrink-0 mt-1">→</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
