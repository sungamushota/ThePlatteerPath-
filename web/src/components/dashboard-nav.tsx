'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Settings } from 'lucide-react'

interface DashboardNavProps {
  businessName: string
}

export function DashboardNav({ businessName }: DashboardNavProps) {
  const pathname = usePathname()

  const links = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/inquiries', label: 'Inquiries' },
    { href: '/orders', label: 'Orders' },
    { href: '/menu', label: 'Menu' },
    { href: '/clients', label: 'Clients' },
  ]

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-800 bg-stone-900/95 backdrop-blur-md shadow-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            The PlatterPath
          </span>
          <div className="hidden items-center gap-1 sm:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant="ghost"
                  size="sm"
                  className={
                    isActive(link.href)
                      ? 'bg-gold-500/20 text-gold-300 hover:bg-gold-500/30 hover:text-gold-200'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800'
                  }
                >
                  {link.label}
                </Button>
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-stone-400 sm:inline">
            {businessName}
          </span>
          <Link href="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="text-stone-300 hover:text-white hover:bg-stone-800"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
      {/* Mobile nav */}
      <div className="flex items-center gap-1 overflow-x-auto px-4 pb-2 sm:hidden">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            <Button
              variant="ghost"
              size="sm"
              className={
                isActive(link.href)
                  ? 'bg-gold-500/20 text-gold-300 text-xs whitespace-nowrap'
                  : 'text-stone-400 text-xs whitespace-nowrap'
              }
            >
              {link.label}
            </Button>
          </Link>
        ))}
      </div>
    </header>
  )
}
