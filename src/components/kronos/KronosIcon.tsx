import { cn } from '@/lib/utils';

interface KronosIconProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const KronosIcon = ({ className, size = 'md' }: KronosIconProps) => {
  const sizeClasses = {
    sm: 'w-4 h-4 text-[6px]',
    md: 'w-5 h-5 text-[7px]',
    lg: 'w-8 h-8 text-[10px]'
  };

  return (
    <div 
      className={cn(
        "rounded border-2 border-dashed border-current flex items-center justify-center bg-muted/50 font-bold leading-none select-none",
        sizeClasses[size],
        className
      )}
      aria-label="Prism logo placeholder"
    >
      {/* Replace this div with an <img> when the logo is ready */}
    </div>
  );
};
