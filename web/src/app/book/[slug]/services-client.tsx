'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Heart, PartyPopper, ChefHat, Users } from 'lucide-react'
import { ServiceInquiryForm } from '@/components/forms/service-inquiry-form'

type View = 'services' | 'wedding-inquiry' | 'event-inquiry' | 'cooking-inquiry' | 'event-gate'

interface ServicesClientProps {
  operator: {
    id: string
    business_name: string
    slug: string
    logo_url: string | null
    event_guest_threshold: number
  }
}

// Previously two of these were uploaded grazing-table photos that are not
// this operator's work — one had a competitor's branding ("Guilty Grazing")
// legible in frame — plus three charcuterie stock images for a menu she does
// not serve. Replaced 2026-12-28 with food that matches the real menu.
// These are still stock; swap in the operator's own photography when available.
const heroImages = [
  'https://images.unsplash.com/photo-1665332195309-9d75071138f0?w=800&q=80', // jollof rice
  'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&q=80', // beef kebabs
  'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&q=80', // samosas
  'https://images.unsplash.com/photo-1576842546422-60562b9242ae?w=800&q=80', // celebration table
  'https://images.unsplash.com/photo-1608500219063-e5164085cd6f?w=800&q=80', // oxtail stew
]

const services = [
  {
    key: 'weddings' as const,
    title: 'Weddings',
    description: 'From intimate garden ceremonies to grand receptions — a menu as memorable as the day itself',
    icon: Heart,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-600',
  },
  {
    key: 'events' as const,
    title: 'Events',
    description: 'Birthdays, baby showers, corporate lunches. We bring the feast, you take the credit',
    icon: PartyPopper,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-700',
  },
  {
    key: 'cooking-classes' as const,
    title: 'Cooking Classes',
    description: 'Hands-on lessons in your kitchen — learn to recreate the flavours your guests won\'t stop asking about',
    icon: ChefHat,
    iconBg: 'bg-emerald-100/70',
    iconColor: 'text-emerald-700',
  },
]

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25, ease: 'easeIn' as const } },
}

