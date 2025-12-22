import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Gauge,
  Play,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Monitor,
  Smartphone,
  Search,
  Filter,
  Eye,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { getLeads, getLeadStatistics, Lead, runBulkSpeedTest } from "@/lib/api";

export default function SpeedAnalysisPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSpeed, setFilterSpeed] = useState<"all" | "good" | "needs-work" | "poor">("all");
  const [isRunningTests, setIsRunningTests] = useState(false);
  const { toast } = useToast();

  const { data: leadsData, isLoading, refetch } = useQuery({
    queryKey: ["leads"],
    queryFn: () => getLeads(0, 10000), // Fetch all leads (up to 10,000)
  });

  const { data: statsData } = useQuery({
    queryKey: ["lead-statistics"],
    queryFn: getLeadStatistics,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const leads = leadsData?.leads || [];
  const totalLeads = leadsData?.total || statsData?.total_leads || 0;

  const handleRunAllSpeedTests = async () => {
    setIsRunningTests(true);
    try {
      const result = await runBulkSpeedTest(false);
      toast({
        title: "Speed Tests Started",
        description: result.message || `Speed test queued for ${result.total_leads || 'all'} leads. This may take several minutes.`,
      });
      // Optionally poll for task status or refresh after delay
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start speed tests",
        variant: "destructive",
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleRefreshUntested = async () => {
    setIsRunningTests(true);
    try {
      const result = await runBulkSpeedTest(true);
      toast({
        title: "Speed Tests Started",
        description: result.message || `Speed test queued for ${result.total_leads || 'untested'} leads. This may take several minutes.`,
      });
      // Optionally poll for task status or refresh after delay
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start speed tests",
        variant: "destructive",
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  const getSpeedCategory = (score: number | null) => {
    if (!score) return "untested";
    if (score >= 90) return "good";
    if (score >= 50) return "needs-work";
    return "poor";
  };

  const filteredLeads = leads?.filter((lead) => {
    const matchesSearch =
      lead.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.contact_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.website_url?.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterSpeed === "all") return matchesSearch;

    const webScore = lead.website_speed_web || lead.web_speed || 0;
    const webCategory = getSpeedCategory(webScore);

    return matchesSearch && webCategory === filterSpeed;
  });

  // Calculate statistics - use API stats if available, otherwise calculate from loaded leads
  const stats = statsData || (leads
    ? {
        total_leads: leads.length,
        leads_with_speed_test: leads.filter((l) => (l.website_speed_web || l.web_speed) || (l.website_speed_mobile || l.mobile_speed)).length,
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
          needs_work: leads.filter(
            (l) =>
              ((l.website_speed_web || l.web_speed) ?? 0) >= 50 && ((l.website_speed_web || l.web_speed) ?? 0) < 90
          ).length,
          poor: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) < 50 && ((l.website_speed_web || l.web_speed) ?? 0) > 0).length,
        },
      }
    : null);

  return (
    <DashboardLayout title="Speed Analysis">
      <div className="space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Tested</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : stats?.leads_with_speed_test}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    of {totalLeads} leads
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Gauge className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Desktop</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_web_speed || 0)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Monitor className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">PageSpeed</span>
                  </div>
                </div>
                <PerformanceMeter score={Math.round(stats?.average_web_speed || 0)} type="web" size="md" showLabel={false} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Mobile</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_mobile_speed || 0)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Smartphone className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">PageSpeed</span>
                  </div>
                </div>
                <PerformanceMeter score={Math.round(stats?.average_mobile_speed || 0)} type="mobile" size="md" showLabel={false} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Distribution</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-success" />
                      Good (90+)
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.good || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-warning" />
                      Needs Work
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.needs_work || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-destructive" />
                      Poor
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.poor || 0}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="gradient" 
              className="gap-2" 
              onClick={handleRunAllSpeedTests}
              disabled={isRunningTests}
            >
              {isRunningTests ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Tests...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Run All Speed Tests
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              className="gap-2" 
              onClick={handleRefreshUntested}
              disabled={isRunningTests}
            >
              {isRunningTests ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Tests...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Refresh Untested
                </>
              )}
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or website..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-72"
              />
            </div>
            <div className="flex gap-1">
              {(["all", "good", "needs-work", "poor"] as const).map((filter) => (
                <Button
                  key={filter}
                  variant={filterSpeed === filter ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterSpeed(filter)}
                >
                  {filter === "all" ? "All" : filter === "good" ? "Good" : filter === "needs-work" ? "Needs Work" : "Poor"}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Speed Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-40 mb-2" />
                  <Skeleton className="h-4 w-32 mb-4" />
                  <div className="flex justify-center gap-6 mb-4">
                    <Skeleton className="h-20 w-20 rounded-full" />
                    <Skeleton className="h-20 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-8 w-full" />
                </CardContent>
              </Card>
            ))
          ) : filteredLeads?.length ? (
            filteredLeads.map((lead) => (
              <SpeedCard key={lead.id} lead={lead} />
            ))
          ) : (
            <div className="col-span-full">
              <Card>
                <CardContent className="py-12 text-center">
                  <Gauge className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="font-medium">No speed tests found</p>
                  <p className="text-sm text-muted-foreground">
                    Run speed tests on your leads to see results here
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function SpeedCard({ lead }: { lead: Lead }) {
  const webScore = lead.website_speed_web || lead.web_speed || 0;
  const mobileScore = lead.website_speed_mobile || lead.mobile_speed || 0;
  const hasTests = webScore > 0 || mobileScore > 0;

  // Get the full name - try first_name/last_name, fallback to contact_name
  const getFullName = () => {
    if (lead.first_name || lead.last_name) {
      return `${lead.first_name || ''} ${lead.last_name || ''}`.trim();
    }
    if (lead.contact_name) {
      return lead.contact_name;
    }
    return "Unknown";
  };

  const displayName = getFullName();
  const displayTitle = displayName !== "Unknown" && lead.company 
    ? `${displayName} - ${lead.company}` 
    : lead.company || displayName;

  return (
    <Card className="overflow-hidden group hover:shadow-lg transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base">
              {displayTitle}
            </CardTitle>
            {lead.website_url && (
              <a
                href={lead.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline truncate block max-w-[200px]"
              >
                {lead.website_url.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>
          {hasTests && (
            <Badge
              variant={webScore >= 90 ? "default" : webScore >= 50 ? "secondary" : "destructive"}
              className={webScore >= 90 ? "bg-success" : ""}
            >
              {webScore >= 90 ? "Good" : webScore >= 50 ? "Needs Work" : "Poor"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        {hasTests ? (
          <>
            <div className="flex items-center justify-center gap-8 py-4">
              <div className="text-center">
                <PerformanceMeter score={webScore} type="web" size="lg" />
              </div>
              <div className="text-center">
                <PerformanceMeter score={mobileScore} type="mobile" size="lg" />
              </div>
            </div>

            {/* Additional Scores */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">SEO</p>
                <p className="font-semibold">{lead.seo_score || "-"}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">A11y</p>
                <p className="font-semibold">{lead.accessibility_score || "-"}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">Best</p>
                <p className="font-semibold">{lead.best_practices_score || "-"}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm" className="flex-1 gap-1">
                <Link to={`/speed/${lead.id}`}>
                  <Eye className="w-4 h-4" />
                  Details
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="gap-1">
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="py-6 text-center">
            <Gauge className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground mb-3">Not tested yet</p>
            <Button variant="outline" size="sm" className="gap-2">
              <Play className="w-4 h-4" />
              Run Speed Test
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
