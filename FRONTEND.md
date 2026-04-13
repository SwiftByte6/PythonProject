# Frontend Starter Guide

Next.js 16 + React + Tailwind CSS + Supabase Auth + MUI Date Picker

## Prerequisites

- Node.js 18+ or newer
- pnpm (or npm/yarn)
- Supabase account with API keys

## Installation

### 1) Clone repository and install dependencies

```bash
# Navigate to project root
cd collab

# Install dependencies using pnpm
pnpm install

# Or with npm:
npm install
```

### 2) Configure environment variables

Create a `.env.local` file in the project root (copy from `.env.example` if available):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_TODO_API_BASE_URL=http://localhost:8000
```

Replace with your actual Supabase project URL and keys from the Supabase dashboard.

### 3) Set up Supabase schema

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query and paste the contents of `supabase_schema.sql`
4. Run the query to create tables, policies, and triggers

This sets up:
- `public.profiles` – user profiles synced from auth
- `public.teams` – team organization
- `public.team_members` – team membership
- `public.canvas_elements` – collaborative canvas data
- `public.todos` – task management

## Running Development Server

```bash
pnpm dev
```

Server starts at `http://localhost:3000`

## Project Structure

```
app/
  ├── layout.js                 # Root layout
  ├── page.js                   # Landing page
  ├── globals.css               # Global styles & CSS vars
  ├── login/
  │   └── page.js               # Login page (Google OAuth + Supabase)
  ├── signup/
  │   └── page.js               # Signup page (name + gender required)
  ├── dashboard/
  │   ├── layout.js             # Dashboard layout (sidebar + header)
  │   ├── page.js               # Dashboard home with hero & profile mini cards
  │   ├── profile/
  │   │   └── page.js           # Profile page with logout button
  │   ├── collab/
  │   │   └── page.js           # Collaborative canvas
  │   ├── tasks/
  │   │   └── page.js           # Task management (CRUD via FastAPI)
  │   ├── goals/
  │   │   └── page.js           # Goals page
  │   ├── today/
  │   │   └── page.js           # Today's view
  │   └── teams/
  │       └── page.js           # Teams page
  ├── api/
  │   └── user/
  │       └── route.js          # Current user endpoint (bearer token auth)
  └── room/
      └── [teamId]/page.js      # Collaborative room

components/
  ├── AppShell.jsx              # App container shell
  ├── Header.js                 # Top navigation header
  ├── Sidebar.js                # Left sidebar with gender-aware icons
  ├── GlassCard.js              # Reusable card wrapper
  ├── TaskCard.js               # Individual task card UI
  ├── GenderButton.jsx          # Gender-aware button component
  ├── ProfileMiniCard.jsx       # Profile mini card with streak & insights
  ├── CalendarMiniCard.jsx      # MUI DateCalendar white card
  ├── OnlineUsers.jsx           # Online presence indicator
  ├── RealtimeCursors.jsx       # Realtime cursor positions
  └── ...

lib/
  ├── supabaseClient.js         # Supabase JS client factory
  ├── useUserIdentity.js        # Hook to get current authenticated user
  ├── useDatabaseCanvas.js      # Canvas/realtime data hook
  └── usePresenceCursors.js     # Cursor presence hook

hooks/
  ├── useDatabaseCanvas.js      # Sync canvas via Supabase
  ├── usePresenceCursors.js     # Realtime cursor tracking
  ├── useRoomMembers.js         # Fetch room members
  └── useTeamMembers.js         # Fetch team members

public/
  ├── homebg.jpg               # Dashboard background
  ├── MaleHero.png            # Male hero image
  ├── FemaleHero.png          # Female hero image
  ├── MaleProfile.png         # Male profile avatar
  └── FemaleProfile.png       # Female profile avatar
```

## Key Features

### Authentication
- **Login**: Email/password + Google OAuth via Supabase
- **Signup**: Requires full name + gender dropdown
- **Session**: Client-side auth state via Supabase session
- **Logout**: Available in profile page

### User Data
- Profile info synced to `public.profiles` via Supabase auth triggers
- API endpoint `/api/user` returns current user (bearer token auth)
- Gender-aware UI theming via CSS variables

### Task Management
- Full CRUD connected to FastAPI backend at `http://localhost:8000`
- Tasks stored in Supabase `public.todos` table
- Priority levels: high, medium, low
- Status tracking: Todo → Done
- Description/subtitle support
- Delete functionality per task

### UI Components
- **GlassCard**: Frosted glass morphism card wrapper
- **GenderButton**: Color-coded buttons (boys: #547ACB, girls: #E88FC7)
- **ProfileMiniCard**: Avatar, streak, insights, rounded-full photo
- **CalendarMiniCard**: MUI DateCalendar with white background
- **Sidebar**: React-icons + gender-aware active/hover colors

### Collaborative Features
- Real-time canvas collaboration (Supabase Realtime)
- Team management
- Online user presence
- Shared canvas elements (JSONB payload)

## Development Notes

### CSS Class Syntax (Tailwind v4)
- Use `p-4!` instead of `!p-4` (importance suffix moved to end)
- Use `bg-linear-to-br` instead of `bg-gradient-to-br`

### Environment Variables
- `NEXT_PUBLIC_*` prefix makes variables available in browser
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` required for auth
- `NEXT_PUBLIC_TODO_API_BASE_URL` points to FastAPI backend (default: localhost:8000)

### Gender Mapping
- Values: `"male"`, `"female"`, `"non-binary"`, `"prefer-not-to-say"`
- Stored in Supabase auth metadata and synced to `profiles.gender`
- Used for theme color selection and image fallbacks

### Image Fallbacks
- Hero images: MaleHero.png / FemaleHero.png
- Profile images: MaleProfile.png / FemaleProfile.png
- Placeholder shown until gender is resolved from session

## Building for Production

```bash
pnpm build
```

## Running Production Build Locally

```bash
pnpm build
pnpm start
```

## Debugging

### Check Supabase Connection
Open browser DevTools and verify:
1. `NEXT_PUBLIC_SUPABASE_URL` and key are loaded
2. No CORS errors in Network tab
3. Auth session exists (check localStorage/cookies)

### API/User Endpoint Issues
- Verify bearer token is sent: `Authorization: Bearer <session.access_token>`
- Check `/api/user` returns `{ user: {...}, authenticated: true/false }`

### Task Management Not Showing
1. Verify FastAPI backend is running on `http://localhost:8000`
2. Check browser console for fetch errors
3. Verify `public.todos` table exists in Supabase

## Useful Commands

```bash
# Format code
pnpm prettier --write .

# Run linter
pnpm eslint . --fix

# Type check (if TypeScript config present)
pnpm tsc --noEmit

# Clean Next.js build cache
rm -rf .next

# View Supabase logs
# (Available in Supabase dashboard under Logs)
```

## Next Steps

1. Update `.env.local` with your Supabase credentials
2. Run `supabase_schema.sql` in Supabase dashboard
3. Start the development server: `pnpm dev`
4. Navigate to `http://localhost:3000/login`
5. Create account or login with Google
6. Visit dashboard and explore features

## Support

- **Supabase Docs**: https://supabase.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **Tailwind CSS**: https://tailwindcss.com/docs
- **MUI DatePicker**: https://mui.com/x/api/date-pickers/date-calendar/
