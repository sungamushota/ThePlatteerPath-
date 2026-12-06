import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Users,
  FileText,
  ShoppingBag,
  DollarSign,
  ChevronRight,
  ExternalLink,
  Copy,
} from 'lucide-react'
import { CopyButton } from '@/components/ui/copy-button'
import { DashboardNav } from '@/components/dashboard-nav'

interface Operator {
  id: string
  business_name: string
  slug: string
  ordering_enabled: boolean
}

interface Inquiry {
  id: string
  event_date: string
  guest_count: number
  event_type: string
  status: string
  created_at: string
  clients: { name: string }[] | { name: string } | null
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: operatorData } = await supabase
    .from('operators')
    .select('id, business_name, slug, ordering_enabled')
    .eq('id', user.id)
    .single()

  if (!operatorData) {
    redirect('/onboarding')
  }

  const operator = operatorData as Operator

  const { count: newInquiriesCount } = await supabase
    .from('inquiries')
    .select('*', { count: 'exact', head: true })
    .eq('operator_id', user.id)
    .eq('status', 'new')

  const { count: totalClientsCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .eq('operator_id', user.id)

  const { count: activeOrdersCount } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('operator_id', user.id)
    .eq('status', 'confirmed')

  const { data: recentInquiriesData } = await supabase
    .from('inquiries')
    .select(
      `
      id,
      event_date,
      guest_count,
      event_type,
      status,
      created_at,
      clients (
        name
      )
    `
    )
    .eq('operator_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const recentInquiries = (recentInquiriesData || []) as Inquiry[]

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
  const bookingLink = `${appUrl}/book/${operator.slug}`
  const storefrontLink = `${appUrl}/order/${operator.slug}`

  const statCards = [
    {
      label: 'New Inquiries',
      value: newInquiriesCount || 0,
      icon: FileText,
      bg: 'bg-gold-50',
      iconColor: 'text-gold-600',
      ring: 'hover:ring-gold-100',
      href: '/inquiries?status=new',
    },
    {
      label: 'Active Orders',
      value: activeOrdersCount || 0,
      icon: ShoppingBag,
      bg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      ring: 'hover:ring-emerald-100',
      href: '/orders',
    },
    {
      label: 'Total Clients',
      value: totalClientsCount || 0,
      icon: Users,
      bg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      ring: 'hover:ring-blue-100',
      href: '/clients',
    },
    {
      label: 'Revenue This Month',
      value: '$0',
      icon: DollarSign,
      bg: 'bg-violet-50',
      iconColor: 'text-violet-600',
      ring: 'hover:ring-violet-100',
      href: '#',
    },
  ]

  return (
    <div className="min-h-screen bg-cream">
      <DashboardNav businessName={operator.business_name} />

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="font-display text-2xl font-semibold text-stone-900">
            Welcome back
          </h1>
          <p className="mt-1 text-stone-600">
            Here&apos;s what&apos;s happening with {operator.business_name}
          </p>
        </div>

        {/* Links Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {/* Booking Link */}
          <div className="rounded-2xl border border-gold-200 bg-gradient-to-r from-gold-50 to-gold-100 p-5 shadow-sm">
            <h2 className="mb-1 font-display text-base font-semibold text-gold-900">
              Booking Link
            </h2>
            <p className="mb-3 text-xs text-gold-700/70">
              Share to receive catering inquiries
            </p>
            <div className="flex items-center gap-2">
              <code className="truncate rounded-lg border border-gold-200/50 bg-white/80 px-3 py-2 font-mono text-xs text-gold-800 flex-1">
                {bookingLink}
              </code>
              <CopyButton text={bookingLink} />
              <Link
                href={`/book/${operator.slug}`}
                target="_blank"
                className="rounded-lg p-2 text-gold-600 hover:bg-gold-200/50"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Storefront Link */}
          <div className={`rounded-2xl border p-5 shadow-sm ${
            operator.ordering_enabled
              ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-emerald-100'
              : 'border-stone-200 bg-gradient-to-r from-stone-50 to-stone-100'
          }`}>
            <div className="flex items-center gap-2 mb-1">
              <h2 className={`font-display text-base font-semibold ${
                operator.ordering_enabled ? 'text-emerald-900' : 'text-stone-700'
              }`}>
                Storefront Link
              </h2>
              {!operator.ordering_enabled && (
                <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-500">
                  Off
                </span>
              )}
            </div>
            <p className={`mb-3 text-xs ${
              operator.ordering_enabled ? 'text-emerald-700/70' : 'text-stone-500'
            }`}>
              {operator.ordering_enabled
                ? 'Customers can order directly from your menu'
                : 'Enable ordering in Settings to activate'}
            </p>
            <div className="flex items-center gap-2">
              <code className={`truncate rounded-lg border px-3 py-2 font-mono text-xs flex-1 ${
                operator.ordering_enabled
                  ? 'border-emerald-200/50 bg-white/80 text-emerald-800'
                  : 'border-stone-200/50 bg-white/80 text-stone-500'
              }`}>
                {storefrontLink}
              </code>
              <CopyButton text={storefrontLink} />
              <Link
                href={`/order/${operator.slug}`}
                target="_blank"
                className={`rounded-lg p-2 ${
                  operator.ordering_enabled
                    ? 'text-emerald-600 hover:bg-emerald-200/50'
                    : 'text-stone-400 hover:bg-stone-200/50'
                }`}
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Link key={stat.label} href={stat.href}>
              <div
                className={`rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-stone-200/50 hover:ring-2 ${stat.ring}`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg}`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-stone-900">
                      {stat.value}
                    </p>
                    <p className="text-sm text-stone-600">{stat.label}</p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Recent Inquiries */}
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-md">
          <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
            <h2 className="font-display text-lg font-semibold text-stone-900">
              Recent Inquiries
            </h2>
            <Link
              href="/inquiries"
              className="text-sm font-medium text-gold-600 transition-colors hover:text-gold-700"
            >
              View all
            </Link>
          </div>

          {recentInquiries.length > 0 ? (
            <div className="divide-y divide-stone-50">
              {recentInquiries.map((inquiry) => (
                <Link
                  key={inquiry.id}
                  href={`/inquiries/${inquiry.id}`}
                  className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-stone-50/50"
                >
                  <div>
                    <p className="font-medium text-stone-900">
                      {Array.isArray(inquiry.clients)
                        ? inquiry.clients[0]?.name
                        : inquiry.clients?.name || 'Unknown'}
                    </p>
                    <p className="mt-0.5 text-sm text-stone-400">
                      {new Date(inquiry.event_date).toLocaleDateString(
                        'en-US',
                        { month: 'short', day: 'numeric' }
                      )}{' '}
                      · {inquiry.guest_count} guests · {inquiry.event_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        inquiry.status === 'new'
                          ? 'bg-gold-50 text-gold-700 ring-1 ring-gold-200'
                          : inquiry.status === 'booked'
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-stone-50 text-stone-600 ring-1 ring-stone-200'
                      }`}
                    >
                      {inquiry.status}
                    </span>
                    <ChevronRight className="h-4 w-4 text-stone-300" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-6 py-16 text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-50">
                <FileText className="h-8 w-8 text-stone-300" />
              </div>
              <p className="font-medium text-stone-600">No inquiries yet</p>
              <p className="mt-1 text-sm text-stone-400">
                Share your booking link to start receiving inquiries
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
