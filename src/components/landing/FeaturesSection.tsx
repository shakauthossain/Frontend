import { Gauge, Sparkles, Users, Zap, Shield, BarChart3 } from "lucide-react";

const features = [
  {
    icon: Gauge,
    title: "Website Performance Analysis",
    description: "Automated PageSpeed testing for mobile and desktop. Get performance screenshots with actionable recommendations.",
    color: "primary",
    highlights: ["PageSpeed Scores", "SEO Analysis", "Best Practices"],
  },
  {
    icon: Sparkles,
    title: "AI-Powered Email Generation",
    description: "Generate personalized punchlines and email content using AI. Track conversations seamlessly via GoHighLevel.",
    color: "accent",
    highlights: ["Smart Punchlines", "Email Templates", "Conversation Tracking"],
  },
  {
    icon: Users,
    title: "Lead Management",
    description: "Import leads from CSV, Apollo.io, or GoHighLevel. Advanced filtering and segmentation for targeted outreach.",
    color: "success",
    highlights: ["CSV Import/Export", "Smart Mapping", "Bulk Actions"],
  },
  {
    icon: Zap,
    title: "Automation at Scale",
    description: "Run bulk speed tests, generate emails in batches, and automate your entire outreach workflow.",
    color: "warning",
    highlights: ["Bulk Processing", "Background Tasks", "Real-time Updates"],
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description: "Enterprise-grade security with encrypted data storage and secure authentication.",
    color: "primary",
    highlights: ["Encrypted Storage", "Secure Auth", "Data Protection"],
  },
  {
    icon: BarChart3,
    title: "Analytics & Insights",
    description: "Track your outreach performance with detailed analytics and actionable insights.",
    color: "accent",
    highlights: ["Performance Metrics", "Campaign Analytics", "ROI Tracking"],
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/30 to-background" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-16 animate-slide-up">
          <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            Features
          </span>
          <h2 className="text-h1 md:text-4xl mb-4">
            Everything You Need for{" "}
            <span className="gradient-text">Successful Outreach</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            A complete suite of tools to analyze, personalize, and automate your B2B sales outreach.
          </p>
        </div>

        {/* Features grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative glass rounded-2xl p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Icon */}
              <div
                className={`w-12 h-12 rounded-xl bg-${feature.color}/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
              >
                <feature.icon className={`w-6 h-6 text-${feature.color}`} />
              </div>

              {/* Content */}
              <h3 className="text-h3 mb-2">{feature.title}</h3>
              <p className="text-muted-foreground mb-4">{feature.description}</p>

              {/* Highlights */}
              <div className="flex flex-wrap gap-2">
                {feature.highlights.map((highlight, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded-md bg-muted text-muted-foreground text-xs font-medium"
                  >
                    {highlight}
                  </span>
                ))}
              </div>

              {/* Hover gradient */}
              <div
                className={`absolute inset-0 rounded-2xl bg-gradient-to-br from-${feature.color}/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
