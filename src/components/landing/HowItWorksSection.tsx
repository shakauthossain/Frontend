import { Upload, Gauge, Sparkles, Send, Check } from "lucide-react";

const steps = [
  {
    icon: Upload,
    step: "01",
    title: "Import Your Leads",
    description: "Upload CSV files, connect to Apollo.io, or sync from GoHighLevel. Smart column mapping handles the rest.",
  },
  {
    icon: Gauge,
    step: "02",
    title: "Analyze Performance",
    description: "Run automated speed tests on all lead websites. Get detailed PageSpeed scores and recommendations.",
  },
  {
    icon: Sparkles,
    step: "03",
    title: "Generate Personalized Emails",
    description: "AI creates unique punchlines based on website performance. Craft compelling, data-driven outreach.",
  },
  {
    icon: Send,
    step: "04",
    title: "Send & Track Campaigns",
    description: "Send personalized emails and track responses. Manage conversations all in one place.",
  },
];

export function HowItWorksSection() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-background to-muted/30" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4">
            How It Works
          </span>
          <h2 className="text-h1 md:text-4xl mb-4">
            From Import to{" "}
            <span className="gradient-text">Closed Deals</span>{" "}
            in 4 Simple Steps
          </h2>
          <p className="text-lg text-muted-foreground">
            Our streamlined workflow takes you from raw leads to personalized outreach in minutes.
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connection line */}
          {/* <div className="hidden lg:block absolute top-24 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-accent to-primary opacity-20" /> */}

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div
                key={index}
                className="relative group animate-slide-up"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                {/* Step number */}
                <div className="relative z-10 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow group-hover:scale-110 transition-transform duration-300">
                    <step.icon className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-card border-2 border-primary flex items-center justify-center text-xs font-bold text-primary">
                    {step.step}
                  </span>
                </div>

                {/* Content */}
                <h3 className="text-h3 mb-2">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>

                {/* Checkmarks */}
                <div className="mt-4 space-y-2">
                  {index === 0 && (
                    <>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>CSV, Apollo, GHL</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Smart mapping</span>
                      </div>
                    </>
                  )}
                  {index === 1 && (
                    <>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Mobile & Desktop</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Screenshots included</span>
                      </div>
                    </>
                  )}
                  {index === 2 && (
                    <>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>AI punchlines</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Customizable templates</span>
                      </div>
                    </>
                  )}
                  {index === 3 && (
                    <>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Conversation tracking</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-success" />
                        <span>Reply management</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
