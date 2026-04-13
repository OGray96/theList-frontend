'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '@/lib/api/auth';
import { useAuth } from '@/context/AuthContext';

const inputClass =
  'w-full bg-surface border border-outline-variant px-4 py-3 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm';

const labelClass = 'block font-label uppercase tracking-widest text-xs text-outline mb-2';

export default function RegisterPage() {
  const { refresh } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.register(form);
      await refresh();
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-12 text-center">
          <span className="text-4xl font-headline italic text-primary">theRank</span>
          <p className="text-outline text-sm font-label uppercase tracking-widest mt-2">
            Create your account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-error/10 border border-error/30 text-error px-4 py-3 text-sm font-label">
              {error}
            </div>
          )}

          <div>
            <label className={labelClass}>
              Username{' '}
              <span className="text-outline-variant normal-case tracking-normal">
                (your list URL: therank.ing/username)
              </span>
            </label>
            <input
              type="text"
              value={form.username}
              onChange={set('username')}
              required
              minLength={3}
              maxLength={50}
              pattern="[a-zA-Z0-9_-]+"
              placeholder="letters, numbers, _ or -"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={set('email')}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              required
              minLength={8}
              placeholder="8 characters minimum"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] py-4 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading ? 'Creating account...' : 'Start Your List'}
          </button>
        </form>

        <p className="text-center text-outline text-xs font-label uppercase tracking-widest mt-8">
          Already a member?{' '}
          <Link href="/auth/login" className="text-primary hover:text-on-surface transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
