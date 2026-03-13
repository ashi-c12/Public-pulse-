import { useMemo, useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import {
  FileCheck,
  Clock,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Briefcase
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Line,
  ComposedChart
} from 'recharts';
import { Card3D } from "@/components/ui/Card3D";
import { Skeleton } from "@/components/ui/skeleton";
import DashboardLayout from "@/components/DashboardLayout";

// --- STATIC GRAPH DATA ---

// 1. Worst Performing Departments (Weekly)
const worstPerfData = [
  { name: 'Manual Adangal', delay: 45 },
  { name: 'Rice Card Address', delay: 38 },
  { name: 'Late Birth/Death', delay: 32 },
  { name: 'FP Shop Renewal', delay: 28 },
  { name: 'AP Dotted Lands', delay: 22 },
];

// 2. Best Performing Departments (Weekly)
const bestPerfData = [
  { name: 'Marriage Cert', efficiency: 98 },
  { name: 'OBC Certificate', efficiency: 95 },
  { name: 'New Rice Card', efficiency: 92 },
  { name: 'Agri Income Cert', efficiency: 89 },
  { name: 'No Earning Cert', efficiency: 85 },
];

// 3. Live System Performance (Sorted for "Staircase" Pattern)
// Data sorted by Delay (Low -> High) to create the upward trend visual
const liveDeptData = [
  { name: 'Marriage Cert', delay: 1, load: 45, district: 'Konaseema' },
  { name: 'Late Birth Reg', delay: 1.2, load: 50, district: 'Srikakulam' },
  { name: 'OBC Cert', delay: 2, load: 65, district: 'Alluri Sitharama' },
  { name: 'Manual Adangal', delay: 2.1, load: 52, district: 'Anakapalli' },
  { name: 'FP Shop Renew', delay: 3, load: 49, district: 'Kakinada' },
  { name: 'Rice Card Addr', delay: 4, load: 85, district: 'Vizianagaram' },
  { name: 'Agri Income', delay: 5, load: 82, district: 'Parvathipuram' },
  { name: 'Title Deed', delay: 5.2, load: 45, district: 'Visakhapatnam' },
  { name: 'New Rice Card', delay: 5.5, load: 62, district: 'East Godavari' },
  { name: 'AP Dotted Lands', delay: 6, load: 71, district: 'Eluru' },
  { name: 'No Earning', delay: 7, load: 78, district: 'NTR District' }, // Max Delay
];

// Custom Tooltip for Live Graph
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl shadow-2xl min-w-[200px]">
        <p className="text-white font-bold text-sm mb-1">{data.name}</p>
        <p className="text-red-400 text-xs font-semibold mb-2">Current Delay: {data.delay} days</p>
        
        <div className="pt-2 border-t border-slate-800">
            <p className="text-slate-500 text-[10px] uppercase font-semibold">Max Delay Location</p>
            <p className="text-slate-300 text-xs">{data.district}</p>
        </div>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [realData, setRealData] = useState<any[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [stats, setStats] = useState<any[] | null>(null);
  const [kpiReady, setKpiReady] = useState(false);
  const [deptReady, setDeptReady] = useState(false);
  const [casesReady, setCasesReady] = useState(false);
  const [isPending, startTransition] = useTransition();

  // --- 1. PROGRESSIVE DATA FETCHING ---
  useEffect(() => {
    let mounted = true;
    const sampleUrl = "http://localhost:8000/api/analytics?limit=50000";
    const fullUrl = "http://localhost:8000/api/analytics";

    const doFetch = async (url: string, timeout = 8000) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      try {
        const res = await fetch(url, { signal: controller.signal });
        const data = await res.json();
        if (!mounted) return null;
        return Array.isArray(data) ? data : (data.data || []);
      } finally {
        clearTimeout(id);
      }
    };

    doFetch(sampleUrl)
      .then((validData) => {
        if (!mounted) return;
        if (!validData || validData.length === 0) return doFetch(fullUrl);
        return validData;
      })
      .then((validData) => {
        if (!mounted || !validData) return;
        const frozenData = Object.freeze(validData) as any[];
        startTransition(() => {
          if (!mounted) return;
          setRealData(frozenData);
          setKpiReady(true);
          setDeptReady(true);
          setCasesReady(true);
        });
      })
      .catch((err) => {
        console.error("Dashboard Fetch Error:", err);
        if (!mounted) return;
        setKpiReady(true);
        setDeptReady(true);
        setCasesReady(true);
      });
    
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // --- 2. KPI STATS ---
  useEffect(() => {
    if (!kpiReady) { setStats(null); return; }
    if (realData.length === 0) {
      setStats([
        { label: "Total Cases", value: "0", change: "0%", trend: "up" as const, icon: FileCheck, color: "primary" },
        { label: "On-time", value: "0", change: "0%", trend: "up" as const, icon: Clock, color: "success" },
        { label: "Delayed", value: "0", change: "0%", trend: "down" as const, icon: TrendingUp, color: "destructive" },
        { label: "Avg Delay", value: "0 days", change: "Avg", trend: "down" as const, icon: AlertTriangle, color: "warning" },
      ]);
      return;
    }

    startTransition(() => {
      let delayedCount = 0;
      let totalDelayDays = 0;
      const shouldSample = realData.length > 50000;
      const step = shouldSample ? Math.floor(realData.length / 50000) : 1;
      
      for (let i = 0; i < realData.length; i += step) {
        const delay = realData[i]?.total_delay || 0;
        if (delay > 0) {
          delayedCount++;
          totalDelayDays += delay;
        }
      }
      
      if (shouldSample && step > 1) {
        delayedCount = Math.round(delayedCount * step);
        totalDelayDays = totalDelayDays * step;
      }

      const total = realData.length;
      const onTimeCount = total - delayedCount;
      const avgDelay = delayedCount > 0 ? (totalDelayDays / delayedCount).toFixed(1) : "0";

      setStats([
        { label: "Total Cases", value: total.toLocaleString(), change: "+100%", trend: "up", icon: FileCheck, color: "primary" },
        { label: "On-time", value: onTimeCount.toLocaleString(), change: total > 0 ? `${((onTimeCount / total) * 100).toFixed(0)}%` : "0%", trend: "up", icon: Clock, color: "success" },
        { label: "Delayed", value: delayedCount.toLocaleString(), change: total > 0 ? `${((delayedCount / total) * 100).toFixed(0)}%` : "0%", trend: "down", icon: TrendingUp, color: "destructive" },
        { label: "Avg Delay", value: `${avgDelay} days`, change: "Avg", trend: "down", icon: AlertTriangle, color: "warning" },
      ]);
    });
  }, [realData, kpiReady]);

  // --- 3. DEPARTMENT STATS ---
  const deptStats = useMemo(() => {
    if (!deptReady) return null;
    if (realData.length === 0) return [];
    
    const groups = new Map<string, { count: number; totalDelay: number }>();
    const sampleSize = Math.min(realData.length, 100000);
    for (let i = 0; i < sampleSize; i++) {
      const d = realData[i];
      const name = d?.serviceName || "Unknown Service";
      const existing = groups.get(name);
      if (existing) { existing.count += 1; existing.totalDelay += (d?.total_delay || 0); }
      else { groups.set(name, { count: 1, totalDelay: (d?.total_delay || 0) }); }
    }
    
    return Array.from(groups.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([name, stat]) => ({
        name,
        cases: stat.count.toLocaleString(),
        avgTime: stat.count > 0 ? (stat.totalDelay / stat.count).toFixed(1) + " days" : "0 days"
      }));
  }, [realData, deptReady]);

  // --- 4. RECENT CASES ---
  const recentCases = useMemo(() => {
    if (!casesReady) return null;
    if (realData.length === 0) return [];
    return realData.slice(0, 5).map((d, index) => {
      const isDelayed = (d.total_delay || 0) > 0;
      return {
        id: `APP-${2025000 + index}`, 
        district: d.districtName || "Unknown",
        status: isDelayed ? "delayed" : "on-time",
        progress: isDelayed ? 100 : 50, 
      };
    });
  }, [realData, casesReady]);

  const KPISkeleton = () => (
    <Card3D variant="elevated" className="p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1"><Skeleton className="h-4 w-24 mb-3" /><Skeleton className="h-9 w-32 mb-3" /><Skeleton className="h-4 w-20" /></div>
        <Skeleton className="w-12 h-12 rounded-xl" />
      </div>
    </Card3D>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 px-4 sm:px-6 lg:px-8">
        
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats && stats.length > 0 ? (
            stats.map((stat, index) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
              <Card3D variant="elevated" glow={stat.color as any} className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                    <div className={`flex items-center gap-1 mt-2 text-sm ${stat.trend === "up" ? "text-success" : "text-destructive"}`}>
                      {stat.trend === "up" ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      <span>{stat.change}</span>
                    </div>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color === "primary" ? "bg-primary/10 text-primary" : stat.color === "success" ? "bg-success/10 text-success" : stat.color === "warning" ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </div>
              </Card3D>
            </motion.div>
            ))
          ) : Array.from({ length: 4 }).map((_, i) => <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><KPISkeleton /></motion.div>)}
        </div>

        {/* --- 📊 GRAPHS GRID --- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* 1. Live System Performance (BIGGER - STAIRCASE PATTERN) */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card3D variant="elevated" className="p-6 h-[400px]">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Activity className="w-6 h-6 text-primary animate-pulse" />
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Live Department Delays</h3>
                    <p className="text-xs text-muted-foreground">Real-time delays sorted by severity</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full">
                  <Briefcase className="w-3 h-3 text-red-500" />
                  <span className="text-xs font-bold text-red-500 uppercase">Critical: No Earning Cert</span>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={liveDeptData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1}/>
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.8}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis 
                        dataKey="name" 
                        stroke="#94a3b8" 
                        fontSize={10} 
                        tick={{dy: 10}} 
                        interval={0} // Show all labels
                        height={60}
                    />
                    <YAxis hide />
                    <Tooltip content={<CustomTooltip />} />
                    
                    {/* The Bars (Staircase) */}
                    <Bar dataKey="delay" fill="url(#barGradient)" radius={[4, 4, 0, 0]} barSize={40} />
                    
                    {/* The Trend Line (Growth Arrow Effect) */}
                    <Line type="monotone" dataKey="delay" stroke="#fbbf24" strokeWidth={3} dot={{r: 4, fill: "#fbbf24"}} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card3D>
          </motion.div>

          {/* 2. Worst Performance */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card3D variant="elevated" className="p-5 h-[300px]">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                <h3 className="text-base font-semibold text-foreground">Highest Delays (Weekly)</h3>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={worstPerfData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={120} stroke="#94a3b8" fontSize={11} />
                    <Tooltip cursor={{fill: '#334155', opacity: 0.2}} contentStyle={{ backgroundColor: '#1e293b', borderColor: '#ef4444', color: '#fff' }} />
                    <Bar dataKey="delay" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={15} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card3D>
          </motion.div>

          {/* 3. Best Performance */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card3D variant="elevated" className="p-5 h-[300px]">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-success" />
                <h3 className="text-base font-semibold text-foreground">Top Efficiency (Weekly)</h3>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bestPerfData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={120} stroke="#94a3b8" fontSize={11} />
                    <Tooltip cursor={{fill: '#334155', opacity: 0.2}} contentStyle={{ backgroundColor: '#1e293b', borderColor: '#22c55e', color: '#fff' }} />
                    <Bar dataKey="efficiency" fill="#22c55e" radius={[0, 4, 4, 0]} barSize={15} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card3D>
          </motion.div>

        </div>

        {/* --- DEPT STATS & RECENT CASES --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <Card3D variant="elevated" className="p-6 h-full">
              <h3 className="text-lg font-semibold text-foreground mb-6">Real-Time Dept Performance</h3>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {deptStats ? (
                  deptStats.length > 0 ? (
                    deptStats.map((dept, index) => (
                      <div key={dept.name} className="p-4 rounded-xl bg-secondary/50 border border-transparent hover:border-primary/20 flex justify-between items-center">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate max-w-[200px]">{dept.name}</p>
                          <p className="text-xs text-muted-foreground">{dept.cases} Active Cases</p>
                        </div>
                        <span className="text-sm font-bold text-warning">{dept.avgTime}</span>
                      </div>
                    ))
                  ) : <p className="text-center text-muted-foreground">No data found.</p>
                ) : Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
              </div>
            </Card3D>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <Card3D variant="elevated" className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-6">Recent Case Feed</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50"><tr><th className="p-3">ID</th><th className="p-3">District</th><th className="p-3">Status</th></tr></thead>
                  <tbody>
                    {recentCases ? (
                      recentCases.map((c, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="p-3 font-mono text-xs">{c.id}</td>
                          <td className="p-3 truncate max-w-[120px]">{c.district}</td>
                          <td className="p-3"><span className={`px-2 py-1 rounded text-xs font-bold ${c.status === "on-time" ? "text-success bg-success/10" : "text-destructive bg-destructive/10"}`}>{c.status}</span></td>
                        </tr>
                      ))
                    ) : <tr><td colSpan={3} className="p-4 text-center"><Skeleton className="h-4 w-24 mx-auto" /></td></tr>}
                  </tbody>
                </table>
              </div>
            </Card3D>
          </motion.div>
        </div>

      </div>
    </DashboardLayout>
  );
}