import { NextResponse } from "next/server";

const API_BASE_URL = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || "http://127.0.0.1:8000";

export async function PUT(request, { params }) {
  try {
    const body = await request.json();
    const response = await fetch(`${API_BASE_URL}/todos/${params.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    return NextResponse.json({ message: "Failed to update todo" }, { status: 502 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const response = await fetch(`${API_BASE_URL}/todos/${params.id}`, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") || "application/json",
      },
    });
  } catch (error) {
    return NextResponse.json({ message: "Failed to delete todo" }, { status: 502 });
  }
}
