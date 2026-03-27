import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import RoteiroClient from './roteiro-client'

export default async function RoteiroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trip } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!trip) redirect('/dashboard')

  const { data: days } = await supabase
    .from('trip_days')
    .select('*')
    .eq('trip_id', id)
    .order('sort_order')

  const { data: stops } = await supabase
    .from('stops')
    .select('*')
    .eq('trip_id', id)
    .order('sort_order')

  return (
    <RoteiroClient
      trip={trip}
      initialDays={days ?? []}
      initialStops={stops ?? []}
    />
  )
}
