import pandas as pd
import json
import os
import glob
import re
import smtplib
import difflib
import numpy as np
import asyncio
import random
from io import BytesIO  # <--- Added for Excel generation
from datetime import datetime
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query, Response, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel
from typing import Dict, Optional, List
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from dotenv import load_dotenv
from catboost import CatBoostClassifier 

# --- CONFIGURATION ---
load_dotenv()

# ✅ SENDER CONFIGURATION
SMTP_EMAIL = os.getenv("MAIL_USERNAME") or "sladashboard07@gmail.com"
SMTP_PASSWORD = os.getenv("MAIL_PASSWORD") or "oqnn phiw lsxv qrlm"
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587

# --- 1. WEBSOCKET MANAGER ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print("🔌 Frontend Connected via WebSocket")
    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

# --- GLOBAL VARIABLES ---
GLOBAL_DF = pd.DataFrame()
STATS_CACHE = {}          
ANALYTICS_JSON_CACHE = "" 
PARQUET_FILE = "sla_master_db.parquet" 
MODEL_FILE = "sla_predictor.cbm"
PREDICTOR = None

# --- 2. LIVE DATA SOURCE DETECTION ---
possible_paths = [
    os.path.join("public pulse", "live_data_source"),
    "live_data_source",
    "Department Analysis"
]
LIVE_DATA_FOLDER = None
valid_files = []

for path in possible_paths:
    if os.path.exists(path):
        found_files = glob.glob(os.path.join(path, "*.xlsx"))
        if found_files:
            LIVE_DATA_FOLDER = path
            valid_files = found_files
            print(f"✅ REAL-TIME SOURCE: Found {len(valid_files)} live files in '{LIVE_DATA_FOLDER}'")
            break

if not valid_files:
    print("❌ WARNING: No live files found. Real-time tracking stream will be empty.")
    LIVE_DATA_FOLDER = os.getcwd()

# --- 🗺️ DEPARTMENT ROLE MAPPING ---
SERVICE_ROLES = {
    "Agriculture Income Certificate": ["VRO", "RI", "TEH"],
    "AP Dotted Lands Application": ["TEH", "RDO", "JC"],
    "ChangeOfAddressInRiceCard": ["VRO", "Tahsildar"],
    "FP Shop Renewal Application": ["VRO", "TEH", "RDO"],
    "Late Registration Of Death Birth": ["VRO", "RI", "TEH", "RDO"],
    "Manual Adangal": ["VRO", "RDO"],
    "Marriage Certificate": ["PSDDO"],
    "NewRiceCard": ["EKYC", "VRO", "Tahsildar"],
    "No Earning Certificate": ["VRO", "RI", "TEH"],
    "OBC Certificate": ["VRO", "RI", "TEH"],
    "TitleDeedCumPassbook": ["MSP"]
}

# --- 🧠 AI KNOWLEDGE BASE (SPECIFIC & PREVENTIVE) ---
PRESCRIPTIVE_SOLUTIONS = {
    "VRO": "Deploy mobile volunteers to assist VRO with field verification backlog.",
    "RI": "Enable 'Batch Approval' mode for Revenue Inspector.",
    "TEH": "Flag for 'Auto-Escalation' to RDO if pending > 3 days.",
    "Tahsildar": "Flag for 'Auto-Escalation' to RDO.",
    "RDO": "Schedule special 'Clearance Mela' for high-priority files.",
    "JC": "Route via 'Fast-Track Channel' for urgent grievance redressal.",
    "EKYC": "Trigger SMS reminders to applicants to complete biometrics.",
    "PSDDO": "Verify Panchayat portal sync status immediately.",
    "MSP": "Check land record digitization status.",
    
    # Department-Specific PREVENTION Tips
    "Agriculture Income Certificate": "🛡️ **Strategy:** Implement pre-verification of land records to reduce VRO field load.",
    "AP Dotted Lands Application": "🛡️ **Strategy:** Digitize legacy dotted land records to speed up RDO lookup.",
    "ChangeOfAddressInRiceCard": "🛡️ **Strategy:** Enable auto-approval for address changes within the same Mandal.",
    "FP Shop Renewal Application": "🛡️ **Strategy:** Automate renewal notices sent to owners 30 days prior to expiry.",
    "Late Registration Of Death Birth": "🛡️ **Strategy:** Integrate hospital API for instant birth/death reporting to skip manual entry.",
    "Manual Adangal": "🛡️ **Strategy:** Shift 100% of Adangal requests to the digital Meeseva portal.",
    "Marriage Certificate": "🛡️ **Strategy:** Allow online document upload to skip PSDDO physical verification.",
    "NewRiceCard": "🛡️ **Strategy:** Run bulk EKYC camps on weekends to clear backlogs.",
    "No Earning Certificate": "🛡️ **Strategy:** Link with income tax database for auto-verification.",
    "OBC Certificate": "🛡️ **Strategy:** Reuse caste data from previous family certificates to skip RI check.",
    "TitleDeedCumPassbook": "🛡️ **Strategy:** Sync registration department data with revenue servers daily.",
    
    "Default": "Re-allocate 15% of load to neighboring Mandal officers."
}

