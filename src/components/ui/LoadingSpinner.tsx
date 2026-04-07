import React from "react";
import { cn } from "@/lib/utils";
import prismIcon from "@/assets/prism-logo-dark.png";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl";
  text?: string;
  className?: string;
  fullScreen?: boolean;
}

const sizeClasses = {
  sm: "w-12 h-12",
  md: "w-20 h-20",
  lg: "w-32 h-32",
  xl: "w-48 h-48",
};

const iconSizeClasses = {
  sm: "w-8 h-8",
  md: "w-14 h-14",
  lg: "w-20 h-20",
  xl: "w-28 h-28",
};

const textSizeClasses = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = "md",
  text = "Loading...",
  className,
  fullScreen = false,
}) => {
  const content = (
    <div className={cn("flex flex-col items-center justify-center gap-4", className)}>
      <div className="relative">
        <div 
          className={cn(
            "flex items-center justify-center",
            sizeClasses[size]
          )}
        >
          <img 
            src={prismIcon} 
            alt="Loading" 
            className={cn("animate-loader-pulse", iconSizeClasses[size])} 
          />
        </div>
      </div>
      
      {text && (
        <p 
          className={cn(
            "text-primary font-display tracking-wider",
            textSizeClasses[size]
          )}
        >
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm">
        {content}
      </div>
    );
  }

  return content;
};

export const LoadingOverlay: React.FC<{ text?: string }> = ({ text }) => (
  <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
    <LoadingSpinner size="md" text={text} />
  </div>
);

export const LoadingCard: React.FC<{ text?: string }> = ({ text = "Loading data..." }) => (
  <div className="flex items-center justify-center p-12 bg-card border border-border rounded-lg">
    <LoadingSpinner size="lg" text={text} />
  </div>
);

export default LoadingSpinner;
