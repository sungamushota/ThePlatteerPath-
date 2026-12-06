import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug')

  if (!slug) {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 })
  }

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch { /* Ignore */ }
        },
      },
    }
  )

  const { data: operator } = await supabase
    .from('operators')
    .select('id')
    .eq('slug', slug)
    .single()

  if (!operator) {
    return NextResponse.json({ error: 'Operator not found' }, { status: 404 })
  }

  const operatorId = (operator as { id: string }).id

  const { data: dates } = await supabase
    .from('blocked_dates')
    .select('blocked_date')
    .eq('operator_id', operatorId)
    .gte('blocked_date', new Date().toISOString().split('T')[0])
    .order('blocked_date', { ascending: true })

  const blockedDates = ((dates || []) as { blocked_date: string }[]).map(
    (d) => d.blocked_date
  )

  return NextResponse.json({ blockedDates })
}
