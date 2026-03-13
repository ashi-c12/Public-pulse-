import { motion } from "framer-motion";
import { Settings as SettingsIcon, User, Bell, Shield, Palette, Database, Save } from "lucide-react";
import { Card3D } from "@/components/ui/Card3D";
import { Button3D } from "@/components/ui/Button3D";
import { Input3D } from "@/components/ui/Input3D";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { useState } from "react";
import { toast } from "sonner";

export default function Settings() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    slaAlerts: true,
    weeklyReport: true,
  });

  const handleSave = () => {
    toast.success("Settings saved successfully!");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4"
        >
          <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-2xl bg-gradient-to-br from-muted to-secondary flex items-center justify-center">
            <SettingsIcon className="w-6 sm:w-7 h-6 sm:h-7 text-foreground" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Manage your account preferences</p>
          </div>
        </motion.div>

        {/* Profile Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card3D variant="elevated" className="p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <User className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Profile Information</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <Input3D
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
              <Input3D
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
              />
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Role: <span className="font-medium text-foreground">{user?.role || "User"}</span>
              </p>
            </div>
          </Card3D>
        </motion.div>

        {/* Notification Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card3D variant="elevated" className="p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <Bell className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Notifications</h3>
            </div>
            <div className="space-y-3 sm:space-y-4">
              {[
                { key: "email", label: "Email Notifications", description: "Receive updates via email" },
                { key: "push", label: "Push Notifications", description: "Browser push notifications" },
                { key: "slaAlerts", label: "SLA Alerts", description: "Immediate alerts for SLA breaches" },
                { key: "weeklyReport", label: "Weekly Report", description: "Summary report every week" },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <motion.button
                    onClick={() => setNotifications((prev) => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))}
                    className={`w-12 h-6 rounded-full relative transition-colors ${
                      notifications[item.key as keyof typeof notifications] ? "bg-primary" : "bg-muted"
                    }`}
                    whileTap={{ scale: 0.95 }}
                  >
                    <motion.div
                      className="w-5 h-5 rounded-full bg-primary-foreground absolute top-0.5"
                      animate={{
                        left: notifications[item.key as keyof typeof notifications] ? "calc(100% - 22px)" : "2px",
                      }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </motion.button>
                </div>
              ))}
            </div>
          </Card3D>
        </motion.div>

        {/* Appearance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card3D variant="elevated" className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <Palette className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Appearance</h3>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
              <div>
                <p className="font-medium text-foreground">Theme</p>
                <p className="text-sm text-muted-foreground">
                  Current: {theme === "dark" ? "Dark Mode" : "Light Mode"}
                </p>
              </div>
              <Button3D variant="secondary" size="sm" onClick={toggleTheme}>
                Switch to {theme === "dark" ? "Light" : "Dark"}
              </Button3D>
            </div>
          </Card3D>
        </motion.div>

        {/* Security */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card3D variant="elevated" className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Security</h3>
            </div>
            <div className="space-y-4">
              <Button3D variant="secondary" className="w-full justify-start">
                Change Password
              </Button3D>
              <Button3D variant="secondary" className="w-full justify-start">
                Enable Two-Factor Authentication
              </Button3D>
              <Button3D variant="secondary" className="w-full justify-start">
                View Login History
              </Button3D>
            </div>
          </Card3D>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Button3D variant="hero" size="lg" className="w-full sm:w-auto" onClick={handleSave}>
            <Save className="w-5 h-5 mr-2" />
            Save Changes
          </Button3D>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
