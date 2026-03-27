import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import TripSidebar from './trip-sidebar'

export default async function TripLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trip } = await supabase
    .from('trips')
    .select('id, title, start_date, end_date')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!trip) redirect('/dashboard')

  return (
    <div className="flex h-screen bg-[#0f0f0f] overflow-hidden">
      <TripSidebar trip={trip} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  )
}
