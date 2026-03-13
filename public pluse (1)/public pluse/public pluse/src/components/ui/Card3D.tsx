import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface Card3DProps extends HTMLMotionProps<"div"> {
  variant?: "default" | "glass" | "elevated" | "bordered";
  hover3D?: boolean;
  glow?: "primary" | "accent" | "success" | "warning" | "none";
}

const Card3D = React.forwardRef<HTMLDivElement, Card3DProps>(
  ({ className, variant = "default", hover3D = true, glow = "none", children, ...props }, ref) => {
    const variants = {
      default: "bg-card",
      glass: "glass",
      elevated: "bg-card shadow-glass-lg",
      bordered: "bg-card border-2 border-border",
    };

    const glowStyles = {
      primary: "hover:shadow-glow",
      accent: "hover:shadow-glow-accent",
      success: "hover:shadow-glow-success",
      warning: "hover:shadow-glow-warning",
      none: "",
    };

    return (
      <motion.div
        ref={ref}
        className={cn(
          "rounded-2xl border border-border/50 overflow-hidden",
          "transition-all duration-300 transform-gpu",
          variants[variant],
          glowStyles[glow],
          className
        )}
        whileHover={
          hover3D
            ? {
                y: -8,
                rotateX: 2,
                rotateY: -2,
                scale: 1.01,
              }
            : undefined
        }
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 20,
        }}
        style={{
          transformStyle: "preserve-3d",
          perspective: "1000px",
        }}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

Card3D.displayName = "Card3D";

export { Card3D };
