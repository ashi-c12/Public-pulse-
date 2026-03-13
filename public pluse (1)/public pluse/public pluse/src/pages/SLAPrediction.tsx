import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain, Calculator, Clock, AlertTriangle, CheckCircle2, TrendingUp,
  User, Building2, MapPin, BrainCircuit, Siren, ShieldCheck, Sparkles, FileText, Filter
} from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import { Button3D } from "@/components/ui/Button3D";
import { Input3D } from "@/components/ui/Input3D";
import DashboardLayout from "@/components/DashboardLayout";

// --- TYPES ---
interface PredictionResult {
  slaStatus: "on-time" | "at-risk" | "delayed";
  delayProbability: number;
  totalDelayDays: number;
  aiBriefing: string;
}

interface ForecastItem {
  secretariatName: string;
  serviceName: string;
  districtName: string;
  mandalName: string;
  riskLevel: string;
  predictedDelay: number;
  reason: string;
}

// NEW: Interface for Role Data
interface RoleData {
  role: string;
  avg: number;
}

const getRiskColor = (level: string) => {
  const norm = level.toLowerCase();
  if (norm === "critical" || norm === "high") return "text-destructive bg-destructive/10 border-destructive/20";
  if (norm === "medium") return "text-warning bg-warning/10 border-warning/20";
  return "text-success bg-success/10 border-success/20";
};

