import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { StorefrontClient } from './storefront-client'

interface Operator {
  id: string
  business_name: string
  slug: string
  logo_url: string | null
  ordering_enabled: boolean
  delivery_enabled: boolean
  delivery_fee: number
  pickup_enabled: boolean
  minimum_lead_time_hours: number
  order_notes_placeholder: string
  phone: string | null
}

interface MenuItemRow {
  id: string
  name: string
  default_price: number
  description: string | null
  photo_url: string | null
  serves_min: number | null
  serves_max: number | null
  dietary_tags: string[] | null
}

interface MenuItem {
  id: string
  name: string
  price: number
  description: string | null
  photo_url: string | null
  serves_min: number | null
  serves_max: number | null
  dietary_tags: string[]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('operators')
    .select('business_name')
    .eq('slug', slug)
    .single()

  if (!data) return { title: 'Not Found' }
  return {
    title: `${(data as { business_name: string }).business_name} — Order Online`,
  }
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: operatorData } = await supabase
    .from('operators')
    .select(
      'id, business_name, slug, logo_url, ordering_enabled, delivery_enabled, delivery_fee, pickup_enabled, minimum_lead_time_hours, order_notes_placeholder, phone'
    )
    .eq('slug', slug)
    .single()

  if (!operatorData) notFound()

  const operator = operatorData as Operator

  if (!operator.ordering_enabled) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-6">
        <div className="max-w-md text-center">
          <h1 className="mb-3 font-display text-2xl font-semibold text-stone-900">
            {operator.business_name}
          </h1>
          <p className="mb-6 text-stone-600">
            Online ordering is not currently available.
          </p>
          <a
            href={`/book/${slug}`}
            className="inline-flex items-center justify-center rounded-full bg-gold-500 px-6 py-3 font-medium text-white hover:bg-gold-600 transition-colors"
          >
            Request a Catering Quote
          </a>
        </div>
      </div>
    )
  }

  const { data: menuData } = await supabase
    .from('menu_items')
    .select('id, name, default_price, description, photo_url, serves_min, serves_max, dietary_tags')
    .eq('operator_id', operator.id)
    .eq('active', true)
    .eq('available', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  const rows = (menuData || []) as MenuItemRow[]
  const items: MenuItem[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    price: Number(r.default_price),
    description: r.description,
    photo_url: r.photo_url,
    serves_min: r.serves_min,
    serves_max: r.serves_max,
    dietary_tags: r.dietary_tags || [],
  }))

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-6">
        <div className="max-w-md text-center">
          <h1 className="mb-3 font-display text-2xl font-semibold text-stone-900">
            {operator.business_name}
          </h1>
          <p className="mb-6 text-stone-600">
            We&apos;re not currently accepting orders. Check back soon.
          </p>
          <a
            href={`/book/${slug}`}
            className="inline-flex items-center justify-center rounded-full bg-gold-500 px-6 py-3 font-medium text-white hover:bg-gold-600 transition-colors"
          >
            Request a Catering Quote
          </a>
        </div>
      </div>
    )
  }

  return (
    <StorefrontClient
      operator={operator}
      items={items}
    />
  )
}
