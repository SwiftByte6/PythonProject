import logging
from data_loader import DataLoader
from feature_engineering import FeatureEngineer
from model import BehaviorModel

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def train_system():
    logger.info("Starting system training...")
    
    db = DataLoader()
    fe = FeatureEngineer()
    model = BehaviorModel()
    
    # 1. Fetch all todos to create historical logs
    # In a real system, we'd also fetch existing user_behavior_logs
    todos = db.fetch_all_users_todos()
    if not todos:
        logger.warning("No todo data found for training.")
        return False
        
    # Group todos by user
    users_todos = {}
    for t in todos:
        uid = str(t['user_id'])
        users_todos.setdefault(uid, []).append(t)
        
    all_logs = []
    for uid, u_todos in users_todos.items():
        daily_logs = fe.engineer_daily_features(uid, u_todos)
        if daily_logs:
            all_logs.extend(daily_logs)
            # Save logs to DB for future reference
            for log in daily_logs:
                db.save_behavior_log(log)
    
    if not all_logs:
        logger.warning("No behavioral logs could be engineered.")
        return False
        
    # 2. Prepare training data
    X, y_dict = fe.prepare_training_data(all_logs)
    if X is None:
        logger.warning("Insufficient data for training.")
        return False
        
    # 3. Train and save models
    model.train(X, y_dict)
    logger.info("Training complete. Models saved.")
    return True

if __name__ == "__main__":
    train_system()
