import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, Clock, Truck, Package } from 'lucide-react'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('operators')
    .select('business_name')
    .eq('slug', slug)
    .single()

  if (!data) return { title: 'Order Confirmation' }
  return {
    title: `Order Confirmed - ${(data as { business_name: string }).business_name}`,
  }
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>
}) {
  const { slug, orderId } = await params
  const supabase = await createClient()

  const { data: orderData } = await supabase
    .from('orders')
    .select(`
      id, order_number, status, customer_name, customer_email,
      subtotal, delivery_fee, total, fulfillment_method, fulfillment_date,
      delivery_address, notes, created_at,
      operators (business_name, phone, slug)
    `)
    .eq('id', orderId)
    .single()

  if (!orderData) notFound()

  const order = orderData as unknown as {
    id: string
    order_number: string
    status: string
    customer_name: string
    customer_email: string
    subtotal: number
    delivery_fee: number
    total: number
    fulfillment_method: string
    fulfillment_date: string
    delivery_address: string | null
    notes: string | null
    created_at: string
    operators: { business_name: string; phone: string | null; slug: string }
  }

  if (order.operators.slug !== slug) notFound()

  const { data: itemsData } = await supabase
    .from('order_items')
    .select('name, quantity, unit_price, line_total')
    .eq('order_id', orderId)

  const items = (itemsData || []) as { name: string; quantity: number; unit_price: number; line_total: number }[]

  const isConfirmed = order.status === 'confirmed'
  const isPending = order.status === 'pending_payment'
  const formattedDate = new Date(order.fulfillment_date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-lg px-4 py-8">
        {/* Status */}
        <div className="mb-8 text-center">
          {isConfirmed ? (
            <>
              <CheckCircle2 className="mx-auto mb-3 h-16 w-16 text-emerald-500" />
              <h1 className="font-display text-2xl font-semibold text-stone-900">
                Order Confirmed!
              </h1>
              <p className="mt-2 text-stone-500">
                A confirmation email has been sent to {order.customer_email}
              </p>
            </>
          ) : isPending ? (
            <>
              <Clock className="mx-auto mb-3 h-16 w-16 text-amber-500" />
              <h1 className="font-display text-2xl font-semibold text-stone-900">
                Payment Pending
              </h1>
              <p className="mt-2 text-stone-500">
                Your order is waiting for payment confirmation.
              </p>
            </>
          ) : (
            <>
              <CheckCircle2 className="mx-auto mb-3 h-16 w-16 text-stone-400" />
              <h1 className="font-display text-2xl font-semibold text-stone-900">
                Order #{order.order_number}
              </h1>
              <p className="mt-2 text-stone-500 capitalize">
                Status: {order.status.replace(/_/g, ' ')}
              </p>
            </>
          )}
        </div>

        {/* Order details card */}
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
          {/* Header */}
          <div className="border-b border-stone-100 bg-stone-50 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500">Order Number</p>
                <p className="font-display text-lg font-semibold text-stone-900">
                  #{order.order_number}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-stone-500">
                  {order.operators.business_name}
                </p>
              </div>
            </div>
          </div>

          {/* Fulfillment info */}
          <div className="border-b border-stone-100 px-5 py-4">
            <div className="flex items-center gap-3">
              {order.fulfillment_method === 'delivery' ? (
                <Truck className="h-5 w-5 text-gold-500 flex-shrink-0" />
              ) : (
                <Package className="h-5 w-5 text-gold-500 flex-shrink-0" />
              )}
              <div>
                <p className="font-medium text-stone-900">
                  {order.fulfillment_method === 'delivery' ? 'Delivery' : 'Pickup'} on {formattedDate}
                </p>
                {order.delivery_address && (
                  <p className="text-sm text-stone-500">{order.delivery_address}</p>
                )}
              </div>
            </div>
            {order.notes && (
              <p className="mt-3 text-sm text-stone-500">
                <strong>Notes:</strong> {order.notes}
              </p>
            )}
          </div>

          {/* Items */}
          <div className="divide-y divide-stone-100">
            {items.map((item, i) => (
              <div key={i} className="flex justify-between px-5 py-3">
                <span className="text-stone-700">
                  {item.quantity}x {item.name}
                </span>
                <span className="font-medium text-stone-900">
                  ${item.line_total.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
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

        {/* Contact & back */}
        <div className="mt-6 text-center space-y-3">
          {order.operators.phone && (
            <p className="text-sm text-stone-500">
              Questions? Contact {order.operators.business_name}:{' '}
              {/* Strip spacing from the href so the dial target stays a valid
                  tel: URI, while the readable formatting is kept on screen. */}
              <a href={`tel:${order.operators.phone.replace(/[^+\d]/g, '')}`} className="text-gold-600 hover:underline">
                {order.operators.phone}
              </a>
            </p>
          )}
          <Link
            href={`/order/${slug}`}
            className="inline-flex items-center justify-center rounded-full bg-gold-500 px-6 py-3 text-sm font-medium text-white hover:bg-gold-600 transition-colors"
          >
            Order Again
          </Link>
        </div>
      </div>
    </div>
  )
}
