import Link from 'next/link';

const highlights = [
  {
    title: 'Fast workspace setup',
    description: 'Create your workspace, organize goals, and jump into the infinite canvas without a long onboarding flow.',
  },
  {
    title: 'Infinite canvas',
    description: 'Arrange images and notes freely in every direction with full zoom, rotation, and layout controls.',
  },
  {
    title: 'Simple account flow',
    description: 'Use the login and signup pages to store your profile and return to your dashboard.',
  },
];

export default function GetStartedPage() {
  return (
    <main className="relative min-h-screen overflow-y-auto bg-[#f7f3df] text-black">
      <div className="pointer-events-none absolute -left-12 top-8 h-44 w-44 border-2 border-black bg-[#f5d34e]/70" />
      <div className="pointer-events-none absolute -right-10 top-24 h-36 w-36 border-2 border-black bg-[#b9dcff]/70" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(17,17,17,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(17,17,17,0.04)_1px,transparent_1px)] bg-size-[42px_42px]" />
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-6 py-12 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-8">
            <div className="inline-flex items-center gap-2 border-2 border-black bg-white px-4 py-2 text-[10px] font-black uppercase tracking-[0.28em] text-black/70">
              Productivity workspace
            </div>

            <div className="space-y-5">
              <h1 className="max-w-2xl text-5xl font-black tracking-tight uppercase sm:text-6xl lg:text-7xl">
                Start a personal space that feels ready on day one.
              </h1>
              <p className="max-w-xl text-base leading-7 text-black/75 sm:text-lg">
                Get started with a clean dashboard, lightweight account pages, and an infinite canvas built for fast creative work.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="inline-flex items-center justify-center border-2 border-black bg-[#9fd3b2] px-6 py-3.5 text-xs font-black uppercase tracking-widest transition hover:bg-emerald-300">
                Create account
              </Link>
              <Link href="/login" className="inline-flex items-center justify-center border-2 border-black bg-[#b9dcff] px-6 py-3.5 text-xs font-black uppercase tracking-widest transition hover:bg-blue-300">
                Sign in
              </Link>
              <Link href="/dashboard" className="inline-flex items-center justify-center border-2 border-black bg-white px-6 py-3.5 text-xs font-black uppercase tracking-widest transition hover:bg-[#f5f5f5]">
                Open dashboard
              </Link>
            </div>
          </section>

          <section className="relative">
            <div className="space-y-6 border-2 border-black bg-white p-6 shadow-[8px_8px_0px_#000] sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-black/60">Workspace preview</p>
                  <h2 className="mt-2 text-2xl font-black">Everything in one place</h2>
                </div>
                <div className="border-2 border-black bg-[#9fd3b2] px-3 py-1 text-[10px] font-black uppercase tracking-widest">
                  Ready
                </div>
              </div>

              <div className="grid gap-4">
                {highlights.map((item) => (
                  <article key={item.title} className="border-2 border-black bg-[#f7f3df] p-4">
                    <h3 className="text-base font-black">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 font-semibold text-black/70">{item.description}</p>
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