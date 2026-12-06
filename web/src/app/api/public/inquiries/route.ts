import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { intakeFormSchema } from '@/lib/validations/intake'
import { sendNewInquiryEmail } from '@/lib/email'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { operatorSlug, service_category, menu_type, ...formData } = body

    // For service-page inquiries (wedding, event, cooking_class),
    // use lightweight validation. Legacy intake form uses full zod schema.
    let firstName: string, lastName: string, email: string, phone: string
    let eventDate: string, eventTime: string | undefined, guestCount: number
    let locationAddress: string, eventType: string, serviceType: string
    let dietaryRestrictions: string[] | undefined
    let budgetRange: string | undefined
    let referralSource: string
    let additionalNotes: string | undefined

    if (service_category) {
      // Service page submission — minimal required fields
      firstName = formData.firstName || ''
      lastName = formData.lastName || ''
      email = formData.email || ''
      phone = formData.phone || ''
      eventDate = formData.eventDate || ''
      eventTime = formData.eventTime
      guestCount = Number(formData.guestCount) || 0
      locationAddress = formData.locationAddress || ''
      eventType = formData.eventType || service_category
      serviceType = formData.serviceType || 'full_service'
      dietaryRestrictions = formData.dietaryRestrictions
      budgetRange = formData.budgetRange
      referralSource = formData.referralSource || 'website'
      additionalNotes = formData.additionalNotes

      // Basic validation
      if (!firstName || !lastName || !email) {
        return NextResponse.json(
          { error: 'Name and email are required' },
          { status: 400 }
        )
      }
    } else {
      // Legacy intake form — full zod validation
      const validatedData = intakeFormSchema.parse(formData)
      firstName = validatedData.firstName
      lastName = validatedData.lastName
      email = validatedData.email
      phone = validatedData.phone
      eventDate = validatedData.eventDate
      eventTime = validatedData.eventTime
      guestCount = validatedData.guestCount
      locationAddress = validatedData.locationAddress
      eventType = validatedData.eventType
      serviceType = validatedData.serviceType
      dietaryRestrictions = validatedData.dietaryRestrictions
      budgetRange = validatedData.budgetRange
      referralSource = validatedData.referralSource
      additionalNotes = validatedData.additionalNotes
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

    // Get operator by slug
    const { data: operator, error: operatorError } = await supabase
      .from('operators')
      .select('id, email, business_name')
      .eq('slug', operatorSlug)
      .single()

    if (operatorError || !operator) {
      return NextResponse.json(
        { error: 'Operator not found' },
        { status: 404 }
      )
    }

    const operatorId = (operator as { id: string }).id

    // Check if client exists (by email only)
    let clientId: string | null = null

    const { data: existingClient } = await supabase
      .from('clients')
      .select('id')
      .eq('operator_id', operatorId)
      .eq('email', email)
      .maybeSingle()

    if (existingClient) {
      clientId = (existingClient as { id: string }).id
    }

    // Create client if doesn't exist
    if (!clientId) {
      const { data: newClient, error: clientError } = await supabase
        .from('clients')
        .insert({
          operator_id: operatorId,
          name: `${firstName} ${lastName}`,
          email,
          phone,
          source: referralSource,
          dietary_restrictions: dietaryRestrictions,
        })
        .select('id')
        .single()

      if (clientError || !newClient) {
        console.error('Error creating client:', clientError)
        return NextResponse.json(
          { error: 'Failed to create client' },
          { status: 500 }
        )
      }

      clientId = (newClient as { id: string }).id
    } else {
      // Update existing client with any new dietary restrictions
      if (dietaryRestrictions && dietaryRestrictions.length > 0) {
        await supabase
          .from('clients')
          .update({ dietary_restrictions: dietaryRestrictions })
          .eq('id', clientId)
      }
    }

    // Create inquiry
    const inquiryData: Record<string, unknown> = {
      operator_id: operatorId,
      client_id: clientId,
      status: 'new',
      event_type: eventType,
      service_type: serviceType,
      referral_source: referralSource,
      additional_notes: additionalNotes || null,
      service_category: service_category || null,
      menu_type: menu_type || null,
    }

    // Only include event fields if they have values
    if (eventDate) inquiryData.event_date = eventDate
    if (eventTime) inquiryData.event_time = eventTime
    if (guestCount > 0) inquiryData.guest_count = guestCount
    if (locationAddress) inquiryData.location_address = locationAddress
    if (budgetRange) inquiryData.budget_range = budgetRange
    if (dietaryRestrictions) inquiryData.dietary_restrictions = dietaryRestrictions

    const { data: inquiry, error: inquiryError } = await supabase
      .from('inquiries')
      .insert(inquiryData)
      .select('id')
      .single()

    if (inquiryError || !inquiry) {
      console.error('Error creating inquiry:', inquiryError)
      return NextResponse.json(
        { error: 'Failed to create inquiry' },
        { status: 500 }
      )
    }

    // Send notification email to operator
    const op = operator as { id: string; email: string; business_name: string }
    await sendNewInquiryEmail({
      operatorEmail: op.email,
      operatorName: op.business_name,
      clientName: `${firstName} ${lastName}`,
      eventDate: eventDate || 'TBD',
      guestCount: guestCount || 0,
      eventType: eventType,
      inquiryId: (inquiry as { id: string }).id,
    })

    return NextResponse.json({
      success: true,
      inquiryId: (inquiry as { id: string }).id,
    })
  } catch (error) {
    console.error('Error processing inquiry:', error)
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    )
  }
}
