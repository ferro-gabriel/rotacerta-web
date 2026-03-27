import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import GastosClient from './gastos-client'

export default async function GastosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trip } = await supabase.from('trips').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!trip) redirect('/dashboard')

  const { data: expenses } = await supabase
    .from('expenses')
    .select('*')
    .eq('trip_id', id)
    .order('date', { ascending: false })

  return <GastosClient trip={trip} initialExpenses={expenses ?? []} />
}
