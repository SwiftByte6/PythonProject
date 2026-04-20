import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

function getSupabase() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase is not configured.");
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

export async function GET(_request, { params }) {
  try {
    const supabase = getSupabase();
    const { userId } = await params;

    const { data: todos, error } = await supabase
      .from("todos")
      .select("id, completed, due_date, created_at")
      .eq("user_id", userId);

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    const all = todos || [];
    const now = new Date();
    const completed = all.filter((todo) => Boolean(todo.completed)).length;
    const overdue = all.filter((todo) => !todo.completed && todo.due_date && new Date(todo.due_date) < now).length;
    const total = all.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const productivityScore = Math.max(0, Math.min(100, Math.round(completionRate * 0.8 + (total > 0 ? 20 : 0) - overdue * 3)));
    const consistencyScore = completionRate;

    const burnout = overdue >= 8 ? "high" : overdue >= 3 ? "medium" : "low";
    const insight =
      total === 0
        ? "No task history yet. Add tasks to generate behavioral insights."
        : `You completed ${completed} of ${total} tasks with ${overdue} overdue.`;

    return NextResponse.json(
      {
        glimpse: productivityScore,
        burnout,
        productivity_score: productivityScore,
        consistency_score: consistencyScore,
        tasks_total: total,
        tasks_completed: completed,
        tasks_overdue: overdue,
        focus_time: "afternoon",
        goal_at_risk: null,
        risk_level: burnout,
        predicted_missed_tasks: [],
        behavior_pattern: completionRate >= 70 ? "steady finisher" : "inconsistent planner",
        insight,
        suggestion:
          overdue > 0
            ? "Clear at least one overdue task first, then continue with high-priority work."
            : "Maintain momentum with one meaningful completed task today.",
        next_best_action:
          overdue > 0
            ? "Pick the oldest overdue task and complete it now."
            : "Complete one pending medium/high priority task.",
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ message: error.message || "Failed to generate productivity insights" }, { status: 500 });
  }
}
