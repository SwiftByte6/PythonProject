'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('female');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const GENDER_OPTIONS = ['female', 'male', 'non-binary', 'prefer-not-to-say'];

  const hasSupabaseConfig = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    return Boolean(
      url &&
      anon &&
      !url.includes('placeholder-url') &&
      !anon.includes('placeholder-anon-key')
    );
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.replace('/dashboard');
      }
    };

    restoreSession();
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setInfoMessage('');

    if (!name.trim()) {
      setError('Please enter your name.');
      setLoading(false);
      return;
    }

    if (!gender) {
      setError('Please select your gender.');
      setLoading(false);
      return;
    }

    if (!hasSupabaseConfig) {
      setError('Supabase auth is not configured. Add your env keys first.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            gender,
          },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      if (!data.session) {
        setInfoMessage('Account created. Check your email to verify, then log in.');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (signupError) {
      setError(signupError.message || 'Unable to create your account.');
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setSocialLoading(true);
    setError('');
    setInfoMessage('');

    if (!hasSupabaseConfig) {
      setError('Google auth needs Supabase keys in your .env.local file.');
      setSocialLoading(false);
      return;
    }

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (oauthError) {
      setError(oauthError.message || 'Google auth failed. Please try again.');
      setSocialLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f3df] px-4 py-8 text-black">
      <div className="pointer-events-none absolute -left-16 top-10 h-52 w-52 border-2 border-black bg-[#f5d34e]/60" />
      <div className="pointer-events-none absolute -right-14 bottom-8 h-44 w-44 border-2 border-black bg-[#c9b0dc]/60" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(17,17,17,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(17,17,17,0.04)_1px,transparent_1px)] bg-size-[42px_42px]" />

      <section className="relative z-10 w-full max-w-md border-2 border-black bg-white px-7 py-8 shadow-[8px_8px_0px_#000] sm:px-9">
        <div className="mb-6 inline-flex border-2 border-black bg-[#ffd4d4] px-3 py-1 text-[10px] font-black uppercase tracking-widest">
          New Account
        </div>
        <h1 className="mb-8 text-center text-4xl font-black tracking-tight uppercase">Sign Up</h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-black uppercase tracking-widest text-black/80">Name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none placeholder:text-black/40"
              placeholder="Your name"
              autoComplete="name"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-black uppercase tracking-widest text-black/80">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none placeholder:text-black/40"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-black uppercase tracking-widest text-black/80">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none placeholder:text-black/40"
              placeholder="At least 6 characters"
              autoComplete="new-password"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-black uppercase tracking-widest text-black/80">Confirm Password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none placeholder:text-black/40"
              placeholder="Repeat password"
              autoComplete="new-password"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-black uppercase tracking-widest text-black/80">Gender</span>
            <select
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              className="w-full appearance-none border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none"
              required
            >
              <option value="" className="text-black">
                Select gender
              </option>
              {GENDER_OPTIONS.map((option) => (
                <option key={option} value={option} className="text-black">
                  {option}
                </option>
              ))}
            </select>
          </label>

          {error ? (
            <p className="border-2 border-black bg-rose-300 px-3 py-2 text-sm font-bold text-black">{error}</p>
          ) : null}

          {infoMessage ? (
            <p className="border-2 border-black bg-[#9fd3b2] px-3 py-2 text-sm font-bold text-black">{infoMessage}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full border-2 border-black bg-[#9fd3b2] px-5 py-2.5 text-base font-black uppercase tracking-widest text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm font-bold text-black/90">
          Already have a account{' '}
          <Link href="/login" className="border-b-2 border-black text-black">
            Log in
          </Link>
        </p>

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={socialLoading}
          className="mt-6 flex w-full items-center justify-center gap-3 border-2 border-black bg-[#b9dcff] px-4 py-2.5 text-sm font-black uppercase tracking-widest text-black transition hover:bg-blue-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.8-6-6.2s2.7-6.2 6-6.2c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 2.6 14.7 1.7 12 1.7 6.8 1.7 2.6 6 2.6 11.3S6.8 20.9 12 20.9c6.9 0 9.1-4.9 9.1-7.4 0-.5 0-.9-.1-1.3H12Z" />
            <path fill="#34A853" d="M2.6 11.3c0 1.7.6 3.2 1.5 4.4l3.6-2.8c-.3-.7-.5-1.4-.5-2.2s.2-1.6.5-2.2L4.1 5.7c-.9 1.4-1.5 3.1-1.5 5.6Z" />
            <path fill="#FBBC05" d="M12 20.9c2.5 0 4.7-.8 6.2-2.3l-3-2.4c-.8.6-1.9 1.1-3.2 1.1-2.6 0-4.8-1.8-5.6-4.2l-3.7 2.8C4.3 18.8 7.9 20.9 12 20.9Z" />
            <path fill="#4285F4" d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.5h5.1c-.2 1.1-.9 2-1.9 2.7l3 2.4c1.7-1.6 2.9-3.9 2.9-7Z" />
          </svg>
          {socialLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>
      </section>
    </main>
  );
}