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

export async function POST(request, { params }) {
  try {
    const { goalId } = await params;
    const supabase = getSupabase();
    const body = await request.json();

    const payload = {
      goal_id: goalId,
      title: body.title,
      description: body.description ?? null,
      status: body.status || "active",
      sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
    };

    const { data, error } = await supabase
      .from("goal_parts")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error.message || "Failed to create goal part" }, { status: 500 });
  }
}
