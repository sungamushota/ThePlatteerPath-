'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Link2,
  UserCheck,
  CircleDollarSign,
  MessageSquare,
  FileSearch,
  Send,
  UtensilsCrossed,
  ArrowRight,
  ChevronDown,
} from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null)
  const orbsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      // --- Hero entrance with staggered text reveal ---
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.hero-badge', { opacity: 0, y: 30, duration: 0.8, delay: 0.2 })
        .from(
          '.hero-word',
          {
            opacity: 0,
            y: 80,
            rotateX: 40,
            duration: 1,
            stagger: 0.08,
            ease: 'power4.out',
          },
          '-=0.5'
        )
        .from('.hero-sub', { opacity: 0, y: 30, duration: 0.8 }, '-=0.4')
        .from(
          '.hero-cta > *',
          { opacity: 0, y: 20, duration: 0.6, stagger: 0.12 },
          '-=0.3'
        )
        .from('.hero-scroll-hint', { opacity: 0, duration: 1 }, '-=0.2')

      // --- Parallax orbs on scroll ---
      gsap.to('.orb-1', {
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
        y: -200,
        x: 80,
        scale: 0.7,
        opacity: 0,
      })
      gsap.to('.orb-2', {
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
        y: -150,
        x: -60,
        scale: 0.6,
        opacity: 0,
      })
      gsap.to('.orb-3', {
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
        y: -100,
        scale: 1.3,
        opacity: 0,
      })

      // --- Section heading reveals with line draw ---
      gsap.utils.toArray<HTMLElement>('.section-heading').forEach((heading) => {
        const line = heading.querySelector('.heading-line')
        const title = heading.querySelector('.heading-title')
        const sub = heading.querySelector('.heading-sub')

        const stl = gsap.timeline({
          scrollTrigger: {
            trigger: heading,
            start: 'top 82%',
          },
        })

        if (line) stl.from(line, { scaleX: 0, duration: 0.6, ease: 'power3.inOut' })
        if (title) stl.from(title, { opacity: 0, y: 40, duration: 0.7, ease: 'power3.out' }, '-=0.3')
        if (sub) stl.from(sub, { opacity: 0, y: 20, duration: 0.5, ease: 'power3.out' }, '-=0.3')
      })

      // --- Feature cards: staggered scale + fade ---
      gsap.from('.feature-card', {
        scrollTrigger: { trigger: '.features-section', start: 'top 75%' },
        opacity: 0,
        y: 60,
        scale: 0.92,
        duration: 0.8,
        stagger: 0.2,
        ease: 'power3.out',
      })

      // --- Feature card icon spin on enter ---
      gsap.utils.toArray<HTMLElement>('.feature-icon').forEach((icon) => {
        gsap.from(icon, {
          scrollTrigger: { trigger: icon, start: 'top 85%' },
          rotate: -180,
          scale: 0,
          duration: 0.8,
          ease: 'back.out(1.7)',
        })
      })

      // --- Steps: horizontal connecting line draws + items slide in ---
      const stepsLine = document.querySelector('.steps-connecting-line')
      if (stepsLine) {
        gsap.from(stepsLine, {
          scrollTrigger: { trigger: '.steps-section', start: 'top 70%' },
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.2,
          ease: 'power2.inOut',
        })
      }

      gsap.from('.step-item', {
        scrollTrigger: { trigger: '.steps-section', start: 'top 70%' },
        opacity: 0,
        y: 50,
        duration: 0.7,
        stagger: 0.25,
        ease: 'power3.out',
      })

      // --- Step numbers: count up effect ---
      gsap.utils.toArray<HTMLElement>('.step-number').forEach((el) => {
        gsap.from(el, {
          scrollTrigger: { trigger: el, start: 'top 85%' },
          textContent: 0,
          duration: 0.8,
          ease: 'power2.out',
          snap: { textContent: 1 },
        })
      })

      // --- Stats: counter animation ---
      gsap.utils.toArray<HTMLElement>('.stat-value').forEach((el) => {
        gsap.from(el, {
          scrollTrigger: { trigger: el, start: 'top 88%' },
          opacity: 0,
          scale: 0.5,
          duration: 0.6,
          ease: 'back.out(1.7)',
        })
      })

      gsap.from('.stat-label', {
        scrollTrigger: { trigger: '.stats-section', start: 'top 85%' },
        opacity: 0,
        y: 15,
        duration: 0.5,
        stagger: 0.1,
        ease: 'power3.out',
      })

      // --- Stats dividers slide in ---
      gsap.from('.stat-divider', {
        scrollTrigger: { trigger: '.stats-section', start: 'top 85%' },
        scaleY: 0,
        duration: 0.6,
        stagger: 0.15,
        ease: 'power3.out',
      })

      // --- CTA parallax background ---
      gsap.to('.cta-bg-pattern', {
        scrollTrigger: {
          trigger: '.cta-section',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
        },
        y: -80,
        rotate: 3,
      })

      // --- CTA text reveal ---
      const ctaTl = gsap.timeline({
        scrollTrigger: { trigger: '.cta-section', start: 'top 75%' },
      })
      ctaTl
        .from('.cta-title-word', {
          opacity: 0,
          y: 50,
          duration: 0.7,
          stagger: 0.06,
          ease: 'power3.out',
        })
        .from('.cta-sub', { opacity: 0, y: 20, duration: 0.6 }, '-=0.3')
        .from('.cta-button', { opacity: 0, y: 20, scale: 0.9, duration: 0.5 }, '-=0.2')
        .from('.cta-fine', { opacity: 0, duration: 0.4 }, '-=0.1')

      // --- Floating nav shadow on scroll ---
      ScrollTrigger.create({
        start: 'top -80',
        onUpdate: (self) => {
          const nav = document.querySelector('.main-nav')
          if (nav) {
            if (self.direction === 1 && self.scroll() > 200) {
              nav.classList.add('nav-scrolled')
            } else if (self.scroll() < 100) {
              nav.classList.remove('nav-scrolled')
            }
          }
        },
      })
    })

    return () => ctx.revert()
  }, [])

  const features = [
    {
      icon: Link2,
      title: 'One Link for Every Lead',
      desc: 'Share your booking link on Instagram, in texts, anywhere. Clients tell you everything you need in 3 minutes.',
    },
    {
      icon: UserCheck,
      title: 'Clients Tracked Automatically',
      desc: 'Every inquiry builds your client database. Search any customer and see their full history in seconds.',
    },
    {
      icon: CircleDollarSign,
      title: 'Quotes That Collect Deposits',
      desc: 'Build professional quotes in minutes. Clients accept and pay deposits right from the link you send.',
    },
  ]

  const steps = [
    {
      icon: MessageSquare,
      step: '01',
      title: 'Client Fills Your Form',
      desc: 'Event details, guest count, dietary needs — everything you need to quote.',
    },
    {
      icon: FileSearch,
      step: '02',
      title: 'You Review & Quote',
      desc: 'See the full inquiry. Build a quote with your menu items and pricing.',
    },
    {
      icon: Send,
      step: '03',
      title: 'Client Accepts & Pays',
      desc: 'They review your quote and pay the deposit online. Done.',
    },
    {
      icon: UtensilsCrossed,
      step: '04',
      title: 'You Do Your Thing',
      desc: 'Focus on creating incredible food. The PlatterPath handles the rest.',
    },
  ]

  const stats = [
    { value: '3 min', label: 'Average form completion' },
    { value: '5+ hrs', label: 'Saved per week on admin' },
    { value: '$0', label: 'To start. Free for 3 months.' },
  ]

  // Split text into words for animation
  const splitWords = (text: string, className: string) =>
    text.split(' ').map((word, i) => (
      <span
        key={i}
        className={`${className} inline-block`}
        style={{ perspective: '600px' }}
      >
        {word}&nbsp;
      </span>
    ))

  return (
    <div className="overflow-hidden">
      {/* Nav */}
      <nav className="main-nav fixed top-0 left-0 right-0 z-50 bg-stone-900/95 backdrop-blur-md border-b border-stone-800 transition-all duration-500">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 h-16">
          <span className="font-display text-xl font-semibold text-white tracking-tight">
            The PlatterPath
          </span>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button
                variant="ghost"
                size="sm"
                className="text-stone-300 hover:text-white hover:bg-stone-800"
              >
                Log In
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section
        ref={heroRef}
        className="relative flex min-h-screen items-center pt-16 bg-gradient-to-b from-white via-gold-50/40 to-cream"
      >
        {/* Parallax gradient orbs */}
        <div ref={orbsRef} className="pointer-events-none absolute inset-0">
          <div className="orb-1 absolute top-32 -left-32 h-[500px] w-[500px] rounded-full bg-gold-200/50 blur-[120px]" />
          <div className="orb-2 absolute top-64 right-0 h-[400px] w-[400px] rounded-full bg-gold-100/60 blur-[100px]" />
          <div className="orb-3 absolute bottom-32 left-1/3 h-[300px] w-[300px] rounded-full bg-gold-300/30 blur-[80px]" />
        </div>

        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <div className="hero-badge mb-8 inline-flex items-center gap-2 rounded-full bg-gold-100 px-4 py-1.5 text-sm font-medium text-gold-700">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-500 animate-pulse" />
            Built for independent caterers
          </div>

          <h1 className="mb-6 font-display text-5xl font-semibold leading-[1.1] tracking-tight text-stone-900 sm:text-6xl lg:text-7xl overflow-hidden">
            <span className="block overflow-hidden">
              {splitWords('Your Booking Link.', 'hero-word')}
            </span>
            <span className="block overflow-hidden mt-1">
              {splitWords('Their First Impression.', 'hero-word text-gold-500')}
            </span>
          </h1>

          <p className="hero-sub mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-stone-600 sm:text-xl">
            Give every client a seamless experience — from first inquiry to
            deposit. One link. One platform. Zero chaos.
          </p>

          <div className="hero-cta flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/login">
              <Button size="lg" className="min-w-[180px]">
                Start Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg" className="min-w-[180px]">
                See How It Works
              </Button>
            </a>
          </div>

          {/* Scroll hint */}
          <div className="hero-scroll-hint absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
            <span className="text-xs tracking-widest uppercase text-stone-400">
              Scroll
            </span>
            <ChevronDown className="h-4 w-4 text-stone-400 animate-bounce" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section py-24 sm:py-32 bg-white border-y border-stone-100">
        <div className="mx-auto max-w-6xl px-6">
          <div className="section-heading mb-16 text-center">
            <div className="heading-line mx-auto mb-6 h-px w-16 bg-gold-400 origin-center" />
            <h2 className="heading-title mb-4 font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
              Replace Five Tools With One
            </h2>
            <p className="heading-sub mx-auto max-w-xl text-lg text-stone-600">
              Stop switching between DMs, notebooks, spreadsheets, and payment
              apps.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="feature-card group rounded-2xl border border-stone-200 bg-white p-8 shadow-sm transition-all duration-300 hover:border-gold-300 hover:shadow-xl hover:shadow-gold-100/50 hover:-translate-y-1"
              >
                <div className="feature-icon mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-50 text-gold-600 transition-colors group-hover:bg-gold-100">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-3 font-display text-xl font-semibold text-stone-900">
                  {feature.title}
                </h3>
                <p className="leading-relaxed text-stone-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="steps-section bg-stone-100/60 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="section-heading mb-16 text-center">
            <div className="heading-line mx-auto mb-6 h-px w-16 bg-gold-400 origin-center" />
            <h2 className="heading-title mb-4 font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
              How The PlatterPath Works
            </h2>
            <p className="heading-sub text-lg text-stone-600">
              Four steps. That&apos;s it.
            </p>
          </div>

          {/* Connecting line (desktop) */}
          <div className="relative">
            <div className="steps-connecting-line hidden lg:block absolute top-[42px] left-[12.5%] right-[12.5%] h-px bg-gold-300/50" />

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s) => (
                <div key={s.step} className="step-item relative text-center lg:text-left">
                  <div className="relative z-10 mb-4 flex items-center justify-center lg:justify-start">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-400 font-display text-lg font-bold text-white shadow-lg shadow-gold-400/30">
                      {s.step}
                    </span>
                  </div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gold-50 text-gold-600">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mb-2 font-display text-lg font-semibold text-stone-900">
                    {s.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-stone-600">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="stats-section border-y border-stone-200 bg-white py-20 overflow-hidden">
        <div className="mx-auto max-w-4xl px-6">
          <div className="grid grid-cols-3 gap-8 text-center">
            {stats.map((stat, i) => (
              <div key={stat.label} className="relative flex flex-col items-center">
                {i > 0 && (
                  <div className="stat-divider absolute left-0 top-1/2 -translate-y-1/2 h-12 w-px bg-stone-200 origin-center" />
                )}
                <p className="stat-value mb-1 font-display text-3xl font-bold text-gold-500 sm:text-4xl">
                  {stat.value}
                </p>
                <p className="stat-label text-sm text-stone-600">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="cta-section relative bg-stone-900 py-24 text-white sm:py-32 overflow-hidden">
        {/* Animated background pattern */}
        <div className="cta-bg-pattern pointer-events-none absolute inset-0 opacity-[0.03]">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>
        {/* Gold glow */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-gold-500/10 blur-[150px]" />

        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <h2 className="mb-6 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-5xl overflow-hidden">
            {splitWords(
              'Ready to look as professional as your food tastes?',
              'cta-title-word'
            )}
          </h2>
          <p className="cta-sub mx-auto mb-10 max-w-xl text-lg text-stone-400">
            Join the caterers who stopped chasing bookings and started growing.
          </p>
          <Link href="/login" className="cta-button inline-block">
            <Button
              size="lg"
              className="min-w-[220px] bg-gold-400 font-semibold text-stone-900 shadow-lg shadow-gold-400/20 hover:bg-gold-500 hover:shadow-gold-400/40 transition-all duration-300 hover:scale-105"
            >
              Start Your Free Trial
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <p className="cta-fine mt-4 text-sm text-stone-600">
            Free for 3 months. No credit card required.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-950 py-12 text-stone-600">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <span className="font-display text-lg text-stone-400">
            The PlatterPath
          </span>
          <div className="flex items-center gap-6 text-sm">
            <a
              href="/privacy"
              className="transition-colors hover:text-stone-300"
            >
              Privacy
            </a>
            <a
              href="/terms"
              className="transition-colors hover:text-stone-300"
            >
              Terms
            </a>
          </div>
          <p className="text-sm">Made with care for caterers</p>
        </div>
      </footer>
    </div>
  )
}
