'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'

type Trip = { id: string; title: string; currency: string; budget_total: number | null }
type Expense = {
  id: string; trip_id: string; stop_id: string | null; category: string
  description: string | null; amount: number; currency: string
  exchange_rate: number; amount_converted: number; date: string | null; type: string
}

const CATEGORIES = [
  { value: 'transport',      label: 'Transporte',    icon: '🚆', color: '#4a9eff' },
  { value: 'food',           label: 'Alimentação',   icon: '🍽️', color: '#4ecf8a' },
  { value: 'attraction',     label: 'Atrações',      icon: '🏛️', color: '#a78bfa' },
  { value: 'shopping',       label: 'Compras',       icon: '🛍️', color: '#f472b6' },
  { value: 'accommodation',  label: 'Hospedagem',    icon: '🏨', color: '#ffaa55' },
  { value: 'other',          label: 'Outros',        icon: '📌', color: '#9e9b96' },
]

function catInfo(v: string) { return CATEGORIES.find(c => c.value === v) ?? CATEGORIES[5] }

function fmt(amount: number, currency: string) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(amount)
}

export default function GastosClient({ trip, initialExpenses }: { trip: Trip; initialExpenses: Expense[] }) {
  const supabase = createClient()
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses)
  const [showAdd, setShowAdd] = useState(false)
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(trip.currency)
  const [exchangeRate, setExchangeRate] = useState('1')
  const [category, setCategory] = useState('food')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [saving, setSaving] = useState(false)
  const [filterCat, setFilterCat] = useState('all')

  const totalSpent = useMemo(() =>
    expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount_converted, 0), [expenses])

  const byCategory = useMemo(() =>
    CATEGORIES.map(cat => ({
      ...cat,
      total: expenses.filter(e => e.category === cat.value && e.type === 'expense')
                     .reduce((s, e) => s + e.amount_converted, 0)
    })).filter(c => c.total > 0), [expenses])

  const filtered = useMemo(() =>
    filterCat === 'all' ? expenses : expenses.filter(e => e.category === filterCat), [expenses, filterCat])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!amount || !desc.trim()) return
    setSaving(true)
    const amountNum = parseFloat(amount)
    const rateNum = parseFloat(exchangeRate) || 1
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }
    const { data, error } = await supabase.from('expenses').insert({
      trip_id: trip.id,
      category,
      description: desc.trim(),
      amount: amountNum,
      currency,
      exchange_rate: rateNum,
      amount_converted: amountNum * rateNum,
      date,
      type,
    }).select().single()
    if (!error && data) {
      setExpenses(prev => [data, ...prev])
      setShowAdd(false)
      setDesc(''); setAmount(''); setExchangeRate('1')
    }
    setSaving(false)
  }

  async function deleteExpense(id: string) {
    await supabase.from('expenses').delete().eq('id', id)
    setExpenses(prev => prev.filter(e => e.id !== id))
  }

  const budgetPct = trip.budget_total ? Math.min((totalSpent / trip.budget_total) * 100, 100) : null
  const budgetColor = budgetPct == null ? '#4a9eff' : budgetPct > 90 ? '#ff6b6b' : budgetPct > 70 ? '#ffaa55' : '#4ecf8a'

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f] overflow-hidden">
      {/* Topbar */}
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5 gap-3 flex-shrink-0">
        <h1 className="font-serif text-[15px] text-[#f0ede8] flex-1">Gastos</h1>
        <button onClick={() => setShowAdd(true)}
          className="px-3 py-1.5 bg-[#c8a96e] text-[#1a1209] rounded-lg text-[11px] font-medium hover:bg-[#e8c98e] transition-colors">
          + Lançar gasto
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-5 py-5 flex flex-col gap-5">

          {/* Cards de resumo */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#161616] border border-white/7 rounded-2xl p-4">
              <p className="text-[11px] text-[#9e9b96] mb-1">Total gasto</p>
              <p className="text-[20px] font-medium text-[#f0ede8]">{fmt(totalSpent, trip.currency)}</p>
              {trip.budget_total && (
                <p className="text-[10px] text-[#5e5c58] mt-0.5">de {fmt(trip.budget_total, trip.currency)}</p>
              )}
            </div>
            <div className="bg-[#161616] border border-white/7 rounded-2xl p-4">
              <p className="text-[11px] text-[#9e9b96] mb-1">Lançamentos</p>
              <p className="text-[20px] font-medium text-[#f0ede8]">{expenses.length}</p>
              <p className="text-[10px] text-[#5e5c58] mt-0.5">{expenses.filter(e => e.type === 'expense').length} despesas</p>
            </div>
          </div>

          {/* Barra de orçamento */}
          {trip.budget_total && budgetPct !== null && (
            <div className="bg-[#161616] border border-white/7 rounded-2xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] text-[#9e9b96]">Orçamento utilizado</span>
                <span className="text-[11px] font-medium" style={{ color: budgetColor }}>{budgetPct.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-[#252525] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${budgetPct}%`, background: budgetColor }} />
              </div>
              <p className="text-[10px] text-[#5e5c58] mt-1.5">
                Restam {fmt(Math.max(0, trip.budget_total - totalSpent), trip.currency)}
              </p>
            </div>
          )}

          {/* Por categoria */}
          {byCategory.length > 0 && (
            <div className="bg-[#161616] border border-white/7 rounded-2xl p-4">
              <p className="text-[11px] text-[#9e9b96] mb-3">Por categoria</p>
              <div className="flex flex-col gap-2">
                {byCategory.sort((a, b) => b.total - a.total).map(cat => (
                  <div key={cat.value} className="flex items-center gap-3">
                    <span className="text-[13px] w-5">{cat.icon}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-[#9e9b96]">{cat.label}</span>
                        <span className="text-[#f0ede8]">{fmt(cat.total, trip.currency)}</span>
                      </div>
                      <div className="h-1 bg-[#252525] rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${totalSpent ? (cat.total / totalSpent) * 100 : 0}%`, background: cat.color }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lista de lançamentos */}
          {expenses.length > 0 && (
            <div>
              {/* Filtros */}
              <div className="flex gap-2 mb-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                <button onClick={() => setFilterCat('all')}
                  className={`flex-shrink-0 px-3 py-1 rounded-full text-[11px] border transition-all ${filterCat === 'all' ? 'bg-[#c8a96e] border-[#c8a96e] text-[#1a1209] font-medium' : 'border-white/7 text-[#9e9b96] hover:text-[#f0ede8]'}`}>
                  Todos
                </button>
                {CATEGORIES.map(cat => (
                  <button key={cat.value} onClick={() => setFilterCat(cat.value)}
                    className={`flex-shrink-0 px-3 py-1 rounded-full text-[11px] border transition-all ${filterCat === cat.value ? 'border-transparent text-[#1a1209] font-medium' : 'border-white/7 text-[#9e9b96] hover:text-[#f0ede8]'}`}
                    style={filterCat === cat.value ? { background: cat.color, borderColor: cat.color } : {}}>
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>

              <div className="bg-[#161616] border border-white/7 rounded-2xl overflow-hidden">
                {filtered.map((exp, i) => {
                  const cat = catInfo(exp.category)
                  return (
                    <div key={exp.id} className={`group flex items-center gap-3 px-4 py-3 hover:bg-white/3 transition-colors ${i < filtered.length - 1 ? 'border-b border-white/5' : ''}`}>
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-[14px] flex-shrink-0"
                        style={{ background: `${cat.color}15` }}>
                        {cat.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] text-[#f0ede8] truncate">{exp.description ?? cat.label}</p>
                        <p className="text-[10px] text-[#5e5c58]">{exp.date ?? ''} · {cat.label}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-[13px] font-medium ${exp.type === 'income' ? 'text-[#4ecf8a]' : 'text-[#f0ede8]'}`}>
                          {exp.type === 'income' ? '+' : '-'}{fmt(exp.amount, exp.currency)}
                        </p>
                        {exp.currency !== trip.currency && (
                          <p className="text-[10px] text-[#5e5c58]">≈ {fmt(exp.amount_converted, trip.currency)}</p>
                        )}
                      </div>
                      <button onClick={() => deleteExpense(exp.id)}
                        className="opacity-0 group-hover:opacity-100 text-[#5e5c58] hover:text-[#ff6b6b] transition-all ml-2 text-[14px]">
                        ×
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {expenses.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#161616] border border-white/7 flex items-center justify-center text-2xl mb-4">💳</div>
              <h2 className="text-[14px] font-medium text-[#f0ede8] mb-1">Nenhum gasto lançado</h2>
              <p className="text-[12px] text-[#5e5c58] mb-5">Registre suas despesas para acompanhar o orçamento.</p>
              <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors">
                + Lançar gasto
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[14px] font-medium text-[#f0ede8]">Lançar gasto</h2>
              <button onClick={() => setShowAdd(false)} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg">×</button>
            </div>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              {/* Tipo */}
              <div className="flex gap-2">
                {(['expense', 'income'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setType(t)}
                    className={`flex-1 py-2 rounded-xl text-[12px] border transition-all ${type === t ? (t === 'expense' ? 'bg-[#ff6b6b]/15 border-[#ff6b6b]/40 text-[#ff6b6b]' : 'bg-[#4ecf8a]/15 border-[#4ecf8a]/40 text-[#4ecf8a]') : 'border-white/7 text-[#9e9b96]'}`}>
                    {t === 'expense' ? '− Despesa' : '+ Receita'}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Descrição *</label>
                <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Ex: Almoço no centro…" required autoFocus
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Valor *</label>
                  <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" required step="0.01" min="0"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Moeda</label>
                  <select value={currency} onChange={e => setCurrency(e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50">
                    {['BRL','USD','EUR','GBP','ARS','CLP'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {currency !== trip.currency && (
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Taxa de câmbio (1 {currency} = ? {trip.currency})</label>
                  <input type="number" value={exchangeRate} onChange={e => setExchangeRate(e.target.value)} step="0.0001" min="0"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50" />
                </div>
              )}

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-2">Categoria</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CATEGORIES.map(cat => (
                    <button key={cat.value} type="button" onClick={() => setCategory(cat.value)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[10px] transition-all ${category === cat.value ? 'border-transparent text-[#1a1209] font-medium' : 'border-white/7 text-[#9e9b96]'}`}
                      style={category === cat.value ? { background: cat.color } : {}}>
                      <span>{cat.icon}</span>{cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Data</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
              </div>

              <div className="flex gap-3 mt-1">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-white/10 rounded-xl text-[12px] text-[#9e9b96]">Cancelar</button>
                <button type="submit" disabled={saving || !desc.trim() || !amount} className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] disabled:opacity-50">
                  {saving ? 'Salvando…' : 'Lançar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