export default function SLAPrediction() {
  const [activeTab, setActiveTab] = useState<"forecast" | "manual">("forecast");

  // --- SHARED STATES ---
  const [allServices, setAllServices] = useState<{value:string, label:string}[]>([]);

  // --- MANUAL SIMULATOR STATES ---
  const [manualDistricts, setManualDistricts] = useState<{value:string, label:string}[]>([]);
  const [manualMandals, setManualMandals] = useState<{value:string, label:string}[]>([]);
  const [manualSecretariats, setManualSecretariats] = useState<{value:string, label:string}[]>([]);
  
  const [selectedService, setSelectedService] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedMandal, setSelectedMandal] = useState("");
  const [selectedSecretariat, setSelectedSecretariat] = useState("");
  
  // Dynamic Calculator
  const [currentRoles, setCurrentRoles] = useState<RoleData[]>([]); // Array of Objects
  const [roleInputs, setRoleInputs] = useState<Record<string, string>>({});

  // --- FORECAST STATES ---
  const [aiService, setAiService] = useState("");
  const [aiDistrict, setAiDistrict] = useState("");
  const [aiMandal, setAiMandal] = useState("");
  const [aiDistricts, setAiDistricts] = useState<{value:string, label:string}[]>([]);
  const [aiMandals, setAiMandals] = useState<{value:string, label:string}[]>([]);

  const [forecastList, setForecastList] = useState<ForecastItem[]>([]);
  const [isForecastLoading, setIsForecastLoading] = useState(false);
  
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);

  // --- API HELPERS ---
  const fetchDropdownOptions = async (payload: any) => {
    try {
      const res = await fetch('http://localhost:8000/api/get-dropdown-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      return data.options.map((item: string) => ({ value: item, label: item }));
    } catch (e) { return []; }
  };

  // Fetch Roles + Avg Times
  const fetchRoles = async (serviceName: string) => {
    try {
        const res = await fetch(`http://localhost:8000/api/get-roles?service=${encodeURIComponent(serviceName)}`);
        const data = await res.json();
        
        // Normalize Data
        const roles = data.roles.map((r: any) => 
            typeof r === 'string' ? { role: r, avg: 0 } : r
        );

        setCurrentRoles(roles);
        
        // Reset Inputs
        const initial: Record<string, string> = {};
        roles.forEach((r: RoleData) => initial[r.role] = "0");
        setRoleInputs(initial);
    } catch (e) { console.error(e); }
  };

  const fetchForecastBatch = async (payload: any) => {
    setIsForecastLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/forecast-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setForecastList(data.results || []);
    } catch (e) { console.error(e); }
    setIsForecastLoading(false);
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    fetchDropdownOptions({}).then(setAllServices);
    fetchForecastBatch({});
  }, []);

  // --- HANDLERS ---
  const handleManualServiceChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedService(val); setSelectedDistrict(""); setSelectedMandal(""); setSelectedSecretariat("");
    if(val) {
        setManualDistricts(await fetchDropdownOptions({ service: val }));
        fetchRoles(val); // Get roles & averages
    }
  };

  const handleManualDistrictChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedDistrict(val); setSelectedMandal(""); setSelectedSecretariat("");
    if(val) setManualMandals(await fetchDropdownOptions({ service: selectedService, district: val }));
  };

  const handleManualMandalChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedMandal(val); setSelectedSecretariat("");
    if(val) setManualSecretariats(await fetchDropdownOptions({ service: selectedService, district: selectedDistrict, mandal: val }));
  };

  const handleAiServiceChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setAiService(val); setAiDistrict(""); setAiMandal("");
    if(val) setAiDistricts(await fetchDropdownOptions({ service: val }));
    fetchForecastBatch({ service: val });
  };
  
  const handleAiDistrictChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setAiDistrict(val); setAiMandal("");
    if(val) setAiMandals(await fetchDropdownOptions({ service: aiService, district: val }));
    fetchForecastBatch({ service: aiService, district: val });
  };
  
  const handleAiMandalChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setAiMandal(val);
    fetchForecastBatch({ service: aiService, district: aiDistrict, mandal: val });
  };

  const handleManualPredict = async () => {
    setIsCalculating(true);
    try {
        const response = await fetch('http://localhost:8000/api/predict-delay', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                district: selectedDistrict || "Unknown",
                mandal: selectedMandal || "Unknown",
                secretariat: selectedSecretariat || "Unknown",
                service: selectedService || "Unknown",
                manual_inputs: roleInputs
            }),
        });
        const data = await response.json();
        
        let visualStatus: any = "on-time";
        if (data.status === "High Risk") visualStatus = "delayed";
        else if (data.status === "Medium Risk") visualStatus = "at-risk";

        setResult({
            slaStatus: visualStatus,
            delayProbability: data.predicted_delay,
            totalDelayDays: data.predicted_delay > 50 ? 5 : 0, 
            aiBriefing: data.message 
        });
    } catch (error) { console.error(error); }
    setIsCalculating(false);
  };

  const aiStats = useMemo(() => ({
    totalRisks: forecastList.filter(p => p.riskLevel === "High" || p.riskLevel === "Critical").length,
    avgDelay: forecastList.length > 0 ? (forecastList.reduce((acc, curr) => acc + curr.predictedDelay, 0) / forecastList.length).toFixed(1) : "0",
    highRiskArea: forecastList.length > 0 ? forecastList[0].secretariatName : "Scanning..."
  }), [forecastList]);

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl mx-auto px-3 sm:px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 justify-center md:justify-start">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/20 shrink-0"><BrainCircuit className="w-8 h-8 text-white" /></div>
            <div className="text-center md:text-left"><h1 className="text-2xl md:text-3xl font-bold text-foreground">SLA Prediction Engine</h1><p className="text-sm md:text-base text-muted-foreground">AI-driven forecasting and risk assessment</p></div>
          </div>
          <div className="flex bg-secondary/50 p-1 rounded-xl"><button onClick={() => setActiveTab("forecast")} className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === "forecast" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>AI Forecast</button><button onClick={() => setActiveTab("manual")} className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === "manual" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>Manual Simulator</button></div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "forecast" ? (
            <motion.div key="forecast" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <Card3D variant="glass" className="p-4 sm:p-6 w-full max-w-full overflow-hidden">
                <div className="flex items-center gap-2 mb-4"><Filter className="w-5 h-5 text-primary" /><h3 className="font-semibold text-foreground">Filter Predictions</h3></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:max-w-[1200px] xl:mx-auto gap-3 sm:gap-4 w-full">
                    <div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">Department</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={aiService} onChange={handleAiServiceChange}><option value="">All Services</option>{allServices.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                    <div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">District</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={aiDistrict} onChange={handleAiDistrictChange} disabled={!aiService}><option value="">All Districts</option>{aiDistricts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                    <div className="w-full min-w-0 sm:col-span-2 md:col-span-1"><label className="text-xs font-medium text-muted-foreground mb-1 block">Mandal</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={aiMandal} onChange={handleAiMandalChange} disabled={!aiDistrict}><option value="">All Mandals</option>{aiMandals.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                </div>
              </Card3D>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6"><Card3D variant="glass" className="p-6 flex items-center gap-4"><Siren className="w-10 h-10 text-destructive" /><div><p className="text-sm">High Risk Cases</p><h3 className="text-3xl font-bold">{aiStats.totalRisks}</h3></div></Card3D><Card3D variant="glass" className="p-6 flex items-center gap-4"><TrendingUp className="w-10 h-10 text-warning" /><div><p className="text-sm">Avg Delay</p><h3 className="text-3xl font-bold">{aiStats.avgDelay}d</h3></div></Card3D><Card3D variant="glass" className="p-6 flex items-center gap-4"><ShieldCheck className="w-10 h-10 text-primary" /><div><p className="text-sm">Highest Risk Area</p><h3 className="text-xl font-bold truncate max-w-[150px]">{aiStats.highRiskArea}</h3></div></Card3D></div>
              <Card3D variant="elevated" className="overflow-hidden hidden md:block mt-4"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-muted/50 border-b"><tr><th className="p-4">Secretariat</th><th className="p-4">Location</th><th className="p-4">Risk</th><th className="p-4">Delay</th><th className="p-4">Diagnosis</th></tr></thead><tbody>{isForecastLoading ? <tr><td colSpan={5} className="p-8 text-center">Scanning...</td></tr> : forecastList.map((item, i) => (<motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b"><td className="p-4 font-bold">{item.secretariatName}<div className="text-xs text-muted-foreground">{item.serviceName}</div></td><td className="p-4">{item.mandalName}</td><td className="p-4"><span className={`px-2 py-1 rounded text-xs font-bold border ${getRiskColor(item.riskLevel)}`}>{item.riskLevel}</span></td><td className="p-4">+{item.predictedDelay}d</td><td className="p-4 text-muted-foreground">{item.reason}</td></motion.tr>))}</tbody></table></div></Card3D>
            </motion.div>
          ) : (
            <motion.div key="manual" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card3D variant="elevated" className="p-6 h-fit">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Calculator className="w-5 h-5 text-primary"/> Simulation Setup</h2>
                <div className="space-y-4">
                    <div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">Department</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={selectedService} onChange={handleManualServiceChange}><option value="">Select Service...</option>{allServices.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 w-full"><div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">District</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={selectedDistrict} onChange={handleManualDistrictChange} disabled={!selectedService}><option value="">Select District...</option>{manualDistricts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div><div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">Mandal</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={selectedMandal} onChange={handleManualMandalChange} disabled={!selectedDistrict}><option value="">Select Mandal...</option>{manualMandals.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div></div>
                    <div className="w-full min-w-0"><label className="text-xs font-medium text-muted-foreground mb-1 block">Secretariat</label><select className="w-full p-2.5 rounded-md border bg-background text-sm" value={selectedSecretariat} onChange={(e) => setSelectedSecretariat(e.target.value)} disabled={!selectedMandal}><option value="">Select Secretariat...</option>{manualSecretariats.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                    
                    <div className="pt-4 border-t border-border/40">
                        <h3 className="text-sm font-semibold text-foreground/90 mb-3 flex items-center justify-between"><span>Expected Processing Time (Days)</span><span className="text-xs bg-secondary/50 px-2 py-1 rounded">Edit to simulate</span></h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* UPDATED: Displays Name + Avg Time in Label */}
                            {currentRoles.map(item => (
                                <Input3D 
                                  key={item.role} 
                                  label={`${item.role} (Avg: ${item.avg}d)`} 
                                  type="number" 
                                  value={roleInputs[item.role] || "0"} 
                                  onChange={(e) => setRoleInputs(prev => ({ ...prev, [item.role]: e.target.value }))} 
                                  icon={<User className="w-4 h-4"/>} 
                                />
                            ))}
                        </div>
                    </div>
                    <Button3D variant="hero" className="w-full" onClick={handleManualPredict} disabled={isCalculating || !selectedSecretariat}>{isCalculating ? "Simulating..." : "Predict Risk"}</Button3D>
                </div>
              </Card3D>
              <Card3D variant="elevated" className="p-6 h-full">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary"/> Risk Output</h2>
                <AnimatePresence mode="wait">
                {result ? (
                    <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                        <div className="flex gap-4"><div className={`p-4 rounded-xl flex-1 text-center ${getRiskColor(result.slaStatus)}`}><h3 className="font-bold text-xl">{result.slaStatus.toUpperCase()}</h3></div><div className="p-4 rounded-xl bg-secondary/50 flex-1 text-center"><h3 className="font-bold text-2xl">{result.delayProbability}%</h3><p className="text-xs">Confidence</p></div></div>
                        <div className="bg-primary/5 p-4 rounded-xl border border-primary/20"><h4 className="text-xs font-bold text-primary mb-2 flex gap-2"><Sparkles className="w-4 h-4"/> AI Executive Briefing</h4><p className="text-sm whitespace-pre-line leading-relaxed">{result.aiBriefing}</p></div>
                    </motion.div>
                ) : <div className="h-64 flex flex-col items-center justify-center text-muted-foreground"><Brain className="w-10 h-10 mb-4 text-muted-foreground/50"/><p>Select a location to calculate risk.</p></div>}
                </AnimatePresence>
              </Card3D>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}