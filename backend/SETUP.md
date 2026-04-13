# Backend Starter Guide

FastAPI + Supabase + Python CRUD Layer

## Prerequisites

- Python 3.9+
- pip or poetry
- Supabase account with API credentials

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
CORS_ORIGINS=http://localhost:3000
PORT=8000
```

**Required Fields:**
- `SUPABASE_URL` – Your Supabase project URL (from Settings → API)
- `SUPABASE_SERVICE_ROLE_KEY` – Service role key (from Settings → API)
  - ⚠️ **Important**: Use service role key (not anon key) for backend
  - Keep this secret; never commit to version control
- `CORS_ORIGINS` – Comma-separated allowed origins for requests
  - Default: `http://localhost:3000` (Next.js dev server)
  - Production: `https://yourdomain.com,https://www.yourdomain.com`
- `PORT` – Server port (default: 8000)

### Validate Supabase credentials

Before running the server, ensure:

1. Your Supabase project has the `public.todos` table
   - Run `supabase_schema.sql` in Supabase SQL editor if not already done
2. Service role key is copied correctly (no extra spaces/line breaks)
3. CORS origins match your frontend URL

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
├── main.py              # FastAPI app + all endpoints
├── requirements.txt     # Python dependencies
├── .env                 # Environment variables (do not commit)
├── .env.example         # Template for .env
├── README.md            # Quick reference
└── SETUP.md            # This guide
```

## API Endpoints

### Health Check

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
- `CORS_ORIGINS`
- `PORT`

## Troubleshooting

### "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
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
