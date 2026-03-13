import { motion } from "framer-motion";
import { BarChart3, Clock, Loader2, AlertTriangle, FileSpreadsheet } from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import { Select3D } from "@/components/ui/Select3D";
import DashboardLayout from "@/components/DashboardLayout";
import { useState, useMemo, useEffect, useDeferredValue } from "react";
import SLAGraph from "@/components/SLAgraphs";

// --- CONFIGURATION ---
const KNOWN_ROLES: Record<string, string> = {
  "TEH": "Tahsildar", "TAHSILDAR": "Tahsildar",
  "VRO": "VRO", "RI": "Revenue Inspector",
  "RDO": "RDO", "JC": "Joint Collector",
  "COLLECTOR": "District Collector",
  "MSP": "MSP", "PSDDO": "PSDDO",
  "EKYC": "eKYC Status", "RC": "Revenue Court"
};

const getRoleDisplayName = (key: string) => {
  return KNOWN_ROLES[key.toUpperCase()] || key.toUpperCase(); 
};

const getRoleStyle = (roleCode: string) => {
  const r = roleCode.toUpperCase();
  if (r.includes("JC") || r.includes("COLLECTOR")) return { color: "text-violet-600", bg: "bg-violet-500/10", gradient: "from-violet-600 to-violet-400" };
  if (r.includes("RDO")) return { color: "text-orange-500", bg: "bg-orange-500/10", gradient: "from-orange-500 to-orange-400" };
  if (r.includes("TEH") || r.includes("TAHSILDAR")) return { color: "text-yellow-500", bg: "bg-yellow-500/10", gradient: "from-yellow-500 to-yellow-400" };
  if (r.includes("RI")) return { color: "text-indigo-500", bg: "bg-indigo-500/10", gradient: "from-indigo-500 to-indigo-400" };
  if (r.includes("VRO")) return { color: "text-blue-500", bg: "bg-blue-500/10", gradient: "from-blue-500 to-blue-400" };
  return { color: "text-slate-500", bg: "bg-slate-500/10", gradient: "from-slate-500 to-slate-400" };
};

