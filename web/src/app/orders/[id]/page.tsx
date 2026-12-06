'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DashboardNav } from '@/components/dashboard-nav'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowLeft,
  Loader2,
  Truck,
  Package,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
} from 'lucide-react'

interface Order {
  id: string
  order_number: string
  status: string
  customer_name: string
  customer_email: string
  customer_phone: string
  subtotal: number
  delivery_fee: number
  total: number
  fulfillment_method: string
  fulfillment_date: string
  delivery_address: string | null
  notes: string | null
  created_at: string
  paid_at: string | null
}

interface OrderItem {
  id: string
  name: string
  quantity: number
  unit_price: number
  line_total: number
}

const STATUS_COLORS: Record<string, string> = {
  pending_payment: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  fulfilled: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<OrderItem[]>([])
  const [businessName, setBusinessName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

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

      const { data: orderData } = await supabase
        .from('orders')
        .select('id, order_number, status, customer_name, customer_email, customer_phone, subtotal, delivery_fee, total, fulfillment_method, fulfillment_date, delivery_address, notes, created_at, paid_at')
        .eq('id', id)
        .eq('operator_id', user.id)
        .single()

      if (!orderData) { router.push('/orders'); return }
      setOrder(orderData as Order)

      const { data: itemsData } = await supabase
        .from('order_items')
        .select('id, name, quantity, unit_price, line_total')
        .eq('order_id', id)

      setItems((itemsData as OrderItem[]) || [])
      setIsLoading(false)
    }
    load()
  }, [id, router])

  async function updateStatus(newStatus: string) {
    if (!order) return
    setIsUpdating(true)

    const supabase = createClient()
    await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', order.id)

    setOrder({ ...order, status: newStatus })
    setIsUpdating(false)
  }

  if (isLoading || !order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <Loader2 className="h-6 w-6 animate-spin text-gold-500" />
      </div>
    )
  }

  const formattedDate = new Date(order.fulfillment_date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-cream">
      <DashboardNav businessName={businessName} />

      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link
          href="/orders"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-stone-900">
              Order #{order.order_number}
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              Placed {new Date(order.created_at).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${
            STATUS_COLORS[order.status] || 'bg-stone-100 text-stone-600'
          }`}>
            {order.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="space-y-4">
          {/* Customer info */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-stone-400">
              Customer
            </h2>
            <p className="font-medium text-stone-900">{order.customer_name}</p>
            <div className="mt-2 space-y-1.5">
              <a href={`mailto:${order.customer_email}`} className="flex items-center gap-2 text-sm text-stone-500 hover:text-gold-600">
                <Mail className="h-4 w-4" />
                {order.customer_email}
              </a>
              <a href={`tel:${order.customer_phone}`} className="flex items-center gap-2 text-sm text-stone-500 hover:text-gold-600">
                <Phone className="h-4 w-4" />
                {order.customer_phone}
              </a>
            </div>
          </div>

          {/* Fulfillment */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-stone-400">
              Fulfillment
            </h2>
            <div className="flex items-center gap-3">
              {order.fulfillment_method === 'delivery' ? (
                <Truck className="h-5 w-5 text-gold-500" />
              ) : (
                <Package className="h-5 w-5 text-gold-500" />
              )}
              <div>
                <p className="font-medium text-stone-900 capitalize">
                  {order.fulfillment_method}
                </p>
                <div className="flex items-center gap-1.5 text-sm text-stone-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {formattedDate}
                </div>
              </div>
            </div>
            {order.delivery_address && (
              <div className="mt-3 flex items-start gap-2 text-sm text-stone-500">
                <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                {order.delivery_address}
              </div>
            )}
            {order.notes && (
              <div className="mt-3 flex items-start gap-2 text-sm text-stone-500">
                <FileText className="h-4 w-4 mt-0.5 flex-shrink-0" />
                {order.notes}
              </div>
            )}
          </div>

          {/* Items */}
          <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
            <h2 className="px-5 pt-5 pb-3 text-sm font-medium uppercase tracking-wide text-stone-400">
              Items
            </h2>
            <div className="divide-y divide-stone-100">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between px-5 py-3">
                  <span className="text-stone-700">
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-medium text-stone-900">
                    ${item.line_total.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-stone-200 px-5 py-4 space-y-1">
              <div className="flex justify-between text-sm text-stone-500">
                <span>Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              {order.delivery_fee > 0 && (
                <div className="flex justify-between text-sm text-stone-500">
                  <span>Delivery fee</span>
                  <span>${order.delivery_fee.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-stone-900 pt-1">
                <span>Total</span>
                <span>${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            {order.status === 'confirmed' && (
              <Button
                onClick={() => updateStatus('fulfilled')}
                disabled={isUpdating}
                className="flex-1"
              >
                {isUpdating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Mark Fulfilled
              </Button>
            )}
            {(order.status === 'confirmed' || order.status === 'pending_payment') && (
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm('Cancel this order?')) updateStatus('cancelled')
                }}
                disabled={isUpdating}
                className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200"
              >
                <XCircle className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
