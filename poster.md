TITLE:
ProdIntel Collab

TAGLINE:
AI-guided task, goal, and collaboration system with real-time behavioral intelligence.

PROBLEM:
Task apps track checkboxes but miss behavior patterns, burnout signals, and execution quality.
Teams also switch between separate tools for planning, analytics, and collaboration.
This creates fragmented workflows and weak decision support.

SOLUTION:
A unified Next.js platform connects todos, goals, and collaborative canvases to user-scoped data.
Built-in Next.js API routes analyze live Supabase data to generate productivity intelligence and recommendations.
Users get actionable insights, risk flags, and execution views inside the same workspace.

KEY FEATURES:
• User-scoped Todo CRUD with priority, due dates, completion timestamps, and filtering
• Goal management with parts/subtasks, progress rollups, timeline, and activity feed
• AI Insights panel with modal deep-dive (glimpse, burnout, consistency, focus time, risk level)
• Real-time collaboration room (Liveblocks): shared layers, text editing, resize, snap guides, live cursors
• Team canvas collaboration (Supabase Realtime + Fabric): synced objects, presence, undo/redo, export

AI FEATURES:
• Behavior analysis using live Supabase context
• Structured productivity intelligence endpoint for frontend decision cards
• Personalized productivity recommendations endpoint
• Task pattern insights endpoint
• Burnout assessment endpoint with fallback logic when AI output fails

TECH STACK:
Frontend: Next.js 16 (App Router), React 19, Tailwind CSS 4, Framer Motion, React Icons, Fabric.js UI modules
Backend/API: Next.js Route Handlers
Database: Supabase Postgres (todos, goals, goal_parts, profiles, teams, canvas_elements, behavior logs/predictions)
AI: Local heuristic insights from Supabase task/goal data
Authentication: Supabase Auth (email/password + Google OAuth), /api/user token-based profile resolution
Deployment: Vercel (Next.js) + Supabase

SYSTEM ARCHITECTURE:
Next.js frontend calls local API routes for Todo/Goal/AI endpoints.
Next.js route handlers read/write Supabase and compute goal/task aggregates and insights.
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
