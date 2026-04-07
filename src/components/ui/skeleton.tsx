import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        "animate-skeleton-shimmer rounded-md bg-gradient-to-r from-muted via-muted-foreground/10 to-muted bg-[length:200%_100%]",
        className
      )} 
      {...props} 
    />
  );
}

function SkeletonGold({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        "animate-skeleton-shimmer rounded-md bg-gradient-to-r from-muted via-primary/20 to-muted bg-[length:200%_100%]",
        className
      )} 
      {...props} 
    />
  );
}

export { Skeleton, SkeletonGold };
