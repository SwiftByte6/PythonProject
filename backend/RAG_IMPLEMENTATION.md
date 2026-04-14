# RAG Pipeline Implementation Guide

## Overview
This document outlines the new RAG (Retrieval-Augmented Generation) pipeline for behavior analysis, replacing the previous ML model-based approach.

## Architecture

### Components

1. **SupabaseDataRetriever** (`supabase_data_retriever.py`)
   - Retrieves real-time data from Supabase
   - Methods:
     - `get_user_todos()` - Fetch recent todos
     - `get_user_goals()` - Fetch active goals
     - `get_goal_parts()` - Fetch goal subtasks
     - `get_user_profile()` - Fetch user information
     - `get_user_behavior_summary()` - Calculate behavioral metrics
     - `build_context_for_user()` - Create comprehensive context string

2. **BehaviorAnalysisRAG** (`rag_pipeline.py`)
   - Uses Gemini AI for intelligent analysis
   - Methods:
     - `analyze_behavior()` - Comprehensive behavior analysis
     - `get_productivity_recommendations()` - Personalized suggestions
     - `get_task_insights()` - Task pattern analysis
     - `get_burnout_assessment()` - Wellness evaluation

3. **API Router** (`api.py`)
   - Exposes 4 main endpoints:
     - `GET /ai/analyze-behavior/{user_id}` - Full behavior analysis
     - `GET /ai/productivity-recommendations/{user_id}` - Recommendations
     - `GET /ai/task-insights/{user_id}` - Task analysis
     - `GET /ai/burnout-assessment/{user_id}` - Burnout assessment

## Key Advantages Over ML Model

✅ **No Model Training**: Eliminates complex model management and retraining cycles
✅ **Real-Time Data**: Always uses current Supabase data (no stale predictions)
✅ **Explainable AI**: Gemini provides human-readable insights, not black-box predictions
✅ **Scalability**: No need to store model artifacts or manage versioning
✅ **Flexibility**: Easily adapt analysis prompts without retraining

## Environment Setup

### Required Environment Variables
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_key
GEMINI_API_KEY=your_gemini_api_key
CORS_ORIGINS=http://localhost:3000
```

### Installation
```bash
pip install -r requirements.txt
```

### Run Server
```bash
uvicorn main:app --reload
```

---

## Implementation Details

### Data Flow

```
User Request
    ↓
API Endpoint (/ai/analyze-behavior/{user_id})
    ↓
BehaviorAnalysisRAG.analyze_behavior()
    ↓
SupabaseDataRetriever (fetch context)
    ├─ get_user_todos()
    ├─ get_user_goals()
    ├─ get_goal_parts()
    ├─ get_user_profile()
    └─ build_context_for_user() → returns formatted context string
    ↓
Gemini AI (analyze.generate_content)
    ↓
Parse & Structure Response
    ↓
Return JSON Response
```

### Behavior Metrics Calculated

- **Completion Rate**: Percentage of tasks marked complete
- **Pending Tasks**: Uncompleted task count
- **Overdue Tasks**: Tasks past due date and not completed
- **Avg Priority Score**: Weighted average (1=low, 3=high)
- **Active Days**: Count of unique days with activity
- **Observation Period**: Configurable (default 7 days)

### Gemini Analysis Prompts

Each endpoint sends specialized prompts to Gemini:

1. **Behavior Analysis**: 7-part structured analysis
   - Work patterns, capacity, priority management, bottlenecks, strengths, improvement areas, next steps

2. **Productivity Recommendations**: 3-5 actionable items
   - Includes benefit, priority level, and timeframe

3. **Task Insights**: Pattern recognition and optimization
   - Complexity patterns, completion likelihood, bottlenecks

4. **Burnout Assessment**: Wellness-focused evaluation
   - Risk level, indicators, recommendations, break patterns

---

## Missing Implementation Points ⚠️

### 1. **Embedding-Based Semantic Search** (Recommended)
Currently, the RAG system retrieves context but doesn't use embeddings for semantic similarity.

**What's Missing**:
- Vector embeddings of task descriptions, goals, feedback
- Semantic search to find similar past tasks/scenarios
- Recommendations based on semantic similarity

**Implementation**:
```python
# Option A: Use Gemini Embeddings
from langchain_google_generativeai import GoogleGenerativeAIEmbeddings

