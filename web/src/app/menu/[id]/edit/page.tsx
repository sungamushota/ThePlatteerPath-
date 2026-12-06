'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DashboardNav } from '@/components/dashboard-nav'
import { PhotoUpload } from '@/components/photo-upload'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Loader2, Save, Trash2 } from 'lucide-react'

interface MenuItem {
  id: string
  name: string
  default_price: number
  description: string | null
  photo_url: string | null
  photo_path: string | null
  available: boolean
  sort_order: number
}

export default function EditMenuItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [operatorId, setOperatorId] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [available, setAvailable] = useState(true)
  const [sortOrder, setSortOrder] = useState(0)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoPath, setPhotoPath] = useState<string | null>(null)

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

      const { data: item } = await supabase
        .from('menu_items')
        .select('id, name, default_price, description, photo_url, photo_path, available, sort_order')
        .eq('id', id)
        .eq('operator_id', user.id)
        .single()

      if (!item) { router.push('/menu'); return }

      const mi = item as MenuItem
      setName(mi.name)
      setDescription(mi.description || '')
      setPrice(String(mi.default_price))
      setAvailable(mi.available)
      setSortOrder(mi.sort_order)
      setPhotoUrl(mi.photo_url)
      setPhotoPath(mi.photo_path)
      setIsLoading(false)
    }
    load()
  }, [id, router])

  async function handleSave() {
    if (!name.trim()) { setError('Name is required'); return }
    if (!price || Number(price) <= 0) { setError('Price must be greater than 0'); return }

    setIsSaving(true)
    setError('')

    const supabase = createClient()

    const { error: updateError } = await supabase
      .from('menu_items')
      .update({
        name: name.trim(),
        description: description.trim() || null,
        default_price: Number(price),
        available,
        sort_order: sortOrder,
        photo_url: photoUrl,
        photo_path: photoPath,
      })
      .eq('id', id)

    if (updateError) {
      setError('Failed to save changes')
      setIsSaving(false)
      return
    }

    router.push('/menu')
  }

  async function handleDelete() {
    if (!confirm('Remove this item from your menu?')) return
    setIsDeleting(true)

    const supabase = createClient()
    await supabase.from('menu_items').update({ active: false }).eq('id', id)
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
          Edit Menu Item
        </h1>

        <div className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <PhotoUpload
            operatorId={operatorId}
            itemId={id}
            currentUrl={photoUrl}
            onUpload={(url, path) => { setPhotoUrl(url); setPhotoPath(path) }}
            onRemove={() => { setPhotoUrl(null); setPhotoPath(null) }}
          />

          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="space-y-2">
            <Textarea
              label="Description"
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
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <Input
            label="Sort Order"
            type="number"
            min="0"
            value={String(sortOrder)}
            onChange={(e) => setSortOrder(Number(e.target.value))}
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
              Save Changes
            </Button>
            <Button
              variant="outline"
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