# --- DATA PROCESSING HELPERS ---
def get_val(row, target_names, default=0):
    for col in row.index:
        if any(name.lower() in col.lower() for name in target_names):
            try: return int(float(row[col]))
            except: continue
    return default

def get_str_val(row, target_names, default="Unknown"):
    for col in row.index:
        if any(name.lower() in col.lower() for name in target_names):
            return str(row[col]).strip()
    return default

def process_data_into_ram():
    global GLOBAL_DF, STATS_CACHE, ANALYTICS_JSON_CACHE
    print("🚀 Loading Master Database (Parquet)...")
    try:
        if os.path.exists(PARQUET_FILE):
            GLOBAL_DF = pd.read_parquet(PARQUET_FILE)
        elif os.path.exists(f"public pluse/public pluse/{PARQUET_FILE}"):
            GLOBAL_DF = pd.read_parquet(f"public pluse/public pluse/{PARQUET_FILE}")
        else:
            print("❌ CRITICAL: Parquet file not found. Run build_database.py first.")
            return
    except Exception as e:
        print(f"⚠️ Error loading data: {e}")
        return

    if GLOBAL_DF.empty: return

    # Normalize columns
    for col in ['serviceName', 'districtName', 'mandalName', 'secretariatName']:
        if col in GLOBAL_DF.columns:
            GLOBAL_DF[col] = GLOBAL_DF[col].astype(str).str.strip()

    # Pre-calc Stats
    total = len(GLOBAL_DF)
    
    # 🔴 IMPROVED TOTAL DELAY CALCULATION (Broad Search)
    if 'totalDelay' not in GLOBAL_DF.columns:
        # Look for ANY column that might indicate time/delay
        time_cols = [c for c in GLOBAL_DF.columns if any(x in c for x in ['TimeTaken', 'delay', 'Days', 'Time'])]
        if time_cols:
            for c in time_cols:
                GLOBAL_DF[c] = pd.to_numeric(GLOBAL_DF[c], errors='coerce').fillna(0)
            GLOBAL_DF['totalDelay'] = GLOBAL_DF[time_cols].sum(axis=1)
        else:
            GLOBAL_DF['totalDelay'] = 0.0
        
    delayed = len(GLOBAL_DF[GLOBAL_DF['totalDelay'] > 0])
    
    dept_group = GLOBAL_DF.groupby('serviceName').size().reset_index(name='count').sort_values('count', ascending=False)
    dept_stats = [{"name": r['serviceName'], "cases": int(r['count']), "avgTime": "0 days"} for _, r in dept_group.iterrows()]

    STATS_CACHE = {
        "kpi": { "total": int(total), "delayed": int(delayed), "onTime": int(total - delayed), "avgDelay": "0 days" },
        "deptStats": dept_stats,
        "recentCases": [], 
        "volume": []
    }
    
    ANALYTICS_JSON_CACHE = GLOBAL_DF.fillna("").to_json(orient="records")
    print(f"✅ Loaded {total} rows. System Ready.")

