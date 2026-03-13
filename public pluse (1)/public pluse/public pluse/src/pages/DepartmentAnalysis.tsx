import { motion, AnimatePresence } from "framer-motion";
import { FileSearch, Search, CheckCircle2, AlertTriangle, Server, Activity, Sparkles } from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import { Input3D } from "@/components/ui/Input3D";
import { Select3D } from "@/components/ui/Select3D";
import DashboardLayout from "@/components/DashboardLayout";
import { useState, useMemo, useEffect } from "react";

// --- 1. INTERFACE MATCHING YOUR BACKEND PAYLOAD ---
interface LiveCase {
  id: string;
  service: string;
  district: string;
  mandal: string;
  secretariat: string;
  stage: string;
  status: "delayed" | "on-time" | "at-risk";
  totalDelay: number;
  aiBriefing: string; // <--- Matches backend field
  breakdown: {
    VRO: string;
    RI: string;
    TEH: string;
  };
  colors: {
    VRO: string;
    RI: string;
    TEH: string;
  };
}

export default function RealTimeAnalysis() {
  const [allCases, setAllCases] = useState<LiveCase[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedDepartment, setSelectedDepartment] = useState("All");

  // --- 2. WEBSOCKET CONNECTION ---
  useEffect(() => {
    // Ensure port matches uvicorn (8000)
    const ws = new WebSocket("ws://localhost:8000/ws/real-time-tracking");

    ws.onopen = () => {
      console.log("🟢 Connected to Real-time Tracking Stream");
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const newCase: LiveCase = JSON.parse(event.data);
        
        setAllCases((prev) => {
          // Prevent duplicates by ID
          const filtered = prev.filter(c => c.id !== newCase.id);
          // Keep list manageable (Top 50)
          return [newCase, ...filtered].slice(0, 50);
        });
      } catch (err) {
        console.error("Error parsing live data:", err);
      }
    };

    ws.onclose = () => setIsConnected(false);

    return () => {
      ws.close();
    };
  }, []);

  // --- 3. DYNAMIC DROPDOWNS (Synced with Live Data) ---
  const districts = useMemo(() => {
    const unique = new Set(allCases.map(c => c.district).filter(Boolean));
    return ["All", ...Array.from(unique).sort()];
  }, [allCases]);

  const departments = useMemo(() => {
    const unique = new Set(allCases.map(c => c.service).filter(Boolean));
    return ["All", ...Array.from(unique).sort()];
  }, [allCases]);

  const statuses = ["All", "On-Time", "Delayed"];

  // --- 4. FILTER LOGIC ---
  const filteredCases = useMemo(() => {
    return allCases.filter((c) => {
      const matchesSearch = 
        c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.mandal.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesDistrict = selectedDistrict === "All" || c.district === selectedDistrict;
      const matchesDepartment = selectedDepartment === "All" || c.service === selectedDepartment;
      const matchesStatus = selectedStatus === "All" || 
        (selectedStatus === "On-Time" && c.status === "on-time") ||
        (selectedStatus === "Delayed" && (c.status === "delayed" || c.status === "at-risk"));
      
      return matchesSearch && matchesDistrict && matchesStatus && matchesDepartment;
    });
  }, [allCases, searchQuery, selectedDistrict, selectedStatus, selectedDepartment]);

  // --- 5. STATS ---
  const stats = useMemo(() => {
    const total = filteredCases.length;
    const onTime = filteredCases.filter(c => c.status === 'on-time').length;
    const delayed = filteredCases.filter(c => c.status === 'delayed' || c.status === 'at-risk').length;
    return { total, onTime, delayed };
  }, [filteredCases]);

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center relative">
              <Activity className="w-6 h-6 text-accent-foreground animate-pulse" />
              {isConnected && <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background animate-ping" />}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">Real time tracking</h1>
              <p className="text-sm text-muted-foreground">{isConnected ? "Live AI Monitoring Active" : "Connecting to stream..."}</p>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card3D variant="glass" className="p-4 flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><FileSearch className="text-primary w-5 h-5" /></div>
             <div><p className="text-xl font-bold">{stats.total}</p><p className="text-xs text-muted-foreground">Streamed Cases</p></div>
          </Card3D>
          <Card3D variant="glass" className="p-4 flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center"><CheckCircle2 className="text-success w-5 h-5" /></div>
             <div><p className="text-xl font-bold">{stats.onTime}</p><p className="text-xs text-muted-foreground">On-Time</p></div>
          </Card3D>
          <Card3D variant="glass" className="p-4 flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center"><AlertTriangle className="text-destructive w-5 h-5" /></div>
             <div><p className="text-xl font-bold">{stats.delayed}</p><p className="text-xs text-muted-foreground">Delayed</p></div>
          </Card3D>
        </div>

        {/* Filters */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-secondary/20 rounded-lg border border-border/40">
           <Input3D placeholder="Search..." icon={<Search className="w-5 h-5"/>} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
           <Select3D value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)} options={departments.map(d => ({ value: d, label: d }))} label="" />
           <Select3D value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} options={districts.map(d => ({ value: d, label: d }))} label="" />
           <Select3D value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} options={statuses.map(s => ({ value: s, label: s }))} label="" />
        </motion.div>

        {/* Live Cards Grid */}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredCases.map((caseItem) => (
              <motion.div key={caseItem.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                <Card3D variant="elevated" glow={caseItem.status === "on-time" ? "success" : "warning"} className="p-6 h-full flex flex-col">
                  
                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="overflow-hidden">
                      <p className="font-mono text-[10px] text-muted-foreground mb-1">{caseItem.id}</p>
                      <h3 className="font-bold text-foreground text-sm uppercase truncate pr-2">{caseItem.service}</h3>
                    </div>
                    <span className={`shrink-0 px-2 py-1 rounded text-[10px] font-bold uppercase border ${caseItem.status === "on-time" ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"}`}>
                      {caseItem.status}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                    <div className="flex justify-between"><span>District</span><span className="text-foreground font-medium truncate max-w-[120px]">{caseItem.district}</span></div>
                    <div className="flex justify-between"><span>Mandal</span><span className="text-foreground font-medium truncate max-w-[120px]">{caseItem.mandal}</span></div>
                    <div className="flex justify-between pt-2 border-t border-border/40"><span>Stage</span><span className="text-primary font-bold">{caseItem.stage}</span></div>
                  </div>

                  {/* 🤖 AI BRIEFING BOX - Renders the backend message */}
                  {caseItem.aiBriefing && (
                    <div className={`mb-4 p-3 rounded-lg border text-[11px] flex gap-2 items-start ${
                      caseItem.status === 'delayed' ? 'bg-destructive/5 border-destructive/20 text-destructive' : 'bg-primary/5 border-primary/20 text-foreground'
                    }`}>
                      <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="font-medium leading-snug">{caseItem.aiBriefing}</p>
                    </div>
                  )}

                  {/* Counters */}
                  <div className="mt-auto pt-3 bg-secondary/30 rounded-lg p-3 border border-border/30">
                    <div className="flex justify-between items-center text-center">
                      
                      {/* VRO */}
                      <div>
                        <p className={`text-base font-black ${caseItem.colors.VRO}`}>{caseItem.breakdown.VRO}</p>
                        <p className="text-[9px] font-bold text-muted-foreground">VRO</p>
                      </div>
                      
                      <div className="text-muted-foreground/30">→</div>
                      
                      {/* RI */}
                      <div>
                        <p className={`text-base font-black ${caseItem.colors.RI}`}>{caseItem.breakdown.RI}</p>
                        <p className="text-[9px] font-bold text-muted-foreground">RI</p>
                      </div>
                      
                      <div className="text-muted-foreground/30">→</div>
                      
                      {/* TEH */}
                      <div>
                        <p className={`text-base font-black ${caseItem.colors.TEH}`}>{caseItem.breakdown.TEH}</p>
                        <p className="text-[9px] font-bold text-muted-foreground">TEH</p>
                      </div>

                    </div>
                  </div>

                </Card3D>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Empty State */}
          {filteredCases.length === 0 && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border/40 rounded-xl bg-secondary/10">
              {isConnected ? (
                <>
                  <Server className="w-10 h-10 mb-3 opacity-50" />
                  <p className="text-lg font-medium">Waiting for live data...</p>
                  <p className="text-sm">Scanning files in `live_data_source`...</p>
                </>
              ) : (
                <>
                  <Activity className="w-10 h-10 mb-3 opacity-50 animate-pulse" />
                  <p>Connecting to server...</p>
                </>
              )}
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}