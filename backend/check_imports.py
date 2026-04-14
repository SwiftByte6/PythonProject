import os
import sys

print("Checking imports...")
try:
    import fastapi
    print("fastapi ok")
    import uvicorn
    print("uvicorn ok")
    import supabase
    print("supabase ok")
    import pandas
    print("pandas ok")
    import sklearn
    print("sklearn ok")
    import joblib
    print("joblib ok")
    import apscheduler
    print("apscheduler ok")
    
    print("\nChecking local imports...")
    import api
    print("api ok")
    import train
    print("train ok")
    import predict
    print("predict ok")
    import data_loader
    print("data_loader ok")
    import feature_engineering
    print("feature_engineering ok")
    import model
    print("model ok")
    
    print("\nAll imports successful!")
except Exception as e:
    print(f"\nImport failed: {e}")
    sys.exit(1)
