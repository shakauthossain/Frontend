import { Linkedin, Clock, CheckCircle, Users, MessageSquare, Target } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const plannedFeatures = [
  {
    title: "Connection Requests",
    description: "Send personalized connection requests at scale with AI-generated messages.",
    icon: Users,
    status: "planned",
  },
  {
    title: "Direct Messaging",
    description: "Automate follow-up messages and nurture sequences.",
    icon: MessageSquare,
    status: "planned",
  },
  {
    title: "Profile Targeting",
    description: "Advanced filters to find and target your ideal prospects.",
    icon: Target,
    status: "planned",
  },
  {
    title: "Analytics Dashboard",
    description: "Track connection rates, response rates, and campaign performance.",
    icon: CheckCircle,
    status: "planned",
  },
];

export default function LinkedInCampaignsPage() {
  return (
    <DashboardLayout title="LinkedIn Campaigns">
      <div className="max-w-4xl mx-auto">
        {/* Coming soon banner */}
        <Card className="mb-8 overflow-hidden">
          <div className="bg-gradient-hero p-8 text-primary-foreground">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center">
                <Linkedin className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-1">LinkedIn Campaigns</h1>
                <Badge variant="secondary" className="bg-white/20 text-primary-foreground border-none">
                  <Clock className="w-3 h-3 mr-1" />
                  Coming Soon
                </Badge>
              </div>
            </div>
            <p className="text-lg opacity-90 max-w-2xl">
              Automate your LinkedIn outreach with AI-powered connection requests and personalized messaging. Scale your professional network while maintaining authenticity.
            </p>
          </div>
        </Card>

        {/* Planned features */}
        <div className="mb-8">
          <h2 className="text-h2 mb-4">Planned Features</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {plannedFeatures.map((feature, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{feature.title}</h3>
                        <Badge variant="outline" className="text-xs">
                          {feature.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Integration setup */}
        <Card>
          <CardHeader>
            <CardTitle>Integration Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              To use LinkedIn Campaigns, you'll need to connect your LinkedIn account. This feature will be available once we complete development.
            </p>
            <div className="p-4 rounded-lg bg-muted">
              <h4 className="font-medium mb-2">What you'll need:</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  LinkedIn Premium or Sales Navigator account (recommended)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  Chrome browser with our extension installed
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  Active LinkedIn session
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
