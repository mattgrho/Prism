import { KronosMode, KRONOS_MODE_INFO } from '@/types/kronos';
import { cn } from '@/lib/utils';
import { UserCheck, Briefcase, Camera } from 'lucide-react';

interface KronosModeSelectorProps {
  selectedMode: KronosMode;
  onModeChange: (mode: KronosMode) => void;
  disabled?: boolean;
}

const modeIcons: Record<KronosMode, React.ReactNode> = {
  adjuster: <UserCheck className="w-5 h-5" />,
  consultant: <Briefcase className="w-5 h-5" />,
  coverage: <Camera className="w-5 h-5" />
};

export const KronosModeSelector = ({ selectedMode, onModeChange, disabled }: KronosModeSelectorProps) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {(Object.keys(KRONOS_MODE_INFO) as KronosMode[]).map((mode) => {
        const info = KRONOS_MODE_INFO[mode];
        const isSelected = selectedMode === mode;
        
        return (
          <button
            key={mode}
            onClick={() => onModeChange(mode)}
            disabled={disabled}
            className={cn(
              "p-4 rounded-lg border transition-all duration-300 text-left",
              "hover:border-primary/50 hover:shadow-md",
              isSelected 
                ? "border-primary bg-primary/10 shadow-md" 
                : "border-border bg-card",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className={cn(
                "p-2 rounded-lg",
                isSelected ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
              )}>
                {modeIcons[mode]}
              </div>
              <span className={cn(
                "font-semibold",
                isSelected ? "text-primary" : "text-foreground"
              )}>
                {info.label}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {info.description}
            </p>
          </button>
        );
      })}
    </div>
  );
};
