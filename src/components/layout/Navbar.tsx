'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const NAV_LINKS = [
  { label: 'Movies', href: '/movies' },
  { label: 'TV', href: '/tv' },
  { label: 'Games', href: '/games' },
  { label: 'List Critics', href: '/critics' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    router.push('/');
  };

  return (
    <>
      <nav className="fixed top-0 w-full flex justify-between items-center px-6 md:px-8 py-4 bg-[#1A1614]/95 backdrop-blur-xl z-50 shadow-2xl shadow-black/50">
        <div className="flex items-center gap-8 md:gap-12">
          <Link
            href="/"
            className="text-2xl font-headline italic text-primary tracking-tight"
            onClick={() => setMenuOpen(false)}
          >
            theRank
          </Link>
          <div className="hidden md:flex gap-8 items-center">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="font-label uppercase tracking-widest text-xs text-on-surface-variant hover:text-on-surface transition-colors duration-300"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          {/* Desktop right side */}
          <div className="hidden md:flex items-center gap-6">
            {user ? (
              <>
                {(user as any).isAdmin && (
                  <Link
                    href="/admin"
                    className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/review/new"
                  className="font-label uppercase tracking-widest text-xs px-6 py-2 border border-primary/30 text-primary hover:bg-primary hover:text-on-primary transition-all duration-200"
                >
                  Add to the List
                </Link>
                <Link href={`/${user.username}`} title={user.displayName}>
                  <span className="material-symbols-outlined text-primary cursor-pointer text-3xl">
                    account_circle
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="font-label uppercase tracking-widest text-xs px-6 py-2 border border-primary/30 text-primary hover:bg-primary hover:text-on-primary transition-all duration-200"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  className="font-label uppercase tracking-widest text-xs text-outline-variant hover:text-on-surface transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile: account icon (logged-in only) + hamburger */}
          <div className="flex md:hidden items-center gap-3">
            {user && (
              <Link href={`/${user.username}`} onClick={() => setMenuOpen(false)}>
                <span className="material-symbols-outlined text-primary text-3xl">
                  account_circle
                </span>
              </Link>
            )}
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="text-on-surface-variant hover:text-on-surface transition-colors p-1"
              aria-label="Toggle menu"
            >
              <span className="material-symbols-outlined text-2xl">
                {menuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 bg-outline-variant h-px w-full opacity-10" />
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 top-[57px] z-40 bg-[#1A1614]/98 backdrop-blur-xl md:hidden flex flex-col px-6 py-8 gap-1 overflow-y-auto">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="font-label uppercase tracking-widest text-sm text-on-surface-variant hover:text-on-surface py-4 border-b border-outline-variant/10 transition-colors"
            >
              {link.label}
            </Link>
          ))}

          <div className="mt-4 flex flex-col gap-1">
            {user ? (
              <>
                {(user as any).isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="font-label uppercase tracking-widest text-sm text-outline hover:text-primary py-4 border-b border-outline-variant/10 transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href="/review/new"
                  onClick={() => setMenuOpen(false)}
                  className="font-label uppercase tracking-widest text-sm text-primary py-4 border-b border-outline-variant/10"
                >
                  + Add to the List
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-left font-label uppercase tracking-widest text-sm text-outline hover:text-on-surface py-4 transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMenuOpen(false)}
                  className="font-label uppercase tracking-widest text-sm text-primary py-4 border-b border-outline-variant/10"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMenuOpen(false)}
                  className="font-label uppercase tracking-widest text-sm text-on-surface-variant hover:text-on-surface py-4 transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
