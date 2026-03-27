'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

type Trip = { id: string; title: string }
type Doc = {
  id: string; trip_id: string; name: string; type: string
  storage_path: string; valid_date: string | null; amount: number | null
}

const DOC_TYPES = [
  { value: 'ticket',        label: 'Passagem',      icon: '🎫' },
  { value: 'boarding_pass', label: 'Boarding Pass',  icon: '🛂' },
  { value: 'reservation',   label: 'Reserva',        icon: '🏨' },
  { value: 'other',         label: 'Outro',          icon: '📄' },
]

function typeInfo(v: string) { return DOC_TYPES.find(d => d.value === v) ?? DOC_TYPES[3] }

export default function DocumentosClient({ trip, initialDocuments }: { trip: Trip; initialDocuments: Doc[] }) {
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [docs, setDocs] = useState<Doc[]>(initialDocuments)
  const [showAdd, setShowAdd] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [docName, setDocName] = useState('')
  const [docType, setDocType] = useState('other')
  const [docDate, setDocDate] = useState('')
  const [docAmount, setDocAmount] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file || !docName.trim()) return
    setUploading(true); setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setUploading(false); return }

    const ext = file.name.split('.').pop()
    const path = `${user.id}/${trip.id}/${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(path, file)

    if (uploadError) {
      setError('Erro no upload. Verifique se o bucket "documents" existe no Supabase Storage.')
      setUploading(false); return
    }

    const { data, error: dbError } = await supabase.from('documents').insert({
      trip_id: trip.id,
      name: docName.trim(),
      type: docType,
      storage_path: path,
      valid_date: docDate || null,
      amount: docAmount ? parseFloat(docAmount) : null,
    }).select().single()

    if (!dbError && data) {
      setDocs(prev => [data, ...prev])
      setShowAdd(false); setDocName(''); setDocType('other'); setDocDate(''); setDocAmount(''); setFile(null)
    }
    setUploading(false)
  }

  async function deleteDoc(doc: Doc) {
    await supabase.storage.from('documents').remove([doc.storage_path])
    await supabase.from('documents').delete().eq('id', doc.id)
    setDocs(prev => prev.filter(d => d.id !== doc.id))
  }

  async function openDoc(doc: Doc) {
    const { data } = await supabase.storage.from('documents').createSignedUrl(doc.storage_path, 60)
    if (data?.signedUrl) window.open(data.signedUrl, '_blank')
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f0f0f] overflow-hidden">
      <div className="h-12 bg-[#161616] border-b border-white/7 flex items-center px-5 gap-3 flex-shrink-0">
        <h1 className="font-serif text-[15px] text-[#f0ede8] flex-1">Documentos</h1>
        <button onClick={() => setShowAdd(true)}
          className="px-3 py-1.5 bg-[#c8a96e] text-[#1a1209] rounded-lg text-[11px] font-medium hover:bg-[#e8c98e] transition-colors">
          + Upload
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#161616] border border-white/7 flex items-center justify-center text-2xl mb-4">📄</div>
            <h2 className="text-[14px] font-medium text-[#f0ede8] mb-1">Nenhum documento</h2>
            <p className="text-[12px] text-[#5e5c58] mb-5">Faça upload de passagens, reservas e boarding passes.</p>
            <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors">
              + Enviar documento
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl">
            {docs.map(doc => {
              const info = typeInfo(doc.type)
              return (
                <div key={doc.id} className="group bg-[#161616] border border-white/7 rounded-2xl p-4 hover:border-white/13 transition-all cursor-pointer"
                  onClick={() => openDoc(doc)}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-xl">{info.icon}</div>
                    <button onClick={e => { e.stopPropagation(); deleteDoc(doc) }}
                      className="opacity-0 group-hover:opacity-100 text-[#5e5c58] hover:text-[#ff6b6b] transition-all text-[16px]">×</button>
                  </div>
                  <p className="text-[12px] font-medium text-[#f0ede8] truncate mb-1">{doc.name}</p>
                  <p className="text-[10px] text-[#9e9b96]">{info.label}</p>
                  {doc.valid_date && <p className="text-[10px] text-[#5e5c58] mt-1">{new Date(doc.valid_date + 'T00:00:00').toLocaleDateString('pt-BR')}</p>}
                  <p className="text-[10px] text-[#c8a96e] mt-2 opacity-0 group-hover:opacity-100 transition-opacity">Clique para abrir →</p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[14px] font-medium text-[#f0ede8]">Enviar documento</h2>
              <button onClick={() => setShowAdd(false)} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg">×</button>
            </div>
            <form onSubmit={handleUpload} className="flex flex-col gap-3">
              {/* Área de upload */}
              <div
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${file ? 'border-[#c8a96e]/50 bg-[#c8a96e]/5' : 'border-white/10 hover:border-white/20'}`}>
                <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); if (!docName) setDocName(f.name.replace(/\.[^/.]+$/, '')) } }} />
                {file ? (
                  <div>
                    <p className="text-[13px] text-[#c8a96e] font-medium">{file.name}</p>
                    <p className="text-[10px] text-[#9e9b96] mt-1">{(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-2xl mb-2">📎</p>
                    <p className="text-[12px] text-[#9e9b96]">Clique para selecionar</p>
                    <p className="text-[10px] text-[#5e5c58] mt-1">PDF, JPG, PNG</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Nome *</label>
                <input value={docName} onChange={e => setDocName(e.target.value)} placeholder="Ex: Passagem GRU-CDG" required
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-2">Tipo</label>
                <div className="grid grid-cols-2 gap-2">
                  {DOC_TYPES.map(t => (
                    <button key={t.value} type="button" onClick={() => setDocType(t.value)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] transition-all ${docType === t.value ? 'border-[#c8a96e]/50 bg-[#c8a96e]/10 text-[#c8a96e]' : 'border-white/7 text-[#9e9b96]'}`}>
                      <span>{t.icon}</span>{t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Data de uso</label>
                  <input type="date" value={docDate} onChange={e => setDocDate(e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Valor pago</label>
                  <input type="number" value={docAmount} onChange={e => setDocAmount(e.target.value)} placeholder="0,00" step="0.01"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
                </div>
              </div>

              {error && <p className="text-[11px] text-[#ff6b6b]">{error}</p>}

              <div className="flex gap-3 mt-1">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-white/10 rounded-xl text-[12px] text-[#9e9b96]">Cancelar</button>
                <button type="submit" disabled={uploading || !file || !docName.trim()} className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] disabled:opacity-50">
                  {uploading ? 'Enviando…' : 'Enviar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
