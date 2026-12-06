import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM_EMAIL = process.env.FROM_EMAIL || 'The PlatterPath <notifications@theplatterpath.com>'

interface NewInquiryEmailProps {
  operatorEmail: string
  operatorName: string
  clientName: string
  eventDate: string
  guestCount: number
  eventType: string
  inquiryId: string
}

export async function sendNewInquiryEmail({
  operatorEmail,
  operatorName,
  clientName,
  eventDate,
  guestCount,
  eventType,
  inquiryId,
}: NewInquiryEmailProps) {
  if (!process.env.RESEND_API_KEY) {
    console.log('[Email] Skipping - no RESEND_API_KEY configured')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
  const formattedDate = new Date(eventDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
  })
  const formattedType = eventType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: operatorEmail,
      subject: `New Inquiry: ${clientName} — ${formattedType} for ${guestCount} guests`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 32px 24px;">
          <h2 style="color: #1C1917; margin-bottom: 4px;">New Inquiry Received</h2>
          <p style="color: #57534E; margin-top: 4px;">Hi ${operatorName}, you have a new booking request!</p>

          <div style="background: #FAF6F0; border: 1px solid #E6D5AE; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <p style="margin: 0 0 8px; color: #57534E; font-size: 14px;"><strong>Client:</strong> ${clientName}</p>
            <p style="margin: 0 0 8px; color: #57534E; font-size: 14px;"><strong>Event:</strong> ${formattedType}</p>
            <p style="margin: 0 0 8px; color: #57534E; font-size: 14px;"><strong>Date:</strong> ${formattedDate}</p>
            <p style="margin: 0; color: #57534E; font-size: 14px;"><strong>Guests:</strong> ${guestCount}</p>
          </div>

          <a href="${appUrl}/inquiries/${inquiryId}" style="display: inline-block; background: #A88734; color: white; padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: 500; font-size: 14px;">
            View Inquiry
          </a>

          <p style="color: #A8A29E; font-size: 12px; margin-top: 32px;">
            — The PlatterPath
          </p>
        </div>
      `,
    })
    console.log('[Email] New inquiry notification sent:', JSON.stringify(result))
  } catch (err) {
    console.error('[Email] Failed to send new inquiry notification:', err)
  }
}

interface QuoteReadyEmailProps {
  clientEmail: string
  clientName: string
  operatorName: string
  quoteId: string
  depositAmount: number
  eventDate: string
}

export async function sendQuoteReadyEmail({
  clientEmail,
  clientName,
  operatorName,
  quoteId,
  depositAmount,
  eventDate,
}: QuoteReadyEmailProps) {
  if (!process.env.RESEND_API_KEY) {
    console.log('[Email] Skipping - no RESEND_API_KEY configured')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
  const formattedDate = new Date(eventDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
  })

  try {
    console.log('[Email] Sending quote notification to:', clientEmail)
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: clientEmail,
      subject: `Your catering quote from ${operatorName} is ready`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 32px 24px;">
          <h2 style="color: #1C1917; margin-bottom: 4px;">Your Quote is Ready</h2>
          <p style="color: #57534E; margin-top: 4px;">Hi ${clientName}, ${operatorName} has prepared a quote for your event.</p>

          <div style="background: #FAF6F0; border: 1px solid #E6D5AE; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <p style="margin: 0 0 8px; color: #57534E; font-size: 14px;"><strong>Event Date:</strong> ${formattedDate}</p>
            <p style="margin: 0; color: #57534E; font-size: 14px;"><strong>Deposit Required:</strong> $${depositAmount.toFixed(2)}</p>
          </div>

          <a href="${appUrl}/quotes/${quoteId}" style="display: inline-block; background: #A88734; color: white; padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: 500; font-size: 14px;">
            View & Accept Quote
          </a>

          <p style="color: #A8A29E; font-size: 12px; margin-top: 32px;">
            — ${operatorName} via The PlatterPath
          </p>
        </div>
      `,
    })
    console.log('[Email] Quote notification result:', JSON.stringify(result))
  } catch (err) {
    console.error('[Email] Failed to send quote ready notification:', err)
  }
}

