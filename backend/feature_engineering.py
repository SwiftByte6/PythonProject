import pandas as pd
import numpy as np
from datetime import datetime, timedelta

class FeatureEngineer:
    def __init__(self):
        pass

    def engineer_daily_features(self, user_id: str, todos: list):
        """
        Processes raw todos to create a daily behavior log entry.
        """
        if not todos:
            return None

        df = pd.DataFrame(todos)
        df['created_at'] = pd.to_datetime(df['created_at'])
        df['completed_at'] = pd.to_datetime(df['completed_at'])
        df['due_date'] = pd.to_datetime(df['due_date'])

        # Filter for today or a specific date if needed
        # For this implementation, we aggregate by day
        df['date'] = df['created_at'].dt.date
        
        daily_logs = []
        unique_dates = df['date'].unique()

        for date in unique_dates:
            day_df = df[df['date'] == date]
            
            total_tasks = len(day_df)
            completed_tasks = day_df['completed'].sum()
            completion_rate = completed_tasks / total_tasks if total_tasks > 0 else 0
            
            # Avg completion time in hours
            comp_times = (day_df['completed_at'] - day_df['created_at']).dt.total_seconds() / 3600
            avg_comp_time = comp_times.mean() if not comp_times.dropna().empty else 0
            
            # Procrastination score: Ratio of tasks completed very close to or after due_date
            # Simple version: percentage of tasks completed after created_at + 80% of (due_date - created_at)
            procrastination_count = 0
            for idx, row in day_df.iterrows():
                if row['completed'] and pd.notnull(row['due_date']):
                    total_window = (row['due_date'] - row['created_at']).total_seconds()
                    if total_window > 0:
                        elapsed = (row['completed_at'] - row['created_at']).total_seconds()
                        if elapsed > (0.8 * total_window):
                            procrastination_count += 1
            
            procrastination_score = procrastination_count / completed_tasks if completed_tasks > 0 else 0
            
            # Consistency score: Standard deviation of completion hours (lower is more consistent)
            comp_hours = day_df['completed_at'].dt.hour
            consistency_score = comp_hours.std() if len(comp_hours.dropna()) > 1 else 0
            
            # Overdue count
            now = datetime.now(day_df['created_at'].iloc[0].tz)
            overdue_count = day_df[(day_df['completed'] == False) & (day_df['due_date'] < now)].shape[0]

            # Focus window (most productive hours)
            focus_window_start = int(comp_hours.mode().iloc[0]) if not comp_hours.dropna().empty else 9
            
            daily_logs.append({
                "user_id": user_id,
                "date": date.isoformat(),
                "tasks_assigned": int(total_tasks),
                "tasks_completed": int(completed_tasks),
                "completion_rate": float(completion_rate),
                "avg_completion_time_hrs": float(avg_comp_time),
                "procrastination_score": float(procrastination_score),
                "consistency_score": float(consistency_score),
                "overdue_count": int(overdue_count),
                "focus_window_start": int(focus_window_start),
                "focus_window_end": int((focus_window_start + 2) % 24)
            })

        return daily_logs

    def prepare_training_data(self, logs: list):
        """Converts behavior logs into X and y for training."""
        if not logs:
            return None, None
            
        df = pd.DataFrame(logs)
        
        # Features: completion_rate, avg_completion_time_hrs, procrastination_score, consistency_score, overdue_count
        X = df[['completion_rate', 'avg_completion_time_hrs', 'procrastination_score', 'consistency_score', 'overdue_count']]
        
        # Target for productivity: completion_rate * 100 (simplified)
        # Target for burnout: logic based on high overdue and irregular consistency
        y_prod = X['completion_rate'] * 100
        
        # Burnout risk labels (Low, Medium, High)
        y_burnout = []
        for idx, row in X.iterrows():
            if row['overdue_count'] > 5 or row['procrastination_score'] > 0.8:
                y_burnout.append('high')
            elif row['overdue_count'] > 2 or row['consistency_score'] > 5:
                y_burnout.append('medium')
            else:
                y_burnout.append('low')
                
        return X, {"productivity": y_prod, "burnout": y_burnout}
