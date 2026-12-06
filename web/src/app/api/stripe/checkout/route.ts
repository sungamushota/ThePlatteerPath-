import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { quoteId } = await request.json()

    if (!quoteId) {
      return NextResponse.json({ error: 'Missing quoteId' }, { status: 400 })
    }

    const supabase = await createClient()

    // Get quote with related data
    const { data: quote, error } = await supabase
      .from('quotes')
      .select(
        `
        id,
        status,
        deposit_amount,
        subtotal,
        total,
        operators (
          business_name
        ),
        clients (
          name,
          email
        ),
        inquiries (
          event_date,
          event_type,
          guest_count
        )
      `
      )
      .eq('id', quoteId)
      .single()

    if (error || !quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    const q = quote as unknown as {
      id: string
      status: string
      deposit_amount: number
      subtotal: number
      total: number
      operators: { business_name: string }
      clients: { name: string; email: string }
      inquiries: { event_date: string; event_type: string; guest_count: number }
    }

    if (q.status === 'accepted' || q.status === 'paid') {
      return NextResponse.json(
        { error: 'Quote already accepted' },
        { status: 400 }
      )
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
    const eventType = q.inquiries.event_type
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c: string) => c.toUpperCase())

    const formattedDate = new Date(q.inquiries.event_date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })

    // Create Stripe Checkout Session via HTTP (SDK fails in Cloudflare Workers)
    const formData = new URLSearchParams()
    formData.append('payment_method_types[]', 'card')
    formData.append('mode', 'payment')
    if (q.clients?.email) {
      formData.append('customer_email', q.clients.email)
    }
    formData.append('metadata[quote_id]', q.id)
    formData.append('line_items[0][price_data][currency]', 'usd')
    formData.append('line_items[0][price_data][product_data][name]', `Catering Deposit — ${q.operators.business_name}`)
    formData.append('line_items[0][price_data][product_data][description]', `${eventType} for ${q.inquiries.guest_count} guests on ${formattedDate}`)
    formData.append('line_items[0][price_data][unit_amount]', String(Math.round(q.deposit_amount * 100)))
    formData.append('line_items[0][quantity]', '1')
    formData.append('success_url', `${appUrl}/quotes/${q.id}?payment=success`)
    formData.append('cancel_url', `${appUrl}/quotes/${q.id}?payment=cancelled`)

    const basicAuth = btoa(`${process.env.STRIPE_SECRET_KEY}:`)
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    })

    if (!stripeRes.ok) {
      const errText = await stripeRes.text()
      console.error('[Stripe/Checkout] Stripe HTTP error:', stripeRes.status, errText)
      return NextResponse.json({ error: 'Failed to create Stripe session' }, { status: 500 })
    }

    const session = (await stripeRes.json()) as { url: string | null; id: string }
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Error creating checkout session:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
