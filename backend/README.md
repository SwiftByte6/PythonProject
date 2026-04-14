# FastAPI Todos Service

## 1) Install dependencies

```bash
cd backend
pip install -r requirements.txt
```

## 2) Configure environment

Copy `.env.example` to `.env` and fill these values:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CORS_ORIGINS` (comma-separated; default: `http://localhost:3000`)
- `PORT` (default: `8000`)

## 3) Run server

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

## Endpoints

- `GET /health`
- `GET /todos`
- `POST /todos`
- `PUT /todos/{id}`
- `DELETE /todos/{id}`
