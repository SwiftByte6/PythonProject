"use client";

import {
	FiClock,
} from "react-icons/fi";
import { useUserIdentity } from "@/lib/useUserIdentity";
import Image from "next/image";
import GenderButton from "@/components/GenderButton";
import ProfileMiniCard from "@/components/ProfileMiniCard";
import CalendarMiniCard from "@/components/CalendarMiniCard";



export default function DashboardPage() {
	const user = useUserIdentity();
	const tasks = [
		{ title: "Web Dashboard", status: "completed", due: "3 days left" },
		{ title: "Mobile App", status: "completed", due: "25 days left" },
		{ title: "Animate illustration", status: "completed", due: "7 days left" },
	];

	const members = ["Ali Ahmad", "Maria Memon", "Maria Memon"];
	const gender = user?.gender;
	const normalizedGender = String(gender || "").toLowerCase();
	const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);
	const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
	const resolvedHero = isGirl ? "/FemaleHero.png" : isBoy ? "/MaleHero.png" : null;

	return (
		<section className="h-full w-full px-0 pb-0 pt-0 sm:px-1 sm:pb-1">
			<div className="relative h-full rounded-[28px] sm:p-3">
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.2),transparent_45%),radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_35%)]" />

				<div className="grid h-full gap-3 lg:grid-cols-[minmax(0,1fr)_292px]">
					<div className="relative min-h-0  rounded-[22px]  p-3 sm:p-4">
						{/**Upper hero banner section */}
						<section className="relative mb-3  rounded-[22px] border border-black/10 bg-white/25 p-4 sm:p-5">
							<div className="max-w-105">
								<h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-[3.35rem]">Today Task</h1>
								<p className="mt-1 text-sm font-medium text-white/75">Check your daily tasks and schedules</p>
								<GenderButton href="/dashboard/today" gender={gender} variant="schedule" className="mt-4">
									Today&apos;s schedule
								</GenderButton>
							</div>

							<div className="pointer-events-none absolute right-0 bottom-0">
								{resolvedHero ? (
									<Image
										src={resolvedHero}
										width={300}
										height={350}
										alt="hero"
										className="z-99 h-60 w-auto object-contain sm:h-70"
									/>
								) : (
									<div className="h-60 w-45 rounded-full bg-white/20" />
								)}
							</div>
						</section>

						<section className="grid gap-3 xl:grid-cols-3">
							{tasks.map((task) => (
								<article key={task.title} className="rounded-[20px] border border-white/20 bg-white/35 p-3 text-white/90 shadow-sm backdrop-blur-md">
									<div className="text-[11px] font-semibold text-white/60">Nov 26, 2022</div>
									<h3 className="mt-2 text-[26px] font-black leading-none">{task.title}</h3>
									<p className="mt-1 text-xs font-medium text-white/60">Designing</p>
									<div className="mt-2 flex items-center gap-2 text-sm font-bold text-white/80">
										<span className="h-2.5 w-2.5 rounded-xs bg-green-500" />
										{task.status}
									</div>
									<div className="mt-5 flex items-center justify-between">
										<div className="flex -space-x-1.5">
											<div className="grid h-7 w-7 place-items-center rounded-full border border-white/80 bg-[#8d6ac9] text-[10px] font-bold text-white">AK</div>
											<div className="grid h-7 w-7 place-items-center rounded-full border border-white/80 bg-[#5f95df] text-[10px] font-bold text-white">RM</div>
											<div className="grid h-7 w-7 place-items-center rounded-full border border-white/80 bg-[#d07ecf] text-white">+</div>
										</div>
										<span className="rounded-full bg-[#f2a360] px-2.5 py-1 text-[10px] font-bold text-white">{task.due}</span>
									</div>
								</article>
							))}
						</section>

						<section className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
							<article className="rounded-[20px] border border-white/20 bg-white/35 p-3 backdrop-blur-md">
								<h4 className="text-xl font-black text-white/90">Tasks Completed</h4>
								<svg viewBox="0 0 420 120" className="mt-2 h-28 w-full sm:h-31.25">
									<path d="M0 88 C 42 98, 70 52, 110 70 S 178 110, 218 80 S 272 20, 318 48 S 380 98, 420 62" fill="none" stroke="#7d5dcc" strokeWidth="4" />
									{[[52, 86], [108, 70], [218, 80], [318, 48], [393, 77]].map((dot, i) => (
										<circle key={i} cx={dot[0]} cy={dot[1]} r="4.5" fill="#d8c6ff" stroke="#7d5dcc" strokeWidth="2" />
									))}
								</svg>
							</article>

							<article className="rounded-[20px] border border-white/20 bg-white/35 p-3 backdrop-blur-md">
								<h4 className="text-xl font-black text-white/90">Team Members</h4>
								<div className="mt-3 space-y-2">
									{members.map((member, index) => (
										<div key={`${member}-${index}`} className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2">
											<div className="flex items-center gap-2.5">
												<div className="grid h-8 w-8 place-items-center rounded-full bg-[#7952bd] text-xs font-bold text-white">
													{member.split(" ").map((part) => part[0]).join("").slice(0, 2)}
												</div>
												<div>
													<div className="text-sm font-bold text-white/85">{member}</div>
													<div className="text-[11px] text-white/60">UI/UX Designer</div>
												</div>
											</div>
											<FiClock className="h-4 w-4 text-white/60" />
										</div>
									))}
								</div>
								<GenderButton href="/dashboard/tasks" gender={gender} variant="block" className="mt-3">
									See all
								</GenderButton>
							</article>
						</section>
					</div>

					<aside className="flex min-h-0 flex-col gap-3">
						<ProfileMiniCard
							name={user?.name}
							role={isGirl ? "Girl / Designer" : "Boy / Designer"}
							description="Focused on clean collaboration, simple workflows, and keeping the dashboard consistent."
							gender={gender}
							streak="12 days"
						/>

						<CalendarMiniCard />
					</aside>
				</div>
			</div>
		</section>
	);
}