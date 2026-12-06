'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DashboardNav } from '@/components/dashboard-nav'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowLeft,
  Loader2,
  Save,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  X,
  Plus,
} from 'lucide-react'

export default function SettingsPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [slug, setSlug] = useState('')

  const [form, setForm] = useState({
    business_name: '',
    phone: '',
    ordering_enabled: false,
    delivery_enabled: false,
    delivery_fee: '0.00',
    pickup_enabled: true,
    minimum_lead_time_hours: 24,
    order_notes_placeholder: 'Any allergies or special requests?',
    event_guest_threshold: 50,
  })

  const [blockedDates, setBlockedDates] = useState<Array<{ id: string; blocked_date: string; reason: string | null }>>([])
  const [newBlockedDate, setNewBlockedDate] = useState('')
  const [newBlockedReason, setNewBlockedReason] = useState('')
  const [isAddingDate, setIsAddingDate] = useState(false)

  useEffect(() => {
    async function loadSettings() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data, error: fetchError } = await supabase
        .from('operators')
        .select('id, business_name, slug, email, phone, ordering_enabled, delivery_enabled, delivery_fee, pickup_enabled, minimum_lead_time_hours, order_notes_placeholder, event_guest_threshold')
        .eq('id', user.id)
        .single()

      if (fetchError) {
        console.error('[Settings] Failed to load:', fetchError)
      }

      if (data) {
        const op = data as {
          business_name: string
          slug: string
          phone: string | null
          ordering_enabled: boolean
          delivery_enabled: boolean
          delivery_fee: number
          pickup_enabled: boolean
          minimum_lead_time_hours: number
          order_notes_placeholder: string
          event_guest_threshold: number | null
        }
        setSlug(op.slug)
        setForm({
          business_name: op.business_name,
          phone: op.phone || '',
          ordering_enabled: op.ordering_enabled,
          delivery_enabled: op.delivery_enabled,
          delivery_fee: String(op.delivery_fee),
          pickup_enabled: op.pickup_enabled,
          minimum_lead_time_hours: op.minimum_lead_time_hours,
          order_notes_placeholder: op.order_notes_placeholder,
          event_guest_threshold: op.event_guest_threshold ?? 50,
        })
      }

      // Load blocked dates
      const { data: dates } = await supabase
        .from('blocked_dates')
        .select('id, blocked_date, reason')
        .eq('operator_id', user.id)
        .order('blocked_date', { ascending: true })

      if (dates) {
        setBlockedDates(dates as Array<{ id: string; blocked_date: string; reason: string | null }>)
      }

      setIsLoading(false)
    }
    loadSettings()
  }, [router])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError('')
    setSaved(false)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not authenticated'); setIsSaving(false); return }

    const { error: updateError } = await supabase
      .from('operators')
      .update({
        business_name: form.business_name,
        phone: form.phone || null,
        ordering_enabled: form.ordering_enabled,
        delivery_enabled: form.delivery_enabled,
        delivery_fee: Number(form.delivery_fee) || 0,
        pickup_enabled: form.pickup_enabled,
        minimum_lead_time_hours: form.minimum_lead_time_hours,
        order_notes_placeholder: form.order_notes_placeholder,
        event_guest_threshold: form.event_guest_threshold,
      })
      .eq('id', user.id)

    if (updateError) {
      console.error('Error saving settings:', updateError)
      setError('Failed to save. Please try again.')
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }

    setIsSaving(false)
  }

  const handleAddBlockedDate = async () => {
    if (!newBlockedDate) return
    setIsAddingDate(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsAddingDate(false); return }

    const { data, error: insertError } = await supabase
      .from('blocked_dates')
      .insert({
        operator_id: user.id,
        blocked_date: newBlockedDate,
        reason: newBlockedReason.trim() || null,
      })
      .select('id, blocked_date, reason')
      .single()

    if (insertError) {
      console.error('Error adding blocked date:', insertError)
      setError('Failed to block date. Please try again.')
    } else if (data) {
      const newDate = data as { id: string; blocked_date: string; reason: string | null }
      setBlockedDates((prev) =>
        [...prev, newDate].sort((a, b) => a.blocked_date.localeCompare(b.blocked_date))
      )
      setNewBlockedDate('')
      setNewBlockedReason('')
    }

    setIsAddingDate(false)
  }

  const handleDeleteBlockedDate = async (id: string) => {
    const supabase = createClient()
    const { error: deleteError } = await supabase
      .from('blocked_dates')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Error deleting blocked date:', deleteError)
      setError('Failed to remove blocked date.')
    } else {
      setBlockedDates((prev) => prev.filter((d) => d.id !== id))
    }
  }

  function formatBlockedDate(dateStr: string) {
    const date = new Date(dateStr + 'T00:00:00')
    return date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  function copyLink(path: string) {
    const url = `${window.location.origin}${path}`
    navigator.clipboard.writeText(url)
    setCopied(path)
    setTimeout(() => setCopied(''), 2000)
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
      <DashboardNav businessName={form.business_name} />

      <main className="mx-auto max-w-lg px-6 py-8">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 transition-colors hover:text-stone-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <h1 className="mb-8 font-display text-2xl font-semibold text-stone-900">
          Settings
        </h1>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {saved && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            Settings saved successfully!
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Business Info */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-display text-lg font-semibold text-stone-900">
              Business Information
            </h2>
            <div className="space-y-4">
              <Input
                label="Business Name"
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                required
              />
              <Input
                label="Business Phone"
                type="tel"
                placeholder="555-123-4567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          {/* Public Link */}
          {slug && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 font-display text-lg font-semibold text-stone-900">
                Your Public Link
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-gold-50 p-3 ring-1 ring-gold-200">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gold-600">Your Website (share this one)</p>
                    <p className="text-sm text-stone-700 truncate">/sites/{slug}</p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button type="button" onClick={() => copyLink(`/sites/${slug}`)} className="rounded-lg p-2 text-stone-400 hover:bg-gold-100 hover:text-stone-600">
                      {copied === `/sites/${slug}` ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <a href={`/sites/${slug}`} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-stone-400 hover:bg-gold-100 hover:text-stone-600">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-stone-500">Services Page (backup)</p>
                    <p className="text-sm text-stone-500 truncate">/book/{slug}</p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button type="button" onClick={() => copyLink(`/book/${slug}`)} className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-600">
                      {copied === `/book/${slug}` ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <a href={`/book/${slug}`} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-600">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-stone-400">
                Share your website link with customers. The booking form connects directly to your dashboard.
              </p>
            </div>
          )}

          {/* Online Ordering */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-display text-lg font-semibold text-stone-900">
              Online Ordering
            </h2>
            <div className="space-y-5">
              {/* Ordering enabled toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-700">Enable Online Ordering</p>
                  <p className="text-xs text-stone-400">Allow customers to order from your storefront</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, ordering_enabled: !form.ordering_enabled })}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    form.ordering_enabled ? 'bg-emerald-500' : 'bg-stone-300'
                  }`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    form.ordering_enabled ? 'left-[22px]' : 'left-0.5'
                  }`} />
                </button>
              </div>

              {form.ordering_enabled && (
                <>
                  {/* Pickup toggle */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-stone-700">Pickup</p>
                      <p className="text-xs text-stone-400">Customers pick up their order</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, pickup_enabled: !form.pickup_enabled })}
                      className={`relative h-6 w-11 rounded-full transition-colors ${
                        form.pickup_enabled ? 'bg-emerald-500' : 'bg-stone-300'
                      }`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        form.pickup_enabled ? 'left-[22px]' : 'left-0.5'
                      }`} />
                    </button>
                  </div>

                  {/* Delivery toggle */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-stone-700">Delivery</p>
                      <p className="text-xs text-stone-400">You deliver to the customer</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, delivery_enabled: !form.delivery_enabled })}
                      className={`relative h-6 w-11 rounded-full transition-colors ${
                        form.delivery_enabled ? 'bg-emerald-500' : 'bg-stone-300'
                      }`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        form.delivery_enabled ? 'left-[22px]' : 'left-0.5'
                      }`} />
                    </button>
                  </div>

                  {/* Delivery fee */}
                  {form.delivery_enabled && (
                    <Input
                      label="Delivery Fee"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.delivery_fee}
                      onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })}
                    />
                  )}

                  {/* Lead time */}
                  <Input
                    label="Minimum Lead Time (hours)"
                    type="number"
                    min="1"
                    value={String(form.minimum_lead_time_hours)}
                    onChange={(e) => setForm({ ...form, minimum_lead_time_hours: Number(e.target.value) || 24 })}
                  />

                  {/* Notes placeholder */}
                  <Textarea
                    label="Order Notes Placeholder"
                    value={form.order_notes_placeholder}
                    onChange={(e) => setForm({ ...form, order_notes_placeholder: e.target.value })}
                    rows={2}
                  />

                  {!form.pickup_enabled && !form.delivery_enabled && (
                    <p className="text-sm text-amber-600">
                      Enable at least one fulfillment method (pickup or delivery).
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Calendar / Blocked Dates */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-display text-lg font-semibold text-stone-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gold-600" />
              Calendar / Blocked Dates
            </h2>

            <div className="space-y-5">
              {/* Event Guest Threshold */}
              <Input
                label="Event Guest Threshold"
                type="number"
                min="1"
                value={String(form.event_guest_threshold)}
                onChange={(e) => setForm({ ...form, event_guest_threshold: Number(e.target.value) || 50 })}
              />
              <p className="!mt-1 text-xs text-stone-400">
                Events with more than this many guests may require extra planning.
              </p>

              {/* Add blocked date */}
              <div className="border-t border-stone-100 pt-5">
                <p className="mb-3 text-sm font-medium text-stone-700">Block a Date</p>
                <div className="space-y-3">
                  <Input
                    label="Date"
                    type="date"
                    value={newBlockedDate}
                    onChange={(e) => setNewBlockedDate(e.target.value)}
                  />
                  <Input
                    label="Reason (optional)"
                    placeholder="e.g. Holiday, personal day, fully booked"
                    value={newBlockedReason}
                    onChange={(e) => setNewBlockedReason(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddBlockedDate}
                    disabled={!newBlockedDate || isAddingDate}
                    className="w-full"
                  >
                    {isAddingDate ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="mr-2 h-4 w-4" />
                    )}
                    Block Date
                  </Button>
                </div>
              </div>

              {/* Blocked dates list */}
              <div className="border-t border-stone-100 pt-5">
                <p className="mb-3 text-sm font-medium text-stone-700">Blocked Dates</p>
                {blockedDates.length === 0 ? (
                  <p className="text-sm text-stone-400 italic">No dates blocked</p>
                ) : (
                  <div className="space-y-2">
                    {blockedDates.map((bd) => (
                      <div
                        key={bd.id}
                        className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-stone-700">
                            {formatBlockedDate(bd.blocked_date)}
                          </p>
                          {bd.reason && (
                            <p className="text-xs text-stone-400 truncate">{bd.reason}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteBlockedDate(bd.id)}
                          className="ml-3 flex-shrink-0 rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Remove blocked date"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Save button */}
          <Button
            type="submit"
            disabled={isSaving || !form.business_name.trim()}
            className="w-full"
            size="lg"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </form>

        {/* Account */}
        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-display text-lg font-semibold text-stone-900">
            Account
          </h2>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </main>
    </div>
  )
}
