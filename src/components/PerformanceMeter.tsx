import { cn } from "@/lib/utils";

interface PerformanceMeterProps {
  score: number | null | undefined;
  type?: "web" | "mobile" | "accessibility" | "seo" | "best-practices";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function PerformanceMeter({
  score,
  type = "web",
  size = "md",
  showLabel = true,
  className,
}: PerformanceMeterProps) {
  const normalizedScore = score ? Math.round(score) : 0;
  
  const getColor = (value: number) => {
    if (value >= 90) return { stroke: "stroke-success", text: "text-success", bg: "bg-success/10" };
    if (value >= 50) return { stroke: "stroke-warning", text: "text-warning", bg: "bg-warning/10" };
    return { stroke: "stroke-destructive", text: "text-destructive", bg: "bg-destructive/10" };
  };

  const colors = getColor(normalizedScore);
  
  const sizeConfig = {
    sm: { width: 40, strokeWidth: 4, fontSize: "text-xs", labelSize: "text-[10px]" },
    md: { width: 56, strokeWidth: 5, fontSize: "text-sm", labelSize: "text-xs" },
    lg: { width: 80, strokeWidth: 6, fontSize: "text-lg", labelSize: "text-sm" },
  };

  const config = sizeConfig[size];
  const radius = (config.width - config.strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  const labels: Record<string, string> = {
    web: "Desktop",
    mobile: "Mobile",
    accessibility: "A11y",
    seo: "SEO",
    "best-practices": "Best",
  };

  if (score === null || score === undefined) {
    return (
      <div className={cn("flex flex-col items-center gap-1", className)}>
        <div
          className="rounded-full bg-muted flex items-center justify-center"
          style={{ width: config.width, height: config.width }}
        >
          <span className={cn("text-muted-foreground", config.fontSize)}>--</span>
        </div>
        {showLabel && (
          <span className={cn("text-muted-foreground", config.labelSize)}>{labels[type]}</span>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <div className="relative" style={{ width: config.width, height: config.width }}>
        <svg
          className="transform -rotate-90"
          width={config.width}
          height={config.width}
        >
          {/* Background circle */}
          <circle
            cx={config.width / 2}
            cy={config.width / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={config.strokeWidth}
            className="text-muted/50"
          />
          {/* Progress circle */}
          <circle
            cx={config.width / 2}
            cy={config.width / 2}
            r={radius}
            fill="none"
            strokeWidth={config.strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={cn(colors.stroke, "transition-all duration-700 ease-out")}
          />
        </svg>
        {/* Score text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn("font-semibold", colors.text, config.fontSize)}>
            {normalizedScore}
          </span>
        </div>
      </div>
      {showLabel && (
        <span className={cn("text-muted-foreground font-medium", config.labelSize)}>
          {labels[type]}
        </span>
      )}
    </div>
  );
}
