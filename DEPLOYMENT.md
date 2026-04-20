# Deployment Guide

## Overview
This project now deploys as a single service:
- Frontend + API: Next.js on Vercel
- Data/Auth/Storage: Supabase

All app APIs run through Next.js route handlers under `/api/*`.

## 1) Deploy to Vercel

### Project settings
- Import the GitHub repo into Vercel
- Framework preset: Next.js
- Root directory: repository root

### Build settings
- Build command: `pnpm build`
- Install command: `pnpm install`

### Environment variables
Set these in Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY`

No external backend URL is required.

## 2) Supabase Setup

Make sure `supabase_schema.sql` is applied.

Required tables include:
- `todos`
- `goals`
- `goal_parts`
- `profiles`
- `teams`
- `team_members`
- `collab_rooms`
- `canvas_elements`
- `canvas_items`

### Auth redirect URLs
Add your production domain in Supabase Auth settings:
- `https://your-vercel-app.vercel.app`

For local development:
- `http://localhost:3000`

## 3) Verification Checklist

1. Deploy to Vercel.
2. Confirm Supabase env vars are set.
3. Verify login/signup.
4. Verify goals/todos load and mutate.
5. Verify canvas save/reload behavior.

## 4) Common Issues

### 401 / unauthorized
- Check Supabase Auth settings
- Confirm browser session exists
- Confirm `/api/user` returns the expected user

### API errors in production
- Ensure Supabase env vars are set in Vercel Production
- Redeploy after changing env vars
- Verify schema exists in Supabase

### AI insights panel issues
- The app now uses local computed insights from task data via `/api/ai/productivity-intelligence/[userId]`
- If task data is empty, the panel returns baseline values
