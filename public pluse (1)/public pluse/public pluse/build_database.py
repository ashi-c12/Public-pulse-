import pandas as pd
import glob
import os
import re

# --- CONFIGURATION ---
SOURCE_FOLDER = "."  # Looks in the current directory
OUTPUT_FILE = "sla_master_db.parquet"

# --- COLUMN MAPPING ---
COLUMN_MAP = {
    'districtName': [
        'DISTRICT_NAME', 'NEW_DISTRICT_NAME', 'District Name', 'District_Name', 'DISTRICT'
    ],
    'mandalName': [
        'MANDAL_NAME', 'Mandal Name', 'Mandal_Name', 'MANDAL'
    ],
    'secretariatName': [
        'SECRETARIAT_NAME', 'Secretariat Name', 'Secretariat_Name', 'SECRETARIAT'
    ]
}

# --- 🟢 TIME COLUMNS TO SUM UP (EXACT MATCHES FROM YOUR LOGS) ---
# We will search for these specific columns to calculate the total time.
TIME_COLUMNS_TO_SUM = [
    'TimeTaken_Functionary_VRO',
    'TimeTaken_Functionary_RI',
    'TimeTaken_Functionary_TEH',
    'TimeTaken_Functionary_Tahsildar',
    'TimeTaken_Functionary_RDO',
    'TimeTaken_Functionary_JC',
    'TimeTaken_Functionary_EKYC',
    'TimeTaken_Functionary_PSDDO',
    'TimeTaken_Functionary_MSP'
]

def normalize_columns(df):
    rename_dict = {}
    actual_cols = {c.strip().upper(): c for c in df.columns}
    
    for standard_col, variations in COLUMN_MAP.items():
        for var in variations:
            var_upper = var.upper()
            if var_upper in actual_cols:
                rename_dict[actual_cols[var_upper]] = standard_col
                break 
    return df.rename(columns=rename_dict)

def build_database():
    print("🏗️  BUILDER: Constructing Database by Summing Functionary Times...")
    
    all_files = glob.glob(os.path.join(SOURCE_FOLDER, "*.xlsx"))
    if not all_files: 
        print(f"❌ No Excel files found in {os.getcwd()}")
        return

    master_df = pd.DataFrame()
    
    for file in all_files:
        try:
            filename = os.path.basename(file)
            if filename.startswith("~$"): continue # Skip temp files
            
            service_name = re.sub(r'\s*\(\d+\)', '', os.path.splitext(filename)[0]).strip()
            print(f"   Processing: {service_name}...")

            df = pd.read_excel(file)
            
            # 1. Map District/Mandal Names
            df = normalize_columns(df)
            df['serviceName'] = service_name
            
            # 2. Fill Missing Text Columns
            for required in ['districtName', 'mandalName', 'secretariatName']:
                if required not in df.columns:
                    # Special check for New District Name case if missed by normalize
                    print(f"      ⚠️ Warning: '{required}' missing. Checking alternatives...")
                    df[required] = "Unknown"
                else:
                    df[required] = df[required].astype(str).str.strip().replace('nan', 'Unknown')
            
            # 3. CALCULATE TOTAL DELAY (Summing the specific columns)
            df['total_delay'] = 0.0
            found_time = False
            
            for col in TIME_COLUMNS_TO_SUM:
                if col in df.columns:
                    # Clean and sum
                    # We also rename it temporarily to 'delay_X' so the AI can use it for bottleneck analysis
                    clean_col = pd.to_numeric(df[col], errors='coerce').fillna(0)
                    df['total_delay'] += clean_col
                    
                    # Save individual column for AI "Reasoning" (e.g., delay_VRO)
                    short_name = col.replace("TimeTaken_Functionary_", "delay_")
                    df[short_name] = clean_col
                    found_time = True
            
            if not found_time:
                print("      ❌ WARNING: No time columns found in this file. Delay will be 0.")
            else:
                avg_delay = df['total_delay'].mean()
                print(f"      ✅ Calculated delays. Avg: {avg_delay:.2f} days")

            # 4. Add to Master
            # We keep identifying columns + total_delay + any specific delay columns we found
            base_cols = ['serviceName', 'districtName', 'mandalName', 'secretariatName', 'total_delay']
            extra_cols = [c for c in df.columns if c.startswith('delay_')]
            
            master_df = pd.concat([master_df, df[base_cols + extra_cols]], ignore_index=True)
            
        except Exception as e:
            print(f"   ❌ Failed to process {file}: {e}")

    if not master_df.empty:
        # Final Type Conversion
        for col in ['districtName', 'mandalName', 'secretariatName', 'serviceName']:
            master_df[col] = master_df[col].astype(str)
            
        master_df.to_parquet(OUTPUT_FILE)
        print("-" * 40)
        print(f"✅ SUCCESS: Database built with {len(master_df)} rows.")
        print(f"💾 Saved to: {OUTPUT_FILE}")
    else:
        print("⚠️ Database is empty.")

if __name__ == "__main__":
    build_database()