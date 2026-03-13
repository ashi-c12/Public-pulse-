import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  ChartLine, Shield, Clock, Zap, ArrowRight, 
  CheckCircle2, Building2, Users, FileCheck 
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Card3D } from "@/components/ui/Card3D";
import { ThemeToggle } from "@/components/ThemeToggle";

// --- 1. IMPORT THE LOGO HERE ---
import logoImg from "./logo.png"; 

const features = [
  {
    icon: ChartLine,
    title: "Predictive Analytics",
    description: "AI-powered predictions for SLA compliance and potential delays",
  },
  {
    icon: Shield,
    title: "Risk Assessment",
    description: "Identify high-risk cases before they breach SLA thresholds",
  },
  {
    icon: Clock,
    title: "Real-time Monitoring",
    description: "Track case progress across all departments in real-time",
  },
  {
    icon: Zap,
    title: "Smart Alerts",
    description: "Automated notifications for approaching deadlines",
  },
];

const stats = [
  { label: "Cases Processed", value: "1.2M+", icon: FileCheck },
  { label: "Departments", value: "500+", icon: Building2 },
  { label: "Active Users", value: "15K+", icon: Users },
  { label: "Accuracy Rate", value: "98.5%", icon: CheckCircle2 },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] radial-overlay opacity-30" />
        <motion.div
          className="absolute top-20 right-20 w-64 h-64 rounded-full bg-primary/10 blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-20 left-20 w-96 h-96 rounded-full bg-accent/10 blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 10, repeat: Infinity }}
        />
      </div>

      {/* Navigation */}
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-50 flex items-center justify-between px-4 sm:px-6 lg:px-12 py-3 sm:py-4"
      >
        <Link to="/" className="flex items-center gap-2 sm:gap-3">
          {/* --- LOGO CHANGE START --- */}
          <img 
            src={logoImg}  // Used the imported variable here
            alt="App Logo" 
            className="w-8 sm:w-10 h-8 sm:h-10 object-contain" 
          />
          {/* --- LOGO CHANGE END --- */}
          
          <span className="text-lg sm:text-xl font-bold text-foreground">SLA Predict</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <Link to="/login">
            <Button3D variant="ghost" size="sm">
              Login
            </Button3D>
          </Link>
          <Link to="/signup">
            <Button3D variant="primary" size="sm">
              Sign Up
            </Button3D>
          </Link>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative z-10 px-4 sm:px-6 lg:px-12 pt-8 sm:pt-12 lg:pt-16 pb-12 sm:pb-20 lg:pb-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6"
              >
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">AI-Powered Government Technology</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 sm:mb-6"
              >
                <span className="text-gradient">Public Pulse</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8 max-w-lg"
              >
                Advanced analytics platform for government departments to predict,
                monitor, and prevent service level agreement breaches with AI-driven insights.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-wrap gap-4"
              >
                <Link to="/signup">
                  <Button3D variant="hero" size="lg" glow>
                    Get Started
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button3D>
                </Link>
                <Link to="/login">
                  <Button3D variant="secondary" size="lg">
                    View Demo
                  </Button3D>
                </Link>
              </motion.div>
            </motion.div>

            {/* Right - 3D Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.4 }}
              className="relative"
            >
              {/* Main 3D Card */}
              <Card3D
                variant="glass"
                glow="primary"
                className="p-8 backdrop-blur-2xl"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-3 h-3 rounded-full bg-success" />
                  <div className="w-3 h-3 rounded-full bg-warning" />
                  <div className="w-3 h-3 rounded-full bg-destructive" />
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-success/10 border border-success/20">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-success" />
                      <span className="font-medium text-foreground">On-time Processing</span>
                    </div>
                    <span className="text-success font-bold">92%</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-warning/10 border border-warning/20">
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-warning" />
                      <span className="font-medium text-foreground">At Risk</span>
                    </div>
                    <span className="text-warning font-bold">6%</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-destructive/10 border border-destructive/20">
                    <div className="flex items-center gap-3">
                      <Shield className="w-5 h-5 text-destructive" />
                      <span className="font-medium text-foreground">Delayed</span>
                    </div>
                    <span className="text-destructive font-bold">2%</span>
                  </div>
                </div>

                {/* Floating elements */}
                <motion.div
                  className="absolute -top-6 -right-6 w-20 h-20 rounded-2xl bg-primary/20 backdrop-blur-xl border border-primary/30 flex items-center justify-center"
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <ChartLine className="w-8 h-8 text-primary" />
                </motion.div>

                <motion.div
                  className="absolute -bottom-4 -left-4 w-16 h-16 rounded-2xl bg-accent/20 backdrop-blur-xl border border-accent/30 flex items-center justify-center"
                  animate={{ y: [5, -5, 5] }}
                  transition={{ duration: 5, repeat: Infinity }}
                >
                  <Zap className="w-6 h-6 text-accent" />
                </motion.div>
              </Card3D>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative z-10 px-4 sm:px-6 lg:px-12 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card3D variant="glass" className="p-3 sm:p-6 text-center">
                  <stat.icon className="w-6 sm:w-8 h-6 sm:h-8 mx-auto mb-2 sm:mb-3 text-primary" />
                  <div className="text-2xl sm:text-3xl font-bold text-foreground mb-1">{stat.value}</div>
                  <div className="text-xs sm:text-sm text-muted-foreground">{stat.label}</div>
                </Card3D>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 px-4 sm:px-6 lg:px-12 py-12 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12 sm:mb-16"
          >
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 sm:mb-4">
              Powerful Features
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto px-2">
              Everything you need to manage and predict SLA compliance across your organization
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card3D
                  variant="elevated"
                  glow="accent"
                  className="p-6 h-full"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {feature.description}
                  </p>
                </Card3D>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-4 sm:px-6 lg:px-12 py-12 sm:py-20 lg:py-24">
        <div className="max-w-4xl mx-auto">
          <Card3D variant="glass" glow="primary" className="p-6 sm:p-8 lg:p-12 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 sm:mb-4">
                Ready to Transform Your SLA Management?
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8 max-w-xl mx-auto px-2">
                Join thousands of government departments already using our platform
                to prevent delays and improve citizen satisfaction.
              </p>
              <Link to="/signup">
                <Button3D variant="hero" size="lg" glow>
                  Start Free Trial
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button3D>
              </Link>
            </motion.div>
          </Card3D>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-4 sm:px-6 lg:px-12 py-6 sm:py-8 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* --- LOGO CHANGE IN FOOTER --- */}
            <img 
              src={logoImg}  // Used the imported variable here as well
              alt="App Logo" 
              className="w-8 h-8 object-contain" 
            />
            <span className="font-semibold text-foreground">SLA Predict</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            © 2024 SLA Prediction System. Government Technology Platform.
          </p>
        </div>
      </footer>
    </div>
  );
}