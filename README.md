<p align="center">
  <a href="https://github.com/SwiftByte6/PythonProject">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/header/grid.svg?title=ProdIntel+Collab&subtitle=AI-Guided+Productivity,+Live2D+Companion+%26+Visual+Canvas&logo=nextdotjs&accent=f5d34e&mode=dark" />
      <img alt="ProdIntel Collab — AI-Guided Productivity, Live2D Companion & Visual Canvas" src="https://shieldcn.dev/header/grid.svg?title=ProdIntel+Collab&subtitle=AI-Guided+Productivity,+Live2D+Companion+%26+Visual+Canvas&logo=nextdotjs&accent=f5d34e&mode=light" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/SwiftByte6/PythonProject">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/group/github/SwiftByte6/PythonProject/stars+github/SwiftByte6/PythonProject/last-commit+github/SwiftByte6/PythonProject/contributors.svg?variant=secondary&mode=dark" />
      <img alt="GitHub stars, last commit, and contributors" src="https://shieldcn.dev/group/github/SwiftByte6/PythonProject/stars+github/SwiftByte6/PythonProject/last-commit+github/SwiftByte6/PythonProject/contributors.svg?variant=secondary&mode=light" />
    </picture>
  </a>
  <a href="https://nextjs.org">
    <img alt="Next.js 16.2" src="https://shieldcn.dev/badge/Next.js-16.2-000000.svg?logo=nextdotjs&variant=branded" />
  </a>
  <a href="https://supabase.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Supabase-Auth+%26+Postgres-3ecf8e.svg?logo=supabase&variant=secondary&mode=dark" />
      <img alt="Supabase Auth and Postgres" src="https://shieldcn.dev/badge/Supabase-Auth+%26+Postgres-3ecf8e.svg?logo=supabase&variant=secondary&mode=light" />
    </picture>
  </a>
  <a href="#-ai-provider-routing">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/AI-Gemini+%C2%B7+Groq+%C2%B7+Ollama-f5d34e.svg?logo=googlegemini&variant=secondary&mode=dark" />
      <img alt="AI Providers: Gemini, Groq, Ollama" src="https://shieldcn.dev/badge/AI-Gemini+%C2%B7+Groq+%C2%B7+Ollama-f5d34e.svg?logo=googlegemini&variant=secondary&mode=light" />
    </picture>
  </a>
  <a href="#-four-pillars">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Live2D-PixiJS+WebGL-ff6b9d.svg?logo=webgl&variant=secondary&mode=dark" />
      <img alt="Live2D rendered with PixiJS WebGL" src="https://shieldcn.dev/badge/Live2D-PixiJS+WebGL-ff6b9d.svg?logo=webgl&variant=secondary&mode=light" />
    </picture>
  </a>
</p>

<p align="center">
  <strong>Checkboxes track <em>what</em> you finished. ProdIntel Collab understands <em>how</em> you work.</strong><br />
  A unified Next.js 16 workspace pairing behavioral productivity analytics, a persistent Live2D AI companion (<strong>Kia</strong>), life-context journaling, and a Supabase-backed visual canvas.
</p>

<p align="center">
  <a href="#-why-prodintel-collab">Why It Exists</a> &bull;
  <a href="#-four-pillars">Four Pillars</a> &bull;
  <a href="#-ai-provider-routing">AI Routing</a> &bull;
  <a href="#-quick-start">Quick Start</a> &bull;
  <a href="#-app--api-map">App &amp; API Map</a> &bull;
  <a href="#-activity--contributors">Activity</a>
</p>

---

## ⚡ Why ProdIntel Collab?

| Fragmented Workflow | ProdIntel Collab |
|---|---|
| Todo lists ignore burnout, focus drift, and execution consistency | **Behavioral Intelligence** computes risk levels, streaks, and actionable focus insights from live task & goal telemetry |
| AI assistants forget yesterday's conversation and cannot touch your data | **Kia (Live2D Companion)** remembers facts, reads your journal/life context, manages todos, and tracks LeetCode progress |
| Cloud-only AI breaks offline or hits rate limits mid-flow | **Multi-Provider Routing** seamlessly switches between Gemini, Groq, and local **Ollama** (`qwen3.5:4b`) |
| Moodboards, sketches, and planning live in disconnected tabs | **Visual Canvas Board** persists draggable, resizable, layered boards directly in Supabase |

