'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

function VerifyEmailContent() {
  const params = useSearchParams();
  const success = params.get('success') === 'true';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm text-center">
        <span className="text-4xl font-headline italic text-primary mb-8 block">theRank</span>

        {success ? (
          <>
            <span className="material-symbols-outlined text-5xl text-primary mb-4 block">
              check_circle
            </span>
            <h1 className="font-headline text-2xl text-on-surface mb-3">Email verified</h1>
            <p className="text-outline text-sm font-body mb-8">
              Your account is now active. Start building your list.
            </p>
            <Link
              href="/auth/login"
              className="inline-block font-label uppercase tracking-widest text-xs px-8 py-3 bg-primary text-on-primary hover:scale-105 transition-transform duration-200"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-5xl text-error mb-4 block">
              cancel
            </span>
            <h1 className="font-headline text-2xl text-on-surface mb-3">Verification failed</h1>
            <p className="text-outline text-sm font-body mb-8">
              The link may have expired or already been used. Try registering again.
            </p>
            <Link
              href="/auth/register"
              className="inline-block font-label uppercase tracking-widest text-xs px-8 py-3 border border-primary/30 text-primary hover:bg-primary hover:text-on-primary transition-all duration-200"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
