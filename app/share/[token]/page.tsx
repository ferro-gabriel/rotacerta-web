import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import ShareClient from './share-client'

type Trip = { id: string; title: string; start_date: string | null; end_date: string | null; currency: string }

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()

  const { data: share } = await supabase
    .from('trip_shares')
    .select('*, trips(*)')
    .eq('token', token)
    .single()

  if (!share) notFound()
  if (share.expires_at && new Date(share.expires_at) < new Date()) notFound()

  const trip = share.trips as unknown as Trip

  const { data: days } = await supabase
    .from('trip_days')
    .select('*')
    .eq('trip_id', trip.id)
    .order('sort_order')

  const { data: stops } = await supabase
    .from('stops')
    .select('*')
    .eq('trip_id', trip.id)
    .order('sort_order')

  return <ShareClient trip={trip} days={days ?? []} stops={stops ?? []} />
}