export default function DelayAnalytics() {
  const [rawData, setRawData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Initializing...");

  // --- FILTERS ---
  const [selectedService, setSelectedService] = useState("All Departments");
  const [selectedDistrict, setSelectedDistrict] = useState("All Districts");
  const [selectedMandal, setSelectedMandal] = useState("All Mandals");
  const [selectedSecretariat, setSelectedSecretariat] = useState("All Secretariats");

  // --- FETCH FULL REAL DATA (Optimized) ---
  useEffect(() => {
    const abortController = new AbortController();

    const fetchData = async () => {
      try {
        setLoadingMessage("Connecting to server...");
        console.log("📡 Fetching data from API...");
        
        const res = await fetch("http://localhost:8000/api/analytics", {
          signal: abortController.signal
        });

        if (!res.ok) throw new Error(`Server Error: ${res.status}`);

        setLoadingMessage("Downloading dataset...");
        console.log("📥 Download started...");
        
        const data = await res.json();
        const validData = Array.isArray(data) ? data : (data.data || []);
        
        console.log(`✅ Data received. Rows: ${validData.length}`);
        setLoadingMessage(`Processing ${validData.length.toLocaleString()} records...`);

        // OPTIMIZATION: Use setTimeout to unblock the main thread so the UI can update
        setTimeout(() => {
          // Object.freeze prevents React from trying to deep-watch this massive array
          setRawData(Object.freeze(validData) as any[]);
          setIsLoading(false);
          console.log("🚀 Data loaded into State!");
        }, 100);

      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.error("❌ Load Error:", err);
        setLoadingMessage("Failed to load data. Is the backend running?");
        // Keep loading true but show error message, or set false to show empty state
        // For debugging, we'll keep it simple:
        alert("Failed to load analytics data. Check console.");
        setIsLoading(false); 
      }
    };

    fetchData();

    return () => abortController.abort();
  }, []);
  
  // --- CASCADING DROPDOWNS ---
  const departments = useMemo(() => {
    if (rawData.length === 0) return ["All Departments"];
    const deptSet = new Set<string>();
    const len = rawData.length;
    for (let i = 0; i < len; i++) {
      const dept = rawData[i]?.serviceName;
      if (dept) deptSet.add(dept);
    }
    return ["All Departments", ...Array.from(deptSet).sort()];
  }, [rawData]);

  const serviceFilteredData = useMemo(() => {
    if (selectedService === "All Departments" || rawData.length === 0) return rawData;
    // Simple filter is fast enough for ~1M rows in modern JS engines
    return rawData.filter(row => row?.serviceName === selectedService);
  }, [rawData, selectedService]);

  const districts = useMemo(() => {
    if (serviceFilteredData.length === 0) return ["All Districts"];
    const districtSet = new Set<string>();
    const len = serviceFilteredData.length;
    for (let i = 0; i < len; i++) {
      const district = serviceFilteredData[i]?.districtName;
      if (district) districtSet.add(String(district));
    }
    return ["All Districts", ...Array.from(districtSet).sort()];
  }, [serviceFilteredData]);

  const districtFilteredData = useMemo(() => {
    if (selectedDistrict === "All Districts" || serviceFilteredData.length === 0) return serviceFilteredData;
    return serviceFilteredData.filter(row => String(row?.districtName) === selectedDistrict);
  }, [serviceFilteredData, selectedDistrict]);

  const mandals = useMemo(() => {
    if (districtFilteredData.length === 0) return ["All Mandals"];
    const mandalSet = new Set<string>();
    const len = districtFilteredData.length;
    for (let i = 0; i < len; i++) {
      const mandal = districtFilteredData[i]?.mandalName;
      if (mandal) mandalSet.add(String(mandal));
    }
    return ["All Mandals", ...Array.from(mandalSet).sort()];
  }, [districtFilteredData]);

  const mandalFilteredData = useMemo(() => {
    if (selectedMandal === "All Mandals" || districtFilteredData.length === 0) return districtFilteredData;
    return districtFilteredData.filter(row => String(row?.mandalName) === selectedMandal);
  }, [districtFilteredData, selectedMandal]);

  const secretariats = useMemo(() => {
    if (mandalFilteredData.length === 0) return ["All Secretariats"];
    const secretariatSet = new Set<string>();
    const len = mandalFilteredData.length;
    for (let i = 0; i < len; i++) {
      const secretariat = mandalFilteredData[i]?.secretariatName;
      if (secretariat) secretariatSet.add(String(secretariat));
    }
    return ["All Secretariats", ...Array.from(secretariatSet).sort()];
  }, [mandalFilteredData]);

  // Use deferred value to prevent blocking UI updates during heavy filtering
  const deferredSecretariat = useDeferredValue(selectedSecretariat);
  const finalFilteredData = useMemo(() => {
    if (deferredSecretariat === "All Secretariats" || mandalFilteredData.length === 0) return mandalFilteredData;
    return mandalFilteredData.filter(row => String(row?.secretariatName) === deferredSecretariat);
  }, [mandalFilteredData, deferredSecretariat]);

  // --- KPI STATS ---
  const stats = useMemo(() => {
    if (finalFilteredData.length === 0) {
      return { total: "0", delayed: "0", onTime: "0", avgDelay: "0" };
    }

    let delayed = 0;
    let totalDelay = 0;
    const len = finalFilteredData.length;
    
    for (let i = 0; i < len; i++) {
      const delay = finalFilteredData[i]?.total_delay || 0;
      if (delay > 0) {
        delayed++;
        totalDelay += delay;
      }
    }

    const total = len;
    const avgDelay = total > 0 ? (totalDelay / total).toFixed(1) : "0";
    
    return { 
      total: total.toLocaleString(), 
      delayed: delayed.toLocaleString(), 
      onTime: (total - delayed).toLocaleString(), 
      avgDelay 
    };
  }, [finalFilteredData]);

  // --- ROLE STATS ---
  const roleStats = useMemo(() => {
    if (finalFilteredData.length === 0) return [];
    
    // Find role keys from a small sample to avoid scanning everything twice
    const roleKeys = new Set<string>();
    const sampleSize = Math.min(finalFilteredData.length, 500); 
    for (let i = 0; i < sampleSize; i++) {
      const row = finalFilteredData[i];
      if (!row) continue;
      for (const key in row) {
        if (key.startsWith("delay_")) roleKeys.add(key);
      }
    }
    
    if (roleKeys.size === 0) return [];

    let grandTotalDelay = 0;
    const roleStatsMap = new Map<string, { count: number; totalDelay: number }>();
    
    roleKeys.forEach(key => {
      roleStatsMap.set(key, { count: 0, totalDelay: 0 });
    });

    const len = finalFilteredData.length;
    for (let i = 0; i < len; i++) {
      const d = finalFilteredData[i];
      if (!d) continue;
      
      const delay = d.total_delay || 0;
      grandTotalDelay += delay;

      roleKeys.forEach(key => {
        const roleDelay = d[key] || 0;
        if (roleDelay > 0) {
          const stats = roleStatsMap.get(key);
          if (stats) {
            stats.count++;
            stats.totalDelay += roleDelay;
          }
        }
      });
    }

    if (grandTotalDelay === 0) return [];

    return Array.from(roleStatsMap.entries())
      .map(([key, stats]) => {
        const code = key.replace("delay_", "");
        return {
          role: getRoleDisplayName(code),
          rawCode: code,
          count: stats.count.toLocaleString(),
          total: stats.totalDelay,
          pct: ((stats.totalDelay / grandTotalDelay) * 100).toFixed(0)
        };
      })
      .filter(d => d.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [finalFilteredData]);

  // --- TOP LOCATIONS ---
  const topLocations = useMemo(() => {
    if (finalFilteredData.length === 0) return [];
    
    const locMap = new Map<string, { count: number; totalDelay: number }>();
    
    const len = finalFilteredData.length;
    // Limit loop for top locations slightly if performance is still bad
    // But since user asked for no limits, we keep it full scan.
    for (let i = 0; i < len; i++) {
      const d = finalFilteredData[i];
      if (!d) continue;
      
      const rowDelay = Number(d.total_delay) || 0;
      if (rowDelay > 0) {
        const key = selectedDistrict === "All Districts" 
          ? (d.districtName || "Unknown") 
          : (d.mandalName || "Unknown");
        const cleanKey = String(key);
        
        const existing = locMap.get(cleanKey);
        if (existing) {
          existing.count++;
          existing.totalDelay += rowDelay;
        } else {
          locMap.set(cleanKey, { count: 1, totalDelay: rowDelay });
        }
      }
    }
    
    return Array.from(locMap.entries())
      .map(([name, data]) => ({ 
        name, 
        count: data.count,
        countStr: data.count.toLocaleString(),
        avgDelay: data.count > 0 ? data.totalDelay / data.count : 0 
      }))
      .filter(l => l.count > 0)
      .sort((a, b) => b.avgDelay - a.avgDelay)
      .slice(0, 5);
  }, [finalFilteredData, selectedDistrict]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-[80vh] flex flex-col items-center justify-center space-y-4">
          <Loader2 className="animate-spin w-12 h-12 text-primary" />
          <div className="text-center">
            <h3 className="text-lg font-semibold text-foreground">{loadingMessage}</h3>
            <p className="text-sm text-muted-foreground">This may take a moment for large datasets.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-warning to-destructive flex items-center justify-center shadow-lg shadow-orange-500/20">
            <BarChart3 className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Delay Analytics</h1>
            <p className="text-muted-foreground">Deep dive into SLA breaches across {selectedService}</p>
          </div>
        </motion.div>

        {/* Filters */}
        <Card3D variant="glass" className="p-3 sm:p-4 bg-secondary/20 w-full max-w-full overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:max-w-[1400px] xl:mx-auto gap-3 sm:gap-4 w-full">
            <div className="w-full min-w-0">
              <Select3D
                label="Department"
                value={selectedService}
                onChange={(e) => {
                  setSelectedService(e.target.value);
                  setSelectedDistrict("All Districts");
                }}
                options={departments.map(d => ({ value: d, label: d }))}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label="District"
                value={selectedDistrict}
                onChange={(e) => {
                  setSelectedDistrict(e.target.value);
                  setSelectedMandal("All Mandals");
                }}
                options={districts.map(d => ({ value: d, label: d }))}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label="Mandal"
                value={selectedMandal}
                onChange={(e) => setSelectedMandal(e.target.value)}
                options={mandals.map(d => ({ value: d, label: d }))}
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D
                label="Secretariat"
                value={selectedSecretariat}
                onChange={(e) => setSelectedSecretariat(e.target.value)}
                options={secretariats.map(d => ({ value: d, label: d }))}
              />
            </div>
          </div>
        </Card3D>

        {/* KPI Cards */}
        <div className="grid sm:grid-cols-4 gap-4">
           <Card3D variant="glass" className="p-4 text-center">
             <p className="text-3xl font-bold">{stats.total}</p>
             <p className="text-sm text-muted-foreground">Total</p>
           </Card3D>
           <Card3D variant="glass" className="p-4 text-center">
             <p className="text-3xl font-bold text-success">{stats.onTime}</p>
             <p className="text-sm text-muted-foreground">On Time</p>
           </Card3D>
           <Card3D variant="glass" className="p-4 text-center">
             <p className="text-3xl font-bold text-destructive">{stats.delayed}</p>
             <p className="text-sm text-muted-foreground">Delayed</p>
           </Card3D>
           <Card3D variant="glass" className="p-4 text-center">
             <p className="text-3xl font-bold text-warning">{stats.avgDelay}</p>
             <p className="text-sm text-muted-foreground">Avg Days</p>
           </Card3D>
        </div>

        {/* Main Graph */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <SLAGraph selectedDistrict={selectedDistrict} data={finalFilteredData} />
        </motion.div>

        {/* Bottom Lists */}
        <div className="grid lg:grid-cols-2 gap-6">
          
          {/* Role Contributors */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
             <Card3D variant="elevated" className="p-6 h-full">
               <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                 <Clock className="w-5 h-5 text-primary" /> Delay Contributors (By Role)
               </h3>
               <div className="space-y-5">
                 {roleStats.map((item) => {
                   const style = getRoleStyle(item.rawCode);
                   return (
                     <div key={item.rawCode} className="group">
                       <div className="flex justify-between mb-2">
                         <div className="flex items-center gap-3">
                           <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${style.bg} ${style.color}`}>
                             <span className="text-xs font-bold">{item.rawCode.substring(0,3)}</span>
                           </div>
                           <div>
                             <div className="font-medium text-sm">{item.role}</div>
                             <div className="text-xs text-muted-foreground">{item.count} files delayed</div>
                           </div>
                         </div>
                         <div className="text-right">
                           <div className="font-bold">{item.pct}%</div>
                           <div className="text-xs text-muted-foreground">share</div>
                         </div>
                       </div>
                       <div className="h-2 bg-secondary rounded-full overflow-hidden">
                         <div className={`h-full rounded-full bg-gradient-to-r ${style.gradient}`} style={{ width: `${item.pct}%` }} />
                       </div>
                     </div>
                   );
                 })}
                 {roleStats.length === 0 && (
                   <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                     <FileSpreadsheet className="w-10 h-10 mb-2 opacity-20" />
                     <p>No role-specific delays found.</p>
                   </div>
                 )}
               </div>
             </Card3D>
          </motion.div>

          {/* Worst Locations */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
             <Card3D variant="elevated" className="p-6 h-full">
               <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                 <AlertTriangle className="w-5 h-5 text-destructive" /> Worst Performing Locations
               </h3>
               <div className="space-y-4">
                 {topLocations.map((loc, i) => (
                   <div key={loc.name} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-destructive/10 text-destructive flex items-center justify-center text-xs font-bold">{i + 1}</div>
                        <span className="font-medium text-sm">{loc.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-destructive font-bold text-sm">{loc.avgDelay.toFixed(1)} days</div>
                        <div className="text-xs text-muted-foreground">avg delay</div>
                      </div>
                   </div>
                 ))}
                 {topLocations.length === 0 && (
                   <div className="text-center py-10 text-muted-foreground">All locations performing well!</div>
                 )}
               </div>
             </Card3D>
          </motion.div>
        </div>

      </div>
    </DashboardLayout>
  );
}