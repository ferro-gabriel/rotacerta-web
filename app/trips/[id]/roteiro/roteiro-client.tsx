'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

type Trip = { id: string; title: string; start_date: string | null; end_date: string | null }
type Day = { id: string; trip_id: string; date: string; label: string | null; color: string; sort_order: number }
type Stop = {
  id: string; trip_id: string; day_id: string; name: string; place_id: string | null
  lat: number | null; lng: number | null; arrival_time: string | null; duration_min: number | null
  category: string; notes: string | null; sort_order: number
}
type PlaceSuggestion = { place_id: string; description: string; structured_formatting: { main_text: string; secondary_text: string } }

const DAY_COLORS = ['#4a9eff', '#a78bfa', '#4ecf8a', '#ff6b6b', '#ffaa55', '#f472b6', '#38bdf8', '#fb923c']
const CATEGORIES = [
  { value: 'attraction', label: 'Atração',     icon: '🏛️' },
  { value: 'restaurant', label: 'Restaurante', icon: '🍽️' },
  { value: 'hotel',      label: 'Hotel',       icon: '🏨' },
  { value: 'airport',    label: 'Aeroporto',   icon: '✈️' },
  { value: 'transport',  label: 'Transporte',  icon: '🚆' },
  { value: 'other',      label: 'Outro',       icon: '📍' },
]

function catIcon(cat: string) { return CATEGORIES.find(c => c.value === cat)?.icon ?? '📍' }
function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
}

declare global {
  interface Window { google: typeof google; initMap: () => void }
}

