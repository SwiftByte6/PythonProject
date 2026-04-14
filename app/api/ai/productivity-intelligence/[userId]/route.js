import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/apiBaseUrl";

const API_BASE_URL = getApiBaseUrl();

export async function GET(_request, { params }) {
  try {
    const response = await fetch(`${API_BASE_URL}/ai/productivity-intelligence/${params.userId}`, {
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
  } catch {
    return NextResponse.json({ message: "Failed to reach backend productivity intelligence API" }, { status: 502 });
  }
}
