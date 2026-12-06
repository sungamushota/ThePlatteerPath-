import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { ServicesClient } from './services-client'

interface PageProps {
  params: Promise<{ slug: string }>
}

interface Operator {
  id: string
  business_name: string
  slug: string
  logo_url: string | null
  event_guest_threshold: number
}

export default async function BookingPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('operators')
    .select('id, business_name, slug, logo_url, event_guest_threshold')
    .eq('slug', slug)
    .single()

  if (error || !data) {
    notFound()
  }

  const operator = data as Operator

  return (
    <ServicesClient
      operator={{
        id: operator.id,
        business_name: operator.business_name,
        slug: operator.slug,
        logo_url: operator.logo_url,
        event_guest_threshold: operator.event_guest_threshold ?? 50,
      }}
    />
  )
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data } = await supabase
    .from('operators')
    .select('business_name')
    .eq('slug', slug)
    .single()

  const operator = data as { business_name: string } | null

  return {
    title: operator
      ? `Services — ${operator.business_name}`
      : 'Catering Services',
    description: 'Explore catering services, cooking classes, and more',
  }
}
