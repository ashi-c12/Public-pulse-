import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Define the shape of the data we expect from Python
interface DashboardData {
  kpi: {
    total: number;
    delayed: number;
    onTime: number;       // ✅ Kept this one
    onTimeRate: number;
    // onTime: number;    // ❌ REMOVED THIS DUPLICATE LINE
  };
  charts: Record<string, number>;
  isLoaded: boolean;
}

// Create the Context
const DataContext = createContext<DashboardData | null>(null);

// Create the Provider Component
export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<DashboardData>({
    kpi: { total: 0, delayed: 0, onTime: 0, onTimeRate: 0 },
    charts: {},
    isLoaded: false
  });

  // Function to fetch data from Python Backend
  const refreshData = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/stats");
      // Check if backend is actually online
      if (!res.ok) throw new Error("Backend offline");
      
      const json = await res.json();
      
      // Update state with real data
      if (json.kpi) {
        setData({ ...json, isLoaded: true });
      }
    } catch (e) {
      console.error("⚠️ Failed to fetch real-time stats. Is backend running?", e);
    }
  };

  // Fetch immediately when app starts
  useEffect(() => {
    refreshData();
    
    // Optional: Refresh every 30 seconds automatically
    const interval = setInterval(refreshData, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <DataContext.Provider value={data}>
      {children}
    </DataContext.Provider>
  );
};

// Hook to use this data in any page
export const useRealTimeData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useRealTimeData must be used within a DataProvider");
  return context;
};