import { NextResponse } from "next/server";

const API_BASE_URL = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || "http://127.0.0.1:8000";

export async function GET(request) {
  const { search } = new URL(request.url);

  try {
    const response = await fetch(`${API_BASE_URL}/goals${search}`, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const text = await response.text();

    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    return NextResponse.json({ message: "Failed to reach backend goals API" }, { status: 502 });
  }
}