# --- 3. BOTTLENECK HELPER (HISTORICAL AVERAGE) ---
def analyze_bottlenecks_avg(mandal, service):
    diagnosis = "Processing patterns appear normal."
    rec = ""
    history = GLOBAL_DF[(GLOBAL_DF['mandalName'] == mandal) & (GLOBAL_DF['serviceName'] == service)]
    
    if not history.empty:
        delay_cols = [c for c in history.columns if any(x in c for x in ['TimeTaken', 'delay', 'Days', 'Time'])]
        worst_officer = None
        max_avg_delay = 0
        
        for col in delay_cols:
            avg = history[col].mean()
            if avg > max_avg_delay:
                max_avg_delay = avg
                worst_officer = col.replace("delay_Functionary_", "").replace("TimeTaken_Functionary_", "").replace("delay_", "").replace("_Time", "")
        
        if max_avg_delay > 2:
            officer_name = worst_officer if worst_officer else "Officer"
            rec = PRESCRIPTIVE_SOLUTIONS.get("Default")
            for k in PRESCRIPTIVE_SOLUTIONS:
                if k.lower() in str(officer_name).lower(): rec = PRESCRIPTIVE_SOLUTIONS[k]
            diagnosis = f"⚠️ Bottleneck: {officer_name} ({round(max_avg_delay, 1)}d avg)"
            
    return diagnosis, rec

# --- LIFECYCLE ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    process_data_into_ram()
    
    global PREDICTOR
    if os.path.exists(MODEL_FILE):
        try:
            PREDICTOR = CatBoostClassifier()
            PREDICTOR.load_model(MODEL_FILE)
            print("✅ AI Brain Loaded Successfully.")
        except Exception as e:
            print(f"⚠️ AI Model Error: {e}")
    else:
        print("⚠️ AI Model not found. Run train_model.py.")
        
    asyncio.create_task(generate_live_data())
    yield
    GLOBAL_DF = pd.DataFrame()

app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# --- 4. REAL-TIME ENGINE ---
async def generate_live_data():
    print("🚀 Streaming Engine Started...")
    while True:
        try:
            if valid_files:
                selected_file = random.choice(valid_files)
                df = pd.read_excel(selected_file)
                if not df.empty:
                    row = df.sample(1).iloc[0]
                    service = os.path.basename(selected_file).split('.')[0].replace('_', ' ').title()[:30]
                    district = get_str_val(row, ['RAISED_DISTRICT', 'DISTRICT_NAME'])
                    mandal = get_str_val(row, ['RAISED_MANDAL', 'MANDAL_NAME'])
                    secretariat = get_str_val(row, ['RAISED_SECRETARIAT', 'SECRETARIAT_NAME'])

                    t_vro = get_val(row, ['TimeTaken_Functionary_VRO', 'VRO_Time'])
                    t_ri = get_val(row, ['TimeTaken_Functionary_RI', 'RI_Time'])
                    t_teh = get_val(row, ['TimeTaken_Functionary_TEH', 'TEH_Time'])
                    
                    s_vro = get_val(row, ['Sub_SLA_Functionary_VRO'], 3)
                    s_ri = get_val(row, ['Sub_SLA_Functionary_RI'], 3)
                    s_teh = get_val(row, ['Sub_SLA_Functionary_TEH'], 3)

                    ai_briefing = "Process moving normally."
                    status = "on-time"
                    if t_vro > s_vro:
                        ai_briefing = f"⚠️ Bottleneck at VRO in {mandal}. Held {t_vro} days."
                        status = "delayed"
                    elif t_ri > s_ri:
                        ai_briefing = f"⚠️ RI Delay. Pending {t_ri} days."
                        status = "delayed"
                    elif t_teh > s_teh:
                        ai_briefing = f"⚠️ Tehsildar Approval Pending ({t_teh} days)."
                        status = "delayed"

                    event = {
                        "id": f"CASE-{random.randint(1000,9999)}",
                        "service": service, "district": district, "mandal": mandal, 
                        "secretariat": secretariat, "stage": "Processing", 
                        "status": status, "totalDelay": t_vro + t_ri + t_teh,
                        "aiBriefing": ai_briefing,
                        "breakdown": {"VRO": f"{t_vro}/{s_vro}", "RI": f"{t_ri}/{s_ri}", "TEH": f"{t_teh}/{s_teh}"},
                        "colors": {
                            "VRO": "text-red-500" if t_vro > s_vro else "text-green-500",
                            "RI": "text-red-500" if t_ri > s_ri else "text-green-500",
                            "TEH": "text-red-500" if t_teh > s_teh else "text-green-500"
                        }
                    }
                    await manager.broadcast(json.dumps(event))
        except Exception as e:
            print(f"Stream Error: {e}")
        await asyncio.sleep(2)

# --- MODELS ---
class DropdownRequest(BaseModel):
    service: str = None
    district: str = None
    mandal: str = None

