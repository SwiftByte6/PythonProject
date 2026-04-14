import logging
import pandas as pd
from data_loader import DataLoader
from feature_engineering import FeatureEngineer
from model import BehaviorModel

logger = logging.getLogger(__name__)

class Predictor:
    def __init__(self):
        self.db = DataLoader()
        self.fe = FeatureEngineer()
        self.model = BehaviorModel()
        self.model_loaded = self.model.load()

    def predict_for_user(self, user_id: str):
        if not self.model_loaded:
            logger.error("Model not loaded. Cannot predict.")
            return None
            
        # 1. Fetch recent todos for the user
        todos = self.db.fetch_user_todos(user_id)
        if not todos:
            return {
                "productivity_score": 0,
                "burnout_risk": "low",
                "recommended_daily_tasks": 5,
                "status": "Insufficient data"
            }
            
        # 2. Engineer features from recent activity
        logs = self.fe.engineer_daily_features(user_id, todos)
        if not logs:
            return None
            
        # Use the most recent log for prediction
        latest_log = logs[-1]
        
        # Prepare input for model
        x_input = pd.DataFrame([{
            'completion_rate': latest_log['completion_rate'],
            'avg_completion_time_hrs': latest_log['avg_completion_time_hrs'],
            'procrastination_score': latest_log['procrastination_score'],
            'consistency_score': latest_log['consistency_score'],
            'overdue_count': latest_log['overdue_count']
        }])
        
        # 3. Predict
        predictions = self.model.predict(x_input)
        
        # 4. Calculate recommended tasks (simplified logic)
        recommended = 5
        if predictions['productivity_score'] > 80:
            recommended = 8
        elif predictions['productivity_score'] < 40:
            recommended = 3
            
        result = {
            "user_id": user_id,
            "productivity_score": predictions['productivity_score'],
            "burnout_risk": predictions['burnout_risk'],
            "recommended_daily_tasks": recommended,
            "best_focus_time": f"{latest_log['focus_window_start']}:00",
            "status": "Success"
        }
        
        # 5. Save prediction to DB
        self.db.save_prediction(result)
        
        return result
