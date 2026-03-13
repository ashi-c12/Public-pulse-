import * as React from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Select3DProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

const Select3D = React.forwardRef<HTMLSelectElement, Select3DProps>(
  ({ className, label, error, options, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);

    return (
      <div className="space-y-1.5 w-full" style={{ boxSizing: 'border-box', width: '100%', maxWidth: '100%' }}>
        {label && (
          <label className="block text-xs sm:text-sm font-semibold text-foreground/90 px-1 break-words">{label}</label>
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
          style={{ width: '100%', boxSizing: 'border-box', maxWidth: '100%', minWidth: 0 }}
          animate={{
            boxShadow: isFocused
              ? "0 4px 12px rgba(var(--primary-rgb), 0.15)"
              : "none",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <select
            className={cn(
              "select-3d w-full px-2.5 sm:px-4 py-2 sm:py-2.5 bg-transparent outline-none appearance-none",
              "text-sm sm:text-base font-medium text-foreground cursor-pointer",
              "placeholder-muted-foreground/50 min-h-[44px] sm:min-h-auto",
              className
            )}
            style={{ 
              width: '100%', 
              boxSizing: 'border-box',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
            ref={ref}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
          >
            {options.map((option) => (
              <option 
                key={option.value} 
                value={option.value}
                className="bg-background text-foreground"
                style={{ whiteSpace: 'normal', wordWrap: 'break-word' }}
              >
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 sm:right-3 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground pointer-events-none flex-shrink-0" />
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

Select3D.displayName = "Select3D";

export { Select3D };