embeddings = GoogleGenerativeAIEmbeddings(model="models/embedding-001")
```

**Benefit**: Improve recommendation relevance by finding similar past scenarios

---

### 2. **Persistence Layer for Context History** (Important)
Currently analyzes current state only. No historical comparison.

**What's Missing**:
- Store past behavior snapshots (weekly/monthly)
- Track behavior trends over time
- Compare current vs historical patterns

**Implementation Options**:
```sql
-- Add to Supabase
CREATE TABLE behavior_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  completion_rate FLOAT,
  overdue_count INT,
  avg_priority_score FLOAT,
  risk_level TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
```

**Benefit**: Identify trends, predict future patterns, personalize recommendations

---

### 3. **Caching & Rate Limiting** (Important for Production)
Currently no caching, may hit Gemini rate limits.

**What's Missing**:
- Cache Gemini responses (45-60 min TTL reasonable)
- Rate limiting per user
- Batch analysis for teams

**Implementation**:
```python
from functools import lru_cache
import redis

cache = redis.Redis()
# Cache key: f"behavior_{user_id}_{timestamp}"
```

**Benefit**: Reduce API costs, improve response time

---

### 4. **Real-Time Alerts & Monitoring** (Nice-to-Have)
Currently only provides on-demand analysis.

**What's Missing**:
- Trigger alerts when burnout risk increases
- Real-time productivity pattern notifications
- Task completion probability alerts

**Implementation**:
```python
# In utils/alerts.py
async def check_burnout_threshold(user_id: str):
    assessment = rag_system.get_burnout_assessment(user_id)
    if assessment['risk_level'] == 'High':
        await send_notification(user_id, "Burnout Alert")
```

**Trigger Points**:
- Weekly assessment check
- On task overdue event
- When overdue count > 3

---

### 5. **Multi-Language Support** (Optional)
Currently Gemini responses in English only.

**What's Missing**:
- Detect user language preference
- Translate prompts and responses
- Localized insights

**Implementation**:
```python
# Add to profiles table: language_preference
# Modify prompt to include: f"Respond in {user_language}"
```

---

### 6. **Goal-Based Analysis** (Important)
Currently analyzes tasks in isolation.

**What's Missing**:
- Link task insights to specific goals
- Goal progress tracking powered by RAG
- Goal-to-task relationship mining

**Implementation**:
```python
def analyze_goal_progress(goal_id: str):
    goal = retriever.get_goal(goal_id)
    parts = retriever.get_goal_parts(goal_id)
    todos = retriever.get_todos_for_goal(goal_id)
    # Build Gemini prompt with goal context
```

**Benefit**: Better insights into goal feasibility and progress patterns

---

### 7. **Team-Level Analytics** (For Collab Feature)
Currently only individual user analysis.

**What's Missing**:
- Team productivity metrics
- Workload distribution analysis
- Collaboration pattern insights

**Implementation**:
```python
def analyze_team_behavior(team_id: str):
    members = retriever.get_team_members(team_id)
    # Aggregate metrics across team
    # Identify over-allocated members
```

---

### 8. **Structured Output Format** (Recommended)
Currently parsing text responses which is fragile.

**What's Missing**:
- Request JSON-structured output from Gemini
- Schema validation
- Consistent response format

**Implementation**:
```python
prompt = """
...your analysis...

RETURN ONLY valid JSON matching this schema:
{
  "metrics": {...},
  "insights": {...},
  "recommendations": [...]
}
"""

# Use json.loads() for type-safe parsing
```

---

### 9. **Feedback Loop Integration** (Important)
No feedback mechanism to improve recommendations.

**What's Missing**:
- User feedback on recommendation quality
- Store feedback for analysis improvement
- A/B test different prompting strategies

**Implementation**:
```python
# Add endpoint
@router.post("/ai/feedback/{recommendation_id}")
async def submit_feedback(recommendation_id: UUID, helpful: bool):
    # Store feedback for analysis
