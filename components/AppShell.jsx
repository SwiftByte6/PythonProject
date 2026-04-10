'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { FiArrowRight, FiBarChart2, FiGrid, FiLayers, FiMenu, FiPlusCircle, FiX } from 'react-icons/fi';

const sidebarLinks = [
  { href: '/dashboard', label: 'Overview', icon: FiGrid },
  { href: '/teams', label: 'Teams', icon: FiLayers },
  { href: '/teams/new', label: 'Create', icon: FiPlusCircle },
  { href: '/get-started', label: 'Start', icon: FiBarChart2 },
];

function DashboardSidebar({ mobile = false, onNavigate }) {
  return (
    <nav
      className={mobile
        ? 'flex flex-col gap-3'
        : 'fixed left-0 top-0 z-40 hidden h-screen w-24 flex-col items-center justify-between border-r border-white/10 bg-black/20 px-3 py-5 backdrop-blur-xl lg:flex'}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3B82F6] text-lg font-black text-white shadow-lg shadow-blue-500/30">
          C
        </div>

        <div className={mobile ? 'grid gap-2' : 'mt-8 grid gap-3'}>
          {sidebarLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                className={mobile
                  ? 'flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10'
                  : 'group flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10'}
                aria-label={link.label}
                title={link.label}
              >
                <Icon className="h-5 w-5" />
                {mobile ? <span>{link.label}</span> : null}
              </Link>
            );
          })}
        </div>
      </div>

      {!mobile ? (
        <Link href="/login" className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10" aria-label="Sign out" title="Sign out">
          <FiArrowRight className="h-5 w-5" />
        </Link>
      ) : null}
    </nav>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const showShell = useMemo(() => pathname?.startsWith('/dashboard'), [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!showShell) {
    return children;
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <DashboardSidebar />

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#050816]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
        </button>

        <div className="text-sm font-semibold tracking-[0.3em] text-[#9CA3AF]">COLLAB</div>

        <Link href="/login" className="text-sm font-semibold text-[#93C5FD]">
          Exit
        </Link>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute left-0 top-0 h-full w-[82%] max-w-sm border-r border-white/10 bg-[#0B0F1A] p-4" onClick={(event) => event.stopPropagation()}>
            <DashboardSidebar mobile onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <main className="min-h-screen lg:pl-24">{children}</main>
    </div>
  );
}