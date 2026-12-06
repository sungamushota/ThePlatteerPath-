import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { orderId } = await request.json()

    if (!orderId) {
      return NextResponse.json({ error: 'Missing orderId' }, { status: 400 })
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[Orders/Checkout] SUPABASE_SERVICE_ROLE_KEY not configured')
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Ignore
            }
          },
        },
      }
    )

    // Fetch order with operator info
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        status,
        total,
        subtotal,
        delivery_fee,
        fulfillment_method,
        fulfillment_date,
        customer_email,
        customer_name,
        operator_id,
        operators (
          business_name,
          slug
        )
      `)
      .eq('id', orderId)
      .single()

    if (orderError) {
      console.error('[Orders/Checkout] Failed to fetch order:', orderError)
      return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 })
    }

    if (!orderData) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = orderData as unknown as {
      id: string
      order_number: string
      status: string
      total: number
      subtotal: number
      delivery_fee: number
      fulfillment_method: string
      fulfillment_date: string
      customer_email: string
      customer_name: string
      operator_id: string
      operators: { business_name: string; slug: string }
    }

    if (order.status !== 'pending_payment') {
      return NextResponse.json({ error: 'Order already processed' }, { status: 400 })
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
    const formattedDate = new Date(order.fulfillment_date + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    const method = order.fulfillment_method === 'delivery' ? 'Delivery' : 'Pickup'

    // Build line items for Stripe
    const lineItems: { price_data: { currency: string; product_data: { name: string }; unit_amount: number }; quantity: number }[] = []

    // Fetch order items
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('name, quantity, unit_price')
      .eq('order_id', orderId)

    if (itemsError) {
      console.error('[Orders/Checkout] Failed to fetch order items:', itemsError)
      return NextResponse.json({ error: 'Failed to fetch order items' }, { status: 500 })
    }

    if (orderItems) {
      for (const item of orderItems as { name: string; quantity: number; unit_price: number }[]) {
        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: item.name,
            },
            unit_amount: Math.round(item.unit_price * 100),
          },
          quantity: item.quantity,
        })
      }
    }

    // Add delivery fee as separate line item
    if (order.delivery_fee > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Delivery Fee',
          },
          unit_amount: Math.round(order.delivery_fee * 100),
        },
        quantity: 1,
      })
    }

    // Create Stripe Checkout Session via HTTP (SDK has issues in Cloudflare Workers)
    let session: { url: string | null; id: string } | null = null
    try {
      console.log('[Orders/Checkout] Creating session with lineItems:', JSON.stringify(lineItems))

      // Build form data for Stripe API
      const formData = new URLSearchParams()
      formData.append('payment_method_types[]', 'card')
      formData.append('mode', 'payment')
      formData.append('customer_email', order.customer_email)
      formData.append('metadata[order_id]', order.id)
      formData.append('metadata[order_number]', order.order_number)
      formData.append('success_url', `${appUrl}/order/${order.operators.slug}/confirmation/${order.id}?payment=success`)
      formData.append('cancel_url', `${appUrl}/order/${order.operators.slug}?payment=cancelled`)

      // Add line items
      lineItems.forEach((item, idx) => {
        formData.append(`line_items[${idx}][price_data][currency]`, item.price_data.currency)
        formData.append(`line_items[${idx}][price_data][product_data][name]`, item.price_data.product_data.name)
        formData.append(`line_items[${idx}][price_data][unit_amount]`, String(item.price_data.unit_amount))
        formData.append(`line_items[${idx}][quantity]`, String(item.quantity))
      })

      // Create basic auth header (base64 encode "key:")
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
        console.error('[Orders/Checkout] Stripe HTTP error:', stripeRes.status, errText)
        return NextResponse.json({ error: 'Failed to create Stripe session' }, { status: 500 })
      }

      session = (await stripeRes.json()) as { url: string | null; id: string }
      console.log('[Orders/Checkout] Session created:', session.id)
    } catch (stripeErr) {
      const errMsg = stripeErr instanceof Error ? stripeErr.message : String(stripeErr)
      console.error('[Orders/Checkout] Stripe error:', errMsg)
      return NextResponse.json({ error: `Stripe error: ${errMsg}` }, { status: 500 })
    }

    if (!session) {
      return NextResponse.json({ error: 'Failed to create Stripe session' }, { status: 500 })
    }

    // Store stripe session ID on the order
    const { error: updateError } = await supabase
      .from('orders')
      .update({ stripe_session_id: session.id })
      .eq('id', orderId)

    if (updateError) {
      console.error('[Orders/Checkout] Failed to update order:', updateError)
    }

    return NextResponse.json({ checkoutUrl: session.url })
  } catch (err) {
    console.error('[Orders/Checkout] Unhandled error:', err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
