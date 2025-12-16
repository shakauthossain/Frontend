import { ArrowRight, Play, Sparkles, Gauge, Mail, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-background" />
      
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float-delayed" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-primary/5 to-transparent rounded-full" />
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.1)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.1)_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <div className="space-y-8 animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">AI-Powered B2B Outreach</span>
            </div>

            {/* Headline */}
            <h1 className="text-hero md:text-5xl lg:text-6xl leading-tight">
              Supercharge Your{" "}
              <span className="gradient-text">B2B Outreach</span>{" "}
              with AI-Powered Intelligence
            </h1>

            {/* Subheadline */}
            <p className="text-lg md:text-xl text-muted-foreground max-w-xl">
              Analyze website performance, generate personalized emails, and automate outreach at scale. Close more deals with intelligent automation.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button variant="hero" size="xl" asChild>
                <Link to="/register">
                  Get Started Free
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
              <Button variant="hero-secondary" size="xl">
                <Play className="w-5 h-5" />
                Watch Demo
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full bg-gradient-primary border-2 border-background flex items-center justify-center text-primary-foreground text-xs font-semibold"
                  >
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <div className="text-sm">
                <span className="font-semibold text-foreground">2,000+</span>
                <span className="text-muted-foreground"> sales teams trust us</span>
              </div>
            </div>
          </div>

          {/* Right content - Dashboard preview */}
          <div className="relative lg:h-[600px] animate-fade-in" style={{ animationDelay: "0.3s" }}>
            {/* Main dashboard card */}
            <div className="relative glass rounded-2xl p-6 shadow-xl">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">Performance Dashboard</h3>
                  <span className="px-3 py-1 rounded-full bg-success/10 text-success text-sm font-medium">Live</span>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Leads Analyzed", value: "1,247", icon: Users, color: "primary" },
                    { label: "Emails Sent", value: "892", icon: Mail, color: "accent" },
                    { label: "Avg. Speed Score", value: "87", icon: Gauge, color: "success" },
                    { label: "Response Rate", value: "34%", icon: Sparkles, color: "warning" },
                  ].map((stat, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-background/50 border border-border/50"
                    >
                      <div className={`w-8 h-8 rounded-lg bg-${stat.color}/10 flex items-center justify-center mb-2`}>
                        <stat.icon className={`w-4 h-4 text-${stat.color}`} />
                      </div>
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <div className="text-sm text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>

                {/* Mini chart placeholder */}
                <div className="h-32 rounded-xl bg-gradient-to-r from-primary/5 to-accent/5 flex items-end justify-around p-4">
                  {[40, 65, 45, 80, 55, 70, 90, 60, 75, 85, 95, 70].map((h, i) => (
                    <div
                      key={i}
                      className="w-4 rounded-t bg-gradient-primary opacity-80"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Floating cards */}
            <div className="absolute -top-4 -right-4 glass rounded-xl p-4 shadow-lg animate-float">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-success" />
                </div>
                <div>
                  <div className="text-sm font-medium">Email Sent</div>
                  <div className="text-xs text-muted-foreground">to John @ TechCorp</div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-4 -left-4 glass rounded-xl p-4 shadow-lg animate-float-delayed">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Gauge className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium">Speed Test Complete</div>
                  <div className="text-xs text-muted-foreground">Score: 94/100</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
