import pandas as pd
import glob
import os

# Look for Excel files
files = glob.glob("*.xlsx")

if not files:
    print("❌ No Excel files found.")
else:
    print(f"🔎 Found {len(files)} files. Listing potential Time/Delay columns...\n")
    for f in files:
        try:
            # Read header only
            df = pd.read_excel(f, nrows=0)
            print(f"📄 FILE: {f}")
            print("   ALL COLUMNS:", list(df.columns))
            print("-" * 50)
        except Exception as e:
            print(f"   ❌ Error: {e}")