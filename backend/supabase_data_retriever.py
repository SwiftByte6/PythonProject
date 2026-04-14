import os
from datetime import datetime, timedelta
from dotenv import load_dotenv
from supabase import Client, create_client
import logging

load_dotenv()

logger = logging.getLogger(__name__)

class SupabaseDataRetriever:
    """Retrieves user data from Supabase for RAG context"""
    
    def __init__(self):
        SUPABASE_URL = os.getenv("SUPABASE_URL")
        SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        
        if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
            raise RuntimeError("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
        
        self.supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    
    def get_user_todos(self, user_id: str, limit_days: int = 30) -> list:
        """Fetch recent todos for a user"""
        try:
            date_limit = datetime.now() - timedelta(days=limit_days)

            # First try full schema, then fallback for installations without due_date.
            try:
                response = self.supabase.table("todos").select(
                    "id, title, description, priority, completed, due_date, completed_at, created_at, goal_id"
                ).eq("user_id", user_id).gte("created_at", date_limit.isoformat()).execute()
            except Exception:
                response = self.supabase.table("todos").select(
                    "id, title, description, priority, completed, completed_at, created_at, goal_id"
                ).eq("user_id", user_id).gte("created_at", date_limit.isoformat()).execute()

            rows = response.data if response.data else []
            for row in rows:
                row.setdefault("due_date", None)
                row.setdefault("goal_id", None)
            return rows
        except Exception as e:
            logger.error(f"Error fetching todos for user {user_id}: {e}")
            return []
    
    def get_user_goals(self, user_id: str) -> list:
        """Fetch active goals for a user"""
        try:
            response = self.supabase.table("goals").select(
                "id, title, description, deadline, status, created_at, updated_at"
            ).eq("user_id", user_id).eq("status", "active").execute()
            
            return response.data if response.data else []
        except Exception as e:
            logger.error(f"Error fetching goals for user {user_id}: {e}")
            return []
    
    def get_goal_parts(self, goal_id: str) -> list:
        """Fetch parts/subtasks for a goal"""
        try:
            response = self.supabase.table("goal_parts").select(
                "id, title, description, status, sort_order"
            ).eq("goal_id", goal_id).execute()
            
            return response.data if response.data else []
        except Exception as e:
            logger.error(f"Error fetching goal parts for goal {goal_id}: {e}")
            return []
    
    def get_user_profile(self, user_id: str) -> dict:
        """Fetch user profile information"""
        try:
            response = self.supabase.table("profiles").select(
                "full_name, gender, avatar_url, created_at"
            ).eq("id", user_id).limit(1).execute()

            rows = response.data if response.data else []
            return rows[0] if rows else {}
        except Exception as e:
            logger.error(f"Error fetching profile for user {user_id}: {e}")
            return {}

    @staticmethod
    def _parse_iso_datetime(value: str | None):
        if not value:
            return None
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except Exception:
            return None
    
    def get_user_behavior_summary(self, user_id: str, days: int = 7) -> dict:
        """Calculate behavioral metrics from current data"""
        try:
            todos = self.get_user_todos(user_id, limit_days=days)
            
            if not todos:
                return {
                    "total_tasks": 0,
                    "completed_tasks": 0,
                    "completion_rate": 0.0,
                    "overdue_count": 0,
                    "avg_priority": "N/A",
                    "days_active": 0
                }
            
            total_tasks = len(todos)
            completed_tasks = sum(1 for t in todos if t.get("completed"))
            completion_rate = (completed_tasks / total_tasks) if total_tasks > 0 else 0.0
            
            overdue_count = 0
            now = datetime.now()
            for todo in todos:
                if not todo.get("completed") and todo.get("due_date"):
                    due_date = self._parse_iso_datetime(todo.get("due_date"))
                    if due_date is None:
                        continue
                    if due_date < now:
                        overdue_count += 1
            
            # Avg priority score
            priority_weights = {"high": 3, "medium": 2, "low": 1}
            avg_priority_score = sum(priority_weights.get(t.get("priority", "medium"), 2) for t in todos) / total_tasks if total_tasks > 0 else 0
            
            # Unique days with activity
            days_active = set()
            completion_hour_counts = {}
            for todo in todos:
                created_at = self._parse_iso_datetime(todo.get("created_at"))
                if created_at is not None:
                    days_active.add(created_at.date())

                completed_at = self._parse_iso_datetime(todo.get("completed_at"))
                if completed_at is not None:
                    hour = completed_at.hour
                    if 5 <= hour <= 11:
                        bucket = "morning"
                    elif 12 <= hour <= 16:
                        bucket = "afternoon"
                    elif 17 <= hour <= 21:
                        bucket = "evening"
                    else:
                        bucket = "night"
                    completion_hour_counts[bucket] = completion_hour_counts.get(bucket, 0) + 1

            average_tasks_per_day = round(total_tasks / max(days, 1), 2)
            peak_completion_time = None
            if completion_hour_counts:
                peak_completion_time = max(completion_hour_counts, key=completion_hour_counts.get)
            
            return {
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "completion_rate": round(completion_rate, 2),
                "pending_tasks": total_tasks - completed_tasks,
                "overdue_count": overdue_count,
                "avg_priority_score": round(avg_priority_score, 2),
                "days_active": len(days_active),
                "observation_period_days": days,
                "peak_completion_time": peak_completion_time,
                "average_tasks_per_day": average_tasks_per_day,
            }
        except Exception as e:
            logger.error(f"Error calculating behavior summary for user {user_id}: {e}")
            return {}
    
    def build_context_for_user(self, user_id: str) -> str:
        """Build comprehensive context string for RAG"""
        try:
            profile = self.get_user_profile(user_id)
            todos = self.get_user_todos(user_id, limit_days=30)
            goals = self.get_user_goals(user_id)
            behavior_summary = self.get_user_behavior_summary(user_id, days=7)
            
            context = f"""
## User Profile
- Name: {profile.get('full_name', 'Unknown')}
- Member Since: {profile.get('created_at', 'Unknown')}

## Behavior Summary (Last 7 Days)
- Total Tasks: {behavior_summary.get('total_tasks', 0)}
- Completed Tasks: {behavior_summary.get('completed_tasks', 0)}
- Completion Rate: {behavior_summary.get('completion_rate', 0)}
- Pending Tasks: {behavior_summary.get('pending_tasks', 0)}
- Overdue Tasks: {behavior_summary.get('overdue_count', 0)}
- Average Priority Score: {behavior_summary.get('avg_priority_score', 0)} (1=low, 3=high)
- Active Days: {behavior_summary.get('days_active', 0)} days

## Recent Tasks (Last 30 Days)
"""
            for todo in todos[:10]:  # Limit to 10 most recent
                status = "✓ Completed" if todo.get("completed") else "⏳ Pending"
                priority = todo.get("priority", "medium").upper()
                context += f"- [{status}] {todo.get('title', 'Untitled')} (Priority: {priority})"
                if todo.get("description"):
                    context += f" - {todo['description'][:100]}"
                context += "\n"
            
            context += f"\n## Active Goals ({len(goals)})"
            for goal in goals:
                parts = self.get_goal_parts(goal["id"])
                parts_summary = f" [{len(parts)} subtasks]" if parts else ""
                context += f"\n- {goal.get('title', 'Untitled')}{parts_summary}"
                if goal.get("description"):
                    context += f": {goal['description'][:100]}"
                if goal.get("deadline"):
                    context += f" (Deadline: {goal['deadline']})"
                
                # Add subtasks
                for part in parts[:5]:  # Limit subtasks display
                    part_status = "✓" if part.get("status") == "completed" else "○"
                    context += f"\n  {part_status} {part.get('title', 'Untitled')}"
            
            return context
        except Exception as e:
            logger.error(f"Error building context for user {user_id}: {e}")
            return ""
