import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Users,
  Gauge,
  Mail,
  Activity,
  Upload,
  Play,
  Sparkles,
  Download,
  TrendingUp,
  ArrowUpRight,
  BarChart3,
  PieChart,
  Calendar,
  Target,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  Legend,
} from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getLeads, getLeadStatistics } from "@/lib/api";
import { cn } from "@/lib/utils";

// Mock data for charts
const leadsChartData = [
  { name: "Mon", value: 12 },
  { name: "Tue", value: 18 },
  { name: "Wed", value: 15 },
  { name: "Thu", value: 25 },
  { name: "Fri", value: 22 },
  { name: "Sat", value: 30 },
  { name: "Sun", value: 28 },
];

const speedTestsChartData = [
  { name: "Mon", value: 8 },
  { name: "Tue", value: 12 },
  { name: "Wed", value: 18 },
  { name: "Thu", value: 14 },
  { name: "Fri", value: 22 },
  { name: "Sat", value: 16 },
  { name: "Sun", value: 20 },
];

const emailsChartData = [
  { name: "Mon", value: 5 },
  { name: "Tue", value: 8 },
  { name: "Wed", value: 12 },
  { name: "Thu", value: 15 },
  { name: "Fri", value: 18 },
  { name: "Sat", value: 14 },
  { name: "Sun", value: 20 },
];

const campaignsChartData = [
  { name: "Mon", value: 2 },
  { name: "Tue", value: 2 },
  { name: "Wed", value: 3 },
  { name: "Thu", value: 3 },
  { name: "Fri", value: 4 },
  { name: "Sat", value: 3 },
  { name: "Sun", value: 3 },
];