class PredictionRequest(BaseModel):
    district: str
    mandal: str
    secretariat: str
    service: str
    manual_inputs: Optional[Dict[str, float]] = None 

class ChatRequest(BaseModel):
    question: str

class EmailRequest(BaseModel):
    recipient_email: str

# --- ENDPOINTS ---

@app.websocket("/ws/real-time-tracking")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True: await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/api/analytics")
async def get_analytics_data():
    if not ANALYTICS_JSON_CACHE: return []
    return Response(content=ANALYTICS_JSON_CACHE, media_type="application/json")

@app.get("/api/stats")
async def get_stats(): return STATS_CACHE

@app.post("/api/get-dropdown-options")
async def get_dropdown_options(req: DropdownRequest):
    if GLOBAL_DF.empty: return {"options": []}
    df = GLOBAL_DF.copy()
    if req.service: df = df[df['serviceName'] == req.service]
    if req.district: df = df[df['districtName'] == req.district]
    if req.mandal: df = df[df['mandalName'] == req.mandal]
    
    options = []
    if not req.service: options = sorted(df['serviceName'].dropna().unique().tolist())
    elif not req.district: options = sorted(df['districtName'].dropna().unique().tolist())
    elif not req.mandal: options = sorted(df['mandalName'].dropna().unique().tolist())
    else: options = sorted(df['secretariatName'].dropna().unique().tolist())
    return {"options": options}

@app.get("/api/get-roles")
async def get_roles(service: str):
    role_names = SERVICE_ROLES.get(service, ["VRO", "RI", "TEH"])
    roles_with_stats = []
    service_data = GLOBAL_DF[GLOBAL_DF['serviceName'] == service] if not GLOBAL_DF.empty else pd.DataFrame()

    for role in role_names:
        avg_val = 2
        if not service_data.empty:
            possible_cols = [c for c in service_data.columns if role in c and ('delay' in c.lower() or 'TimeTaken' in c)]
            if possible_cols:
                col_data = pd.to_numeric(service_data[possible_cols[0]], errors='coerce')
                real_avg = col_data.mean()
                if not pd.isna(real_avg):
                    avg_val = int(round(real_avg))
        roles_with_stats.append({"role": role, "avg": avg_val})
    return {"roles": roles_with_stats}

@app.post("/api/predict-delay")
async def predict_delay(req: PredictionRequest):
    # 1. Manual Simulation
    if req.manual_inputs and any(float(v) > 0 for v in req.manual_inputs.values()):
        total = sum(float(v) for v in req.manual_inputs.values())
        status = "High Risk" if total > 7 else "Medium Risk" if total > 3 else "Safe"
        worst = max(req.manual_inputs, key=lambda k: float(req.manual_inputs[k]))
        return {
            "predicted_delay": 99 if status == "High Risk" else 50,
            "status": status,
            "message": f"🧪 **Simulated Delay:** {total} days.\n⚠️ **Constraint:** {worst}."
        }

    # 2. AI Prediction
    if PREDICTOR is None: return {"status": "Error", "message": "Model not loaded."}
    try:
        input_data = [req.district, req.mandal, req.secretariat, req.service]
        prob = PREDICTOR.predict_proba(input_data)[1] * 100
        status = "High Risk" if prob > 75 else "Medium Risk" if prob > 40 else "Safe"
        
        # Use Helper Logic (Mandal Average for general prediction)
        diagnosis, rec = analyze_bottlenecks_avg(req.mandal, req.service)
        
        if "normal" in diagnosis and prob > 50:
            diagnosis = "⚠️ High probability of delay based on trend analysis."
            rec = "Enable Pre-Emptive Monitoring."
            
        full_message = f"{diagnosis}\n\n💡 **Recommendation:** {rec}" if rec else diagnosis
        
        return {"predicted_delay": round(prob, 1), "status": status, "message": full_message}
    except Exception as e:
        return {"status": "Error", "message": "Prediction failed."}

