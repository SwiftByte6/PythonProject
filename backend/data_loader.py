import os
from uuid import UUID
from datetime import datetime
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

class DataLoader:
    def __init__(self):
        self.url = os.getenv("SUPABASE_URL")
        self.key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        if not self.url or not self.key:
            raise RuntimeError("Missing Supabase credentials")
        self.supabase: Client = create_client(self.url, self.key)

    def fetch_user_todos(self, user_id: str):
        """Fetch all todos for a specific user."""
        result = self.supabase.table("todos").select("*").eq("user_id", user_id).execute()
        return result.data or []

    def fetch_all_users_todos(self):
        """Fetch all todos for all users (for batch training)."""
        result = self.supabase.table("todos").select("*").execute()
        return result.data or []

    def fetch_behavior_logs(self, user_id: str, limit: int = 30):
        """Fetch historical behavior logs for a user."""
        result = (
            self.supabase.table("user_behavior_logs")
            .select("*")
            .eq("user_id", user_id)
            .order("date", desc=True)
            .limit(limit)
            .execute()
        )
        return result.data or []

    def save_behavior_log(self, log_data: dict):
        """Upsert a behavior log entry."""
        result = self.supabase.table("user_behavior_logs").upsert(log_data).execute()
        return result.data

    def save_prediction(self, prediction_data: dict):
        """Save productivity and burnout predictions."""
        result = self.supabase.table("user_behavior_predictions").upsert(prediction_data).execute()
        return result.data