export default function DashboardPage() {
  const [statsExpanded, setStatsExpanded] = useState(false);
  
  const { data: leadsData, isLoading, refetch } = useQuery({
    queryKey: ["leads"],
    queryFn: () => getLeads(0, 10000), // Fetch more leads for chart data
  });

  const { data: statsData } = useQuery({
    queryKey: ["lead-statistics"],
    queryFn: getLeadStatistics,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const leads = leadsData?.leads || [];
  const totalLeads = leadsData?.total || statsData?.total_leads || 0;

  // Generate real chart data from leads
  const generateChartData = () => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split('T')[0],
        name: date.toLocaleDateString('en-US', { weekday: 'short' }),
        leads: 0,
        speedTests: 0,
        emails: 0,
      };
    });

    leads.forEach(lead => {
      // Count leads by creation date
      if (lead.created_at) {
        const createdDate = new Date(lead.created_at).toISOString().split('T')[0];
        const dayData = last7Days.find(d => d.date === createdDate);
        if (dayData) dayData.leads++;
      }

      // Count speed tests by updated date (approximation)
      if ((lead.website_speed_web || lead.web_speed) && lead.updated_at) {
        const testDate = new Date(lead.updated_at).toISOString().split('T')[0];
        const dayData = last7Days.find(d => d.date === testDate);
        if (dayData) dayData.speedTests++;
      }

      // Count emails by mail sent status
      if (lead.mail_sent && lead.updated_at) {
        const emailDate = new Date(lead.updated_at).toISOString().split('T')[0];
        const dayData = last7Days.find(d => d.date === emailDate);
        if (dayData) dayData.emails++;
      }
    });

    return last7Days;
  };

  const chartData = generateChartData();
  const leadsChartData = chartData.map(d => ({ name: d.name, value: d.leads }));
  const speedTestsChartData = chartData.map(d => ({ name: d.name, value: d.speedTests }));
  const emailsChartData = chartData.map(d => ({ name: d.name, value: d.emails }));

  // Use API stats if available, otherwise calculate from loaded leads
  const stats = statsData || (leads
    ? {
        total_leads: leads.length,
        leads_with_speed_test: leads.filter((l) => (l.website_speed_web || l.web_speed) || (l.website_speed_mobile || l.mobile_speed)).length,
        leads_with_mail_sent: leads.filter((l) => l.mail_sent).length,
        average_web_speed: Math.round(
          leads.filter((l) => l.website_speed_web || l.web_speed).reduce((acc, l) => acc + (l.website_speed_web || l.web_speed || 0), 0) /
            (leads.filter((l) => l.website_speed_web || l.web_speed).length || 1)
        ),
        average_mobile_speed: Math.round(
          leads.filter((l) => l.website_speed_mobile || l.mobile_speed).reduce((acc, l) => acc + (l.website_speed_mobile || l.mobile_speed || 0), 0) /
            (leads.filter((l) => l.website_speed_mobile || l.mobile_speed).length || 1)
        ),
        performance_distribution: {
          good: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) >= 90).length,
          needs_work: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) >= 50 && ((l.website_speed_web || l.web_speed) ?? 0) < 90).length,
          poor: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) < 50 && ((l.website_speed_web || l.web_speed) ?? 0) > 0).length,
        },
        leads_by_industry: {},
        recent_additions: 0,
      }
    : null);

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        {/* Quick Actions - Now First */}
        <Card className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-primary/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button variant="gradient" className="gap-2" asChild>
                <Link to="/leads">
                  <Upload className="w-4 h-4" />
                  Import Leads
                </Link>
              </Button>
              <Button variant="outline" className="gap-2" asChild>
                <Link to="/speed-analysis">
                  <Play className="w-4 h-4" />
                  Run Speed Tests
                </Link>
              </Button>
              <Button variant="outline" className="gap-2">
                <Sparkles className="w-4 h-4" />
                Generate Punchlines
              </Button>
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export Data
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards with Charts - Collapsible on Mobile */}
        <div className="lg:hidden">
          <button
            onClick={() => setStatsExpanded(!statsExpanded)}
            className="w-full flex items-center justify-between p-4 bg-card border border-border rounded-lg hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              <span className="font-semibold">Statistics & Charts</span>
            </div>
            {statsExpanded ? (
              <ChevronUp className="w-5 h-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            )}
          </button>
        </div>

        {/* Stats Cards - Expandable on Mobile, Always visible on Desktop */}
        <div className={cn(
          "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4",
          !statsExpanded && "hidden lg:grid",
          statsExpanded && "mt-3"
        )}>
          {/* Total Leads Card */}
          <Link to="/leads">
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full">
              <CardContent className="p-0">
                <div className="p-5 pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground font-medium">Contacts in Your Database</p>
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-4xl font-bold">
                        {isLoading ? <Skeleton className="h-10 w-20" /> : stats?.total_leads || 0}
                      </div>
                      <p className="text-muted-foreground text-sm mt-1">
                        potential customers ready to reach out
                      </p>
                    </div>
                  </div>
                </div>
                <div className="h-20 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={leadsChartData}>
                      <defs>
                        <linearGradient id="leadsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        fill="url(#leadsGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Website Checkups Card */}
          <Link to="/speed-analysis">
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full">
              <CardContent className="p-0">
                <div className="p-5 pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground font-medium">Website Checkups Completed</p>
                    <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Gauge className="w-5 h-5 text-accent" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-4xl font-bold">
                        {isLoading ? <Skeleton className="h-10 w-20" /> : stats?.leads_with_speed_test || 0}
                      </div>
                      <p className="text-muted-foreground text-sm mt-1">
                        websites analyzed for performance issues
                      </p>
                    </div>
                  </div>
                </div>
                <div className="h-20 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={speedTestsChartData}>
                      <Bar dataKey="value" fill="hsl(var(--accent))" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Emails Sent Card */}
          <Link to="/email-campaigns">
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full">
              <CardContent className="p-0">
                <div className="p-5 pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground font-medium">Outreach Emails Delivered</p>
                    <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Mail className="w-5 h-5 text-success" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-4xl font-bold">
                        {isLoading ? <Skeleton className="h-10 w-20" /> : stats?.leads_with_mail_sent || 0}
                      </div>
                      <p className="text-muted-foreground text-sm mt-1">
                        personalized messages sent to prospects
                      </p>
                    </div>
                  </div>
                </div>
                <div className="h-20 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={emailsChartData}>
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="hsl(var(--success))"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Active Campaigns Card */}
          <Link to="/email-campaigns">
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full">
              <CardContent className="p-0">
                <div className="p-5 pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground font-medium">Campaigns Running Now</p>
                    <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Activity className="w-5 h-5 text-warning" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-4xl font-bold">3</p>
                      <p className="text-muted-foreground text-sm mt-1">
                        active outreach sequences in progress
                      </p>
                    </div>
                  </div>
                </div>
                <div className="h-20 mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={campaignsChartData}>
                      <defs>
                        <linearGradient id="campaignsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--warning))" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="hsl(var(--warning))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="stepAfter"
                        dataKey="value"
                        stroke="hsl(var(--warning))"
                        strokeWidth={2}
                        fill="url(#campaignsGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Performance Overview - Radial Chart */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="w-5 h-5 text-primary" />
                Website Performance Scores
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    cx="50%"
                    cy="50%"
                    innerRadius="30%"
                    outerRadius="90%"
                    data={[
                      { name: 'Desktop', value: Math.round(stats?.average_web_speed || 0), fill: 'hsl(var(--primary))' },
                      { name: 'Mobile', value: Math.round(stats?.average_mobile_speed || 0), fill: 'hsl(var(--accent))' },
                      { name: 'Coverage', value: stats?.total_leads ? Math.round(((stats.leads_with_speed_test || 0) / stats.total_leads) * 100) : 0, fill: 'hsl(var(--warning))' },
                    ]}
                    startAngle={180}
                    endAngle={0}
                  >
                    <RadialBar
                      background
                      dataKey="value"
                      cornerRadius={10}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 mt-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span className="text-xs text-muted-foreground">Desktop {Math.round(stats?.average_web_speed || 0)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent" />
                  <span className="text-xs text-muted-foreground">Mobile {Math.round(stats?.average_mobile_speed || 0)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-warning" />
                  <span className="text-xs text-muted-foreground">Coverage {stats?.total_leads ? Math.round(((stats.leads_with_speed_test || 0) / stats.total_leads) * 100) : 0}%</span>
                </div>
              </div>
              <Button variant="outline" className="w-full gap-2 mt-4" asChild>
                <Link to="/speed-analysis">
                  View Full Analysis
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Lead Distribution - Pie Chart */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <PieChart className="w-5 h-5 text-accent" />
                Contact Data Quality
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={[
                        { name: 'Total', value: stats?.total_leads || 0, color: 'hsl(var(--muted))' },
                        { name: 'Contacted', value: stats?.leads_with_mail_sent || 0, color: 'hsl(var(--success))' },
                        { name: 'Analyzed', value: stats?.leads_with_speed_test || 0, color: 'hsl(var(--warning))' },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {[
                        { name: 'Total', value: stats?.total_leads || 0, color: 'hsl(var(--muted))' },
                        { name: 'Contacted', value: stats?.leads_with_mail_sent || 0, color: 'hsl(var(--success))' },
                        { name: 'Analyzed', value: stats?.leads_with_speed_test || 0, color: 'hsl(var(--warning))' },
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        background: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-xs">Website: {stats?.withWebsite || 0}</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <div className="w-2 h-2 rounded-full bg-accent" />
                  <span className="text-xs">LinkedIn: {stats?.withLinkedIn || 0}</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <div className="w-2 h-2 rounded-full bg-success" />
                  <span className="text-xs">Contacted: {stats?.leads_with_mail_sent || 0}</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <div className="w-2 h-2 rounded-full bg-warning" />
                  <span className="text-xs">Analyzed: {stats?.leads_with_speed_test || 0}</span>
                </div>
              </div>
              <Button variant="outline" className="w-full gap-2 mt-4" asChild>
                <Link to="/leads">
                  View All Leads
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Activity - Timeline */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="w-5 h-5 text-success" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-accent to-success" />
                <div className="space-y-4">
                  {[
                    { action: "Speed test completed", target: "TechCorp Inc.", time: "2 min ago", icon: Gauge, color: "bg-primary" },
                    { action: "Email sent to", target: "John Smith", time: "15 min ago", icon: Mail, color: "bg-accent" },
                    { action: "New lead imported", target: "Sarah Johnson", time: "1 hour ago", icon: Users, color: "bg-success" },
                    { action: "Punchlines generated", target: "Acme Ltd.", time: "2 hours ago", icon: Sparkles, color: "bg-warning" },
                  ].map((activity, i) => (
                    <div key={i} className="flex items-center gap-4 pl-2 relative">
                      <div className={`w-5 h-5 rounded-full ${activity.color} flex items-center justify-center z-10 ring-4 ring-background`}>
                        <activity.icon className="w-3 h-3 text-white" />
                      </div>
                      <div className="flex-1 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                        <p className="text-sm font-medium">
                          {activity.action} <span className="text-primary">{activity.target}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Goals & Targets - Circular Progress */}
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="w-5 h-5 text-warning" />
                Monthly Goals Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {/* Leads Goal */}
                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto">
                    <svg className="w-20 h-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-muted"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="hsl(var(--primary))"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${((stats?.total_leads || 0) / 500) * 220} 220`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold">{Math.round(((stats?.total_leads || 0) / 500) * 100)}%</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Leads</p>
                  <p className="text-sm font-semibold">{stats?.total_leads || 0}/500</p>
                </div>

                {/* Emails Goal */}
                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto">
                    <svg className="w-20 h-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-muted"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="hsl(var(--success))"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${((stats?.leads_with_mail_sent || 0) / 200) * 220} 220`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold">{Math.round(((stats?.leads_with_mail_sent || 0) / 200) * 100)}%</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Emails</p>
                  <p className="text-sm font-semibold">{stats?.leads_with_mail_sent || 0}/200</p>
                </div>

                {/* Speed Tests Goal */}
                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto">
                    <svg className="w-20 h-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-muted"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="hsl(var(--accent))"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${((stats?.leads_with_speed_test || 0) / 300) * 220} 220`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold">{Math.round(((stats?.leads_with_speed_test || 0) / 300) * 100)}%</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Speed Tests</p>
                  <p className="text-sm font-semibold">{stats?.leads_with_speed_test || 0}/300</p>
                </div>
              </div>
              <div className="mt-6 p-3 rounded-lg bg-gradient-to-r from-primary/10 via-accent/10 to-success/10">
                <p className="text-sm text-center text-muted-foreground">
                  Keep going! You're making great progress this month.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
