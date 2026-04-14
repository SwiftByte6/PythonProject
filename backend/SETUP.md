# Backend Starter Guide

FastAPI + Supabase + Gemini AI + RAG Pipeline

## Overview

The backend now includes two main systems:
1. **CRUD Operations** – Traditional todo/goal management via Supabase
2. **RAG Pipeline** – AI-powered behavior analysis using Gemini AI

The RAG system provides intelligent insights, recommendations, and burnout assessment without requiring ML model training.

## Prerequisites

- Python 3.9+
- pip or poetry
- Supabase account with API credentials
- Google Gemini API key

## Installation

### 1) Navigate to backend directory

```bash
cd backend
```

### 2) Create virtual environment (recommended)

```bash
# On macOS/Linux
python3 -m venv venv
source venv/bin/activate

# On Windows
python -m venv venv
venv\Scripts\activate
```

### 3) Install dependencies

```bash
pip install -r requirements.txt
```

This installs:
- **FastAPI** – modern async web framework
- **Uvicorn** – ASGI server
- **python-dotenv** – environment variable management
- **supabase** – Supabase Python client
- **google-generativeai** – Gemini AI API client
- **langchain** – LLM framework for RAG
- **chromadb** – Vector store for embeddings (optional)

## Configuration

### Create environment file

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

### Edit `.env`

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GEMINI_API_KEY=your-gemini-api-key
CORS_ORIGINS=http://localhost:3000
PORT=8000
```

**Required Fields:**
- `SUPABASE_URL` – Your Supabase project URL (from Settings → API)
- `SUPABASE_SERVICE_ROLE_KEY` – Service role key (from Settings → API)
  - ⚠️ **Important**: Use service role key (not anon key) for backend
  - Keep this secret; never commit to version control
- `GEMINI_API_KEY` – Google Gemini API key (from Google AI Studio: https://aistudio.google.com/apikey)
  - Required for RAG behavior analysis features
  - Keep this secret; never commit to version control
- `CORS_ORIGINS` – Comma-separated allowed origins for requests
  - Default: `http://localhost:3000` (Next.js dev server)
  - Production: `https://yourdomain.com,https://www.yourdomain.com`
- `PORT` – Server port (default: 8000)

## How the RAG System Works

### Architecture

The RAG (Retrieval-Augmented Generation) pipeline combines **real-time data** with **Gemini AI** for intelligent analysis:

```
User Request
    ↓
API Endpoint (/ai/analyze-behavior/{user_id})
    ↓
SupabaseDataRetriever (fetch current data)
    ├─ get_user_todos() – Last 30 days of tasks
    ├─ get_user_goals() – Active goals
    ├─ get_user_profile() – User information
    └─ calculate metrics (completion rate, overdue count, etc.)
    ↓
Gemini AI (analyze.generate_content)
    ├─ Receives formatted context + prompt
    ├─ Generates insights (work patterns, recommendations, etc.)
    └─ Returns human-readable analysis
    ↓
Response (structured JSON)
```

### Key Differences from ML Models

| Feature | ML Models (Removed) | RAG Pipeline (Current) |
|---------|-------------------|----------------------|
| **Training** | Requires scheduled retraining | None – uses real-time context |
| **Data** | Historical logs only | Live Supabase data |
| **Updates** | Stale predictions | Always current |
| **Explainability** | Black box predictions | Human-readable insights |
| **Scaling** | Model management overhead | Serverless (Gemini API) |
| **Accuracy** | Limited by training data | Contextual to current behavior |

### Data Retrieval

The `SupabaseDataRetriever` class retrieves and structures data from Supabase:

1. **Todos** (last 30 days)
   - Fetches user's task history
   - Calculates: completion rate, time to completion, priority distribution

2. **Goals** (active only)
   - Retrieves user's current goals
   - Includes goal parts/subtasks

3. **Profile** (user info)
   - Name, avatar, account creation date

4. **Metrics** (calculated)
   - Total tasks, completed tasks, overdue count
   - Completion rate, average priority score
   - Days active in observation period

All data is formatted into a human-readable context string sent to Gemini for analysis.

### Example Flow

```python
# 1. User calls endpoint
GET /ai/analyze-behavior/550e8400-e29b-41d4-a716-446655440000

# 2. System retrieves data
context = retriever.build_context_for_user(user_id)
# Returns formatted string with all user data

# 3. Gemini generates insights
response = gemini_model.generate_content(prompt + context)

# 4. Response is returned
{
  "status": "success",
  "behavior_metrics": {...},
  "insights": {...}
}
```

## Prerequisites for RAG

Before running the server, ensure:

1. **Gemini API Key**
   - Get from: https://aistudio.google.com/apikey
   - Required for all RAG endpoints
   - Add to `.env` as `GEMINI_API_KEY`

