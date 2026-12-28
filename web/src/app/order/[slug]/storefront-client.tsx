'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  ShoppingCart,
  Plus,
  Minus,
  X,
  Loader2,
  UtensilsCrossed,
  ChevronRight,
  ArrowLeft,
  MapPin,
  Calendar,
  Truck,
  Package,
  Sparkles,
} from 'lucide-react'

interface Operator {
  id: string
  business_name: string
  slug: string
  logo_url: string | null
  delivery_enabled: boolean
  delivery_fee: number
  pickup_enabled: boolean
  minimum_lead_time_hours: number
  order_notes_placeholder: string
  phone: string | null
}

interface MenuItem {
  id: string
  name: string
  price: number
  description: string | null
  photo_url: string | null
  serves_min: number | null
  serves_max: number | null
  dietary_tags: string[]
}

const DIETARY_COLORS: Record<string, string> = {
  GF: 'bg-amber-100 text-amber-700',
  V: 'bg-green-100 text-green-700',
  VG: 'bg-green-100 text-green-700',
  DF: 'bg-blue-100 text-blue-700',
  NF: 'bg-orange-100 text-orange-700',
}

const STEP_LABELS = ['Menu', 'Info', 'Details', 'Review'] as const
const STEP_MAP: Record<CheckoutStep, number> = { menu: 0, info: 1, fulfillment: 2, review: 3 }

interface CartItem {
  menuItemId: string
  name: string
  price: number
  quantity: number
}

interface Cart {
  slug: string
  createdAt: number
  items: CartItem[]
}

type CheckoutStep = 'menu' | 'info' | 'fulfillment' | 'review'

