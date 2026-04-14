TITLE:
ProdIntel Collab

TAGLINE:
AI-guided task, goal, and collaboration system with real-time behavioral intelligence.

PROBLEM:
Task apps track checkboxes but miss behavior patterns, burnout signals, and execution quality.
Teams also switch between separate tools for planning, analytics, and collaboration.
This creates fragmented workflows and weak decision support.

SOLUTION:
A unified Next.js + FastAPI platform connects todos, goals, and collaborative canvases to user-scoped data.
A Gemini-powered RAG pipeline analyzes live Supabase data to generate productivity intelligence and recommendations.
Users get actionable insights, risk flags, and execution views inside the same workspace.

KEY FEATURES:
• User-scoped Todo CRUD with priority, due dates, completion timestamps, and filtering
• Goal management with parts/subtasks, progress rollups, timeline, and activity feed
• AI Insights panel with modal deep-dive (glimpse, burnout, consistency, focus time, risk level)
• Real-time collaboration room (Liveblocks): shared layers, text editing, resize, snap guides, live cursors
• Team canvas collaboration (Supabase Realtime + Fabric): synced objects, presence, undo/redo, export

AI FEATURES:
• RAG-based behavior analysis using live Supabase context + Gemini
• Structured productivity intelligence endpoint for frontend decision cards
• Personalized productivity recommendations endpoint
• Task pattern insights endpoint
• Burnout assessment endpoint with fallback logic when AI output fails

TECH STACK:
Frontend: Next.js 16 (App Router), React 19, Tailwind CSS 4, Framer Motion, React Icons, Fabric.js UI modules
Backend: FastAPI, Pydantic, Uvicorn, Python service layer
Database: Supabase Postgres (todos, goals, goal_parts, profiles, teams, canvas_elements, behavior logs/predictions)
AI: Google Gemini via google-generativeai, RAG context builder (SupabaseDataRetriever)
Authentication: Supabase Auth (email/password + Google OAuth), /api/user token-based profile resolution
Deployment: Not explicitly configured in repo (dev scripts for local Next.js + FastAPI)

SYSTEM ARCHITECTURE:
Next.js frontend calls local API route proxies, which forward Todo/Goal/AI requests to FastAPI.
FastAPI reads/writes Supabase and computes goal/task aggregates; AI router runs RAG + Gemini analysis.
Realtime collaboration is split into Liveblocks session state and Supabase Realtime-backed team canvas state.

INNOVATION:
The project combines two collaboration paradigms (Liveblocks session canvas + Supabase persistent team canvas) with a production-oriented AI layer that mixes deterministic scoring and Gemini-generated insights, including graceful fallback behavior when AI is unavailable.

USER FLOW:
1. User signs up/logs in via Supabase Auth and profile metadata is resolved.
2. User creates tasks/goals (with goal parts and subtasks) and tracks daily execution.
3. Dashboard visualizes productivity, recent logs, streak/activity, and AI intelligence cards.
4. User collaborates in live rooms or team canvases while continuing data-driven planning.

FUTURE SCOPE:
• Connect existing ML training/prediction modules into live API routes or retire them to reduce duplication
• Add semantic retrieval layer (embeddings/vector search) to strengthen RAG relevance
• Add production caching/rate-limiting for Gemini endpoints and scheduled trend snapshots
