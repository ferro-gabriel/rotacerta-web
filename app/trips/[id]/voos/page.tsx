import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import VoosClient from './voos-client'

export default async function VoosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trip } = await supabase.from('trips').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!trip) redirect('/dashboard')

  const { data: flights } = await supabase
    .from('flights')
    .select('*')
    .eq('trip_id', id)
    .order('departure_time', { ascending: true })

  return <VoosClient trip={trip} initialFlights={flights ?? []} />
}
