'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

const INTERESTS = ['Museus', 'Gastronomia', 'Natureza', 'Compras', 'Arte', 'Arquitetura', 'Noite', 'Praias', 'História']
const TRANSPORTS = ['🚇 Metrô', '🚌 Ônibus', '🚶 A pé', '🚗 Uber', '🚲 Bike']

export default function IAPage() {
  const params = useParams()
  const router = useRouter()
  const tripId = params.id as string

  const [destination, setDestination] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [transport, setTransport] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item])
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    if (!destination.trim()) return
    setLoading(true); setError('')

    const res = await fetch('/api/ia/gerar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trip_id: tripId,
        destination,
        interests: interests.join(', '),
        transport_prefs: transport.join(', '),
        budget,
      }),
    })

    if (res.ok) {
      router.push(`/trips/${tripId}/roteiro`)
      router.refresh()
    } else {
      const data = await res.json()
      setError(data.error ?? 'Erro ao gerar roteiro')
    }
    setLoading(false)
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f] overflow-hidden">
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5">
        <h1 className="font-serif text-[15px] text-[#f0ede8] flex-1">Assistente IA</h1>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#a78bfa]/10 border border-[#a78bfa]/25 text-[#a78bfa]">GPT-4o</span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-lg mx-auto">
          <div className="mb-6">
            <h2 className="font-serif text-[18px] text-[#f0ede8] mb-1">Gere seu roteiro com IA</h2>
            <p className="text-[12px] text-[#9e9b96]">Informe o destino e preferências — o GPT-4o monta um roteiro completo.</p>
          </div>

          <form onSubmit={handleGenerate} className="flex flex-col gap-5">
            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-1.5">Destino(s) *</label>
              <input value={destination} onChange={e => setDestination(e.target.value)}
                placeholder="Ex: Paris, Londres, Amsterdam" required
                className="w-full bg-[#161616] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#a78bfa]/50 transition-colors" />
            </div>

            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-2">Interesses</label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map(item => (
                  <button key={item} type="button" onClick={() => toggleItem(interests, setInterests, item)}
                    className={`px-3 py-1.5 rounded-full text-[11px] border transition-all ${interests.includes(item) ? 'bg-[#a78bfa]/15 border-[#a78bfa]/40 text-[#a78bfa]' : 'border-white/7 text-[#9e9b96] hover:border-white/13'}`}>
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-2">Transporte preferido</label>
              <div className="flex flex-wrap gap-2">
                {TRANSPORTS.map(item => (
                  <button key={item} type="button" onClick={() => toggleItem(transport, setTransport, item)}
                    className={`px-3 py-1.5 rounded-full text-[11px] border transition-all ${transport.includes(item) ? 'bg-[#4a9eff]/15 border-[#4a9eff]/40 text-[#4a9eff]' : 'border-white/7 text-[#9e9b96] hover:border-white/13'}`}>
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-1.5">Orçamento aproximado (opcional)</label>
              <input value={budget} onChange={e => setBudget(e.target.value)}
                placeholder="Ex: R$ 5.000, €2.000…"
                className="w-full bg-[#161616] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#a78bfa]/50 transition-colors" />
            </div>

            {error && <p className="text-[12px] text-[#ff6b6b]">{error}</p>}

            <button type="submit" disabled={loading || !destination.trim()}
              className="w-full py-3 rounded-xl text-[13px] font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: loading ? '#2d2040' : 'linear-gradient(135deg, #a78bfa, #7c3aed)', color: '#fff' }}>
              {loading ? (
                <>
                  <span className="animate-spin">⟳</span>
                  Gerando roteiro…
                </>
              ) : '✨ Gerar roteiro com IA'}
            </button>

            <p className="text-[10px] text-[#5e5c58] text-center">
              ~R$ 0,10 por geração · O roteiro é adicionado diretamente ao seu itinerário
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
