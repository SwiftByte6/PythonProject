import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export async function GET(request) {
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("placeholder-url") || supabaseAnonKey.includes("placeholder-anon-key")) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return NextResponse.json(
      {
        user: null,
        authenticated: false,
      },
      { status: 200 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  const authedSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  const { data: profileData } = await authedSupabase
    .from("profiles")
    .select("full_name, gender, avatar_url")
    .eq("id", data.user.id)
    .maybeSingle();

  return NextResponse.json(
    {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        name: profileData?.full_name ?? data.user.user_metadata?.full_name ?? null,
        gender: profileData?.gender ?? data.user.user_metadata?.gender ?? "female",
        avatarUrl: profileData?.avatar_url ?? data.user.user_metadata?.avatar_url ?? null,
        leetcodeUsername: data.user.user_metadata?.leetcode_username ?? null,
      },
    },
    { status: 200 }
  );
}
