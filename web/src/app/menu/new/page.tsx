'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DashboardNav } from '@/components/dashboard-nav'
import { PhotoUpload } from '@/components/photo-upload'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Loader2, Save } from 'lucide-react'

export default function NewMenuItemPage() {
  const router = useRouter()
  const [operatorId, setOperatorId] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [available, setAvailable] = useState(true)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoPath, setPhotoPath] = useState<string | null>(null)

  // Temp ID for photo upload before item is saved
  const [tempId] = useState(() => crypto.randomUUID())

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setOperatorId(user.id)

      const { data: op } = await supabase
        .from('operators')
        .select('business_name')
        .eq('id', user.id)
        .single()

      if (op) setBusinessName((op as { business_name: string }).business_name)
      setIsLoading(false)
    }
    load()
  }, [router])

  async function handleSave() {
    if (!name.trim()) { setError('Name is required'); return }
    if (!price || Number(price) <= 0) { setError('Price must be greater than 0'); return }

    setIsSaving(true)
    setError('')

    const supabase = createClient()

    // Get max sort order
    const { data: maxSort } = await supabase
      .from('menu_items')
      .select('sort_order')
      .eq('operator_id', operatorId)
      .order('sort_order', { ascending: false })
      .limit(1)

    const nextSort = maxSort && maxSort.length > 0
      ? (maxSort[0] as { sort_order: number }).sort_order + 1
      : 0

    const { data: item, error: insertError } = await supabase
      .from('menu_items')
      .insert({
        operator_id: operatorId,
        name: name.trim(),
        description: description.trim() || null,
        default_price: Number(price),
        available,
        sort_order: nextSort,
        photo_url: photoUrl,
        photo_path: photoPath,
        active: true,
      })
      .select('id')
      .single()

    if (insertError) {
      console.error('[Menu] Insert error:', insertError)
      setError(`Failed to save item: ${insertError.message}`)
      setIsSaving(false)
      return
    }

    // If photo was uploaded with temp ID, rename the storage file to the real ID
    if (photoPath && item) {
      const realItem = item as { id: string }
      const realPath = `${operatorId}/${realItem.id}.jpg`
      if (photoPath !== realPath) {
        await supabase.storage.from('menu-photos').move(photoPath, realPath)
        const { data: urlData } = supabase.storage.from('menu-photos').getPublicUrl(realPath)
        await supabase
          .from('menu_items')
          .update({ photo_url: urlData.publicUrl, photo_path: realPath })
          .eq('id', realItem.id)
      }
    }

    router.push('/menu')
  }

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

      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link
          href="/menu"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Menu
        </Link>

        <h1 className="mb-8 font-display text-2xl font-semibold text-stone-900">
          Add Menu Item
        </h1>

        <div className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <PhotoUpload
            operatorId={operatorId}
            itemId={tempId}
            onUpload={(url, path) => { setPhotoUrl(url); setPhotoPath(path) }}
            onRemove={() => { setPhotoUrl(null); setPhotoPath(null) }}
          />

          <Input
            label="Name"
            placeholder="Large Grazing Platter"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="space-y-2">
            <Textarea
              label="Description"
              placeholder="A beautiful spread of artisan cheeses, cured meats, fresh fruits, and crackers."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={300}
            />
            <p className="text-xs text-stone-400 text-right">{description.length}/300</p>
          </div>

          <Input
            label="Price"
            type="number"
            step="0.01"
            min="0"
            placeholder="145.00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-stone-500">Available</p>
              <p className="text-xs text-stone-400">Show this item on your storefront</p>
            </div>
            <button
              type="button"
              onClick={() => setAvailable(!available)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                available ? 'bg-emerald-500' : 'bg-stone-300'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  available ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-3 pt-2">
            <Button onClick={handleSave} disabled={isSaving} className="flex-1">
              {isSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Item
            </Button>
            <Link href="/menu">
              <Button variant="outline">Cancel</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
