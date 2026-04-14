import joblib
import os
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.preprocessing import StandardScaler

class BehaviorModel:
    def __init__(self, model_dir="models"):
        self.model_dir = model_dir
        if not os.path.exists(model_dir):
            os.makedirs(model_dir)
            
        self.prod_model_path = os.path.join(model_dir, "prod_model.pkl")
        self.burnout_model_path = os.path.join(model_dir, "burnout_model.pkl")
        self.scaler_path = os.path.join(model_dir, "scaler.pkl")
        
        self.prod_model = RandomForestRegressor(n_estimators=100, random_state=42)
        self.burnout_model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.scaler = StandardScaler()

    def train(self, X, y_dict):
        """Train both productivity and burnout models."""
        X_scaled = self.scaler.fit_transform(X)
        
        self.prod_model.fit(X_scaled, y_dict["productivity"])
        self.burnout_model.fit(X_scaled, y_dict["burnout"])
        
        # Save models
        joblib.dump(self.prod_model, self.prod_model_path)
        joblib.dump(self.burnout_model, self.burnout_model_path)
        joblib.dump(self.scaler, self.scaler_path)
        
        return True

    def load(self):
        """Load models from disk."""
        if os.path.exists(self.prod_model_path):
            self.prod_model = joblib.load(self.prod_model_path)
            self.burnout_model = joblib.load(self.burnout_model_path)
            self.scaler = joblib.load(self.scaler_path)
            return True
        return False

    def predict(self, x_input):
        """predict productivity score and burnout risk."""
        # x_input should be a list of features or a single row dataframe
        x_scaled = self.scaler.transform(x_input)
        
        prod_score = self.prod_model.predict(x_scaled)[0]
        burnout_risk = self.burnout_model.predict(x_scaled)[0]
        
        return {
            "productivity_score": int(prod_score),
            "burnout_risk": burnout_risk
        }
