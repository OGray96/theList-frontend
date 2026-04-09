'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

const inputClass =
  'w-full bg-surface border border-outline-variant px-4 py-3 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm';

const labelClass = 'block font-label uppercase tracking-widest text-xs text-outline mb-2';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-12 text-center">
          <span className="text-4xl font-headline italic text-primary">theRank</span>
          <p className="text-outline text-sm font-label uppercase tracking-widest mt-2">
            Sign in
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-error/10 border border-error/30 text-error px-4 py-3 text-sm font-label">
              {error}
            </div>
          )}

          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] py-4 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-outline text-xs font-label uppercase tracking-widest mt-8">
          No account?{' '}
          <Link href="/auth/register" className="text-primary hover:text-on-surface transition-colors">
            Join theRank
          </Link>
        </p>
      </div>
    </div>
  );
}