// --- Order Emails ---

interface OrderItem {
  name: string
  quantity: number
  unit_price: number
  line_total: number
}

interface OrderConfirmationEmailProps {
  customerEmail: string
  customerName: string
  operatorName: string
  operatorPhone?: string | null
  orderNumber: string
  orderId: string
  operatorSlug: string
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  total: number
  fulfillmentMethod: string
  fulfillmentDate: string
}

export async function sendOrderConfirmationEmail({
  customerEmail,
  customerName,
  operatorName,
  operatorPhone,
  orderNumber,
  orderId,
  operatorSlug,
  items,
  subtotal,
  deliveryFee,
  total,
  fulfillmentMethod,
  fulfillmentDate,
}: OrderConfirmationEmailProps) {
  if (!process.env.RESEND_API_KEY) {
    console.log('[Email] Skipping order confirmation - no RESEND_API_KEY')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
  const formattedDate = new Date(fulfillmentDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const method = fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'

  const itemLines = items
    .map((i) => `${i.quantity}x ${i.name} -- $${i.line_total.toFixed(2)}`)
    .join('\n')

  const body = [
    `Hi ${customerName},`,
    '',
    'Your order has been confirmed!',
    '',
    `ORDER #${orderNumber}`,
    `Placed: ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`,
    `Fulfillment: ${method} on ${formattedDate}`,
    '',
    'ITEMS:',
    itemLines,
    '',
    `Subtotal: $${subtotal.toFixed(2)}`,
    deliveryFee > 0 ? `Delivery Fee: $${deliveryFee.toFixed(2)}` : null,
    `Total: $${total.toFixed(2)}`,
    '',
    `View your order: ${appUrl}/order/${operatorSlug}/confirmation/${orderId}`,
    '',
    `Questions? Contact ${operatorName}${operatorPhone ? `: ${operatorPhone}` : ''}`,
    '',
    'Thank you for your order!',
  ]
    .filter((l) => l !== null)
    .join('\n')

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `Order #${orderNumber} confirmed - ${operatorName}`,
      text: body,
    })
    console.log('[Email] Order confirmation sent:', JSON.stringify(result))
  } catch (err) {
    console.error('[Email] Failed to send order confirmation:', err)
  }
}

interface OperatorOrderNotificationProps {
  operatorEmail: string
  operatorName: string
  customerName: string
  customerPhone: string
  customerEmail: string
  orderNumber: string
  orderId: string
  items: OrderItem[]
  total: number
  fulfillmentMethod: string
  fulfillmentDate: string
  notes?: string | null
}

export async function sendOperatorOrderNotification({
  operatorEmail,
  operatorName,
  customerName,
  customerPhone,
  customerEmail: custEmail,
  orderNumber,
  orderId,
  items,
  total,
  fulfillmentMethod,
  fulfillmentDate,
  notes,
}: OperatorOrderNotificationProps) {
  if (!process.env.RESEND_API_KEY) {
    console.log('[Email] Skipping operator order notification - no RESEND_API_KEY')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://theplatterpath.com'
  const formattedDate = new Date(fulfillmentDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const method = fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'

  const itemLines = items
    .map((i) => `${i.quantity}x ${i.name} -- $${i.line_total.toFixed(2)}`)
    .join('\n')

  const body = [
    `New order!`,
    '',
    `ORDER #${orderNumber}`,
    `Customer: ${customerName}`,
    `Phone: ${customerPhone}`,
    `Email: ${custEmail}`,
    '',
    'ITEMS:',
    itemLines,
    '',
    `Total: $${total.toFixed(2)}`,
    `Fulfillment: ${method} on ${formattedDate}`,
    notes ? `\nNotes: ${notes}` : null,
    '',
    `View order: ${appUrl}/orders/${orderId}`,
  ]
    .filter((l) => l !== null)
    .join('\n')

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: operatorEmail,
      subject: `New order #${orderNumber} from ${customerName}`,
      text: body,
    })
    console.log('[Email] Operator order notification sent:', JSON.stringify(result))
  } catch (err) {
    console.error('[Email] Failed to send operator order notification:', err)
  }
}
