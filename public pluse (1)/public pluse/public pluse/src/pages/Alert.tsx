import { useState, useMemo, useEffect } from "react";
import { 
  Bell, AlertCircle, AlertTriangle, Info, CheckCircle2, 
  ShieldAlert, Send, Loader2 
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card3D } from "@/components/ui/Card3D";
import { Select3D } from "@/components/ui/Select3D";
import { Button3D } from "@/components/ui/Button3D";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// --- TYPES ---
type SeverityLevel = "critical" | "high" | "medium" | "low";

const severityColors: Record<SeverityLevel, { bg: string; text: string }> = {
  critical: { bg: "bg-destructive", text: "text-destructive-foreground" },
  high: { bg: "bg-warning", text: "text-warning-foreground" },
  medium: { bg: "bg-accent", text: "text-accent-foreground" },
  low: { bg: "bg-success", text: "text-success-foreground" },
};

// --- HELPER TO PARSE "ID - NAME" STRING FROM BACKEND ---
const parseLocation = (val: string) => {
  if (!val) return { id: "N/A", name: "Unknown" };
  const parts = val.split(" - ");
  if (parts.length >= 2) {
    return { id: parts[0], name: parts.slice(1).join(" - ") };
  }
  return { id: "N/A", name: val };
};

export default function Alert() {
  const [rawData, setRawData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [selectedDist, setSelectedDist] = useState("All Districts");
  const [resolvedIds, setResolvedIds] = useState<number[]>([]);
  const [isSending, setIsSending] = useState(false);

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
        toast.error("Failed to load alerts from server.");
      });
  }, []);

  // --- 2. CASCADING DROPDOWNS ---

  // A. Departments (Always shows all available departments)
  const departments = useMemo(() => {
    if (rawData.length === 0) return ["All Departments"];
    const deptSet = new Set<string>();
    rawData.forEach(d => { if(d.serviceName) deptSet.add(d.serviceName) });
    return ["All Departments", ...Array.from(deptSet).sort()];
  }, [rawData]);

  // B. Districts (DEPENDS ON SELECTED DEPARTMENT)
  const districts = useMemo(() => {
    if (rawData.length === 0) return ["All Districts"];
    
    // Step 1: Filter data by the selected Department first
    const deptFilteredData = selectedDept === "All Departments" 
      ? rawData 
      : rawData.filter(d => d.serviceName === selectedDept);

    // Step 2: Get districts ONLY from that specific Department's data
    const distSet = new Set<string>();
    deptFilteredData.forEach(d => {
      if(d.districtName) distSet.add(d.districtName);
    });
    
    return ["All Districts", ...Array.from(distSet).sort()];
  }, [rawData, selectedDept]); // <--- Re-runs whenever selectedDept changes

  // --- 3. FILTER ALERTS ---
  const filteredAlerts = useMemo(() => {
    return rawData
      .filter(record => {
        // Only show records with Delay > 0
        const delay = record.total_delay || 0;
        if (delay <= 0) return false;

        const matchDept = selectedDept === "All Departments" || record.serviceName === selectedDept;
        const matchDist = selectedDist === "All Districts" || record.districtName === selectedDist;
        return matchDept && matchDist;
      })
      .map((record, index) => {
        const delay = record.total_delay || 0;
        return {
          ...record,
          tempId: index,
          severity: (delay > 10 ? "critical" : delay > 5 ? "high" : "medium") as SeverityLevel
        };
      })
      .filter(alert => !resolvedIds.includes(alert.tempId));
  }, [rawData, selectedDept, selectedDist, resolvedIds]);

  const SeverityIcon = ({ severity }: { severity: SeverityLevel }) => {
    const iconMap = { critical: AlertCircle, high: AlertTriangle, medium: Info, low: CheckCircle2 };
    const Icon = iconMap[severity];
    return <Icon className="w-3 h-3 sm:w-4 sm:h-4" />;
  };

  const handleEscalate = async () => {
    setIsSending(true);
    const toastId = toast.loading("Connecting to Secure Server...");

    try {
      const response = await fetch("http://localhost:8000/send-weekly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient_email: "nidhidixit975@gmail.com" }),
      });

      const data = await response.json();

      if (data.status === "success") {
        toast.success("Escalation Successful", {
          description: "Weekly Report (Excel) has been emailed.",
          id: toastId
        });
      } else {
        toast.error("Escalation Failed", { description: data.message, id: toastId });
      }
    } catch (error) {
      console.error(error);
      toast.error("Connection Error", { description: "Is backend running?", id: toastId });
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-[80vh] flex flex-col items-center justify-center space-y-4">
          <Loader2 className="animate-spin w-12 h-12 text-primary" />
          <p className="text-muted-foreground">Loading Alerts...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6 md:space-y-8 px-3 sm:px-4 md:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 sm:gap-3 md:gap-4 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-destructive/10 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-destructive" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold uppercase break-words">High Alert Monitoring</h1>
              <p className="text-xs sm:text-sm text-muted-foreground break-words">
                Detailed tracking of critical SLA breaches
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto md:shrink-0">
            <Button3D 
              variant="hero"
              size="lg"
              onClick={handleEscalate}
              disabled={isSending}
              className={`w-full md:w-auto justify-center shadow-xl text-sm sm:text-base ${isSending ? "opacity-80" : "shadow-red-500/20"}`}
            >
              {isSending ? (
                <> <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 animate-spin shrink-0" /> <span className="whitespace-nowrap">Escalating...</span> </>
              ) : (
                <> <Send className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 shrink-0" /> <span className="whitespace-nowrap">Escalate to Authority</span> </>
              )}
            </Button3D>
          </div>
        </div>

        {/* Filters */}
        <div className="w-full min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 md:gap-4 w-full">
            <div className="w-full min-w-0">
              <Select3D 
                label="Department" 
                value={selectedDept} 
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  setSelectedDist("All Districts"); // <--- AUTO RESET: Prevents mismatch bugs
                }} 
                options={departments.map(d => ({ value: d, label: d }))} 
              />
            </div>
            <div className="w-full min-w-0">
              <Select3D 
                label="District" 
                value={selectedDist} 
                onChange={(e) => setSelectedDist(e.target.value)} 
                options={districts.map(d => ({ value: d, label: d }))} 
              />
            </div>
          </div>
        </div>

        {/* Table Card */}
        <Card3D variant="elevated" className="overflow-hidden">
          <div className="px-3 py-2.5 sm:px-4 sm:py-3 md:px-6 md:py-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-warning shrink-0" />
              <h2 className="text-sm sm:text-base md:text-xl font-bold break-words">SLA Breach Alerts</h2>
            </div>
            <div className="px-2.5 sm:px-3 md:px-4 py-1 rounded-full bg-destructive text-destructive-foreground text-xs sm:text-sm font-bold self-start sm:self-auto whitespace-nowrap shrink-0">
              {filteredAlerts.length} active
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-xs font-semibold text-muted-foreground">
                    <th className="px-4 lg:px-6 py-2.5 lg:py-3 text-left">Severity</th>
                    <th className="px-4 lg:px-6 py-2.5 lg:py-3 text-left min-w-[180px]">Mandal & Alert</th>
                    <th className="px-4 lg:px-6 py-2.5 lg:py-3 text-left min-w-[200px]">Secretariat & Location</th>
                    <th className="px-4 lg:px-6 py-2.5 lg:py-3 text-left">Delay</th>
                    <th className="px-4 lg:px-6 py-2.5 lg:py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.slice(0, 25).map((alert) => {
                    const mandal = parseLocation(alert.mandalName);
                    const sec = parseLocation(alert.secretariatName);
                    const dist = parseLocation(alert.districtName);

                    return (
                      <tr key={alert.tempId} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 lg:px-6 py-3 lg:py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] font-bold uppercase whitespace-nowrap",
                            severityColors[alert.severity as SeverityLevel].bg,
                            severityColors[alert.severity as SeverityLevel].text
                          )}>
                            <SeverityIcon severity={alert.severity as SeverityLevel} />
                            {alert.severity}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 lg:py-4">
                          <p className="font-black text-primary text-xs sm:text-sm uppercase leading-tight break-words">
                            {mandal.name}
                          </p>
                          <p className="text-[10px] text-foreground font-medium mt-1">SLA Breach</p>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-tighter break-words">
                            {alert.serviceName}
                          </p>
                        </td>
                        <td className="px-4 lg:px-6 py-3 lg:py-4">
                          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                            <p className="font-black text-foreground uppercase text-xs break-words">{sec.name}</p>
                            <span className="text-[9px] font-mono bg-accent/10 px-1 sm:px-1.5 py-0.5 rounded text-accent border border-accent/20 whitespace-nowrap shrink-0">
                              ID: {sec.id}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1 break-words">{dist.name} District</p>
                          <p className="text-[9px] font-mono text-primary/80 mt-1 break-words">
                            Mandal ID: <span className="font-bold">{mandal.id}</span>
                          </p>
                        </td>
                        <td className="px-4 lg:px-6 py-3 lg:py-4">
                          <span className="text-base sm:text-lg font-black text-destructive whitespace-nowrap">{alert.total_delay.toFixed(0)}d</span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 lg:py-4 text-right">
                          <Button3D 
                            variant="primary" 
                            size="sm" 
                            className="text-[10px] px-2 sm:px-3 h-7 sm:h-8 bg-destructive hover:bg-destructive/80 whitespace-nowrap"
                            onClick={() => {
                              setResolvedIds(prev => [...prev, alert.tempId]);
                              toast.success("Alert Resolved");
                            }}
                          >
                            Resolve
                          </Button3D>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden p-2.5 sm:p-3 md:p-4 space-y-2.5 sm:space-y-3">
            {filteredAlerts.slice(0, 25).map((alert) => {
               const mandal = parseLocation(alert.mandalName);
               const sec = parseLocation(alert.secretariatName);
               const dist = parseLocation(alert.districtName);

               return (
                <div key={alert.tempId} className="border border-border/50 rounded-xl p-2.5 sm:p-3 bg-muted/10 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={cn(
                      "inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase whitespace-nowrap shrink-0",
                      severityColors[alert.severity as SeverityLevel].bg,
                      severityColors[alert.severity as SeverityLevel].text
                    )}>
                      <SeverityIcon severity={alert.severity as SeverityLevel} />
                      {alert.severity}
                    </span>
                    <span className="text-sm sm:text-base font-black text-destructive whitespace-nowrap shrink-0">
                      {alert.total_delay.toFixed(0)}d
                    </span>
                  </div>

                  <div className="space-y-1 min-w-0">
                    <p className="font-black text-primary text-xs sm:text-sm uppercase leading-tight break-words">
                      {mandal.name}
                    </p>
                    <p className="text-[10px] sm:text-xs text-foreground font-medium">SLA Breach</p>
                    <p className="text-[9px] sm:text-[10px] text-muted-foreground uppercase font-bold tracking-tight break-words">
                      {alert.serviceName}
                    </p>
                  </div>

                  <div className="space-y-1 text-[10px] sm:text-[11px] min-w-0">
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                      <span className="font-black text-foreground uppercase text-[10px] sm:text-[11px] break-words">
                        {sec.name}
                      </span>
                      <span className="text-[9px] font-mono bg-accent/10 px-1 sm:px-1.5 py-0.5 rounded text-accent border border-accent/20 whitespace-nowrap shrink-0">
                        ID: {sec.id}
                      </span>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground break-words">
                      {dist.name} District
                    </p>
                    <p className="text-[9px] sm:text-[10px] font-mono text-primary/80 break-words">
                      Mandal ID: <span className="font-bold">{mandal.id}</span>
                    </p>
                  </div>

                  <div className="pt-1.5 sm:pt-2 flex justify-end">
                    <Button3D 
                      variant="primary" 
                      size="sm" 
                      className="text-[10px] px-2 sm:px-3 h-7 sm:h-8 bg-destructive hover:bg-destructive/80 whitespace-nowrap"
                      onClick={() => {
                        setResolvedIds(prev => [...prev, alert.tempId]);
                        toast.success("Alert Resolved");
                      }}
                    >
                      Resolve
                    </Button3D>
                  </div>
                </div>
               );
            })}
          </div>
        </Card3D>
      </div>
    </DashboardLayout>
  );
}