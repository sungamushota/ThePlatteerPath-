'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { DashboardNav } from '@/components/dashboard-nav'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Package, Truck, ShoppingBag } from 'lucide-react'

interface Order {
  id: string
  order_number: string
  status: string
  customer_name: string
  total: number
  fulfillment_method: string
  fulfillment_date: string
  created_at: string
}

const STATUS_COLORS: Record<string, string> = {
  pending_payment: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  fulfilled: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function OrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [businessName, setBusinessName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: op } = await supabase
        .from('operators')
        .select('business_name')
        .eq('id', user.id)
        .single()

      if (op) setBusinessName((op as { business_name: string }).business_name)

      const { data } = await supabase
        .from('orders')
        .select('id, order_number, status, customer_name, total, fulfillment_method, fulfillment_date, created_at')
        .eq('operator_id', user.id)
        .order('created_at', { ascending: false })

      setOrders((data as Order[]) || [])
      setIsLoading(false)
    }
    load()
  }, [router])

  const filtered = filter === 'all'
    ? orders
    : orders.filter((o) => o.status === filter)

  const counts = {
    all: orders.length,
    confirmed: orders.filter((o) => o.status === 'confirmed').length,
    fulfilled: orders.filter((o) => o.status === 'fulfilled').length,
    cancelled: orders.filter((o) => o.status === 'cancelled').length,
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <Loader2 className="h-6 w-6 animate-spin text-gold-500" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <DashboardNav businessName={businessName} />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="mb-6 font-display text-2xl font-semibold text-stone-900">
          Orders
        </h1>

        {/* Filters */}
        <div className="mb-6 flex gap-2 overflow-x-auto">
          {(['all', 'confirmed', 'fulfilled', 'cancelled'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                filter === f
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}{' '}
              ({counts[f]})
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 flex-shrink-0">
                  {order.fulfillment_method === 'delivery' ? (
                    <Truck className="h-5 w-5 text-stone-400" />
                  ) : (
                    <Package className="h-5 w-5 text-stone-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-stone-900">
                      #{order.order_number}
                    </h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      STATUS_COLORS[order.status] || 'bg-stone-100 text-stone-600'
                    }`}>
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500">
                    {order.customer_name} &middot;{' '}
                    {new Date(order.fulfillment_date + 'T00:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>

                <p className="font-display text-lg font-semibold text-stone-900 flex-shrink-0">
                  ${Number(order.total).toFixed(2)}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-50">
              <ShoppingBag className="h-8 w-8 text-stone-300" />
            </div>
            <p className="font-medium text-stone-600">No orders yet</p>
            <p className="mt-1 text-sm text-stone-400">
              Orders from your storefront will appear here
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
