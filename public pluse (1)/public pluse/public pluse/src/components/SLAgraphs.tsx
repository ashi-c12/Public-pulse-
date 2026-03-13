import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { Card3D } from "@/components/ui/Card3D";
import { useTheme } from "@/hooks/useTheme";

// --- COLORS & NAMES ---
const ROLE_COLORS: Record<string, string> = {
  "JC": "#7c3aed",       // Violet
  "JOINT COLLECTOR": "#7c3aed",
  "RDO": "#f97316",      // Orange
  "TAHSILDAR": "#eab308",// Yellow
  "TEH": "#eab308",      
  "RI": "#6366f1",       // Indigo
  "VRO": "#3b82f6",      // Blue
  "MSP": "#10b981",      // Emerald
  "PSDDO": "#ec4899",    // Pink
  "EKYC": "#06b6d4",     // Cyan
  "RC": "#f43f5e",       // Rose
  "COLLECTOR": "#8b5cf6",
};

const DEFAULT_COLORS = ["#ef4444", "#84cc16", "#14b8a6", "#f43f5e", "#8b5cf6"];

interface SLAGraphProps {
  selectedDistrict: string;
  data: any[]; // Data passed from parent
}

export default function SLAGraph({ selectedDistrict, data }: SLAGraphProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // --- PROCESS DATA ---
  const { chartData, activeRoles } = useMemo(() => {
    if (!data || data.length === 0) return { chartData: [], activeRoles: [] };

    // 1. Group by District or Mandal
    const groupByKey = selectedDistrict === "All Districts" ? "districtName" : "mandalName";
    const grouped: Record<string, any> = {};
    const rolesFound = new Set<string>();

    data.forEach((record) => {
      // Handle missing names
      let name = record[groupByKey] || "Unknown";
      name = String(name); // Force string

      if (!grouped[name]) grouped[name] = { name };

      // 2. Scan for 'delay_' columns
      Object.keys(record).forEach((col) => {
        if (col.startsWith("delay_")) {
          const role = col.replace("delay_", "");
          const val = Number(record[col]) || 0;
          
          if (val > 0) {
            if (!grouped[name][role]) grouped[name][role] = 0;
            grouped[name][role] += val;
            rolesFound.add(role);
          }
        }
      });
    });

    // 3. Sort (Worst First) & Take Top 10
    const sorted = Object.values(grouped)
      .map((item: any) => {
        const total = Object.keys(item).reduce((sum, k) => (k !== "name" ? sum + item[k] : sum), 0);
        return { ...item, total };
      })
      .filter((i) => i.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    return { chartData: sorted, activeRoles: Array.from(rolesFound) };
  }, [data, selectedDistrict]);

  // --- RENDER ---
  if (chartData.length === 0) {
    return (
      <Card3D variant="glass" className="p-6 h-[400px] flex items-center justify-center">
        <p className="text-muted-foreground">No delay data available for this selection.</p>
      </Card3D>
    );
  }

  return (
    <Card3D variant="elevated" className="p-6 h-[500px]">
      <h3 className="text-lg font-semibold mb-4">
        Worst Performing {selectedDistrict === "All Districts" ? "Districts" : "Mandals"}
      </h3>
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#374151" : "#e5e7eb"} opacity={0.5} />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: isDark ? "#9ca3af" : "#6b7280", fontSize: 11 }} interval={0} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: isDark ? "#9ca3af" : "#6b7280", fontSize: 11 }} />
            <Tooltip 
              cursor={{ fill: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}
              contentStyle={{ borderRadius: "12px", border: "none", backgroundColor: isDark ? "#1f2937" : "#fff", color: isDark ? "#fff" : "#000" }}
            />
            <Legend wrapperStyle={{ paddingTop: "20px" }} />
            
            {/* DYNAMIC BARS FOR JC, RDO, TEH, etc. */}
            {activeRoles.map((role, i) => (
              <Bar 
                key={role} 
                dataKey={role} 
                name={role === "TEH" ? "Tahsildar" : role} 
                stackId="a" 
                fill={ROLE_COLORS[role] || DEFAULT_COLORS[i % DEFAULT_COLORS.length]} 
                radius={[0,0,0,0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card3D>
  );
}