# --- 🚀 FIX: REAL DELAY CALCULATION IN BATCH FORECAST ---
@app.post("/api/forecast-batch")
async def forecast_batch(req: DropdownRequest):
    if PREDICTOR is None or GLOBAL_DF.empty: return {"results": []}
    
    df = GLOBAL_DF.copy()
    if req.service: df = df[df['serviceName'] == req.service]
    if req.district: df = df[df['districtName'] == req.district]
    if req.mandal: df = df[df['mandalName'] == req.mandal]
    
    sample_size = min(20, len(df))
    if sample_size == 0: return {"results": []}
    sample = df.sample(n=sample_size).fillna("Unknown")
    
    results = []
    for _, row in sample.iterrows():
        try:
            # 1. Default AI Score
            input_data = [row['districtName'], row['mandalName'], row['secretariatName'], row['serviceName']]
            prob = PREDICTOR.predict_proba(input_data)[1] * 100
            
            risk = "Low"
            if prob > 40: risk = "Medium"
            if prob > 75: risk = "High"

            # 2. ROW-SPECIFIC DATA (THE FIX)
            diagnosis = "Normal Flow"
            predicted_days = int(prob / 15) # Default fallback

            # Find delay columns in THIS specific row
            row_delay_cols = [c for c in row.index if str(c).startswith('TimeTaken_') or str(c).startswith('delay_')]
            
            if row_delay_cols:
                row_delays = row[row_delay_cols].apply(pd.to_numeric, errors='coerce').fillna(0)
                if row_delays.max() > 0:
                    worst_col = row_delays.idxmax()
                    max_val = row_delays[worst_col]
                    
                    role_name = worst_col.replace("TimeTaken_Functionary_", "").replace("delay_Functionary_", "").replace("delay_", "")
                    
                    if max_val > 2:
                        diagnosis = f"⚠️ Bottleneck: {role_name} ({int(max_val)}d)"
                        predicted_days = int(max_val) # Override generic delay
                        if max_val > 5: risk = "High" 
                    elif max_val > 0:
                         diagnosis = f"Lag: {role_name} ({int(max_val)}d)"
                         predicted_days = int(max_val)

            results.append({
                "secretariatName": row['secretariatName'],
                "serviceName": row['serviceName'],
                "districtName": row['districtName'],
                "mandalName": row['mandalName'],
                "riskLevel": risk,
                "predictedDelay": predicted_days, 
                "reason": diagnosis 
            })
        except: continue
        
    return {"results": results}