2. **Supabase Configuration**
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` must be valid
   - Service role key (not anon key) required for backend
   - No extra spaces/line breaks in keys

3. **Database Schema**
   - Run `supabase_schema.sql` in Supabase SQL editor if not done
   - Required tables: `todos`, `goals`, `goal_parts`, `profiles`

4. **CORS Settings**
   - Verify `CORS_ORIGINS` matches your frontend URL
   - Default: `http://localhost:3000`

5. **User Activity**
   - User must have at least one todo or goal in Supabase
   - RAG analyzes data from last 30 days

## Running the Development Server

```bash
uvicorn main:app --reload --port 8000
```

Output should show:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

Server is ready at `http://localhost:8000`

## Project Structure

```
backend/
├── main.py                        # FastAPI app + CRUD endpoints
├── api.py                         # RAG AI endpoints router
├── rag_pipeline.py                # Gemini AI + RAG implementation
├── supabase_data_retriever.py     # Supabase data fetching layer
├── requirements.txt               # Python dependencies
├── .env                           # Environment variables (do not commit)
├── .env.example                   # Template for .env
├── README.md                      # Quick reference
├── SETUP.md                       # This guide
└── RAG_IMPLEMENTATION.md          # Detailed RAG architecture
```

**New RAG-related files:**
- `rag_pipeline.py` – Core RAG system using Gemini AI
- `supabase_data_retriever.py` – Real-time data fetching from Supabase
- `api.py` – AI endpoints (replaces old prediction endpoints)
- `RAG_IMPLEMENTATION.md` – Complete RAG documentation

## API Endpoints

### RAG AI Endpoints (NEW)

These endpoints provide intelligent behavior analysis using Gemini AI and real-time Supabase data.

#### 1) Comprehensive Behavior Analysis

```
GET /ai/analyze-behavior/{user_id}
```

Analyzes user work patterns, capacity, priority management, bottlenecks, strengths, and improvement areas.

**Response (200):**
```json
{
  "status": "success",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "behavior_metrics": {
    "total_tasks": 24,
    "completed_tasks": 18,
    "completion_rate": 0.75,
    "pending_tasks": 6,
    "overdue_count": 2,
    "avg_priority_score": 2.33,
    "days_active": 5,
    "observation_period_days": 7
  },
  "insights": {
    "work_patterns": "User shows consistent morning productivity...",
    "capacity": "Currently well-balanced workload...",
    "bottlenecks": "Delays in high-priority tasks...",
    "strengths": "Excellent task organization...",
    "improvement_areas": "Could improve deadline adherence...",
    "next_steps": "Recommended actions..."
  },
  "raw_analysis": "Full detailed analysis from Gemini..."
}
```

#### 2) Productivity Recommendations

```
GET /ai/productivity-recommendations/{user_id}
```

Generates 3-5 specific, actionable productivity recommendations based on user data.

**Response (200):**
```json
{
  "status": "success",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "recommendations": "1. Block focus time from 9-11 AM daily...\n2. Set realistic daily task limits...\n..."
}
```

#### 3) Task Insights & Patterns

```
GET /ai/task-insights/{user_id}?task_id={optional_task_id}
```

Analyzes task completion patterns, complexity, and bottlenecks. If `task_id` is provided, analyzes that specific task.

**Response (200):**
```json
{
  "status": "success",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "task_insights": "Task complexity analysis...\nCompletion likelihood: High...\n..."
}
```

#### 4) Burnout Risk Assessment

```
GET /ai/burnout-assessment/{user_id}
```

Assesses burnout risk level (Low/Medium/High) and provides wellness recommendations.

**Response (200):**
```json
{
  "status": "success",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "risk_level": "Medium",
  "assessment": "Burnout Risk Analysis:\n...",
  "behavior_metrics": {
    "total_tasks": 24,
    "completed_tasks": 18,
    "completion_rate": 0.75,
    "pending_tasks": 6,
    "overdue_count": 2,
    "avg_priority_score": 2.33,
    "days_active": 5,
    "observation_period_days": 7
  }
}
```

### Error Responses

**400 Bad Request** – Insufficient user data:
```json
{
  "status": "error",
  "message": "Insufficient user data for analysis"
}
```

**500 Internal Server Error** – API or database error:
```json
{
  "status": "error",
  "message": "Error message details..."
}
```

---

### CRUD Endpoints (Traditional)

```
GET /health
```

Response:
```json
{ "status": "ok" }
```

### List all todos

```
GET /todos
```

Response (200):
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Finalize Anime UI Theme",
    "description": "Apply glassmorphism to all cards",
    "priority": "high",
    "completed": false,
    "created_at": "2026-04-11T10:30:00Z"
  }
]
```

### Create a new todo

```
POST /todos
Content-Type: application/json

