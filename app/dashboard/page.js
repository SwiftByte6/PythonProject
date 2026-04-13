"use client";

import { useUserIdentity } from "@/lib/useUserIdentity";
import Image from "next/image";
import GenderButton from "@/components/GenderButton";
import ProfileMiniCard from "@/components/ProfileMiniCard";
import CalendarMiniCard from "@/components/CalendarMiniCard";
import ProductivityChart from "@/components/ProductivityChart";
import RecentTaskLogs from "@/components/RecentTaskLogs";

export default function DashboardPage() {
	const user = useUserIdentity();
	const tasks = [
		{ title: "Web Dashboard", status: "completed", due: "3 days left", category: "Designing" },
		{ title: "Mobile App", status: "completed", due: "25 days left", category: "Development" },
		{ title: "Animate illustration", status: "completed", due: "7 days left", category: "Graphics" },
	];

	const gender = user?.gender;
	const normalizedGender = String(gender || "").toLowerCase();
	const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);
	const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
	const resolvedHero = isGirl ? "/FemaleHero.png" : isBoy ? "/MaleHero.png" : null;

	return (
		<section className="min-h-screen w-full px-0 pb-0 pt-0">
			<div className="relative min-h-screen">
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.15),transparent_40%),radial-gradient(circle_at_70%_50%,rgba(255,255,255,0.08),transparent_45%)]" />

				<div className="grid min-h-full gap-4 xl:grid-cols-[1fr_320px]">
					<div className="relative flex flex-col gap-4 min-h-0">
						{/**Upper hero banner section */}
						<section className="relative overflow-hidden rounded-[32px] border border-white/20 bg-white/15 p-6 sm:p-10 shadow-2xl backdrop-blur-md">
							<div className="relative z-10 max-w-md">
								<h1 className="text-4xl font-black tracking-tight text-white sm:text-[3.8rem] leading-[1.1]">Today Task</h1>
								<p className="mt-3 text-lg font-medium text-white/70 max-w-[280px]">Check your daily tasks and refine your schedules</p>
								<GenderButton href="/dashboard/today" gender={gender} variant="schedule" className="mt-8 px-8 py-4 text-base font-bold transition-all hover:scale-105 active:scale-95">
									Today&apos;s schedule
								</GenderButton>
							</div>

							<div className="pointer-events-none absolute right-0 bottom-0 z-0 opacity-90 transition-transform duration-700 hover:scale-110">
								{resolvedHero ? (
									<Image
										src={resolvedHero}
										width={400}
										height={450}
										alt="hero"
										className="h-64 w-auto object-contain sm:h-85 lg:h-96"
									/>
								) : (
									<div className="h-60 w-45 rounded-full bg-white/10 blur-3xl mr-10 mb-10" />
								)}
							</div>
						</section>

						{/* Redesigned Task Cards */}
						<section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
							{tasks.map((task) => (
								<article key={task.title} className="group relative overflow-hidden rounded-[28px] border border-white/20 bg-white/10 p-5 text-white/90 transition-all duration-300 hover:bg-white/15 hover:border-white/30 hover:-translate-y-1 shadow-lg backdrop-blur-xl">
									<div className="flex items-center justify-between">
										<div className="text-[10px] font-bold uppercase tracking-widest text-white/40">Nov 26, 2022</div>
										<span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-black text-white/60 tracking-wider transition-colors group-hover:bg-white/10 group-hover:text-white/80">{task.due}</span>
									</div>
									<h3 className="mt-4 text-[24px] font-black leading-tight tracking-tight scale-y-95 origin-left">{task.title}</h3>
									<p className="mt-1 text-xs font-bold text-white/40 uppercase tracking-tighter">{task.category}</p>
									
									<div className="mt-6 flex items-center justify-between">
										<div className="flex items-center gap-2 text-xs font-black text-white/80">
											<div className="relative flex h-3 w-3">
												<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40"></span>
												<span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
											</div>
											{task.status}
										</div>

										<div className="flex -space-x-2">
											{[1, 2, 3].map((i) => (
												<div key={i} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/10 bg-white/10 text-[10px] font-black ring-2 ring-black/5 transition-transform hover:scale-110 hover:z-10 ${i === 1 ? 'bg-[#8d6ac9]' : i === 2 ? 'bg-[#5f95df]' : 'bg-[#d07ecf]'}`}>
													{i === 3 ? "+" : i === 1 ? "AK" : "RM"}
												</div>
											))}
										</div>
									</div>
								</article>
							))}
						</section>

						<section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
							<article className="rounded-[28px] border border-white/15 bg-white/10 p-6 shadow-xl backdrop-blur-2xl">
								<ProductivityChart />
							</article>

							<article className="rounded-[28px] border border-white/15 bg-white/10 p-6 shadow-xl backdrop-blur-2xl">
								<RecentTaskLogs />
								<GenderButton href="/dashboard/tasks" gender={gender} variant="block" className="mt-6 font-bold opacity-80 hover:opacity-100 bg-white/10 hover:bg-white/20 border-white/10">
									See full activity
								</GenderButton>
							</article>
						</section>
					</div>

					<aside className="relative flex flex-col gap-4">
						<div className="sticky top-4 flex flex-col gap-4">
							<ProfileMiniCard
								name={user?.name}
								role={isGirl ? "Girl / Designer" : "Boy / Designer"}
								gender={gender}
								streak="12 days"
							/>
							<CalendarMiniCard />
						</div>
					</aside>
				</div>
			</div>
		</section>
	);
}