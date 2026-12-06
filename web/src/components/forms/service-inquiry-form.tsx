'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'

interface ServiceInquiryFormProps {
  operatorSlug: string
  operatorId: string
  businessName: string
  serviceCategory: 'wedding' | 'event' | 'cooking_class'
  blockedDates?: string[]
}

interface FormErrors {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  eventDate?: string
  locationAddress?: string
  guestCount?: string
  menuType?: string
  additionalNotes?: string
}

const menuTypeOptions = [
  { value: 'standard', label: 'Standard (Existing Set Menu)' },
  { value: 'customized', label: 'Customized' },
]

function getTomorrowDate(): string {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return tomorrow.toISOString().split('T')[0]
}

export function ServiceInquiryForm({
  operatorSlug,
  operatorId,
  businessName,
  serviceCategory,
  blockedDates = [],
}: ServiceInquiryFormProps) {
  const isEventForm = serviceCategory === 'wedding' || serviceCategory === 'event'

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [locationAddress, setLocationAddress] = useState('')
  const [guestCount, setGuestCount] = useState('')
  const [menuType, setMenuType] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')

  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')

  function validate(): boolean {
    const newErrors: FormErrors = {}

    if (!firstName.trim()) newErrors.firstName = 'First name is required'
    if (!lastName.trim()) newErrors.lastName = 'Last name is required'
    if (!email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address'
    }
    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required'
    } else if (phone.replace(/\D/g, '').length < 10) {
      newErrors.phone = 'Please enter a valid phone number'
    }

    if (isEventForm) {
      if (!eventDate) {
        newErrors.eventDate = 'Event date is required'
      } else if (blockedDates.includes(eventDate)) {
        newErrors.eventDate = 'This date is unavailable. Please choose another date.'
      }
      if (!locationAddress.trim()) newErrors.locationAddress = 'Location is required'
      if (!guestCount.trim()) {
        newErrors.guestCount = 'Number of guests is required'
      } else if (parseInt(guestCount, 10) < 1) {
        newErrors.guestCount = 'Guest count must be at least 1'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError('')

    if (!validate()) return

    setSubmitting(true)

    try {
      const payload: Record<string, unknown> = {
        operatorSlug,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        eventType: serviceCategory,
        serviceType: 'full_service',
        referralSource: 'website',
        additionalNotes: additionalNotes.trim() || undefined,
        service_category: serviceCategory,
      }

      if (isEventForm) {
        payload.eventDate = eventDate
        payload.guestCount = parseInt(guestCount, 10)
        payload.locationAddress = locationAddress.trim()
        payload.menu_type = menuType || undefined
      } else {
        // Cooking class: set sensible defaults for required API fields
        payload.eventDate = new Date().toISOString().split('T')[0]
        payload.guestCount = 1
        payload.locationAddress = 'TBD'
      }

      const res = await fetch('/api/public/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Something went wrong. Please try again.')
      }

      setSubmitted(true)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formTitle = serviceCategory === 'wedding'
    ? 'Wedding Inquiry'
    : serviceCategory === 'event'
      ? 'Event Inquiry'
      : 'Cooking Class Inquiry'

  return (
    <div className="rounded-2xl bg-white/80 backdrop-blur border border-stone-100 shadow-xl p-6 sm:p-8">
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-stone-900 mb-2">
              Thank you!
            </h3>
            <p className="text-stone-600 max-w-sm">
              We received your inquiry. {businessName} will be in touch soon to discuss the details.
            </p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <h3 className="font-display text-xl font-semibold text-stone-900">
              {formTitle}
            </h3>

            {/* Name fields side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={errors.firstName}
                placeholder="Jane"
                required
              />
              <Input
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={errors.lastName}
                placeholder="Doe"
                required
              />
            </div>

            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              placeholder="jane@example.com"
              required
            />

            <Input
              label="Phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
              placeholder="(555) 123-4567"
              required
            />

            {isEventForm && (
              <>
                <div>
                  <Input
                    label="Event Date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    error={errors.eventDate}
                    min={getTomorrowDate()}
                    required
                  />
                  {blockedDates.length > 0 && (
                    <p className="mt-1.5 text-xs text-stone-400">
                      Some dates may be unavailable. We&apos;ll confirm availability.
                    </p>
                  )}
                </div>

                <Input
                  label="Location / Venue"
                  value={locationAddress}
                  onChange={(e) => setLocationAddress(e.target.value)}
                  error={errors.locationAddress}
                  placeholder="Venue name or address"
                  required
                />

                <Input
                  label="Number of Guests"
                  type="number"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  error={errors.guestCount}
                  placeholder="50"
                  min={1}
                  required
                />

                <Select
                  label="Menu Type"
                  value={menuType}
                  onChange={(e) => setMenuType(e.target.value)}
                  options={menuTypeOptions}
                  placeholder="Select menu type"
                  error={errors.menuType}
                />
              </>
            )}

            <Textarea
              label={isEventForm ? 'Additional Notes (optional)' : 'Interest / Message'}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder={
                isEventForm
                  ? 'Anything else we should know about your event...'
                  : "Tell us what you're interested in..."
              }
              maxLength={500}
              showCount
            />

            {submitError && (
              <p className="text-sm text-red-500 bg-red-50 rounded-lg p-3">
                {submitError}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send Inquiry'
              )}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}