export function ServicesClient({ operator }: ServicesClientProps) {
  const [view, setView] = useState<View>('services')
  const [guestCount, setGuestCount] = useState('')
  const [guestError, setGuestError] = useState('')
  const [blockedDates, setBlockedDates] = useState<string[]>([])
  const router = useRouter()

  useEffect(() => {
    fetch(`/api/public/blocked-dates?slug=${operator.slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.blockedDates) setBlockedDates(data.blockedDates)
      })
      .catch(() => {})
  }, [operator.slug])

  function handleServiceClick(key: string) {
    switch (key) {
      case 'weddings':
        setView('wedding-inquiry')
        break
      case 'events':
        setView('event-gate')
        break
      case 'cooking-classes':
        setView('cooking-inquiry')
        break
    }
  }

  function handleGuestSubmit() {
    const count = parseInt(guestCount, 10)
    if (!guestCount || isNaN(count) || count < 1) {
      setGuestError('Please enter a valid number of guests')
      return
    }
    setGuestError('')

    if (count < operator.event_guest_threshold) {
      router.push(`/order/${operator.slug}`)
    } else {
      setView('event-inquiry')
    }
  }

  function goBack() {
    setView('services')
    setGuestCount('')
    setGuestError('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gold-50/50 via-cream to-cream">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <AnimatePresence mode="wait">
          {view === 'services' && (
            <motion.div
              key="services"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {/* Hero */}
              <div className="mb-8 text-center">
                {operator.logo_url ? (
                  <img
                    src={operator.logo_url}
                    alt={operator.business_name}
                    className="mx-auto mb-5 h-24 w-24 rounded-2xl object-cover shadow-lg ring-4 ring-white"
                  />
                ) : (
                  <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 font-display text-4xl font-bold text-white shadow-lg ring-4 ring-white">
                    {operator.business_name.charAt(0)}
                  </div>
                )}
                <h1 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
                  {operator.business_name}
                </h1>
                <p className="mt-2 text-lg text-stone-500">
                  Perth&apos;s home of authentic African cuisine
                </p>
                <div className="mx-auto mt-5 h-0.5 w-12 rounded-full bg-gold-300" />

                {/* Photo strip */}
                <div className="mt-6 -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
                  {heroImages.map((url, i) => (
                    <motion.img
                      key={i}
                      src={url}
                      alt=""
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
                      className="h-28 w-40 flex-shrink-0 rounded-2xl object-cover shadow-md sm:h-32 sm:w-48"
                    />
                  ))}
                </div>
              </div>

              {/* Trust signal */}
              <div className="mb-8 text-center">
                <p className="text-sm italic text-stone-500">
                  &ldquo;The food was absolutely incredible — our guests are still talking about it.&rdquo;
                </p>
                <p className="mt-1.5 text-xs font-medium text-stone-400">
                  — Amara T., Wedding 2024
                </p>
              </div>

              {/* Service Cards Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {services.map((service, index) => {
                  const Icon = service.icon
                  return (
                    <motion.button
                      key={service.key}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + index * 0.1, duration: 0.4 }}
                      onClick={() => handleServiceClick(service.key)}
                      className="group relative cursor-pointer rounded-2xl border border-gold-200 bg-amber-50/50 p-6 text-left shadow-sm transition-all duration-200 hover:border-gold-400 hover:bg-amber-50 hover:shadow-md"
                    >
                      <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${service.iconBg}`}>
                        <Icon className={`h-6 w-6 ${service.iconColor}`} />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-stone-900">
                        {service.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
                        {service.description}
                      </p>
                    </motion.button>
                  )
                })}
              </div>

              {/* Coming soon teaser */}
              <p className="mt-6 text-center text-xs text-stone-400">
                Meal prep service coming soon
              </p>

              {/* Footer */}
              <div className="mt-10 text-center">
                <p className="text-xs text-stone-400">
                  Powered by{' '}
                  <span className="font-display font-semibold text-stone-500">
                    The PlatterPath
                  </span>
                </p>
              </div>
            </motion.div>
          )}

          {view === 'event-gate' && (
            <motion.div
              key="event-gate"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <button
                onClick={goBack}
                className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to services
              </button>

              <div className="rounded-2xl border border-stone-200 bg-white/80 p-8 shadow-xl shadow-stone-200/10 backdrop-blur-sm text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100">
                  <Users className="h-8 w-8 text-amber-700" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  How many guests?
                </h2>
                <p className="mt-2 text-stone-500">
                  This helps us tailor the right experience for your event.
                </p>

                <div className="mx-auto mt-6 max-w-xs">
                  <input
                    type="number"
                    min="1"
                    value={guestCount}
                    onChange={(e) => {
                      setGuestCount(e.target.value)
                      setGuestError('')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleGuestSubmit()
                    }}
                    placeholder="Number of guests"
                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-center text-lg text-stone-900 placeholder:text-stone-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/20 transition-colors"
                  />
                  {guestError && (
                    <p className="mt-2 text-sm text-red-500">{guestError}</p>
                  )}
                  <button
                    onClick={handleGuestSubmit}
                    className="mt-4 w-full rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-gold-600 transition-colors"
                  >
                    Continue
                  </button>
                </div>

                <p className="mt-4 text-xs text-stone-400">
                  Under {operator.event_guest_threshold} guests? You&apos;ll be able to order directly from our menu.
                </p>
              </div>
            </motion.div>
          )}

          {view === 'wedding-inquiry' && (
            <motion.div
              key="wedding-inquiry"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <button
                onClick={goBack}
                className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to services
              </button>

              <div className="mb-6">
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100">
                  <Heart className="h-6 w-6 text-rose-600" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Wedding Catering
                </h2>
                <p className="mt-1 text-stone-500">
                  Tell us about your special day and we&apos;ll craft the perfect menu.
                </p>
              </div>

              <ServiceInquiryForm
                operatorSlug={operator.slug}
                operatorId={operator.id}
                businessName={operator.business_name}
                serviceCategory="wedding"
                blockedDates={blockedDates}
              />
            </motion.div>
          )}

          {view === 'event-inquiry' && (
            <motion.div
              key="event-inquiry"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <button
                onClick={goBack}
                className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to services
              </button>

              <div className="mb-6">
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
                  <PartyPopper className="h-6 w-6 text-amber-700" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Event Catering
                </h2>
                <p className="mt-1 text-stone-500">
                  Let us help you plan the perfect menu for your gathering.
                </p>
              </div>

              <ServiceInquiryForm
                operatorSlug={operator.slug}
                operatorId={operator.id}
                businessName={operator.business_name}
                serviceCategory="event"
                blockedDates={blockedDates}
              />
            </motion.div>
          )}

          {view === 'cooking-inquiry' && (
            <motion.div
              key="cooking-inquiry"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <button
                onClick={goBack}
                className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to services
              </button>

              <div className="mb-6">
                <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100/70">
                  <ChefHat className="h-6 w-6 text-emerald-700" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Cooking Classes
                </h2>
                <p className="mt-1 text-stone-500">
                  Learn to cook authentic African dishes in the comfort of your home.
                </p>
              </div>

              <ServiceInquiryForm
                operatorSlug={operator.slug}
                operatorId={operator.id}
                businessName={operator.business_name}
                serviceCategory="cooking_class"
                blockedDates={blockedDates}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
