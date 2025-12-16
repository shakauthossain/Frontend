import { Users, Mail, Gauge, Zap } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: "10K+",
    label: "Leads Analyzed",
    description: "Websites tested and optimized",
  },
  {
    icon: Mail,
    value: "95%",
    label: "Email Open Rate",
    description: "Industry-leading engagement",
  },
  {
    icon: Zap,
    value: "3x",
    label: "Faster Outreach",
    description: "Compared to manual methods",
  },
  {
    icon: Gauge,
    value: "24/7",
    label: "Automation",
    description: "Always-on performance testing",
  },
];

export function StatsSection() {
  return (
    <section className="py-20 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-hero opacity-5" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center p-6 rounded-2xl bg-card border border-border hover:border-primary/20 hover:shadow-lg transition-all duration-300 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-primary mx-auto mb-4 flex items-center justify-center shadow-glow">
                <stat.icon className="w-7 h-7 text-primary-foreground" />
              </div>
              <div className="text-3xl md:text-4xl font-bold gradient-text mb-1">
                {stat.value}
              </div>
              <div className="font-semibold text-foreground mb-1">{stat.label}</div>
              <div className="text-sm text-muted-foreground">{stat.description}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
