"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    router.push("/dashboard");
  };

  return (
    <div className="relative h-screen w-full flex items-center justify-center overflow-hidden font-sans">
      {/* Anime background */}
      <div className="anime-bg" />

      {/* Floating orbs */}
      <div className="fixed top-[10%] right-[15%] w-[350px] h-[350px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.2)_0%,transparent_70%)] blur-[50px] animate-float" />
      <div className="fixed bottom-[15%] left-[10%] w-[300px] h-[300px] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.15)_0%,transparent_70%)] blur-[40px] animate-float delay-2000" />

      {/* Login card */}
      <div className="relative z-10 glass rounded-3xl p-10 max-w-md w-[90%] animate-slide-up">
        {/* Logo */}
        <div className="flex justify-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7c3aed] to-[#db2777] flex items-center justify-center text-2xl shadow-[0_0_25px_rgba(124,58,237,0.5)]">
            ✦
          </div>
        </div>

        <h1 className="gradient-text text-3xl font-bold text-center mb-1">
          {isSignup ? "Create Account" : "Welcome Back"}
        </h1>
        <p className="text-slate-400 text-sm text-center mb-7">
          {isSignup ? "Join Life OS and start organizing your life" : "Sign in to your Life OS dashboard"}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isSignup && (
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1.5 block">
                Full Name
              </label>
              <input
                id="login-name"
                type="text"
                className="glass-input !p-3 shadow-inner"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1.5 block">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="glass-input !p-3 shadow-inner"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1.5 block">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="glass-input !p-3 shadow-inner"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {!isSignup && (
            <div className="text-right">
              <span className="text-[12px] text-violet-500 hover:text-violet-400 transition-colors cursor-pointer font-medium">
                Forgot password?
              </span>
            </div>
          )}

          <button id="login-submit-btn" type="submit" className="btn-primary w-full mt-2 text-base shadow-xl">
            {isSignup ? "Create Account" : "Sign In"} →
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-violet-500/15" />
          <span className="text-xs text-slate-500 font-medium">or continue with</span>
          <div className="flex-1 h-px bg-violet-500/15" />
        </div>

        {/* Social buttons */}
        <div className="flex gap-2.5">
          {["Google", "GitHub"].map((provider) => (
            <button
              key={provider}
              onClick={() => router.push("/dashboard")}
              className="btn-ghost flex-1 py-2.5 text-sm flex items-center justify-center gap-2 border border-violet-500/10 shadow-sm"
            >
              <span className="text-base">{provider === "Google" ? "🔵" : "⚫"}</span> {provider}
            </button>
          ))}
        </div>

        {/* Toggle */}
        <p className="text-center mt-7 text-sm text-slate-400">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <span
            id="toggle-auth-mode"
            onClick={() => setIsSignup(!isSignup)}
            className="text-violet-500 cursor-pointer font-bold hover:text-violet-400 transition-colors"
          >
            {isSignup ? "Sign In" : "Sign Up"}
          </span>
        </p>
      </div>

      {/* Grid lines */}
      <div className="fixed inset-0 z-1 pointer-events-none bg-[linear-gradient(rgba(139,92,246,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.04)_1px,transparent_1px)] bg-[length:60px_60px]" />
    </div>
  );
}