export function StorefrontClient({
  operator,
  items,
}: {
  operator: Operator
  items: MenuItem[]
}) {
  const router = useRouter()
  const cartKey = `cart-${operator.slug}`

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [step, setStep] = useState<CheckoutStep>('menu')

  // Checkout form state
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'pickup' | 'delivery'>('pickup')
  const [fulfillmentDate, setFulfillmentDate] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])

  // Load cart from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(cartKey)
      if (stored) {
        const parsed = JSON.parse(stored) as Cart
        const age = Date.now() - parsed.createdAt
        if (age > 24 * 60 * 60 * 1000) {
          localStorage.removeItem(cartKey)
        } else if (parsed.slug === operator.slug) {
          setCart(parsed.items)
        }
      }
    } catch { /* ignore */ }
  }, [cartKey, operator.slug])

  // Save cart to localStorage
  const saveCart = useCallback(
    (items: CartItem[]) => {
      if (items.length === 0) {
        localStorage.removeItem(cartKey)
      } else {
        const data: Cart = {
          slug: operator.slug,
          createdAt: Date.now(),
          items,
        }
        localStorage.setItem(cartKey, JSON.stringify(data))
      }
    },
    [cartKey, operator.slug]
  )

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id)
      let next: CartItem[]
      if (existing) {
        next = prev.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c
        )
      } else {
        next = [...prev, { menuItemId: item.id, name: item.name, price: Number(item.price), quantity: 1 }]
      }
      saveCart(next)
      return next
    })
  }

  function updateQuantity(menuItemId: string, delta: number) {
    setCart((prev) => {
      const next = prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
      saveCart(next)
      return next
    })
  }

  const subtotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0)
  const deliveryFee =
    fulfillmentMethod === 'delivery' ? Number(operator.delivery_fee) : 0
  const total = subtotal + deliveryFee
  const itemCount = cart.reduce((sum, c) => sum + c.quantity, 0)

  // Min fulfillment date
  const minDate = new Date()
  minDate.setHours(minDate.getHours() + operator.minimum_lead_time_hours)
  minDate.setDate(minDate.getDate() + 1) // round up to next day
  const minDateStr = minDate.toISOString().split('T')[0]

  async function handleSubmit() {
    setIsSubmitting(true)
    setSubmitError('')
    setWarnings([])

    try {
      // Create order
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operatorSlug: operator.slug,
          cart: cart.map((c) => ({
            menuItemId: c.menuItemId,
            quantity: c.quantity,
          })),
          customer: {
            name: `${firstName.trim()} ${lastName.trim()}`,
            email: email.trim(),
            phone: phone.trim(),
          },
          fulfillment: {
            method: fulfillmentMethod,
            date: fulfillmentDate,
            address: fulfillmentMethod === 'delivery' ? deliveryAddress.trim() : null,
          },
          notes: notes.trim() || null,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Failed to create order')
      }

      if (orderData.warnings && orderData.warnings.length > 0) {
        setWarnings(orderData.warnings)
        setIsSubmitting(false)
        return
      }

      // Create checkout session
      const checkoutRes = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderData.orderId }),
      })

      const checkoutData = await checkoutRes.json()

      if (!checkoutRes.ok) {
        throw new Error(checkoutData.error || 'Failed to create checkout')
      }

      // Clear cart and redirect to Stripe
      localStorage.removeItem(cartKey)
      window.location.href = checkoutData.checkoutUrl
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong')
      setIsSubmitting(false)
    }
  }

  // Expanded item detail
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Header scroll shrink
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll()
  const [headerCompact, setHeaderCompact] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => {
    setHeaderCompact(y > 80)
  })
  const headerBg = useTransform(scrollY, [0, 120], ['rgba(255,255,255,0)', 'rgba(255,255,255,0.97)'])
  const headerBorder = useTransform(scrollY, [0, 120], ['rgba(0,0,0,0)', 'rgba(214,211,209,1)'])

  // Render based on step
  if (step !== 'menu') {
    return (
      <div className="min-h-screen bg-cream">
        <div className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-lg items-center px-4">
            <button
              onClick={() => {
                if (step === 'info') setStep('menu')
                if (step === 'fulfillment') setStep('info')
                if (step === 'review') setStep('fulfillment')
              }}
              className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            {/* Step progress dots */}
            <div className="ml-auto flex items-center gap-1.5">
              {STEP_LABELS.map((label, i) => (
                <div key={label} className="flex items-center gap-1.5">
                  <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                    i <= STEP_MAP[step]
                      ? 'bg-gold-500 text-white'
                      : 'bg-stone-200 text-stone-400'
                  }`}>
                    {i + 1}
                  </div>
                  {i < STEP_LABELS.length - 1 && (
                    <div className={`h-px w-3 transition-colors ${
                      i < STEP_MAP[step] ? 'bg-gold-400' : 'bg-stone-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-lg px-4 py-6">
          {/* Step: Info */}
          {step === 'info' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Your Information
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
              <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Button
                onClick={() => {
                  if (!firstName.trim() || !lastName.trim() || !phone.trim() || !email.trim()) return
                  setStep('fulfillment')
                }}
                className="w-full"
                disabled={!firstName.trim() || !lastName.trim() || !phone.trim() || !email.trim()}
              >
                Choose Your Date
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Step: Fulfillment */}
          {step === 'fulfillment' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Fulfillment
              </h2>

              {operator.delivery_enabled && (
                <div className="flex gap-3">
                  <button
                    onClick={() => setFulfillmentMethod('pickup')}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 p-4 font-medium transition-all ${
                      fulfillmentMethod === 'pickup'
                        ? 'border-gold-400 bg-gold-50 text-gold-700'
                        : 'border-stone-200 text-stone-500 hover:border-stone-300'
                    }`}
                  >
                    <Package className="h-5 w-5" />
                    Pickup
                  </button>
                  <button
                    onClick={() => setFulfillmentMethod('delivery')}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 p-4 font-medium transition-all ${
                      fulfillmentMethod === 'delivery'
                        ? 'border-gold-400 bg-gold-50 text-gold-700'
                        : 'border-stone-200 text-stone-500 hover:border-stone-300'
                    }`}
                  >
                    <Truck className="h-5 w-5" />
                    Delivery
                    {Number(operator.delivery_fee) > 0 && (
                      <span className="text-xs">+${Number(operator.delivery_fee).toFixed(2)}</span>
                    )}
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-stone-500">
                  <Calendar className="mr-1 inline h-3.5 w-3.5" />
                  {fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'} Date
                </label>
                <input
                  type="date"
                  min={minDateStr}
                  value={fulfillmentDate}
                  onChange={(e) => setFulfillmentDate(e.target.value)}
                  className="flex h-12 w-full rounded-xl border border-stone-200 bg-white px-4 py-2 text-base text-stone-900 focus:border-gold-400 focus:outline-none focus:ring-4 focus:ring-gold-400/10"
                />
              </div>

              {fulfillmentMethod === 'delivery' && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-stone-500">
                    <MapPin className="mr-1 inline h-3.5 w-3.5" />
                    Delivery Address
                  </label>
                  <Textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Full delivery address"
                    rows={2}
                  />
                </div>
              )}

              <Textarea
                label={operator.order_notes_placeholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />

              <Button
                onClick={() => {
                  if (!fulfillmentDate) return
                  if (fulfillmentMethod === 'delivery' && !deliveryAddress.trim()) return
                  setStep('review')
                }}
                className="w-full"
                disabled={
                  !fulfillmentDate ||
                  (fulfillmentMethod === 'delivery' && !deliveryAddress.trim())
                }
              >
                Review Your Order
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Step: Review */}
          {step === 'review' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Review Order
              </h2>

              <div className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100">
                {cart.map((c) => (
                  <div key={c.menuItemId} className="flex justify-between px-4 py-3">
                    <span className="text-stone-700">
                      {c.quantity}x {c.name}
                    </span>
                    <span className="font-medium text-stone-900">
                      ${(c.price * c.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="px-4 py-3 space-y-1">
                  <div className="flex justify-between text-sm text-stone-500">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  {deliveryFee > 0 && (
                    <div className="flex justify-between text-sm text-stone-500">
                      <span>Delivery fee</span>
                      <span>${deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-stone-900 pt-1">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 p-4 text-sm text-stone-600 space-y-1">
                <p>
                  <strong>
                    {fulfillmentMethod === 'delivery' ? 'Delivery' : 'Pickup'}:
                  </strong>{' '}
                  {new Date(fulfillmentDate + 'T00:00:00').toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                {deliveryAddress && (
                  <p>
                    <strong>Address:</strong> {deliveryAddress}
                  </p>
                )}
                {notes && (
                  <p>
                    <strong>Notes:</strong> {notes}
                  </p>
                )}
              </div>

              {warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <p className="font-medium mb-1">Some prices have changed:</p>
                  {warnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                  <Button
                    onClick={() => { setWarnings([]); handleSubmit() }}
                    className="mt-3 w-full"
                    size="sm"
                  >
                    Confirm Updated Prices
                  </Button>
                </div>
              )}

              {submitError && (
                <p className="text-sm text-red-500">{submitError}</p>
              )}

              {warnings.length === 0 && (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  {isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Pay ${total.toFixed(2)}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  // Main menu view
  return (
    <div className="min-h-screen bg-cream pb-24">
      {/* Floating header — fades in on scroll */}
      <motion.div
        className="sticky top-0 z-40 backdrop-blur-md"
        style={{ backgroundColor: headerBg, borderBottomColor: headerBorder, borderBottomWidth: 1 }}
      >
        <div className="mx-auto flex items-center justify-between px-4 transition-all duration-300"
          style={{ height: headerCompact ? 48 : 56 }}
        >
          <motion.h1
            className="font-display font-semibold text-stone-900 truncate transition-all duration-300"
            style={{ fontSize: headerCompact ? 15 : 18 }}
          >
            {operator.business_name}
          </motion.h1>
          {headerCompact && itemCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1.5 rounded-full bg-gold-500 px-3 py-1 text-xs font-medium text-white"
            >
              <ShoppingCart className="h-3 w-3" />
              {itemCount}
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Hero banner */}
      <div ref={heroRef} className="relative overflow-hidden">
        <motion.div
          className="mx-auto max-w-lg px-4 pt-8 pb-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-gold-500" />
            <span className="text-xs font-medium uppercase tracking-widest text-gold-600">Our Menu</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-stone-900 leading-tight">
            Handcrafted with love,<br />
            <span className="text-gold-600">delivered with care.</span>
          </h2>
          <p className="mt-2 text-sm text-stone-500">
            Tap any item to see the full details. {items.length} items available.
          </p>
        </motion.div>
      </div>

      {/* Menu items with staggered scroll animations */}
      <div className="mx-auto max-w-lg px-4 pb-6">
        <div className="space-y-4">
          {items.map((item, index) => {
            const inCart = cart.find((c) => c.menuItemId === item.id)
            const isExpanded = expandedId === item.id
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.5,
                  delay: index < 4 ? index * 0.08 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                layout
                className={`rounded-2xl border bg-white shadow-sm transition-colors duration-200 ${
                  isExpanded ? 'border-gold-300 ring-1 ring-gold-200' : 'border-stone-200'
                }`}
              >
                {/* Clickable card area */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="flex w-full gap-4 p-4 text-left"
                >
                  {item.photo_url ? (
                    <motion.div
                      className="flex-shrink-0 overflow-hidden rounded-xl"
                      layout
                    >
                      <motion.img
                        src={item.photo_url}
                        alt={item.name}
                        className="object-cover"
                        style={{ width: isExpanded ? 128 : 96, height: isExpanded ? 128 : 96 }}
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                      />
                    </motion.div>
                  ) : (
                    <div className={`flex items-center justify-center rounded-xl bg-stone-100 flex-shrink-0 transition-all duration-200 ${
                      isExpanded ? 'h-32 w-32' : 'h-24 w-24'
                    }`}>
                      <UtensilsCrossed className="h-8 w-8 text-stone-300" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-stone-900">{item.name}</h3>
                    {/* Serves + dietary tags */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {item.serves_min && (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                          Serves {item.serves_min === item.serves_max
                            ? item.serves_min
                            : `${item.serves_min}–${item.serves_max}`}
                        </span>
                      )}
                      {item.dietary_tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${DIETARY_COLORS[tag] || 'bg-stone-100 text-stone-600'}`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <AnimatePresence mode="wait">
                      {item.description && (
                        <motion.p
                          key={isExpanded ? 'full' : 'clamp'}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`mt-1 text-sm text-stone-500 ${isExpanded ? '' : 'line-clamp-2'}`}
                        >
                          {item.description}
                        </motion.p>
                      )}
                    </AnimatePresence>
                    <p className="mt-1 font-display text-lg font-semibold text-gold-600">
                      ${Number(item.price).toFixed(2)}
                    </p>
                  </div>
                </button>

                {/* Expanded image */}
                <AnimatePresence>
                  {isExpanded && item.photo_url && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden px-4 pb-2"
                    >
                      <img
                        src={item.photo_url}
                        alt={item.name}
                        className="w-full rounded-xl object-cover max-h-56"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Add to cart controls */}
                <div className="px-4 pb-4">
                  <AnimatePresence mode="wait">
                    {inCart ? (
                      <motion.div
                        key="qty"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="inline-flex items-center gap-2 rounded-full bg-stone-100 p-1"
                      >
                        <button
                          onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -1) }}
                          aria-label={`Remove one ${item.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm hover:bg-stone-50 active:scale-90 transition-transform"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <motion.span
                          key={inCart.quantity}
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="min-w-[20px] text-center text-sm font-medium"
                        >
                          {inCart.quantity}
                        </motion.span>
                        <button
                          onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 1) }}
                          aria-label={`Add one ${item.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm hover:bg-stone-50 active:scale-90 transition-transform"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    ) : (
                      <motion.button
                        key="add"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={(e) => { e.stopPropagation(); addToCart(item) }}
                        /* min-h-11 keeps this at the 44px minimum tap target —
                           it is the primary conversion control on the page. */
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-gold-600 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Inquiry link */}
        <motion.div
          className="mt-8 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Link
            href={`/book/${operator.slug}`}
            /* inline-flex + min-h-11 lifts this to a 44px tap target. It is the
               only route to the inquiry form for customers who need the
               per-person packages priced, so it has to be easy to hit. */
            className="inline-flex min-h-11 items-center px-2 text-sm text-stone-400 hover:text-stone-600 transition-colors"
          >
            Need something custom? Request a catering quote.
          </Link>
        </motion.div>
      </div>

      {/* Cart bar */}
      <AnimatePresence>
        {itemCount > 0 && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-0 left-0 right-0 z-50 border-t border-stone-200 bg-white/95 backdrop-blur-md p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
          >
            <div className="mx-auto max-w-lg">
              <AnimatePresence mode="wait">
                {cartOpen ? (
                  <motion.div
                    key="cart-open"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-semibold text-stone-900">
                        Your Cart
                      </h3>
                      <button
                        onClick={() => setCartOpen(false)}
                        className="text-stone-400 hover:text-stone-600"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-stone-100">
                      {cart.map((c) => (
                        <div
                          key={c.menuItemId}
                          className="flex items-center justify-between py-2"
                        >
                          <div>
                            <p className="text-sm font-medium text-stone-800">
                              {c.name}
                            </p>
                            <p className="text-xs text-stone-400">
                              ${c.price.toFixed(2)} each
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="inline-flex items-center gap-1 rounded-full bg-stone-100 p-0.5">
                              <button
                                onClick={() => updateQuantity(c.menuItemId, -1)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[16px] text-center text-xs font-medium">
                                {c.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(c.menuItemId, 1)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="w-16 text-right text-sm font-medium text-stone-900">
                              ${(c.price * c.quantity).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between border-t border-stone-200 pt-3 font-semibold text-stone-900">
                      <span>Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <Button
                      onClick={() => { setCartOpen(false); setStep('info') }}
                      className="w-full"
                      size="lg"
                    >
                      Secure Your Date
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="cart-closed"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setCartOpen(true)}
                    className="flex w-full items-center justify-between rounded-full bg-gold-500 px-6 py-3.5 text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600 transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5" />
                      <span className="font-medium">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </span>
                    <span className="font-display font-semibold">
                      ${subtotal.toFixed(2)}
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