export default function RoteiroClient({ trip, initialDays, initialStops }: {
  trip: Trip; initialDays: Day[]; initialStops: Stop[]
}) {
  const supabase = createClient()
  const mapRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapInstance = useRef<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<any[]>([])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const autocompleteRef = useRef<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const geocoderRef = useRef<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const placesRef = useRef<any>(null)

  const [days, setDays] = useState<Day[]>(initialDays)
  const [stops, setStops] = useState<Stop[]>(initialStops)
  const [activeDayId, setActiveDayId] = useState<string | null>(initialDays[0]?.id ?? null)
  const [mapReady, setMapReady] = useState(false)

  // Modal add day
  const [showAddDay, setShowAddDay] = useState(false)
  const [newDayDate, setNewDayDate] = useState('')
  const [newDayLabel, setNewDayLabel] = useState('')

  // Modal add stop
  const [showAddStop, setShowAddStop] = useState(false)
  const [stopQuery, setStopQuery] = useState('')
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null)
  const [newStopCategory, setNewStopCategory] = useState('attraction')
  const [newStopTime, setNewStopTime] = useState('')
  const [newStopDuration, setNewStopDuration] = useState('60')
  const [saving, setSaving] = useState(false)

  const activeDay = days.find(d => d.id === activeDayId)
  const dayStops = stops.filter(s => s.day_id === activeDayId).sort((a, b) => a.sort_order - b.sort_order)

  // Carregar Google Maps
  useEffect(() => {
    if (window.google?.maps) { initializeMap(); return }
    window.initMap = () => { initializeMap() }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY}&libraries=places&callback=initMap`
    script.async = true
    document.head.appendChild(script)
  }, [])

  function initializeMap() {
    if (!mapRef.current) return
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: 48.8566, lng: 2.3522 },
      zoom: 12,
      styles: darkMapStyles,
      disableDefaultUI: true,
      zoomControl: true,
    })
    mapInstance.current = map
    autocompleteRef.current = new window.google.maps.places.AutocompleteService()
    geocoderRef.current = new window.google.maps.Geocoder()
    placesRef.current = new window.google.maps.places.PlacesService(map)
    setMapReady(true)
  }

  // Atualizar marcadores no mapa
  useEffect(() => {
    if (!mapReady || !mapInstance.current) return
    markersRef.current.forEach(m => m.setMap(null))
    markersRef.current = []

    const visibleStops = stops.filter(s => s.lat && s.lng && s.day_id === activeDayId)
    if (visibleStops.length === 0) return

    const bounds = new window.google.maps.LatLngBounds()
    visibleStops.forEach((stop, i) => {
      const day = days.find(d => d.id === stop.day_id)
      const marker = new window.google.maps.Marker({
        position: { lat: stop.lat!, lng: stop.lng! },
        map: mapInstance.current!,
        title: stop.name,
        label: { text: String(i + 1), color: '#fff', fontSize: '11px', fontWeight: 'bold' },
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 14,
          fillColor: day?.color ?? '#c8a96e',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 1.5,
        },
      })
      markersRef.current.push(marker)
      bounds.extend({ lat: stop.lat!, lng: stop.lng! })
    })

    if (visibleStops.length === 1) {
      mapInstance.current!.setCenter({ lat: visibleStops[0].lat!, lng: visibleStops[0].lng! })
      mapInstance.current!.setZoom(14)
    } else {
      mapInstance.current!.fitBounds(bounds, 60)
    }
  }, [mapReady, stops, activeDayId, days])

  // Autocomplete de lugares
  const searchPlaces = useCallback((query: string) => {
    if (!autocompleteRef.current || query.length < 2) { setSuggestions([]); return }
    autocompleteRef.current.getPlacePredictions({ input: query }, (preds: PlaceSuggestion[] | null) => {
      setSuggestions((preds ?? []) as PlaceSuggestion[])
    })
  }, [])

  useEffect(() => {
    const t = setTimeout(() => searchPlaces(stopQuery), 300)
    return () => clearTimeout(t)
  }, [stopQuery, searchPlaces])

  async function addDay(e: React.FormEvent) {
    e.preventDefault()
    if (!newDayDate) return
    setSaving(true)
    const color = DAY_COLORS[days.length % DAY_COLORS.length]
    const { data, error } = await supabase.from('trip_days').insert({
      trip_id: trip.id, date: newDayDate, label: newDayLabel.trim() || null, color, sort_order: days.length,
    }).select().single()
    if (!error && data) {
      setDays(prev => [...prev, data])
      setActiveDayId(data.id)
      setShowAddDay(false); setNewDayDate(''); setNewDayLabel('')
    }
    setSaving(false)
  }

  async function addStop(e: React.FormEvent) {
    e.preventDefault()
    if (!activeDayId) return
    setSaving(true)

    let lat: number | null = null
    let lng: number | null = null
    let name = stopQuery
    let place_id: string | null = null

    if (selectedPlace) {
      place_id = selectedPlace.place_id
      name = selectedPlace.structured_formatting.main_text
      // Buscar coordenadas via Places Service
      await new Promise<void>(resolve => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        placesRef.current?.getDetails({ placeId: selectedPlace.place_id, fields: ['geometry'] }, (result: any) => {
          if (result?.geometry?.location) {
            lat = result.geometry.location.lat()
            lng = result.geometry.location.lng()
          }
          resolve()
        })
      })
    } else if (stopQuery && geocoderRef.current) {
      await new Promise<void>(resolve => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        geocoderRef.current!.geocode({ address: stopQuery }, (results: any) => {
          if (results?.[0]?.geometry?.location) {
            lat = results[0].geometry.location.lat()
            lng = results[0].geometry.location.lng()
          }
          resolve()
        })
      })
    }

    const { data, error } = await supabase.from('stops').insert({
      trip_id: trip.id, day_id: activeDayId, name, place_id, lat, lng,
      category: newStopCategory,
      arrival_time: newStopTime || null,
      duration_min: newStopDuration ? parseInt(newStopDuration) : null,
      sort_order: dayStops.length,
    }).select().single()

    if (!error && data) {
      setStops(prev => [...prev, data])
      setShowAddStop(false); setStopQuery(''); setSuggestions([]); setSelectedPlace(null)
      setNewStopTime(''); setNewStopDuration('60'); setNewStopCategory('attraction')
    }
    setSaving(false)
  }

  async function deleteStop(stopId: string) {
    await supabase.from('stops').delete().eq('id', stopId)
    setStops(prev => prev.filter(s => s.id !== stopId))
  }

  async function deleteDay(dayId: string) {
    await supabase.from('trip_days').delete().eq('id', dayId)
    const newDays = days.filter(d => d.id !== dayId)
    setDays(newDays); setStops(prev => prev.filter(s => s.day_id !== dayId))
    setActiveDayId(newDays[0]?.id ?? null)
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Painel esquerdo */}
      <div className="w-[320px] min-w-[320px] border-r border-white/7 flex flex-col bg-[#161616]">
        <div className="px-4 pt-4 pb-0">
          <h2 className="font-serif text-[18px] text-[#f0ede8]">{trip.title}</h2>
          <p className="text-[11px] text-[#9e9b96] mt-0.5 mb-3">
            {days.length} dia{days.length !== 1 ? 's' : ''} · {stops.length} parada{stops.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Abas de dias */}
        <div className="flex gap-2 px-3 pb-2 overflow-x-auto border-b border-white/7" style={{ scrollbarWidth: 'none' }}>
          {days.map((day, i) => (
            <button key={day.id} onClick={() => setActiveDayId(day.id)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-medium border transition-all ${activeDayId === day.id ? 'text-[#1a1209] border-transparent' : 'text-[#9e9b96] border-white/7 hover:text-[#f0ede8]'}`}
              style={activeDayId === day.id ? { background: day.color, borderColor: day.color } : {}}>
              Dia {i + 1}
            </button>
          ))}
          <button onClick={() => setShowAddDay(true)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] border border-dashed border-white/13 text-[#5e5c58] hover:border-[#c8a96e]/50 hover:text-[#c8a96e] transition-all">
            + Dia
          </button>
        </div>

        {activeDay && (
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/7">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ background: activeDay.color }} />
              <span className="text-[11px] text-[#9e9b96]">{formatDate(activeDay.date)}</span>
              {activeDay.label && <span className="text-[10px] px-2 py-0.5 rounded-full border border-white/7 text-[#5e5c58]">{activeDay.label}</span>}
            </div>
            <button onClick={() => deleteDay(activeDay.id)} className="text-[10px] text-[#5e5c58] hover:text-[#ff6b6b] transition-colors">Remover</button>
          </div>
        )}

        {/* Lista de paradas */}
        <div className="flex-1 overflow-y-auto">
          {!activeDayId && (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <p className="text-[12px] text-[#5e5c58]">Adicione um dia para começar.</p>
              <button onClick={() => setShowAddDay(true)} className="mt-3 text-[11px] text-[#c8a96e] hover:underline">+ Adicionar dia</button>
            </div>
          )}

          {activeDayId && dayStops.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <p className="text-[12px] text-[#5e5c58]">Nenhuma parada neste dia.</p>
              <button onClick={() => setShowAddStop(true)} className="mt-3 text-[11px] text-[#c8a96e] hover:underline">+ Adicionar parada</button>
            </div>
          )}

          {dayStops.map((stop, i) => (
            <div key={stop.id} className="group">
              <div className="flex items-start gap-3 px-4 py-3 hover:bg-white/3 transition-colors border-l-2 border-transparent hover:border-l-[#c8a96e]/40">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium flex-shrink-0 mt-0.5"
                  style={{ background: activeDay ? `${activeDay.color}20` : '#1e1e1e', color: activeDay?.color ?? '#9e9b96' }}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px]">{catIcon(stop.category)}</span>
                    <span className="text-[13px] font-medium text-[#f0ede8] truncate">{stop.name}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    {stop.arrival_time && <span className="text-[11px] text-[#9e9b96]">{stop.arrival_time.slice(0, 5)}</span>}
                    {stop.duration_min && <span className="text-[10px] text-[#5e5c58]">{stop.duration_min} min</span>}
                    {stop.lat && <span className="text-[10px] text-[#5e5c58]">📍</span>}
                  </div>
                </div>
                <button onClick={() => deleteStop(stop.id)}
                  className="opacity-0 group-hover:opacity-100 text-[#5e5c58] hover:text-[#ff6b6b] transition-all text-[13px] flex-shrink-0 mt-0.5">×</button>
              </div>
              {i < dayStops.length - 1 && <div className="pl-[52px] py-0.5"><div className="w-px h-3 bg-white/10 ml-3" /></div>}
            </div>
          ))}

          {activeDayId && (
            <div className="p-3 pt-2">
              <button onClick={() => setShowAddStop(true)}
                className="w-full py-2 border border-dashed border-white/10 rounded-xl text-[11px] text-[#5e5c58] hover:border-[#c8a96e]/40 hover:text-[#c8a96e] transition-all">
                + Adicionar parada
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mapa */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="w-full h-full" />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f0f0f]">
            <div className="text-[12px] text-[#5e5c58]">Carregando mapa…</div>
          </div>
        )}
      </div>

      {/* Modal Adicionar dia */}
      {showAddDay && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) setShowAddDay(false) }}>
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[14px] font-medium text-[#f0ede8]">Adicionar dia</h2>
              <button onClick={() => setShowAddDay(false)} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg">×</button>
            </div>
            <form onSubmit={addDay} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Data *</label>
                <input type="date" value={newDayDate} onChange={e => setNewDayDate(e.target.value)} required autoFocus
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Rótulo (opcional)</label>
                <input type="text" value={newDayLabel} onChange={e => setNewDayLabel(e.target.value)} placeholder="Ex: Montmartre, Dia de praia…"
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50" />
              </div>
              <div className="flex gap-3 mt-1">
                <button type="button" onClick={() => setShowAddDay(false)} className="flex-1 py-2.5 border border-white/10 rounded-xl text-[12px] text-[#9e9b96]">Cancelar</button>
                <button type="submit" disabled={saving || !newDayDate} className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] disabled:opacity-50">
                  {saving ? 'Salvando…' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Adicionar parada */}
      {showAddStop && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) { setShowAddStop(false); setSuggestions([]) } }}>
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[14px] font-medium text-[#f0ede8]">Adicionar parada</h2>
              <button onClick={() => { setShowAddStop(false); setSuggestions([]) }} className="text-[#5e5c58] hover:text-[#9e9b96] text-lg">×</button>
            </div>
            <form onSubmit={addStop} className="flex flex-col gap-3">
              <div className="relative">
                <label className="block text-[11px] text-[#9e9b96] mb-1.5">Buscar local *</label>
                <input
                  value={selectedPlace ? selectedPlace.structured_formatting.main_text : stopQuery}
                  onChange={e => { setStopQuery(e.target.value); setSelectedPlace(null) }}
                  placeholder="Ex: Torre Eiffel, Restaurante…"
                  required autoFocus
                  className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50"
                />
                {suggestions.length > 0 && !selectedPlace && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-[#1e1e1e] border border-white/10 rounded-xl overflow-hidden z-10 shadow-xl">
                    {suggestions.slice(0, 5).map(s => (
                      <button key={s.place_id} type="button"
                        onClick={() => { setSelectedPlace(s); setSuggestions([]) }}
                        className="w-full text-left px-3 py-2.5 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                        <p className="text-[12px] text-[#f0ede8]">{s.structured_formatting.main_text}</p>
                        <p className="text-[10px] text-[#5e5c58]">{s.structured_formatting.secondary_text}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] text-[#9e9b96] mb-2">Categoria</label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map(cat => (
                    <button key={cat.value} type="button" onClick={() => setNewStopCategory(cat.value)}
                      className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-[10px] transition-all ${newStopCategory === cat.value ? 'border-[#c8a96e]/50 bg-[#c8a96e]/10 text-[#c8a96e]' : 'border-white/7 text-[#9e9b96] hover:border-white/13'}`}>
                      <span className="text-base">{cat.icon}</span>{cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Horário</label>
                  <input type="time" value={newStopTime} onChange={e => setNewStopTime(e.target.value)}
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50 [color-scheme:dark]" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9e9b96] mb-1.5">Duração (min)</label>
                  <input type="number" value={newStopDuration} onChange={e => setNewStopDuration(e.target.value)} min="5" step="5"
                    className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] outline-none focus:border-[#c8a96e]/50" />
                </div>
              </div>

              <div className="flex gap-3 mt-1">
                <button type="button" onClick={() => { setShowAddStop(false); setSuggestions([]) }} className="flex-1 py-2.5 border border-white/10 rounded-xl text-[12px] text-[#9e9b96]">Cancelar</button>
                <button type="submit" disabled={saving || (!stopQuery.trim() && !selectedPlace)} className="flex-1 py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] disabled:opacity-50">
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

const darkMapStyles = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1e1e3a' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2e1a' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3948' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
]
