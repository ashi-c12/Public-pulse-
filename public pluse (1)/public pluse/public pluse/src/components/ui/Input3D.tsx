import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Input3DProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

const Input3D = React.forwardRef<HTMLInputElement, Input3DProps>(
  ({ className, label, error, icon, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);

    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label className="block text-xs sm:text-sm font-semibold text-foreground/90 px-1">{label}</label>
        )}
        <motion.div
          className={cn(
            "relative flex items-center rounded-lg sm:rounded-xl border-2",
            "bg-background transition-all duration-200",
            isFocused
              ? "border-primary ring-2 ring-primary/40"
              : "border-border hover:border-primary/40",
            error && "border-destructive"
          )}
          animate={{
            boxShadow: isFocused
              ? "0 4px 12px rgba(var(--primary-rgb), 0.15)"
              : "none",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {icon && (
            <span className="pl-2.5 sm:pl-4 text-muted-foreground flex-shrink-0 flex items-center justify-center">{icon}</span>
          )}
          <input
            type={type}
            className={cn(
              "w-full px-2.5 sm:px-4 py-2 sm:py-2.5 bg-transparent outline-none",
              "text-sm sm:text-base font-medium text-foreground placeholder:text-muted-foreground/50",
              "min-h-[44px] sm:min-h-auto",
              icon && "pl-1 sm:pl-2",
              className
            )}
            ref={ref}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
          />
        </motion.div>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs font-medium text-destructive px-1 mt-1"
          >
            {error}
          </motion.p>
        )}
      </div>
    );
  }
);

Input3D.displayName = "Input3D";

export { Input3D };
