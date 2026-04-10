'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCurrentDemoUser, signUpDemo } from '../../lib/demoAuth';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (getCurrentDemoUser()) {
      router.replace('/dashboard');
    }
  }, [router]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      signUpDemo({ name, email, password });
      router.push('/dashboard');
    } catch (signupError) {
      setError(signupError.message || 'Unable to create your account.');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen overflow-y-auto bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.18),_transparent_30%),linear-gradient(180deg,_#050816_0%,_#0B0F1A_55%,_#111827_100%)] px-6 py-10 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-7xl items-center">
        <div className="grid w-full gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="space-y-5 rounded-[2rem] border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#9CA3AF]">Create account</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Build your workspace identity.</h1>
            <p className="max-w-xl text-sm leading-7 text-[#CBD5E1] sm:text-base">
              Create a profile, save your local login, and return straight to your dashboard whenever you need it.
            </p>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5 text-sm text-[#9CA3AF]">
              Your profile becomes the identity used across the canvas, team list, and invite flow in this workspace.
            </div>
          </section>

          <section className="relative">
            <div className="absolute inset-0 -z-10 rounded-[2rem] bg-[#F97316]/10 blur-3xl" />
            <form onSubmit={handleSubmit} className="glass-panel space-y-5 rounded-[2rem] border border-white/10 p-8 shadow-2xl shadow-black/30">
              <div>
                <h2 className="text-2xl font-bold text-white">Create your account</h2>
                <p className="mt-2 text-sm text-[#9CA3AF]">This demo stores the profile locally so you can sign in again later.</p>
              </div>

              {error ? <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div> : null}

              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9CA3AF]">Full name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition placeholder:text-white/20 focus:border-[#3B82F6]"
                  placeholder="Alex Morgan"
                  autoComplete="name"
                  required
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9CA3AF]">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition placeholder:text-white/20 focus:border-[#3B82F6]"
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9CA3AF]">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition placeholder:text-white/20 focus:border-[#3B82F6]"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9CA3AF]">Confirm password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition placeholder:text-white/20 focus:border-[#3B82F6]"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#3B82F6] px-4 py-3 font-semibold text-white transition hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Create account and open dashboard'}
              </button>

              <p className="text-center text-sm text-[#9CA3AF]">
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-white transition hover:text-[#93C5FD]">
                  Sign in
                </Link>
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}