---

## 🧩 Four Pillars

### 01 · Productivity & Behavioral Intelligence
> `/dashboard` &bull; `/dashboard/today` &bull; `/dashboard/tasks` &bull; `/dashboard/goals`

- **Task Execution**: User-scoped Todo CRUD (`/api/todos`) with priority tiers, due dates, completion timestamps, and instant cross-widget sync.
- **Goal Rollups**: Multi-part goals (`goals` + `goal_parts` via `/api/goals`) and personal goals (`/api/personal-goals`) with progress calculation and timeline tracking (`/api/timeline`).
- **Intelligence Panel**: `/api/ai/productivity-intelligence/[userId]` analyzes completion patterns, streaks (`/api/streak`), consistency, and burnout signals with deterministic fallback logic.

### 02 · Kia — Persistent Live2D AI Companion
> `/dashboard/companion` &bull; `/hiyori-demo`

- **Zero-Reload WebGL Persistence**: Mounted inside `DashboardLayout` via `HiyoriCompanion` using `pixi.js` + `pixi-live2d-display` so switching dashboard routes never tears down the Live2D rig.
- **Expressive Motion & Voice**: Real-time emotion mapping (`useHiyoriEmotion`, `ExpressionController`), browser voice input (`useVoiceInput`), and ElevenLabs TTS (`/api/companion/tts`) tuned per mood (`calm`, `cheerful`, `playful`, `concerned`, `serious`, `gentle`).
- **Tool-Calling Agent**: Automatically attaches domain tools when your prompt needs them (`todoTools`, `memoryTools`, `lifeContextTools`, `leetcodeTools`), with explicit action confirmation (`/api/companion/confirm-action`).

### 03 · Life Context & Reflective Journal
> `/dashboard/journal` &bull; `/dashboard/life-context`

- **Journal & Uploads**: Capture daily reflections and upload entries (`/api/journal`, `/api/journal/upload`) tagged and indexed for context retrieval.
- **Long-Term Memory Sync**: Extracts personal facts, goals, and timeline context (`/api/life-context`, `/api/life-context/sync`, `/api/kia-memory`) so Kia understands your ongoing story without repeating yourself.

### 04 · Visual Canvas Board
> `/dashboard/canvas` &bull; `/canvas`

- **Spatial Thinking**: Drag, resize, layer (`zIndex`), and arrange visual references using `react-rnd` (`CanvasBoard` + `CanvasItem`).
- **History & Persistence**: Built-in undo/redo stack (`useCanvasBoard`) with auto-save to Supabase `public.canvas_items`.

---

## 🧠 AI Provider Routing

`lib/ai/client.js` supports three runtime modes (`AI_MODE=auto | online | offline`) and routes companion chat and structured JSON extraction across cloud and local models:

```mermaid
flowchart LR
    U[User Message / Voice] --> C[Companion Router]
    C --> T{Intent Tool Selector}
    T --> TT[Todo Tools]
    T --> MT[Memory Tools]
    T --> LT[Life Context Tools]
    T --> LC[LeetCode Tools]

    C --> M{AI_MODE}
    M -->|online| Cloud[Gemini / Groq]
    M -->|auto| Cloud
    Cloud -->|Rate limit or offline| Local[Ollama Local LLM]
    M -->|offline| Local

    Cloud --> R[Structured Response + Emotion + TTS]
    Local --> R
```

