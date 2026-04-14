import os
import random
from datetime import datetime, timedelta
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

def seed_behavioral_data():
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    supabase: Client = create_client(url, key)

    # Get a user ID to seed for
    user_id = "da9b7942-0000-4000-a000-da9b79420000"
    try:
        users = supabase.auth.admin.list_users()
        if users.data:
            user_id = users.data[0].id
    except:
        print("Using dummy user ID for seeding.")
    
    print(f"Seeding data for user: {user_id}")

    # Generate 20 days of activity
    for i in range(20):
        date = datetime.now() - timedelta(days=i)
        
        # High productivity days vs burnout days
        is_burnout_day = random.random() < 0.2
        num_tasks = random.randint(3, 8) if not is_burnout_day else random.randint(8, 15)
        
        for j in range(num_tasks):
            created_at = date - timedelta(hours=random.randint(1, 12))
            completed = random.random() < 0.8 if not is_burnout_day else random.random() < 0.4
            
            due_date = created_at + timedelta(days=1)
            completed_at = None
            if completed:
                # Burnout days have late-night completions
                comp_hour = random.randint(9, 17) if not is_burnout_day else random.randint(22, 23)
                completed_at = created_at + timedelta(hours=random.randint(1, 10))
                # Set specific hour for focus window testing
                completed_at = completed_at.replace(hour=comp_hour)

            task = {
                "title": f"Historical Task {i}-{j}",
                "user_id": user_id,
                "completed": completed,
                "created_at": created_at.isoformat(),
                "completed_at": completed_at.isoformat() if completed_at else None,
                "due_date": due_date.isoformat(),
                "priority": random.choice(["high", "medium", "low"])
            }
            supabase.table("todos").insert(task).execute()

    print("Seeding complete.")

if __name__ == "__main__":
    seed_behavioral_data()
