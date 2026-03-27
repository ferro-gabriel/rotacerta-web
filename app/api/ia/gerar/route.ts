import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { trip_id, destination, start_date, end_date, interests, transport_prefs, budget } = body

  if (!trip_id || !destination) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const days = start_date && end_date
    ? Math.round((new Date(end_date).getTime() - new Date(start_date).getTime()) / 86400000) + 1
    : 3

  const prompt = `Crie um roteiro de viagem detalhado para ${destination} com ${days} dia(s).
${interests ? `Interesses: ${interests}` : ''}
${transport_prefs ? `Transporte preferido: ${transport_prefs}` : ''}
${budget ? `Orçamento aproximado: ${budget}` : ''}
${start_date ? `Data de início: ${start_date}` : ''}

Retorne APENAS um JSON válido neste formato exato:
{
  "days": [
    {
      "date": "YYYY-MM-DD",
      "label": "Nome do bairro ou tema do dia",
      "stops": [
        {
          "name": "Nome do local",
          "category": "attraction|restaurant|hotel|airport|transport|other",
          "arrival_time": "HH:MM",
          "duration_min": 90,
          "notes": "Dica opcional sobre o local"
        }
      ]
    }
  ]
}`

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      max_tokens: 2000,
    })

    const result = JSON.parse(completion.choices[0].message.content ?? '{}')
    const DAY_COLORS = ['#4a9eff', '#a78bfa', '#4ecf8a', '#ff6b6b', '#ffaa55', '#f472b6', '#38bdf8', '#fb923c']

    // Salvar no banco
    const createdDays = []
    for (let i = 0; i < result.days.length; i++) {
      const d = result.days[i]
      const date = d.date ?? (start_date
        ? new Date(new Date(start_date).getTime() + i * 86400000).toISOString().slice(0, 10)
        : new Date(Date.now() + i * 86400000).toISOString().slice(0, 10))

      const { data: dayData } = await supabase.from('trip_days').insert({
        trip_id, date, label: d.label ?? null, color: DAY_COLORS[i % DAY_COLORS.length], sort_order: i,
      }).select().single()

      if (dayData) {
        const stopsToInsert = (d.stops ?? []).map((s: Record<string, unknown>, j: number) => ({
          trip_id, day_id: dayData.id, name: s.name, category: s.category ?? 'other',
          arrival_time: s.arrival_time ?? null, duration_min: s.duration_min ?? null,
          notes: s.notes ?? null, sort_order: j,
        }))
        const { data: stopsData } = await supabase.from('stops').insert(stopsToInsert).select()
        createdDays.push({ ...dayData, stops: stopsData ?? [] })
      }
    }

    return NextResponse.json({ days: createdDays })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Falha ao gerar roteiro' }, { status: 500 })
  }
}