- **Windows One-Click Local Mode**: [`start-app.bat`](./start-app.bat) detects `ollama`, launches `ollama serve` if needed, warms up your configured `OLLAMA_MODEL` (default `qwen3.5:4b`), starts the Next.js server, and opens `http://localhost:3000`.

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
pnpm install
# or
npm install
```

### 2. Configure `.env.local`

Create `.env.local` at the repository root with your Supabase project keys and preferred AI provider(s):

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL for Auth, Postgres, and Realtime |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anonymous key |
| `AI_MODE` | Optional | `auto` (default), `online`, or `offline` |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Optional | Google Gemini API key & model override |
| `GROQ_API_KEY` / `GROQ_MODEL` | Optional | Groq API key, primary model, and `GROQ_FALLBACK_MODELS` |
| `XAI_API_KEY` / `XAI_MODEL` | Optional | xAI Grok response & embedding service |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | Optional | Local Ollama endpoint & model (default `qwen3.5:4b`) |
| `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` | Optional | Neural TTS voice synthesis for Kia |

### 3. Apply Supabase SQL schemas

Run the schema files in your Supabase **SQL Editor** to provision tables, triggers, and Row-Level Security (RLS) policies:

1. [`supabase_schema.sql`](./supabase_schema.sql) — `profiles`, `todos`, `goals`, `goal_parts`, `teams`, `team_members`, `collab_rooms`, `canvas_elements`, `user_behavior_logs`, `user_behavior_predictions`
2. [`companion_schema.sql`](./companion_schema.sql) — `companion_conversations`, `companion_messages`, `companion_memories`
3. [`life_context_schema.sql`](./life_context_schema.sql) — `journal_entries`, `journal_tags`, `journal_entry_tags`, `personal_facts`, `personal_goals`, `kia_memory`, `kia_memory_sources`
4. [`canvas_schema.sql`](./canvas_schema.sql) — `canvas_items`

### 4. Run the development server

```bash
pnpm dev
```

Or on Windows (auto-starts local Ollama + Next.js):

```bat
start-app.bat
```

Open [http://localhost:3000](http://localhost:3000) to launch the platform.

---

## 🗺️ App & API Map

<details>
<summary><strong>Explore App Router pages and Next.js API endpoints</strong></summary>

### Frontend Routes (`app/`)
- `/` & `/get-started` — Neo-brutalist landing & onboarding launchpad
- `/login` & `/signup` — Supabase email/password & Google OAuth flows
- `/dashboard` — Productivity home, streak summary, calendar, and behavior insights
- `/dashboard/today` — Daily focus queue
- `/dashboard/tasks` — Full Todo CRUD & priority filtering
- `/dashboard/goals` — Multi-part goal tracking & rollups
- `/dashboard/journal` — Reflective journaling & uploads
- `/dashboard/life-context` — Personal facts, long-term goals, and context memory
- `/dashboard/companion` — Kia AI companion chat, voice, and Live2D canvas
- `/dashboard/canvas` & `/canvas` — Persistent drag-and-resize visual board
- `/dashboard/profile` — Profile management & session controls
- `/hiyori-demo` — Standalone Live2D Hiyori expression & motion sandbox

### API Route Handlers (`app/api/`)
- **User & Telemetry**: `/api/user`, `/api/streak`, `/api/timeline`, `/api/ai/productivity-intelligence/[userId]`
- **Tasks & Goals**: `/api/todos`, `/api/todos/[id]`, `/api/goals`, `/api/goals/[goalId]`, `/api/personal-goals`
- **Companion & Voice**: `/api/companion/chat`, `/api/companion/confirm-action`, `/api/companion/conversations`, `/api/companion/memories`, `/api/companion/ai-status`, `/api/companion/tts`
- **Memory & Integrations**: `/api/journal`, `/api/journal/upload`, `/api/life-context`, `/api/life-context/sync`, `/api/kia-memory`, `/api/leetcode`, `/api/live2d-core`

</details>

---

## 📊 Activity & Contributors

<p align="center">
  <a href="https://github.com/SwiftByte6">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/chart/github/commits/SwiftByte6.svg?accent=f5d34e&title=SwiftByte6+Lifetime+Commits&mode=dark" />
      <img alt="SwiftByte6 lifetime commit activity chart" src="https://shieldcn.dev/chart/github/commits/SwiftByte6.svg?accent=f5d34e&title=SwiftByte6+Lifetime+Commits&mode=light" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/SwiftByte6/PythonProject/graphs/contributors">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/contributors/SwiftByte6/PythonProject.svg?preset=grid&accent=f5d34e&mode=dark" />
      <img alt="ProdIntel Collab contributors" src="https://shieldcn.dev/contributors/SwiftByte6/PythonProject.svg?preset=grid&accent=f5d34e&mode=light" />
    </picture>
  </a>
</p>

---

<p align="center">
  <sub>Built with <a href="https://nextjs.org">Next.js 16</a>, <a href="https://supabase.com">Supabase</a>, <a href="https://tailwindcss.com">Tailwind CSS 4</a>, and badges/charts from <a href="https://shieldcn.dev">shieldcn</a>.</sub>
</p>