{
  "title": "New task",
  "description": "Optional details",
  "priority": "medium",
  "completed": false
}
```

Response (201):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "New task",
  "description": "Optional details",
  "priority": "medium",
  "completed": false,
  "created_at": "2026-04-11T10:31:00Z"
}
```

### Update a todo

```
PUT /todos/{id}
Content-Type: application/json

{
  "completed": true,
  "priority": "high"
}
```

Response (200):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "New task",
  "description": "Optional details",
  "priority": "high",
  "completed": true,
  "created_at": "2026-04-11T10:31:00Z"
}
```

### Delete a todo

```
DELETE /todos/{id}
```

Response (204 No Content)

## Request/Response Models

### TodoCreate (POST)

```python
{
  "title": str,              # Required, 1-200 chars
  "description": str | None, # Optional, 0-2000 chars
  "priority": "high" | "medium" | "low",  # Default: "medium"
  "completed": bool          # Default: false
}
```

### TodoUpdate (PUT)

```python
{
  "title": str | None,              # Optional
  "description": str | None,        # Optional
  "priority": "high" | "medium" | "low" | None,  # Optional
  "completed": bool | None          # Optional
}
```

### TodoOut (Response)

```python
{
  "id": UUID,
  "title": str,
  "description": str | None,
  "priority": str,
  "completed": bool,
  "created_at": datetime
}
```

## Error Handling

### 400 Bad Request
- Validation errors (e.g., empty title, invalid priority)
- Response: `{ "detail": "error message" }`

### 404 Not Found
- Todo ID doesn't exist
- Response: `{ "detail": "Todo not found" }`

### 500 Internal Server Error
- Database connection issues
- Response: `{ "detail": "Failed to create todo" }`

## Extending the API

### Adding a new endpoint

Edit `main.py` and add:

```python
@app.get("/todos/high-priority")
def get_high_priority_todos():
    result = supabase.table("todos")\
        .select("*")\
        .eq("priority", "high")\
        .order("created_at", desc=True)\
        .execute()
    return result.data or []
```

### Adding authentication

Use the Supabase JWT token from `Authorization: Bearer <token>` header:

```python
from fastapi import Header

@app.get("/todos/my")
def get_my_todos(authorization: str = Header(None)):
    token = authorization.replace("Bearer ", "") if authorization else None
    # Verify token with Supabase and filter by user_id
    # ...
```

## Testing with curl

### Test RAG Endpoints

```bash
# Behavior analysis
curl http://localhost:8000/ai/analyze-behavior/550e8400-e29b-41d4-a716-446655440000

# Productivity recommendations
curl http://localhost:8000/ai/productivity-recommendations/550e8400-e29b-41d4-a716-446655440000

# Task insights
curl http://localhost:8000/ai/task-insights/550e8400-e29b-41d4-a716-446655440000

# Burnout assessment
curl http://localhost:8000/ai/burnout-assessment/550e8400-e29b-41d4-a716-446655440000
```

### Test CRUD Endpoints

```bash
# Health check
curl http://localhost:8000/health

# List todos
curl http://localhost:8000/todos

# Create todo
curl -X POST http://localhost:8000/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"Test task","priority":"high"}'

# Update todo
curl -X PUT http://localhost:8000/todos/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'

# Delete todo
curl -X DELETE http://localhost:8000/todos/550e8400-e29b-41d4-a716-446655440000
```

## Testing with VS Code REST Client

Install the REST Client extension, then create `test.http`:

```http
@baseUrl = http://localhost:8000

### Health check
GET {{baseUrl}}/health

### Get all todos
GET {{baseUrl}}/todos

### Create todo
POST {{baseUrl}}/todos
Content-Type: application/json

{
  "title": "Test task",
  "description": "Testing the API",
  "priority": "high",
  "completed": false
}

### Update todo (replace ID)
PUT {{baseUrl}}/todos/550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json

{
  "completed": true
}

### Delete todo (replace ID)
DELETE {{baseUrl}}/todos/550e8400-e29b-41d4-a716-446655440000
```

Right-click and select "Send Request" to test.

## Interactive API Documentation

After starting the server, visit:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

The `/docs` page has a **Try it out** button for each endpoint. You can:
1. Enter a `user_id`
2. Click "Execute"
3. See the response in real-time

Perfect for testing without curl commands.

## Next Steps

### Learn More

- **RAG Architecture**: See [RAG_IMPLEMENTATION.md](RAG_IMPLEMENTATION.md) for deep dive into the system
- **API Reference**: Interactive docs at `http://localhost:8000/docs`
- **Frontend Integration**: See `FRONTEND.md` in project root

### Recommended Enhancements

