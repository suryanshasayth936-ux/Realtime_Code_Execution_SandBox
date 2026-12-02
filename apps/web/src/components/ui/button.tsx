import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "success" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      default:
        "bg-blue-600 text-white hover:bg-blue-500 shadow-sm shadow-blue-950/40",
      success:
        "bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm shadow-emerald-950/40",
      destructive:
        "bg-rose-600 text-white hover:bg-rose-500 shadow-sm",
      secondary:
        "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700",
      outline:
        "border border-border bg-transparent hover:bg-muted text-foreground",
      ghost:
        "hover:bg-muted text-muted-foreground hover:text-foreground",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-7 px-2.5 text-xs rounded-md",
      md: "h-8 px-3 text-xs font-medium rounded-md",
      lg: "h-10 px-5 text-sm font-medium rounded-lg",
      icon: "h-8 w-8 rounded-md flex items-center justify-center",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
