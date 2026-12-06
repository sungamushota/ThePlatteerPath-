'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DashboardNav } from '@/components/dashboard-nav'
import { createClient } from '@/lib/supabase/client'
import {
  Plus,
  Loader2,
  ImageIcon,
  UtensilsCrossed,
} from 'lucide-react'

interface MenuItem {
  id: string
  name: string
  default_price: number
  description: string | null
  photo_url: string | null
  available: boolean
  active: boolean
  sort_order: number
}

export default function MenuPage() {
  const router = useRouter()
  const [items, setItems] = useState<MenuItem[]>([])
  const [businessName, setBusinessName] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadMenu()
  }, [])

  async function loadMenu() {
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
      .from('menu_items')
      .select('id, name, default_price, description, photo_url, available, active, sort_order')
      .eq('operator_id', user.id)
      .eq('active', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })

    setItems((data as MenuItem[]) || [])
    setIsLoading(false)
  }

  async function toggleAvailable(id: string, available: boolean) {
    const supabase = createClient()
    await supabase.from('menu_items').update({ available }).eq('id', id)
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, available } : i)))
  }

  const withPhotos = items.filter((i) => i.photo_url)
  const photoProgress = items.length > 0
    ? `${withPhotos.length} of ${items.length} items have photos`
    : null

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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-stone-900">Menu</h1>
            {photoProgress && (
              <p className="mt-1 text-sm text-stone-500">
                <ImageIcon className="mr-1 inline h-3.5 w-3.5" />
                {photoProgress}
              </p>
            )}
          </div>
          <Link href="/menu/new">
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Item
            </Button>
          </Link>
        </div>

        {items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-all hover:shadow-md"
              >
                {/* Photo */}
                {item.photo_url ? (
                  <img
                    src={item.photo_url}
                    alt={item.name}
                    className="h-16 w-16 rounded-xl object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-stone-100 flex-shrink-0">
                    <UtensilsCrossed className="h-6 w-6 text-stone-300" />
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-stone-900 truncate">{item.name}</h3>
                    {!item.photo_url && (
                      <span className="shrink-0 rounded-full bg-gold-50 px-2 py-0.5 text-xs text-gold-600 ring-1 ring-gold-200">
                        needs photo
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-gold-600">${Number(item.default_price).toFixed(2)}</p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  {/* Available toggle */}
                  <button
                    onClick={() => toggleAvailable(item.id, !item.available)}
                    className={`relative h-6 w-11 rounded-full transition-colors ${
                      item.available ? 'bg-emerald-500' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        item.available ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>

                  <Link href={`/menu/${item.id}/edit`}>
                    <Button variant="ghost" size="sm" className="text-stone-500">
                      Edit
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-50">
              <UtensilsCrossed className="h-8 w-8 text-stone-300" />
            </div>
            <p className="font-medium text-stone-600">No menu items yet</p>
            <p className="mt-1 mb-6 text-sm text-stone-400">
              Add your first item to start building your menu
            </p>
            <Link href="/menu/new">
              <Button>
                <Plus className="mr-1.5 h-4 w-4" />
                Add First Item
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}