```

---

### 10. **Error Handling & Fallbacks** (Important for Production)
Currently basic error handling.

**What's Missing**:
- Gemini API failures fallback to rule-based analysis
- Circuit breaker for API limits
- Graceful degradation

**Implementation**:
```python
def analyze_behavior_with_fallback(user_id: str):
    try:
        return rag_system.analyze_behavior(user_id)
    except Exception as e:
        logger.warning(f"Gemini failed, using fallback: {e}")
        return generate_rule_based_analysis(user_id)
```

---

## Configuration

### Adjustable Parameters

**In `rag_pipeline.py`**:
- Model: Currently `gemini-pro`, can switch to `gemini-1.5-pro`
- Context window: Default 30-day lookback
- Token limits: Adjust prompt size based on needs

**In `supabase_data_retriever.py`**:
- `limit_days`: Default 30 days for todo fetch
- `get_user_behavior_summary()`: Default 7-day window

### Performance Optimization

1. **Query Performance**:
   ```sql
   -- Already indexed in supabase_schema.sql
   CREATE INDEX idx_todos_user_id ON public.todos(user_id);
   CREATE INDEX idx_todos_created_at ON public.todos(created_at);
   ```

2. **Gemini Response Time**:
   - Average: 2-5 seconds per request
   - Depends on Gemini API load

---

## Testing

### Example Requests

```bash
# 1. Behavior Analysis
curl http://localhost:8000/ai/analyze-behavior/{USER_ID}

# 2. Recommendations
curl http://localhost:8000/ai/productivity-recommendations/{USER_ID}

# 3. Task Insights
curl http://localhost:8000/ai/task-insights/{USER_ID}

# 4. Burnout Assessment
curl http://localhost:8000/ai/burnout-assessment/{USER_ID}
```

### Response Example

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
    "work_patterns": "...",
    "capacity": "...",
    "full_analysis": "..."
  },
  "raw_analysis": "..."
}
```

---

## Next Steps (Priority Order)

1. ✅ **Deploy & Monitor** - Get initial RAG system running
2. 🔴 **Add Embedding Search** - Enhance recommendations (High Impact)
3. 🔴 **Implement Caching** - Reduce costs & latency (High Impact)
4. 🟡 **Add History/Trends** - Enable comparison analysis (Medium Impact)
5. 🟡 **Goal-Based Analysis** - Better context for recommendations
6. 🟢 **Rate Limiting** - Production readiness
7. 🟢 **Structured Output** - Parsing robustness

---

## Troubleshooting

### Gemini API Issues
- Check `GEMINI_API_KEY` is valid
- Verify API quotas in Google Cloud Console
- Check rate limits (60 req/min free tier)

### Supabase Connection Issues
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- Check RLS policies aren't blocking service role
- Test with: `supabase.table("todos").select("*").execute()`

### Empty Responses
- Ensure user has activity in Supabase
- Check date filtering (default 30 days)
- Verify todos have required fields

---

## Files Changed

✅ **Removed/Deprecated**:
- `train.py` - Model training (not needed)
- `predict.py` - Model inference (not needed)
- `model.py` - ML model class (not needed)
- `feature_engineering.py` - Feature prep (not needed)
- `data_loader.py` - Basic data loading (replaced by SupabaseDataRetriever)

✅ **Added**:
- `rag_pipeline.py` - Main RAG system (680 lines)
- `supabase_data_retriever.py` - Supabase interface (210 lines)
- `RAG_IMPLEMENTATION.md` - This file

✅ **Modified**:
- `api.py` - New endpoints (50 lines)
- `main.py` - Removed scheduler (10 lines)
- `requirements.txt` - Updated dependencies

---

## Cost Considerations

- **Gemini API**: ~0.001-0.005 USD per request (pricing depends on model)
- **Supabase**: Included in existing plan
- **Recommendations**: Implement caching to reduce calls by 80%

---

Version: 1.0
Last Updated: April 2026
