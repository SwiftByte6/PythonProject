'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const GENDER_OPTIONS = ['male', 'female', 'non-binary', 'prefer-not-to-say'];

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
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 text-white"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(11, 15, 25, 0.4) 0%, rgba(3, 5, 10, 0.55) 100%), url('/homebg.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.15),transparent_40%),radial-gradient(circle_at_80%_10%,rgba(120,180,255,0.18),transparent_40%)]" />

      <section className="relative z-10 w-full max-w-md rounded-[22px] border border-white/20 bg-black/20 px-7 py-8 shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-[10px] sm:px-9">
        <h1 className="mb-8 text-center text-4xl font-bold tracking-tight">Sign up</h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-white/85">Name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full border-0 border-b border-black/70 bg-transparent px-0 pb-1.5 pt-1 text-sm text-white outline-none placeholder:text-white/45 focus:border-white"
              placeholder="Your name"
              autoComplete="name"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-white/85">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full border-0 border-b border-black/70 bg-transparent px-0 pb-1.5 pt-1 text-sm text-white outline-none placeholder:text-white/45 focus:border-white"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-white/85">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border-0 border-b border-black/70 bg-transparent px-0 pb-1.5 pt-1 text-sm text-white outline-none placeholder:text-white/45 focus:border-white"
              placeholder="At least 6 characters"
              autoComplete="new-password"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-white/85">Confirm Password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full border-0 border-b border-black/70 bg-transparent px-0 pb-1.5 pt-1 text-sm text-white outline-none placeholder:text-white/45 focus:border-white"
              placeholder="Repeat password"
              autoComplete="new-password"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-white/85">Gender</span>
            <select
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              className="w-full appearance-none border-0 border-b border-black/70 bg-transparent px-0 pb-1.5 pt-1 text-sm text-white outline-none focus:border-white"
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
            <p className="rounded-lg border border-red-300/20 bg-red-500/15 px-3 py-2 text-sm text-red-100">{error}</p>
          ) : null}

          {infoMessage ? (
            <p className="rounded-lg border border-emerald-200/20 bg-emerald-500/15 px-3 py-2 text-sm text-emerald-100">{infoMessage}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-full bg-black px-5 py-2.5 text-lg font-bold text-white transition hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-3 text-center text-sm font-semibold text-white/90">
          Already have a account{' '}
          <Link href="/login" className="text-white underline underline-offset-2">
            Log in
          </Link>
        </p>

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={socialLoading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-70"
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