import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: trip } = await supabase.from('trips').select('id').eq('id', id).eq('user_id', user.id).single()
  if (!trip) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Verificar se já existe share ativo para essa trip
  const { data: existing } = await supabase
    .from('trip_shares')
    .select('token')
    .eq('trip_id', id)
    .is('expires_at', null)
    .single()

  if (existing) return NextResponse.json({ token: existing.token })

  const { data } = await supabase
    .from('trip_shares')
    .insert({ trip_id: id, permission: 'view' })
    .select('token')
    .single()

  return NextResponse.json({ token: data?.token })
}
