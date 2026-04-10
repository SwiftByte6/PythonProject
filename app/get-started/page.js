import Link from 'next/link';

const highlights = [
  {
    title: 'Fast team setup',
    description: 'Create a workspace, invite collaborators, and jump into the canvas without a long onboarding flow.',
  },
  {
    title: 'Live collaboration',
    description: 'See teammates move around the same room, adjust layers, and shape ideas together in real time.',
  },
  {
    title: 'Simple account flow',
    description: 'Use the login and signup pages to store a lightweight local profile and return to your dashboard.',
  },
];

export default function GetStartedPage() {
  return (
    <main className="min-h-screen overflow-y-auto bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.22),transparent_30%),linear-gradient(180deg,#050816_0%,#0B0F1A_45%,#111827_100%)] text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-6 py-12 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.35em] text-[#9CA3AF]">
              Collaboration workspace
            </div>

            <div className="space-y-5">
              <h1 className="max-w-2xl text-5xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
                Start a team space that feels ready on day one.
              </h1>
              <p className="max-w-xl text-base leading-7 text-[#CBD5E1] sm:text-lg">
                Get started with a clean dashboard, lightweight account pages, and a shared canvas built for fast creative work.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="inline-flex items-center justify-center rounded-xl bg-[#3B82F6] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:bg-[#2563EB]">
                Create account
              </Link>
              <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                Sign in
              </Link>
              <Link href="/dashboard" className="inline-flex items-center justify-center rounded-xl px-6 py-3.5 text-sm font-semibold text-[#93C5FD] transition hover:text-white">
                Open dashboard
              </Link>
            </div>
          </section>

          <section className="relative">
            <div className="absolute inset-0 -z-10 rounded-4xl bg-[#3B82F6]/10 blur-3xl" />
            <div className="glass-panel space-y-6 rounded-4xl border border-white/10 p-6 shadow-2xl shadow-black/30 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#9CA3AF]">Workspace preview</p>
                  <h2 className="mt-2 text-2xl font-bold text-white">Everything in one place</h2>
                </div>
                <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Ready
                </div>
              </div>

              <div className="grid gap-4">
                {highlights.map((item) => (
                  <article key={item.title} className="rounded-2xl border border-white/8 bg-white/5 p-4">
                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#9CA3AF]">{item.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}