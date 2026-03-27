import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DocumentosClient from './documentos-client'

export default async function DocumentosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: trip } = await supabase.from('trips').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!trip) redirect('/dashboard')

  const { data: documents } = await supabase
    .from('documents')
    .select('*')
    .eq('trip_id', id)
    .order('created_at' as any, { ascending: false })

  return <DocumentosClient trip={trip} initialDocuments={documents ?? []} />
}
