const FALLBACK_API_BASE_URL = "http://127.0.0.1:8000";

export function getApiBaseUrl() {
  const rawBaseUrl = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || FALLBACK_API_BASE_URL;
  return rawBaseUrl.replace(/\/+$/, "");
}