1. **Add caching** – Reduce Gemini API calls with Redis (45-60 min TTL)
2. **Embedding search** – Use semantic similarity for better recommendations
3. **History tracking** – Store behavior snapshots to track trends
4. **Team analytics** – Aggregate insights across team members
5. **Real-time alerts** – Trigger notifications for burnout spike

See [RAG_IMPLEMENTATION.md](RAG_IMPLEMENTATION.md#missing-implementation-points) for detailed enhancement options.

## Production Deployment

### Using Gunicorn + Uvicorn (Render, Railway, Heroku)

```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Using Docker

Create `Dockerfile`:

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and run:

```bash
docker build -t collab-backend .
docker run -p 8000:8000 --env-file .env collab-backend
```

### Environment Variables in Production

Set these as environment variables (not in `.env` file):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY` – Keep this secret!
- `CORS_ORIGINS`
- `PORT`

### Deployment Platforms

- **Render.com** – `gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker`
- **Railway.app** – Detects Python and auto-configures
- **Heroku** – Use Procfile with gunicorn
- **Fly.io** – Use Docker approach above

### API Rate Limits & Costs

**Gemini API** (Free tier):
- 60 requests/minute (usually sufficient)
- Check usage at: https://aistudio.google.com/app/apikey

**Supabase**:
- Free tier: 50,000 API calls/month
- Included with existing project

**Recommendation**: Implement caching to reduce API calls by 80%

## Summary

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Framework | FastAPI + Uvicorn | Fast, modern Python web server |
| Database | Supabase + PostgreSQL | Store todos, goals, profiles |
| AI Analysis | Gemini API | Generate insights (no ML models) |
| Data Retrieval | RAG Pipeline | Real-time context for AI |
| Deployment | Docker / Gunicorn | Production-ready |

**Key Features:**
- ✅ No model training needed
- ✅ Real-time behavior insights
- ✅ Gemini-powered recommendations
- ✅ Burnout assessment
- ✅ Fully explainable AI

## Troubleshooting

### RAG Endpoint Issues

#### "Insufficient user data for analysis"
- User must have at least one todo or goal in their Supabase profile
- Create a test task first, then try again
- Add some history (3+ tasks) for better analysis

#### "Failed to generate insights" or timeout
- Check Gemini API key is valid and has quota remaining
- Verify internet connection
- Check Google AI Studio for API rate limits
- Reduce payload size by archiving old tasks if needed

#### GEMINI_API_KEY error
- Ensure `.env` file contains: `GEMINI_API_KEY=your_key_here`
- No quotes around the key
- Restart server after updating `.env`
- Verify key from: https://aistudio.google.com/apikey

#### Empty or generic responses
- Ensure user has recent activity (tasks created within last 30 days)
- Check task descriptions are detailed enough
- Verify Supabase data is loading correctly (test with /docs)

### General Issues

#### "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
- Check `.env` file exists and has correct format
- Verify no extra whitespace in keys
- Restart server after updating `.env`

### CORS errors from frontend
- Verify `CORS_ORIGINS` includes your frontend URL
- Format: `http://localhost:3000` or `https://yourdomain.com`
- Multiple origins: `http://localhost:3000,https://yourdomain.com`

### Connection timeout to Supabase
- Check internet connection
- Verify `SUPABASE_URL` is correct format: `https://xxx.supabase.co`
- Service role key must be valid (check Supabase dashboard)

### "Table todos does not exist"
- Run `supabase_schema.sql` in Supabase SQL editor
- Verify the table was created: check Supabase Tables view

### Port 8000 already in use
```bash
# Use different port
uvicorn main:app --port 8001
```

## Useful Debugging

### Enable verbose logging

```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Check Supabase connection

```bash
python -c "
from supabase import create_client
import os
from dotenv import load_dotenv

load_dotenv()
client = create_client(os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_SERVICE_ROLE_KEY'))
print(client.table('todos').select('*').limit(1).execute())
"
```

## Next Steps

1. Update `.env` with your Supabase credentials
2. Ensure `public.todos` table exists (run `supabase_schema.sql`)
3. Start server: `uvicorn main:app --reload --port 8000`
4. Test health endpoint: `curl http://localhost:8000/health`
5. Test todos endpoint: `curl http://localhost:8000/todos`
6. Verify frontend can fetch from `http://localhost:8000/todos`

## Further Reading

- **FastAPI Docs**: https://fastapi.tiangolo.com
- **Uvicorn Docs**: https://www.uvicorn.org
- **Supabase Python Client**: https://github.com/supabase-community/supabase-py
- **Pydantic Validation**: https://docs.pydantic.dev

## Support

For issues, check:
1. `.env` configuration
2. Supabase dashboard (API settings, table structure)
3. FastAPI logs in terminal
4. CORS configuration for frontend URL
