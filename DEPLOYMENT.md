# Deployment Guide

## Overview
This project deploys as two services:
- Frontend: Next.js on Vercel
- Backend: FastAPI on Render

Supabase handles authentication and database storage. The frontend talks to the backend through `NEXT_PUBLIC_TODO_API_BASE_URL`.

## 1) Deploy the Backend on Render

### Service type
- Create a new **Web Service** in Render
- Root directory: `backend`

### Runtime
- Python 3.11 or newer

### Build command
```bash
pip install -r requirements.txt
```

### Start command
```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

### Environment variables
Set these in Render:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `CORS_ORIGINS`

Example `CORS_ORIGINS`:
```text
https://your-vercel-app.vercel.app
```

### Verify backend
- `GET /health`
- `GET /todos`
- `GET /goals`
- `GET /ai/productivity-intelligence/{user_id}`

## 2) Deploy the Frontend on Vercel

### Project settings
- Import the GitHub repo into Vercel
- Framework preset: **Next.js**
- Root directory: repository root

### Build settings
- Build command: `pnpm build`
- Install command: `pnpm install`

### Environment variables
Set these in Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_TODO_API_BASE_URL` = `https://pythonproject-c1a2.onrender.com`
- `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY`
- `NEXT_PUBLIC_TODO_API_BASE_URL` should point to the deployed backend origin, not localhost, and should not end with a trailing slash.
- If you add or change env vars in Vercel, trigger a fresh production redeploy.

Set these in the backend service if you deploy backend separately:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `CORS_ORIGINS`

Example:
```text
NEXT_PUBLIC_TODO_API_BASE_URL=https://pythonproject-c1a2.onrender.com
```

### Verify frontend
- Login and signup pages load
- Dashboard fetches todos and goals
- AI insights panel loads from `/api/ai/productivity-intelligence/{userId}`
- Collab room opens and syncs live state

## 3) Supabase Setup

Make sure the schema in `supabase_schema.sql` is applied.

Required tables include:
- `todos`
- `goals`
- `goal_parts`
- `profiles`
- `teams`
- `team_members`
- `collab_rooms`
- `canvas_elements`
- `user_behavior_logs`
- `user_behavior_predictions`

### Auth redirect URLs
Add your production domain to Supabase Auth settings:
- `https://your-vercel-app.vercel.app`

If you still use local development:
- `http://localhost:3000`

## 4) Production Checklist

1. Deploy backend to Render.
2. Copy the Render URL into `NEXT_PUBLIC_TODO_API_BASE_URL` on Vercel.
3. Deploy frontend to Vercel.
4. Confirm Supabase keys are set in both services.
5. Confirm Render CORS allows the Vercel domain.
6. Test auth, todos, goals, AI insights, and collaboration.

## 5) Common Issues

### 401 / unauthorized
- Check Supabase Auth config
- Confirm the browser session is active
- Confirm `/api/user` can validate the token

### API requests fail from Vercel
- Check `NEXT_PUBLIC_TODO_API_BASE_URL`
- Confirm Render service is running
- Confirm Render CORS includes your Vercel domain
- Confirm the Vercel env var was added under the Production environment, not only Preview or Development
- Redeploy the frontend after changing env vars

### Vercel env var exists but requests still fail
- Open the deployed frontend and confirm the request is going to `https://pythonproject-c1a2.onrender.com`
- If it still points to localhost, the app needs a new production build
- If it reaches Render but returns 4xx/5xx, check Render logs and CORS settings

### AI insights fail
- Check `GEMINI_API_KEY`
- Check backend logs on Render
- Verify Supabase service role access

## 6) Suggested Project URLs

- Frontend: Vercel production URL
- Backend: Render service URL
- Database/Auth: Supabase project