# --- 🚀 INTELLIGENT CHAT AGENT ---
@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    q = request.question.strip().lower()

    # 1. SPECIFIC ACTIONS (PREVENTION & BOTTLENECKS)
    
    # A. PREVENTION / SOLUTIONS
    if "solution" in q or "prevention" in q:
        # 1. Check for Department Name
        dept_found = None
        for service in SERVICE_ROLES.keys():
            if service.lower() in q:
                dept_found = service
                break
        
        if dept_found:
             sol = PRESCRIPTIVE_SOLUTIONS.get(dept_found, "Prevention: Regular monitoring of SLA dashboards.")
             return {
                "answer": f"🛡️ **Preventive Strategy for {dept_found}:**\n\n{sol}",
                "options": [f"Bottlenecks in {dept_found}", "Back to Menu"]
            }

        # 2. Check for Role Name
        role_found = None
        for role in ["VRO", "RI", "TEH", "Tahsildar", "RDO", "JC", "EKYC", "PSDDO", "MSP"]:
             if role.lower() in q:
                 role_found = role
                 break
        
        if role_found:
             sol = PRESCRIPTIVE_SOLUTIONS.get(role_found, PRESCRIPTIVE_SOLUTIONS["Default"])
             return {
                "answer": f"✅ **Prescriptive Solution ({role_found}):**\n\n{sol}",
                "options": ["Back to Menu"]
            }

        return {
            "answer": "🧠 **Which officer or department do you need a solution for?**",
            "options": ["Solution for VRO", "Solution for RI", "Back to Menu"]
        }

    # B. BOTTLENECKS (ROBUST & FORCED DISPLAY)
    if "bottleneck" in q:
        if GLOBAL_DF.empty: return {"answer": "Data not loaded.", "options": ["Back to Menu"]}
        
        # Identify Context
        target_service = None
        for s in GLOBAL_DF['serviceName'].unique():
            if s.lower() in q:
                target_service = s
                break
        
        if target_service:
            data_source = GLOBAL_DF[GLOBAL_DF['serviceName'] == target_service]
            context_msg = f"for **{target_service}**"
        else:
            data_source = GLOBAL_DF
            context_msg = "**System-Wide**"

        # 🔴 AGGRESSIVE COLUMN SEARCH
        cols = [c for c in data_source.columns if any(x in c for x in ['TimeTaken', 'delay', 'Days', 'Time'])]
        
        # 🔴 FALLBACK: If no columns OR if all are 0, we still want to show the roles!
        msg = f"⏱️ **Officer Performance Breakdown {context_msg}:**\n\n"
        
        if cols:
            avg_times = data_source[cols].mean().sort_values(ascending=False)
            
            # Filter and Sort
            sorted_officers = []
            for col, val in avg_times.items():
                 role = col.replace("TimeTaken_Functionary_", "").replace("TimeTaken_", "").replace("delay_", "").replace("_Time", "")
                 delay_val = round(val, 1)
                 sorted_officers.append((role, delay_val))
            
            sorted_officers.sort(key=lambda x: x[1], reverse=True)

            # Display
            for role, delay_val in sorted_officers:
                 icon = "🟢" 
                 if delay_val > 2: icon = "🟠"
                 if delay_val > 5: icon = "🔴"
                 msg += f"{icon} **{role}**: {delay_val} days avg\n"

        else:
            # If no data columns found at all, use the theoretical map
            roles = SERVICE_ROLES.get(target_service, ["VRO", "RI", "Tehsildar"])
            msg += "*(Detailed timing data unavailable, showing role structure)*\n\n"
            for role in roles:
                msg += f"⚪ **{role}**: 0.0 days avg\n"

        return {
            "answer": msg,
            "options": [f"Prevention for {target_service}" if target_service else "Back to Menu", "Back to Menu"]
        }

    # 2. GENERAL MENUS
    if "district" in q or "report" in q or "menu" in q:
        if GLOBAL_DF.empty: return {"answer": "⚠️ Data not loaded yet.", "options": []}
        services = sorted(GLOBAL_DF['serviceName'].unique().tolist())
        msg = "📂 **Select a Department to Analyze:**\n\n(Type the name below to see the report)"
        return {
            "answer": msg,
            "options": services[:15] 
        }

    # 3. DEPARTMENT ANALYSIS (Fallback if just name is typed)
    found_service = None
    if not GLOBAL_DF.empty:
        all_services = GLOBAL_DF['serviceName'].unique()
        for s in all_services:
            if s.lower() in q:
                found_service = s
                break

    if found_service:
        service_df = GLOBAL_DF[GLOBAL_DF['serviceName'] == found_service]
        
        # Robust Avg Delay Calc
        time_cols = [c for c in service_df.columns if any(x in c for x in ['TimeTaken', 'delay', 'Days', 'Time'])]
        if time_cols:
            avg_hist_delay = service_df[time_cols].sum(axis=1).mean()
        else:
            avg_hist_delay = 0.0
        
        # AI Forecast
        future_est = "Calculating..."
        if PREDICTOR:
             sample = service_df.sample(min(5, len(service_df))).fillna("Unknown")
             probs = []
             for _, row in sample.iterrows():
                 try:
                     inp = [row['districtName'], row['mandalName'], row['secretariatName'], row['serviceName']]
                     probs.append(PREDICTOR.predict_proba(inp)[1] * 100)
                 except: pass
             if probs:
                 avg_prob = np.mean(probs)
                 future_est = f"{int(avg_prob / 15)} days (Risk: {int(avg_prob)}%)"
        
        # Bottleneck Summary
        bottleneck = "None"
        if time_cols:
            avg_times = service_df[time_cols].mean().sort_values(ascending=False)
            if not avg_times.empty and avg_times.max() > 0:
                bottleneck = avg_times.index[0].replace("TimeTaken_Functionary_", "").replace("TimeTaken_", "").replace("delay_", "")

        msg = f"📊 **Analysis for: {found_service}**\n"
        msg += "━━━━━━━━━━━━━━━━━━━━━━━━\n"
        msg += f"🕰️ **Previous Avg Delay:** {round(avg_hist_delay, 1)} days\n"
        msg += f"🔮 **Future AI Forecast:** {future_est}\n"
        msg += f"⚠️ **Primary Bottleneck:** {bottleneck}\n"
        
        return {
            "answer": msg, 
            "options": [f"Prevention for {found_service}", f"Bottlenecks in {found_service}", "Back to Menu"]
        }

    return {
        "answer": "👋 I am your SLA Assistant.\n\nSelect an option below:",
        "options": ["District Report", "Bottlenecks", "Solutions"]
    }

