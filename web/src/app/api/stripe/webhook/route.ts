import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import {
  sendOrderConfirmationEmail,
  sendOperatorOrderNotification,
} from '@/lib/email'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-04-22.dahlia',
})

function createSupabaseAdmin() {
  // Webhook doesn't have real cookies, but the SSR client requires them
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() { return [] },
        setAll() { /* no-op */ },
      },
    }
  )
}

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const quoteId = session.metadata?.quote_id
    const orderId = session.metadata?.order_id

    const supabase = createSupabaseAdmin()

    // Handle quote payment
    if (quoteId) {
      await supabase
        .from('quotes')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
          stripe_payment_id: session.payment_intent as string,
        })
        .eq('id', quoteId)

      const { data: quote } = await supabase
        .from('quotes')
        .select('inquiry_id')
        .eq('id', quoteId)
        .single()

      if (quote) {
        const q = quote as unknown as { inquiry_id: string }
        await supabase
          .from('inquiries')
          .update({ status: 'booked' })
          .eq('id', q.inquiry_id)
      }
    }

    // Handle order payment
    if (orderId) {
      // Update order status to confirmed
      await supabase
        .from('orders')
        .update({
          status: 'confirmed',
          stripe_payment_id: session.payment_intent as string,
          paid_at: new Date().toISOString(),
        })
        .eq('id', orderId)

      // Fetch order details for emails
      const { data: orderData } = await supabase
        .from('orders')
        .select(`
          id, order_number, customer_name, customer_email, customer_phone,
          subtotal, delivery_fee, total, fulfillment_method, fulfillment_date,
          notes, operator_id,
          operators (business_name, email, slug, phone)
        `)
        .eq('id', orderId)
        .single()

      if (orderData) {
        const o = orderData as unknown as {
          id: string
          order_number: string
          customer_name: string
          customer_email: string
          customer_phone: string
          subtotal: number
          delivery_fee: number
          total: number
          fulfillment_method: string
          fulfillment_date: string
          notes: string | null
          operator_id: string
          operators: { business_name: string; email: string; slug: string; phone: string | null }
        }

        const { data: itemsData } = await supabase
          .from('order_items')
          .select('name, quantity, unit_price, line_total')
          .eq('order_id', orderId)

        const items = (itemsData || []) as { name: string; quantity: number; unit_price: number; line_total: number }[]

        // Send emails in parallel
        await Promise.all([
          sendOrderConfirmationEmail({
            customerEmail: o.customer_email,
            customerName: o.customer_name,
            operatorName: o.operators.business_name,
            operatorPhone: o.operators.phone,
            orderNumber: o.order_number,
            orderId: o.id,
            operatorSlug: o.operators.slug,
            items,
            subtotal: o.subtotal,
            deliveryFee: o.delivery_fee,
            total: o.total,
            fulfillmentMethod: o.fulfillment_method,
            fulfillmentDate: o.fulfillment_date,
          }),
          sendOperatorOrderNotification({
            operatorEmail: o.operators.email,
            operatorName: o.operators.business_name,
            customerName: o.customer_name,
            customerPhone: o.customer_phone,
            customerEmail: o.customer_email,
            orderNumber: o.order_number,
            orderId: o.id,
            items,
            total: o.total,
            fulfillmentMethod: o.fulfillment_method,
            fulfillmentDate: o.fulfillment_date,
            notes: o.notes,
          }),
        ])
      }
    }
  }

  return NextResponse.json({ received: true })
}
