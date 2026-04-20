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

export async function GET(request) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("user_id");

    let goalsQuery = supabase.from("goals").select("*").order("created_at", { ascending: false });
    if (userId) {
      goalsQuery = goalsQuery.eq("user_id", userId);
    }

    const { data: goals, error: goalsError } = await goalsQuery;
    if (goalsError) {
      return NextResponse.json({ message: goalsError.message }, { status: 500 });
    }

    const goalList = goals || [];
    if (goalList.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    const goalIds = goalList.map((goal) => goal.id);

    const [{ data: parts, error: partsError }, { data: todos, error: todosError }] = await Promise.all([
      supabase
        .from("goal_parts")
        .select("*")
        .in("goal_id", goalIds)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("todos")
        .select("*")
        .in("goal_id", goalIds)
        .order("created_at", { ascending: false }),
    ]);

    if (partsError) {
      return NextResponse.json({ message: partsError.message }, { status: 500 });
    }
    if (todosError) {
      return NextResponse.json({ message: todosError.message }, { status: 500 });
    }

    const todosByPart = new Map();
    const looseTodosByGoal = new Map();

    for (const todo of todos || []) {
      if (todo.goal_part_id) {
        const list = todosByPart.get(todo.goal_part_id) || [];
        list.push(todo);
        todosByPart.set(todo.goal_part_id, list);
      } else {
        const list = looseTodosByGoal.get(todo.goal_id) || [];
        list.push(todo);
        looseTodosByGoal.set(todo.goal_id, list);
      }
    }

    const partsByGoal = new Map();
    for (const part of parts || []) {
      const list = partsByGoal.get(part.goal_id) || [];
      list.push({
        ...part,
        todos: todosByPart.get(part.id) || [],
      });
      partsByGoal.set(part.goal_id, list);
    }

    const payload = goalList.map((goal) => ({
      ...goal,
      parts: partsByGoal.get(goal.id) || [],
      todos: looseTodosByGoal.get(goal.id) || [],
    }));

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: error.message || "Failed to fetch goals" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const supabase = getSupabase();
    const body = await request.json();

    const payload = {
      title: body.title,
      description: body.description ?? null,
      deadline: body.deadline || null,
      status: body.status || "active",
      user_id: body.user_id ?? null,
    };

    const { data, error } = await supabase
      .from("goals")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error.message || "Failed to create goal" }, { status: 500 });
  }
}
