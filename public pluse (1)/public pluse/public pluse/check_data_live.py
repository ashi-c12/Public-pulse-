import os
import glob
import pandas as pd

# --- CONFIGURATION ---
# The specific 5 files you want to read (keywords to match)
TARGET_FILES = [
    "Agriculture Income Certificate",
    "ChangeOfAddressInRiceCard",
    "LATE_REGISTRATION_OF_BIRTH",
    "NO_EARNING_MEMBER",
    "OBC_CERTIFICATE"
]

def verify_connection():
    print("--------------------------------------------------")
    print("🕵️  LIVE DATA SOURCE DIAGNOSTIC TOOL")
    print("--------------------------------------------------")

    # 1. FIND THE FOLDER
    # We look for 'live_data_source' specifically inside 'public pulse' or current dir
    possible_paths = [
        os.path.join("public pulse", "live_data_source"),
        "live_data_source",
        "Department Analysis"
    ]
    
    target_folder = None
    for path in possible_paths:
        if os.path.exists(path):
            # Check if it's the right one (must contain Excel files)
            if glob.glob(os.path.join(path, "*.xlsx")):
                target_folder = path
                print(f"✅ FOLDER FOUND: '{target_folder}'")
                break
    
    if not target_folder:
        print("❌ CRITICAL ERROR: Could not find 'live_data_source' folder.")
        print(f"   Searched in: {possible_paths}")
        print("   Action: Ensure folder name matches exactly.")
        return

    # 2. LIST FILES (Strict Filter)
    print("\n🔍 Scanning for target files...")
    all_files = glob.glob(os.path.join(target_folder, "*.xlsx"))
    valid_files = []

    for f in all_files:
        filename = os.path.basename(f)
        # Check if this file matches one of your 5 targets
        if any(keyword in filename for keyword in TARGET_FILES):
            valid_files.append(f)
            print(f"   Found: {filename}")
    
    if len(valid_files) == 0:
        print("❌ ERROR: Folder found, but it does not contain the 5 expected files.")
        print(f"   Files present: {[os.path.basename(f) for f in all_files]}")
        return

    print(f"✅ SUCCESS: Identified {len(valid_files)} valid data files.")

    # 3. TEST READ (Check Columns)
    print("\n📊 Testing Data Readability...")
    try:
        test_file = valid_files[0]
        df = pd.read_excel(test_file)
        
        print(f"   Reading: {os.path.basename(test_file)}")
        print(f"   Rows Detected: {len(df)}")
        print(f"   Columns Detected: {list(df.columns)}")
        
        # Check for the specific columns we need for the Dashboard
        required_cols = ['RAISED_DISTRICT', 'TimeTaken_Functionary_VRO', 'Sub_SLA_Functionary_VRO']
        missing = [col for col in required_cols if col not in df.columns]
        
        if missing:
            print(f"   ⚠️  WARNING: Could not find these exact columns: {missing}")
            print("       (The backend logic handles this, but verify your mapping)")
        else:
            print("   ✅ PERFECT MATCH: All required columns found.")

    except Exception as e:
        print(f"❌ READ ERROR: {e}")

if __name__ == "__main__":
    verify_connection()