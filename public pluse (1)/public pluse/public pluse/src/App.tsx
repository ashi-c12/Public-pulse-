import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/hooks/useTheme";
import { AuthProvider } from "@/contexts/AuthContext";
import { DataProvider } from "@/contexts/DataContext";

// Existing Pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import SLAPrediction from "./pages/SLAPrediction";

// Updated Imports
import RealTimeAnalysis from "./pages/RealTimeAnalysis"; 
import DelayAnalytics from "./pages/DelayAnalytics";
import Alert from "./pages/Alert";
import AIAnalysisReport from "./pages/AIAnalysisReport"; 
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import AIChatPage from "./pages/AIChatPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<SignUp />} />
                
                {/* --- DASHBOARD ROUTES --- */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/dashboard/prediction" element={<SLAPrediction />} />
                <Route path="/dashboard/analysis" element={<RealTimeAnalysis />} />
                <Route path="/dashboard/analytics" element={<DelayAnalytics />} />
                <Route path="/dashboard/alert" element={<Alert />} />
                
                {/* --- CHAT & AGENT ROUTES --- */}
                <Route path="/dashboard/chat" element={<AIChatPage />} />
                <Route path="/dashboard/agent" element={<Navigate to="/dashboard/chat" replace />} />
                
                {/* --- REPORTS ROUTE (FIXED 404 MAPPING) --- */}
                {/* We map both paths to be safe, so the Sidebar link doesn't break */}
                <Route path="/dashboard/reports" element={<AIAnalysisReport />} />
                <Route path="/dashboard/AIAnalysisReport" element={<AIAnalysisReport />} />
                
                <Route path="/dashboard/settings" element={<Settings />} />
                
                {/* 404 Fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;