import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Bot, Sparkles, User, Cpu, ShieldAlert, MapPin, TrendingUp } from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import DashboardLayout from "@/components/DashboardLayout";
import botAvatar from "@/assets/alogo3.png"; 
import { cn } from "@/lib/utils";

// --- 1. UPDATE INTERFACE ---
interface Message {
  id: string;
  role: "user" | "bot";
  text: string;
  type?: "analysis" | "alert" | "normal";
  options?: string[]; // <--- NEW FIELD FOR BUTTONS
}

export default function AIChatPage() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hello! I am your SLA Prescriptive Engine. \n\nSelect **'District Report'** below to start a deep dive analysis.",
      type: "normal"
    }
  ]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (manualText?: string) => {
    const textToSend = manualText || input;
    if (!textToSend.trim()) return;

    // Add User Message
    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", text: textToSend }]);
    setInput("");
    setIsLoading(true);

    try {
      // Connect to Backend
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: textToSend }),
      });

      const data = await res.json();
      
      // --- 2. SAVE OPTIONS FROM BACKEND ---
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "bot", 
        text: data.answer,
        type: "analysis",
        options: data.options // <--- SAVE THE OPTIONS HERE
      }]);

    } catch (e) {
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "bot", 
        text: "⚠️ Backend Offline. Run `python main.py`",
        type: "alert"
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const QuickActions = () => (
    <div className="flex flex-nowrap sm:flex-wrap gap-1.5 sm:gap-2 overflow-x-auto pb-2 scrollbar-hide touch-pan-x [scroll-behavior:smooth] -mx-2 sm:mx-0 px-2 sm:px-0">
      <button 
        onClick={() => handleSend("District Wise Report")} 
        className="flex items-center gap-1.5 sm:gap-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs transition-all min-h-8 sm:min-h-10 whitespace-nowrap shrink-0"
      >
        <MapPin className="w-3 h-3 shrink-0" /> <span>District Report</span>
      </button>

      <button 
        onClick={() => handleSend("How can we prevent delays?")} 
        className="flex items-center gap-1.5 sm:gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs transition-all min-h-8 sm:min-h-10 whitespace-nowrap shrink-0"
      >
        <ShieldAlert className="w-3 h-3 shrink-0" /> <span>Solutions</span>
      </button>
      
      <button 
        onClick={() => handleSend("Identify Bottlenecks")} 
        className="flex items-center gap-1.5 sm:gap-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs transition-all min-h-8 sm:min-h-10 whitespace-nowrap shrink-0"
      >
        <TrendingUp className="w-3 h-3 shrink-0" /> <span>Bottlenecks</span>
      </button>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="min-h-[calc(100dvh-6rem)] flex flex-col gap-2 sm:gap-3 md:gap-5 overflow-x-hidden px-2 sm:px-4 md:px-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 md:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-0.5 shadow-lg shadow-blue-500/20 shrink-0">
            <div className="w-full h-full bg-black/40 backdrop-blur-sm rounded-xl flex items-center justify-center overflow-hidden">
              <img src={botAvatar} alt="AI" className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg md:text-2xl font-bold text-foreground flex items-center gap-1 sm:gap-2 flex-wrap">
              SLA Prescriptive Engine <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 text-indigo-400 animate-pulse shrink-0" />
            </h1>
            <p className="text-[11px] sm:text-xs md:text-sm text-muted-foreground truncate">High-Speed Local Analytics Core</p>
          </div>
        </div>

        {/* Chat Area */}
        <Card3D variant="glass" className="flex-1 flex flex-col overflow-hidden border-blue-500/20">
          <div className="flex-1 overflow-y-auto p-2 sm:p-3 md:p-5 space-y-2 sm:space-y-3 md:space-y-5 scroll-smooth overscroll-y-auto">
            {messages.map((msg) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id} 
                className={`flex gap-2 sm:gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === "bot" ? "bg-blue-600/20 text-blue-400" : "bg-primary/20 text-primary"
                }`}>
                  {msg.role === "bot" ? <Cpu className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" /> : <User className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />}
                </div>

                <div className={cn(
                  "max-w-[calc(100vw-4.5rem)] sm:max-w-[calc(100%-2.5rem)] md:max-w-[80%] p-2.5 sm:p-3 md:p-4 rounded-2xl text-xs sm:text-sm md:text-base leading-relaxed whitespace-pre-wrap break-words overflow-hidden shadow-sm",
                  msg.role === "user" 
                    ? "bg-primary text-primary-foreground rounded-tr-none" 
                    : "bg-secondary/40 border border-blue-500/10 text-foreground rounded-tl-none"
                )}>
                  {msg.role === "bot" && (
                    <div className="text-[10px] sm:text-xs uppercase font-bold text-blue-400 mb-1.5 sm:mb-2 flex items-center gap-1">
                      <Bot className="w-3 h-3" /> Automated Analysis
                    </div>
                  )}
                  {msg.text}

                  {/* --- 3. RENDER BUTTONS (OPTIONS) --- */}
                  {msg.options && msg.options.length > 0 && (
                    <div className="mt-2 sm:mt-3 md:mt-4 flex flex-wrap gap-1.5 sm:gap-2">
                      {msg.options.map((option) => (
                        <button
                          key={option}
                          onClick={() => handleSend(option)}
                          className="px-2.5 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 text-[10px] sm:text-[11px] md:text-xs font-medium bg-blue-600/20 text-blue-400 border border-blue-600/30 rounded-full hover:bg-blue-600 hover:text-white transition-all break-words min-h-7 sm:min-h-8 md:min-h-9 flex items-center justify-center"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            
            {isLoading && (
              <div className="flex gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-blue-600/20 flex items-center justify-center shrink-0">
                  <Cpu className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 text-blue-400 animate-spin-slow" />
                </div>
                <div className="bg-secondary/40 p-2.5 sm:p-3 md:p-4 rounded-2xl rounded-tl-none flex items-center gap-2 text-[11px] sm:text-xs md:text-sm text-muted-foreground">
                   <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-400 rounded-full animate-bounce" />
                   Analyzing...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Area */}
          <div className="p-2 sm:p-3 md:p-4 bg-secondary/20 border-t border-border/50 flex flex-col gap-1.5 sm:gap-2 md:gap-3">
            <QuickActions />
            
            <div className="flex flex-row items-center gap-1.5 sm:gap-2 md:gap-3 relative">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type your question..."
                disabled={isLoading}
                className="w-full bg-background/50 border border-border focus:border-blue-500 rounded-lg sm:rounded-xl px-2.5 sm:px-3 md:px-4 py-2 sm:py-2.5 md:py-3 text-xs sm:text-sm md:text-base outline-none transition-all shadow-inner disabled:opacity-50 min-h-9 sm:min-h-10 md:min-h-11"
              />
              <button 
                onClick={() => handleSend()}
                disabled={isLoading || !input.trim()}
                title="Send message"
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-auto md:px-6 rounded-lg sm:rounded-xl flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
              </button>
            </div>
          </div>
        </Card3D>
      </div>
    </DashboardLayout>
  );
}