# --- 🚀 REAL EMAIL SENDING (HTML + ATTACHMENT) ---
@app.post("/send-weekly-report")
async def send_weekly_report(request: EmailRequest):
    try:
        # 1. GENERATE EXCEL IN MEMORY
        buffer = BytesIO()
        with pd.ExcelWriter(buffer, engine='xlsxwriter') as writer:
            if GLOBAL_DF.empty:
                pd.DataFrame({'Status': ['No Data']}).to_excel(writer, sheet_name='Summary')
            else:
                # Summary Sheet
                summary = GLOBAL_DF.groupby('serviceName')['totalDelay'].mean().reset_index()
                summary.to_excel(writer, sheet_name='Executive Summary', index=False)
                
                # Department Sheets
                unique_depts = GLOBAL_DF['serviceName'].unique()
                for dept in unique_depts:
                    dept_df = GLOBAL_DF[GLOBAL_DF['serviceName'] == dept]
                    # Sort by delay
                    if 'totalDelay' in dept_df.columns:
                        dept_df = dept_df.sort_values('totalDelay', ascending=False)
                    
                    # Truncate sheet name to 31 chars
                    safe_name = dept[:30].replace("/", "-").replace(":", "")
                    dept_df.to_excel(writer, sheet_name=safe_name, index=False)
        
        buffer.seek(0)

        # 2. CONSTRUCT EMAIL
        msg = MIMEMultipart()
        msg['From'] = SMTP_EMAIL
        target_email = "nidhidixit975@gmail.com" 
        msg['To'] = target_email
        msg['Subject'] = "🚨 High Severity: Consolidated SLA Risk Report"

        # 3. PROFESSIONAL HTML BODY
        date_str = datetime.now().strftime("%d %b %Y")
        html_body = f"""
        <html>
          <body style="font-family: Arial, sans-serif; color: #333;">
            <div style="max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <h2 style="color: #2c3e50; margin: 0;">📊 Consolidated SLA Risk Report</h2>
                <span style="background-color: #ffebee; color: #c62828; padding: 5px 10px; border-radius: 15px; font-weight: bold; font-size: 12px;">High Severity</span>
              </div>
              <p style="color: #7f8c8d; font-size: 14px; margin-top: 5px;">Date: {date_str} | Scope: All Departments</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">

              <p><strong>Respected Authority,</strong></p>
              <p>Please find attached the <strong>Departmental Risk Assessment Report</strong>. This document analyzes the performance of all departments to identify high-risk zones across the state.</p>

              <div style="background-color: #f0f8ff; border-left: 4px solid #2980b9; padding: 15px; margin: 20px 0;">
                <h4 style="margin: 0 0 10px 0; color: #2980b9;">📉 REPORT INSIGHTS</h4>
                <ul style="margin: 0; padding-left: 20px;">
                  <li style="margin-bottom: 8px;"><strong>Risk Ratio Analysis:</strong> Highlights districts where the percentage of delayed applications exceeds the acceptable threshold.</li>
                  <li style="margin-bottom: 8px;"><strong>Department Breakdown:</strong> Contains separate sheets for granular tracking of every department.</li>
                  <li><strong>Volume Indicators:</strong> Compares Total Volume vs. Critical Alerts to determine processing efficiency.</li>
                </ul>
              </div>

              <p>We request you to review the districts marked with a high <strong>Risk Ratio</strong> and initiate corrective measures to prevent further SLA breaches.</p>
              <p style="margin-top: 30px; font-size: 12px; color: #95a5a6;">Generated by SLA Prescriptive Engine AI</p>
            </div>
          </body>
        </html>
        """
        msg.attach(MIMEText(html_body, 'html'))

        # 4. ATTACH THE EXCEL FILE
        part = MIMEBase('application', 'octet-stream')
        part.set_payload(buffer.read())
        encoders.encode_base64(part)
        part.add_header('Content-Disposition', 'attachment; filename="Departmental_Risk_Report.xlsx"')
        msg.attach(part)

        # 5. SEND
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_EMAIL, SMTP_PASSWORD)
        server.sendmail(SMTP_EMAIL, target_email, msg.as_string())
        server.quit()

        return {"status": "success", "message": f"Report sent to {target_email}"}
    except Exception as e:
        print(f"Email Error: {e}")
        return {"status": "error", "message": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)