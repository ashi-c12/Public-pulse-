import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface Button3DProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "secondary" | "ghost" | "hero" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  glow?: boolean;
}

const Button3D = React.forwardRef<HTMLButtonElement, Button3DProps>(
  ({ className, variant = "primary", size = "md", glow = false, children, ...props }, ref) => {
    const variants = {
      primary: "bg-primary text-primary-foreground hover:shadow-glow",
      secondary: "bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80",
      ghost: "bg-transparent text-foreground hover:bg-secondary/50",
      hero: "bg-gradient-to-r from-primary to-accent text-primary-foreground hover:shadow-glow",
      danger: "bg-destructive text-destructive-foreground hover:shadow-glow-warning",
      success: "bg-success text-success-foreground hover:shadow-glow-success",
    };

    const sizes = {
      sm: "px-4 py-2 text-sm",
      md: "px-6 py-3 text-base",
      lg: "px-8 py-4 text-lg",
    };

    return (
      <motion.button
        ref={ref}
        className={cn(
          "relative font-semibold rounded-xl transition-all duration-300",
          "transform-gpu perspective-1000",
          variants[variant],
          sizes[size],
          glow && "pulse-glow",
          className
        )}
        whileHover={{
          y: -4,
          rotateX: 5,
          rotateY: -2,
          scale: 1.02,
        }}
        whileTap={{
          y: 0,
          scale: 0.98,
        }}
        transition={{
          type: "spring",
          stiffness: 400,
          damping: 17,
        }}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button3D.displayName = "Button3D";

export { Button3D };
