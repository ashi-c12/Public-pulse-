import { useState, useMemo, useEffect } from "react";
import { 
  FileText, Download, Printer, 
  BarChart3, BrainCircuit, AlertTriangle, CheckCircle2, 
  FileSpreadsheet, Activity, FileSearch, User as UserIcon, Loader2
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer 
} from "recharts";
import DashboardLayout from "@/components/DashboardLayout";
import { Card3D } from "@/components/ui/Card3D";
import { Button3D } from "@/components/ui/Button3D";
// REMOVED STATIC IMPORT: import { slaData, ... } from "@/data/slaData";
import { generateDailyPDF, generateDailyExcel } from "@/lib/reportGenerator";
import { toast } from "sonner";

export default function Reports() {
  const [filter, setFilter] = useState("All");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  
  // --- NEW: LIVE DATA STATE ---
  const [rawData, setRawData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // --- 1. FETCH DATA FROM BACKEND ---
  useEffect(() => {
    fetch("http://localhost:8000/api/analytics")
      .then((res) => res.json())
      .then((data) => {
        const rows = Array.isArray(data) ? data : (data.data || []);
        // Freeze large data for performance
        setRawData(Object.freeze(rows) as any[]);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Fetch Error:", err);
        setIsLoading(false);
        toast.error("Failed to load report data.");
      });
  }, []);

  // --- 2. DATA PROCESSING (Live Data) ---
  const dataStats = useMemo(() => {
    if (rawData.length === 0) return { total: 0, delayed: 0, onTime: 0, districts: 0, roleDelays: { vro: 0, ri: 0, teh: 0 } };

    let delayedCount = 0;
    const districtSet = new Set();
    // Simple role counters for 'delayed' files
    let vroDelay = 0, riDelay = 0, tehDelay = 0;

    rawData.forEach(d => {
      const isDelayed = (d.total_delay || 0) > 0;
      if (isDelayed) {
        delayedCount++;
        // Check specific role columns (adjust column names based on your exact API response if needed)
        if ((d.delay_VRO || 0) > 0) vroDelay++;
        if ((d.delay_RI || 0) > 0) riDelay++;
        if ((d.delay_TEH || d.delay_TAHSILDAR || 0) > 0) tehDelay++;
      }
      if (d.districtName) districtSet.add(d.districtName);
    });

    const total = rawData.length;
    
    // Calculate percentages for roles
    const calcPct = (count: number) => total > 0 ? ((count / total) * 100).toFixed(0) : "0";

    return { 
      total, 
      delayed: delayedCount, 
      onTime: total - delayedCount, 
      districts: districtSet.size, 
      roleDelays: { 
        vro: calcPct(vroDelay), 
        ri: calcPct(riDelay), 
        teh: calcPct(tehDelay) 
      } 
    };
  }, [rawData]);
  
  // --- 3. AI INSIGHTS (Live Data) ---
  const aiInsights = useMemo(() => {
    if (dataStats.total === 0) return [];

    const delayRate = ((dataStats.delayed / dataStats.total) * 100).toFixed(1);
    
    // Find highest delay department
    const deptDelays: Record<string, number> = {};
    rawData.forEach(d => {
      if ((d.total_delay || 0) > 0 && d.serviceName) {
        deptDelays[d.serviceName] = (deptDelays[d.serviceName] || 0) + 1;
      }
    });
    
    const highestDelayDept = Object.entries(deptDelays).sort((a, b) => b[1] - a[1])[0]?.[0] || "None";
    const roleEfficiency = `VRO Delay: ${dataStats.roleDelays.vro}%, RI Delay: ${dataStats.roleDelays.ri}%`;
    
    return [
      { 
        type: "critical", 
        text: `Highest Delay Dept: ${highestDelayDept}. ${dataStats.delayed} potential breaches identified.`, 
        icon: AlertTriangle, 
        color: "text-destructive" 
      },
      { 
        type: "trend", 
        text: `Role Bottlenecks - ${roleEfficiency}`, 
        icon: CheckCircle2, 
        color: "text-success" 
      },
      { 
        type: "summary", 
        text: `System-wide delay probability stands at ${delayRate}% based on AI analysis.`, 
        icon: BrainCircuit, 
        color: "text-primary" 
      }
    ];
  }, [dataStats, rawData]);

  // --- 4. CHART DATA (Live Data - All 11 Depts) ---
  const chartData = useMemo(() => {
    const groups: Record<string, { name: string, onTime: number, delayed: number }> = {};
    
    rawData.forEach(d => {
      const name = d.serviceName || "Unknown";
      if (!groups[name]) groups[name] = { name: name, onTime: 0, delayed: 0 };
      
      if ((d.total_delay || 0) > 0) groups[name].delayed++;
      else groups[name].onTime++;
    });

    // Sort by total volume
    return Object.values(groups).sort((a, b) => (b.onTime + b.delayed) - (a.onTime + a.delayed));
  }, [rawData]);

  // --- 5. REPORTS LIST ---
  const reportsList = useMemo(() => [
    {
      id: "ai-summary",
      name: "Daily AI Intelligence Summary",
      desc: "Executive summary of automated risks and system trends.",
      type: "AI",
      icon: BrainCircuit,
      color: "text-purple-500 bg-purple-500/10"
    },
    {
      id: "dept-delays",
      name: "Department-wise Delay Report",
      desc: "Granular breakdown of delays across all service categories.",
      type: "Performance",
      icon: Activity,
      color: "text-blue-500 bg-blue-500/10"
    },
    {
      id: "pred-delays",
      name: "Predicted Future Delays Report",
      desc: "AI-based forecasting for upcoming application batches.",
      type: "Analytics",
      icon: FileSearch,
      color: "text-cyan-500 bg-cyan-500/10"
    },
    {
      id: "sla-breach",
      name: "Critical SLA Breach Summary",
      desc: "List of all current files exceeding the assigned SLA threshold.",
      type: "Alerts",
      icon: AlertTriangle,
      color: "text-destructive bg-destructive/10"
    },
    {
      id: "role-wise",
      name: "Role-wise Processing Efficiency",
      desc: `VRO, RI, and Tahsildar performance analysis.`,
      type: "Performance",
      icon: UserIcon, 
      color: "text-orange-500 bg-orange-500/10"
    }
  ], [dataStats]);

  const handleDownload = async (id: string, type: 'pdf' | 'excel') => {
    setLoadingId(`${id}-${type}`);
    await new Promise(resolve => setTimeout(resolve, 800));

    try {
        if (type === 'pdf') {
            generateDailyPDF();
        } else {
            generateDailyExcel();
        }
    } catch (error) {
        console.error("Export failed:", error);
        alert("Failed to generate report.");
    } finally {
        setLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-[80vh] flex flex-col items-center justify-center space-y-4">
          <Loader2 className="animate-spin w-12 h-12 text-primary" />
          <p className="text-muted-foreground">Loading Reports Analytics...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6 md:space-y-8 px-3 sm:px-4 md:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 md:gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground flex items-center gap-2 sm:gap-3 flex-wrap">
              <FileText className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-primary shrink-0" /> 
              <span className="break-words">Reports & Exports</span>
            </h1>
            <p className="text-muted-foreground text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl mt-1 sm:mt-2">Download detailed analytics and AI-generated summaries.</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3 shrink-0">
            <Button3D variant="outline" size="sm" className="min-h-9 sm:min-h-10 px-3 sm:px-4 text-xs sm:text-sm" onClick={() => window.print()}>
              <Printer className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" /> 
              <span className="hidden xs:inline">Print Page</span>
              <span className="xs:hidden">Print</span>
            </Button3D>
            <Button3D variant="hero" size="sm" className="min-h-9 sm:min-h-10 px-3 sm:px-4 text-xs sm:text-sm" onClick={() => window.location.reload()}>
              <BrainCircuit className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" /> 
              <span className="hidden xs:inline">Sync Data</span>
              <span className="xs:hidden">Sync</span>
            </Button3D>
          </div>
        </div>

        {/* Top Insights & Weekly Chart */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
          <Card3D variant="elevated" className="p-4 sm:p-5 md:p-6 h-full">
            <h2 className="text-base sm:text-lg md:text-xl font-bold mb-3 sm:mb-4 md:mb-6 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" /> 
              <span className="break-words">Morning AI Brief</span>
            </h2>
            <div className="space-y-2 sm:space-y-3 md:space-y-4">
              {aiInsights.map((insight, idx) => (
                <div key={idx} className="p-2 sm:p-3 md:p-4 rounded-xl bg-secondary/30 flex gap-2 sm:gap-3 border border-border/20">
                  <insight.icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${insight.color}`} />
                  <p className="text-xs sm:text-sm md:text-base leading-snug break-words">{insight.text}</p>
                </div>
              ))}
            </div>
          </Card3D>

          <Card3D variant="glass" className="md:col-span-1 lg:col-span-2 p-4 sm:p-5 md:p-6 h-full">
            <h2 className="text-base sm:text-lg md:text-xl font-bold mb-3 sm:mb-4 md:mb-6 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" /> 
              <span className="break-words">Weekly Performance</span>
            </h2>
            <div className="h-[300px] sm:h-[360px] md:h-[400px] lg:h-[450px] xl:h-[500px] w-full overflow-y-auto">
              <ResponsiveContainer width="100%" height="100%" minHeight={300}>
                {/* layout="vertical" makes it a horizontal bar chart which is better for many departments */}
                <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, bottom: 5, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={150}
                    tick={{ fontSize: 10 }}
                    axisLine={false}
                    className="text-xs"
                    interval={0} // Force show all labels
                  />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', fontSize: '12px' }} />
                  <Bar dataKey="onTime" name="On Time" stackId="a" fill="#22c55e" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="delayed" name="Delayed" stackId="a" fill="#ef4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card3D>
        </div>
        

        {/* --- FILE DOWNLOADS SECTION --- */}
        <div className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold break-words">Download Center</h2>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              {["All", "Performance", "Analytics", "Alerts", "AI"].map(f => (
                <button 
                  key={f} 
                  onClick={() => setFilter(f)} 
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all min-h-9 sm:min-h-10 whitespace-nowrap ${
                    filter === f ? "bg-primary text-white" : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {reportsList.filter(r => filter === "All" || r.type === filter).map((report) => (
              <Card3D key={report.id} variant="elevated" className="p-4 sm:p-5 hover:bg-secondary/20 transition-all border border-border/50">
                <div className="flex flex-col gap-3 sm:gap-4 md:gap-6">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <div className={`size-10 sm:size-12 md:size-14 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${report.color}`}>
                      <report.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground text-sm sm:text-base md:text-lg lg:text-xl leading-tight break-words mb-1">{report.name}</h3>
                      <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-snug break-words">{report.desc}</p>
                    </div>
                  </div>
                  
                  {/* FUNCTIONAL BUTTONS */}
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    
                    {/* Excel Button */}
                    <Button3D 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDownload(report.id, 'excel')}
                        disabled={loadingId === `${report.id}-excel`}
                        className="hover:text-green-500 min-h-9 sm:min-h-10 px-2 sm:px-3 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      {loadingId === `${report.id}-excel` ? (
                          <span className="animate-pulse text-xs sm:text-sm">Generating...</span>
                      ) : (
                          <> <FileSpreadsheet className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" /> <span className="hidden xs:inline">Excel</span><span className="xs:hidden">Excel</span> </>
                      )}
                    </Button3D>

                    {/* PDF Button */}
                    <Button3D 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDownload(report.id, 'pdf')}
                        disabled={loadingId === `${report.id}-pdf`}
                        className="hover:text-red-500 min-h-9 sm:min-h-10 px-2 sm:px-3 text-xs sm:text-sm flex-1 sm:flex-initial"
                    >
                      {loadingId === `${report.id}-pdf` ? (
                          <span className="animate-pulse text-xs sm:text-sm">Generating...</span>
                      ) : (
                          <> <Printer className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" /> <span className="hidden xs:inline">PDF</span><span className="xs:hidden">PDF</span> </>
                      )}
                    </Button3D>
                    
                    {/* Primary Quick Download (Default to PDF) */}
                    <Button3D 
                        variant="hero" 
                        size="sm" 
                        className="p-2 h-9 w-9 sm:h-10 sm:w-10 shrink-0"
                        onClick={() => handleDownload(report.id, 'pdf')}
                    >
                      <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                    </Button3D>

                  </div>
                </div>
              </Card3D>
            ))}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}