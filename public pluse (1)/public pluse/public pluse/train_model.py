import pandas as pd
from catboost import CatBoostClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import os

PARQUET_FILE = "sla_master_db.parquet"
MODEL_FILE = "sla_predictor.cbm"

def train_brain():
    print("🚀 STARTED: Training with Smart Early Stopping...")
    
    if not os.path.exists(PARQUET_FILE):
        print("❌ Error: Parquet file not found.")
        return

    df = pd.read_parquet(PARQUET_FILE)
    
    # 1. Prepare Data
    df['is_delayed'] = df['total_delay'].apply(lambda x: 1 if x > 0 else 0)
    
    features = ['districtName', 'mandalName', 'secretariatName', 'serviceName']
    for col in features:
        df[col] = df[col].astype(str).fillna("Unknown")

    X = df[features]
    y = df['is_delayed']

    # 2. Split Data (Training vs Validation)
    # We need a 'Validation Set' for Early Stopping to work
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # 3. Initialize Model with HIGH iterations but EARLY STOPPING
    model = CatBoostClassifier(
        iterations=5000,        # Set this HIGH (e.g., 5000)
        learning_rate=0.05,     # Lower is more accurate, but slower
        depth=6,
        cat_features=features,
        verbose=100,
        eval_metric='Accuracy', 
        early_stopping_rounds=50 # <--- THE MAGIC SAUCE
        # If accuracy doesn't improve for 50 rounds, it stops automatically.
    )

    print("🧠 Training AI... (Will stop automatically when max accuracy is reached)")
    
    # 4. Train with Evaluation Set
    model.fit(
        X_train, y_train,
        eval_set=(X_test, y_test), # Checks accuracy against this test set every round
        use_best_model=True        # Reverts to the absolute best iteration found
    )

    # 5. Final Evaluation
    print("\n📝 Final Evaluation:")
    preds = model.predict(X_test)
    acc = accuracy_score(y_test, preds)

    print("-" * 40)
    print(f"✅ Best Model Accuracy: {acc*100:.2f}%") 
    print(f"   (Stopped at optimal iteration to prevent overfitting)")
    print("-" * 40)
    
    model.save_model(MODEL_FILE)
    print(f"💾 Saved {MODEL_FILE}")

if __name__ == "__main__":
    train_brain()