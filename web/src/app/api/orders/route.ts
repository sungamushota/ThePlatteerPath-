import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { operatorSlug, cart, customer, fulfillment, notes } = body

    if (!operatorSlug || !cart?.length || !customer?.email || !fulfillment?.date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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

    // Get operator
    const { data: operatorData } = await supabase
      .from('operators')
      .select('id, business_name, email, delivery_enabled, delivery_fee, pickup_enabled, minimum_lead_time_hours, phone')
      .eq('slug', operatorSlug)
      .eq('ordering_enabled', true)
      .single()

    if (!operatorData) {
      return NextResponse.json({ error: 'Operator not found or ordering disabled' }, { status: 404 })
    }

    const operator = operatorData as {
      id: string
      business_name: string
      email: string
      delivery_enabled: boolean
      delivery_fee: number
      pickup_enabled: boolean
      minimum_lead_time_hours: number
      phone: string | null
    }

    // Validate fulfillment method
    if (fulfillment.method === 'delivery' && !operator.delivery_enabled) {
      return NextResponse.json({ error: 'Delivery is not available' }, { status: 400 })
    }
    if (fulfillment.method === 'pickup' && !operator.pickup_enabled) {
      return NextResponse.json({ error: 'Pickup is not available' }, { status: 400 })
    }

    // Validate lead time
    const now = new Date()
    const fulfillmentDate = new Date(fulfillment.date + 'T00:00:00')
    const hoursDiff = (fulfillmentDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    if (hoursDiff < operator.minimum_lead_time_hours) {
      return NextResponse.json(
        { error: `Orders require at least ${operator.minimum_lead_time_hours} hours lead time` },
        { status: 400 }
      )
    }

    // Fetch current menu item prices for validation
    const menuItemIds = cart.map((c: { menuItemId: string }) => c.menuItemId)
    const { data: menuItems } = await supabase
      .from('menu_items')
      .select('id, name, default_price, available, active')
      .eq('operator_id', operator.id)
      .in('id', menuItemIds)

    if (!menuItems || menuItems.length !== menuItemIds.length) {
      return NextResponse.json({ error: 'Some items are no longer available' }, { status: 400 })
    }

    const itemMap = new Map(
      (menuItems as { id: string; name: string; default_price: number; available: boolean; active: boolean }[])
        .map((i) => [i.id, i])
    )

    // Validate all items are available
    for (const item of itemMap.values()) {
      if (!item.available || !item.active) {
        return NextResponse.json(
          { error: `"${item.name}" is no longer available` },
          { status: 400 }
        )
      }
    }

    // Build order items with server-side prices
    const warnings: string[] = []
    const orderItems: { menu_item_id: string; name: string; quantity: number; unit_price: number; line_total: number }[] = []

    for (const c of cart as { menuItemId: string; quantity: number; clientPrice?: number }[]) {
      const item = itemMap.get(c.menuItemId)!
      const serverPrice = Number(item.default_price)

      if (c.clientPrice !== undefined && Math.abs(c.clientPrice - serverPrice) > 0.01) {
        warnings.push(`${item.name}: price changed from $${c.clientPrice.toFixed(2)} to $${serverPrice.toFixed(2)}`)
      }

      orderItems.push({
        menu_item_id: c.menuItemId,
        name: item.name,
        quantity: c.quantity,
        unit_price: serverPrice,
        line_total: serverPrice * c.quantity,
      })
    }

    // If there are price warnings on first submission, return them
    if (warnings.length > 0) {
      return NextResponse.json({ warnings })
    }

    // Calculate totals
    const subtotal = orderItems.reduce((sum, i) => sum + i.line_total, 0)
    const deliveryFee = fulfillment.method === 'delivery' ? Number(operator.delivery_fee) : 0
    const total = subtotal + deliveryFee

    // Client dedup by email
    let clientId: string | null = null
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id')
      .eq('operator_id', operator.id)
      .eq('email', customer.email.toLowerCase())
      .maybeSingle()

    if (existingClient) {
      clientId = (existingClient as { id: string }).id
      // Update name/phone if provided
      await supabase
        .from('clients')
        .update({ name: customer.name, phone: customer.phone })
        .eq('id', clientId)
    } else {
      const { data: newClient, error: clientError } = await supabase
        .from('clients')
        .insert({
          operator_id: operator.id,
          name: customer.name,
          email: customer.email.toLowerCase(),
          phone: customer.phone,
          source: 'online_order',
        })
        .select('id')
        .single()

      if (clientError || !newClient) {
        console.error('[Orders] Failed to create client:', clientError)
        return NextResponse.json({ error: 'Failed to process customer info' }, { status: 500 })
      }
      clientId = (newClient as { id: string }).id
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        operator_id: operator.id,
        client_id: clientId,
        status: 'pending_payment',
        fulfillment_method: fulfillment.method,
        fulfillment_date: fulfillment.date,
        delivery_address: fulfillment.address || null,
        notes: notes || null,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        customer_name: customer.name,
        customer_email: customer.email.toLowerCase(),
        customer_phone: customer.phone,
      })
      .select('id, order_number')
      .single()

    if (orderError || !order) {
      console.error('[Orders] Failed to create order:', orderError)
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
    }

    const o = order as { id: string; order_number: string }

    // Insert order items
    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(
        orderItems.map((item) => ({
          order_id: o.id,
          menu_item_id: item.menu_item_id,
          name: item.name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          line_total: item.line_total,
        }))
      )

    if (itemsError) {
      console.error('[Orders] Failed to create order items:', itemsError)
      // Clean up the order
      await supabase.from('orders').delete().eq('id', o.id)
      return NextResponse.json({ error: 'Failed to create order items' }, { status: 500 })
    }

    return NextResponse.json({
      orderId: o.id,
      orderNumber: o.order_number,
    })
  } catch (err) {
    console.error('[Orders] Unhandled error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
